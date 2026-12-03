import { CareerOSState, CareerTrack } from "../types";
import { CAREER_TRACKS } from "../data/careerData";

export interface ReadinessBreakdown {
  totalScore: number; // 0 - 100
  skillScore: number; // 0 - 35
  roadmapScore: number; // 0 - 25
  projectScore: number; // 0 - 20
  identityScore: number; // 0 - 20
  levelLabel: "Exploring" | "Building Momentum" | "Internship Ready" | "Standout Candidate";
  skillGaps: {
    skill: string;
    current: number;
    target: number;
    gap: number;
    severity: "Critical" | "Moderate" | "On Track";
  }[];
}

export function getActiveTrack(state: CareerOSState): CareerTrack {
  const all = [...CAREER_TRACKS, ...state.customTracks];
  return all.find((t) => t.id === state.targetCareerId) ?? CAREER_TRACKS[0];
}

export function computeReadiness(state: CareerOSState): ReadinessBreakdown {
  const track = getActiveTrack(state);

  // 1. Skill Coverage (35 pts)
  const skillRatios = track.requiredSkills.map((req) => {
    const current = state.skills[req.name] ?? 0;
    return Math.min(1, current / Math.max(1, req.targetLevel));
  });
  const avgSkillRatio =
    skillRatios.length > 0
      ? skillRatios.reduce((acc, r) => acc + r, 0) / skillRatios.length
      : 0;
  const skillScore = Math.round(avgSkillRatio * 35);

  // 2. Roadmap Progress (25 pts)
  const trackMilestones = state.milestones.filter((m) => m.careerId === track.id);
  const completedMilestones = trackMilestones.filter((m) => m.completed).length;
  const roadmapRatio =
    trackMilestones.length > 0 ? completedMilestones / trackMilestones.length : 0.25;
  const roadmapScore = Math.round(roadmapRatio * 25);

  // 3. Portfolio Proof (20 pts)
  const shippedCount = state.projects.filter((p) => p.status === "Shipped").length;
  const inProgressCount = state.projects.filter((p) => p.status === "In Progress").length;
  const rawProjectPts = Math.min(20, shippedCount * 8 + inProgressCount * 4);
  const projectScore = Math.round(rawProjectPts);

  // 4. Identity & Pipeline (20 pts)
  let identityPts = 0;
  if (state.profile.summary.trim().length > 40) identityPts += 4;
  if (state.profile.githubUrl.trim().length > 8) identityPts += 3;
  if (state.profile.linkedinUrl.trim().length > 8) identityPts += 3;
  if (state.profile.experiences.length > 0) identityPts += 4;
  const activeApps = state.jobs.filter((j) =>
    ["Applied", "Interviewing", "Offer"].includes(j.status)
  ).length;
  const activeOpps = state.opportunities.filter((o) =>
    ["Applying", "Submitted"].includes(o.status)
  ).length;
  identityPts += Math.min(6, (activeApps + activeOpps) * 2);
  const identityScore = Math.min(20, identityPts);

  const totalScore = Math.min(100, skillScore + roadmapScore + projectScore + identityScore);

  const levelLabel: ReadinessBreakdown["levelLabel"] =
    totalScore >= 80
      ? "Standout Candidate"
      : totalScore >= 60
        ? "Internship Ready"
        : totalScore >= 40
          ? "Building Momentum"
          : "Exploring";

  const skillGaps = track.requiredSkills
    .map((req) => {
      const current = state.skills[req.name] ?? 0;
      const gap = Math.max(0, req.targetLevel - current);
      const severity: "Critical" | "Moderate" | "On Track" =
        gap >= 30 ? "Critical" : gap >= 12 ? "Moderate" : "On Track";
      return {
        skill: req.name,
        current,
        target: req.targetLevel,
        gap,
        severity,
      };
    })
    .sort((a, b) => b.gap - a.gap);

  return {
    totalScore,
    skillScore,
    roadmapScore,
    projectScore,
    identityScore,
    levelLabel,
    skillGaps,
  };
}

export function computeJobMatchPercent(
  requiredSkills: string[],
  studentSkills: Record<string, number>
): number {
  if (requiredSkills.length === 0) return 75;
  const total = requiredSkills.reduce((acc, skill) => {
    const val = studentSkills[skill] ?? 25;
    return acc + Math.min(100, (val / 75) * 100);
  }, 0);
  return Math.round(total / requiredSkills.length);
}
