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

const lettering = z.object({
  text:z.string().max(160).refine(s=>s.split('\n').length<=5),
  font:z.enum(['Sans','Serif','Mono']),
  bold:z.boolean(), italic:z.boolean(),
  align:z.enum(['left','center','right']),
  shape:z.enum(['Text only','Label','Circle','Square','Star','Seal','Heart','Transparent']),
  ink:z.string().regex(/^#[\da-f]{6}$/i),
  fill:z.string().regex(/^#[\da-f]{6}$/i),
  scale:z.int().min(30).max(100),
  spacing:z.int().min(0).max(100),
  uppercase:z.boolean().optional(),
  stroke:z.int().min(0).max(10).optional(),
  strokeColor:z.string().regex(/^#[\da-f]{6}$/i).optional()
})
const element=lettering.extend({
  id:z.uuid().optional(), photo:asset.optional(),
  x:z.number().min(0).max(100), y:z.number().min(0).max(100),
  size:z.int().min(5).max(100), rotation:z.int().min(-180).max(180),
  opacity:z.int().min(1).max(100),hidden:z.boolean().optional()
}).refine(d=>!!d.photo||(d.shape!=='Transparent'&&(d.shape!=='Text only'||!!d.text.trim())))
export type DesignElement=z.infer<typeof element>
export const design=lettering.extend({
  elements:z.array(element).max(12).optional()
}).refine(d=>d.shape==='Transparent'
  ? !!d.elements?.some(layer=>!layer.hidden)
  : d.shape!=='Text only'||!!d.text.trim())
export type Design=z.infer<typeof design>

export const item = z.object({
  design:design.optional(),
  id: z.uuid(),
  groupId: z.uuid().optional(),
  locked: z.boolean().optional(),
  hidden: z.boolean().optional(),
  layerName: z.string().trim().min(1).max(60).optional(),
  asset,
  x: z.number().min(-500).max(800),
  y: z.number().min(-500).max(800),
  w: mm,
  h: mm,
  angle: z.number().min(-360).max(360),
  flipX: z.boolean().optional(),
  flipY: z.boolean().optional(),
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
  scan: z.enum(['legacy','auto','detail','group','separate','bridge','bridge-multi']).optional(),
  lasso: z.array(z.tuple([fraction, fraction])).min(3).max(2048).optional(),
  localMask: z.boolean().optional(),
  region: z.tuple([z.int(), z.int(), z.int(), z.int()]).optional(),
  joined: z.array(z.tuple([z.int(), z.int(), z.int(), z.int()])).max(199).optional(),
  cut: z.object({
    visible: z.boolean(),
    offset: z.number().min(0).max(10).optional(),
    unified: z.boolean().optional(),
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

export const pdfOptionsSchema = z.object({
  cutlines:z.boolean().optional(),
  registration:z.boolean().optional(),
  bleed:z.number().min(0).max(3).optional()
})
export type PdfOptions = z.infer<typeof pdfOptionsSchema>

export const paperSchema = z.object({
  width:z.number().min(50).max(500),
  height:z.number().min(50).max(500),
  margin:z.number().min(0).max(25)
}).refine(p=>2*p.margin<Math.min(p.width,p.height))
export type Paper = z.infer<typeof paperSchema>
export const defaultPaper:Paper = {width:210,height:297,margin:5}
export const paperFormats:Record<string,[number,number]> = {
  A4:[210,297], A5:[148,210], A3:[297,420], Letter:[215.9,279.4]
}
export function paperName({width,height}:Paper) {
  return Object.entries(paperFormats).find(([,s])=>
    s[0]===Math.min(width,height)&&s[1]===Math.max(width,height))?.[0]??'Custom'
}

const page = z.object({
  guides: z.array(z.discriminatedUnion('axis',[
    z.object({axis:z.literal('x'),at:z.number().min(0).max(500)}),
    z.object({axis:z.literal('y'),at:z.number().min(0).max(500)})
  ])).max(40).optional(),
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
  paper:paperSchema.optional(),
  ppi: z.int().min(72).max(600),
  otherPages: z.array(page).optional(),
  pageIndex: z.int().nonnegative().optional()
}).refine(d => (d.pageIndex ?? 0) <= (d.otherPages?.length ?? 0))
  .refine(d=>{
    const {width,height}=d.paper??defaultPaper;
    return [d,...(d.otherPages??[])].every(page=>
      page.guides?.every(g=>g.at<=(g.axis==='x'?width:height))??true);
  }, {message:'Guide lies outside the paper'})

export type SheetPage = z.infer<typeof page>
export type Item = z.infer<typeof item>;

export type Project = z.infer<typeof project>;

export function quality(i: Item) {
  const [l, t, r, b] = i.crop;
  const source = Math.min(i.asset.w * (1 - l - r) / i.w, i.asset.h * (1 - t - b) / i.h);
  const photos = (i.design?.elements??[]).flatMap(layer=>!layer.hidden && layer.photo
    ? [Math.max(layer.photo.w,layer.photo.h)/(Math.max(i.w,i.h)*layer.size/100)]
    : []);
  return Math.floor(25.4 * Math.min(source,...photos));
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
