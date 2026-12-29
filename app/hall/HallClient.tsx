"use client";

import { useState } from "react";
import Link from "next/link";

export type HallRow = {
  rank: number;
  name: string;
  main: string;
  sub: string;
};

export type HallTab = {
  id: string;
  label: string;
  mainHeader: string;
  subHeader: string;
  rows: HallRow[];
};

const GLOBAL_ID = "global";

function Slot({
  row,
  cls,
  num,
  champion,
}: {
  row?: HallRow;
  cls: string;
  num: string;
  champion?: boolean;
}) {
  return (
    <div className={"podium-slot " + cls}>
      {champion && (
        <div
          className="pixel"
          style={{ fontSize: 9, color: "var(--gold)", letterSpacing: "0.18em" }}
        >
          CAMPEÓN
        </div>
      )}
      <div
        className="rank-num"
        style={champion ? { fontSize: 36, marginTop: 4 } : undefined}
      >
        {num}
      </div>
      <div className="name">{row?.name ?? "---"}</div>
      <div className="score" style={champion ? { fontSize: 20 } : undefined}>
        {row?.main ?? "—"}
      </div>
      <div className="date">{row?.sub ?? ""}</div>
    </div>
  );
}

export default function HallClient({ tabs }: { tabs: HallTab[] }) {
  const [tabId, setTabId] = useState(GLOBAL_ID);
  const tab = tabs.find((t) => t.id === tabId) ?? tabs[0];
  const rows = tab.rows;

  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel" style={{ fontSize: 10 }}>
          LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA
        </p>
      </div>

      <div className="hall-tabs">
        {tabs.map((t) => (
          <button
            key={t.id}
            className={"chip" + (tabId === t.id ? " active" : "")}
            onClick={() => setTabId(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: 80,
            color: "var(--ink-faint)",
          }}
        >
          <div
            className="pixel"
            style={{ fontSize: 14, color: "var(--magenta)", marginBottom: 12 }}
          >
            AÚN NO HAY PUNTUACIONES
          </div>
          <div>Sé el primero en dejar tu nombre aquí.</div>
        </div>
      ) : (
        <>
          <div className="podium">
            <Slot row={rows[1]} cls="silver" num="02" />
            <Slot row={rows[0]} cls="gold" num="01" champion />
            <Slot row={rows[2]} cls="bronze" num="03" />
          </div>

          <div className="hall-table">
            <div className="th">
              <div>RANGO</div>
              <div>JUGADOR</div>
              <div>{tab.mainHeader}</div>
              <div>{tab.subHeader}</div>
            </div>
            {rows.map((r, i) => (
              <div
                key={r.rank}
                className={
                  "tr" +
                  (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "")
                }
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
                <div className="pl">{r.name}</div>
                <div className="sc">{r.main}</div>
                <div className="dt">{r.sub}</div>
              </div>
            ))}
          </div>
        </>
      )}

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link href="/" className="btn lg">
          VOLVER A LA BIBLIOTECA
        </Link>
      </div>
    </div>
  );
}
