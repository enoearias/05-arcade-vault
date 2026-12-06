"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Nav from "./Nav";
import { getUser, clearUser } from "@/lib/user";
import type { User } from "@/lib/data";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();

  useEffect(() => {
    setUser(getUser());
    const refresh = () => setUser(getUser());
    window.addEventListener("av:auth", refresh);
    return () => window.removeEventListener("av:auth", refresh);
  }, []);

  const handleSignOut = () => {
    clearUser();
    setUser(null);
    router.push("/");
  };

  return (
    <>
      <div className="av-bg" />
      <div className="av-noise" />
      <Nav user={user} onSignOut={handleSignOut} />
      <main className="av-main">{children}</main>
      <footer
        style={{
          borderTop: "1px solid var(--line)",
          padding: "20px 32px",
          textAlign: "center",
          color: "var(--ink-faint)",
          fontFamily: "var(--mono)",
          fontSize: 11,
          letterSpacing: "0.16em",
        }}
      >
        © 2026 ARCADE VAULT · HECHO CON PIXELES Y NEÓN · v2.6.0
      </footer>
    </>
  );
}
