import React, { useRef, useState } from "react";
import { Loader2, Send, Trash2 } from "lucide-react";
import { CareerOSState, ChatMessage } from "../types";
import { ReadinessBreakdown, getActiveTrack } from "../lib/readiness";

interface AgentModuleProps {
  state: CareerOSState;
  setState: React.Dispatch<React.SetStateAction<CareerOSState>>;
  readiness: ReadinessBreakdown;
}

const STARTER_PROMPTS = [
  "What should I prioritize this week to raise my Career Readiness Score?",
  "Run a 3-question mock behavioral & technical interview for my target role.",
  "Which of my current skill gaps will hurt me most in internship screening?",
  "How should I frame my academic projects on LinkedIn and my resume?",
];

export const AgentModule: React.FC<AgentModuleProps> = ({
  state,
  setState,
  readiness,
}) => {
  const track = getActiveTrack(state);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `c-${Date.now()}`,
      role: "user",
      text: trimmed,
      timestamp: "Just now",
    };

    const updatedHistory = [...state.chatHistory, userMsg];
    setState((prev) => ({
      ...prev,
      chatHistory: updatedHistory,
    }));
    setInput("");
    setSending(true);
    setError(null);

    try {
      const studentContext = {
        name: state.profile.name,
        major: state.profile.major,
        year: state.profile.year,
        targetCareer: track.title,
        readinessScore: readiness.totalScore,
        skillGaps: readiness.skillGaps
          .filter((g) => g.gap > 0)
          .slice(0, 4)
          .map((g) => `${g.skill} (${g.current}%/${g.target}%)`),
        shippedProjects: state.projects
          .filter((p) => p.status === "Shipped" || p.status === "In Progress")
          .map((p) => `${p.title} (${p.status})`),
        pendingGoals: state.dailyGoals
          .filter((g) => !g.completed)
          .map((g) => g.title),
      };

      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: state.chatHistory.slice(-10).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          studentContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to get response from AI Career Agent.");
      }

      const assistantMsg: ChatMessage = {
        id: `c-${Date.now() + 1}`,
        role: "assistant",
        text: data.reply,
        timestamp: "Just now",
      };

      setState((prev) => ({
        ...prev,
        chatHistory: [...updatedHistory, assistantMsg],
      }));
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach AI Career Agent.");
    } finally {
      setSending(false);
    }
  };

  const clearChat = () => {
    setState((prev) => ({
      ...prev,
      chatHistory: [
        {
          id: `c-reset-${Date.now()}`,
          role: "assistant",
          text: `Chat cleared. I'm synced with your ${track.title} target (${readiness.totalScore}% Readiness). Ask me about your roadmap, projects, resume bullets, or interview prep.`,
          timestamp: "Just now",
        },
      ],
    }));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Conversational Agent */}
      <section className="lg:col-span-8 rounded-xl bg-white border border-slate-200 flex flex-col h-[calc(100vh-12rem)] min-h-[540px]">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-lg font-bold text-[#0B162C]">
              AI Career Agent
            </h1>
            <p className="text-xs text-slate-500">
              Context-aware mentor synced with your skills, roadmap, projects, and goals
            </p>
          </div>
          <button
            onClick={clearChat}
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 text-xs font-medium text-slate-600 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Reset Chat</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {state.chatHistory.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                  msg.role === "user"
                    ? "bg-[#0B162C] text-white"
                    : "bg-slate-50 border border-slate-200 text-[#0B162C]"
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-500 inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-[#6D28D9]" />
                <span>Thinking through your profile...</span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {error && (
          <div className="mx-6 mb-3 rounded-lg bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-slate-100 flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about skill gaps, project architecture, interview prep, or internships..."
            className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm text-[#0B162C] focus:outline-none focus:border-[#6D28D9]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-4 py-2.5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" />
            <span>Send</span>
          </button>
        </form>
      </section>

      {/* Live Context & Prompt Starters */}
      <aside className="lg:col-span-4 space-y-6">
        <section className="rounded-xl bg-[#0B162C] text-white p-6 space-y-4">
          <div className="text-xs font-medium text-violet-300">
            Live Workspace Context
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-300">Target Role</span>
              <span className="font-semibold text-white text-right">{track.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Readiness Score</span>
              <span className="font-mono tabular-nums font-semibold text-violet-300">
                {readiness.totalScore}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Critical Skill Gaps</span>
              <span className="font-mono tabular-nums font-semibold">
                {readiness.skillGaps.filter((g) => g.severity === "Critical").length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Pending Daily Goals</span>
              <span className="font-mono tabular-nums font-semibold">
                {state.dailyGoals.filter((g) => !g.completed).length}
              </span>
            </div>
          </div>
        </section>

        <section className="rounded-xl bg-white border border-slate-200 p-6 space-y-3">
          <h2 className="font-display text-sm font-bold text-[#0B162C]">
            Quick Coaching Prompts
          </h2>
          <div className="space-y-2">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                onClick={() => sendMessage(prompt)}
                disabled={sending}
                className="w-full text-left rounded-lg border border-slate-200 hover:border-[#6D28D9] hover:text-[#6D28D9] px-3.5 py-2.5 text-xs text-slate-700 transition-colors leading-relaxed"
              >
                {prompt}
              </button>
            ))}
          </div>
        </section>
      </aside>
    </div>
  );
};
