// Display rules for the profile page (UX §4.6, P1).

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

/** "3 followers · 1 following" (counts are text; the lists open in P1 only). */
export function countsLine(followers: number, following: number): string {
  return `${plural(followers, "follower", "followers")} · ${following} following`;
}

/** Up to two initials for the placeholder avatar (no uploads until the avatar task). */
export function initials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  const letters = parts.slice(0, 2).map((p) => Array.from(p)[0] ?? "");
  return letters.join("").toUpperCase() || "?";
}

export type UpdateType = "started" | "progress" | "finished";

/** Reading-update label (UX §4.5); progress shows the percentage in text as well. */
export function updateLabel(type: UpdateType, percent: number | null): string {
  switch (type) {
    case "started":
      return "Started";
    case "finished":
      return "Finished";
    case "progress":
      return percent === null ? "Progress" : `Progress · ${percent}%`;
  }
}
