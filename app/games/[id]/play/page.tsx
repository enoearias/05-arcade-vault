export const instant = false;

import { notFound } from "next/navigation";
import { getGame } from "@/lib/games";
import PlayPageClient from "./PlayPageClient";

export default async function PlayPage({ params }: PageProps<"/games/[id]/play">) {
  const { id } = await params;
  const game = await getGame(id);
  if (!game) notFound();
  return <PlayPageClient game={{ id: game.id, title: game.title }} />;
}
