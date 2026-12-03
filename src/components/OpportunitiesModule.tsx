import React, { useState } from "react";
import { ExternalLink, Plus, Search } from "lucide-react";
import { CareerOSState, OpportunityItem } from "../types";

interface OpportunitiesModuleProps {
  state: CareerOSState;
  setState: React.Dispatch<React.SetStateAction<CareerOSState>>;
}

const CATEGORIES: ("All" | OpportunityItem["category"])[] = [
  "All",
  "Hackathon",
  "Open Source",
  "Fellowship",
  "Competition",
];

export const OpportunitiesModule: React.FC<OpportunitiesModuleProps> = ({
  state,
  setState,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<"All" | OpportunityItem["category"]>("All");
  const [query, setQuery] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newOrganizer, setNewOrganizer] = useState("");
  const [newCategory, setNewCategory] = useState<OpportunityItem["category"]>("Hackathon");
  const [newDeadline, setNewDeadline] = useState("");

  const visibleOpportunities = state.opportunities.filter((opp) => {
    const matchesCat = categoryFilter === "All" || opp.category === categoryFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      opp.title.toLowerCase().includes(q) ||
      opp.organizer.toLowerCase().includes(q) ||
      opp.skills.some((s) => s.toLowerCase().includes(q));
    return matchesCat && matchesQuery;
  });

  const updateStatus = (id: string, status: OpportunityItem["status"]) => {
    setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) =>
        o.id === id ? { ...o, status } : o
      ),
    }));
  };

  const addCustomOpportunity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newOrganizer.trim()) return;
    const item: OpportunityItem = {
      id: `opp-custom-${Date.now()}`,
      title: newTitle.trim(),
      organizer: newOrganizer.trim(),
      category: newCategory,
      deadline: newDeadline.trim() || "Rolling",
      location: "Campus / Remote",
      stipendOrPrize: "Experience & Portfolio Credit",
      skills: ["Teamwork", "Prototyping"],
      url: "https://mlh.io/",
      status: "Saved",
    };
    setState((prev) => ({
      ...prev,
      opportunities: [item, ...prev.opportunities],
    }));
    setNewTitle("");
    setNewOrganizer("");
    setNewDeadline("");
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-white border border-slate-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="text-xs font-medium text-[#6D28D9]">
              Hackathons · Open Source · Fellowships
            </div>
            <h1 className="font-display text-xl font-bold text-[#0B162C] mt-1">
              Opportunities Hub
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Discover high-leverage student programs, fellowships, and competitions to build real credentials before graduation.
            </p>
          </div>
          <button
            onClick={() => setShowAddForm((v) => !v)}
            className="px-4 py-2.5 rounded-lg bg-[#0B162C] hover:bg-[#13294B] text-white text-sm font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>{showAddForm ? "Close Form" : "Track Opportunity"}</span>
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={addCustomOpportunity}
            className="mt-5 pb-5 border-b border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
          >
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Program or hackathon title"
              required
              className="lg:col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B162C]"
            />
            <input
              type="text"
              value={newOrganizer}
              onChange={(e) => setNewOrganizer(e.target.value)}
              placeholder="Organizer"
              required
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B162C]"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as OpportunityItem["category"])}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B162C] bg-white"
            >
              <option value="Hackathon">Hackathon</option>
              <option value="Open Source">Open Source</option>
              <option value="Fellowship">Fellowship</option>
              <option value="Competition">Competition</option>
            </select>
            <div className="flex gap-2">
              <input
                type="text"
                value={newDeadline}
                onChange={(e) => setNewDeadline(e.target.value)}
                placeholder="Deadline"
                className="flex-1 min-w-0 rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B162C]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#6D28D9] text-white text-sm font-semibold whitespace-nowrap shrink-0"
              >
                Save
              </button>
            </div>
          </form>
        )}

        <div className="mt-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search fellowships, skills, organizers..."
              className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm text-[#0B162C] focus:outline-none focus:border-[#6D28D9]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? "bg-white text-[#0B162C] shadow-xs"
                    : "text-slate-600 hover:text-[#0B162C]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-xl bg-white border border-slate-200 divide-y divide-slate-100">
        {visibleOpportunities.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No opportunities match your filter. Try switching category or clearing search.
          </div>
        ) : (
          visibleOpportunities.map((opp) => (
            <div
              key={opp.id}
              className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="text-xs text-slate-500">
                  {opp.category} · {opp.organizer} · {opp.location} · Deadline:{" "}
                  <span className="font-medium text-[#0B162C]">{opp.deadline}</span>
                </div>
                <h2 className="font-display text-base font-bold text-[#0B162C]">
                  {opp.title}
                </h2>
                <div className="text-xs text-slate-600">
                  Award: <span className="font-medium text-[#6D28D9]">{opp.stipendOrPrize}</span> · Skills:{" "}
                  {opp.skills.join(" · ")}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <select
                  value={opp.status}
                  onChange={(e) =>
                    updateStatus(opp.id, e.target.value as OpportunityItem["status"])
                  }
                  aria-label={`Application status for ${opp.title}`}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold bg-white ${
                    opp.status === "Submitted"
                      ? "border-emerald-200 text-emerald-700"
                      : opp.status === "Applying"
                        ? "border-violet-200 text-[#6D28D9]"
                        : "border-slate-200 text-[#0B162C]"
                  }`}
                >
                  <option value="Explore">Explore</option>
                  <option value="Saved">Saved</option>
                  <option value="Applying">Applying</option>
                  <option value="Submitted">Submitted</option>
                </select>
                <a
                  href={opp.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-lg border border-slate-200 hover:border-[#0B162C] text-xs font-medium text-[#0B162C] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>Visit</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
};
