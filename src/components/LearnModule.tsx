import React, { useState } from "react";
import { Check, ExternalLink, Loader2, Sparkles } from "lucide-react";
import { CareerOSState } from "../types";
import { ReadinessBreakdown, getActiveTrack } from "../lib/readiness";

interface LearnModuleProps {
  state: CareerOSState;
  setState: React.Dispatch<React.SetStateAction<CareerOSState>>;
  readiness: ReadinessBreakdown;
}

interface AiGapResult {
  diagnosis: string;
  priorityGaps: {
    skill: string;
    severity: string;
    reason: string;
    freeAction: string;
    estimatedHours: number;
  }[];
}

export const LearnModule: React.FC<LearnModuleProps> = ({
  state,
  setState,
  readiness,
}) => {
  const track = getActiveTrack(state);
  const [skillFilter, setSkillFilter] = useState<string>("All");
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiGapReport, setAiGapReport] = useState<AiGapResult | null>(null);

  const updateSkillLevel = (skillName: string, level: number) => {
    setState((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        [skillName]: Math.max(0, Math.min(100, level)),
      },
    }));
  };

  const toggleResource = (id: string) => {
    setState((prev) => {
      const target = prev.resources.find((r) => r.id === id);
      const nextCompleted = target ? !target.completed : false;
      const updatedSkills = { ...prev.skills };
      if (target && nextCompleted) {
        updatedSkills[target.skill] = Math.min(100, (updatedSkills[target.skill] ?? 30) + 10);
      }
      return {
        ...prev,
        skills: updatedSkills,
        resources: prev.resources.map((r) =>
          r.id === id ? { ...r, completed: nextCompleted } : r
        ),
      };
    });
  };

  const runAiSkillGapScan = async () => {
    setLoadingAi(true);
    setAiError(null);
    try {
      const studentSkills = track.requiredSkills.map((req) => ({
        skill: req.name,
        current: state.skills[req.name] ?? 0,
        benchmark: req.targetLevel,
      }));
      const res = await fetch("/api/ai/skill-gap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetCareer: track.title,
          studentSkills,
          requiredSkills: track.requiredSkills.map((r) => r.name),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to run skill gap scan.");
      }
      setAiGapReport(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Could not run AI Skill Gap Scan.");
    } finally {
      setLoadingAi(false);
    }
  };

  const skillFilterOptions = ["All", ...track.requiredSkills.map((r) => r.name)];
  const visibleResources = state.resources.filter(
    (r) => skillFilter === "All" || r.skill === skillFilter
  );

  return (
    <div className="space-y-8">
      {/* AI Skill Gap Detection Matrix */}
      <section className="rounded-xl bg-white border border-slate-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="text-xs font-medium text-[#6D28D9]">
              AI Skill Gap Detection · {track.title}
            </div>
            <h1 className="font-display text-xl font-bold text-[#0B162C] mt-1">
              Learn &amp; Upskill
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Adjust your current skill proficiency sliders to update your Readiness Score, or run an AI diagnosis to prioritize study hours.
            </p>
          </div>
          <button
            onClick={runAiSkillGapScan}
            disabled={loadingAi}
            className="px-4 py-2.5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2"
          >
            {loadingAi ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>{loadingAi ? "Scanning Gaps..." : "Run AI Skill Gap Scan"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          {readiness.skillGaps.map((item) => (
            <div key={item.skill} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-sm font-semibold text-[#0B162C]">{item.skill}</span>
                  <span className="ml-2 text-xs text-slate-500">
                    Target: <span className="font-mono tabular-nums">{item.target}%</span>
                  </span>
                </div>
                <div className="text-xs font-mono tabular-nums">
                  <span className="font-semibold text-[#0B162C]">{item.current}%</span>
                  <span className="mx-1.5 text-slate-300">·</span>
                  <span
                    className={
                      item.severity === "Critical"
                        ? "text-rose-600 font-semibold"
                        : item.severity === "Moderate"
                          ? "text-amber-600 font-semibold"
                          : "text-emerald-600 font-semibold"
                    }
                  >
                    {item.severity}
                  </span>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={100}
                value={item.current}
                onChange={(e) => updateSkillLevel(item.skill, Number(e.target.value))}
                aria-label={`${item.skill} proficiency percentage`}
                className="w-full accent-[#6D28D9] cursor-pointer"
              />
            </div>
          ))}
        </div>

        {aiError && (
          <div className="mt-5 rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {aiError}
          </div>
        )}
      </section>

      {/* AI Skill Gap Diagnosis Report */}
      {aiGapReport && (
        <section className="rounded-xl bg-[#0B162C] text-white p-6 space-y-5">
          <div>
            <div className="text-xs font-medium text-violet-300">
              AI Gap Diagnosis &amp; Study Order
            </div>
            <p className="text-sm text-slate-200 mt-1 leading-relaxed">{aiGapReport.diagnosis}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {aiGapReport.priorityGaps.map((gap) => (
              <div
                key={gap.skill}
                className="rounded-xl bg-[#13294B] border border-white/10 p-5 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-violet-300">{gap.severity} Priority</span>
                  <span className="font-mono tabular-nums text-slate-300">
                    ~{gap.estimatedHours} hrs
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-white">{gap.skill}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{gap.reason}</p>
                <div className="pt-2 border-t border-white/10 text-xs text-violet-200">
                  Free Action: {gap.freeAction}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Free Learning Resources Library */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#0B162C]">
              Curated Free Learning Resources
            </h2>
            <p className="text-xs text-slate-500">
              Completing a resource automatically raises that skill&apos;s proficiency by +10%.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {skillFilterOptions.map((opt) => (
              <button
                key={opt}
                onClick={() => setSkillFilter(opt)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  skillFilter === opt
                    ? "bg-white text-[#0B162C] shadow-xs"
                    : "text-slate-600 hover:text-[#0B162C]"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 divide-y divide-slate-100">
          {visibleResources.map((res) => (
            <div
              key={res.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="text-xs text-slate-500">
                  {res.provider} · {res.skill} · {res.format} ·{" "}
                  <span className="font-mono tabular-nums">{res.duration}</span> · {res.cost}
                </div>
                <div className="font-display text-base font-semibold text-[#0B162C]">
                  {res.title}
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <a
                  href={res.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-lg border border-slate-200 hover:border-[#0B162C] text-xs font-medium text-[#0B162C] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>Open Course</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  onClick={() => toggleResource(res.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    res.completed
                      ? "bg-emerald-600 text-white"
                      : "bg-[#0B162C] hover:bg-[#13294B] text-white"
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{res.completed ? "Completed" : "Mark Complete"}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
