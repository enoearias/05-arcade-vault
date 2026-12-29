// Motor de Tetris (portado de claude-tetris/game.js). Sin DOM propio: recibe canvas
// y callbacks; la UI (HUD, menús, overlays) vive en TetrisGame.tsx.

export const COLS = 10
export const ROWS = 20
export const BLOCK = 30

const NUT = 8
const SINGLE = 12
const GARBAGE = 13
const WILD = 14

export type ModeId = 'clasico' | 'sprint' | 'basura' | 'fijo' | 'invisible' | 'inverso'
export type PowerKey = 'bomba' | 'rayo' | 'tinte' | 'gravedad' | 'congelar'
export type SkinId = 'retro' | 'neon' | 'pastel' | 'pixel'
export type EngineStatus = 'idle' | 'playing' | 'paused' | 'abilities' | 'over'

export type Piece = {
  type: number
  shape: number[][]
  power: PowerKey | null
  x: number
  y: number
}

export type Hud = {
  score: number
  lines: number
  level: number
  combo: number
  modeName: string
  objective: string
  status: string[]
  energy: number
  holdLocked: boolean
  holdCharges: number
  queueReveal: number
  b2b: boolean
  canUndo: boolean
}

export type GameResult = {
  title: string
  win: boolean
  score: number
  lines: number
  maxCombo: number
  mode: ModeId
  timeMs: number
}

export type EngineOptions = {
  board: HTMLCanvasElement
  next: HTMLCanvasElement
  hold: HTMLCanvasElement
  queue: HTMLCanvasElement
  onHud: (h: Hud) => void
  onStatus: (s: EngineStatus) => void
  onGameOver: (r: GameResult) => void
  onMute: (muted: boolean) => void
}

export type Engine = {
  start: (mode: ModeId, startLevel: number) => void
  restart: (startLevel: number) => void
  togglePause: () => void
  closeAbilities: () => void
  activateAbility: (index: number) => void
  endNow: () => void
  setSkin: (skin: SkinId) => void
  setMuted: (muted: boolean) => void
  destroy: () => void
}

export const MODES: Record<ModeId, { name: string; desc: string }> = {
  clasico: { name: 'Clásico', desc: 'Juego sin fin' },
  sprint: { name: 'Sprint 40', desc: '40 líneas en 2 minutos' },
  basura: { name: 'Basura', desc: 'Sube una fila cada 10 s' },
  fijo: { name: 'Tablero fijo', desc: 'Elimina todos los bloques grises' },
  invisible: { name: 'Invisible', desc: 'Las piezas desaparecen al caer' },
  inverso: { name: 'Rotación inversa', desc: 'Desde nivel 5 se invierte el giro' },
}

export const ABILITIES = [
  { id: 'ver5', name: 'Ver 5 próximas', desc: 'Durante 10 piezas' },
  { id: 'cambiar', name: 'Cambiar pieza', desc: 'Otra pieza del pool' },
  { id: 'lento', name: 'Ralentizar', desc: 'Caída lenta 10 s' },
  { id: 'deshacer', name: 'Deshacer', desc: 'Anula la última colocación' },
  { id: 'reserva', name: 'Reserva extra', desc: '+2 usos del hold por turno' },
] as const

export const SKIN_NAMES: Record<SkinId, string> = {
  retro: 'Retro',
  neon: 'Neon',
  pastel: 'Pastel',
  pixel: 'Pixel art',
}
export const SKIN_ORDER: SkinId[] = ['retro', 'neon', 'pastel', 'pixel']
export const MAX_START_LEVEL = 15

const POWERS: Record<PowerKey, { icon: string; name: string }> = {
  bomba: { icon: '💣', name: '¡BOMBA!' },
  rayo: { icon: '⚡', name: '¡RAYO!' },
  tinte: { icon: '🎨', name: '¡TINTE!' },
  gravedad: { icon: '🧲', name: '¡GRAVEDAD!' },
  congelar: { icon: '❄', name: '¡CONGELADO!' },
}
const POWER_KEYS = Object.keys(POWERS) as PowerKey[]
const LINES_PER_POWER = 4
const FREEZE_MS = 5000

const PIECES: (number[][] | null)[] = [
  null,
  [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], // I
  [[2, 2], [2, 2]], // O
  [[0, 3, 0], [3, 3, 3], [0, 0, 0]], // T
  [[0, 4, 4], [4, 4, 0], [0, 0, 0]], // S
  [[5, 5, 0], [0, 5, 5], [0, 0, 0]], // Z
  [[6, 0, 0], [6, 6, 6], [0, 0, 0]], // J
  [[0, 0, 7], [7, 7, 7], [0, 0, 0]], // L
  [[8, 8, 8], [8, 0, 8], [8, 8, 8]], // N tuerca
  [[0, 9, 0], [9, 9, 9], [0, 9, 0]], // +
  [[10, 0, 10], [10, 10, 10], [0, 0, 0]], // U
  [[0, 11, 0, 0], [11, 11, 11, 11], [0, 0, 0, 0], [0, 0, 0, 0]], // Y
  [[12]], // single
  null,
  null,
]
const PIECE_WEIGHTS = [0, 1, 1, 1, 1, 1, 1, 1, 0.12, 0.12, 0.12, 0.12, 0, 0, 0]

