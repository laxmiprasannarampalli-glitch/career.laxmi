import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  Plus,
  Trash2,
} from "lucide-react";
import { CareerOSState, ModuleId } from "../types";
import { ReadinessBreakdown, computeJobMatchPercent, getActiveTrack } from "../lib/readiness";

interface DashboardModuleProps {
  state: CareerOSState;
  setState: React.Dispatch<React.SetStateAction<CareerOSState>>;
  readiness: ReadinessBreakdown;
  onNavigate: (module: ModuleId) => void;
}

export const DashboardModule: React.FC<DashboardModuleProps> = ({
  state,
  setState,
  readiness,
  onNavigate,
}) => {
  const [newGoalTitle, setNewGoalTitle] = useState("");
  const [newGoalCategory, setNewGoalCategory] = useState("Learn");
  const [newGoalMinutes, setNewGoalMinutes] = useState(30);

  const track = getActiveTrack(state);
  const completedGoals = state.dailyGoals.filter((g) => g.completed).length;
  const totalGoals = state.dailyGoals.length;
  const topGaps = readiness.skillGaps.filter((g) => g.gap > 0).slice(0, 3);
  const recommendedProject =
    state.projects.find((p) => p.careerId === track.id && p.status !== "Shipped") ??
    state.projects[0];
  const topJob = [...state.jobs]
    .sort(
      (a, b) =>
        computeJobMatchPercent(b.requiredSkills, state.skills) -
        computeJobMatchPercent(a.requiredSkills, state.skills)
    )[0];

  const toggleGoal = (id: string) => {
    setState((prev) => ({
      ...prev,
      dailyGoals: prev.dailyGoals.map((g) =>
        g.id === id ? { ...g, completed: !g.completed } : g
      ),
    }));
  };

  const addGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newGoalTitle.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      dailyGoals: [
        ...prev.dailyGoals,
        {
          id: `g-${Date.now()}`,
          title: trimmed,
          category: newGoalCategory,
          minutes: Math.max(10, Math.min(240, newGoalMinutes)),
          completed: false,
        },
      ],
    }));
    setNewGoalTitle("");
  };

  const deleteGoal = (id: string) => {
    setState((prev) => ({
      ...prev,
      dailyGoals: prev.dailyGoals.filter((g) => g.id !== id),
    }));
  };

  return (
    <div className="space-y-8">
      {/* Primary Hero Readiness Banner */}
      <section className="rounded-xl bg-[#0B162C] text-white p-6 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="text-xs font-medium text-violet-300">
              {state.profile.year} · {state.profile.major} · Target: {track.title}
            </div>
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
              Welcome back, {state.profile.name.split(" ")[0]}. Your path from discovery to readiness is active.
            </h1>
            <p className="text-sm md:text-base text-slate-300 max-w-2xl leading-relaxed">
              {topGaps.length > 0
                ? `Focus next on ${topGaps[0].skill} (${topGaps[0].current}% vs ${topGaps[0].target}% benchmark) and finish your active project deliverables to raise your internship match rate.`
                : "Your core target skills meet industry benchmarks. Focus on shipping portfolio projects and submitting tailored applications."}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                onClick={() => onNavigate("learn")}
                className="px-4 py-2.5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2"
              >
                <span>Close Top Skill Gap</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => onNavigate("agent")}
                className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                Ask AI Career Agent
              </button>
            </div>
          </div>

          {/* Career Readiness Score Breakdown */}
          <div className="lg:col-span-5 rounded-xl bg-[#13294B] p-6 border border-white/10">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-xs text-slate-300">Career Readiness Score</div>
                <div className="text-sm font-semibold text-violet-300 mt-0.5">
                  {readiness.levelLabel}
                </div>
              </div>
              <div className="font-mono tabular-nums text-4xl font-bold text-white">
                {readiness.totalScore}
                <span className="text-lg font-normal text-slate-300">/100</span>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {[
                { label: "Skill Coverage", value: readiness.skillScore, max: 35 },
                { label: "Roadmap Milestones", value: readiness.roadmapScore, max: 25 },
                { label: "Portfolio Projects", value: readiness.projectScore, max: 20 },
                { label: "Identity & Applications", value: readiness.identityScore, max: 20 },
              ].map((dim) => {
                const pct = Math.round((dim.value / dim.max) * 100);
                return (
                  <div key={dim.label}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-200">{dim.label}</span>
                      <span className="font-mono tabular-nums text-slate-300">
                        {dim.value} / {dim.max} pts
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#8B5CF6] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Personalized Daily Goals */}
        <section className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0B162C]">
                Personalized Daily Goals
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Small daily wins compound into internship readiness
              </p>
            </div>
            <div className="font-mono tabular-nums text-sm font-semibold text-[#6D28D9]">
              {completedGoals} / {totalGoals} done
            </div>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {state.dailyGoals.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                No daily goals yet. Add one below to set today&apos;s focus.
              </div>
            ) : (
              state.dailyGoals.map((goal) => (
                <div
                  key={goal.id}
                  className="py-3.5 flex items-center justify-between gap-4 group"
                >
                  <button
                    onClick={() => toggleGoal(goal.id)}
                    className="flex items-start gap-3 text-left flex-1 min-w-0"
                  >
                    <span
                      className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        goal.completed
                          ? "bg-[#6D28D9] border-[#6D28D9] text-white"
                          : "border-slate-300 bg-white hover:border-[#6D28D9]"
                      }`}
                    >
                      {goal.completed && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-medium ${
                          goal.completed ? "line-through text-slate-400" : "text-[#0B162C]"
                        }`}
                      >
                        {goal.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {goal.category} · <span className="font-mono tabular-nums">{goal.minutes} min</span>
                      </div>
                    </div>
                  </button>
                  <button
                    onClick={() => deleteGoal(goal.id)}
                    aria-label={`Remove ${goal.title}`}
                    className="p-2 text-slate-400 hover:text-rose-600 rounded-md transition-colors shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={addGoal} className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={newGoalTitle}
              onChange={(e) => setNewGoalTitle(e.target.value)}
              placeholder="Add today's study or career goal..."
              className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B162C] placeholder:text-slate-400 focus:outline-none focus:border-[#6D28D9]"
            />
            <select
              value={newGoalCategory}
              onChange={(e) => setNewGoalCategory(e.target.value)}
              aria-label="Goal category"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B162C] bg-white focus:outline-none focus:border-[#6D28D9]"
            >
              <option value="Learn">Learn</option>
              <option value="Project">Project</option>
              <option value="Resume">Resume</option>
              <option value="Apply">Apply</option>
            </select>
            <input
              type="number"
              min={10}
              max={240}
              step={5}
              value={newGoalMinutes}
              onChange={(e) => setNewGoalMinutes(Number(e.target.value))}
              aria-label="Estimated minutes"
              className="w-20 rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-[#0B162C] focus:outline-none focus:border-[#6D28D9]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0B162C] hover:bg-[#13294B] text-white text-sm font-medium whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Add Goal</span>
            </button>
          </form>
        </section>

        {/* Priority Skill Gap Snapshot */}
        <section className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0B162C]">
                  Skill Gap Detection
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Versus {track.title} benchmark
                </p>
              </div>
              <button
                onClick={() => onNavigate("learn")}
                className="text-xs font-semibold text-[#6D28D9] hover:text-[#5B21B6] whitespace-nowrap shrink-0"
              >
                Inspect All
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {readiness.skillGaps.slice(0, 4).map((item) => (
                <div key={item.skill}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-medium text-[#0B162C]">{item.skill}</span>
                    <span className="text-xs text-slate-500 font-mono tabular-nums">
                      {item.current}% / {item.target}% ·{" "}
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
                    </span>
                  </div>
                  <div className="relative h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#6D28D9] transition-all duration-300"
                      style={{ width: `${item.current}%` }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-[#0B162C]"
                      style={{ left: `${item.target}%` }}
                      title={`Target: ${item.target}%`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Black marker indicates role target</span>
            <button
              onClick={() => onNavigate("roadmap")}
              className="font-semibold text-[#0B162C] hover:text-[#6D28D9] inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>View Roadmap</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      </div>

      {/* Bottom Action Strip: Smart Project + Matched Internship + Quick Module Jumps */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {recommendedProject && (
          <div className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-[#6D28D9]">
                Smart Project Recommendation · {recommendedProject.difficulty}
              </div>
              <h3 className="font-display text-base font-semibold text-[#0B162C] mt-1.5">
                {recommendedProject.title}
              </h3>
              <p className="text-sm text-slate-600 mt-2 line-clamp-2">
                {recommendedProject.summary}
              </p>
              <div className="mt-3 text-xs text-slate-500">
                Closes gaps: {recommendedProject.skillsClosed.join(" · ")}
              </div>
            </div>
            <button
              onClick={() => onNavigate("projects")}
              className="mt-5 w-full py-2 px-4 rounded-lg border border-slate-200 hover:border-[#6D28D9] text-sm font-medium text-[#0B162C] hover:text-[#6D28D9] transition-colors whitespace-nowrap"
            >
              Open Project Workspace
            </button>
          </div>
        )}

        {topJob && (
          <div className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-[#6D28D9]">
                Top Matched Opportunity ·{" "}
                <span className="font-mono tabular-nums">
                  {computeJobMatchPercent(topJob.requiredSkills, state.skills)}% skill fit
                </span>
              </div>
              <h3 className="font-display text-base font-semibold text-[#0B162C] mt-1.5">
                {topJob.title}
              </h3>
              <p className="text-sm text-slate-600 mt-2">
                {topJob.company} · {topJob.location} · {topJob.compensation}
              </p>
              <div className="mt-3 text-xs text-slate-500">
                Requires: {topJob.requiredSkills.slice(0, 3).join(" · ")}
              </div>
            </div>
            <button
              onClick={() => onNavigate("jobs")}
              className="mt-5 w-full py-2 px-4 rounded-lg border border-slate-200 hover:border-[#6D28D9] text-sm font-medium text-[#0B162C] hover:text-[#6D28D9] transition-colors whitespace-nowrap"
            >
              Explore Internships & Jobs
            </button>
          </div>
        )}

        <div className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-[#6D28D9]">
              Professional Identity · Live Resume
            </div>
            <h3 className="font-display text-base font-semibold text-[#0B162C] mt-1.5">
              Resume & Portfolio Readiness
            </h3>
            <p className="text-sm text-slate-600 mt-2">
              {state.projects.filter((p) => p.status === "Shipped").length} shipped project synced ·{" "}
              {state.profile.experiences.length} experience entries ·{" "}
              {state.profile.profileChecklist.filter((c) => c.done).length}/
              {state.profile.profileChecklist.length} checklist items
            </p>
          </div>
          <button
            onClick={() => onNavigate("identity")}
            className="mt-5 w-full py-2 px-4 rounded-lg bg-[#0B162C] hover:bg-[#13294B] text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            Edit & Export Resume
          </button>
        </div>
      </div>
    </div>
  );
};
