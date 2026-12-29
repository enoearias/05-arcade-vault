'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

const GAME_ID = 'caida'
const COLS = 10
const ROWS = 20
const BLOCK = 30
const NEXT_SIZE = 120
const GRID_LINE = 'rgba(255,255,255,0.06)'

const COLORS: (string | null)[] = [
  null,
  '#4dd0e1', // I
  '#ffd54f', // O
  '#ba68c8', // T
  '#81c784', // S
  '#e57373', // Z
  '#90caf9', // J
  '#ffb74d', // L
  '#9e9e9e', // N (tuerca)
]

const PIECES: number[][][] = [
  [],
  [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  [[2, 2], [2, 2]],
  [[0, 3, 0], [3, 3, 3], [0, 0, 0]],
  [[0, 4, 4], [4, 4, 0], [0, 0, 0]],
  [[5, 5, 0], [0, 5, 5], [0, 0, 0]],
  [[6, 0, 0], [6, 6, 6], [0, 0, 0]],
  [[0, 0, 7], [7, 7, 7], [0, 0, 0]],
  [[8, 8, 8], [8, 0, 8], [8, 8, 8]],
]

const LINE_SCORES = [0, 100, 300, 500, 800]
const GAME_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'])

type Piece = { type: number; shape: number[][]; x: number; y: number }

function createBoard(): number[][] {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0))
}

function randomPiece(): Piece {
  const type = Math.floor(Math.random() * 8) + 1
  const shape = PIECES[type].map(row => [...row])
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 }
}

function rotateCW(shape: number[][]): number[][] {
  const rows = shape.length
  const cols = shape[0].length
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0))
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) result[c][rows - 1 - r] = shape[r][c]
  return result
}

function drawBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  colorIndex: number,
  size: number,
  alpha = 1
) {
  if (!colorIndex) return
  ctx.globalAlpha = alpha
  ctx.fillStyle = COLORS[colorIndex]!
  ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2)
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.fillRect(x * size + 1, y * size + 1, size - 2, 4)
  ctx.globalAlpha = 1
}

