import { readFileSync } from "node:fs";
import { emailHypothesis } from "../lib/email";
import { extractProfile } from "../lib/extract";
import { demoProfile } from "../lib/demo";
import { buildDraft } from "../lib/draft";
import { companyCount, founders } from "../lib/founders";
import { rankFounders } from "../lib/match";
import type { UserProfile } from "../lib/types";

const failures: string[] = [];

function assert(condition: boolean, message: string) {
  if (!condition) failures.push(message);
}

function profile(partial: Partial<UserProfile>): UserProfile {
  return {
    name: "Test User",
    email: "me@example.com",
    city: "",
    hometown: "",
    highSchool: "",
    schools: [],
    degree: "",
    gradYear: "",
    companies: [],
    skills: [],
    interests: [],
    lookingFor: "",
    sectors: [],
    timeSpent: "",
    ...partial,
  };
}

function top(rows: ReturnType<typeof rankFounders>) {
  return rows
    .slice(0, 6)
    .map((row) => `${row.rank}. ${row.founder.name} (${row.score})`)
    .join(", ");
}

assert(founders.length >= 40, `expected at least 40 founders, got ${founders.length}`);
assert(companyCount >= 30, `expected at least 30 companies, got ${companyCount}`);
assert(new Set(founders.map((founder) => founder.id)).size === founders.length, "duplicate founder ids");

for (const founder of founders) {
  assert(Boolean(founder.domain && founder.ask && founder.whyOnList && founder.firstName && founder.source), `thin record: ${founder.id}`);
  assert(!founder.ask.includes("http"), `ask should not be a link: ${founder.id}`);
}

const demo = rankFounders(demoProfile);
assert(demo[0]?.founder.company === "Razorpay", `demo #1 should be Razorpay. Got ${top(demo)}`);
assert(demo[1]?.founder.company === "Razorpay", `demo #2 should be Razorpay. Got ${top(demo)}`);

const harshil = demo.find((row) => row.founder.id === "harshil-mathur");
const tanmai = demo.find((row) => row.founder.id === "tanmai-gopal");
const pratyush = demo.find((row) => row.founder.id === "pratyush-kumar");
assert(Boolean(harshil && tanmai && pratyush), "missing expected demo founders");

if (harshil && tanmai && pratyush) {
  const harshilDraft = buildDraft(demoProfile, harshil, "direct");
  assert(harshilDraft.body.includes("I worked at Razorpay"), "Harshil draft should name Razorpay as work");
  assert(!harshilDraft.body.includes("IIT"), "Harshil draft should not invent a shared campus");
  assert(!harshilDraft.body.includes("@"), "draft should not contain an email address");
  assert(!harshilDraft.body.toLowerCase().includes(emailHypothesis(harshil.founder)), "draft leaked a pattern inbox");
  assert(harshilDraft.body.split(/\s+/).length < 180, "Harshil draft is too long");
  assert(!/hope this email|came across your profile|synergy|touch base|circle back/i.test(harshilDraft.body), "banned phrase");

  const tanmaiDraft = buildDraft(demoProfile, tanmai, "direct");
  assert(tanmaiDraft.body.includes("IIT Madras"), "Tanmai draft should use IIT Madras");

  const pratyushDraft = buildDraft(demoProfile, pratyush, "direct");
  assert(pratyushDraft.body.includes("where you have taught"), "Pratyush draft should say he taught at IIT Madras");
  assert(!pratyushDraft.body.includes("I also went to IIT Madras"), "Pratyush did not attend IIT Madras");
}

const rahul = profile({
  name: "Rahul Mehta",
  schools: ["IIT Bombay"],
  companies: ["Flipkart"],
  city: "Mumbai",
  interests: ["running"],
  sectors: ["Fintech", "Devtools"],
});
const rahulRows = rankFounders(rahul);
assert(rahulRows[0]?.founder.id === "lalit-keshre", `Rahul #1 should be Lalit Keshre. Got ${top(rahulRows)}`);
const ritesh = rahulRows.find((row) => row.founder.id === "ritesh-arora");
const sridhar = rahulRows.find((row) => row.founder.id === "sridhar-vembu");
assert(Boolean(ritesh && sridhar && ritesh.rank < sridhar.rank), "Ritesh should outrank Sridhar for an IIT Bombay / Mumbai profile");
if (sridhar) {
  const sridharDraft = buildDraft(rahul, sridhar, "direct");
  assert(sridharDraft.body.includes("don't have a shared school or employer"), "thin draft should stay honest");
  assert(!/you[^.]{0,60}flipkart|both[^.]{0,40}flipkart|also went to iit bombay/i.test(sridharDraft.body), "thin draft invented an overlap");
}
const nithin = rahulRows.find((row) => row.founder.id === "nithin-kamath");
if (nithin) {
  assert(buildDraft(rahul, nithin, "direct").body.toLowerCase().includes("running"), "Nithin draft should use running");
}

const neel = profile({ name: "Neel Shah", city: "Jaipur", sectors: ["Health"] });
const neelRows = rankFounders(neel);
assert(neelRows[0]?.founder.sector === "Health", `Health interest should lead. Got ${top(neelRows)}`);
assert(
  buildDraft(neel, neelRows[0], "direct").body.includes("don't have a shared school or employer"),
  "sector-only draft should not pretend there is a personal overlap",
);

