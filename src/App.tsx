/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from "react";
import { Menu } from "lucide-react";
import { useCareerOSState } from "./hooks/useCareerOSState";
import { computeReadiness, getActiveTrack } from "./lib/readiness";
import { ModuleId } from "./types";
import { Sidebar } from "./components/Sidebar";
import { DashboardModule } from "./components/DashboardModule";
import { DiscoverModule } from "./components/DiscoverModule";
import { RoadmapModule } from "./components/RoadmapModule";
import { LearnModule } from "./components/LearnModule";
import { ProjectsModule } from "./components/ProjectsModule";
import { OpportunitiesModule } from "./components/OpportunitiesModule";
import { IdentityModule } from "./components/IdentityModule";
import { JobsModule } from "./components/JobsModule";
import { AgentModule } from "./components/AgentModule";

const MODULE_TITLES: Record<ModuleId, string> = {
  dashboard: "Student Dashboard",
  discover: "Discover",
  roadmap: "Career Roadmap",
  learn: "Learn & Upskill",
  projects: "Build Projects",
  opportunities: "Opportunities",
  identity: "Professional Identity",
  jobs: "Internships & Jobs",
  agent: "AI Career Agent",
};

export default function App() {
  const { state, setState, resetDemoData } = useCareerOSState();
  const [activeModule, setActiveModule] = useState<ModuleId>("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeTrack = useMemo(() => getActiveTrack(state), [state]);
  const readiness = useMemo(() => computeReadiness(state), [state]);

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0B162C]">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        readinessScore={readiness.totalScore}
        targetCareerTitle={activeTrack.title}
        studentName={state.profile.name}
        studentMajor={state.profile.major}
        avatarUrl={state.profile.avatarUrl}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Single-Row Workspace Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-[#0B162C] hover:bg-slate-50 min-h-[40px] min-w-[40px] flex items-center justify-center shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                CareerOS
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-display font-semibold text-[#0B162C] truncate">
                {MODULE_TITLES[activeModule]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden md:block text-xs text-slate-500 whitespace-nowrap">
              Readiness:{" "}
              <span className="font-mono tabular-nums font-semibold text-[#6D28D9]">
                {readiness.totalScore}%
              </span>
            </div>
            <button
              onClick={() =>
                setActiveModule(activeModule === "agent" ? "dashboard" : "agent")
              }
              className="px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {activeModule === "agent" ? "Back to Dashboard" : "Ask AI Agent"}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 md:py-8">
          <div className="max-w-[1200px] mx-auto">
            {activeModule === "dashboard" && (
              <DashboardModule
                state={state}
                setState={setState}
                readiness={readiness}
                onNavigate={setActiveModule}
              />
            )}
            {activeModule === "discover" && (
              <DiscoverModule
                state={state}
                setState={setState}
                onNavigate={setActiveModule}
              />
            )}
            {activeModule === "roadmap" && (
              <RoadmapModule
                state={state}
                setState={setState}
                readiness={readiness}
              />
            )}
            {activeModule === "learn" && (
              <LearnModule
                state={state}
                setState={setState}
                readiness={readiness}
              />
            )}
            {activeModule === "projects" && (
              <ProjectsModule
                state={state}
                setState={setState}
                readiness={readiness}
              />
            )}
            {activeModule === "opportunities" && (
              <OpportunitiesModule state={state} setState={setState} />
            )}
            {activeModule === "identity" && (
              <IdentityModule
                state={state}
                setState={setState}
                onResetDemo={resetDemoData}
              />
            )}
            {activeModule === "jobs" && (
              <JobsModule state={state} setState={setState} />
            )}
            {activeModule === "agent" && (
              <AgentModule
                state={state}
                setState={setState}
                readiness={readiness}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
