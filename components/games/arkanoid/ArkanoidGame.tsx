'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { LEVELS, type BlockColor } from './levels'
import { EXPLOSION_DURATION, EXPLOSION_FRAMES, SPRITES, drawFrame, loadSpritesheet } from './sprites'

const W = 800
const H = 600
const GAME_ID = 'bloque-buster'
const GAME_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'Enter'])

const PADDLE_SPEED = 400
const BLOCK_COLS = 10
const BLOCK_W = 64
const BLOCK_H = 24
const BLOCKS_ORIGIN_X = (W - BLOCK_COLS * BLOCK_W) / 2
const BLOCKS_ORIGIN_Y = 80
const BASE_BALL_VX = 200
const BASE_BALL_VY = -300

const PAUSE_BTN_W = 60
const PAUSE_BTN_H = 40
const PAUSE_BTN_GAP = 12
const PAUSE_BTN_Y = 340
const PAUSE_BTN_ROW_X = (W - (5 * PAUSE_BTN_W + 4 * PAUSE_BTN_GAP)) / 2

type Block = { x: number; y: number; w: number; h: number; color: BlockColor; alive: boolean }
type Explosion = { x: number; y: number; w: number; h: number; color: BlockColor; elapsed: number }
type Screen = 'intro' | 'playing' | 'gameover' | 'win'

function playSound(a: HTMLAudioElement) {
  const c = a.cloneNode() as HTMLAudioElement
  c.play().catch(() => {})
}