const mounikaPitch = profile({
  name: "Mounika Chukkala",
  companies: ["SmartScore", "JAD Tech"],
  skills: ["Python", "TypeScript", "React"],
  sectors: ["AI"],
  lookingFor: "an AI engineering role",
  timeSpent: "Built and deployed multiple full-stack applications, including an LLM-powered recruitment platform.",
});
const rashid = rankFounders(mounikaPitch).find((row) => row.founder.id === "rashid-khan");
assert(Boolean(rashid), "Rashid should be in the list");
if (rashid) {
  const pitch = buildDraft(mounikaPitch, rashid, "direct");
  assert(pitch.body.includes("SmartScore"), "pitch should name her own work");
  assert(pitch.body.includes("LLM-powered"), "pitch should use the project she shipped");
  assert(pitch.body.includes("angry customers"), "pitch should use why this company is on the list");
  assert(!pitch.body.startsWith("Hi Rashid,\n\nI'm Mounika"), "pitch should not open as a two-line introduction");
  assert(pitch.subject === "Interested in an AI engineering role at Yellow.ai", `subject should be the role at the company: ${pitch.subject}`);
}

const sample = extractProfile(readFileSync("client/public/sample-resume.txt", "utf8"));
assert(sample.profile.name === "Aanya Iyer", `name parsed as ${sample.profile.name}`);
assert(sample.profile.schools?.includes("IIT Madras") === true, `schools: ${sample.profile.schools?.join(", ")}`);
assert(sample.profile.companies?.includes("Razorpay") === true, `companies: ${sample.profile.companies?.join(", ")}`);
assert(sample.profile.skills?.includes("TypeScript") === true, `skills: ${sample.profile.skills?.join(", ")}`);
assert(sample.profile.city === "Bengaluru", `city: ${sample.profile.city}`);
assert(sample.profile.hometown === "Chennai", `hometown: ${sample.profile.hometown}`);
assert(sample.profile.interests?.includes("Football") === true, `interests: ${sample.profile.interests?.join(", ")}`);
assert(!sample.profile.interests?.includes("Education"), "Education heading was treated as an interest");
assert((sample.profile.degree ?? "").includes("B.Tech"), `degree: ${sample.profile.degree}`);
assert(sample.profile.gradYear === "2025", `grad year: ${sample.profile.gradYear}`);

const mounika = extractProfile(`Mounika Chukkala
Anakapalle, Andhra Pradesh
mounikach178@gmail.com

SKILLS
Programming Languages: C++, JavaScript, TypeScript, Python, SQL
Frontend: React.js, Redux, HTML5, CSS3, Tailwind CSS
Backend: Node.js, Express.js, REST APIs
Databases: MongoDB, PostgreSQL
Tools & Technologies: Git, AWS, Postman

EXPERIENCE
Software Developer Intern Oct 2025 – Jan 2026
SmartScore, Mumbai
• Developed features for an AI-powered EdTech platform.

Full Stack Developer Intern May 2025 – Aug 2025
JAD Tech, Tirupati
• Built full-stack applications using MongoDB, Express.js, React, and Node.js.

EDUCATION
Rajiv Gandhi University of Knowledge Technologies, Ongole Oct 2022 – Apr 2026
B.Tech in Computer Science Engineering CGPA: 9.01/10

ACHIEVEMENTS
• Solved 600+ problems on LeetCode.
`);
assert(mounika.profile.name === "Mounika Chukkala", `mounika name: ${mounika.profile.name}`);
assert(mounika.profile.city === "Anakapalle", `mounika city: ${mounika.profile.city}`);
assert(!mounika.profile.hometown, `hometown should stay empty, got ${mounika.profile.hometown}`);
assert(
  mounika.profile.schools?.some((school) => school.includes("Rajiv Gandhi University")) === true,
  `schools: ${mounika.profile.schools?.join(" | ")}`,
);
assert(mounika.profile.companies?.includes("SmartScore") === true, `companies: ${mounika.profile.companies?.join(", ")}`);
assert(mounika.profile.companies?.includes("JAD Tech") === true, `companies: ${mounika.profile.companies?.join(", ")}`);
assert(!mounika.profile.companies?.includes("Postman"), "Postman in the skills list was treated as an employer");
assert(mounika.profile.skills?.includes("TypeScript") === true, `skills: ${mounika.profile.skills?.join(", ")}`);
assert(mounika.profile.skills?.includes("React") === true, `skills: ${mounika.profile.skills?.join(", ")}`);
assert(mounika.profile.skills?.includes("MongoDB") === true, `skills: ${mounika.profile.skills?.join(", ")}`);
assert(mounika.profile.degree === "B.Tech in Computer Science Engineering", `degree: ${mounika.profile.degree}`);
assert(mounika.profile.gradYear === "2026", `grad year: ${mounika.profile.gradYear}`);
assert((mounika.profile.timeSpent ?? "").includes("LeetCode"), "achievements were not copied");

if (failures.length) {
  console.error(`\n${failures.length} check(s) failed:\n- ${failures.join("\n- ")}\n`);
  process.exit(1);
}

console.log(`ok: ${founders.length} founders, ${companyCount} companies`);
console.log(`demo top: ${top(demo)}`);
