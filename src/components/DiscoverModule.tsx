import React, { useState } from "react";
import { CheckCircle2, Compass, Loader2, Sparkles } from "lucide-react";
import { CAREER_TRACKS } from "../data/careerData";
import { CareerOSState, CareerTrack, ModuleId } from "../types";

interface DiscoverModuleProps {
  state: CareerOSState;
  setState: React.Dispatch<React.SetStateAction<CareerOSState>>;
  onNavigate: (module: ModuleId) => void;
}

interface AiRecommendation {
  title: string;
  matchScore: number;
  rationale: string;
  missingSkills: string[];
  firstStep: string;
}

const INTEREST_OPTIONS = [
  "AI & Data",
  "Web Apps",
  "Backend Systems",
  "UI Craft",
  "Mathematics",
  "Cloud & Security",
  "User Research",
  "Research",
  "Startups",
  "Automation",
];

export const DiscoverModule: React.FC<DiscoverModuleProps> = ({
  state,
  setState,
  onNavigate,
}) => {
  const [selectedField, setSelectedField] = useState<string>("All");
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiRecommendations, setAiRecommendations] = useState<AiRecommendation[]>([]);

  const allTracks: CareerTrack[] = [...CAREER_TRACKS, ...state.customTracks];
  const fields = ["All", ...Array.from(new Set(allTracks.map((t) => t.field)))];

  const computeLocalFit = (track: CareerTrack) => {
    const interestHits = track.interests.filter((i) =>
      state.profile.interests.includes(i)
    ).length;
    const skillAvg =
      track.requiredSkills.reduce(
        (acc, req) => acc + Math.min(1, (state.skills[req.name] ?? 20) / req.targetLevel),
        0
      ) / Math.max(1, track.requiredSkills.length);
    return Math.min(98, Math.round(45 + interestHits * 9 + skillAvg * 35));
  };

  const filteredTracks = allTracks
    .filter((t) => selectedField === "All" || t.field === selectedField)
    .sort((a, b) => computeLocalFit(b) - computeLocalFit(a));

  const toggleInterest = (interest: string) => {
    setState((prev) => {
      const exists = prev.profile.interests.includes(interest);
      return {
        ...prev,
        profile: {
          ...prev.profile,
          interests: exists
            ? prev.profile.interests.filter((i) => i !== interest)
            : [...prev.profile.interests, interest],
        },
      };
    });
  };

  const selectTargetCareer = (trackId: string) => {
    setState((prev) => ({ ...prev, targetCareerId: trackId }));
  };

  const adoptAiTrack = (rec: AiRecommendation) => {
    const existing = allTracks.find(
      (t) => t.title.toLowerCase() === rec.title.toLowerCase()
    );
    if (existing) {
      selectTargetCareer(existing.id);
      return;
    }

    const newId = `custom-${rec.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    const newTrack: CareerTrack = {
      id: newId,
      title: rec.title,
      field: "AI Discovered Path",
      summary: rec.rationale,
      avgEntrySalary: "Competitive Entry Level",
      demandOutlook: "High Growth",
      interests: state.profile.interests,
      requiredSkills: rec.missingSkills.slice(0, 5).map((s) => ({
        name: s,
        targetLevel: 75,
        category: "Core",
      })),
    };

    setState((prev) => ({
      ...prev,
      customTracks: [...prev.customTracks, newTrack],
      targetCareerId: newId,
    }));
  };

  const runAiDiscovery = async () => {
    setLoadingAi(true);
    setAiError(null);
    try {
      const topSkills = Object.entries(state.skills)
        .filter(([, score]) => score >= 45)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([name]) => name);

      const res = await fetch("/api/ai/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          major: state.profile.major,
          year: state.profile.year,
          interests: state.profile.interests,
          currentSkills: topSkills,
          workStyle: state.profile.workStyle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate career matches.");
      }
      setAiSummary(data.summary);
      setAiRecommendations(data.recommendations || []);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Could not reach AI Discovery service.");
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Profile Discovery Form */}
      <section className="rounded-xl bg-white border border-slate-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h1 className="font-display text-xl font-bold text-[#0B162C]">
              Career Discovery Studio
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Calibrate your academic background and interests to discover best-fit roles and instant skill benchmarks.
            </p>
          </div>
          <button
            onClick={runAiDiscovery}
            disabled={loadingAi}
            className="px-4 py-2.5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2"
          >
            {loadingAi ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>{loadingAi ? "Analyzing Profile..." : "Run AI Career Match"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-5">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Academic Major
            </label>
            <input
              type="text"
              value={state.profile.major}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, major: e.target.value },
                }))
              }
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B162C] focus:outline-none focus:border-[#6D28D9]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Academic Year
            </label>
            <select
              value={state.profile.year}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  profile: {
                    ...prev.profile,
                    year: e.target.value as typeof prev.profile.year,
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B162C] bg-white focus:outline-none focus:border-[#6D28D9]"
            >
              <option value="Freshman">Freshman</option>
              <option value="Sophomore">Sophomore</option>
              <option value="Junior">Junior</option>
              <option value="Senior">Senior</option>
              <option value="Graduate">Graduate</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Preferred Work Style
            </label>
            <input
              type="text"
              value={state.profile.workStyle}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, workStyle: e.target.value },
                }))
              }
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-[#0B162C] focus:outline-none focus:border-[#6D28D9]"
            />
          </div>
        </div>

        <div className="mt-5">
          <div className="text-xs font-medium text-slate-600 mb-2">
            Select Your Interests (updates fit ranking automatically)
          </div>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((interest) => {
              const active = state.profile.interests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() => toggleInterest(interest)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-[#0B162C] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {interest}
                </button>
              );
            })}
          </div>
        </div>

        {aiError && (
          <div className="mt-5 rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {aiError}
          </div>
        )}
      </section>

      {/* AI Discovery Results */}
      {aiRecommendations.length > 0 && (
        <section className="rounded-xl bg-[#0B162C] text-white p-6 space-y-5">
          <div>
            <div className="text-xs font-medium text-violet-300">
              Gemini AI Personalized Career Assessment
            </div>
            <p className="text-sm text-slate-200 mt-1 leading-relaxed">{aiSummary}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {aiRecommendations.map((rec) => (
              <div
                key={rec.title}
                className="rounded-xl bg-[#13294B] border border-white/10 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-violet-300">
                    <span>AI Match</span>
                    <span className="font-mono tabular-nums font-semibold">
                      {rec.matchScore}% fit
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-white mt-1.5">
                    {rec.title}
                  </h3>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">{rec.rationale}</p>
                  <div className="mt-3 text-xs text-slate-300">
                    Key gaps: {rec.missingSkills.join(" · ")}
                  </div>
                  <div className="mt-2 text-xs text-violet-200">
                    Next 30 days: {rec.firstStep}
                  </div>
                </div>
                <button
                  onClick={() => adoptAiTrack(rec)}
                  className="mt-4 w-full py-2 px-3 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  Set as Active Target Career
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Career Catalog */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-[#0B162C]">
            Explore Career Pathways
          </h2>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {fields.map((field) => (
              <button
                key={field}
                onClick={() => setSelectedField(field)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedField === field
                    ? "bg-white text-[#0B162C] shadow-xs"
                    : "text-slate-600 hover:text-[#0B162C]"
                }`}
              >
                {field}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTracks.map((track) => {
            const isSelected = state.targetCareerId === track.id;
            const fit = computeLocalFit(track);
            return (
              <div
                key={track.id}
                className={`rounded-xl bg-white p-6 flex flex-col justify-between transition-colors ${
                  isSelected
                    ? "border-2 border-[#6D28D9]"
                    : "border border-slate-200 hover:border-slate-300"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{track.field}</span>
                    <span className="font-mono tabular-nums font-semibold text-[#6D28D9]">
                      {fit}% match
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#0B162C] mt-1.5">
                    {track.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{track.summary}</p>
                  <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1.5">
                    <div>
                      Entry Compensation:{" "}
                      <span className="text-[#0B162C] font-medium">{track.avgEntrySalary}</span>
                    </div>
                    <div>
                      Outlook: <span className="text-[#0B162C] font-medium">{track.demandOutlook}</span>
                    </div>
                    <div>
                      Core Skills:{" "}
                      <span className="text-[#0B162C]">
                        {track.requiredSkills.map((s) => s.name).join(" · ")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2">
                  <button
                    onClick={() => selectTargetCareer(track.id)}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1.5 ${
                      isSelected
                        ? "bg-[#6D28D9] text-white"
                        : "bg-[#0B162C] hover:bg-[#13294B] text-white"
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Active Target</span>
                      </>
                    ) : (
                      <>
                        <Compass className="h-3.5 w-3.5" />
                        <span>Select Career</span>
                      </>
                    )}
                  </button>
                  {isSelected && (
                    <button
                      onClick={() => onNavigate("roadmap")}
                      className="py-2 px-3 rounded-lg border border-slate-200 hover:border-[#6D28D9] text-xs font-medium text-[#0B162C] whitespace-nowrap"
                    >
                      Roadmap
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
