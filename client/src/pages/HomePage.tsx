import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Mark } from "@/components/Mark";
import { loadFounders } from "../api";
import { demoProfile } from "@/lib/demo";
import { rankFounders } from "@/lib/match";
import type { Founder, RankedFounder } from "@/lib/types";

export function HomePage() {
  const [rows, setRows] = useState<RankedFounder[]>([]);
  const [pool, setPool] = useState<Founder[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    loadFounders()
      .then((founders) => {
        setPool(founders);
        setRows(rankFounders(demoProfile, founders).slice(0, 5));
      })
      .catch(() => setError("The API is not up. Start it with npm run dev from the project folder."));
  }, []);

  const companies = new Set(pool.map((person) => person.company)).size;

  return (
    <main>
      <header className="topbar">
        <Mark />
        <nav className="top-links">
          <Link to="/method">Email method</Link>
          <Link to="/workspace" className="btn primary">
            Open the tool
          </Link>
        </nav>
      </header>

      <section className="hero">
        <div>
          <p className="kicker">Cold email for Indian startups</p>
          <h1>Find the founders you actually share something with.</h1>
          <p className="lede">
            Overlap reads your background, ranks {pool.length || "…"} founders across {companies || "…"} startups in India, and
            drafts a short email from the facts you share. You edit every note. In this build, the only send goes to your own inbox.
          </p>
          <div className="hero-actions">
            <Link to="/workspace" className="btn primary">
              Add your background
            </Link>
            <Link to="/workspace?demo=1" className="btn">
              Try the demo profile
            </Link>
          </div>
        </div>
        <aside className="hero-card">
          <p className="kicker">Demo · Aanya Iyer, IIT Madras, ex-Razorpay</p>
          {error ? <p>{error}</p> : null}
          {!error && !rows.length ? <p className="muted">Loading the live ranking.</p> : null}
          <ol className="preview-list">
            {rows.map((row) => (
              <li key={row.founder.id}>
                <span className="rank">{row.rank}</span>
                <span>
                  <strong>{row.founder.name}</strong>
                  <em>
                    {row.founder.role}, {row.founder.company}
                  </em>
                </span>
                <span className={row.overlaps[0]?.personal ? "reason" : "reason faint"}>{row.overlaps[0]?.label}</span>
              </li>
            ))}
          </ol>
        </aside>
      </section>

      <section className="steps">
        <article>
          <span>01</span>
          <h2>Add your background</h2>
          <p>A PDF, pasted text, or the form. You confirm the facts before anyone is ranked.</p>
        </article>
        <article>
          <span>02</span>
          <h2>See the reason</h2>
          <p>School and a shared employer outrank a shared city. Every point is listed on the profile.</p>
        </article>
        <article>
          <span>03</span>
          <h2>Edit the note</h2>
          <p>The draft can only open with a fact the matcher found. If there is no personal overlap, it says so.</p>
        </article>
        <article>
          <span>04</span>
          <h2>Track the next step</h2>
          <p>Test-send to yourself, then mark replied, meeting, or passed when something happens outside the tool.</p>
        </article>
      </section>

      <footer className="site-footer">
        <p>Founder inboxes are closed. Backgrounds are public bios and can be out of date.</p>
        <Link to="/method">How founder emails would be found and checked</Link>
      </footer>
    </main>
  );
}
