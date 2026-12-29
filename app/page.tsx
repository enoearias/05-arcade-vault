import { Suspense } from "react";
import { getGames } from "@/lib/games";
import HomeGamesRail from "@/components/HomeGamesRail";
import HomeClient from "./HomeClient";

async function Rail() {
  const games = await getGames();
  return <HomeGamesRail games={games.slice(0, 6)} />;
}

export default function HomePage() {
  return (
    <HomeClient
      rail={
        <Suspense fallback={<div className="mini-rail" />}>
          <Rail />
        </Suspense>
      }
    />
  );
}
