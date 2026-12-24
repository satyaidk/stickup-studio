"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.project = exports.item = exports.asset = void 0;
exports.quality = quality;
exports.createItem = createItem;
const zod_1 = require("zod");
const mm = zod_1.z.number().min(1).max(500), fraction = zod_1.z.number().min(0).max(1);
exports.asset = zod_1.z.object({
    id: zod_1.z.uuid(),
    w: zod_1.z.int().positive(),
    h: zod_1.z.int().positive(),
    alpha: zod_1.z.boolean(),
    bytes: zod_1.z.int().positive()
});
exports.item = zod_1.z.object({
    id: zod_1.z.uuid(),
    asset: exports.asset,
    x: zod_1.z.number().min(-500).max(800),
    y: zod_1.z.number().min(-500).max(800),
    w: mm,
    h: mm,
    angle: zod_1.z.number().min(-360).max(360),
    crop: zod_1.z.tuple([fraction, fraction, fraction, fraction]).refine(([l, t, r, b]) => l + r < .99999 && t + b < .99999),
    outline: zod_1.z.object({
        width: zod_1.z.number().min(0).max(10),
        color: zod_1.z.string().regex(/^#[\da-f]{6}$/i)
    }).optional(),
    enhance: zod_1.z.object({
        graphics: zod_1.z.boolean().optional(),
        radius: zod_1.z.number().min(0.5).max(2.5).optional(),
        deblur: zod_1.z.int().min(0).max(100).optional(),
        noise: zod_1.z.int().min(0).max(100),
        sharp: zod_1.z.int().min(0).max(100)
    }).optional(),
    region: zod_1.z.tuple([zod_1.z.int(), zod_1.z.int(), zod_1.z.int(), zod_1.z.int()]).optional(),
    cut: zod_1.z.object({
        visible: zod_1.z.boolean(),
        color: zod_1.z.string().regex(/^#[\da-f]{6}$/i)
    }).optional(),
    border: zod_1.z.number().min(0).max(15),
    color: zod_1.z.string().regex(/^#[\da-f]{6}$/i),
    smooth: zod_1.z.boolean(),
    remove: zod_1.z.boolean(),
    tolerance: zod_1.z.int().min(0).max(200),
    strokes: zod_1.z.array(zod_1.z.object({
        restore: zod_1.z.boolean(),
        radius: fraction,
        points: zod_1.z.array(zod_1.z.tuple([fraction, fraction])).min(1).max(5000)
    })).max(500)
});
exports.project = zod_1.z.object({
    version: zod_1.z.literal(1),
    id: zod_1.z.uuid(),
    name: zod_1.z.string().trim().min(1).max(80),
    sheet: zod_1.z.boolean(),
    background: zod_1.z.object({
        mode: zod_1.z.enum(['transparent', 'solid']),
        color: zod_1.z.string().regex(/^#[\da-f]{6}$/i)
    }).optional(),
    gap: zod_1.z.number().min(0).max(20).optional(),
    ppi: zod_1.z.int().min(72).max(600),
    items: zod_1.z.array(exports.item).max(50)
});
function quality(i) {
    const [l, t, r, b] = i.crop;
    return Math.floor(25.4 * Math.min(i.asset.w * (1 - l - r) / i.w, i.asset.h * (1 - t - b) / i.h));
}
function createItem(a) {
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
