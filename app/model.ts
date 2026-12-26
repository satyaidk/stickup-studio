import { z } from 'zod';
const mm = z.number().min(1).max(500),
  fraction = z.number().min(0).max(1);

export const asset = z.object({
  id: z.uuid(),
  w: z.int().positive(),
  h: z.int().positive(),
  alpha: z.boolean(),
  bytes: z.int().positive()
});

export const item = z.object({
  id: z.uuid(),
  asset,
  x: z.number().min(-500).max(800),
  y: z.number().min(-500).max(800),
  w: mm,
  h: mm,
  angle: z.number().min(-360).max(360),
  crop: z.tuple([fraction, fraction, fraction, fraction]).refine(([l, t, r, b]) => l + r < .99999 && t + b < .99999),
  outline: z.object({
    width: z.number().min(0).max(10),
    color: z.string().regex(/^#[\da-f]{6}$/i)
  }).optional(),
  enhance: z.object({
    graphics: z.boolean().optional(),
    radius: z.number().min(0.5).max(2.5).optional(),
    deblur: z.int().min(0).max(100).optional(),
    noise: z.int().min(0).max(100),
    sharp: z.int().min(0).max(100)
  }).optional(),
  scan: z.enum(['legacy','auto','detail','group','separate','bridge']).optional(),
  lasso: z.array(z.tuple([fraction, fraction])).min(3).max(2048).optional(),
  localMask: z.boolean().optional(),
  region: z.tuple([z.int(), z.int(), z.int(), z.int()]).optional(),
  joined: z.array(z.tuple([z.int(), z.int(), z.int(), z.int()])).max(199).optional(),
  cut: z.object({
    visible: z.boolean(),
    color: z.string().regex(/^#[\da-f]{6}$/i)
  }).optional(),
  border: z.number().min(0).max(15),
  color: z.string().regex(/^#[\da-f]{6}$/i),
  smooth: z.boolean(),
  remove: z.boolean(),
  samples: z.array(z.tuple([fraction,fraction])).max(12).optional(),
  trim: z.int().min(0).max(12).optional(),
  feather: z.number().min(0).max(8).optional(),
  tolerance: z.int().min(0).max(200),
  strokes: z.array(z.object({
    restore: z.boolean(),
    softness: fraction.optional(),
    radius: fraction,
    points: z.array(z.tuple([fraction, fraction])).min(1).max(5000)
  })).max(500)
});

const page = z.object({
  background: z.object({
    mode: z.enum(['transparent', 'solid']),
    color: z.string().regex(/^#[\da-f]{6}$/i)
  }).optional(),
  gap: z.number().min(0).max(20).optional(),

  items: z.array(item).max(50)
});

// Active artwork remains at the original location for version-one projects.
export const project = page.extend({
  version: z.literal(1),
  id: z.uuid(),
  name: z.string().trim().min(1).max(80),
  sheet: z.boolean(),
  ppi: z.int().min(72).max(600),
  otherPages: z.array(page).optional(),
  pageIndex: z.int().nonnegative().optional()
}).refine(d => (d.pageIndex ?? 0) <= (d.otherPages?.length ?? 0))

export type SheetPage = z.infer<typeof page>
export type Item = z.infer<typeof item>;

export type Project = z.infer<typeof project>;

export function quality(i: Item) {
  const [l, t, r, b] = i.crop;
  return Math.floor(25.4 * Math.min(i.asset.w * (1 - l - r) / i.w, i.asset.h * (1 - t - b) / i.h));
}

export function createItem(a: Item['asset']): Item {
  const scale = 60 / Math.max(a.w, a.h);
  return {
    asset: a,
    id: crypto.randomUUID(),
    x: 105,
    y: 148.5,
    w: Math.max(1, a.w * scale),
    h: Math.max(1, a.h * scale),
    angle: 0,
    crop: [0, 0, 0, 0],
    border: 0,
    color: '#ffffff',
    smooth: true,
    remove: false,
    tolerance: 35,
    strokes: []
  };
}
