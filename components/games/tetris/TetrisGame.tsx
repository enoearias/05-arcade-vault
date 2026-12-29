'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ABILITIES,
  MAX_START_LEVEL,
  MODES,
  SKIN_NAMES,
  SKIN_ORDER,
  createTetrisEngine,
  type Engine,
  type EngineStatus,
  type GameResult,
  type Hud,
  type ModeId,
  type SkinId,
} from './engine'
import './tetris.css'

const GAME_ID = 'caida'
const SKIN_KEY = 'tetris-skin'
const MUTE_KEY = 'tetris-muted'
const LEVEL_KEY = 'tetris-start-level'

const MODE_IDS = Object.keys(MODES) as ModeId[]

const EMPTY_HUD: Hud = {
  score: 0,
  lines: 0,
  level: 1,
  combo: 0,
  modeName: MODES.clasico.name,
  objective: 'Sin límite',
  status: [],
  energy: 0,
  holdLocked: false,
  holdCharges: 0,
  queueReveal: 0,
  b2b: false,
  canUndo: false,
}

const PAUSE_OPTIONS = [
  { id: 'resume', name: 'Reanudar', desc: 'Volver al juego' },
  { id: 'restart', name: 'Reiniciar', desc: 'Nueva partida en el modo actual' },
  { id: 'controls', name: 'Ver controles', desc: 'Lista de teclas' },
  { id: 'level', name: 'Nivel inicial', desc: '← → para cambiar · próxima partida' },
] as const

const CONTROL_KEYS: [string, string][] = [
  ['← →', 'mover'],
  ['↑ / X', 'rotar horario'],
  ['Z', 'rotar antihorario'],
  ['↓', 'bajar'],
  ['Espacio', 'caída rápida'],
  ['C / Shift', 'guardar pieza'],
  ['E', 'habilidades (energía llena)'],
  ['P / Esc', 'pausa'],
  ['M', 'sonido'],
]

const boardSkinClass: Record<SkinId, string> = {
  retro: '',
  neon: 'tt-boardNeon',
  pastel: 'tt-boardPastel',
  pixel: 'tt-boardPixel',
}

