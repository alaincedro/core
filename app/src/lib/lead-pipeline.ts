export type LeadFollowUpState = "overdue" | "today" | "scheduled" | "unscheduled";

export function getLeadFollowUpState(nextFollowUp: string, today: string): LeadFollowUpState {
  if (!nextFollowUp) return "unscheduled";
  if (nextFollowUp < today) return "overdue";
  if (nextFollowUp === today) return "today";
  return "scheduled";
}

function relativeAge(timestamp: string, now: number): string | null {
  const parsed = Date.parse(timestamp);
  if (!Number.isFinite(parsed)) return null;
  const elapsed = now - parsed;
  if (elapsed < -60_000) return "in the future";
  const days = Math.floor(Math.max(0, elapsed) / 86_400_000);
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return days + " days ago";
  if (days < 30) return Math.floor(days / 7) + " weeks ago";
  if (days < 365) return Math.floor(days / 30) + " months ago";
  return Math.floor(days / 365) + " years ago";
}

/** Never invent a contact date for legacy leads that do not have one. */
export function getLeadInteractionLabel(
  lastContactedAt?: string,
  createdAt?: string,
  now = Date.now(),
): string {
  if (lastContactedAt) {
    const age = relativeAge(lastContactedAt, now);
    return age ? "Last contacted " + age : "Last contact date not recorded";
  }
  if (createdAt) {
    const age = relativeAge(createdAt, now);
    return age ? "Added " + age + " · contact not recorded" : "Contact history not recorded";
  }
  return "Contact history not recorded";
}
