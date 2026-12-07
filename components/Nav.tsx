"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { User } from "@/lib/data";

interface NavProps {
  user: User | null;
  onSignOut: () => void;
}

function NavLinks({ open, close }: { open: boolean; close: () => void }) {
  const pathname = usePathname();
  const isHome  = pathname === "/";
  const isGames = pathname === "/games" || pathname.startsWith("/games/");
  const isHall  = pathname === "/hall";
  const isAbout = pathname === "/about";
  const isAuth  = pathname === "/auth";

  return (
    <>
      <div className="links">
        <Link href="/"      className={isHome  ? "active" : ""}>HOME</Link>
        <Link href="/games" className={isGames ? "active" : ""}>GAMES</Link>
        <Link href="/hall"  className={isHall  ? "active" : ""}>SALÓN DE LA FAMA</Link>
        <Link href="/about" className={isAbout ? "active" : ""}>ACERCA DE</Link>
      </div>
      <div
        className={"av-mobile-backdrop" + (open ? " open" : "")}
        onClick={close}
      />
      <aside className={"av-mobile-panel" + (open ? " open" : "")}>
        <div className="pixel neon-cyan" style={{ fontSize: 11, marginBottom: 16 }}>
          MENÚ
        </div>
        <Link href="/"      className={isHome  ? "active" : ""} onClick={close}>HOME</Link>
        <Link href="/games" className={isGames ? "active" : ""} onClick={close}>GAMES</Link>
        <Link href="/hall"  className={isHall  ? "active" : ""} onClick={close}>SALÓN DE LA FAMA</Link>
        <Link href="/about" className={isAbout ? "active" : ""} onClick={close}>ACERCA DE</Link>
        <Link href="/auth"  className={isAuth  ? "active" : ""} onClick={close}>Iniciar Sesión</Link>
        <div style={{ flex: 1 }} />
        <div className="pixel" style={{ fontSize: 9, color: "var(--ink-faint)", letterSpacing: "0.16em" }}>
          CRÉDITOS · 03
        </div>
      </aside>
    </>
  );
}

export default function Nav({ user, onSignOut }: NavProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <nav className="av-nav">
        <Link href="/" className="logo" onClick={close}>
          <div className="logo-mark" />
          <div className="logo-text neon-cyan">
            ARCADE <span className="neon-magenta">VAULT</span>
          </div>
        </Link>

        <Suspense fallback={<div className="links" />}>
          <NavLinks open={open} close={close} />
        </Suspense>

        <div className="spacer" />

        <div className="coin-counter">
          <span className="coin" />
          <span>CRÉDITOS · 03</span>
        </div>

        {user ? (
          <button className="btn ghost auth-btn" onClick={onSignOut}>
            {user.name} ▾
          </button>
        ) : (
          <Link href="/auth" className="btn auth-btn">Iniciar Sesión</Link>
        )}

        <button
          className="btn ghost hamburger"
          onClick={() => setOpen(true)}
          aria-label="Menú"
        >
          ≡
        </button>
      </nav>
    </>
  );
}
