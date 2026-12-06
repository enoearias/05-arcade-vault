export const instant = false;

import PlayPageClient from "./PlayPageClient";

export default async function PlayPage({ params }: PageProps<"/game/[id]/play">) {
  const { id } = await params;
  return <PlayPageClient id={id} />;
}
