"use client";

import { useRouter } from "next/navigation";

type RailGame = { id: string; title: string; cat: string; cover: string };

export default function HomeGamesRail({ games }: { games: RailGame[] }) {
  const router = useRouter();
  return (
    <div className="mini-rail">
      {games.map((g) => (
        <div
          key={g.id}
          className="mini-card"
          onClick={() => router.push("/games/" + g.id)}
        >
          <div className="mini-cover">
            <div className={"cover-bg " + g.cover} />
          </div>
          <div className="mini-meta">
            <div className="mini-title">{g.title}</div>
            <div className="mini-cat">{g.cat}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
