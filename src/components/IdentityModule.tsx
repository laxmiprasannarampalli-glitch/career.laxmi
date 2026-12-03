import React, { useState } from "react";
import { Check, Copy, Loader2, Printer, RotateCcw, Sparkles } from "lucide-react";
import { CareerOSState } from "../types";
import { getActiveTrack } from "../lib/readiness";

interface IdentityModuleProps {
  state: CareerOSState;
  setState: React.Dispatch<React.SetStateAction<CareerOSState>>;
  onResetDemo: () => void;
}

export const IdentityModule: React.FC<IdentityModuleProps> = ({
  state,
  setState,
  onResetDemo,
}) => {
  const track = getActiveTrack(state);
  const [enhancingKey, setEnhancingKey] = useState<string | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<{
    targetKey: string;
    options: string[];
    tip: string;
    expId?: string;
    bulletIndex?: number;
  } | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const resumeProjects = state.projects.filter(
    (p) => p.status === "Shipped" || p.status === "In Progress"
  );

  const topSkills = Object.entries(state.skills)
    .filter(([, score]) => score >= 45)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name]) => name);

  const enhanceText = async (
    targetKey: string,
    draftText: string,
    contextType: "summary" | "bullet point",
    expId?: string,
    bulletIndex?: number
  ) => {
    if (!draftText.trim()) return;
    setEnhancingKey(targetKey);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/resume-enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetCareer: track.title,
          draftText,
          contextType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to enhance resume text.");
      }
      setAiSuggestions({
        targetKey,
        options: data.improvedOptions || [],
        tip: data.feedbackTip || "",
        expId,
        bulletIndex,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Could not reach Resume Enhancer.");
    } finally {
      setEnhancingKey(null);
    }
  };

  const applySuggestion = (text: string) => {
    if (!aiSuggestions) return;
    if (aiSuggestions.targetKey === "summary") {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, summary: text },
      }));
    } else if (
      aiSuggestions.expId !== undefined &&
      aiSuggestions.bulletIndex !== undefined
    ) {
      const expId = aiSuggestions.expId;
      const bIdx = aiSuggestions.bulletIndex;
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          experiences: prev.profile.experiences.map((exp) => {
            if (exp.id !== expId) return exp;
            const nextBullets = [...exp.bullets];
            nextBullets[bIdx] = text;
            return { ...exp, bullets: nextBullets };
          }),
        },
      }));
    }
    setAiSuggestions(null);
  };

  const toggleChecklist = (id: string) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        profileChecklist: prev.profile.profileChecklist.map((c) =>
          c.id === id ? { ...c, done: !c.done } : c
        ),
      },
    }));
  };

  const copyPlainResume = async () => {
    const p = state.profile;
    const text = [
      `${p.name}`,
      `${p.email} | ${p.location} | ${p.linkedinUrl} | ${p.githubUrl}`,
      "",
      "SUMMARY",
      p.summary,
      "",
      "EDUCATION",
      `${p.education.school} — ${p.education.degree} (Expected ${p.education.graduation}, GPA: ${p.education.gpa})`,
      `Coursework: ${p.education.coursework}`,
      "",
      "TECHNICAL SKILLS",
      topSkills.join(", "),
      "",
      "EXPERIENCE",
      ...p.experiences.flatMap((e) => [
        `${e.role}, ${e.organization} (${e.period})`,
        ...e.bullets.map((b) => `- ${b}`),
      ]),
      "",
      "PROJECTS",
      ...resumeProjects.map(
        (proj) =>
          `${proj.title} [${proj.techStack.join(", ")}] — ${proj.summary}`
      ),
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-white border border-slate-200 p-6 no-print">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#6D28D9]">
              Resume Builder &amp; Recruiter Presence · Target: {track.title}
            </div>
            <h1 className="font-display text-xl font-bold text-[#0B162C] mt-1">
              Professional Identity
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Edit your resume, sharpen impact bullets with AI, and export a clean ATS-friendly PDF anytime.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={copyPlainResume}
              className="px-3.5 py-2 rounded-lg border border-slate-200 hover:border-[#0B162C] text-xs font-medium text-[#0B162C] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {copiedNotice ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Copied Text</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Resume</span>
                </>
              )}
            </button>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>
        {aiError && (
          <div className="mt-4 rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {aiError}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Resume Editor */}
        <div className="xl:col-span-6 space-y-6 no-print">
          <section className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
              <img
                src={state.profile.avatarUrl}
                alt={state.profile.name}
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-xl object-cover bg-slate-100 shrink-0"
              />
              <div>
                <h2 className="font-display text-base font-bold text-[#0B162C]">
                  Personal &amp; Links
                </h2>
                <p className="text-xs text-slate-500">
                  Changes reflect immediately in the live resume preview.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
                <input
                  type="text"
                  value={state.profile.name}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, name: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B162C]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                <input
                  type="email"
                  value={state.profile.email}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, email: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B162C]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Location</label>
                <input
                  type="text"
                  value={state.profile.location}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, location: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B162C]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">GitHub URL</label>
                <input
                  type="url"
                  value={state.profile.githubUrl}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, githubUrl: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B162C]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-600">
                  Professional Summary
                </label>
                <button
                  onClick={() => enhanceText("summary", state.profile.summary, "summary")}
                  disabled={enhancingKey === "summary"}
                  className="text-xs font-semibold text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1"
                >
                  {enhancingKey === "summary" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>AI Polish Summary</span>
                </button>
              </div>
              <textarea
                rows={3}
                value={state.profile.summary}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, summary: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B162C] leading-relaxed"
              />
            </div>

            {aiSuggestions && (
              <div className="rounded-xl bg-[#0B162C] text-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-violet-300">
                    AI Rewrite Options
                  </span>
                  <button
                    onClick={() => setAiSuggestions(null)}
                    className="text-xs text-slate-300 hover:text-white"
                  >
                    Dismiss
                  </button>
                </div>
                <p className="text-xs text-slate-300">{aiSuggestions.tip}</p>
                <div className="space-y-2">
                  {aiSuggestions.options.map((opt, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg bg-[#13294B] p-3 flex items-start justify-between gap-3"
                    >
                      <p className="text-xs text-slate-100 leading-relaxed">{opt}</p>
                      <button
                        onClick={() => applySuggestion(opt)}
                        className="px-2.5 py-1 rounded bg-[#6D28D9] hover:bg-[#5B21B6] text-xs font-semibold text-white shrink-0"
                      >
                        Use
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Experience Bullets Editor */}
          <section className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0B162C]">
              Experience &amp; Impact Bullets
            </h2>
            <div className="divide-y divide-slate-100">
              {state.profile.experiences.map((exp) => (
                <div key={exp.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                  <div className="text-sm font-semibold text-[#0B162C]">
                    {exp.role} · <span className="text-slate-600 font-normal">{exp.organization}</span>
                  </div>
                  {exp.bullets.map((bullet, bIdx) => {
                    const key = `${exp.id}-${bIdx}`;
                    return (
                      <div key={key} className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-slate-500">Bullet {bIdx + 1}</span>
                          <button
                            onClick={() =>
                              enhanceText(key, bullet, "bullet point", exp.id, bIdx)
                            }
                            disabled={enhancingKey === key}
                            className="text-xs font-semibold text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1"
                          >
                            {enhancingKey === key ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Sparkles className="h-3 w-3" />
                            )}
                            <span>AI Enhance Bullet</span>
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={bullet}
                          onChange={(e) => {
                            const val = e.target.value;
                            setState((prev) => ({
                              ...prev,
                              profile: {
                                ...prev.profile,
                                experiences: prev.profile.experiences.map((ex) => {
                                  if (ex.id !== exp.id) return ex;
                                  const next = [...ex.bullets];
                                  next[bIdx] = val;
                                  return { ...ex, bullets: next };
                                }),
                              },
                            }));
                          }}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-[#0B162C] leading-relaxed"
                        />
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </section>

          {/* Recruiter Readiness Checklist + Reset */}
          <section className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0B162C]">
              Profile Readiness Checklist
            </h2>
            <div className="space-y-2.5">
              {state.profile.profileChecklist.map((item) => (
                <button
                  key={item.id}
                  onClick={() => toggleChecklist(item.id)}
                  className="w-full flex items-center gap-3 text-left py-1"
                >
                  <span
                    className={`h-5 w-5 rounded border flex items-center justify-center shrink-0 ${
                      item.done
                        ? "bg-[#6D28D9] border-[#6D28D9] text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {item.done && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <span
                    className={`text-sm ${
                      item.done ? "line-through text-slate-400" : "text-[#0B162C]"
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Workspace data is saved automatically in your browser.
              </span>
              <button
                onClick={onResetDemo}
                className="text-xs font-medium text-slate-600 hover:text-rose-600 inline-flex items-center gap-1"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Prototype Data</span>
              </button>
            </div>
          </section>
        </div>

        {/* Right: Live A4 Resume Document Preview */}
        <section className="xl:col-span-6 rounded-xl bg-white border border-slate-200 p-8 md:p-10 print-only-area">
          <div className="border-b-2 border-[#0B162C] pb-4">
            <h2 className="font-display text-2xl font-bold text-[#0B162C]">
              {state.profile.name}
            </h2>
            <div className="text-xs text-slate-600 mt-1 flex flex-wrap gap-x-2 gap-y-1">
              <span>{state.profile.location}</span>
              <span>·</span>
              <span>{state.profile.email}</span>
              <span>·</span>
              <span>{state.profile.githubUrl.replace("https://", "")}</span>
              <span>·</span>
              <span>{state.profile.linkedinUrl.replace("https://", "")}</span>
            </div>
          </div>

          <div className="mt-5 space-y-5 text-xs leading-relaxed text-slate-700">
            <div>
              <h3 className="font-display text-xs font-bold tracking-wider uppercase text-[#0B162C] border-b border-slate-200 pb-1 mb-2">
                Summary
              </h3>
              <p>{state.profile.summary}</p>
            </div>

            <div>
              <h3 className="font-display text-xs font-bold tracking-wider uppercase text-[#0B162C] border-b border-slate-200 pb-1 mb-2">
                Education
              </h3>
              <div className="flex items-baseline justify-between font-semibold text-[#0B162C]">
                <span>{state.profile.education.school}</span>
                <span className="font-mono tabular-nums">{state.profile.education.graduation}</span>
              </div>
              <div>
                {state.profile.education.degree} · GPA:{" "}
                <span className="font-mono tabular-nums">{state.profile.education.gpa}</span>
              </div>
              <div className="text-slate-600 mt-0.5">
                Relevant Coursework: {state.profile.education.coursework}
              </div>
            </div>

            <div>
              <h3 className="font-display text-xs font-bold tracking-wider uppercase text-[#0B162C] border-b border-slate-200 pb-1 mb-2">
                Technical Skills
              </h3>
              <p>{topSkills.join(" · ")}</p>
            </div>

            <div>
              <h3 className="font-display text-xs font-bold tracking-wider uppercase text-[#0B162C] border-b border-slate-200 pb-1 mb-2">
                Experience
              </h3>
              <div className="space-y-3">
                {state.profile.experiences.map((exp) => (
                  <div key={exp.id}>
                    <div className="flex items-baseline justify-between font-semibold text-[#0B162C]">
                      <span>
                        {exp.role} — {exp.organization}
                      </span>
                      <span className="font-mono tabular-nums text-[11px]">{exp.period}</span>
                    </div>
                    <ul className="list-disc pl-4 mt-1 space-y-1">
                      {exp.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-display text-xs font-bold tracking-wider uppercase text-[#0B162C] border-b border-slate-200 pb-1 mb-2">
                Selected Projects
              </h3>
              <div className="space-y-2.5">
                {resumeProjects.map((proj) => (
                  <div key={proj.id}>
                    <div className="flex items-baseline justify-between font-semibold text-[#0B162C]">
                      <span>{proj.title}</span>
                      <span className="text-[11px] font-normal text-slate-500">
                        {proj.techStack.join(", ")}
                      </span>
                    </div>
                    <p className="mt-0.5">{proj.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
