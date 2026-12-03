import React, { useState } from "react";
import { Check, Copy, Loader2, Search, Sparkles } from "lucide-react";
import { CareerOSState, JobListing } from "../types";
import { computeJobMatchPercent, getActiveTrack } from "../lib/readiness";

interface JobsModuleProps {
  state: CareerOSState;
  setState: React.Dispatch<React.SetStateAction<CareerOSState>>;
}

export const JobsModule: React.FC<JobsModuleProps> = ({ state, setState }) => {
  const track = getActiveTrack(state);
  const [typeFilter, setTypeFilter] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [generatingForId, setGeneratingForId] = useState<string | null>(null);
  const [coverNote, setCoverNote] = useState<{
    jobId: string;
    subjectLine: string;
    noteBody: string;
  } | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleJobs = [...state.jobs]
    .filter((job) => {
      const matchesType = typeFilter === "All" || job.type === typeFilter;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        job.requiredSkills.some((s) => s.toLowerCase().includes(q));
      return matchesType && matchesQuery;
    })
    .sort(
      (a, b) =>
        computeJobMatchPercent(b.requiredSkills, state.skills) -
        computeJobMatchPercent(a.requiredSkills, state.skills)
    );

  const updateJobStatus = (id: string, status: JobListing["status"]) => {
    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) => (j.id === id ? { ...j, status } : j)),
    }));
  };

  const updateJobNotes = (id: string, notes: string) => {
    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) => (j.id === id ? { ...j, notes } : j)),
    }));
  };

  const generateCoverNote = async (job: JobListing) => {
    setGeneratingForId(job.id);
    setAiError(null);
    try {
      const shippedTitles = state.projects
        .filter((p) => p.status === "Shipped" || p.status === "In Progress")
        .map((p) => `${p.title} (${p.techStack.slice(0, 3).join(", ")})`);

      const res = await fetch("/api/ai/cover-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: state.profile.name,
          major: state.profile.major,
          targetCareer: track.title,
          projects: shippedTitles,
          roleTitle: job.title,
          company: job.company,
          requirements: job.requiredSkills,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate cover note.");
      }
      setCoverNote({
        jobId: job.id,
        subjectLine: data.subjectLine,
        noteBody: data.noteBody,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Could not generate cover note.");
    } finally {
      setGeneratingForId(null);
    }
  };

  const copyNote = async (jobId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(jobId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-white border border-slate-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="text-xs font-medium text-[#6D28D9]">
              Skill-Matched Roles · Pipeline Tracker
            </div>
            <h1 className="font-display text-xl font-bold text-[#0B162C] mt-1">
              Internships &amp; Jobs
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Roles are ranked automatically by your live skill match percentage. Track applications and draft tailored recruiter outreach notes with AI.
            </p>
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums">
            {state.jobs.filter((j) => ["Applied", "Interviewing", "Offer"].includes(j.status)).length} active applications
          </div>
        </div>

        <div className="mt-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search role, company, or skill..."
              className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm text-[#0B162C] focus:outline-none focus:border-[#6D28D9]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {["All", "Internship", "New Grad", "Part-Time"].map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === t
                    ? "bg-white text-[#0B162C] shadow-xs"
                    : "text-slate-600 hover:text-[#0B162C]"
                }`}
              >
                {t}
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

      <div className="space-y-4">
        {visibleJobs.map((job) => {
          const match = computeJobMatchPercent(job.requiredSkills, state.skills);
          const matchedSkills = job.requiredSkills.filter(
            (s) => (state.skills[s] ?? 0) >= 55
          );
          const missingSkills = job.requiredSkills.filter(
            (s) => (state.skills[s] ?? 0) < 55
          );
          const activeCover = coverNote?.jobId === job.id ? coverNote : null;

          return (
            <article
              key={job.id}
              className="rounded-xl bg-white border border-slate-200 p-6 space-y-4"
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="text-xs text-slate-500">
                    {job.company} · {job.location} ({job.remoteMode}) · {job.type} ·{" "}
                    <span className="font-mono tabular-nums font-semibold text-[#6D28D9]">
                      {match}% skill match
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#0B162C]">
                    {job.title}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                    {job.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <select
                    value={job.status}
                    onChange={(e) =>
                      updateJobStatus(job.id, e.target.value as JobListing["status"])
                    }
                    aria-label={`Pipeline status for ${job.title}`}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold bg-white ${
                      job.status === "Applied" || job.status === "Interviewing"
                        ? "border-violet-200 text-[#6D28D9]"
                        : job.status === "Offer"
                          ? "border-emerald-200 text-emerald-700"
                          : "border-slate-200 text-[#0B162C]"
                    }`}
                  >
                    <option value="Explore">Explore</option>
                    <option value="Saved">Saved</option>
                    <option value="Applied">Applied</option>
                    <option value="Interviewing">Interviewing</option>
                    <option value="Offer">Offer</option>
                  </select>
                  <button
                    onClick={() => generateCoverNote(job)}
                    disabled={generatingForId === job.id}
                    className="px-3.5 py-2 rounded-lg bg-[#0B162C] hover:bg-[#13294B] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {generatingForId === job.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    <span>AI Tailored Note</span>
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div>
                    <span className="text-slate-500">Compensation:</span>{" "}
                    <span className="font-medium text-[#0B162C]">{job.compensation}</span> ·{" "}
                    <span className="text-slate-500">Posted {job.posted}</span>
                  </div>
                  <div className="text-slate-600">
                    Matched:{" "}
                    <span className="text-emerald-700 font-medium">
                      {matchedSkills.length > 0 ? matchedSkills.join(" · ") : "Building foundation"}
                    </span>
                    {missingSkills.length > 0 && (
                      <>
                        {" "}
                        · Strengthen:{" "}
                        <span className="text-amber-700 font-medium">
                          {missingSkills.join(" · ")}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  value={job.notes ?? ""}
                  onChange={(e) => updateJobNotes(job.id, e.target.value)}
                  placeholder="Add application note or referral contact..."
                  className="md:w-72 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-[#0B162C] focus:outline-none focus:border-[#6D28D9]"
                />
              </div>

              {activeCover && (
                <div className="rounded-xl bg-[#0B162C] text-white p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-xs font-semibold text-violet-300">
                      Subject: {activeCover.subjectLine}
                    </div>
                    <button
                      onClick={() =>
                        copyNote(
                          job.id,
                          `Subject: ${activeCover.subjectLine}\n\n${activeCover.noteBody}`
                        )
                      }
                      className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-medium inline-flex items-center gap-1"
                    >
                      {copiedId === job.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-300" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy Note</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                    {activeCover.noteBody}
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
