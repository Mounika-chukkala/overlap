import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolveMx } from "node:dns/promises";

const lib = new URL("../lib/", import.meta.url);
const source = readdirSync(lib)
  .filter((name) => name.endsWith(".ts"))
  .map((name) => readFileSync(new URL(name, lib), "utf8"))
  .join("\n");
const domains = [...new Set([...source.matchAll(/domain: "([^"]+)"/g)].map((match) => match[1]))];

async function lookup(domain) {
  try {
    const records = await Promise.race([
      resolveMx(domain),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 8000)),
    ]);
    const mx = records.map((record) => record.exchange.replace(/\.$/, "")).sort();
    return { domain, ok: mx.length > 0, mx };
  } catch (error) {
    return { domain, ok: false, mx: [], error: error instanceof Error ? error.message : "failed" };
  }
}

const results = [];
let index = 0;
async function worker() {
  while (index < domains.length) {
    const current = index;
    index += 1;
    const result = await lookup(domains[current]);
    results[current] = result;
    console.log(`${result.ok ? "ok  " : "fail"} ${result.domain}${result.ok ? `  ${result.mx[0]}` : `  ${result.error || "no MX"}`}`);
  }
}

await Promise.all(Array.from({ length: 8 }, () => worker()));

const payload = {
  checkedAt: new Date().toISOString().slice(0, 10),
  domains: Object.fromEntries(results.map((result) => [result.domain, { ok: result.ok, mx: result.mx }])),
};

writeFileSync(new URL("../data/mx.json", import.meta.url), `${JSON.stringify(payload, null, 2)}\n`);
const accepting = results.filter((result) => result.ok).length;
console.log(`\n${accepting}/${results.length} domains have MX records. Wrote data/mx.json`);
