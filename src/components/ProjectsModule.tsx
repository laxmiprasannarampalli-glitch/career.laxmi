import React, { useState } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import { CareerOSState, ProjectItem } from "../types";
import { ReadinessBreakdown, getActiveTrack } from "../lib/readiness";

interface ProjectsModuleProps {
  state: CareerOSState;
  setState: React.Dispatch<React.SetStateAction<CareerOSState>>;
  readiness: ReadinessBreakdown;
}

export const ProjectsModule: React.FC<ProjectsModuleProps> = ({
  state,
  setState,
  readiness,
}) => {
  const track = getActiveTrack(state);
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [difficultyChoice, setDifficultyChoice] = useState<"Beginner" | "Intermediate" | "Advanced">("Intermediate");
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const visibleProjects = state.projects.filter(
    (p) => statusFilter === "All" || p.status === statusFilter
  );

  const updateProjectStatus = (
    id: string,
    status: ProjectItem["status"]
  ) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, status } : p)),
    }));
  };

  const toggleDeliverable = (projectId: string, deliverableId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const updatedDeliverables = p.deliverables.map((d) =>
          d.id === deliverableId ? { ...d, done: !d.done } : d
        );
        const allDone = updatedDeliverables.every((d) => d.done);
        const anyDone = updatedDeliverables.some((d) => d.done);
        const autoStatus: ProjectItem["status"] = allDone
          ? "Shipped"
          : anyDone
            ? "In Progress"
            : p.status;
        return {
          ...p,
          deliverables: updatedDeliverables,
          status: autoStatus,
        };
      }),
    }));
  };

  const updateRepoUrl = (projectId: string, repoUrl: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, repoUrl } : p
      ),
    }));
  };

  const generateAiProject = async () => {
    setLoadingAi(true);
    setAiError(null);
    try {
      const missingSkills = readiness.skillGaps
        .filter((g) => g.gap > 0)
        .slice(0, 3)
        .map((g) => g.skill);

      const res = await fetch("/api/ai/project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetCareer: track.title,
          missingSkills,
          difficulty: difficultyChoice,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate project recommendation.");
      }

      const newProj: ProjectItem = {
        id: `p-ai-${Date.now()}`,
        title: data.title,
        difficulty: (["Beginner", "Intermediate", "Advanced"].includes(data.difficulty)
          ? data.difficulty
          : difficultyChoice) as ProjectItem["difficulty"],
        summary: data.summary,
        techStack: data.techStack || [],
        skillsClosed: data.skillsClosed || missingSkills,
        deliverables: (data.deliverables || []).map((text: string, i: number) => ({
          id: `d-ai-${Date.now()}-${i}`,
          text,
          done: false,
        })),
        estimatedHours: data.estimatedHours || 18,
        status: "Not Started",
        careerId: track.id,
      };

      setState((prev) => ({
        ...prev,
        projects: [newProj, ...prev.projects],
      }));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Could not generate project brief.");
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-white border border-slate-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#6D28D9]">
              Smart Project Recommendations · Auto-synced to Resume
            </div>
            <h1 className="font-display text-xl font-bold text-[#0B162C] mt-1">
              Build Projects
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Build portfolio projects tailored to close your current skill gaps. Shipped projects automatically appear on your Professional Identity resume.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={difficultyChoice}
              onChange={(e) =>
                setDifficultyChoice(e.target.value as "Beginner" | "Intermediate" | "Advanced")
              }
              aria-label="Project difficulty"
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-[#0B162C] bg-white"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <button
              onClick={generateAiProject}
              disabled={loadingAi}
              className="px-4 py-2.5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2"
            >
              {loadingAi ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>{loadingAi ? "Designing Spec..." : "Generate Smart Project"}</span>
            </button>
          </div>
        </div>

        <div className="mt-5 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            Shipped:{" "}
            <span className="font-mono tabular-nums font-semibold text-[#0B162C]">
              {state.projects.filter((p) => p.status === "Shipped").length}
            </span>{" "}
            · In Progress:{" "}
            <span className="font-mono tabular-nums font-semibold text-[#0B162C]">
              {state.projects.filter((p) => p.status === "In Progress").length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {["All", "Not Started", "In Progress", "Shipped"].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === status
                    ? "bg-white text-[#0B162C] shadow-xs"
                    : "text-slate-600 hover:text-[#0B162C]"
                }`}
              >
                {status}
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

      {/* Project Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {visibleProjects.map((project) => (
          <article
            key={project.id}
            className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between space-y-5"
          >
            <div>
              <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                <span>
                  {project.difficulty} ·{" "}
                  <span className="font-mono tabular-nums">~{project.estimatedHours} hrs</span>
                </span>
                <select
                  value={project.status}
                  onChange={(e) =>
                    updateProjectStatus(project.id, e.target.value as ProjectItem["status"])
                  }
                  aria-label={`Status for ${project.title}`}
                  className={`rounded-md border px-2.5 py-1 text-xs font-semibold bg-white ${
                    project.status === "Shipped"
                      ? "border-emerald-200 text-emerald-700"
                      : project.status === "In Progress"
                        ? "border-violet-200 text-[#6D28D9]"
                        : "border-slate-200 text-slate-600"
                  }`}
                >
                  <option value="Not Started">Not Started</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Shipped">Shipped</option>
                </select>
              </div>

              <h2 className="font-display text-lg font-bold text-[#0B162C] mt-2">
                {project.title}
              </h2>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                {project.summary}
              </p>

              <div className="mt-3 text-xs text-slate-500 space-y-1">
                <div>
                  Stack: <span className="text-[#0B162C] font-medium">{project.techStack.join(" · ")}</span>
                </div>
                <div>
                  Closes skill gaps:{" "}
                  <span className="text-[#6D28D9] font-medium">
                    {project.skillsClosed.join(" · ")}
                  </span>
                </div>
              </div>

              {/* Deliverables Checklist */}
              <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
                <div className="text-xs font-semibold text-[#0B162C]">
                  Implementation Deliverables
                </div>
                {project.deliverables.map((del) => (
                  <button
                    key={del.id}
                    onClick={() => toggleDeliverable(project.id, del.id)}
                    className="w-full flex items-start gap-2.5 text-left py-1 group"
                  >
                    <span
                      className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        del.done
                          ? "bg-[#6D28D9] border-[#6D28D9] text-white"
                          : "border-slate-300 bg-white group-hover:border-[#6D28D9]"
                      }`}
                    >
                      {del.done && <Check className="h-3 w-3" />}
                    </span>
                    <span
                      className={`text-xs ${
                        del.done ? "line-through text-slate-400" : "text-slate-700"
                      }`}
                    >
                      {del.text}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <label className="block text-xs font-medium text-slate-500 mb-1">
                GitHub Repository URL
              </label>
              <input
                type="url"
                value={project.repoUrl ?? ""}
                onChange={(e) => updateRepoUrl(project.id, e.target.value)}
                placeholder="https://github.com/username/project"
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-[#0B162C] focus:outline-none focus:border-[#6D28D9]"
              />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
