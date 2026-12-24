import { Field } from './components/Field';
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
  const [scan, setScan] = useState<NonNullable<Item['scan']>>('auto');
  const [paths, setPaths] = useState<number[][][][]>([]);
  const [excluded, exclude] = useState<number[]>([]);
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
    screenX:number;
    screenY:number;
    moved:boolean;
    box: Box;
  } | null>(null);
  const requestData = JSON.stringify({
    ...doc, otherPages:undefined, pageIndex:undefined,
    items: [{...item,scan}],
    mode: 'detect'
  });
  useEffect(() => {
    if (!extract) return;
    let live = true;
    request('render', JSON.parse(requestData)).then(r => r.json()).then(({
      boxes,
      paths
    }) => {
      if (live) {
        rememberRegions(id, boxes, paths, scan);
        setPaths(paths);
        found(boxes);
        note(boxes.length ? boxes.length + ' regions found' : 'Draw around your sticker to select it.');
      }
    }).catch(() => {
      if (live) note('Detection unavailable. Draw a selection.');
    });
    return () => {
      live = false;
    };
  }, [extract, requestData, id, scan]);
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
    if (!v) return;
    set(v);
    select(v);
    clear(true);
  }
  function move(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    const [px, py] = xy(e),
      [a, b, c, f] = d.box;
    if (!d.moved && Math.hypot(e.clientX-d.screenX,e.clientY-d.screenY)<(e.pointerType==='touch'?6:2)) return;
    d.moved=true;
    select(undefined);
    if (d.kind === 'move') return set([clamp(a + px - d.x, W - c), clamp(b + py - d.y, H - f), c, f]);
    if (d.kind !== 'draw') return set(dragEdge(d.box, d.kind, px, py));
    const ax = d.x, ay = d.y;
    if (px !== ax && py !== ay) set([Math.min(ax, px), Math.min(ay, py), Math.abs(px - ax), Math.abs(py - ay)]);
  }
  function addAll() {
    const designs = boxes.filter((_,index)=>!excluded.includes(index)).map(([x, y, w, h]): Item => {
      const scale = length / Math.max(w, h);
      return {
        ...item,
        id: crypto.randomUUID(),
        region: [x, y, w, h], scan, localMask:false,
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
        region, scan:region ? scan : undefined, localMask:!region,
        remove: !region && remove,
        angle: 0,
        strokes: [],
        border: 0
      } : {})
    });
  }
  const full = w === W && h === H;
  const picked = region ? boxes.indexOf(region) : -1;
  const included = boxes.length - excluded.length;
  function resizeBox(edge:number,value:number) {
    const next: Box = [...box];
    next[edge] = Math.round(value);
    set(next);
    select(undefined);
  }
  function rescan(mode:NonNullable<Item['scan']>) {
    setScan(mode);
    note('Scanning artwork…');
    found([]);
    setPaths([]);
    exclude([]);
    select(undefined);
    set([0,0,W,H]);
  }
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
              screenX:e.clientX,
              screenY:e.clientY,
              moved:false,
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
            if (!d.moved) {
              const hits = boxes.filter(([x,y,w,h])=>a>=x && a<x+w && b>=y && b<y+h);
              const hit = hits.find(v=>paths[boxes.indexOf(v)]?.some(points=>{
                let inside=false;
                for(let i=0,j=points.length-1;i<points.length;j=i++){
                  const [x,y]=points[i], [u,v]=points[j];
                  if((y>b)!==(v>b) && a<(u-x)*(b-y)/(v-y)+x) inside=!inside;
                }
                return inside;
              })) ?? hits.at(-1);
              if(hit) pickBox(hit);
            }
          }}>
            <img src={'/api/assets?id=' + id} alt="Original sheet" draggable={false} />
            {extract && <svg className="scan-contours" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
              {paths.map((group,n)=>group.map((points,k)=>
                <polygon key={n+'-'+k} className={excluded.includes(n)?'excluded':n===picked?'picked':''}
                  points={points.map(([x,y])=>x+','+y).join(' ')}/>))}
            </svg>}
            <div data-kind={full ? 'draw' : 'move'} className={'marquee ' + (full ? 'full' : '')} style={position(box)}>
              <Handles crop /></div>
          </div>
        </div>
        <div className="scan-panel">
        <div className="instructions">
          <strong>
            <Scan />{extract ? 'Pick one design' : 'Adjust the frame'}</strong>
          <p>{extract ? 'Click a detected sticker or draw a box around one.' : 'Drag any side or corner to trim. Drag inside to reposition or draw a new box outside.'}</p>
          {extract && <>
            <label className="scope">Scan mode
              <select value={scan} onChange={e=>rescan(e.target.value as typeof scan)}>
                <option value="auto">Separate stickers</option>
                <option value="detail">Find faint or small details</option>
                <option value="group">Join nearby pieces</option>
              </select>
            </label>
            {!!boxes.length && <label className="scope">Detected design
              <select value={picked} onChange={e=>pickBox(boxes[Number(e.target.value)])}>
                <option disabled value={-1}>Choose a sticker</option>
                {boxes.map((v,n)=><option key={n} value={n}>Sticker {n+1} · {v[2]} × {v[3]} px</option>)}
              </select>
            </label>}
            {picked>=0 && <label><input type="checkbox" checked={!excluded.includes(picked)}
              onChange={e=>exclude(e.target.checked ? excluded.filter(n=>n!==picked) : [...excluded,picked])}/> Include in batch</label>}
          </>}
          {extract && <label>Longest side · {length} mm<input type="range" min={10} max={100} value={length} onChange={e => setLength(+e.target.value)} />
          </label>}
          {status && <small role="status">{status}</small>}
          {picked<0 && <div className="selectionSample" style={{
            aspectRatio: w + '/' + h,
            width: 'min(100%, ' + 130 * w / h + 'px)'
          }}>
            <img src={'/api/assets?id=' + id} alt="Selected source area" style={{
              width: W / w * 100 + '%',
              left: -x / w * 100 + '%',
              top: -y / h * 100 + '%'
            }} />
          </div>}
          <strong>{w} × {h} px</strong>
          <details className="crop-fields">
            <summary>Exact crop in pixels</summary>
            <div className="pair">
              {['Left','Top','Width','Height'].map((label,n)=>
                <Field key={label} label={label} value={box[n]} min={n<2?0:1}
                  max={[W-w,H-h,W-x,H-y][n]} on={value=>resizeBox(n,value)}/>)}
            </div>
          </details>
          {extract && <label>
            <input type="checkbox" checked={!!region || remove} onChange={e => {
              if (e.target.checked) select(boxes.find(v=>v.every((n,i)=>n===box[i])));
              else select(undefined);
              clear(e.target.checked);
            }} /> Isolate background</label>}
          <small>{region ? 'Detected contour · preserves interior whites' : extract ? 'Manual box · drag corners to adjust' : 'Original remains available'}</small>
          <button className="wide" onClick={() => {
            set([0, 0, W, H]);
            select(undefined);
          }}>Reset selection</button>
          {extract && boxes.length > 0 && <small>Batch extraction replaces the source on this page and adds more A4 pages if needed. Undo restores the sheet.</small>}
        </div>
        <div className="scan-actions">
          <button className="primary" disabled={extract && full && !region} onClick={finish}>
            <Check />{extract ? 'Extract sticker' : 'Apply crop'}</button>
          {extract && boxes.length > 0 && <button className="wide" disabled={!included} onClick={addAll}>Extract {included} to A4</button>}
        </div>
        </div>
      </div>
    </div>
  </div>;
}
