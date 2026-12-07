import type { Founder } from "./types";

export function emailHypothesis(founder: Founder): string {
  const local = founder.firstName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z]/g, "");
  return `${local}@${founder.domain}`;
}
