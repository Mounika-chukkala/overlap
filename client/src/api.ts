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

export async function loadFounders(): Promise<Founder[]> {
  const response = await fetch("/api/founders");
  if (!response.ok) throw new Error("Could not load the founder database.");
  const body = (await response.json()) as { founders: Founder[] };
  return body.founders;
}

export async function loadWork(id: string): Promise<SavedWork> {
  const response = await fetch(`/api/profiles/${id}`);
  if (!response.ok) throw new Error("Could not load the saved profile.");
  return (await response.json()) as SavedWork;
}

export async function saveWork(id: string, work: SavedWork): Promise<void> {
  const response = await fetch(`/api/profiles/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(work),
  });
  if (!response.ok) throw new Error("Could not save.");
}

export async function clearWork(id: string): Promise<void> {
  await fetch(`/api/profiles/${id}`, { method: "DELETE" });
}