export default function TetrisGame() {
  const router = useRouter()
  const boardRef = useRef<HTMLCanvasElement>(null)
  const nextRef = useRef<HTMLCanvasElement>(null)
  const holdRef = useRef<HTMLCanvasElement>(null)
  const queueRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<Engine | null>(null)

  const [status, setStatus] = useState<EngineStatus>('idle')
  const [hud, setHud] = useState<Hud>(EMPTY_HUD)
  const [result, setResult] = useState<GameResult | null>(null)
  const [showModes, setShowModes] = useState(true)
  const [lastMode, setLastMode] = useState<ModeId>('clasico')
  const [skin, setSkin] = useState<SkinId>('retro')
  const [muted, setMuted] = useState(false)
  const [startLevel, setStartLevel] = useState(1)
  const [pauseSel, setPauseSel] = useState(0)
  const [pauseView, setPauseView] = useState<'main' | 'controls'>('main')
  const [playerName, setPlayerName] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const startLevelRef = useRef(1)
  useEffect(() => {
    startLevelRef.current = startLevel
  }, [startLevel])

  // Motor: se crea una vez; el cleanup quita el listener de teclado y el rAF
  useEffect(() => {
    const engine = createTetrisEngine({
      board: boardRef.current!,
      next: nextRef.current!,
      hold: holdRef.current!,
      queue: queueRef.current!,
      onHud: setHud,
      onStatus: s => {
        setStatus(s)
        if (s === 'paused') {
          setPauseSel(0)
          setPauseView('main')
        }
      },
      onGameOver: r => {
        setResult(r)
        setPlayerName('')
        setSaved(false)
      },
      onMute: m => {
        setMuted(m)
        try { localStorage.setItem(MUTE_KEY, m ? '1' : '0') } catch { /* sin almacenamiento */ }
      },
    })
    engineRef.current = engine

    // Preferencias guardadas: solo existen en cliente, se aplican tras montar
    queueMicrotask(() => {
      try {
        const s = localStorage.getItem(SKIN_KEY) as SkinId | null
        if (s && SKIN_ORDER.includes(s)) {
          setSkin(s)
          engine.setSkin(s)
        }
        const m = localStorage.getItem(MUTE_KEY) === '1'
        setMuted(m)
        engine.setMuted(m)
        const lv = parseInt(localStorage.getItem(LEVEL_KEY) ?? '', 10)
        if (lv >= 1 && lv <= MAX_START_LEVEL) setStartLevel(lv)
      } catch { /* sin almacenamiento */ }
    })

    return () => {
      engine.destroy()
      engineRef.current = null
    }
  }, [])

  const begin = (mode: ModeId) => {
    setLastMode(mode)
    setShowModes(false)
    setResult(null)
    engineRef.current?.start(mode, startLevelRef.current)
  }

  const changeStartLevel = (n: number) => {
    const v = Math.min(MAX_START_LEVEL, Math.max(1, n))
    setStartLevel(v)
    try { localStorage.setItem(LEVEL_KEY, String(v)) } catch { /* sin almacenamiento */ }
  }

  const activatePause = (id: (typeof PAUSE_OPTIONS)[number]['id']) => {
    if (id === 'resume') engineRef.current?.togglePause()
    else if (id === 'restart') engineRef.current?.restart(startLevelRef.current)
    else if (id === 'controls') setPauseView('controls')
  }

  // Teclado de los menús (el motor gestiona el juego)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof Element && e.target.matches('input, textarea')) return
      if (showModes && status !== 'playing') {
        if (e.code === 'Enter') {
          e.preventDefault()
          begin(lastMode)
          return
        }
        const m = /^(?:Digit|Numpad)([1-6])$/.exec(e.code)
        if (m) begin(MODE_IDS[Number(m[1]) - 1])
        return
      }
      if (status !== 'paused' || e.repeat) return
      if (pauseView === 'controls') {
        if (['Enter', 'NumpadEnter', 'Space', 'Backspace'].includes(e.code)) {
          e.preventDefault()
          setPauseView('main')
        }
        return
      }
      const n = PAUSE_OPTIONS.length
      switch (e.code) {
        case 'ArrowUp': setPauseSel(s => (s + n - 1) % n); break
        case 'ArrowDown': setPauseSel(s => (s + 1) % n); break
        case 'ArrowLeft':
        case 'ArrowRight':
          if (PAUSE_OPTIONS[pauseSel].id === 'level') changeStartLevel(startLevel + (e.code === 'ArrowRight' ? 1 : -1))
          break
        case 'Enter':
        case 'NumpadEnter':
        case 'Space':
          e.preventDefault()
          activatePause(PAUSE_OPTIONS[pauseSel].id)
          break
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [showModes, status, lastMode, pauseView, pauseSel, startLevel])

  const cycleSkin = () => {
    const next = SKIN_ORDER[(SKIN_ORDER.indexOf(skin) + 1) % SKIN_ORDER.length]
    setSkin(next)
    engineRef.current?.setSkin(next)
    try { localStorage.setItem(SKIN_KEY, next) } catch { /* sin almacenamiento */ }
  }

  const toggleMute = () => {
    const m = !muted
    setMuted(m)
    engineRef.current?.setMuted(m)
    try { localStorage.setItem(MUTE_KEY, m ? '1' : '0') } catch { /* sin almacenamiento */ }
  }

  const handleSave = async () => {
    if (!result || !playerName.trim() || saving) return
    setSaving(true)
    try {
      const res = await fetch(`/api/scores/${GAME_ID}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ player_name: playerName.trim(), score: result.score }),
      })
      if (res.ok) setSaved(true)
    } finally {
      setSaving(false)
    }
  }

  const blur = (e: React.MouseEvent<HTMLElement>) => e.currentTarget.blur() // evita que Espacio active el botón

  const playing = status === 'playing' || status === 'paused' || status === 'abilities'

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{hud.score.toLocaleString('es-ES')}</div>
          </div>
          <div className="hud-stat">
            <div className="l">Líneas</div>
            <div className="v">{hud.lines}</div>
          </div>
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(hud.level).padStart(2, '0')}</div>
          </div>
          <div className="hud-stat">
            <div className="l">Combo</div>
            <div className="v">{hud.combo > 1 ? `×${hud.combo}` : '–'}</div>
          </div>
        </div>
        <div className="hud-actions">
          <button className="btn" title={muted ? 'Activar sonido (M)' : 'Silenciar (M)'} onClick={e => { blur(e); toggleMute() }}>
            {muted ? '🔇' : '🔊'}
          </button>
          <button className="btn" onClick={e => { blur(e); cycleSkin() }}>
            🎨 SKIN: {SKIN_NAMES[skin].toUpperCase()}
          </button>
          <button
            className="btn yellow"
            onClick={e => { blur(e); engineRef.current?.togglePause() }}
            disabled={!playing || status === 'abilities'}
          >
            {status === 'paused' ? 'REANUDAR' : 'PAUSA'}
          </button>
          <button
            className="btn magenta"
            onClick={e => { blur(e); engineRef.current?.endNow() }}
            disabled={!playing}
          >
            FIN
          </button>
          <button className="btn ghost" onClick={() => router.push(`/games/${GAME_ID}`)}>
            SALIR
          </button>
        </div>
      </div>

      <div className="crt">
        <div className="crt-screen">
          <div className={'tt-stage'}>
            <aside className={'tt-side'}>
              <div className={`${'tt-panel'} ${hud.holdLocked ? 'tt-panelLocked' : ''}`}>
                <span className={'tt-label'}>HOLD <small>(C / Shift)</small></span>
                <canvas ref={holdRef} width={120} height={120} className={'tt-preview'} />
                <span className={'tt-hint'}>{hud.holdCharges > 0 ? `+${hud.holdCharges} usos extra` : ''}</span>
              </div>
              <div className={'tt-panel'}>
                <span className={'tt-label'}>MODO</span>
                <span className={'tt-modeName'}>{hud.modeName}</span>
                <span className={'tt-hint'}>{hud.objective}</span>
              </div>
              <div className={'tt-panel'}>
                <span className={'tt-label'}>ENERGÍA <small>(E)</small></span>
                <div className={`${'tt-energy'} ${hud.energy >= 100 ? 'tt-energyFull' : ''}`}>
                  <div className={'tt-energyFill'} style={{ width: `${hud.energy}%` }} />
                </div>
                <span className={'tt-hint'}>{hud.energy >= 100 ? '¡Lista! Pulsa E' : `${hud.energy}%`}</span>
              </div>
              <div className={'tt-panel'}>
                <span className={'tt-label'}>ESTADO</span>
                <span className={'tt-hint'}>{hud.status.join('\n') || '—'}</span>
              </div>
            </aside>

            <canvas
              ref={boardRef}
              width={300}
              height={600}
              className={`${'tt-board'} ${boardSkinClass[skin]}`}
            />

            <aside className={'tt-side'}>
              <div className={'tt-panel'}>
                <span className={'tt-label'}>SIGUIENTE</span>
                <canvas ref={nextRef} width={120} height={120} className={'tt-preview'} />
              </div>
              <div className={'tt-panel'} style={{ display: hud.queueReveal > 0 ? 'flex' : 'none' }}>
                <span className={'tt-label'}>DESPUÉS</span>
                <canvas ref={queueRef} width={120} height={240} className={'tt-previewTall'} />
              </div>
              <ul className={`${'tt-panel'} ${'tt-controls'}`} style={{ display: hud.queueReveal > 0 ? 'none' : 'flex' }}>
                <li><kbd>← →</kbd>mover</li>
                <li><kbd>↑ X</kbd>rotar <kbd>Z</kbd>↺</li>
                <li><kbd>↓</kbd>bajar</li>
                <li><kbd>Esp</kbd>caída</li>
                <li><kbd>C</kbd>guardar</li>
                <li><kbd>E</kbd>habilidad</li>
                <li><kbd>P</kbd>pausa</li>
                <li><kbd>M</kbd>sonido</li>
              </ul>
            </aside>
          </div>

          {showModes && (
            <div className={'tt-overlay'}>
              <div className={'tt-title'}>TETRIS</div>
              <div className={'tt-subtitle'}>ELIGE UN MODO · TECLAS 1–6 · ENTER = CLÁSICO</div>
              <div className={'tt-menu'}>
                {MODE_IDS.map((id, i) => (
                  <button key={id} className={'tt-menuBtn'} onClick={e => { blur(e); begin(id) }}>
                    <strong>{i + 1} · {MODES[id].name}</strong>
                    <small>{MODES[id].desc}</small>
                  </button>
                ))}
              </div>
            </div>
          )}

          {status === 'paused' && (
            <div className={'tt-overlay'}>
              <div className={'tt-title'}>PAUSA</div>
              {pauseView === 'controls' ? (
                <>
                  <ul className={'tt-controlList'}>
                    {CONTROL_KEYS.map(([k, a]) => (
                      <li key={k}><kbd>{k}</kbd>{a}</li>
                    ))}
                  </ul>
                  <div className={'tt-menuOne'}>
                    <button className={`${'tt-menuBtn'} ${'tt-menuSelected'}`} onClick={e => { blur(e); setPauseView('main') }}>
                      <strong>Volver</strong>
                      <small>Enter / Retroceso</small>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className={'tt-subtitle'}>↑↓ ELEGIR · ENTER ACEPTAR · P / ESC REANUDAR</div>
                  <div className={'tt-menuOne'}>
                    {PAUSE_OPTIONS.map((opt, i) => (
                      <button
                        key={opt.id}
                        className={`${'tt-menuBtn'} ${i === pauseSel ? 'tt-menuSelected' : ''}`}
                        onClick={e => {
                          blur(e)
                          setPauseSel(i)
                          if (opt.id !== 'level') activatePause(opt.id)
                        }}
                      >
                        <strong>
                          {opt.name}
                          {opt.id === 'level' ? `: ${startLevel}` : ''}
                        </strong>
                        <small>{opt.desc}</small>
                        {opt.id === 'level' && (
                          <span className={'tt-levelCtrl'}>
                            <span onClick={ev => { ev.stopPropagation(); changeStartLevel(startLevel - 1) }}>−</span>
                            <span onClick={ev => { ev.stopPropagation(); changeStartLevel(startLevel + 1) }}>+</span>
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {status === 'abilities' && (
            <div className={'tt-overlay'}>
              <div className={'tt-title'}>HABILIDADES</div>
              <div className={'tt-subtitle'}>ELIGE CON 1–5 · ESC CANCELA</div>
              <div className={'tt-menuOne'}>
                {ABILITIES.map((ab, i) => (
                  <button
                    key={ab.id}
                    className={'tt-menuBtn'}
                    disabled={ab.id === 'deshacer' && !hud.canUndo}
                    onClick={e => { blur(e); engineRef.current?.activateAbility(i) }}
                  >
                    <strong>{i + 1} · {ab.name}</strong>
                    <small>{ab.desc}</small>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>TETRIS · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>

      {status === 'over' && result && !showModes && (
        <div className="modal-bd">
          <div className="modal">
            <h2>{result.title}</h2>
            <div className="final-label">
              PUNTUACIÓN FINAL · {MODES[result.mode].name.toUpperCase()}
              {result.win && result.mode === 'sprint' ? ` · ${Math.ceil(result.timeMs / 1000)} S` : ''}
            </div>
            <div className="final">{result.score.toLocaleString('es-ES')}</div>
            <div className="final-label">
              {result.lines} LÍNEAS · COMBO MÁX {result.maxCombo > 1 ? `×${result.maxCombo}` : '–'}
            </div>
            {!saved ? (
              <div className="input-row">
                <input
                  value={playerName}
                  onChange={e => setPlayerName(e.target.value.toUpperCase().replace(/\s/g, '').slice(0, 3))}
                  placeholder="TUS INICIALES"
                  maxLength={3}
                  autoFocus
                />
                <button
                  className="btn yellow"
                  onClick={handleSave}
                  disabled={!playerName.trim() || saving || result.score <= 0}
                >
                  GUARDAR PUNTUACIÓN
                </button>
              </div>
            ) : (
              <div className="toast-saved">▸ PUNTUACIÓN GUARDADA_</div>
            )}
            <div className="actions">
              <button className="btn" onClick={() => begin(result.mode)}>JUGAR DE NUEVO</button>
              <button className="btn yellow" onClick={() => { setResult(null); setShowModes(true) }}>
                ELEGIR MODO
              </button>
              <button className="btn magenta" onClick={() => router.push('/games')}>
                VOLVER AL VAULT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
