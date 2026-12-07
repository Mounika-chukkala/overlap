import { themesForSkill } from "./canon";
import { hasPersonalOverlap, leadOverlaps } from "./match";
import type { Founder, Overlap, RankedFounder, Tone, UserProfile } from "./types";

export function buildDraft(profile: UserProfile, ranked: RankedFounder, tone: Tone): {
  subject: string;
  body: string;
  usedFacts: string[];
} {
  const { founder, overlaps } = ranked;
  const { lead } = leadOverlaps(overlaps);
  const name = profile.name.trim() || "My name is on the profile";
  const personal = overlaps.filter((overlap) => overlap.personal);
  const hook = hookLine(profile, founder, lead);
  const proof = proofLines(profile, founder, personal);
  const ask = `Would you give me 15 minutes? I want to ask ${founder.ask}.`;
  const subject = subjectLine(profile, founder, lead);

  const direct = [`Hi ${founder.firstName},`, "", hook, "", proof, "", ask, "", name];
  const short = [`Hi ${founder.firstName},`, "", `${hook} ${proof}`, "", ask, "", name];
  const warm = [`Hi ${founder.firstName},`, "", hook, "", proof, "", ask, "", "Thank you for reading this either way.", "", name];
  const body = (tone === "short" ? short : tone === "warm" ? warm : direct).join("\n");

  const usedFacts = unique([
    ...personal.map((overlap) => overlap.label),
    ...profile.companies.slice(0, 2),
    ...relevantSkills(profile, founder),
    founder.company,
  ]);
  return { subject, body, usedFacts };
}

function hookLine(profile: UserProfile, founder: Founder, lead: Overlap | null): string {
  if (lead?.kind === "company" && lead.label === founder.company) {
    return `${founder.company} is still where I want to do this kind of work, because ${founder.whyOnList}.`;
  }
  const aim = profile.lookingFor ? `I'm looking for ${profile.lookingFor.replace(/\.$/, "")}. ` : "";
  return `${aim}${founder.company} is on my list because ${founder.whyOnList}.`;
}

function proofLines(profile: UserProfile, founder: Founder, personal: Overlap[]): string {
  const lines: string[] = [];
  const sharedCompany = personal.some((overlap) => overlap.kind === "company" && same(overlap.label, founder.company));
  const ownWork = profile.companies.filter((company) => !personal.some((overlap) => overlap.kind === "company" && same(overlap.label, company)));
  if (!sharedCompany && ownWork.length) {
    lines.push(`The work I can point at is at ${list(ownWork.slice(0, 2))}.`);
  }

  const skills = relevantSkills(profile, founder);
  if (skills.length) lines.push(`I build with ${list(skills)}.`);

  const shipped = workSentence(profile.timeSpent, founder);
  if (shipped) lines.push(shipped);

  for (const overlap of personal) {
    if (overlap.emailLine) lines.push(overlap.emailLine);
  }

  const sharedPlace = personal.some((overlap) => overlap.kind === "company" || overlap.kind === "school" || overlap.kind === "campus" || overlap.kind === "highSchool");
  if (!sharedPlace) lines.push("I don't have a shared school or employer to claim.");

  return lines.join(" ");
}

function relevantSkills(profile: UserProfile, founder: Founder): string[] {
  const matched = profile.skills.filter((skill) => themesForSkill(skill).some((theme) => founder.themes.includes(theme)));
  const rest = profile.skills.filter((skill) => !matched.includes(skill));
  return [...matched, ...rest].slice(0, 3);
}

function workSentence(timeSpent: string, founder: Founder): string {
  const sentences = timeSpent
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 12);
  const pool = sentences.filter((sentence) => /build|built|ship|intern|product|model|platform|api|engineer|llm|learn/i.test(sentence));
  if (!pool.length) return "";
  const context = `${founder.whyOnList} ${founder.oneLiner} ${founder.sector} ${founder.themes.join(" ")}`.toLowerCase();
  const ai = founder.sector === "AI" || founder.themes.includes("machine learning");
  const ranked = [...pool].sort((a, b) => score(b, context, ai) - score(a, context, ai));
  const best = ranked[0];
  if (!best || score(best, context, ai) <= 0) return "";
  const sentence = /^i\b/i.test(best) ? best : `I ${best.charAt(0).toLowerCase()}${best.slice(1)}`;
  return sentence.endsWith(".") ? sentence : `${sentence}.`;
}

function score(sentence: string, context: string, ai: boolean): number {
  const words = sentence.toLowerCase().split(/[^a-z0-9+]+/).filter((word) => word.length > 3);
  let total = 0;
  for (const word of new Set(words)) {
    if (context.includes(word)) total += 2;
  }
  if (ai && /\b(llm|model|machine learning|ai)\b/i.test(sentence)) total += 3;
  if (/build|built|ship|platform|product/i.test(sentence)) total += 1;
  return total;
}

function subjectLine(profile: UserProfile, founder: Founder, _lead: Overlap | null): string {
  const role = wantedRole(profile.lookingFor);
  const company = founder.company;
  const phrase = role ? `${article(role)} ${role}` : "a role";
  const subject = `Interested in ${phrase} at ${company}`;
  return subject.length > 78 ? `Interested in a role at ${company}` : subject;
}

function wantedRole(lookingFor: string): string {
  const role = lookingFor
    .replace(/\.$/, "")
    .replace(/^(i am |i'm |looking for |seeking |interested in |a |an |the )/i, "")
    .trim();
  if (!role || /^[A-Z]{2}/.test(role)) return role;
  return role.charAt(0).toLowerCase() + role.slice(1);
}

function article(phrase: string): string {
  return /^(llm|ai|ml)\b/i.test(phrase) || /^[aeiou]/i.test(phrase) ? "an" : "a";
}

function list(values: string[]): string {
  if (values.length <= 1) return values[0] ?? "";
  if (values.length === 2) return `${values[0]} and ${values[1]}`;
  return `${values.slice(0, -1).join(", ")}, and ${values[values.length - 1]}`;
}

function same(label: string, company: string): boolean {
  return label.toLowerCase() === company.toLowerCase();
}

function unique(values: (string | undefined)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    if (!value || seen.has(value)) continue;
    seen.add(value);
    out.push(value);
  }
  return out;
}

export function wordCount(body: string): number {
  return body.split(/\s+/).filter(Boolean).length;
}
