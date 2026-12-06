import type { User, SavedScore } from "./data";

export function getUser(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("av_user");
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function setUser(u: User): void {
  localStorage.setItem("av_user", JSON.stringify(u));
}

export function clearUser(): void {
  localStorage.removeItem("av_user");
}

export function saveScore(entry: SavedScore): void {
  const existing: SavedScore[] = getScores();
  existing.push(entry);
  localStorage.setItem("av_scores", JSON.stringify(existing));
}

export function getScores(): SavedScore[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("av_scores");
    return raw ? (JSON.parse(raw) as SavedScore[]) : [];
  } catch {
    return [];
  }
}
