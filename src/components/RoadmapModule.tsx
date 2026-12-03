import React, { useState } from "react";
import { Check, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { CareerOSState, RoadmapMilestone, RoadmapPhase } from "../types";
import { ReadinessBreakdown, getActiveTrack } from "../lib/readiness";

interface RoadmapModuleProps {
  state: CareerOSState;
  setState: React.Dispatch<React.SetStateAction<CareerOSState>>;
  readiness: ReadinessBreakdown;
}

const PHASES: ("All" | RoadmapPhase)[] = [
  "All",
  "Foundation",
  "Core Engineering",
  "Specialization",
  "Interview Prep",
];

export const RoadmapModule: React.FC<RoadmapModuleProps> = ({
  state,
  setState,
  readiness,
}) => {
  const track = getActiveTrack(state);
  const [phaseFilter, setPhaseFilter] = useState<"All" | RoadmapPhase>("All");
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [weeksAvailable, setWeeksAvailable] = useState(12);

  // Add custom milestone state
  const [customTitle, setCustomTitle] = useState("");
  const [customPhase, setCustomPhase] = useState<RoadmapPhase>("Core Engineering");
  const [customWeeks, setCustomWeeks] = useState(2);

  const trackMilestones = state.milestones.filter((m) => m.careerId === track.id);
  const completedCount = trackMilestones.filter((m) => m.completed).length;
  const visibleMilestones = trackMilestones.filter(
    (m) => phaseFilter === "All" || m.phase === phaseFilter
  );

  const toggleMilestone = (id: string) => {
    setState((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m) =>
        m.id === id ? { ...m, completed: !m.completed } : m
      ),
    }));
  };

  const deleteMilestone = (id: string) => {
    setState((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((m) => m.id !== id),
    }));
  };

  const addCustomMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customTitle.trim();
    if (!trimmed) return;
    const item: RoadmapMilestone = {
      id: `m-custom-${Date.now()}`,
      careerId: track.id,
      phase: customPhase,
      title: trimmed,
      description: "Student-added personalized learning milestone.",
      durationWeeks: Math.max(1, customWeeks),
      skillTag: track.requiredSkills[0]?.name ?? "Core",
      completed: false,
      isCustom: true,
    };
    setState((prev) => ({
      ...prev,
      milestones: [...prev.milestones, item],
    }));
    setCustomTitle("");
  };

  const generateAiRoadmap = async () => {
    setLoadingAi(true);
    setAiError(null);
    try {
      const missingSkills = readiness.skillGaps
        .filter((g) => g.gap > 0)
        .map((g) => `${g.skill} (${g.current}% -> ${g.target}%)`);

      const res = await fetch("/api/ai/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetCareer: track.title,
          missingSkills,
          weeksAvailable,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate roadmap.");
      }

      const generated: RoadmapMilestone[] = (data.milestones || []).map(
        (
          m: {
            phase: string;
            title: string;
            description: string;
            durationWeeks: number;
            skillTag: string;
          },
          idx: number
        ) => {
          const validPhase: RoadmapPhase = (
            ["Foundation", "Core Engineering", "Specialization", "Interview Prep"].includes(
              m.phase
            )
              ? m.phase
              : "Core Engineering"
          ) as RoadmapPhase;
          return {
            id: `m-ai-${Date.now()}-${idx}`,
            careerId: track.id,
            phase: validPhase,
            title: m.title,
            description: m.description,
            durationWeeks: m.durationWeeks || 2,
            skillTag: m.skillTag || "Core",
            completed: false,
            isCustom: true,
          };
        }
      );

      setState((prev) => ({
        ...prev,
        milestones: [
          ...prev.milestones.filter((m) => m.careerId !== track.id || !m.isCustom),
          ...generated,
        ],
      }));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Could not generate AI roadmap.");
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <section className="rounded-xl bg-white border border-slate-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#6D28D9]">
              Personalized Learning Plan · {track.title}
            </div>
            <h1 className="font-display text-xl font-bold text-[#0B162C] mt-1">
              Career Roadmap
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Complete milestones to build verified competencies and boost your Career Readiness Score.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <span>Timeline:</span>
              <select
                value={weeksAvailable}
                onChange={(e) => setWeeksAvailable(Number(e.target.value))}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#0B162C] bg-white"
              >
                <option value={8}>8 weeks</option>
                <option value={12}>12 weeks</option>
                <option value={16}>16 weeks</option>
                <option value={24}>24 weeks</option>
              </select>
            </label>
            <button
              onClick={generateAiRoadmap}
              disabled={loadingAi}
              className="px-4 py-2.5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2"
            >
              {loadingAi ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>{loadingAi ? "Tailoring Plan..." : "AI Tailor Roadmap"}</span>
            </button>
          </div>
        </div>

        <div className="mt-5 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="text-sm font-medium text-[#0B162C]">
              Completion:{" "}
              <span className="font-mono tabular-nums text-[#6D28D9] font-semibold">
                {completedCount} / {trackMilestones.length} milestones
              </span>
            </div>
            <div className="text-xs text-slate-500 font-mono tabular-nums">
              {trackMilestones.reduce((acc, m) => acc + (m.completed ? 0 : m.durationWeeks), 0)} wks remaining
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {PHASES.map((phase) => (
              <button
                key={phase}
                onClick={() => setPhaseFilter(phase)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  phaseFilter === phase
                    ? "bg-white text-[#0B162C] shadow-xs"
                    : "text-slate-600 hover:text-[#0B162C]"
                }`}
              >
                {phase}
              </button>
            ))}
          </div>
        </div>

        {aiError && (
          <div className="mt-4 rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {aiError}
          </div>
        )}
      </section>

      {/* Milestone List */}
      <section className="rounded-xl bg-white border border-slate-200 divide-y divide-slate-100">
        {visibleMilestones.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <div className="text-sm font-medium text-[#0B162C]">
              No milestones in this phase yet
            </div>
            <p className="text-xs text-slate-500">
              Click &ldquo;AI Tailor Roadmap&rdquo; above or add your own custom milestone below.
            </p>
          </div>
        ) : (
          visibleMilestones.map((milestone, index) => (
            <div
              key={milestone.id}
              className="p-5 flex items-start justify-between gap-4 hover:bg-slate-50/70 transition-colors"
            >
              <button
                onClick={() => toggleMilestone(milestone.id)}
                className="flex items-start gap-4 text-left flex-1 min-w-0"
              >
                <span
                  className={`mt-0.5 h-6 w-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                    milestone.completed
                      ? "bg-[#6D28D9] border-[#6D28D9] text-white"
                      : "border-slate-300 bg-white hover:border-[#6D28D9]"
                  }`}
                >
                  {milestone.completed ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <span className="text-xs font-mono tabular-nums text-slate-400">
                      {index + 1}
                    </span>
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-slate-500">
                    {milestone.phase} · {milestone.skillTag} ·{" "}
                    <span className="font-mono tabular-nums">{milestone.durationWeeks} wks</span>
                    {milestone.completed ? " · Completed" : ""}
                  </div>
                  <h3
                    className={`font-display text-base font-semibold mt-0.5 ${
                      milestone.completed ? "line-through text-slate-400" : "text-[#0B162C]"
                    }`}
                  >
                    {milestone.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                    {milestone.description}
                  </p>
                </div>
              </button>

              {milestone.isCustom && (
                <button
                  onClick={() => deleteMilestone(milestone.id)}
                  aria-label={`Delete ${milestone.title}`}
                  className="p-2 text-slate-400 hover:text-rose-600 rounded-md shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))
        )}
      </section>

      {/* Add Custom Milestone */}
      <section className="rounded-xl bg-white border border-slate-200 p-6">
        <h2 className="font-display text-base font-semibold text-[#0B162C] mb-3">
          Add Custom Milestone
        </h2>
        <form onSubmit={addCustomMilestone} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="e.g., Implement Transformer attention block from scratch"
            className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B162C] focus:outline-none focus:border-[#6D28D9]"
          />
          <select
            value={customPhase}
            onChange={(e) => setCustomPhase(e.target.value as RoadmapPhase)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B162C] bg-white focus:outline-none focus:border-[#6D28D9]"
          >
            <option value="Foundation">Foundation</option>
            <option value="Core Engineering">Core Engineering</option>
            <option value="Specialization">Specialization</option>
            <option value="Interview Prep">Interview Prep</option>
          </select>
          <input
            type="number"
            min={1}
            max={12}
            value={customWeeks}
            onChange={(e) => setCustomWeeks(Number(e.target.value))}
            aria-label="Duration in weeks"
            className="w-20 rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-[#0B162C] focus:outline-none focus:border-[#6D28D9]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#0B162C] hover:bg-[#13294B] text-white text-sm font-medium whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>Add Step</span>
          </button>
        </form>
      </section>
    </div>
  );
};
