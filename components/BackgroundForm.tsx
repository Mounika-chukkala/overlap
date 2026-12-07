import { useState } from "react";
import { ChipField } from "./ChipField";
import { demoProfile } from "@/lib/demo";
import { extractProfile } from "@/lib/extract";
import { SECTORS, type UserProfile } from "@/lib/types";

const empty = (): UserProfile => ({
  name: "",
  email: "",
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
});

export function BackgroundForm({
  initial,
  founderCount,
  companyTotal,
  onSave,
  onClear,
}: {
  initial: UserProfile | null;
  founderCount: number;
  companyTotal: number;
  onSave: (profile: UserProfile) => void;
  onClear: () => void;
}) {
  const [form, setForm] = useState<UserProfile>(initial ?? empty());
  const [notes, setNotes] = useState<string[]>([]);
  const [raw, setRaw] = useState("");
  const [paste, setPaste] = useState("");
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);

  function applyText(text: string) {
    const extracted = extractProfile(text);
    setRaw(text.slice(0, 20000));
    setNotes(extracted.notes);
    setForm((current) => ({
      ...current,
      ...extracted.profile,
      schools: extracted.profile.schools?.length ? extracted.profile.schools : current.schools,
      companies: extracted.profile.companies?.length ? extracted.profile.companies : current.companies,
      skills: extracted.profile.skills?.length ? extracted.profile.skills : current.skills,
      interests: extracted.profile.interests?.length ? extracted.profile.interests : current.interests,
      sectors: extracted.profile.sectors?.length ? extracted.profile.sectors : current.sectors,
      lookingFor: extracted.profile.lookingFor || current.lookingFor,
      timeSpent: extracted.profile.timeSpent || current.timeSpent,
      sample: false,
    }));
  }

  async function onFile(file: File) {
    setError("");
    setReading(true);
    try {
      if (file.name.toLowerCase().endsWith(".txt") || file.type.startsWith("text/")) {
        applyText(await file.text());
        return;
      }
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/parse", { method: "POST", body });
      const data = (await response.json()) as { text?: string; error?: string };
      if (!response.ok || !data.text) throw new Error(data.error || "Could not read that file.");
      applyText(data.text);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not read that file.");
    } finally {
      setReading(false);
    }
  }

  function save() {
    if (!form.name.trim()) {
      setError("Add your name. The drafts are signed with it.");
      return;
    }
    setError("");
    onSave({ ...form, name: form.name.trim(), sample: form.sample && form.name === demoProfile.name });
  }

  return (
    <div className="background">
      <div className="background-copy">
        <p className="kicker">Your background</p>
        <h1>Facts first. The list comes after.</h1>
        <p className="lede">
          Upload a resume or fill the form. Overlap keeps the structured facts on the server and ranks {founderCount} founders
          across {companyTotal} Indian startups from those facts alone.
        </p>
        <label
          className="drop"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            const file = event.dataTransfer.files?.[0];
            if (file) void onFile(file);
          }}
        >
          <input
            type="file"
            accept=".pdf,.txt,application/pdf,text/plain"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void onFile(file);
            }}
          />
          <strong>{reading ? "Reading…" : "Drop a PDF or a text resume"}</strong>
          <span>Or paste the text below. Nothing is sent to a model.</span>
        </label>
        <label className="field">
          <span>Paste resume text</span>
          <textarea
            value={paste}
            rows={5}
            placeholder="Paste a resume here if you would rather not upload a file."
            onChange={(event) => setPaste(event.target.value)}
          />
        </label>
        <div className="row-actions">
          <button type="button" className="btn" disabled={!paste.trim()} onClick={() => applyText(paste)}>
            Read pasted text
          </button>
          <button type="button" className="btn ghost" onClick={() => void fetch("/sample-resume.txt").then((response) => response.text()).then(applyText)}>
            Load the sample resume
          </button>
          <button type="button" className="btn ghost" onClick={() => { setForm(demoProfile); setNotes(["Sample profile loaded. Add your own email before a test send."]); }}>
            Use the demo profile
          </button>
        </div>
        {notes.length ? (
          <ul className="notes">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : null}
        {raw ? (
          <details className="raw">
            <summary>What was read</summary>
            <pre>{raw.slice(0, 4000)}</pre>
          </details>
        ) : null}
      </div>

      <form
        className="form-grid"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <label className="field">
          <span>Name</span>
          <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value, sample: false })} required />
        </label>
        <label className="field">
          <span>Email for test sends</span>
          <small>The only address this tool will open a mail draft to. Founders are not contacted.</small>
          <input
            type="email"
            value={form.email}
            placeholder="you@domain.com"
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
        </label>
        <label className="field">
          <span>City you live in</span>
          <input value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} placeholder="Bengaluru" />
        </label>
        <label className="field">
          <span>Where you grew up</span>
          <input value={form.hometown} onChange={(event) => setForm({ ...form, hometown: event.target.value })} placeholder="Chennai" />
        </label>
        <ChipField
          label="College"
          hint="Enter adds a campus. IIT Madras, BITS Pilani, and the other names the matcher knows work as aliases."
          values={form.schools}
          onChange={(schools) => setForm({ ...form, schools })}
          placeholder="IIT Madras"
        />
        <label className="field">
          <span>Degree</span>
          <input value={form.degree} onChange={(event) => setForm({ ...form, degree: event.target.value })} placeholder="B.Tech, Computer Science" />
        </label>
        <label className="field">
          <span>High school</span>
          <small>Used only when a founder’s public bio names the same school. Most will not.</small>
          <input value={form.highSchool} onChange={(event) => setForm({ ...form, highSchool: event.target.value })} />
        </label>
        <ChipField
          label="Companies"
          hint="Places you have worked. This is the strongest match when a founder built that company or worked there."
          values={form.companies}
          onChange={(companies) => setForm({ ...form, companies })}
          placeholder="Razorpay"
        />
        <ChipField
          label="Skills"
          values={form.skills}
          onChange={(skills) => setForm({ ...form, skills })}
          placeholder="TypeScript"
        />
        <ChipField
          label="Interests"
          hint="Only interests a founder has talked about in public can match. Football will not attach itself to someone who never mentioned it."
          values={form.interests}
          onChange={(interests) => setForm({ ...form, interests })}
          placeholder="open source"
        />
        <label className="field">
          <span>What you want</span>
          <input
            value={form.lookingFor}
            onChange={(event) => setForm({ ...form, lookingFor: event.target.value })}
            placeholder="a product engineer role"
          />
        </label>
        <fieldset className="field">
          <legend>Sectors you want</legend>
          <div className="sectors">
            {SECTORS.map((sector) => {
              const on = form.sectors.includes(sector);
              return (
                <button
                  type="button"
                  key={sector}
                  className={on ? "sector on" : "sector"}
                  aria-pressed={on}
                  onClick={() =>
                    setForm({
                      ...form,
                      sectors: on ? form.sectors.filter((item) => item !== sector) : [...form.sectors, sector],
                    })
                  }
                >
                  {sector}
                </button>
              );
            })}
          </div>
        </fieldset>
        <label className="field wide">
          <span>What you spend real time on</span>
          <textarea
            rows={4}
            value={form.timeSpent}
            onChange={(event) => setForm({ ...form, timeSpent: event.target.value })}
            placeholder="Weekends, teams, hobbies. This is context for you. It becomes an overlap only when a founder has said the same thing in public."
          />
        </label>
        {error ? <p className="form-error">{error}</p> : null}
        <div className="row-actions">
          <button className="btn primary" type="submit">
            Rank founders
          </button>
          <button
            className="btn ghost"
            type="button"
            onClick={() => {
              if (window.confirm("Clear the profile, drafts, and tracker saved in this browser?")) onClear();
            }}
          >
            Clear saved data
          </button>
        </div>
      </form>
    </div>
  );
}
