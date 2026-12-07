import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { clientId, clearWork, loadFounders, loadWork, saveWork } from "@/client/src/api";
import { BackgroundForm } from "./BackgroundForm";
import { Mark } from "./Mark";
import { PeopleView } from "./PeopleView";
import { TrackerView } from "./TrackerView";
import { demoProfile } from "@/lib/demo";
import type { Draft, Founder, Outreach, UserProfile } from "@/lib/types";

type Tab = "background" | "people" | "tracker";

export function Workspace() {
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("background");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [outreach, setOutreach] = useState<Record<string, Outreach>>({});
  const [founders, setFounders] = useState<Founder[]>([]);
  const [toast, setToast] = useState("");
  const [loadError, setLoadError] = useState("");
  const idRef = useRef("");

  useEffect(() => {
    const id = clientId();
    idRef.current = id;
    const params = new URLSearchParams(window.location.search);
    Promise.all([loadFounders(), loadWork(id)])
      .then(([people, saved]) => {
        setFounders(people);
        if (saved.profile) {
          setProfile(saved.profile);
          setDrafts(saved.drafts ?? {});
          setOutreach(saved.outreach ?? {});
          setTab(params.get("tab") === "background" ? "background" : "people");
        } else if (params.get("demo") === "1") {
          setProfile({ ...demoProfile });
          setTab("people");
        }
        setReady(true);
      })
      .catch(() => setLoadError("Could not reach the API. From the project folder, run npm run dev."));
  }, []);

  useEffect(() => {
    if (!ready || !idRef.current) return;
    const handle = window.setTimeout(() => {
      void saveWork(idRef.current, { profile, drafts, outreach }).catch(() => setToast("Save failed. The API may be down."));
    }, 350);
    return () => window.clearTimeout(handle);
  }, [ready, profile, drafts, outreach]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 3400);
    return () => window.clearTimeout(id);
  }, [toast]);

  const updateOutreach = useCallback((id: string, patch: Partial<Outreach>) => {
    setOutreach((prev) => {
      const current = prev[id] ?? { status: "drafted" as const, note: "", updatedAt: new Date().toISOString() };
      return {
        ...prev,
        [id]: { ...current, ...patch, updatedAt: new Date().toISOString() },
      };
    });
  }, []);

  function clear() {
    void clearWork(idRef.current);
    setProfile(null);
    setDrafts({});
    setOutreach({});
    setTab("background");
  }

  const companies = new Set(founders.map((person) => person.company)).size;

  return (
    <div className={tab === "people" ? "app locked" : "app"}>
      <header className="topbar">
        <Mark />
        <nav className="tabs" aria-label="Workspace">
          {(["background", "people", "tracker"] as Tab[]).map((item) => (
            <button
              key={item}
              type="button"
              className="tab"
              aria-selected={tab === item}
              disabled={item !== "background" && !profile}
              onClick={() => setTab(item)}
            >
              {item === "background" ? "Background" : item === "people" ? "People" : "Tracker"}
            </button>
          ))}
        </nav>
        <Link to="/method" className="text-link">
          Email method
        </Link>
      </header>

      {!ready && !loadError ? <p className="loading">Loading your saved profile.</p> : null}
      {loadError ? <p className="loading">{loadError}</p> : null}

      {ready && tab === "background" ? (
        <BackgroundForm
          key={profile ? `${profile.name}-${profile.schools.join("|")}-${profile.companies.join("|")}` : "new"}
          initial={profile}
          founderCount={founders.length}
          companyTotal={companies}
          onSave={(next) => {
            setProfile(next);
            setTab("people");
          }}
          onClear={clear}
        />
      ) : null}

      {ready && tab === "people" && profile ? (
        <PeopleView
          profile={profile}
          founders={founders}
          drafts={drafts}
          outreach={outreach}
          onDraft={(id, draft) => setDrafts((prev) => ({ ...prev, [id]: draft }))}
          onOutreach={updateOutreach}
          onEditBackground={() => setTab("background")}
          onToast={setToast}
        />
      ) : null}

      {ready && tab === "tracker" && profile ? (
        <TrackerView founders={founders} outreach={outreach} onChange={updateOutreach} />
      ) : null}

      {toast ? (
        <div className="toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
