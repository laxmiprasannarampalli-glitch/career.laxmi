import express, { Request, Response } from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = "gemini-4-hydrogen";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function handleAiError(res: Response, err: unknown) {
  const message = err instanceof Error ? err.message : "Failed to communicate with Gemini AI.";
  const status =
    message.includes("API_KEY_INVALID") || message.includes("not configured")
      ? 400
      : message.includes("PERMISSION_DENIED")
        ? 403
        : message.includes("RESOURCE_EXHAUSTED")
          ? 429
          : 500;
  res.status(status).json({ error: message });
}

async function createServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "1mb" }));

  // 1. AI Career Discovery & Match
  app.post("/api/ai/discover", async (req: Request, res: Response) => {
    try {
      const { major, year, interests, currentSkills, workStyle } = req.body;
      const ai = getGeminiClient();

      const prompt = `Analyze this student's profile and recommend 3 high-fit modern careers.
Student Major: ${major || "Computer Science"}
Academic Year: ${year || "Junior"}
Interests: ${(interests || []).join(", ") || "Problem solving, building products"}
Current Skills: ${(currentSkills || []).join(", ") || "Python, HTML/CSS"}
Preferred Work Style: ${workStyle || "Collaborative & analytical"}

Return exactly 3 career recommendations with realistic match scores (60-98), concise why-it-fits rationale, key missing skills, and a 30-day first step.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            "You are a practical, encouraging university career strategist. Be specific, concrete, and realistic for students.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    matchScore: { type: Type.INTEGER },
                    rationale: { type: Type.STRING },
                    missingSkills: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    firstStep: { type: Type.STRING },
                  },
                  required: ["title", "matchScore", "rationale", "missingSkills", "firstStep"],
                },
              },
            },
            required: ["summary", "recommendations"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 2. AI Skill Gap Detection
  app.post("/api/ai/skill-gap", async (req: Request, res: Response) => {
    try {
      const { targetCareer, studentSkills, requiredSkills } = req.body;
      const ai = getGeminiClient();

      const prompt = `Perform a detailed Skill Gap Detection for a student targeting "${targetCareer}".
Student Current Skills & Levels: ${JSON.stringify(studentSkills || [])}
Target Role Benchmark Skills: ${(requiredSkills || []).join(", ")}

Identify the top 4 critical skill gaps, explain why each matters for internship/entry-level hiring, and recommend 1 concrete free learning action per gap.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            "You are a technical hiring mentor evaluating student readiness. Give clear, actionable, zero-fluff guidance.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              diagnosis: { type: Type.STRING },
              priorityGaps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    skill: { type: Type.STRING },
                    severity: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    freeAction: { type: Type.STRING },
                    estimatedHours: { type: Type.INTEGER },
                  },
                  required: ["skill", "severity", "reason", "freeAction", "estimatedHours"],
                },
              },
            },
            required: ["diagnosis", "priorityGaps"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 3. AI Personalized Roadmap Generator
  app.post("/api/ai/roadmap", async (req: Request, res: Response) => {
    try {
      const { targetCareer, missingSkills, weeksAvailable } = req.body;
      const ai = getGeminiClient();

      const prompt = `Create 4 focused, personalized learning roadmap milestones for a student targeting "${targetCareer}" over ${weeksAvailable || 12} weeks.
Priority skills to close: ${(missingSkills || []).join(", ")}
Each milestone should belong to one of: "Foundation", "Core Engineering", "Specialization", "Interview Prep".`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            "You design structured, realistic study roadmaps using free high-quality resources.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              milestones: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phase: { type: Type.STRING },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    durationWeeks: { type: Type.INTEGER },
                    skillTag: { type: Type.STRING },
                  },
                  required: ["phase", "title", "description", "durationWeeks", "skillTag"],
                },
              },
            },
            required: ["milestones"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 4. Smart Project Recommendation Brief
  app.post("/api/ai/project", async (req: Request, res: Response) => {
    try {
      const { targetCareer, missingSkills, difficulty } = req.body;
      const ai = getGeminiClient();

      const prompt = `Design 1 high-impact portfolio project for a student targeting "${targetCareer}" at "${difficulty || "Intermediate"}" level.
Skills this project should help them practice: ${(missingSkills || []).join(", ") || "Full-stack architecture, APIs"}.
Use free, open-source technologies only.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            "You are a senior engineering mentor designing portfolio-worthy student capstone projects that recruiters love.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              difficulty: { type: Type.STRING },
              summary: { type: Type.STRING },
              techStack: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              skillsClosed: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              deliverables: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              estimatedHours: { type: Type.INTEGER },
            },
            required: [
              "title",
              "difficulty",
              "summary",
              "techStack",
              "skillsClosed",
              "deliverables",
              "estimatedHours",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 5. AI Resume Bullet Enhancer
  app.post("/api/ai/resume-enhance", async (req: Request, res: Response) => {
    try {
      const { targetCareer, draftText, contextType } = req.body;
      const ai = getGeminiClient();

      const prompt = `Improve this student's resume ${contextType || "bullet point"} for a "${targetCareer}" role.
Original text: "${draftText}"
Provide 2 sharper, ATS-friendly versions using strong action verbs and measurable impact placeholders where appropriate, plus 1 short tip.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            "You are a university career coach specializing in crisp, honest, ATS-optimized technical and product resumes.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              improvedOptions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              feedbackTip: { type: Type.STRING },
            },
            required: ["improvedOptions", "feedbackTip"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 6. AI Tailored Cover Note
  app.post("/api/ai/cover-note", async (req: Request, res: Response) => {
    try {
      const { studentName, major, targetCareer, projects, roleTitle, company, requirements } =
        req.body;
      const ai = getGeminiClient();

      const prompt = `Write a concise, authentic 130-160 word application note / cold outreach message for a student applying to "${roleTitle}" at "${company}".
Student: ${studentName}, ${major}, targeting ${targetCareer}.
Shipped Projects: ${(projects || []).join("; ") || "Built full-stack academic projects"}.
Role Requirements: ${(requirements || []).join(", ")}.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            "Write natural, confident, non-cliché student outreach notes without buzzwords.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subjectLine: { type: Type.STRING },
              noteBody: { type: Type.STRING },
            },
            required: ["subjectLine", "noteBody"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 7. AI Career Agent Chat
  app.post("/api/ai/chat", async (req: Request, res: Response) => {
    try {
      const { message, history, studentContext } = req.body;
      const ai = getGeminiClient();

      const systemInstruction = `You are CareerOS Agent, a practical, warm, and deeply knowledgeable AI Career Mentor for university students.
Always tailor your advice to the student's live CareerOS workspace context:
- Name: ${studentContext?.name || "Student"}
- Major & Year: ${studentContext?.major || "Computer Science"} (${studentContext?.year || "Junior"})
- Target Career: ${studentContext?.targetCareer || "Full-Stack Product Engineer"}
- Career Readiness Score: ${studentContext?.readinessScore ?? 0}%
- Top Skill Gaps: ${(studentContext?.skillGaps || []).join(", ") || "None identified"}
- Shipped Projects: ${(studentContext?.shippedProjects || []).join(", ") || "None yet"}
- Pending Daily Goals: ${(studentContext?.pendingGoals || []).join(", ") || "None"}

Give concise, structured, actionable advice using clear bullet points or numbered steps when helpful. Avoid generic fluff.`;

      const formattedHistory = Array.isArray(history)
        ? history.map((m: { role: string; text: string }) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.text }],
          }))
        : [];

      const chat = ai.chats.create({
        model: MODEL_NAME,
        history: formattedHistory,
        config: {
          systemInstruction,
        },
      });

      const response = await chat.sendMessage({ message });
      res.json({ reply: response.text ?? "I couldn't generate a response. Please try again." });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // Dev vs Prod Vite setup
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CareerOS server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
