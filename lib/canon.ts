export function norm(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

const SCHOOLS: { id: string; display: string; test: (value: string) => boolean }[] = [
  { id: "iit bombay", display: "IIT Bombay", test: (v) => /iit bombay|iitb|indian institute of technology bombay/.test(v) },
  { id: "iit delhi", display: "IIT Delhi", test: (v) => /iit delhi|iitd|indian institute of technology delhi/.test(v) },
  { id: "iit madras", display: "IIT Madras", test: (v) => /iit madras|iitm|indian institute of technology madras/.test(v) },
  { id: "iit kanpur", display: "IIT Kanpur", test: (v) => /iit kanpur|iitk|indian institute of technology kanpur/.test(v) },
  { id: "iit kharagpur", display: "IIT Kharagpur", test: (v) => /iit kharagpur|iitkgp|indian institute of technology kharagpur/.test(v) },
  { id: "iit roorkee", display: "IIT Roorkee", test: (v) => /iit roorkee|iitr\b|indian institute of technology roorkee/.test(v) },
  { id: "iit guwahati", display: "IIT Guwahati", test: (v) => /iit guwahati|iitg\b|indian institute of technology guwahati/.test(v) },
  { id: "bits pilani", display: "BITS Pilani", test: (v) => /bits pilani|\bbits\b/.test(v) },
  { id: "iim calcutta", display: "IIM Calcutta", test: (v) => /iim calcutta|iim c\b|indian institute of management calcutta/.test(v) },
  { id: "stanford", display: "Stanford", test: (v) => /stanford/.test(v) },
  { id: "wharton", display: "Wharton", test: (v) => /wharton/.test(v) },
  { id: "university of mumbai", display: "University of Mumbai", test: (v) => /university of mumbai|mumbai university/.test(v) },
  { id: "university of arizona", display: "University of Arizona", test: (v) => /university of arizona/.test(v) },
  { id: "mcgill", display: "McGill", test: (v) => /mcgill/.test(v) },
  { id: "princeton", display: "Princeton", test: (v) => /princeton/.test(v) },
  { id: "eth zurich", display: "ETH Zurich", test: (v) => /eth zurich|eth z/.test(v) },
  { id: "wilson college", display: "Wilson College", test: (v) => /wilson college/.test(v) },
  { id: "harvard business school", display: "Harvard Business School", test: (v) => /harvard business school|\bhbs\b/.test(v) },
  { id: "dps noida", display: "DPS Noida", test: (v) => /dps noida|delhi public school noida/.test(v) },
];

export function canonSchool(value: string): string {
  const n = norm(value);
  if (!n) return "";
  const hit = SCHOOLS.find((school) => school.test(n));
  return hit?.id ?? n;
}

export function schoolDisplay(id: string): string {
  return SCHOOLS.find((school) => school.id === id)?.display ?? titleCase(id);
}

const ORG_KEYS = [
  "urban company",
  "ola electric",
  "physics wallah",
  "citrus pay",
  "harvard business school",
  "browserstack",
  "razorpay",
  "freshworks",
  "chargebee",
  "cashfree",
  "delhivery",
  "shiprocket",
  "unacademy",
  "sharechat",
  "ofbusiness",
  "curefoods",
  "microsoft",
  "flipkart",
  "mckinsey",
  "freecharge",
  "postman",
  "hasura",
  "whatfix",
  "lenskart",
  "phonepe",
  "groww",
  "zerodha",
  "jupiter",
  "juspay",
  "meesho",
  "swiggy",
  "zomato",
  "blinkit",
  "zepto",
  "ather",
  "sarvam",
  "pixxel",
  "skyroot",
  "zetwerk",
  "porter",
  "practo",
  "inmobi",
  "google",
  "paytm",
  "myntra",
  "isro",
  "cred",
  "zoho",
  "dhan",
  "cult",
  "bcg",
  "ibm",
  "uidai",
  "ola",
  "fi",
].sort((a, b) => b.length - a.length);

export function orgKey(value: string): string {
  const n = norm(value);
  if (!n) return "";
  for (const key of ORG_KEYS) {
    const re = new RegExp(`(^| )${key}( |$)`);
    if (re.test(n)) return key;
  }
  return n;
}

export function orgsMatch(a: string, b: string): boolean {
  const left = orgKey(a);
  const right = orgKey(b);
  if (!left || !right) return false;
  if (left === right) return true;
  return left.startsWith(right + " ") || right.startsWith(left + " ");
}

const CITIES: Record<string, string> = {
  bangalore: "bengaluru",
  bengaluru: "bengaluru",
  bombay: "mumbai",
  mumbai: "mumbai",
  gurgaon: "gurugram",
  gurugram: "gurugram",
  calcutta: "kolkata",
  kolkata: "kolkata",
  madras: "chennai",
  chennai: "chennai",
  "new delhi": "delhi",
  delhi: "delhi",
  noida: "noida",
  hyderabad: "hyderabad",
  pune: "pune",
  ahmedabad: "ahmedabad",
  jaipur: "jaipur",
  lucknow: "lucknow",
  chandigarh: "chandigarh",
};

export function canonCity(value: string): string {
  const n = norm(value);
  return CITIES[n] ?? n;
}

export function cityDisplay(id: string): string {
  const display: Record<string, string> = {
    bengaluru: "Bengaluru",
    mumbai: "Mumbai",
    gurugram: "Gurugram",
    kolkata: "Kolkata",
    chennai: "Chennai",
    delhi: "Delhi",
    noida: "Noida",
    hyderabad: "Hyderabad",
    pune: "Pune",
  };
  return display[id] ?? titleCase(id);
}

export function titleCase(value: string): string {
  return value.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

export function schoolsInText(text: string): string[] {
  const normalized = norm(text);
  return SCHOOLS.filter((school) => school.id !== "dps noida" && school.test(normalized)).map((school) => school.display);
}

export function knownCity(value: string): string | null {
  const id = canonCity(value);
  const known = new Set(Object.values(CITIES));
  if (!known.has(id)) return null;
  return cityDisplay(id);
}

export const SKILL_THEMES: Record<string, string[]> = {
  typescript: ["apis", "developer tools"],
  javascript: ["developer tools"],
  react: ["developer tools"],
  "node js": ["apis"],
  node: ["apis"],
  go: ["apis", "infrastructure"],
  golang: ["apis", "infrastructure"],
  graphql: ["apis"],
  postgresql: ["data"],
  postgres: ["data"],
  sql: ["data"],
  python: ["machine learning", "data"],
  pytorch: ["machine learning"],
  "machine learning": ["machine learning"],
  kubernetes: ["infrastructure"],
  aws: ["infrastructure"],
  payments: ["payments"],
};

export const SKILL_DICTIONARY = Object.keys(SKILL_THEMES);

export function themesForSkill(skill: string): string[] {
  return SKILL_THEMES[norm(skill)] ?? [];
}

const ORG_DISPLAY: Record<string, string> = {
  uidai: "UIDAI",
  isro: "ISRO",
  ibm: "IBM",
  bcg: "BCG",
};

export function orgDisplay(value: string): string {
  const key = orgKey(value);
  return ORG_DISPLAY[key] ?? titleCase(key);
}

export const INTEREST_ALIASES: Record<string, string[]> = {
  running: ["running", "runner", "marathon"],
  fitness: ["fitness", "gym"],
  football: ["football", "soccer"],
  cricket: ["cricket"],
  "open source": ["open source", "opensource"],
  education: ["teaching", "education", "tutoring"],
  writing: ["writing", "blog"],
  chess: ["chess"],
  music: ["music"],
  cycling: ["cycling", "bicycle"],
};

export function textHasPhrase(haystack: string, phrase: string): boolean {
  const n = norm(haystack);
  const p = norm(phrase);
  if (!n || !p) return false;
  const re = new RegExp(`(^| )${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |$)`);
  return re.test(n);
}