const LINE_SCORES = [0, 100, 300, 500, 800]
const LINE_NAMES = ['', '', 'DOBLE', 'TRIPLE', 'TETRIS']
const TSPIN_SCORES = [400, 800, 1200, 1600]
const TSPIN_NAMES = ['T-SPIN', 'T-SPIN SIMPLE', 'T-SPIN DOBLE', 'T-SPIN TRIPLE']
const PERFECT_CLEAR_BONUS = 3000
const WILD_BONUS = 50
const QUEUE_SIZE = 6
const SPRINT_LINES = 40
const SPRINT_TIME = 120000
const GARBAGE_EVERY = 10000
const INVERSE_LEVEL = 5
const REVEAL_MS = 600
const ENERGY_PER_LINE = 10
const SLOW_MS = 10000
const REVEAL_PIECES = 10
const FIXED_PATTERN = [
  '....##....',
  '...####...',
  '#..####..#',
  '##.#..#.##',
  '###.##.###',
  '#.######.#',
  '####..####',
]

// ── Skins ────────────────────────────────────────────────────────────────────
const RETRO_COLORS = [
  null, '#4dd0e1', '#ffd54f', '#ba68c8', '#81c784', '#e57373', '#90caf9', '#ffb74d',
  '#b0bec5', '#f06292', '#aed581', '#4db6ac', '#fff59d', '#5c6070', '#ffffff',
]
const NEON_COLORS = [
  null, '#00ffff', '#ffff00', '#d000ff', '#39ff14', '#ff073a', '#1f51ff', '#ff8c00',
  '#c0c0ff', '#ff10f0', '#ccff00', '#00ffaa', '#fffb96', '#55557a', '#ffffff',
]
const PASTEL_COLORS = [
  null, '#a0e7ef', '#fff1a8', '#dcb8f0', '#b5e8b0', '#f7b2b2', '#b8d8fa', '#ffd1a1',
  '#d3dbe0', '#f8bbd9', '#d4ecb0', '#a8ddd5', '#fffbc8', '#8a8fa0', '#ffffff',
]
const PIXEL_COLORS = [
  null, '#3cbcfc', '#fcc800', '#a044f0', '#58d854', '#f83800', '#0058f8', '#fca044',
  '#bcbcbc', '#f878f8', '#b8f818', '#00a8a8', '#fce0a8', '#585858', '#ffffff',
]
const RAINBOW = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb']

type BlockDrawer = (c: CanvasRenderingContext2D, px: number, py: number, s: number, fill: string | CanvasGradient, color: string) => void

function roundedRectPath(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath()
  c.moveTo(x + r, y)
  c.arcTo(x + w, y, x + w, y + h, r)
  c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r)
  c.arcTo(x, y, x + w, y, r)
  c.closePath()
}

const drawRetro: BlockDrawer = (c, px, py, s, fill) => {
  c.fillStyle = fill
  c.fillRect(px, py, s, s)
  c.fillStyle = 'rgba(255,255,255,0.12)'
  c.fillRect(px, py, s, 4)
}
const drawNeon: BlockDrawer = (c, px, py, s, fill, color) => {
  const a = c.globalAlpha
  c.shadowColor = color
  c.shadowBlur = Math.max(4, s * 0.45)
  c.globalAlpha = a * 0.3
  c.fillStyle = fill
  c.fillRect(px, py, s, s)
  c.globalAlpha = a
  c.strokeStyle = fill
  c.lineWidth = Math.max(1.5, s / 12)
  c.strokeRect(px + 1, py + 1, s - 2, s - 2)
}
const drawPastel: BlockDrawer = (c, px, py, s, fill) => {
  roundedRectPath(c, px, py, s, s, s * 0.28)
  c.fillStyle = fill
  c.fill()
  c.strokeStyle = 'rgba(0,0,0,0.12)'
  c.lineWidth = 1
  c.stroke()
  roundedRectPath(c, px + s * 0.18, py + s * 0.12, s * 0.64, s * 0.22, s * 0.11)
  c.fillStyle = 'rgba(255,255,255,0.45)'
  c.fill()
}
const drawPixel: BlockDrawer = (c, px, py, s, fill) => {
  const u = Math.max(2, Math.floor(s / 7))
  c.fillStyle = fill
  c.fillRect(px, py, s, s)
  c.fillStyle = 'rgba(255,255,255,0.35)'
  c.fillRect(px, py, s, u)
  c.fillRect(px, py, u, s)
  c.fillStyle = 'rgba(0,0,0,0.35)'
  c.fillRect(px, py + s - u, s, u)
  c.fillRect(px + s - u, py, u, s)
  c.fillStyle = 'rgba(0,0,0,0.14)'
  const n = Math.floor((s - 2 * u) / u)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) if ((i + j) % 2) c.fillRect(px + u + i * u, py + u + j * u, u, u)
  c.fillStyle = 'rgba(255,255,255,0.7)'
  c.fillRect(px + u, py + u, u, u)
}

type Skin = {
  colors: (string | null)[]
  wild: string[]
  drawBlock: BlockDrawer
  glow?: boolean
  dotGrid?: boolean
  grid: string
}

