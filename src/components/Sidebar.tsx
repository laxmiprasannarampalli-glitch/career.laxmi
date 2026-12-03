import React from "react";
import {
  Bot,
  Briefcase,
  Compass,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Map,
  Sparkles,
  Trophy,
  UserCheck,
  X,
} from "lucide-react";
import { ModuleId } from "../types";

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  readinessScore: number;
  targetCareerTitle: string;
  studentName: string;
  studentMajor: string;
  avatarUrl: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: ModuleId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "discover", label: "Discover", icon: Compass },
  { id: "roadmap", label: "Career Roadmap", icon: Map },
  { id: "learn", label: "Learn & Upskill", icon: GraduationCap },
  { id: "projects", label: "Build Projects", icon: FolderKanban },
  { id: "opportunities", label: "Opportunities", icon: Trophy },
  { id: "identity", label: "Professional Identity", icon: UserCheck },
  { id: "jobs", label: "Internships & Jobs", icon: Briefcase },
  { id: "agent", label: "AI Career Agent", icon: Bot },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  readinessScore,
  targetCareerTitle,
  studentName,
  studentMajor,
  avatarUrl,
  mobileOpen,
  onCloseMobile,
}) => {
  const navContent = (
    <div className="flex h-full flex-col bg-[#0B162C] text-white w-[264px] shrink-0">
      <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
        <button
          onClick={() => {
            onSelectModule("dashboard");
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] rounded-md"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6D28D9] text-white shrink-0">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            CareerOS
          </span>
        </button>
        <button
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 min-h-[40px] min-w-[40px] flex items-center justify-center"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-5 py-4 border-b border-white/10">
        <div className="text-xs text-slate-300 mb-1">Active Target Role</div>
        <div className="text-sm font-semibold text-white truncate" title={targetCareerTitle}>
          {targetCareerTitle}
        </div>
        <div className="mt-3 flex items-center justify-between text-xs">
          <span className="text-slate-300">Career Readiness</span>
          <span className="font-mono tabular-nums font-semibold text-violet-300">
            {readinessScore}%
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#7C3AED] transition-all duration-300"
            style={{ width: `${readinessScore}%` }}
          />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="CareerOS modules">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectModule(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] ${
                isActive
                  ? "bg-[#6D28D9] text-white"
                  : "text-slate-300 hover:text-white hover:bg-white/10"
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-white" : "text-slate-400"}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        <button
          onClick={() => {
            onSelectModule("identity");
            onCloseMobile();
          }}
          className="w-full flex items-center gap-3 rounded-lg p-2 hover:bg-white/10 transition-colors text-left"
        >
          <img
            src={avatarUrl}
            alt={studentName}
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-lg object-cover bg-[#13294B] shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-white truncate">{studentName}</div>
            <div className="text-xs text-slate-300 truncate">{studentMajor}</div>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block h-screen sticky top-0 no-print">{navContent}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-[#0B162C]/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
};
