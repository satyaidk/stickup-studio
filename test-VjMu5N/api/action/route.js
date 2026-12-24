"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GET = GET;
exports.POST = POST;
const node_sqlite_1 = require("node:sqlite");
const node_child_process_1 = require("node:child_process");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const zod_1 = require("zod");
const model_1 = require("../../model");
const dir = (0, node_path_1.resolve)(process.env.STUDIO_DATA || 'data');
function database() {
    (0, node_fs_1.mkdirSync)(dir, { recursive: true });
    const db = new node_sqlite_1.DatabaseSync((0, node_path_1.resolve)(dir, 'studio.db'));
    db.exec('CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY,name TEXT,doc TEXT)');
    return db;
}
function error(error) { return Response.json({ error }, { status: 400 }); }
function png(bytes) { return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/png' } }); }
function processImage(action, input) {
    const child = (0, node_child_process_1.spawnSync)(process.env.STUDIO_PYTHON || 'python', [(0, node_path_1.resolve)('services/image-service/worker.py'), action], { cwd: dir, input, timeout: 45000, maxBuffer: 100 * 1024 * 1024, windowsHide: true });
    if (child.status !== 0)
        throw new Error('Processing failed');
    return child.stdout;
}
async function GET(req) {
    const url = new URL(req.url), id = url.searchParams.get('id');
    try {
        if (id)
            zod_1.z.uuid().parse(id);
        if (url.pathname.endsWith('/assets') && id)
            return png((0, node_fs_1.readFileSync)((0, node_path_1.resolve)(dir, id + '.png')));
        if (!url.pathname.endsWith('/projects'))
            return error('Unknown route');
        const db = database();
        try {
            return Response.json(id ? JSON.parse(String(db.prepare('SELECT doc FROM projects WHERE id=?').get(id)?.doc)) : db.prepare('SELECT id,name FROM projects ORDER BY rowid DESC').all());
        }
        finally {
            db.close();
        }
    }
    catch {
        return error('File or project unavailable');
    }
}
async function POST(req) {
    const url = new URL(req.url), action = url.pathname.split('/').pop();
    if (req.headers.get('origin') && req.headers.get('origin') !== url.origin && new URL(req.headers.get('origin')).host !== req.headers.get('host'))
        return error('Invalid origin');
    const max = action === 'assets' ? 10485760 : 2097152;
    if (!Number(req.headers.get('content-length')) || Number(req.headers.get('content-length')) > max)
        return error('File or project too large');
    try {
        const body = Buffer.from(await req.arrayBuffer());
        if (body.length > max)
            return error('Size limit exceeded');
        if (action === 'assets') {
            (0, node_fs_1.mkdirSync)(dir, { recursive: true });
            const id = crypto.randomUUID(), path = (0, node_path_1.resolve)(dir, id + '.original');
            (0, node_fs_1.writeFileSync)(path, body, { flag: 'wx' });
            try {
                return Response.json(model_1.asset.parse({ id, bytes: body.length, ...JSON.parse(processImage('upload', id).toString()) }));
            }
            catch {
                (0, node_fs_1.unlinkSync)(path);
                return error('Use a valid RGB, grayscale or palette PNG, JPEG or WebP up to 16 MP and 8000 px per side. Check Python setup.');
            }
        }
        const raw = JSON.parse(body.toString()), doc = model_1.project.parse(raw);
        if (action === 'projects') {
            const db = database();
            try {
                db.prepare('INSERT OR REPLACE INTO projects VALUES (?,?,?)').run(doc.id, doc.name, JSON.stringify(doc));
            }
            finally {
                db.close();
            }
            return Response.json({ id: doc.id });
        }
        if (action === 'render' && doc.items.length) {
            const mode = zod_1.z.enum(['single', 'hd', 'fourK', 'compare', 'sheet', 'preview', 'previews', 'detect', 'cutline', 'sheetCut']).parse(raw.mode);
            if (mode === 'previews' && doc.items.length > 8)
                return error('Preview batch too large');
            const result = processImage(mode, JSON.stringify(doc));
            if (mode === 'detect' || mode === 'previews')
                return Response.json(JSON.parse(result.toString()));
            if (mode === 'cutline' || mode === 'sheetCut')
                return new Response(result.toString(), { headers: { 'Content-Type': 'image/svg+xml', 'Content-Disposition': 'attachment; filename="cutline.svg"' } });
            return png(result);
        }
    }
    catch {
        return error('Check project values, source files and output dimensions (40 MP maximum).');
    }
    return error('Unknown action');
}