export const SKINS: Record<SkinId, Skin> = {
  retro: { colors: RETRO_COLORS, wild: RAINBOW, drawBlock: drawRetro, grid: 'rgba(255,255,255,0.07)' },
  neon: {
    colors: NEON_COLORS,
    wild: ['#ff073a', '#ffff00', '#39ff14', '#00ffff', '#ff10f0'],
    drawBlock: drawNeon,
    glow: true,
    grid: '#1c1030',
  },
  pastel: {
    colors: PASTEL_COLORS,
    wild: ['#ffb3b3', '#ffe9a8', '#b9f5cf', '#a8dcff', '#e6b3ff'],
    drawBlock: drawPastel,
    grid: 'rgba(255,255,255,0.07)',
  },
  pixel: { colors: PIXEL_COLORS, wild: RAINBOW, drawBlock: drawPixel, dotGrid: true, grid: 'rgba(255,255,255,0.18)' },
}

// ── Utilidades de piezas ─────────────────────────────────────────────────────
function createBoard(): number[][] {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0))
}

function makePiece(type: number, power: PowerKey | null = null): Piece {
  const shape = PIECES[type]!.map(row => [...row])
  return { type, shape, power, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 }
}

function clonePiece(p: Piece | null): Piece | null {
  return p ? { ...p, shape: p.shape.map(row => [...row]) } : null
}

function randomType(): number {
  const total = PIECE_WEIGHTS.reduce((a, b) => a + b, 0)
  let r = Math.random() * total
  for (let t = 1; t < PIECE_WEIGHTS.length; t++) {
    r -= PIECE_WEIGHTS[t]
    if (r < 0) return t
  }
  return 1
}

function rotateCW(shape: number[][]): number[][] {
  const rows = shape.length
  const cols = shape[0].length
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0))
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) result[c][rows - 1 - r] = shape[r][c]
  return result
}

function rotateCCW(shape: number[][]): number[][] {
  const rows = shape.length
  const cols = shape[0].length
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0))
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) result[cols - 1 - c][r] = shape[r][c]
  return result
}

function pieceCells(p: Piece) {
  const cells: { x: number; y: number }[] = []
  for (let r = 0; r < p.shape.length; r++)
    for (let c = 0; c < p.shape[r].length; c++) if (p.shape[r][c]) cells.push({ x: p.x + c, y: p.y + r })
  return cells
}

