// Server-only: usa la service_role key. No importar en Client Components.
import { supabase } from "@/lib/supabase";

export type Cat = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
export type Color = "cyan" | "magenta" | "green" | "yellow";

export type GameRow = {
  id: string;
  title: string;
  short: string;
  long: string;
  cat: Cat;
  cover: string;
  color: Color;
  href: string | null;
  best: number;
  plays: number;
};

export type ScoreRow = {
  rank: number;
  name: string;
  score: number;
  date: string;
};

export type GlobalRow = {
  rank: number;
  name: string;
  records: number;
  totalBest: number;
};

type DbGame = Omit<GameRow, "best" | "plays"> & { sort_order: number };
type DbScore = {
  game_id: string;
  player_name: string;
  score: number;
  created_at: string;
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getUTCFullYear()}`;
}

// Orden: score desc; en empate gana el created_at más antiguo.
function byScoreThenOldest(a: DbScore, b: DbScore): number {
  return b.score - a.score || a.created_at.localeCompare(b.created_at);
}

async function fetchAllScores(): Promise<DbScore[]> {
  const { data, error } = await supabase
    .from("scores")
    .select("game_id, player_name, score, created_at");
  if (error) throw new Error(`scores: ${error.message}`);
  return data ?? [];
}

function toGameRows(games: DbGame[], scores: DbScore[]): GameRow[] {
  const agg = new Map<string, { best: number; plays: number }>();
  for (const s of scores) {
    const cur = agg.get(s.game_id) ?? { best: 0, plays: 0 };
    cur.best = Math.max(cur.best, s.score);
    cur.plays += 1;
    agg.set(s.game_id, cur);
  }
  return games.map(({ sort_order: _sortOrder, ...g }) => ({
    ...g,
    best: agg.get(g.id)?.best ?? 0,
    plays: agg.get(g.id)?.plays ?? 0,
  }));
}

async function fetchGames(): Promise<DbGame[]> {
  const { data, error } = await supabase
    .from("games")
    .select("id, title, short, long, cat, cover, color, href, sort_order")
    .order("sort_order");
  if (error) throw new Error(`games: ${error.message}`);
  return (data ?? []) as DbGame[];
}

export async function getGames(): Promise<GameRow[]> {
  const [games, scores] = await Promise.all([fetchGames(), fetchAllScores()]);
  return toGameRows(games, scores);
}

export async function getGame(id: string): Promise<GameRow | null> {
  const { data, error } = await supabase
    .from("games")
    .select("id, title, short, long, cat, cover, color, href, sort_order")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`games: ${error.message}`);
  if (!data) return null;

  const { data: scores, error: sErr } = await supabase
    .from("scores")
    .select("game_id, player_name, score, created_at")
    .eq("game_id", id);
  if (sErr) throw new Error(`scores: ${sErr.message}`);

  return toGameRows([data as DbGame], scores ?? [])[0];
}

export async function getTopScores(
  gameId: string,
  limit = 10
): Promise<ScoreRow[]> {
  const { data, error } = await supabase
    .from("scores")
    .select("player_name, score, created_at")
    .eq("game_id", gameId)
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) throw new Error(`scores: ${error.message}`);
  return (data ?? []).map((r, i) => ({
    rank: i + 1,
    name: r.player_name,
    score: r.score,
    date: formatDate(r.created_at),
  }));
}

// Ranking GLOBAL: nº de récords #1 por juego; desempate por suma de esos scores.
export async function getGlobalRanking(limit = 10): Promise<GlobalRow[]> {
  const scores = await fetchAllScores();

  const topPerGame = new Map<string, DbScore>();
  for (const s of scores) {
    const cur = topPerGame.get(s.game_id);
    if (!cur || byScoreThenOldest(s, cur) < 0) topPerGame.set(s.game_id, s);
  }

  const players = new Map<string, { records: number; totalBest: number }>();
  for (const s of topPerGame.values()) {
    const cur = players.get(s.player_name) ?? { records: 0, totalBest: 0 };
    cur.records += 1;
    cur.totalBest += s.score;
    players.set(s.player_name, cur);
  }

  return [...players.entries()]
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.records - a.records || b.totalBest - a.totalBest)
    .slice(0, limit)
    .map((r, i) => ({ rank: i + 1, ...r }));
}
