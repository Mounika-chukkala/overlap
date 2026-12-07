import { useEffect, useMemo, useRef, useState } from "react";
import { profileHash } from "@/lib/demo";
import { buildDraft, wordCount } from "@/lib/draft";
import { emailHypothesis } from "@/lib/email";
import { EMAIL_COST } from "@/lib/sourcing";
import { hasPersonalOverlap, rankFounders } from "@/lib/match";
import mxFile from "@/data/mx.json";
import { SECTORS, type Draft, type Founder, type Outreach, type Tone, type UserProfile } from "@/lib/types";

const mx = mxFile as { checkedAt: string; domains: Record<string, { ok: boolean; mx: string[] }> };

export function PeopleView({
  profile,
  founders,
  drafts,
  outreach,
  onDraft,
  onOutreach,
  onEditBackground,
  onToast,
}: {
  profile: UserProfile;
  founders: Founder[];
  drafts: Record<string, Draft>;
  outreach: Record<string, Outreach>;
  onDraft: (id: string, draft: Draft) => void;
  onOutreach: (id: string, patch: Partial<Outreach>) => void;
  onEditBackground: () => void;
  onToast: (message: string) => void;
}) {
  const matches = useMemo(() => rankFounders(profile, founders), [profile, founders]);
  const companyCount = useMemo(() => new Set(founders.map((person) => person.company)).size, [founders]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState<string>("All");
  const [personalOnly, setPersonalOnly] = useState(false);
  const [hideEmpty, setHideEmpty] = useState(true);
  const hash = profileHash(profile);
  const seenHash = useRef("");

  useEffect(() => {
    if (seenHash.current === hash) return;
    seenHash.current = hash;
    if (window.matchMedia("(min-width: 800px)").matches && matches[0]) {
      setSelectedId(matches[0].founder.id);
    } else {
      setSelectedId(null);
    }
  }, [hash, matches]);

  useEffect(() => {
    if (!selectedId || outreach[selectedId]) return;
    onOutreach(selectedId, { status: "drafted", note: "" });
  }, [selectedId, outreach, onOutreach]);

  const visible = matches.filter((row) => {
    if (hideEmpty && row.score === 0 && matches.some((item) => item.score > 0)) return false;
    if (personalOnly && !hasPersonalOverlap(row.overlaps)) return false;
    if (sector !== "All" && row.founder.sector !== sector) return false;
    if (query.trim()) {
      const blob = `${row.founder.name} ${row.founder.company} ${row.founder.city} ${row.overlaps[0]?.label ?? ""}`.toLowerCase();
      if (!blob.includes(query.trim().toLowerCase())) return false;
    }
    return true;
  });

  const selected = matches.find((row) => row.founder.id === selectedId) ?? null;
  const emptyHidden = matches.filter((row) => row.score === 0).length;

  return (
    <div className="people">
      <div className={`list-pane ${selected ? "has-selection" : ""}`}>
        <div className="list-head">
          <p className="kicker">Ranked for {profile.name}</p>
          <h2>
            {founders.length} founders, {companyCount} companies
          </h2>
          <p className="muted">Open someone to see where the bio came from, and what checking the inbox would cost.</p>
          {profile.sample ? (
            <p className="banner">Sample profile, so the flow is clickable. Replace it with your own background before you treat the list as yours.</p>
          ) : null}
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, company, city" />
          <div className="filters">
            <select value={sector} onChange={(event) => setSector(event.target.value)}>
              <option>All</option>
              {SECTORS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <label className="check">
              <input type="checkbox" checked={personalOnly} onChange={(event) => setPersonalOnly(event.target.checked)} />
              Personal overlap
            </label>
            <label className="check">
              <input type="checkbox" checked={hideEmpty} onChange={(event) => setHideEmpty(event.target.checked)} />
              Hide {emptyHidden} with no shared facts
            </label>
          </div>
        </div>
        <ul className="rows">
          {visible.map((row) => {
            const reason = row.overlaps[0];
            return (
              <li key={row.founder.id}>
                <button
                  type="button"
                  className={row.founder.id === selectedId ? "person-row active" : "person-row"}
                  onClick={() => setSelectedId(row.founder.id)}
                >
                  <span className="rank">{row.rank}</span>
                  <span>
                    <strong>{row.founder.name}</strong>
                    <em>
                      {row.founder.role}, {row.founder.company}
                    </em>
                    <span className="row-meta">
                      <span>{row.founder.city}</span>
                      {reason ? <span className={reason.personal ? "reason" : "reason faint"}>{reason.label}</span> : <span className="reason faint">No shared fact</span>}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {!visible.length ? <p className="muted pad">No founders match these filters.</p> : null}
      </div>

      <div className={`detail-pane ${selected ? "open" : ""}`}>
        {selected ? (
          <Detail
            key={selected.founder.id}
            profile={profile}
            hash={hash}
            ranked={selected}
            total={matches.length}
            draft={drafts[selected.founder.id]}
            onBack={() => setSelectedId(null)}
            onDraft={(draft) => onDraft(selected.founder.id, draft)}
            onTest={(email) => onOutreach(selected.founder.id, { status: "test_sent", testTo: email })}
            onEditBackground={onEditBackground}
            onToast={onToast}
          />
        ) : (
          <div className="empty-detail">
            <p>Select a founder to see the background and the draft.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Detail({
  profile,
  hash,
  ranked,
  total,
  draft,
  onBack,
  onDraft,
  onTest,
  onEditBackground,
  onToast,
}: {
  profile: UserProfile;
  hash: string;
  ranked: ReturnType<typeof rankFounders>[number];
  total: number;
  draft: Draft | undefined;
  onBack: () => void;
  onDraft: (draft: Draft) => void;
  onTest: (email: string) => void;
  onEditBackground: () => void;
  onToast: (message: string) => void;
}) {
  const { founder } = ranked;
  const tone = draft?.tone ?? "direct";
  const stale = Boolean(draft && draft.profileHash !== hash);
  const resolved: Draft = draft?.dirty
    ? draft
    : {
        ...buildDraft(profile, ranked, tone),
        tone,
        dirty: false,
        profileHash: hash,
      };

  const [subject, setSubject] = useState(resolved.subject);
  const [body, setBody] = useState(resolved.body);
  const [pendingTone, setPendingTone] = useState<Tone | null>(null);

  useEffect(() => {
    setSubject(resolved.subject);
    setBody(resolved.body);
    setPendingTone(null);
    // Reload the editor when the person, tone, or saved draft identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [founder.id, resolved.tone, resolved.dirty, resolved.profileHash, resolved.subject, resolved.body]);

  function commit(nextSubject: string, nextBody: string, nextTone: Tone, dirty: boolean) {
    onDraft({
      subject: nextSubject,
      body: nextBody,
      tone: nextTone,
      dirty,
      profileHash: hash,
      usedFacts: dirty ? resolved.usedFacts : buildDraft(profile, ranked, nextTone).usedFacts,
    });
  }

  function applyTone(next: Tone) {
    const built = buildDraft(profile, ranked, next);
    setSubject(built.subject);
    setBody(built.body);
    setPendingTone(null);
    onDraft({ ...built, tone: next, dirty: false, profileHash: hash });
  }

  function regenerate() {
    const built = buildDraft(profile, ranked, tone);
    const unchanged = built.subject === subject && built.body === body;
    const order: Tone[] = ["direct", "short", "warm"];
    const next = unchanged ? order[(order.indexOf(tone) + 1) % order.length] : tone;
    applyTone(next);
    onToast(unchanged ? `Wrote the ${next} version.` : "Replaced the edits with a new draft.");
  }

  const ownEmail = profile.email.trim();
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownEmail) && !ownEmail.endsWith("@example.com");
  const mailBody = `This is a test to myself. It was not sent to ${founder.name}.\n\n${body}`;
  const mailto = emailOk
    ? `mailto:${encodeURIComponent(ownEmail)}?subject=${encodeURIComponent(`[Test] ${subject}`)}&body=${encodeURIComponent(mailBody)}`
    : undefined;
  const hypothesis = emailHypothesis(founder);
  const mxRecord = mx.domains[founder.domain];

  return (
    <>
      <article className="profile">
        <button type="button" className="back" onClick={onBack}>
          Back to the list
        </button>
        <p className="kicker">
          Rank {ranked.rank} of {total} · {ranked.score} points
        </p>
        <h2 className="founder-name">{founder.name}</h2>
        <p className="role-line">
          {founder.role} at {founder.company} · {founder.city}
        </p>
        <p className="one-liner">{founder.oneLiner}</p>
        <div className="tags">
          <span>{founder.sector}</span>
          <span>{founder.stage}</span>
          <span>{founder.reach === "long-shot" ? "Founder email is a long shot" : "Founder note is plausible"}</span>
        </div>
        {founder.reach === "long-shot" ? (
          <p className="callout">
            This company is large. If you ever send this for real, aim it at a hiring manager on the team. A cold email to the founder is a long shot. The draft stays useful either way.
          </p>
        ) : (
          <p className="callout quiet">A note to the founder is still a reasonable first step at this company.</p>
        )}
        <h3>Why this rank</h3>
        {ranked.overlaps.length ? (
          <ul className="breakdown">
            {ranked.overlaps.map((overlap) => (
              <li key={`${overlap.kind}-${overlap.label}`}>
                <b>{overlap.weight}</b>
                <span>{overlap.detail}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>No shared school, work, city, or sector. They sit at the bottom of the list.</p>
        )}
        <h3>Background</h3>
        <p>{founder.about}</p>
        <ul className="timeline">
          {founder.experience.map((item) => (
            <li key={`${item.role}-${item.org}`}>
              <strong>{item.role}</strong>
              <span>{item.org}</span>
            </li>
          ))}
        </ul>
        {founder.education.length ? (
          <>
            <h3>Education</h3>
            <ul className="plain">
              {founder.education.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </>
        ) : (
          <p className="muted">Education was left blank because it was not solid enough to match on.</p>
        )}
        <h3>How this was found</h3>
        <p>{founder.source}</p>
        <h3>Founder inbox</h3>
        <div className="email-card">
          <p>
            No personal email is stored. If they have already published an address, that is the one to use. Otherwise the
            unverified pattern is <code>{hypothesis}</code>.
          </p>
          <p className="stamp">Not a send address</p>
          <p>
            {mxRecord
              ? mxRecord.ok
                ? `${founder.domain} has MX records, so the domain can receive mail. That does not prove this inbox exists.`
                : `${founder.domain} did not resolve MX records when last checked.`
              : "MX has not been checked for this domain yet. Run npm run check:mx."}
          </p>
          <p>{EMAIL_COST}</p>
          <p>
            <a href={founder.website} target="_blank" rel="noreferrer">
              {founder.website.replace(/^https:\/\//, "")}
            </a>
          </p>
        </div>
      </article>

      <section className="draft">
        <div className="draft-head">
          <p className="kicker">Draft</p>
          <div className="tones" role="group" aria-label="Tone">
            {(["direct", "short", "warm"] as Tone[]).map((item) => (
              <button
                type="button"
                key={item}
                className={tone === item ? "tone on" : "tone"}
                onClick={() => {
                  if (item === tone) return;
                  if (resolved.dirty) setPendingTone(item);
                  else applyTone(item);
                }}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        {stale && resolved.dirty ? (
          <p className="banner">
            Your background changed after this edit.{" "}
            <button type="button" className="text-button" onClick={() => applyTone(tone)}>
              Replace it with a new draft
            </button>
          </p>
        ) : null}
        {pendingTone ? (
          <p className="banner">
            You edited this. Reset to the {pendingTone} draft?{" "}
            <button type="button" className="text-button" onClick={() => applyTone(pendingTone)}>
              Reset
            </button>{" "}
            <button type="button" className="text-button" onClick={() => setPendingTone(null)}>
              Keep mine
            </button>
          </p>
        ) : null}
        <label className="field">
          <span>Subject</span>
          <input
            value={subject}
            onChange={(event) => {
              setSubject(event.target.value);
              commit(event.target.value, body, tone, true);
            }}
          />
        </label>
        <label className="field">
          <span>Email</span>
          <textarea
            rows={9}
            value={body}
            onChange={(event) => {
              setBody(event.target.value);
              commit(subject, event.target.value, tone, true);
            }}
          />
        </label>
        <p className="muted">{wordCount(body)} words · {wordCount(body) > 130 ? "Shorter notes get read." : "Short enough to read."}</p>
        <p className="facts">Facts in this draft: {resolved.usedFacts.join(", ") || "company only"}</p>
        <div className="row-actions">
          {mailto ? (
            <a
              className="btn primary"
              href={mailto}
              onClick={() => {
                commit(subject, body, tone, resolved.dirty);
                onTest(ownEmail);
                onToast(`Opened a test draft to ${ownEmail}. ${founder.firstName} was not emailed.`);
              }}
            >
              Send test to me
            </a>
          ) : (
            <button type="button" className="btn primary" onClick={() => { onToast("Add your own email in Background. Test sends only go to you."); onEditBackground(); }}>
              Add your email to test
            </button>
          )}
          <button
            type="button"
            className="btn"
            onClick={() => {
              void navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`).then(
                () => onToast("Draft copied."),
                () => onToast("Could not copy. Select the text instead."),
              );
            }}
          >
            Copy
          </button>
          <button type="button" className="btn ghost" onClick={regenerate}>
            Regenerate
          </button>
        </div>
        <p className="fine">If your mail app does not open, copy the draft and send it to yourself. The tracker still marks a test send when the button is used.</p>
      </section>
    </>
  );
}
