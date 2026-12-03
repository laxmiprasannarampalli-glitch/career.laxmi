export type ModuleId =
  | "dashboard"
  | "discover"
  | "roadmap"
  | "learn"
  | "projects"
  | "opportunities"
  | "identity"
  | "jobs"
  | "agent";

export type RoadmapPhase =
  | "Foundation"
  | "Core Engineering"
  | "Specialization"
  | "Interview Prep";

export interface SkillRequirement {
  name: string;
  targetLevel: number; // 0-100
  category: string;
}

export interface CareerTrack {
  id: string;
  title: string;
  field: string;
  summary: string;
  avgEntrySalary: string;
  demandOutlook: string;
  interests: string[];
  requiredSkills: SkillRequirement[];
}

export interface RoadmapMilestone {
  id: string;
  careerId: string;
  phase: RoadmapPhase;
  title: string;
  description: string;
  durationWeeks: number;
  skillTag: string;
  completed: boolean;
  isCustom?: boolean;
}

export interface LearningResource {
  id: string;
  title: string;
  provider: string;
  skill: string;
  format: string;
  duration: string;
  cost: "Free";
  url: string;
  completed: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  summary: string;
  techStack: string[];
  skillsClosed: string[];
  deliverables: { id: string; text: string; done: boolean }[];
  estimatedHours: number;
  status: "Not Started" | "In Progress" | "Shipped";
  repoUrl?: string;
  demoUrl?: string;
  careerId?: string;
}

export interface OpportunityItem {
  id: string;
  title: string;
  organizer: string;
  category: "Hackathon" | "Open Source" | "Fellowship" | "Competition";
  deadline: string;
  location: string;
  stipendOrPrize: string;
  skills: string[];
  url: string;
  status: "Explore" | "Saved" | "Applying" | "Submitted";
}

export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  type: "Internship" | "New Grad" | "Part-Time";
  remoteMode: "Remote" | "Hybrid" | "On-site";
  compensation: string;
  posted: string;
  careerIds: string[];
  requiredSkills: string[];
  description: string;
  status: "Explore" | "Saved" | "Applied" | "Interviewing" | "Offer";
  notes?: string;
}

export interface DailyGoal {
  id: string;
  title: string;
  category: string;
  minutes: number;
  completed: boolean;
}

export interface ResumeEducation {
  school: string;
  degree: string;
  graduation: string;
  gpa: string;
  coursework: string;
}

export interface ResumeExperience {
  id: string;
  role: string;
  organization: string;
  period: string;
  bullets: string[];
}

export interface StudentProfile {
  name: string;
  email: string;
  location: string;
  major: string;
  year: "Freshman" | "Sophomore" | "Junior" | "Senior" | "Graduate";
  workStyle: string;
  interests: string[];
  avatarUrl: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  summary: string;
  education: ResumeEducation;
  experiences: ResumeExperience[];
  profileChecklist: {
    id: string;
    label: string;
    done: boolean;
  }[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
}

export interface CareerOSState {
  profile: StudentProfile;
  targetCareerId: string;
  skills: Record<string, number>; // skillName -> 0..100
  milestones: RoadmapMilestone[];
  resources: LearningResource[];
  projects: ProjectItem[];
  opportunities: OpportunityItem[];
  jobs: JobListing[];
  dailyGoals: DailyGoal[];
  chatHistory: ChatMessage[];
  customTracks: CareerTrack[];
}