function formatTime(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

type Snapshot = {
  board: number[][]
  current: Piece
  queue: (Piece | null)[]
  hold: Piece | null
  score: number
  lines: number
  level: number
  dropInterval: number
  combo: number
  maxCombo: number
  b2b: boolean
  linesSincePower: number
  holdCharges: number
}

type Float = { text: string; color: string; start: number }
type Flash = { x: number; y: number; w: number; h: number; start: number }

export function createTetrisEngine(opts: EngineOptions): Engine {
  const { board: canvas, next: nextCanvas, hold: holdCanvas, queue: queueCanvas } = opts
  const ctx = canvas.getContext('2d')!
  const nextCtx = nextCanvas.getContext('2d')!
  const holdCtx = holdCanvas.getContext('2d')!
  const queueCtx = queueCanvas.getContext('2d')!

  let skin: SkinId = 'retro'
  let muted = false
  let status: EngineStatus = 'idle'

  let board: number[][] = createBoard()
  let current: Piece | null = null
  let queue: Piece[] = []
  let hold: Piece | null = null
  let holdUsed = false
  let holdCharges = 0
  let score = 0
  let lines = 0
  let level = 1
  let gameStartLevel = 1
  let dropInterval = 1000
  let dropAccum = 0
  let gameTime = 0
  let lastTime = 0
  let animId = 0
  let gameOver = false
  let mode: ModeId = 'clasico'
  let combo = 0
  let maxCombo = 0
  let b2b = false
  let lastMoveRotate = false
  let linesSincePower = 0
  let frozenUntil = 0
  let slowUntil = 0
  let energy = 0
  let queueReveal = 0
  let snapshot: Snapshot | null = null
  let nextGarbageAt = GARBAGE_EVERY
  let revealUntil = 0
  let ignoreRepeat = false
  let floats: Float[] = []
  let flashes: Flash[] = []
  let lastHudKey = ''

  const setStatus = (s: EngineStatus) => {
    status = s
    opts.onStatus(s)
  }

  // ── Sonido ─────────────────────────────────────────────────────────────────
  let audioCtx: AudioContext | null = null

  function tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.05, delay = 0, slideTo: number | null = null) {
    if (!audioCtx) return
    const t0 = audioCtx.currentTime + delay
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t0)
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)
    gain.gain.setValueAtTime(vol, t0)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    osc.connect(gain).connect(audioCtx.destination)
    osc.start(t0)
    osc.stop(t0 + dur + 0.02)
  }

  function sfx(name: string, arg = 0) {
    if (muted) return
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      audioCtx = audioCtx || new AC()
      if (audioCtx.state === 'suspended') void audioCtx.resume()
    } catch {
      return
    }
    switch (name) {
      case 'lock': tone(140, 0.06, 'triangle', 0.08); break
      case 'hold': tone(330, 0.06, 'triangle', 0.06); break
      case 'deny': tone(110, 0.12, 'sawtooth', 0.04); break
      case 'garbage': tone(90, 0.2, 'sawtooth', 0.05); break
      case 'line':
        for (let i = 0; i < arg; i++) tone(520 + i * 120, 0.1, 'square', 0.04, i * 0.06)
        break
      case 'combo':
        tone(400 + arg * 80, 0.1, 'square', 0.05)
        tone(500 + arg * 100, 0.12, 'square', 0.05, 0.08)
        break
      case 'tetris':
        ;[523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'square', 0.05, i * 0.08))
        break
      case 'power': tone(300, 0.3, 'sawtooth', 0.04, 0, 900); break
      case 'win':
        ;[523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'triangle', 0.07, i * 0.1))
        break
      case 'gameover':
        ;[392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'triangle', 0.07, i * 0.18))
        break
    }
  }

  // ── Colisiones y movimiento ────────────────────────────────────────────────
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

  const rotationInverted = () => mode === 'inverso' && level >= INVERSE_LEVEL

  function tryRotate(dir: number) {
    const cur = current!
    if (rotationInverted()) dir = -dir
    const rotated = dir > 0 ? rotateCW(cur.shape) : rotateCCW(cur.shape)
    for (const kick of [0, -1, 1, -2, 2]) {
      if (!collide(rotated, cur.x + kick, cur.y)) {
        cur.shape = rotated
        cur.x += kick
        lastMoveRotate = true
        return
      }
    }
  }

  function move(dx: number) {
    const cur = current!
    if (!collide(cur.shape, cur.x + dx, cur.y)) {
      cur.x += dx
      lastMoveRotate = false
    }
  }

  function isTSpin() {
    const cur = current!
    if (cur.type !== 3 || !lastMoveRotate) return false
    let filled = 0
    for (const [dx, dy] of [[0, 0], [2, 0], [0, 2], [2, 2]]) {
      const x = cur.x + dx
      const y = cur.y + dy
      if (x < 0 || x >= COLS || y >= ROWS || (y >= 0 && board[y][x])) filled++
    }
    return filled >= 3
  }

  function merge() {
    const cur = current!
    const cells = pieceCells(cur)
    if (cells.some(p => p.y < 0)) return false
    for (const p of cells) board[p.y][p.x] = cur.shape[p.y - cur.y][p.x - cur.x]
    return true
  }

  // ── Efectos ────────────────────────────────────────────────────────────────
  const addFloat = (text: string, color: string, delay = 0) => floats.push({ text, color, start: gameTime + delay })
  const addFlash = (x: number, y: number, w: number, h: number) => flashes.push({ x, y, w, h, start: gameTime })
  const shake = () => {
    if (typeof canvas.animate !== 'function') return
    canvas.animate(
      [
        { transform: 'translate(0,0)' },
        { transform: 'translate(-5px,3px)' },
        { transform: 'translate(5px,-3px)' },
        { transform: 'translate(-3px,-2px)' },
        { transform: 'translate(0,0)' },
      ],
      { duration: 300 }
    )
  }

  // ── Power-ups ──────────────────────────────────────────────────────────────
  function grantPower() {
    const target = queue[0].power ? queue.find(p => !p.power) : queue[0]
    if (target) target.power = POWER_KEYS[Math.floor(Math.random() * POWER_KEYS.length)]
  }

  function applyGravity() {
    for (let c = 0; c < COLS; c++) {
      const col: number[] = []
      for (let r = ROWS - 1; r >= 0; r--) if (board[r][c]) col.push(board[r][c])
      for (let r = ROWS - 1, i = 0; r >= 0; r--, i++) board[r][c] = col[i] || 0
    }
  }

  function applyPower(p: Piece) {
    const cells = pieceCells(p)
    const xs = cells.map(c => c.x)
    const ys = cells.map(c => c.y)
    const minX = Math.min(...xs), maxX = Math.max(...xs)
    const minY = Math.min(...ys), maxY = Math.max(...ys)
    const cx = Math.round((minX + maxX) / 2)
    const cy = Math.round((minY + maxY) / 2)

    switch (p.power) {
      case 'bomba':
        for (let y = cy - 1; y <= cy + 1; y++)
          for (let x = cx - 1; x <= cx + 1; x++) if (y >= 0 && y < ROWS && x >= 0 && x < COLS) board[y][x] = 0
        addFlash(cx - 1, cy - 1, 3, 3)
        shake()
        break
      case 'rayo':
        if (maxX - minX >= maxY - minY) {
          board[maxY].fill(0)
          addFlash(0, maxY, COLS, 1)
        } else {
          for (let r = 0; r < ROWS; r++) board[r][cx] = 0
          addFlash(cx, 0, 1, ROWS)
        }
        break
      case 'tinte': {
        const counts: Record<number, number> = {}
        for (const row of board)
          for (const v of row) if (v && v !== GARBAGE && v !== WILD) counts[v] = (counts[v] || 0) + 1
        const best = Object.keys(counts).sort((a, b) => counts[Number(b)] - counts[Number(a)])[0]
        if (best) {
          const t = Number(best)
          for (const row of board) for (let c = 0; c < COLS; c++) if (row[c] === t) row[c] = WILD
        }
        break
      }
      case 'gravedad':
        applyGravity()
        addFlash(0, 0, COLS, ROWS)
        break
      case 'congelar':
        frozenUntil = gameTime + FREEZE_MS
        break
    }
    if (p.power) addFloat(POWERS[p.power].name, '#ffffff')
    sfx('power')
  }

  // ── Líneas y puntuación ────────────────────────────────────────────────────
  function clearLines(tspin: boolean) {
    const full: number[] = []
    for (let r = 0; r < ROWS; r++) if (board[r].every(v => v !== 0)) full.push(r)
    const n = full.length

    let wilds = 0
    if (n) {
      for (const r of full) addFlash(0, r, COLS, 1)
      board = board.filter((_, i) => !full.includes(i))
      while (board.length < ROWS) board.unshift(new Array(COLS).fill(0))
      for (const row of board)
        for (let c = 0; c < COLS; c++)
          if (row[c] === WILD) {
            row[c] = 0
            wilds++
          }
      revealUntil = gameTime + REVEAL_MS
    }

    const labels: string[] = []
    let points = 0
    if (tspin) {
      points = TSPIN_SCORES[n] * level
      labels.push(TSPIN_NAMES[n])
    } else if (n) {
      points = LINE_SCORES[n] * level
      if (LINE_NAMES[n]) labels.push(LINE_NAMES[n])
    }

    if (n) {
      const difficult = n === 4 || tspin
      combo++
      maxCombo = Math.max(maxCombo, combo)
      if (difficult && b2b) {
        points = Math.floor(points * 1.5)
        labels.push('B2B ×1.5')
      }
      b2b = difficult
      if (combo > 1) {
        points *= combo
        labels.push(`COMBO ×${combo}`)
      }
      if (wilds) {
        points += wilds * WILD_BONUS * level
        labels.push(`COMODINES +${wilds}`)
      }
      let perfect = false
      if (board.every(row => row.every(v => !v))) {
        perfect = true
        points += PERFECT_CLEAR_BONUS * level
        labels.push('PERFECT CLEAR')
      }

      lines += n
      linesSincePower += n
      energy = Math.min(100, energy + n * ENERGY_PER_LINE + (difficult ? ENERGY_PER_LINE : 0))
      level = gameStartLevel + Math.floor(lines / 10)
      dropInterval = Math.max(100, 1000 - (level - 1) * 90)

      if (n === 4) {
        queue.unshift(makePiece(SINGLE))
        labels.push('PREMIO 1×1')
      }
      while (linesSincePower >= LINES_PER_POWER) {
        linesSincePower -= LINES_PER_POWER
        grantPower()
      }

      if (perfect) sfx('win')
      else if (n === 4) sfx('tetris')
      else if (combo > 1) sfx('combo', combo)
      else sfx('line', n)
      if (n === 4 || combo >= 3 || perfect) shake()
    } else {
      combo = 0
    }

    score += points
    labels.forEach((text, i) => addFloat(text, i === 0 ? '#ffd54f' : '#ffffff', i * 220))
    return n
  }

  function ghostY() {
    const cur = current!
    let gy = cur.y
    while (!collide(cur.shape, cur.x, gy + 1)) gy++
    return gy
  }

  function hardDrop() {
    const cur = current!
    const gy = ghostY()
    score += (gy - cur.y) * 2
    if (gy !== cur.y) lastMoveRotate = false
    cur.y = gy
    lockPiece()
  }

  function softDrop() {
    const cur = current!
    if (!collide(cur.shape, cur.x, cur.y + 1)) {
      cur.y++
      lastMoveRotate = false
      score += 1
    } else {
      lockPiece()
    }
  }

  function takeSnapshot(): Snapshot {
    const cur = current!
    return {
      board: board.map(row => [...row]),
      current: makePiece(cur.type, cur.power),
      queue: queue.map(clonePiece),
      hold: clonePiece(hold),
      score, lines, level, dropInterval, combo, maxCombo, b2b, linesSincePower, holdCharges,
    }
  }

  function restoreSnapshot(s: Snapshot) {
    board = s.board
    current = s.current
    queue = s.queue as Piece[]
    hold = s.hold
    score = s.score
    lines = s.lines
    level = s.level
    dropInterval = s.dropInterval
    combo = s.combo
    maxCombo = s.maxCombo
    b2b = s.b2b
    linesSincePower = s.linesSincePower
    holdCharges = s.holdCharges
    holdUsed = false
    lastMoveRotate = false
    drawPreviews()
  }

  function lockPiece() {
    snapshot = takeSnapshot()
    const tspin = isTSpin()
    const piece = current!
    if (!merge()) {
      endGame('FIN DEL JUEGO')
      return
    }
    sfx('lock')
    if (piece.power) applyPower(piece)
    clearLines(tspin)
    if (checkObjective()) return
    holdUsed = false
    spawn()
  }

  function fillQueue() {
    while (queue.length < QUEUE_SIZE) queue.push(makePiece(randomType()))
  }

  function spawn() {
    current = queue.shift()!
    fillQueue()
    lastMoveRotate = false
    if (queueReveal > 0) queueReveal--
    drawPreviews()
    if (collide(current.shape, current.x, current.y)) endGame('FIN DEL JUEGO')
  }

  // ── Hold ───────────────────────────────────────────────────────────────────
  const canHold = () => !holdUsed || holdCharges > 0

  function doHold() {
    if (!canHold()) {
      sfx('deny')
      return
    }
    if (holdUsed) holdCharges--
    holdUsed = true
    const cur = current!
    const stored = makePiece(cur.type, cur.power)
    if (hold) {
      current = makePiece(hold.type, hold.power)
      hold = stored
      lastMoveRotate = false
      drawPreviews()
      if (collide(current.shape, current.x, current.y)) endGame('FIN DEL JUEGO')
    } else {
      hold = stored
      spawn()
    }
    sfx('hold')
  }

  // ── Modos ──────────────────────────────────────────────────────────────────
  function applyFixedPattern() {
    const top = ROWS - FIXED_PATTERN.length
    FIXED_PATTERN.forEach((line, i) => {
      for (let c = 0; c < COLS; c++) board[top + i][c] = line[c] === '#' ? GARBAGE : 0
    })
  }

  const countGarbage = () => board.reduce((n, row) => n + row.filter(v => v === GARBAGE).length, 0)

  function addGarbageRow() {
    if (board[0].some(v => v)) {
      endGame('FIN DEL JUEGO')
      return
    }
    board.shift()
    const row = new Array(COLS).fill(GARBAGE)
    row[Math.floor(Math.random() * COLS)] = 0
    board.push(row)
    const cur = current!
    if (collide(cur.shape, cur.x, cur.y)) cur.y--
    sfx('garbage')
  }

  function tickMode() {
    if (mode === 'sprint' && gameTime >= SPRINT_TIME) endGame('TIEMPO')
    else if (mode === 'basura' && gameTime >= nextGarbageAt) {
      nextGarbageAt += GARBAGE_EVERY
      addGarbageRow()
    }
  }

  function checkObjective() {
    if (gameOver) return true
    if (mode === 'sprint' && lines >= SPRINT_LINES) {
      endGame('¡VICTORIA!', true)
      return true
    }
    if (mode === 'fijo' && countGarbage() === 0) {
      endGame('¡VICTORIA!', true)
      return true
    }
    return false
  }

  function objectiveText() {
    switch (mode) {
      case 'sprint': return `⏱ ${formatTime(SPRINT_TIME - gameTime)} · faltan ${Math.max(0, SPRINT_LINES - lines)}`
      case 'basura': return `Nueva fila en ${Math.max(0, Math.ceil((nextGarbageAt - gameTime) / 1000))} s`
      case 'fijo': return `Bloques grises: ${countGarbage()}`
      case 'invisible': return 'Memoriza el tablero'
      case 'inverso': return rotationInverted() ? '↺ Rotación invertida' : `Se invierte en nivel ${INVERSE_LEVEL}`
      default: return 'Sin límite'
    }
  }

  // ── Habilidades ────────────────────────────────────────────────────────────
  const abilityAvailable = (id: string) => (id === 'deshacer' ? !!snapshot : true)

  function openAbilities() {
    if (energy < 100) {
      sfx('deny')
      return
    }
    cancelAnimationFrame(animId)
    setStatus('abilities')
  }

  function closeAbilities() {
    if (status !== 'abilities') return
    setStatus('playing')
    resume()
  }

  function activateAbility(index: number) {
    if (status !== 'abilities') return
    const ab = ABILITIES[index]
    if (!ab || !abilityAvailable(ab.id)) {
      sfx('deny')
      return
    }
    energy = 0
    switch (ab.id) {
      case 'ver5': queueReveal = REVEAL_PIECES; break
      case 'cambiar': {
        let t: number
        do t = randomType()
        while (t === current!.type)
        current = makePiece(t, current!.power)
        lastMoveRotate = false
        break
      }
      case 'lento': slowUntil = gameTime + SLOW_MS; break
      case 'deshacer':
        restoreSnapshot(snapshot!)
        snapshot = null
        break
      case 'reserva': holdCharges += 2; break
    }
    addFloat(ab.name.toUpperCase(), '#7aa2f7')
    sfx('power')
    drawPreviews()
    closeAbilities()
    if (current && collide(current.shape, current.x, current.y)) endGame('FIN DEL JUEGO')
  }

  // ── Dibujo ─────────────────────────────────────────────────────────────────
  const skinColor = (i: number) => SKINS[skin].colors[i]!

  function drawBlock(c: CanvasRenderingContext2D, x: number, y: number, colorIndex: number, size: number, alpha = 1) {
    if (!colorIndex) return
    const px = x * size + 1
    const py = y * size + 1
    const s = size - 2
    const sk = SKINS[skin]
    let fill: string | CanvasGradient
    let color: string
    if (colorIndex === WILD) {
      const g = c.createLinearGradient(px, py, px + s, py + s)
      sk.wild.forEach((col, i) => g.addColorStop(i / (sk.wild.length - 1), col))
      fill = g
      color = '#ffffff'
    } else {
      fill = color = skinColor(colorIndex)
    }
    c.save()
    c.globalAlpha = alpha
    sk.drawBlock(c, px, py, s, fill, color)
    c.restore()
  }

  function drawNutHole(c: CanvasRenderingContext2D, x: number, y: number, size: number, alpha: number) {
    const color = skinColor(NUT)
    c.save()
    c.globalAlpha = alpha
    if (SKINS[skin].glow) {
      c.shadowColor = color
      c.shadowBlur = size * 0.4
    }
    c.strokeStyle = color
    c.lineWidth = Math.max(2, size / 8)
    c.beginPath()
    c.arc((x + 1.5) * size, (y + 1.5) * size, size * 0.35, 0, Math.PI * 2)
    c.stroke()
    c.restore()
  }

  function drawPiece(c: CanvasRenderingContext2D, piece: Piece, ox: number, oy: number, size: number, alpha = 1, decorate = true) {
    const shape = piece.shape
    for (let r = 0; r < shape.length; r++)
      for (let col = 0; col < shape[r].length; col++) drawBlock(c, ox + col, oy + r, shape[r][col], size, alpha)
    if (piece.type === NUT) drawNutHole(c, ox, oy, size, alpha)
    if (!decorate || !piece.power) return

    c.save()
    c.globalAlpha = alpha
    c.strokeStyle = '#fff'
    c.lineWidth = 2
    let minC = Infinity, maxC = -Infinity, minR = Infinity, maxR = -Infinity
    for (let r = 0; r < shape.length; r++)
      for (let col = 0; col < shape[r].length; col++)
        if (shape[r][col]) {
          c.strokeRect((ox + col) * size + 2, (oy + r) * size + 2, size - 4, size - 4)
          minC = Math.min(minC, col); maxC = Math.max(maxC, col)
          minR = Math.min(minR, r); maxR = Math.max(maxR, r)
        }
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = `${Math.floor(size * 0.8)}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`
    c.fillStyle = '#fff'
    c.fillText(POWERS[piece.power].icon, (ox + (minC + maxC + 1) / 2) * size, (oy + (minR + maxR + 1) / 2) * size)
    c.restore()
  }

  function drawGrid() {
    const sk = SKINS[skin]
    if (sk.dotGrid) {
      ctx.fillStyle = sk.grid
      for (let c = 1; c < COLS; c++) for (let r = 1; r < ROWS; r++) ctx.fillRect(c * BLOCK - 1, r * BLOCK - 1, 2, 2)
      return
    }
    ctx.strokeStyle = sk.grid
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

  function drawEffects() {
    const FLASH_MS = 350
    const FLOAT_MS = 1300
    flashes = flashes.filter(f => gameTime - f.start < FLASH_MS)
    for (const f of flashes) {
      ctx.globalAlpha = 0.7 * (1 - (gameTime - f.start) / FLASH_MS)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(f.x * BLOCK, f.y * BLOCK, f.w * BLOCK, f.h * BLOCK)
    }
    ctx.globalAlpha = 1

    floats = floats.filter(f => gameTime - f.start < FLOAT_MS)
    const visible = floats.filter(f => gameTime >= f.start)
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 22px system-ui, sans-serif'
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(0,0,0,0.75)'
    visible.forEach((f, i) => {
      const t = (gameTime - f.start) / FLOAT_MS
      const y = canvas.height * 0.4 + i * 30 - t * 40
      ctx.globalAlpha = 1 - t * t
      ctx.strokeText(f.text, canvas.width / 2, y)
      ctx.fillStyle = f.color
      ctx.fillText(f.text, canvas.width / 2, y)
    })
    ctx.restore()
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    drawGrid()
    const showBoard = mode !== 'invisible' || gameOver || gameTime < revealUntil
    if (showBoard) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) drawBlock(ctx, c, r, board[r][c], BLOCK)
    if (current && !gameOver) {
      drawPiece(ctx, current, current.x, ghostY(), BLOCK, 0.2, false)
      drawPiece(ctx, current, current.x, current.y, BLOCK)
    }
    drawEffects()
  }

  function drawCentered(c: CanvasRenderingContext2D, piece: Piece | null | undefined, w: number, h: number, size: number, oy = 0) {
    if (!piece) return
    let minC = Infinity, maxC = -Infinity, minR = Infinity, maxR = -Infinity
    piece.shape.forEach((row, r) =>
      row.forEach((v, col) => {
        if (!v) return
        minC = Math.min(minC, col); maxC = Math.max(maxC, col)
        minR = Math.min(minR, r); maxR = Math.max(maxR, r)
      })
    )
    const ox = (w - (maxC - minC + 1) * size) / 2 / size - minC
    const oyCells = (oy + (h - (maxR - minR + 1) * size) / 2) / size - minR
    drawPiece(c, piece, ox, oyCells, size)
  }

  function drawPreviews() {
    nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height)
    drawCentered(nextCtx, queue[0], nextCanvas.width, nextCanvas.height, 30)
    holdCtx.clearRect(0, 0, holdCanvas.width, holdCanvas.height)
    drawCentered(holdCtx, hold, holdCanvas.width, holdCanvas.height, 30)
    queueCtx.clearRect(0, 0, queueCanvas.width, queueCanvas.height)
    const slot = queueCanvas.height / 4
    for (let i = 1; i <= 4; i++) drawCentered(queueCtx, queue[i], queueCanvas.width, slot, 15, (i - 1) * slot)
  }

  function pushHud(force = false) {
    const st: string[] = []
    if (gameTime < frozenUntil) st.push(`❄ Congelado ${((frozenUntil - gameTime) / 1000).toFixed(1)} s`)
    if (gameTime < slowUntil) st.push(`🐢 Lento ${Math.ceil((slowUntil - gameTime) / 1000)} s`)
    if (queueReveal > 0) st.push(`👁 Vista ×5: ${queueReveal} piezas`)
    if (b2b) st.push('B2B listo')
    const hud: Hud = {
      score, lines, level, combo,
      modeName: MODES[mode].name,
      objective: objectiveText(),
      status: st,
      energy,
      holdLocked: !canHold(),
      holdCharges,
      queueReveal,
      b2b,
      canUndo: !!snapshot,
    }
    const key = JSON.stringify(hud)
    if (!force && key === lastHudKey) return
    lastHudKey = key
    opts.onHud(hud)
  }

  // ── Bucle ──────────────────────────────────────────────────────────────────
  function endGame(title: string, win = false) {
    if (gameOver) return
    gameOver = true
    cancelAnimationFrame(animId)
    draw()
    pushHud(true)
    sfx(win ? 'win' : 'gameover')
    setStatus('over')
    opts.onGameOver({ title, win, score, lines, maxCombo, mode, timeMs: gameTime })
  }

  function resume() {
    lastTime = performance.now()
    cancelAnimationFrame(animId)
    animId = requestAnimationFrame(loop)
  }

  function togglePause() {
    if (gameOver || status === 'abilities' || status === 'idle') return
    if (status === 'paused') {
      ignoreRepeat = true
      setStatus('playing')
      resume()
    } else {
      cancelAnimationFrame(animId)
      setStatus('paused')
    }
  }

  function loop(ts: number) {
    if (gameOver || status !== 'playing') return
    const dt = Math.min(250, Math.max(0, ts - lastTime))
    lastTime = ts
    gameTime += dt

    tickMode()
    if (gameOver) return

    if (gameTime >= frozenUntil) {
      dropAccum += dt
      const interval = dropInterval * (gameTime < slowUntil ? 3 : 1)
      if (dropAccum >= interval) {
        dropAccum = 0
        const cur = current!
        if (!collide(cur.shape, cur.x, cur.y + 1)) {
          cur.y++
          lastMoveRotate = false
        } else {
          lockPiece()
          if (gameOver) return
        }
      }
    }
    draw()
    pushHud()
    animId = requestAnimationFrame(loop)
  }

  function init(newMode: ModeId, startLevel: number) {
    cancelAnimationFrame(animId)
    mode = newMode
    board = createBoard()
    if (mode === 'fijo') applyFixedPattern()
    score = 0
    lines = 0
    gameStartLevel = mode === 'inverso' ? 1 : Math.min(MAX_START_LEVEL, Math.max(1, startLevel))
    ignoreRepeat = true
    level = gameStartLevel
    gameOver = false
    dropInterval = Math.max(100, 1000 - (level - 1) * 90)
    dropAccum = 0
    gameTime = 0
    hold = null
    holdUsed = false
    holdCharges = 0
    combo = 0
    maxCombo = 0
    b2b = false
    lastMoveRotate = false
    linesSincePower = 0
    frozenUntil = 0
    slowUntil = 0
    energy = 0
    queueReveal = 0
    snapshot = null
    nextGarbageAt = GARBAGE_EVERY
    revealUntil = REVEAL_MS * 3
    floats = []
    flashes = []
    queue = []
    fillQueue()
    spawn()
    setStatus('playing')
    pushHud(true)
    draw()
    resume()
  }

  // ── Entrada ────────────────────────────────────────────────────────────────
  function onKeyDown(e: KeyboardEvent) {
    if (e.target instanceof Element && e.target.matches('input, textarea')) return
    if (status === 'idle' || status === 'over') return
    // Un botón con foco no debe activarse con Espacio/Enter mientras se juega
    if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) document.activeElement.blur()
    if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'].includes(e.code)) e.preventDefault()
    if (e.code === 'KeyM') {
      muted = !muted
      opts.onMute(muted)
      return
    }
    if (status === 'abilities') {
      if (e.code === 'Escape') closeAbilities()
      const m = /^(?:Digit|Numpad)([1-5])$/.exec(e.code)
      if (m) activateAbility(Number(m[1]) - 1)
      return
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (!e.repeat) togglePause()
      return
    }
    if (status !== 'playing' || gameOver) return
    if (ignoreRepeat) {
      if (e.repeat) return
      ignoreRepeat = false
    }
    switch (e.code) {
      case 'ArrowLeft': move(-1); break
      case 'ArrowRight': move(1); break
      case 'ArrowDown': softDrop(); break
      case 'ArrowUp':
      case 'KeyX': tryRotate(1); break
      case 'KeyZ': tryRotate(-1); break
      case 'Space': hardDrop(); break
      case 'KeyC':
      case 'ShiftLeft':
      case 'ShiftRight':
        if (!e.repeat) doHold()
        break
      case 'KeyE':
        if (!e.repeat) openAbilities()
        return
    }
    if (!gameOver) pushHud()
  }
  document.addEventListener('keydown', onKeyDown, { capture: true, passive: false })

  draw()

  return {
    start: init,
    restart: startLevel => init(mode, startLevel),
    togglePause,
    closeAbilities,
    activateAbility,
    endNow: () => {
      if (status === 'playing' || status === 'paused' || status === 'abilities') endGame('FIN DEL JUEGO')
    },
    setSkin: s => {
      skin = s
      draw()
      drawPreviews()
    },
    setMuted: m => {
      muted = m
    },
    destroy: () => {
      cancelAnimationFrame(animId)
      document.removeEventListener('keydown', onKeyDown, { capture: true })
      if (audioCtx) void audioCtx.close().catch(() => {})
    },
  }
}
