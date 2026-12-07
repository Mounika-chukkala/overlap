import { knownCity, norm, orgDisplay, schoolsInText, textHasPhrase, titleCase, INTEREST_ALIASES } from "./canon";

import type { UserProfile } from "./types";

const SKILL_LABELS: Record<string, string> = {
  typescript: "TypeScript",
  javascript: "JavaScript",
  java: "Java",
  react: "React",
  "react js": "React",
  reactjs: "React",
  "node js": "Node.js",
  nodejs: "Node.js",
  "express js": "Express",
  express: "Express",
  postgresql: "PostgreSQL",
  postgres: "PostgreSQL",
  python: "Python",
  pytorch: "PyTorch",
  "machine learning": "Machine learning",
  graphql: "GraphQL",
  kubernetes: "Kubernetes",
  aws: "AWS",
  sql: "SQL",
  payments: "Payments",
  mongodb: "MongoDB",
  mongo: "MongoDB",
  mysql: "MySQL",
  "c++": "C++",
  cpp: "C++",
  html: "HTML",
  html5: "HTML",
  css: "CSS",
  css3: "CSS",
  "tailwind css": "Tailwind",
  tailwind: "Tailwind",
  bootstrap: "Bootstrap",
  redux: "Redux",
  git: "Git",
  linux: "Linux",
  flutter: "Flutter",
  postman: "Postman",
  vercel: "Vercel",
  "rest apis": "REST APIs",
  websockets: "WebSockets",
  websocket: "WebSockets",
};

const HEADINGS = /^(education|experience|work experience|professional experience|skills|projects|summary|contact|interests|activities|profile|achievements|accomplishments|certifications|objective)$/i;

export type Extracted = {
  profile: Partial<UserProfile>;
  notes: string[];
};

export function extractProfile(raw: string): Extracted {
  const text = raw.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").trim();
  const notes: string[] = [];
  const profile: Partial<UserProfile> = {
    schools: [],
    companies: [],
    skills: [],
    interests: [],
    sectors: [],
  };

  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];
  if (email) profile.email = email;

  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const name = lines.find((line) => looksLikeName(line));
  if (name) profile.name = name;
  else notes.push("No name was obvious. Add it in the form.");

  const normalized = norm(text);
  const schools = schoolsFromEducation(text);
  if (schools.length) profile.schools = schools;
  else notes.push("No college was named. Type it in the form if you have one.");

  if (textHasPhrase(normalized, "dps noida") || /delhi public school noida/i.test(text)) {
    profile.highSchool = "DPS Noida";
  }

  const companies = companiesFromExperience(text);
  if (companies.length) profile.companies = companies;

  profile.skills = skillsFromSection(text);

  const interestSource = norm(pullSection(text, ["interests", "activities", "hobbies"]));
  const interests: string[] = [];
  for (const [interest, phrases] of Object.entries(INTEREST_ALIASES)) {
    if (interest === "education") continue;
    if (phrases.some((phrase) => textHasPhrase(interestSource, phrase))) {
      interests.push(interest.replace(/\b[a-z]/g, (letter) => letter.toUpperCase()));
    }
  }
  profile.interests = interests;

  const header = preamble(text);
  const hometownMatch = text.match(/(?:grew up in|hometown[:\s]+|born in|native of)\s+([A-Za-z ]{3,32})/i);
  if (hometownMatch) {
    const guessed = placeName(hometownMatch[1].trim());
    if (guessed) profile.hometown = guessed;
  }
  const headerCity = cityFromHeader(header, profile.hometown);
  if (headerCity) profile.city = headerCity;

  const degreeMatch = text.match(/\b(B\.?\s?Tech\b[^,\n]{0,48}|B\.E\.?\b[^,\n]{0,24}|M\.?\s?Tech\b[^,\n]{0,40}|MBA\b[^,\n]{0,24}|Bachelor\b[^,\n]{0,40}|Master(?:'s)?\b[^,\n]{0,40})/i);
  if (degreeMatch) {
    profile.degree = degreeMatch[1]
      .replace(/\s+/g, " ")
      .replace(/\s*CGPA\b.*$/i, "")
      .replace(/\s*GPA\b.*$/i, "")
      .trim()
      .replace(/[.,:]$/, "");
  }

  const educationYears = [...pullSection(text, ["education"]).matchAll(/\b(20\d{2}|19\d{2})\b/g)].map((match) => match[1]);
  const years = educationYears.length ? educationYears : [...text.matchAll(/\b(20\d{2}|19\d{2})\b/g)].map((match) => match[1]);
  if (years.length) profile.gradYear = years.sort().at(-1);

  const achievements = pullSection(text, ["achievements", "accomplishments"])
    .split("\n")
    .map((line) => line.replace(/^[•\-*]\s*/, "").trim())
    .filter(Boolean);
  if (achievements.length) profile.timeSpent = achievements.join(" ");

  const objective = pullSection(text, ["objective", "career objective", "summary"])
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" ");
  if (objective && !HEADINGS.test(objective)) profile.lookingFor = objective.slice(0, 180);

  if (text.length < 40) notes.push("That text is very short. The form will need most of the facts.");
  notes.push("Check every chip. A field stays blank when the resume does not actually say it.");

  return { profile, notes };
}

function pullSection(text: string, starts: string[]): string {
  const stop = /^(education|experience|work experience|professional experience|skills|projects|summary|contact|profile|interests|activities|hobbies|achievements|accomplishments|certifications|objective|career objective)$/i;
  let on = false;
  const out: string[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const key = line.toLowerCase().replace(/:$/, "");
    if (!on && starts.includes(key)) {
      on = true;
      continue;
    }
    if (on && stop.test(key)) break;
    if (on) out.push(line);
  }
  return out.join("\n");
}

const ORG_KEYS = [
  "razorpay",
  "flipkart",
  "google",
  "microsoft",
  "zoho",
  "mckinsey",
  "paytm",
  "inmobi",
  "myntra",
  "isro",
  "ibm",
  "freecharge",
  "browserstack",
  "swiggy",
  "zomato",
  "freshworks",
  "phonepe",
  "cred",
  "groww",
  "meesho",
  "hasura",
];

function preamble(text: string): string[] {
  const lines: string[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (HEADINGS.test(line.replace(/:$/, ""))) break;
    lines.push(line);
  }
  return lines;
}

function placeName(value: string): string {
  const cleaned = value.replace(/[,.].*$/, "").trim();
  if (!cleaned || cleaned.length < 3 || cleaned.length > 32) return "";
  if (/\d|@/.test(cleaned)) return "";
  return knownCity(cleaned) ?? titleCase(cleaned);
}

function cityFromHeader(lines: string[], hometown?: string): string {
  for (const line of lines) {
    if (/@/.test(line) || /\d{6,}/.test(line)) continue;
    if (line.includes(",")) {
      const place = placeName(line.split(",")[0] ?? "");
      if (place && place !== hometown) return place;
    }
    const known = knownCity(line);
    if (known && known !== hometown) return known;
  }
  return "";
}

function schoolsFromEducation(text: string): string[] {
  const found = schoolsInText(text);
  const section = pullSection(text, ["education"]);
  for (const raw of section.split("\n")) {
    const line = raw.trim();
    if (!line || /^(b\.?\s?tech|b\.e\b|m\.?\s?tech|mba\b|bachelor|master|pre-university|cgpa|gpa)/i.test(line)) continue;
    if (!/university|institute|college|school/i.test(line)) continue;
    const name = line
      .replace(/\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}\b.*$/i, "")
      .replace(/[,\s]+$/, "")
      .trim();
    if (name.length > 3) found.push(name);
  }
  return unique(found);
}

