import { Suspense } from "react";
import { getGames, getGlobalRanking, getTopScores } from "@/lib/games";
import HallClient, { type HallTab } from "./HallClient";

const fmt = (n: number) => n.toLocaleString("es-ES");

async function HallData() {
  const [games, global] = await Promise.all([getGames(), getGlobalRanking(10)]);
  const perGame = await Promise.all(games.map((g) => getTopScores(g.id, 10)));

  const tabs: HallTab[] = [
    {
      id: "global",
      label: "GLOBAL",
      mainHeader: "RÉCORDS #1",
      subHeader: "SUMA MEJORES",
      rows: global.map((r) => ({
        rank: r.rank,
        name: r.name,
        main: `${r.records} ${r.records === 1 ? "RÉCORD" : "RÉCORDS"}`,
        sub: fmt(r.totalBest),
      })),
    },
    ...games.map((g, i) => ({
      id: g.id,
      label: g.title,
      mainHeader: "PUNTUACIÓN",
      subHeader: "FECHA",
      rows: perGame[i].map((r) => ({
        rank: r.rank,
        name: r.name,
        main: fmt(r.score),
        sub: r.date,
      })),
    })),
  ];

  return <HallClient tabs={tabs} />;
}

export default function HallPage() {
  return (
    <Suspense
      fallback={
        <div
          className="pixel"
          style={{ textAlign: "center", padding: 80, fontSize: 12 }}
        >
          CARGANDO…
        </div>
      }
    >
      <HallData />
    </Suspense>
  );
}
