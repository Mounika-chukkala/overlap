import type { Draft, Founder, Outreach, UserProfile } from "@/lib/types";

const KEY = "overlap.client";

export type SavedWork = {
  profile: UserProfile | null;
  drafts: Record<string, Draft>;
  outreach: Record<string, Outreach>;
};

export function clientId(): string {
  const existing = window.localStorage.getItem(KEY);
  if (existing) return existing;
  const next = crypto.randomUUID();
  window.localStorage.setItem(KEY, next);
  return next;
}

const WORK = "overlap.work";
const emptyWork = (): SavedWork => ({ profile: null, drafts: {}, outreach: {} });

function readLocal(): SavedWork {
  try {
    const raw = localStorage.getItem(WORK);
    if (!raw) return emptyWork();
    const parsed = JSON.parse(raw) as SavedWork;
    return {
      profile: parsed.profile ?? null,
      drafts: parsed.drafts ?? {},
      outreach: parsed.outreach ?? {},
    };
  } catch {
    return emptyWork();
  }
}

function writeLocal(work: SavedWork): void {
  localStorage.setItem(WORK, JSON.stringify(work));
}

export async function loadFounders(): Promise<Founder[]> {
  try {
    const response = await fetch("/api/founders");
    if (response.ok) {
      const body = (await response.json()) as { founders: Founder[] };
      if (body.founders?.length) return body.founders;
    }
  } catch {
    // The hosted page has no API. The list is bundled below.
  }
  const { founders } = await import("@/lib/founders");
  return founders;
}

export async function loadWork(id: string): Promise<SavedWork> {
  try {
    const response = await fetch(`/api/profiles/${id}`);
    if (response.ok) return (await response.json()) as SavedWork;
  } catch {
    // Same browser keeps the profile when the API is not there.
  }
  return readLocal();
}

export async function saveWork(id: string, work: SavedWork): Promise<void> {
  writeLocal(work);
  try {
    const response = await fetch(`/api/profiles/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(work),
    });
    if (!response.ok) return;
  } catch {
    // The copy in this browser is enough for the hosted page.
  }
}

export async function clearWork(id: string): Promise<void> {
  localStorage.removeItem(WORK);
  try {
    await fetch(`/api/profiles/${id}`, { method: "DELETE" });
  } catch {
    // Already cleared in this browser.
  }
}

