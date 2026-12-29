import type { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(
  req: NextRequest,
  ctx: RouteContext<'/api/scores/[gameId]'>
) {
  const { gameId } = await ctx.params

  const body = await req.json().catch(() => null)

  if (!body) {
    return Response.json({ ok: false, error: 'Invalid JSON' }, { status: 400 })
  }

  const { player_name, score } = body

  if (
    typeof player_name !== 'string' ||
    player_name.trim().length === 0 ||
    player_name.trim().length > 3
  ) {
    return Response.json(
      { ok: false, error: 'player_name must be 1–3 characters' },
      { status: 400 }
    )
  }

  if (typeof score !== 'number' || !Number.isInteger(score) || score < 0) {
    return Response.json(
      { ok: false, error: 'score must be a non-negative integer' },
      { status: 400 }
    )
  }

  const { data: game, error: gameError } = await supabase
    .from('games')
    .select('id')
    .eq('id', gameId)
    .maybeSingle()

  if (gameError) {
    return Response.json({ ok: false, error: gameError.message }, { status: 500 })
  }

  if (!game) {
    return Response.json({ ok: false, error: 'Game not found' }, { status: 404 })
  }

  const { error } = await supabase.from('scores').insert({
    game_id: gameId,
    player_name: player_name.trim().toUpperCase(),
    score,
  })

  if (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 })
  }

  return Response.json({ ok: true })
}