export default function ArkanoidGame() {
  const router = useRouter()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [screen, setScreen] = useState<Screen>('intro')
  const [displayScore, setDisplayScore] = useState(0)
  const [playerName, setPlayerName] = useState('')
  const [saved, setSaved] = useState(false)
  const [runId, setRunId] = useState(0)

  // Intro: Enter inicia
  useEffect(() => {
    if (screen !== 'intro') return
    function onKey(e: KeyboardEvent) {
      if (e.code === 'Enter') {
        e.preventDefault()
        ;(document.activeElement as HTMLElement | null)?.blur()
        setDisplayScore(0)
        setSaved(false)
        setPlayerName('')
        setScreen('playing')
      }
    }
    document.addEventListener('keydown', onKey, { capture: true, passive: false })
    return () => document.removeEventListener('keydown', onKey, { capture: true })
  }, [screen])

  // Bucle de juego
  useEffect(() => {
    if (screen !== 'playing') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!

    let cancelled = false
    let rafId = 0

    const bounceSound = new Audio('/games/arkanoid/sounds/ball-bounce.mp3')
    const breakSound = new Audio('/games/arkanoid/sounds/break-sound.mp3')

    const paddle = { x: 0, y: 560, w: 81, h: 14 }
    const ball = { x: 0, y: 0, w: 16, h: 16, vx: 200, vy: -300 }
    let blocks: Block[] = []
    let explosions: Explosion[] = []
    let lives = 3
    let score = 0
    let gameState: 'playing' | 'gameover' | 'win' = 'playing'
    let currentLevel = 1
    let isPaused = false
    let resetClock = false
    const keys = { ArrowLeft: false, ArrowRight: false }

    function initBall() {
      const speed = LEVELS[currentLevel - 1].speed
      ball.x = paddle.x + (paddle.w - ball.w) / 2
      ball.y = paddle.y - ball.h
      ball.vx = BASE_BALL_VX * speed
      ball.vy = BASE_BALL_VY * speed
    }

    function loadLevel(n: number) {
      currentLevel = n
      const level = LEVELS[n - 1]
      blocks = level.blocks.map(b => ({
        x: BLOCKS_ORIGIN_X + b.col * BLOCK_W,
        y: BLOCKS_ORIGIN_Y + b.row * BLOCK_H,
        w: BLOCK_W,
        h: BLOCK_H,
        color: b.color,
        alive: true,
      }))
      explosions = []
      initBall()
    }

    function collideAABB(block: Block) {
      return (
        ball.x < block.x + block.w &&
        ball.x + ball.w > block.x &&
        ball.y < block.y + block.h &&
        ball.y + ball.h > block.y
      )
    }

    function canvasPoint(e: MouseEvent) {
      const rect = canvas!.getBoundingClientRect()
      return {
        x: (e.clientX - rect.left) * (W / rect.width),
        y: (e.clientY - rect.top) * (H / rect.height),
      }
    }

    function onClick(e: MouseEvent) {
      if (!isPaused) return
      const { x: mx, y: my } = canvasPoint(e)
      for (let i = 0; i < 5; i++) {
        const bx = PAUSE_BTN_ROW_X + i * (PAUSE_BTN_W + PAUSE_BTN_GAP)
        if (mx >= bx && mx <= bx + PAUSE_BTN_W && my >= PAUSE_BTN_Y && my <= PAUSE_BTN_Y + PAUSE_BTN_H) {
          loadLevel(i + 1)
          isPaused = false
          resetClock = true
          return
        }
      }
    }

    function onMouseMove(e: MouseEvent) {
      const { x: mouseX } = canvasPoint(e)
      paddle.x = Math.max(0, Math.min(W - paddle.w, mouseX - paddle.w / 2))
    }

    function onKeyDown(e: KeyboardEvent) {
      if (GAME_KEYS.has(e.code)) e.preventDefault()
      if (e.key in keys) keys[e.key as keyof typeof keys] = true
      if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && gameState === 'playing') {
        isPaused = !isPaused
        resetClock = true
        ;(document.activeElement as HTMLElement | null)?.blur()
      }
    }

    function onKeyUp(e: KeyboardEvent) {
      if (e.key in keys) keys[e.key as keyof typeof keys] = false
    }

    function update(dt: number) {
      if (gameState !== 'playing') return

      if (keys.ArrowLeft) paddle.x = Math.max(0, paddle.x - PADDLE_SPEED * dt)
      if (keys.ArrowRight) paddle.x = Math.min(W - paddle.w, paddle.x + PADDLE_SPEED * dt)

      ball.x += ball.vx * dt
      ball.y += ball.vy * dt

      if (ball.x <= 0) { ball.x = 0; ball.vx = Math.abs(ball.vx); playSound(bounceSound) }
      if (ball.x + ball.w >= W) { ball.x = W - ball.w; ball.vx = -Math.abs(ball.vx); playSound(bounceSound) }
      if (ball.y <= 0) { ball.y = 0; ball.vy = Math.abs(ball.vy); playSound(bounceSound) }

      if (
        ball.vy > 0 &&
        ball.x + ball.w > paddle.x &&
        ball.x < paddle.x + paddle.w &&
        ball.y + ball.h >= paddle.y &&
        ball.y + ball.h <= paddle.y + paddle.h + 8
      ) {
        ball.y = paddle.y - ball.h
        ball.vy = -Math.abs(ball.vy)
        playSound(bounceSound)
      }

      for (const block of blocks) {
        if (!block.alive) continue
        if (collideAABB(block)) {
          block.alive = false
          explosions.push({ x: block.x, y: block.y, w: block.w, h: block.h, color: block.color, elapsed: 0 })
          score += 10
          ball.vy = -ball.vy
          playSound(breakSound)
          if (blocks.every(b => !b.alive)) {
            if (currentLevel < 5) loadLevel(currentLevel + 1)
            else gameState = 'win'
          }
          break // one block per frame
        }
      }

      for (const exp of explosions) exp.elapsed += dt * 1000
      explosions = explosions.filter(exp => exp.elapsed < EXPLOSION_DURATION)

      if (ball.y > H) {
        lives--
        if (lives <= 0) {
          lives = 0
          gameState = 'gameover'
        } else {
          initBall()
        }
      }
    }

    function drawOverlay(message: string) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
      ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 64px monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(message, W / 2, H / 2)
    }

    function drawPauseOverlay() {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)'
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = '#fff'
      ctx.font = 'bold 56px monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('PAUSA', W / 2, 260)

      ctx.font = 'bold 16px monospace'
      ctx.fillText('Saltar al nivel:', W / 2, 310)

      for (let i = 0; i < 5; i++) {
        const bx = PAUSE_BTN_ROW_X + i * (PAUSE_BTN_W + PAUSE_BTN_GAP)
        const isActive = i + 1 === currentLevel
        ctx.fillStyle = isActive ? '#f0c040' : '#444'
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.roundRect(bx, PAUSE_BTN_Y, PAUSE_BTN_W, PAUSE_BTN_H, 6)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = isActive ? '#000' : '#fff'
        ctx.font = 'bold 20px monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(String(i + 1), bx + PAUSE_BTN_W / 2, PAUSE_BTN_Y + PAUSE_BTN_H / 2)
      }
    }

    function draw() {
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, W, H)

      for (const block of blocks) {
        if (block.alive) drawFrame(ctx, SPRITES.blocks[block.color], block.x, block.y, block.w, block.h)
      }

      for (const exp of explosions) {
        const frameIndex = Math.min(Math.floor((exp.elapsed / EXPLOSION_DURATION) * 4), 3)
        drawFrame(ctx, EXPLOSION_FRAMES[exp.color][frameIndex], exp.x, exp.y, exp.w, exp.h)
      }

      drawFrame(ctx, SPRITES.paddle, paddle.x, paddle.y, paddle.w, paddle.h)
      drawFrame(ctx, SPRITES.ball, ball.x, ball.y, ball.w, ball.h)

      if (gameState === 'playing') {
        ctx.fillStyle = '#fff'
        ctx.font = 'bold 18px monospace'
        ctx.textAlign = 'left'
        ctx.textBaseline = 'top'
        ctx.fillText('Score: ' + score, 10, 10)
        ctx.textAlign = 'center'
        ctx.fillText('Nivel: ' + currentLevel, W / 2, 10)
        const ballSize = 16
        const ballSpacing = 4
        for (let i = 0; i < lives; i++) {
          const bx = W - 10 - (lives - i) * (ballSize + ballSpacing)
          drawFrame(ctx, SPRITES.ball, bx, 10, ballSize, ballSize)
        }
      }

      if (gameState === 'gameover') drawOverlay('GAME OVER')
      if (gameState === 'win') drawOverlay('¡Completaste el juego!')
      if (isPaused) drawPauseOverlay()
    }

    let lastTime: number | null = null
    function loop(ts: number) {
      if (cancelled) return
      if (lastTime === null || resetClock) {
        lastTime = ts
        resetClock = false
      }
      const dt = Math.min((ts - lastTime) / 1000, 0.05)
      lastTime = ts

      if (!isPaused) update(dt)
      draw()

      if (gameState !== 'playing') {
        setDisplayScore(score)
        setScreen(gameState)
        return // no re-pedir rAF
      }
      rafId = requestAnimationFrame(loop)
    }

    document.addEventListener('keydown', onKeyDown, { capture: true, passive: false })
    document.addEventListener('keyup', onKeyUp, { capture: true })
    canvas.addEventListener('mousemove', onMouseMove)
    canvas.addEventListener('click', onClick)

    loadSpritesheet()
      .then(() => {
        if (cancelled) return
        paddle.x = (W - paddle.w) / 2
        loadLevel(1)
        rafId = requestAnimationFrame(loop)
      })
      .catch(err => console.error(err))

    return () => {
      cancelled = true
      cancelAnimationFrame(rafId)
      document.removeEventListener('keydown', onKeyDown, { capture: true })
      document.removeEventListener('keyup', onKeyUp, { capture: true })
      canvas.removeEventListener('mousemove', onMouseMove)
      canvas.removeEventListener('click', onClick)
    }
  }, [screen, runId])

  const handleSave = async () => {
    if (!playerName.trim()) return
    const res = await fetch(`/api/scores/${GAME_ID}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player_name: playerName.trim(), score: displayScore }),
    })
    if (res.ok) setSaved(true)
  }

  const restart = () => {
    setDisplayScore(0)
    setSaved(false)
    setPlayerName('')
    setRunId(n => n + 1)
    setScreen('playing')
  }

  const finished = screen === 'gameover' || screen === 'win'

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{displayScore.toLocaleString('es-ES')}</div>
          </div>
        </div>
        <div className="hud-actions">
          <button className="btn ghost" onClick={() => router.push(`/games/${GAME_ID}`)}>SALIR</button>
        </div>
      </div>

      <div className="crt">
        <div className="crt-screen">
          <canvas ref={canvasRef} width={W} height={H} style={{ width: '100%', height: '100%', display: 'block' }} />
          {screen === 'intro' && (
            <div className="crt-content">
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 20, letterSpacing: 4, marginBottom: 20 }}>ARKANOID</div>
                <div style={{ fontSize: 10, opacity: 0.6, letterSpacing: 2, marginBottom: 20, lineHeight: 1.8 }}>
                  MOUSE O ← → MOVER · P / ESC PAUSA
                </div>
                <div style={{ fontSize: 12, letterSpacing: 2 }}>ENTER PARA INICIAR</div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>ARKANOID · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>

      {finished && (
        <div className="modal-bd">
          <div className="modal">
            <h2>{screen === 'win' ? '¡COMPLETASTE EL JUEGO!' : 'FIN DEL JUEGO'}</h2>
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
              <button className="btn magenta" onClick={() => router.push('/games')}>VOLVER AL VAULT</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
