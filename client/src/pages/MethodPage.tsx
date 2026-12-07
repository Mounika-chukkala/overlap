import { Link } from "react-router-dom";
import { Mark } from "@/components/Mark";
import mxFile from "@/data/mx.json";
import { DATA_AS_OF, DATA_NOTE, companyCount, founders } from "@/lib/founders";
import { WEIGHTS } from "@/lib/match";

const mx = mxFile as { checkedAt: string; domains: Record<string, { ok: boolean; mx: string[] }> };
const domainList = Object.entries(mx.domains);
const accepting = domainList.filter(([, value]) => value.ok).length;

export function MethodPage() {
  return (
    <main className="doc-page">
      <header className="topbar">
        <Mark />
        <Link to="/workspace" className="btn">
          Back to the tool
        </Link>
      </header>
      <article className="doc">
        <p className="kicker">Founder emails · {DATA_AS_OF}</p>
        <h1>How a real inbox would be found, and what this sample actually checked.</h1>
        <p>
          The database has {founders.length} founders at {companyCount} companies. {DATA_NOTE}
        </p>

        <h2>What this build refuses to do</h2>
        <p>
          It does not store a personal inbox, and it does not send mail to founders. The address on a profile is a pattern such as
          first name at the company domain, stamped unverified. Send test opens your own mail app, addressed to you.
        </p>

        <h2>How I would find the inbox</h2>
        <ol>
          <li>Read the company site, press page, and the founder’s own public writing for an address they already published.</li>
          <li>If none is published, take the company domain, confirm it receives mail, and generate one candidate: first name at that domain.</li>
          <li>Verify that one candidate with a bulk verifier. Try a second pattern only when the first is invalid and the domain is not a catch-all.</li>
          <li>Send only after a person has read the draft. Even then, not from this assignment build.</li>
        </ol>
        <p>
          I would not buy a scraped list, and I would not run an SMTP probe against thousands of inboxes from a laptop. A verifier’s
          API is the check. Publishing the pattern in the product is a hypothesis, not a claim that the person reads it.
        </p>

        <h2>What the sample checked</h2>
        {domainList.length ? (
          <p>
            On {mx.checkedAt || "the last run"}, DNS MX lookups succeeded for {accepting} of {domainList.length} company domains in
            this database. An MX record means the domain accepts mail. It does not mean the guessed person inbox exists.
          </p>
        ) : (
          <p>MX has not been recorded yet. From the project folder, run npm run check:mx. It only asks DNS where each domain receives mail.</p>
        )}
        {domainList.length ? (
          <ul className="mx-list">
            {domainList.map(([domain, value]) => (
              <li key={domain}>
                <span className={value.ok ? "dot ok" : "dot bad"} />
                {domain}
                <em>{value.ok ? value.mx[0] : "no MX"}</em>
              </li>
            ))}
          </ul>
        ) : null}

        <h2>Cost per 1,000 founders</h2>
        <p>
          Pattern generation and MX lookups are free. Inbox verification is the cash cost. Bulk verifiers such as NeverBounce,
          ZeroBounce, and MillionVerifier have recently sat around $4 to $15 per 1,000 checks on pay-as-you-go. People-finding credits
          from Hunter or Apollo cost more, because you pay for the search rather than the ping, often on the order of $50 to $200 per
          1,000 domains depending on the plan. Prices move. Check the vendor page before relying on a number.
        </p>
        <p>
          The frugal path is one verification per founder, plus a second only on invalid results. Cash cost is about $5 to $25 per
          1,000 founders. I would spend a few hours on public pages for the misses before buying a second vendor. This assignment did
          not buy verification credits.
        </p>

        <h2>How the rank is scored</h2>
        <p>City is cheap on purpose. A large share of this list is in Bengaluru, so a shared city should not beat a shared college or employer.</p>
        <table>
          <tbody>
            {Object.entries(WEIGHTS).map(([name, weight]) => (
              <tr key={name}>
                <td>{labelWeight(name)}</td>
                <td>{weight}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          The full write-up, including sourcing and what I would build next, is in <code>docs/METHODOLOGY.md</code> in the repo. Paste
          that into a Google Doc for the submission.
        </p>
      </article>
    </main>
  );
}

function labelWeight(name: string): string {
  const labels: Record<string, string> = {
    currentCompany: "Worked at their company",
    school: "Same college",
    pastCompany: "Same earlier employer",
    campus: "You studied where they taught",
    highSchool: "Same high school",
    hometown: "You grew up where they have a real tie",
    interest: "Same public interest",
    city: "Same current city",
    sector: "Sector you asked for",
    skill: "Each matching skill",
    skillCap: "Skill points, capped",
  };
  return labels[name] ?? name;
}
