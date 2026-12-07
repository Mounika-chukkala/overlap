import type { UserProfile } from "./types";

export const demoProfile: UserProfile = {
  name: "Aanya Iyer",
  email: "",
  city: "Bengaluru",
  hometown: "Chennai",
  highSchool: "",
  schools: ["IIT Madras"],
  degree: "B.Tech, Computer Science",
  gradYear: "2025",
  companies: ["Razorpay"],
  skills: ["TypeScript", "React", "Node.js", "PostgreSQL"],
  interests: ["football", "open source"],
  lookingFor: "a product engineer role",
  sectors: ["Fintech", "Devtools", "AI"],
  timeSpent: "I build small open-source tools on weekends and play football twice a week.",
  sample: true,
};

export function profileHash(profile: UserProfile): string {
  return JSON.stringify([
    profile.name,
    profile.city,
    profile.hometown,
    profile.highSchool,
    profile.schools,
    profile.degree,
    profile.gradYear,
    profile.companies,
    profile.skills,
    profile.interests,
    profile.lookingFor,
    profile.sectors,
    profile.timeSpent,
  ]);
}