export default function TetrisGame() {
  const router = useRouter()
  const boardRef = useRef<HTMLCanvasElement>(null)
  const nextRef = useRef<HTMLCanvasElement>(null)
  const [screen, setScreen] = useState<'intro' | 'playing' | 'gameover'>('intro')

  const [displayScore, setDisplayScore] = useState(0)
  const [displayLines, setDisplayLines] = useState(0)
  const [displayLevel, setDisplayLevel] = useState(1)

  const [paused, setPaused] = useState(false)
  const [playerName, setPlayerName] = useState('')
  const [saved, setSaved] = useState(false)

  const pausedRef = useRef(false)
  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  const resetUi = () => {
    setDisplayScore(0)
    setDisplayLines(0)
    setDisplayLevel(1)
    setPaused(false)
    setSaved(false)
    setPlayerName('')
  }

  // Intro: Enter inicia
  useEffect(() => {
    if (screen !== 'intro') return
    function onKey(e: KeyboardEvent) {
      if (e.code === 'Enter') {
        e.preventDefault()
        resetUi()
        setScreen('playing')
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [screen])

  // Bucle de juego
  useEffect(() => {
    if (screen !== 'playing') return
    const canvas = boardRef.current
    const nextCanvas = nextRef.current
    if (!canvas || !nextCanvas) return
    const ctx = canvas.getContext('2d')!
    const nextCtx = nextCanvas.getContext('2d')!

    let board: number[][] = createBoard()
    let current: Piece
    let next: Piece
    let score = 0
    let lines = 0
    let level = 1
    let dropInterval = 1000
    let dropAccum = 0
    let gameOver = false

    function collide(shape: number[][], ox: number, oy: number) {
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (!shape[r][c]) continue
          const nx = ox + c
          const ny = oy + r
          if (nx < 0 || nx >= COLS || ny >= ROWS) return true
          if (ny >= 0 && board[ny][nx]) return true
        }
      }
      return false
    }

    function tryRotate() {
      const rotated = rotateCW(current.shape)
      for (const kick of [0, -1, 1, -2, 2]) {
        if (!collide(rotated, current.x + kick, current.y)) {
          current.shape = rotated
          current.x += kick
          return
        }
      }
    }

    function merge() {
      for (let r = 0; r < current.shape.length; r++)
        for (let c = 0; c < current.shape[r].length; c++)
          if (current.shape[r][c]) board[current.y + r][current.x + c] = current.shape[r][c]
    }

    function updateHud() {
      setDisplayScore(score)
      setDisplayLines(lines)
      setDisplayLevel(level)
    }

    function clearLines() {
      let cleared = 0
      for (let r = ROWS - 1; r >= 0; r--) {
        if (board[r].every(v => v !== 0)) {
          board.splice(r, 1)
          board.unshift(new Array(COLS).fill(0))
          cleared++
          r++
        }
      }
      if (cleared) {
        lines += cleared
        score += (LINE_SCORES[cleared] || 0) * level
        level = Math.floor(lines / 10) + 1
        dropInterval = Math.max(100, 1000 - (level - 1) * 90)
        updateHud()
      }
    }

    function ghostY() {
      let gy = current.y
      while (!collide(current.shape, current.x, gy + 1)) gy++
      return gy
    }

    function drawNext() {
      nextCtx.clearRect(0, 0, NEXT_SIZE, NEXT_SIZE)
      const shape = next.shape
      const offX = Math.floor((4 - shape[0].length) / 2)
      const offY = Math.floor((4 - shape.length) / 2)
      for (let r = 0; r < shape.length; r++)
        for (let c = 0; c < shape[r].length; c++)
          drawBlock(nextCtx, offX + c, offY + r, shape[r][c], 30)
    }

    function spawn() {
      current = next
      next = randomPiece()
      if (collide(current.shape, current.x, current.y)) gameOver = true
      drawNext()
    }

    function lockPiece() {
      merge()
      clearLines()
      spawn()
    }

    function hardDrop() {
      const gy = ghostY()
      score += (gy - current.y) * 2
      current.y = gy
      lockPiece()
    }

    function softDrop() {
      if (!collide(current.shape, current.x, current.y + 1)) {
        current.y++
        score += 1
      } else {
        lockPiece()
      }
    }

    function drawGrid() {
      ctx.strokeStyle = GRID_LINE
      ctx.lineWidth = 0.5
      for (let c = 1; c < COLS; c++) {
        ctx.beginPath()
        ctx.moveTo(c * BLOCK, 0)
        ctx.lineTo(c * BLOCK, ROWS * BLOCK)
        ctx.stroke()
      }
      for (let r = 1; r < ROWS; r++) {
        ctx.beginPath()
        ctx.moveTo(0, r * BLOCK)
        ctx.lineTo(COLS * BLOCK, r * BLOCK)
        ctx.stroke()
      }
    }

    function draw() {
      ctx.clearRect(0, 0, canvas!.width, canvas!.height)
      drawGrid()
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++) drawBlock(ctx, c, r, board[r][c], BLOCK)
      const gy = ghostY()
      for (let r = 0; r < current.shape.length; r++)
        for (let c = 0; c < current.shape[r].length; c++)
          if (current.shape[r][c])
            drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2)
      for (let r = 0; r < current.shape.length; r++)
        for (let c = 0; c < current.shape[r].length; c++)
          drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK)
    }

    function onKeyDown(e: KeyboardEvent) {
      if (GAME_KEYS.has(e.code)) e.preventDefault()
      if (e.code === 'Escape') {
        setScreen('intro')
        return
      }
      if (e.code === 'KeyP') {
        setPaused(p => !p)
        return
      }
      if (pausedRef.current || gameOver) return
      switch (e.code) {
        case 'ArrowLeft':
          if (!collide(current.shape, current.x - 1, current.y)) current.x--
          break
        case 'ArrowRight':
          if (!collide(current.shape, current.x + 1, current.y)) current.x++
          break
        case 'ArrowDown':
          softDrop()
          break
        case 'ArrowUp':
        case 'KeyX':
          tryRotate()
          break
        case 'Space':
          hardDrop()
          break
        default:
          return
      }
      updateHud()
    }
    document.addEventListener('keydown', onKeyDown, { capture: true, passive: false })

    let rafId = 0
    let lastTime: number | null = null

    function loop(ts: number) {
      const dt = lastTime === null ? 0 : Math.min(ts - lastTime, 100)
      lastTime = ts
      if (!pausedRef.current && !gameOver) {
        dropAccum += dt
        if (dropAccum >= dropInterval) {
          dropAccum = 0
          if (!collide(current.shape, current.x, current.y + 1)) current.y++
          else lockPiece()
        }
      }
      if (gameOver) {
        draw()
        setDisplayScore(score)
        setScreen('gameover')
        return
      }
      draw()
      rafId = requestAnimationFrame(loop)
    }

    next = randomPiece()
    spawn()
    updateHud()
    rafId = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(rafId)
      document.removeEventListener('keydown', onKeyDown, { capture: true })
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
    resetUi()
    setScreen('playing')
  }

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{displayScore.toLocaleString('es-ES')}</div>
          </div>
          <div className="hud-stat">
            <div className="l">Líneas</div>
            <div className="v">{displayLines}</div>
          </div>
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(displayLevel).padStart(2, '0')}</div>
          </div>
        </div>
        <div className="hud-actions">
          <button
            className="btn yellow"
            onClick={() => setPaused(p => !p)}
            disabled={screen !== 'playing'}
          >
            {paused ? 'REANUDAR' : 'PAUSA'}
          </button>
          <button
            className="btn magenta"
            onClick={() => setScreen('gameover')}
            disabled={screen !== 'playing'}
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
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 32,
              padding: '12px 0',
            }}
          >
            <canvas
              ref={boardRef}
              width={COLS * BLOCK}
              height={ROWS * BLOCK}
              style={{ height: '100%', aspectRatio: '1 / 2', display: 'block' }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
              <div className="mono" style={{ fontSize: 10, letterSpacing: '0.2em', color: 'var(--ink-dim)' }}>
                SIGUIENTE
              </div>
              <canvas
                ref={nextRef}
                width={NEXT_SIZE}
                height={NEXT_SIZE}
                style={{ width: 96, height: 96, display: 'block' }}
              />
              <div
                className="mono"
                style={{ fontSize: 10, letterSpacing: '0.12em', color: 'var(--ink-dim)', lineHeight: 1.8, marginTop: 12 }}
              >
                ← → MOVER<br />
                ↑ ROTAR<br />
                ↓ BAJAR<br />
                ESPACIO CAÍDA<br />
                P PAUSA
              </div>
            </div>
          </div>
          {screen === 'intro' && (
            <div className="crt-content" style={{ background: 'rgba(0,0,0,0.85)', zIndex: 5 }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 20, letterSpacing: 4, marginBottom: 20 }}>TETRIS</div>
                <div style={{ fontSize: 10, opacity: 0.6, letterSpacing: 2, marginBottom: 20 }}>
                  ← → MOVER · ↑ ROTAR · ↓ BAJAR · ESPACIO CAÍDA · P PAUSA
                </div>
                <div style={{ fontSize: 12, letterSpacing: 2 }}>ENTER PARA INICIAR</div>
              </div>
            </div>
          )}
          {paused && screen === 'playing' && (
            <div className="crt-content" style={{ background: 'rgba(0,0,0,0.6)', zIndex: 5 }}>
              <div>
                <div className="pixel" style={{ fontSize: 22, color: 'var(--yellow)' }}>EN PAUSA</div>
                <div className="mono" style={{ fontSize: 11, color: 'var(--ink-dim)', marginTop: 10, letterSpacing: '0.16em' }}>
                  PULSA P O REANUDAR PARA CONTINUAR
                </div>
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

      {screen === 'gameover' && (
        <div className="modal-bd">
          <div className="modal">
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{displayScore.toLocaleString('es-ES')}</div>
            {!saved ? (
              <div className="input-row">
                <input
                  value={playerName}
                  onChange={e => setPlayerName(e.target.value.toUpperCase().slice(0, 3))}
                  placeholder="TUS INICIALES"
                  maxLength={3}
                  autoFocus
                />
                <button className="btn yellow" onClick={handleSave} disabled={!playerName.trim()}>
                  GUARDAR PUNTUACIÓN
                </button>
              </div>
            ) : (
              <div className="toast-saved">▸ PUNTUACIÓN GUARDADA_</div>
            )}
            <div className="actions">
              <button className="btn" onClick={restart}>JUGAR DE NUEVO</button>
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