function companiesFromExperience(text: string): string[] {
  const section = pullSection(text, ["experience", "work experience", "professional experience"]);
  const names: string[] = [];
  const lines = section.split("\n").map((line) => line.trim()).filter(Boolean);
  const role = /intern|engineer|developer|designer|analyst|manager|founder|consultant|researcher/i;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].replace(/^[•\-*]\s*/, "");
    if (!role.test(line)) continue;
    const afterComma = line.split(",").slice(1).join(",").trim();
    if (afterComma && !/\d{4}/.test(afterComma) && afterComma.length < 40) names.push(cleanOrg(afterComma));
    const next = lines[index + 1]?.replace(/^[•\-*]\s*/, "") ?? "";
    if (looksLikeOrg(next)) names.push(cleanOrg(next));
  }
  const normalized = norm(section);
  for (const key of ORG_KEYS) {
    if (textHasPhrase(normalized, key)) names.push(orgDisplay(key));
  }
  return unique(names.filter(Boolean));
}

function looksLikeOrg(line: string): boolean {
  if (!line || line.length > 60 || /[.•]/.test(line)) return false;
  if (/^(built|developed|worked|implemented|created|integrated|debugged|designed)/i.test(line)) return false;
  return /[A-Za-z]/.test(line);
}

function cleanOrg(line: string): string {
  return line.split(",")[0].replace(/\s{2,}/g, " ").trim();
}

function skillsFromSection(text: string): string[] {
  const section = pullSection(text, ["skills", "technical skills"]);
  const source = section || text;
  const found: string[] = [];
  const lines = section ? section.split("\n") : [];
  for (const raw of lines) {
    const body = raw.includes(":") ? raw.split(":").slice(1).join(":") : raw;
    for (const part of body.split(/,|•|\|/)) {
      const token = part.replace(/\(.*?\)/g, "").trim();
      if (!token || token.length > 28) continue;
      const rawKey = token.toLowerCase().replace(/\s+/g, " ");
      const label = SKILL_LABELS[rawKey] ?? SKILL_LABELS[norm(token)];
      if (label) found.push(label);
      else if (/^[A-Za-z0-9.+#][A-Za-z0-9.+# ]{1,24}$/.test(token)) found.push(token);
    }
  }
  if (!found.length) {
    for (const [key, label] of Object.entries(SKILL_LABELS)) {
      if (textHasPhrase(norm(source), key)) found.push(label);
    }
  }
  return unique(found);
}

function looksLikeName(line: string): boolean {
  if (line.length > 40 || /[@\d]/.test(line) || HEADINGS.test(line)) return false;
  const words = line.split(/\s+/);
  if (words.length < 2 || words.length > 4) return false;
  return words.every((word) => /^[A-Z][a-zA-Z.'-]+$/.test(word));
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
