import type { Item } from './model';
const margin = 5;
const epsilon = .00001;

export function bounds(a: Item) {
  const rad = a.angle * Math.PI / 180,
    c = Math.abs(Math.cos(rad)),
    s = Math.abs(Math.sin(rad));
  const w = a.w + 2 * (a.border + (a.outline?.width ?? 0)),
    h = a.h + 2 * (a.border + (a.outline?.width ?? 0));
  return {
    x: a.x,
    y: a.y,
    w: w * c + h * s,
    h: h * c + w * s
  };
}

export function fits(a: Item, others: Item[], gap: number) {
  const {
    x,
    y,
    w,
    h
  } = bounds(a);
  if (x - w / 2 < margin - epsilon || x + w / 2 > 210 - margin + epsilon || y - h / 2 < margin - epsilon || y + h / 2 > 297 - margin + epsilon) return false;
  return others.every(o => {
    if (o.id === a.id) return true;
    const b = bounds(o);
    return Math.abs(x - b.x) + epsilon >= (w + b.w) / 2 + gap || Math.abs(y - b.y) + epsilon >= (h + b.h) / 2 + gap;
  });
}

// Every free rectangle has an edge at a page margin or another item's edge.

export function place(a: Item, items: Item[], gap: number, nearest = true) {
  const others = items.filter(b => a.id !== b.id);
  if (nearest && fits(a, others, gap)) return a;
  const {
    w,
    h
  } = bounds(a);
  const xs = [margin + w / 2, 210 - margin - w / 2],
    ys = [margin + h / 2, 297 - margin - h / 2];
  if (nearest) {
    xs.push(a.x);
    ys.push(a.y);
  }
  for (const other of others) {
    const b = bounds(other),
      dx = (w + b.w) / 2 + gap,
      dy = (h + b.h) / 2 + gap;
    xs.push(b.x + dx, b.x - dx);
    ys.push(b.y + dy, b.y - dy);
  }
  let best: Item | undefined,
    score = Infinity;
  for (const y of ys) for (const x of xs) {
    const cost = nearest ? (x - a.x) ** 2 + (y - a.y) ** 2 : y * 10000 + x;
    if (cost < score && fits({
      ...a,
      x,
      y
    }, others, gap)) {
      score = cost;
      best = {
        ...a,
        x,
        y
      };
    }
  }
  return best;
}

export function arrange(items: Item[], gap: number) {
  const sorted = [...items].sort((a, b) => bounds(b).h - bounds(a).h);
  const packed: Item[] = [];
  for (const a of sorted) {
    const next = place(a, packed, gap, false);
    if (!next) return;
    packed.push(next);
  }
  return items.map(a => packed.find(b => b.id === a.id)!);
}
