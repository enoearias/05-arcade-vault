import { Suspense } from "react";
import { getGames } from "@/lib/games";
import GamesBrowser from "./GamesBrowser";

async function GamesList() {
  const games = await getGames();
  return <GamesBrowser games={games} />;
}

export default function BibliotecaPage() {
  return (
    <div className="fade-in">
      <section className="av-hero">
        <h1 className="flicker">ARCADE VAULT</h1>
        <div className="sub">
          INSERTA UNA MONEDA PARA JUGAR <span className="blink">_</span>
        </div>
      </section>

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
        <GamesList />
      </Suspense>
    </div>
  );
}
