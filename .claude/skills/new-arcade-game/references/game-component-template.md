# Plantilla — componente de juego

Basada en `components/games/asteroids/AsteroidsGame.tsx` (referencia viva; releerla si hay dudas). Reemplazar `<...>`.

## Estructura del archivo

```tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

const W = <ancho>
const H = <alto>
const GAME_ID = '<games.id>'          // p. ej. 'rocas' — NO el slug de la ruta
const GAME_KEYS = new Set([/* e.code que requieren preventDefault */ 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

let _ctx: CanvasRenderingContext2D | null = null   // asignado al inicio de cada efecto

// ── Utils / constantes / clases del juego original (portadas tal cual) ──

export default function <Name>Game() {
  const router = useRouter()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [screen, setScreen] = useState<'intro' | 'playing' | 'gameover'>('intro')

  // HUD (solo para mostrar; la simulación usa variables locales del efecto)
  const [displayScore, setDisplayScore] = useState(0)
  const [displayLives, setDisplayLives] = useState(3)   // quitar/cambiar según juego
  const [displayLevel, setDisplayLevel] = useState(1)

  const [paused, setPaused] = useState(false)
  const [playerName, setPlayerName] = useState('')
  const [saved, setSaved] = useState(false)

  const pausedRef = useRef(false)
  useEffect(() => { pausedRef.current = paused }, [paused])

  // Intro: Enter inicia
  useEffect(() => {
    if (screen !== 'intro') return
    function onKey(e: KeyboardEvent) {
      if (e.code === 'Enter') {
        setDisplayScore(0); setDisplayLives(3); setDisplayLevel(1)
        setPaused(false); setSaved(false); setPlayerName('')
        setScreen('playing')
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [screen])

  // Bucle de juego
  useEffect(() => {
    if (screen !== 'playing') return
    const canvas = canvasRef.current
    if (!canvas) return
    _ctx = canvas.getContext('2d')!

    const keys: Record<string, boolean> = {}
    const justPressed: Record<string, boolean> = {}

    function onKeyDown(e: KeyboardEvent) {
      if (GAME_KEYS.has(e.code)) e.preventDefault()
      if (e.code === 'Escape') { setScreen('intro'); return }
      if (!keys[e.code]) justPressed[e.code] = true
      keys[e.code] = true
    }
    function onKeyUp(e: KeyboardEvent) { keys[e.code] = false }
    document.addEventListener('keydown', onKeyDown, { capture: true, passive: false })
    document.addEventListener('keyup', onKeyUp)

    // … estado local, initGame(), update(dt), draw() portados del original …
    // En cada cambio visible de HUD: setDisplayScore(score), etc.
    // Al terminar la partida: internalState = 'gameover'

    let rafId: number
    let lastTime: number | null = null
    function loop(ts: number) {
      const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05)
      lastTime = ts
      if (!pausedRef.current) update(dt)
      draw()
      if (internalState === 'gameover') {
        setDisplayScore(score)
        setScreen('gameover')
        return                         // no re-pedir rAF
      }
      rafId = requestAnimationFrame(loop)
    }
    initGame()
    rafId = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(rafId)
      document.removeEventListener('keydown', onKeyDown, { capture: true })
      document.removeEventListener('keyup', onKeyUp)
    }
  }, [screen])

  const handleSave = async () => {
    if (!playerName.trim()) return
    await fetch(`/api/scores/${GAME_ID}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player_name: playerName.trim(), score: displayScore }),
    })
    setSaved(true)
  }

  const restart = () => {
    setDisplayScore(0); setDisplayLives(3); setDisplayLevel(1)
    setSaved(false); setPlayerName(''); setPaused(false)
    setScreen('playing')
  }

  return ( /* JSX: ver abajo */ )
}
```

## JSX (clases globales ya existentes, no crear CSS nuevo salvo necesidad)

```tsx
<div className="av-player fade-in">
  <div className="player-hud">
    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
      <div className="hud-stat"><div className="l">Puntuación</div><div className="v">{displayScore.toLocaleString('es-ES')}</div></div>
      {/* Vidas: className="hud-stat lives"; Nivel: "hud-stat level" */}
    </div>
    <div className="hud-actions">
      <button className="btn yellow" onClick={() => setPaused(p => !p)} disabled={screen !== 'playing'}>{paused ? 'REANUDAR' : 'PAUSA'}</button>
      <button className="btn magenta" onClick={() => setScreen('gameover')} disabled={screen !== 'playing'}>FIN</button>
      <button className="btn ghost" onClick={() => router.push('/games/<id>')}>SALIR</button>
    </div>
  </div>

  <div className="crt">
    <div className="crt-screen">
      <canvas ref={canvasRef} width={W} height={H} style={{ width: '100%', height: '100%', display: 'block' }} />
      {screen === 'intro' && (
        <div className="crt-content"><div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 20, letterSpacing: 4, marginBottom: 20 }}>TÍTULO</div>
          <div style={{ fontSize: 10, opacity: 0.6, letterSpacing: 2, marginBottom: 20 }}>CONTROLES…</div>
          <div style={{ fontSize: 12, letterSpacing: 2 }}>ENTER PARA INICIAR</div>
        </div></div>
      )}
      {paused && screen === 'playing' && (
        <div className="crt-content" style={{ background: 'rgba(0,0,0,0.6)', zIndex: 5 }}>
          <div>
            <div className="pixel" style={{ fontSize: 22, color: 'var(--yellow)' }}>EN PAUSA</div>
            <div className="mono" style={{ fontSize: 11, color: 'var(--ink-dim)', marginTop: 10, letterSpacing: '0.16em' }}>PULSA REANUDAR PARA CONTINUAR</div>
          </div>
        </div>
      )}
    </div>
    <div className="crt-bottom"><span className="led">SEÑAL OK</span><span>TÍTULO · CRT-83 · 60 HZ</span><span>CARGA · 1MB</span></div>
  </div>

  {screen === 'gameover' && (
    <div className="modal-bd"><div className="modal">
      <h2>FIN DEL JUEGO</h2>
      <div className="final-label">PUNTUACIÓN FINAL</div>
      <div className="final">{displayScore.toLocaleString('es-ES')}</div>
      {!saved ? (
        <div className="input-row">
          <input value={playerName} onChange={e => setPlayerName(e.target.value.toUpperCase().slice(0, 3))} placeholder="TUS INICIALES" maxLength={3} autoFocus />
          <button className="btn yellow" onClick={handleSave} disabled={!playerName.trim()}>GUARDAR PUNTUACIÓN</button>
        </div>
      ) : (<div className="toast-saved">▸ PUNTUACIÓN GUARDADA_</div>)}
      <div className="actions">
        <button className="btn" onClick={restart}>JUGAR DE NUEVO</button>
        <button className="btn magenta" onClick={() => router.push('/games')}>VOLVER AL VAULT</button>
      </div>
    </div></div>
  )}
