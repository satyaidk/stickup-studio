import type { Item } from './model'

export type Box = [number, number, number, number]

export function dragEdge(box: Box, edge: string, x: number, y: number): Box {
  const [left, top, width, height] = box
  const right = left + width
  const bottom = top + height
  const l = edge.includes('w') ? Math.min(right - 1, x) : left
  const r = edge.includes('e') ? Math.max(left + 1, x) : right
  const t = edge.includes('n') ? Math.min(bottom - 1, y) : top
  const b = edge.includes('s') ? Math.max(top + 1, y) : bottom
  return [l, t, r - l, b - t]
}

export function rotation(start: number, deltaRadians: number, snap = false) {
  const step = snap ? 15 : 1
  const degrees = Math.round((start + deltaRadians * 180 / Math.PI) / step) * step
  return ((degrees % 360) + 360) % 360
}

const limit = (n: number) => Math.min(500, Math.max(1, n))

// Project pointer travel onto local axes. Sheet transforms anchor the opposite
// edge while the single-sticker view keeps the center fixed.
export function resize(item: Item, handle: string, dx: number, dy: number, sheet: boolean): Item {
  const { angle, w, h } = item
  const radians = angle * Math.PI / 180
  const c = Math.cos(radians), s = Math.sin(radians)
  const sx = handle.includes('w') ? -1 : handle.includes('e') ? 1 : 0
  const sy = handle.includes('n') ? -1 : handle.includes('s') ? 1 : 0
  const x = (dx * c + dy * s) * sx * (sheet ? 1 : 2)
  const y = (dy * c - dx * s) * sy * (sheet ? 1 : 2)
  const factor = Math.max(1 / w, 1 / h, Math.min(500 / w, 500 / h,
    1 + (x * w + y * h) / (w * w + h * h)))
  const width = limit(sx && sy ? w * factor : w + x)
  const height = limit(sx && sy ? h * factor : h + y)
  const u = (width - w) * sx / 2, v = (height - h) * sy / 2
  return {
    ...item, w: width, h: height,
    x: sheet ? item.x + u * c - v * s : item.x,
    y: sheet ? item.y + u * s + v * c : item.y
  }
}
