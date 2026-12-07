export const SECTORS = [
  "Fintech",
  "Devtools",
  "Consumer",
  "Climate",
  "B2B",
  "Health",
  "AI",
  "Logistics",
  "Education",
  "Deep tech",
] as const;

export type Sector = (typeof SECTORS)[number];

export type Stage = "Bootstrapped" | "Private" | "Public";

export type Reach = "plausible" | "long-shot";

export type Founder = {
  id: string;
  name: string;
  firstName: string;
  role: string;
  company: string;
  domain: string;
  website: string;
  oneLiner: string;
  sector: Sector;
  stage: Stage;
  reach: Reach;
  city: string;
  places: string[];
  about: string;
  experience: { role: string; org: string }[];
  education: string[];
  schools: string[];
  campusTies: string[];
  pastOrgs: string[];
  highSchool: string;
  interests: string[];
  themes: string[];
  whyOnList: string;
  ask: string;
  source: string;
};

export type UserProfile = {
  name: string;
  email: string;
  city: string;
  hometown: string;
  highSchool: string;
  schools: string[];
  degree: string;
  gradYear: string;
  companies: string[];
  skills: string[];
  interests: string[];
  lookingFor: string;
  sectors: Sector[];
  timeSpent: string;
  sample?: boolean;
};

export type OverlapKind =
  | "company"
  | "school"
  | "campus"
  | "highSchool"
  | "hometown"
  | "interest"
  | "city"
  | "skill"
  | "sector";

export type Overlap = {
  kind: OverlapKind;
  label: string;
  weight: number;
  detail: string;
  emailLine: string;
  personal: boolean;
};

export type Tone = "direct" | "short" | "warm";

export type RankedFounder = {
  founder: Founder;
  overlaps: Overlap[];
  score: number;
  rank: number;
};

export type Draft = {
  subject: string;
  body: string;
  tone: Tone;
  dirty: boolean;
  profileHash: string;
  usedFacts: string[];
};

export type OutreachStatus =
  | "drafted"
  | "test_sent"
  | "replied"
  | "meeting"
  | "passed";

export type Outreach = {
  status: OutreachStatus;
  note: string;
  updatedAt: string;
  testTo?: string;
};

export type Store = {
  v: 1;
  profile: UserProfile | null;
  drafts: Record<string, Draft>;
  outreach: Record<string, Outreach>;
};

export const STATUS_LABEL: Record<OutreachStatus, string> = {
  drafted: "Drafted",
  test_sent: "Test sent",
  replied: "Replied",
  meeting: "Meeting",
  passed: "Passed",
};
