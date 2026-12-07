import {
  canonCity,
  canonSchool,
  cityDisplay,
  norm,
  orgDisplay,
  orgsMatch,
  schoolDisplay,
  textHasPhrase,
  themesForSkill,
  INTEREST_ALIASES,
} from "./canon";
import { founders } from "./founders";
import type { Founder, Overlap, RankedFounder, Sector, UserProfile } from "./types";

export const WEIGHTS = {
  currentCompany: 52,
  school: 40,
  pastCompany: 36,
  campus: 32,
  highSchool: 30,
  hometown: 24,
  interest: 20,
  city: 8,
  sector: 8,
  skill: 6,
  skillCap: 12,
} as const;

const PRIORITY: Record<Overlap["kind"], number> = {
  company: 0,
  school: 1,
  campus: 2,
  highSchool: 3,
  hometown: 4,
  interest: 5,
  city: 6,
  skill: 7,
  sector: 8,
};

const SECTOR_PHRASE: Record<Sector, string> = {
  Fintech: "fintech",
  Devtools: "developer tools",
  Consumer: "consumer products",
  Climate: "climate and hardware",
  B2B: "B2B software",
  Health: "health products",
  AI: "AI",
  Logistics: "logistics",
  Education: "education products",
  "Deep tech": "deep tech",
};

function interestHit(profile: UserProfile, interest: string): boolean {
  const blob = `${profile.interests.join(" ")} ${profile.timeSpent}`;
  const phrases = INTEREST_ALIASES[interest] ?? [interest];
  return phrases.some((phrase) => textHasPhrase(blob, phrase));
}

function skillOverlap(profile: UserProfile, founder: Founder): Overlap | null {
  const skills: string[] = [];
  const themes = new Set<string>();
  for (const skill of profile.skills) {
    const matched = themesForSkill(skill).filter((theme) => founder.themes.includes(theme));
    if (matched.length) {
      skills.push(skill);
      matched.forEach((theme) => themes.add(theme));
    }
  }
  if (!skills.length) return null;
  const listed = skills.slice(0, 3).join(skills.length > 2 ? ", " : " and ");
  const pretty = skills.length > 2 ? listed.replace(/, ([^,]+)$/, ", and $1") : listed;
  const theme = THEME_PHRASE[[...themes][0] ?? ""] ?? [...themes][0] ?? "product";
  return {
    kind: "skill",
    label: theme,
    weight: Math.min(WEIGHTS.skillCap, WEIGHTS.skill * skills.length),
    personal: false,
    detail: `Your ${pretty} lines up with the work at ${founder.company}.`,
    emailLine: `I've been working with ${pretty}, which is close to the work at ${founder.company}.`,
  };
}

const THEME_PHRASE: Record<string, string> = {
  apis: "APIs",
  "developer tools": "Dev tools",
  payments: "payments",
  "machine learning": "machine-learning",
  "consumer apps": "consumer-product",
  infrastructure: "infrastructure",
  data: "data",
  investing: "investing",
  saas: "software",
  hardware: "hardware",
  space: "space",
};

