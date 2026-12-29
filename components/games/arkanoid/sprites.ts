import type { BlockColor } from './levels'

export type Frame = { sx: number; sy: number; sw: number; sh: number }

const SHEET_SRC = '/games/arkanoid/spritesheet-breakout.png'

function row(sy: number): Frame[] {
  return [256, 288, 320, 352].map(sx => ({ sx, sy, sw: 32, sh: 16 }))
}

export const EXPLOSION_FRAMES: Record<BlockColor, Frame[]> = {
  red: row(176),
  cyan: row(192),
  green: row(208),
  magenta: row(224),
  yellow: row(240),
  hotpink: row(256),
  gray: row(176),
}

export const EXPLOSION_DURATION = 150

const block = (sy: number): Frame => ({ sx: 32, sy, sw: 32, sh: 16 })

export const SPRITES = {
  paddle: { sx: 32, sy: 112, sw: 162, sh: 14 } as Frame,
  ball: { sx: 32, sy: 32, sw: 16, sh: 16 } as Frame,
  blocks: {
    gray: block(288),
    red: block(176),
    yellow: block(240),
    cyan: block(192),
    magenta: block(224),
    hotpink: block(256),
    green: block(208),
  } as Record<BlockColor, Frame>,
}

let sheet: HTMLCanvasElement | null = null
let loading: Promise<HTMLCanvasElement> | null = null

export function loadSpritesheet(): Promise<HTMLCanvasElement> {
  if (sheet) return Promise.resolve(sheet)
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const oc = document.createElement('canvas')
      oc.width = img.width
      oc.height = img.height
      oc.getContext('2d')!.drawImage(img, 0, 0)
      sheet = oc
      resolve(oc)
    }
    img.onerror = () => {
      loading = null
      reject(new Error('Failed to load spritesheet'))
    }
    img.src = SHEET_SRC
  })
  return loading
}

export function drawFrame(ctx: CanvasRenderingContext2D, f: Frame, x: number, y: number, w: number, h: number) {
  if (!sheet) return
  ctx.drawImage(sheet, f.sx, f.sy, f.sw, f.sh, x, y, w, h)
}
