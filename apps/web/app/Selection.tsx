import { Handles } from './components/Handles'
import { dragEdge } from './geometry'
import { useEffect, useRef, useState } from 'react';
import { X, Scan, Check, Minus, Plus } from 'lucide-react';
import { request, rememberRegions } from './apiClient';
import type { Item, Project } from './model';
type Box = [number, number, number, number];
type Props = {
  item: Item;
  doc: Project;
  extract: boolean;
  close: () => void;
  apply: (item: Item) => void;
  split: (items: Item[]) => void;
};
const clamp = (x: number, max: number) => Math.min(max, Math.max(0, Math.round(x)));

export function Selection({
  item,
  doc,
  extract,
  close,
  apply,
  split
}: Props) {
  const {
    w: W,
    h: H,
    id
  } = item.asset;
  const [l, t, r, b] = item.crop;
  const start: Box = [Math.round(l * W), Math.round(t * H), Math.round((1 - l - r) * W), Math.round((1 - t - b) * H)];
  const [box, set] = useState<Box>(extract ? [0, 0, W, H] : start);
  const [region, select] = useState<Box>();
  const [boxes, found] = useState<Box[]>([]);
  const [status, note] = useState(extract ? 'Finding stickers…' : '');
  const [length, setLength] = useState(35);
  const [remove, clear] = useState(true);
  const [zoom, Z] = useState(1);
  const [x, y, w, h] = box;
  const drag = useRef<{
    x: number;
    y: number;
    kind: string;
    box: Box;
  } | null>(null);
  const requestData = JSON.stringify({
    ...doc,
    items: [item],
    mode: 'detect'
  });
  useEffect(() => {
    if (!extract) return;
    let live = true;
    request('render', JSON.parse(requestData)).then(r => r.json()).then(({
      boxes,
      paths
    }) => {
      rememberRegions(id, boxes, paths);
      if (live) {
        found(boxes);
        note(boxes.length ? boxes.length + ' regions found' : 'Draw around your sticker to select it.');
      }
    }).catch(() => {
      if (live) note('Detection unavailable. Draw a selection.');
    });
    return () => {
      live = false;
    };
  }, [extract, requestData, id]);
  const position = ([x, y, w, h]: Box) => ({
    left: x / W * 100 + '%',
    top: y / H * 100 + '%',
    width: w / W * 100 + '%',
    height: h / H * 100 + '%'
  });
  function xy(e: React.PointerEvent) {
    const rect = e.currentTarget.getBoundingClientRect();
    return [clamp((e.clientX - rect.left) * W / rect.width, W), clamp((e.clientY - rect.top) * H / rect.height, H)];
  }
  function pickBox(v: Box) {
    set(v);
    select(v);
  }
  function move(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    const [px, py] = xy(e),
      [a, b, c, f] = d.box;
    if (Math.abs(px - d.x) + Math.abs(py - d.y) < 2) return;
    select(undefined);
    if (d.kind === 'move') return set([clamp(a + px - d.x, W - c), clamp(b + py - d.y, H - f), c, f]);
    if (d.kind !== 'draw') return set(dragEdge(d.box, d.kind, px, py));
    const ax = d.x, ay = d.y;
    if (px !== ax && py !== ay) set([Math.min(ax, px), Math.min(ay, py), Math.abs(px - ax), Math.abs(py - ay)]);
  }
  function addAll() {
    const designs = boxes.map(([x, y, w, h]): Item => {
      const scale = length / Math.max(w, h);
      return {
        ...item,
        id: crypto.randomUUID(),
        region: [x, y, w, h],
        remove: false,
        crop: [x / W, y / H, Math.max(0, 1 - (x + w) / W), Math.max(0, 1 - (y + h) / H)],
        border: 0,
        strokes: [],
        angle: 0,
        w: Math.max(1, w * scale),
        h: Math.max(1, h * scale)
      };
    });
    split(designs);
  }
  function finish() {
    const ratio = length / Math.max(w, h);
    const width = extract ? w * ratio : w * item.w / (W * (1 - l - r));
    const height = extract ? h * ratio : h * item.h / (H * (1 - t - b));
    apply({
      ...item,
      crop: [x / W, y / H, 1 - (x + w) / W, 1 - (y + h) / H].map(n => Math.max(0, n)) as Box,
      w: Math.max(1, Math.min(500, width)),
      h: Math.max(1, Math.min(500, height)),
      ...(extract ? {
        region,
        remove: !region && remove,
        angle: 0,
        strokes: [],
        border: 0
      } : {})
    });
  }
  const full = w === W && h === H;
  return <div className="shade">
    <div role="dialog" aria-label="Edit selection" className="picker">
      <div className="row">
        <h2>{extract ? 'Extract a sticker' : 'Crop artwork'}</h2>
        <div className="flex items-center">
          <button title="Zoom out" onClick={() => Z(Math.max(1, zoom - .5))}>
            <Minus />
          </button>{zoom * 100}%<button title="Zoom in" onClick={() => Z(Math.min(5, zoom + .5))}>
            <Plus />
          </button>
          <button title="Cancel" onClick={close}>
            <X />
          </button>
        </div>
      </div>
      <div className="pickbody">
        <div className="source">
          <div className="frame" style={{
            width: 'min(' + zoom * 100 + '%, ' + zoom * 58 * W / H + 'vh)',
            aspectRatio: W + '/' + H
          }} onPointerDown={e => {
            const [x, y] = xy(e),
              kind = (e.target as HTMLElement).dataset.kind || 'draw';
            drag.current = {
              x,
              y,
              kind,
              box
            };
            e.currentTarget.setPointerCapture(e.pointerId);
          }} onPointerMove={move} onPointerCancel={() => {
            drag.current = null;
          }} onPointerUp={e => {
            const d = drag.current;
            drag.current = null;
            if (!d || !extract) return;
            const [a, b] = xy(e);
            if (Math.abs(a - d.x) + Math.abs(b - d.y) < 2) {
              const hit = boxes.findLast(([x, y, w, h]) => a >= x && a < x + w && b >= y && b < y + h);
              if (hit) pickBox(hit);
            }
          }}>
            <img src={'/api/assets?id=' + id} alt="Original sheet" draggable={false} />
            {boxes.map((v, n) =>
              <span key={n} className="candidate" style={position(v)} />)}
            <div data-kind={full ? 'draw' : 'move'} className={'marquee ' + (full ? 'full' : '')} style={position(box)}>
              <Handles crop /></div>
          </div>
        </div>
        <div className="instructions">
          <strong>
            <Scan />{extract ? 'Pick one design' : 'Adjust the frame'}</strong>
          <p>{extract ? 'Click a detected sticker or draw a box around one.' : 'Drag any side or corner to trim. Drag inside to reposition or draw a new box outside.'}</p>
          {extract && <label>Longest side · {length} mm<input type="range" min={10} max={100} value={length} onChange={e => setLength(+e.target.value)} />
          </label>}
          {status && <small role="status">{status}</small>}
          <div className="selectionSample" style={{
            aspectRatio: w + '/' + h,
            width: 'min(100%, ' + 130 * w / h + 'px)'
          }}>
            <img src={'/api/assets?id=' + id} alt="Selected source area" style={{
              width: W / w * 100 + '%',
              left: -x / w * 100 + '%',
              top: -y / h * 100 + '%'
            }} />
          </div>
          <strong>{w} × {h} px</strong>
          {extract && <label>
            <input type="checkbox" checked={!!region || remove} onChange={e => {
              select(undefined);
              clear(e.target.checked);
            }} /> Isolate background</label>}
          <small>{region ? 'Detected contour · preserves interior whites' : extract ? 'Manual box · drag corners to adjust' : 'Original remains available'}</small>
          <button className="wide" onClick={() => {
            set([0, 0, W, H]);
            select(undefined);
          }}>Reset selection</button>
          <button className="primary" disabled={extract && full && !region} onClick={finish}>
            <Check />{extract ? 'Extract sticker' : 'Apply crop'}</button>
          {extract && boxes.length > 0 && <button className="wide" onClick={addAll}>Add all {boxes.length} to A4 sheet</button>}
        </div>
      </div>
    </div>
  </div>;
}