export function overlapsFor(profile: UserProfile, founder: Founder): Overlap[] {
  const found: Overlap[] = [];
  const live = canonCity(profile.city);
  const home = canonCity(profile.hometown);
  const base = canonCity(founder.city);
  const ties = founder.places.map((place) => canonCity(place));

  for (const company of profile.companies) {
    if (orgsMatch(company, founder.company)) {
      const label = founder.company;
      found.push({
        kind: "company",
        label,
        weight: WEIGHTS.currentCompany,
        personal: true,
        detail: `You worked at ${label}, where ${founder.firstName} is a founder.`,
        emailLine: `I worked at ${label}.`,
      });
    }
    for (const past of founder.pastOrgs) {
      if (!orgsMatch(company, past) || orgsMatch(past, founder.company)) continue;
      const label = orgDisplay(past);
      found.push({
        kind: "company",
        label,
        weight: WEIGHTS.pastCompany,
        personal: true,
        detail: `You both spent time at ${label}.`,
        emailLine: `I also worked at ${label}.`,
      });
    }
  }

  for (const school of profile.schools) {
    const id = canonSchool(school);
    if (!id) continue;
    const display = schoolDisplay(id);
    if (founder.schools.includes(id)) {
      found.push({
        kind: "school",
        label: display,
        weight: WEIGHTS.school,
        personal: true,
        detail: `You both attended ${display}.`,
        emailLine: `I also went to ${display}.`,
      });
    } else if (founder.campusTies.includes(id)) {
      found.push({
        kind: "campus",
        label: display,
        weight: WEIGHTS.campus,
        personal: true,
        detail: `You attended ${display}, where ${founder.firstName} has taught or worked.`,
        emailLine: `I went to ${display}, where you have taught.`,
      });
    }
  }

  if (profile.highSchool && founder.highSchool && canonSchool(profile.highSchool) === canonSchool(founder.highSchool)) {
    const display = schoolDisplay(canonSchool(profile.highSchool));
    found.push({
      kind: "highSchool",
      label: display,
      weight: WEIGHTS.highSchool,
      personal: true,
      detail: `You both went to ${display}.`,
      emailLine: `I also went to ${display}.`,
    });
  }

  const grewUpElsewhere = Boolean(home) && home !== live;
  if (grewUpElsewhere && (home === base || ties.includes(home))) {
    const where = cityDisplay(home);
    const based = home === base;
    found.push({
      kind: "hometown",
      label: where,
      weight: WEIGHTS.hometown,
      personal: true,
      detail: based
        ? `You grew up in ${where}, where ${founder.firstName} is based.`
        : `You grew up in ${where}, which is also part of ${founder.firstName}'s background.`,
      emailLine: based
        ? `I grew up in ${where}, where you're based.`
        : `I grew up in ${where}, which is also part of your background.`,
    });
  } else if (home && ties.includes(home) && home !== base) {
    const where = cityDisplay(home);
    found.push({
      kind: "hometown",
      label: where,
      weight: WEIGHTS.hometown,
      personal: true,
      detail: `You grew up in ${where}, which is also part of ${founder.firstName}'s background.`,
      emailLine: `I grew up in ${where}, which is also part of your background.`,
    });
  }

  for (const interest of founder.interests) {
    if (!interestHit(profile, interest)) continue;
    const label = interest.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
    found.push({
      kind: "interest",
      label,
      weight: WEIGHTS.interest,
      personal: true,
      detail: `${label} is on your profile and in ${founder.firstName}'s public background.`,
      emailLine: `I spend real time on ${interest}, which is part of your public background.`,
    });
  }

  if (live && live === base) {
    const where = cityDisplay(live);
    found.push({
      kind: "city",
      label: where,
      weight: WEIGHTS.city,
      personal: false,
      detail: `You are both in ${where}. A shared city is real, and it is common in this list, so it ranks below school and work.`,
      emailLine: `I'm based in ${where}, same as you.`,
    });
  }

  const skill = skillOverlap(profile, founder);
  if (skill) found.push(skill);

  if (profile.sectors.includes(founder.sector)) {
    const phrase = SECTOR_PHRASE[founder.sector];
    found.push({
      kind: "sector",
      label: founder.sector,
      weight: WEIGHTS.sector,
      personal: false,
      detail: `You asked for ${founder.sector} companies, and ${founder.company} is one.`,
      emailLine: `I want to work in ${phrase}, and I don't have a shared school or employer to claim.`,
    });
  }

  const seen = new Set<string>();
  const unique = found.filter((overlap) => {
    const key = `${overlap.kind}:${overlap.label}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  unique.sort((a, b) => b.weight - a.weight || PRIORITY[a.kind] - PRIORITY[b.kind] || a.label.localeCompare(b.label));
  return unique;
}

export function rankFounders(profile: UserProfile, pool: Founder[] = founders): RankedFounder[] {
  const ranked = pool
    .map((founder) => {
      const overlaps = overlapsFor(profile, founder);
      const score = overlaps.reduce((sum, overlap) => sum + overlap.weight, 0);
      return { founder, overlaps, score, rank: 0 };
    })
    .sort((a, b) => b.score - a.score || a.founder.name.localeCompare(b.founder.name));

  ranked.forEach((row, index) => {
    row.rank = index + 1;
  });
  return ranked;
}

export function leadOverlaps(overlaps: Overlap[]): { lead: Overlap | null; second: Overlap | null } {
  const lead = overlaps[0] ?? null;
  const second = overlaps.find((overlap, index) => index > 0 && overlap.personal && overlap.weight >= 16) ?? null;
  return { lead, second };
}

export function hasPersonalOverlap(overlaps: Overlap[]): boolean {
  return overlaps.some((overlap) => overlap.personal);
}

export function normQuery(value: string): string {
  return norm(value);
}