</div>
```

## Adaptaciones por tipo de juego

- **Por turnos / sin rAF continuo** (p. ej. Tetris usa acumulador de `dt` con `dropInterval`): mantener el mismo loop rAF y acumular tiempo dentro de `update(dt)`.
- **Varios canvas** (Tetris: tablero + next): un `ref` por canvas; asignar `_ctx` por canvas o pasar ctx explícito.
- **Teclas extra** (`KeyP` pausa, `KeyX`): añadir a `GAME_KEYS` si el navegador tiene acción por defecto.
- **Score distinto de puntos** (Duelo: ~24): enviar entero igual; el ranking global usa récords #1 por juego, no suma de escalas.
- **Sin vidas/niveles**: quitar los `hud-stat` correspondientes.

## Rutas

`app/games/<slug>/page.tsx`
```tsx
export const instant = false

import <Name>Game from '@/components/games/<slug>/<Name>Game'

export default function <Name>Page() {
  return <<Name>Game />
}
```

`app/games/<slug>/layout.tsx`
```tsx
export default function <Name>Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
```
(Copiar el patrón actual de `app/games/asteroids/`; si el repo migra a `LayoutProps<>`, seguirlo.)

## SQL (MCP Supabase)

```sql
-- Juego nuevo
insert into games (id, title, short, long, cat, cover, color, href, sort_order)
values ('<id>', '<Título>', '<corto>', '<largo>', 'ARCADE', '<cover>', 'cyan', '/games/<slug>', <n>);

-- Juego ya sembrado
update games set href = '/games/<slug>' where id = '<id>';
```
Mirar una fila existente (`select * from games where id='rocas'`) para el formato de `cover`.
