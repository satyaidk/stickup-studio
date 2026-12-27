import {defaultPaper,paperName} from './model';
import { Field } from './components/Field';
import { Handles } from './components/Handles'
import { dragEdge } from './geometry'
import { useEffect, useRef, useState } from 'react';
import { X, Scan, Check, Minus, Plus } from 'lucide-react';
import { request, rememberRegions } from './apiClient';
import type { Item, Project } from './model';
type Box = [number, number, number, number];
type Point = [number, number];
function clipOutline(points:number[][], axis:number, edge:number, before:boolean) {
  const result:number[][]=[];
  let prev=points[points.length-1];
  for (const p of points) {
    if ((prev[axis]<edge)!==(p[axis]<edge)) {
      const t=(edge-prev[axis])/(p[axis]-prev[axis]);
      result.push(prev.map((v,i)=>v+t*(p[i]-v)));
    }
    if ((p[axis]<edge)===before) result.push(p);
    prev=p;
  }
  return result;
}
function corners([x,y,w,h]:Box) {
  return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
}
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
  const format=paperName(doc.paper??defaultPaper);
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
  const [groups, setGroups] = useState(new Map<Box,Box[]>());
  const [loops, setLoops] = useState(new Map<Box,Point[]>());
  const [slices, setSlices] = useState(new Set<Box>());
  const [drawing, draw] = useState(false);
  const [trace, traceTo] = useState<Point[]>([]);
  function source(v?:Box) {
    const loop = v && loops.get(v);
    if (loop) return {region:undefined,joined:undefined,lasso:loop.map(([a,b]):Point=>[a/W,b/H])};
    const parts = v && groups.get(v);
    return {region:parts?.[0] ?? v, joined:parts?.slice(1),lasso:undefined};
  }
  const [editing, edit] = useState(-1);
  const [cut, setCut] = useState(50);
  const [guides, showGuides] = useState(false);
  const [history, remember] = useState<{boxes:Box[], paths:number[][][][], excluded:number[]}[]>([]);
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
    edit(boxes.indexOf(v));
    clear(true);
  }
  function move(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    const [px, py] = xy(e),
      [a, b, c, f] = d.box;
    if (d.kind==='lasso') {
      traceTo(points=>{
        const last=points.at(-1);
        if (!last || (last[0]===px && last[1]===py)) return points;
        const next=points.length>=2048 ? points.filter((_,i)=>i%2===0) : points;
        return [...next,[px,py]];
      });
      return;
    }
    if (!d.moved && Math.hypot(e.clientX-d.screenX,e.clientY-d.screenY)<(e.pointerType==='touch'?6:2)) return;
    d.moved=true;
    if (d.kind==='draw') edit(-1);
    select(undefined);
    if (d.kind === 'move') return set([clamp(a + px - d.x, W - c), clamp(b + py - d.y, H - f), c, f]);
    if (d.kind !== 'draw') return set(dragEdge(d.box, d.kind, px, py));
    const ax = d.x, ay = d.y;
    if (px !== ax && py !== ay) set([Math.min(ax, px), Math.min(ay, py), Math.abs(px - ax), Math.abs(py - ay)]);
  }
  function addAll() {
    const designs = boxes.filter((_,index)=>!excluded.includes(index)).map((candidate): Item => {
      const [x,y,w,h] = candidate;
      const detected = paths[boxes.indexOf(candidate)]?.length;
      const scale = length / Math.max(w, h);
      return {
        ...item,
        id: crypto.randomUUID(),
        ...source(detected ? candidate : undefined), scan, localMask:false,
        remove: !detected, samples:undefined, trim:undefined, feather:undefined,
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
    const contour = region && paths[boxes.indexOf(region)]?.length ? region : undefined;
    const ratio = length / Math.max(w, h);
    const width = extract ? w * ratio : w * item.w / (W * (1 - l - r));
    const height = extract ? h * ratio : h * item.h / (H * (1 - t - b));
    apply({
      ...item,
      crop: [x / W, y / H, 1 - (x + w) / W, 1 - (y + h) / H].map(n => Math.max(0, n)) as Box,
      w: Math.max(1, Math.min(500, width)),
      h: Math.max(1, Math.min(500, height)),
      ...(extract ? {
        ...source(contour), scan:region ? scan : undefined, localMask:!region,
        remove: !contour && remove, samples:undefined, trim:undefined, feather:undefined,
        angle: 0,
        strokes: [],
        border: 0
      } : {})
    });
  }
  const full = w === W && h === H;
  const picked = region ? boxes.indexOf(region) : -1;
  const included = boxes.length - excluded.length;
  function revise(indices:number[], replacements:Box[], custom?:number[][][][]) {
    remember([...history.slice(-19),{boxes,paths,excluded}]);
    const keep = boxes.map((_,i)=>i).filter(i=>!indices.includes(i));
    const at = indices.length ? Math.min(...indices) : keep.length;
    const next = keep.map(i=>boxes[i]);
    const outlines = keep.map(i=>paths[i]);
    next.splice(at,0,...replacements);
    outlines.splice(at,0,...(custom ?? replacements.map(()=>[])));
    found(next);
    setPaths(outlines);
    exclude(next.flatMap((v,i)=>excluded.includes(boxes.indexOf(v))?[i]:[]));
    set(replacements[0]);
    select(replacements[0]);
    edit(at);
    clear(true);
    note(custom ? 'Batch updated. Review the highlighted outline.' : 'Batch updated. Adjusted boxes include all artwork inside.');
  }
  function finishTrace() {
    traceTo([]);
    const xs=trace.map(p=>p[0]), ys=trace.map(p=>p[1]);
    const left=Math.min(...xs), top=Math.min(...ys);
    const area=trace.reduce((sum,[a,b],i)=>{
      const [c,d]=trace[(i+1)%trace.length];
      return sum+a*d-b*c;
    },0);
    if (Math.abs(area)<8 || left>=W || top>=H) {
      note('Draw a larger loop around the artwork.');
      return;
    }
    const bounds:Box=[left,top,Math.min(W,Math.max(...xs)+1)-left,Math.min(H,Math.max(...ys)+1)-top];
    setLoops(new Map(loops).set(bounds,trace));
    revise(picked<0?[]:[picked],[bounds],[[trace]]);
    draw(false);
  }
  function divide(vertical:boolean) {
    const size = vertical ? w : h;
    const offset = Math.max(1,Math.min(size-1,Math.round(size*cut/100)));
    const halves:Box[]=vertical ? [[x,y,offset,h],[x+offset,y,w-offset,h]]
      : [[x,y,w,offset],[x,y+offset,w,h-offset]];
    if (!paths[picked].length) return revise([picked],halves);
    const outlines = halves.map((_,i)=>paths[picked].map(p=>
      clipOutline(p,vertical?0:1,(vertical?x:y)+offset-.5,i===0)).filter(p=>p.length>=3));
    if (outlines.some(p=>!p.length)) return note('Move the split so both sides contain artwork.');
    const nextGroups=new Map(groups), nextLoops=new Map(loops);
    const loop=loops.get(box);
    for (const half of halves) {
      if (loop) nextLoops.set(half,loop);
      else nextGroups.set(half,groups.get(box)??[box]);
    }
    setGroups(nextGroups);
    setLoops(nextLoops);
    setSlices(new Set([...slices,...halves]));
    revise([picked],halves,outlines);
  }
  function canJoin(v:Box) {
    return !slices.has(v) && !loops.has(v) && !!paths[boxes.indexOf(v)]?.length;
  }
  function join(index:number) {
    const [a,b,c,d] = boxes[index];
    const left=Math.min(x,a), top=Math.min(y,b);
    const bounds:Box=[left,top,Math.max(x+w,a+c)-left,Math.max(y+h,b+d)-top];
    const exact = canJoin(box) && canJoin(boxes[index]);
    if (exact) setGroups(new Map(groups).set(bounds,[picked,index].flatMap(i=>groups.get(boxes[i]) ?? [boxes[i]])));
    revise([picked,index],[bounds],exact ? [[...paths[picked],...paths[index]]] : undefined);
  }
  function resizeBox(edge:number,value:number) {
    const next: Box = [...box];
    next[edge] = Math.round(value);
    set(next);
    select(undefined);
  }
  function rescan(mode:NonNullable<Item['scan']>) {
    setScan(mode);
    setGroups(new Map());
    setLoops(new Map());
    setSlices(new Set());
    draw(false);
    remember([]);
    edit(-1);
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
            if (!e.isPrimary) return;
            const [x, y] = xy(e),
              kind = drawing ? 'lasso' : (e.target as HTMLElement).dataset.kind || 'draw';
            if (drawing) traceTo([[x,y]]);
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
            traceTo([]);
            drag.current = null;
          }} onPointerUp={e => {
            if (!e.isPrimary) return;
            const d = drag.current;
            drag.current = null;
            if (!d || !extract) return;
            if (d.kind==='lasso') return finishTrace();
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
              {paths.map((group,n)=>(group.length ? group : [corners(boxes[n])]).map((points,k)=>
                <polygon key={n+'-'+k} className={excluded.includes(n)?'excluded':n===picked?'picked':''}
                  points={points.map(([x,y])=>x+','+y).join(' ')}/>))}
              {trace.length>1 && <polygon className="picked" points={trace.map(p=>p.join(',')).join(' ')}/>}
            </svg>}
            <div data-kind={full ? 'draw' : 'move'} className={'marquee ' + (full ? 'full' : '')} style={position(box)}>
              {guides && picked>=0 && <>
                <span style={{position:'absolute',pointerEvents:'none',left:cut+'%',height:'100%',borderLeft:'2px dashed #d52b56'}}/>
                <span style={{position:'absolute',pointerEvents:'none',top:cut+'%',width:'100%',borderTop:'2px dashed #d52b56'}}/>
              </>}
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
                <option value="separate">Separate touching corners</option>
                <option value="bridge-multi">Split narrow connections</option>
                <option value="detail">Find faint or small details</option>
                <option value="group">Join nearby pieces</option>
              </select>
            </label>
            <button aria-pressed={drawing} disabled={status.startsWith('Finding') || status.startsWith('Scanning')}
              onClick={()=>draw(!drawing)}>{drawing?'Cancel freehand':picked>=0?'Redraw sticker freehand':'Add freehand sticker'}</button>
            {drawing && <small>Trace around the artwork. Release to close the loop and keep everything inside.</small>}
            {!!boxes.length && <label className="scope">Detected design
              <select value={picked} onChange={e=>pickBox(boxes[Number(e.target.value)])}>
                <option disabled value={-1}>Choose a sticker</option>
                {boxes.map((v,n)=><option key={n} value={n}>Sticker {n+1} · {v[2]} × {v[3]} px</option>)}
              </select>
            </label>}
            {picked>=0 && <label><input type="checkbox" checked={!excluded.includes(picked)}
              onChange={e=>exclude(e.target.checked ? excluded.filter(n=>n!==picked) : [...excluded,picked])}/> Include in batch</label>}
            {picked>=0 && <details className="crop-fields" open={guides} onToggle={e=>showGuides(e.currentTarget.open)}>
              <summary>Split or join stickers</summary>
              <label>Split at {cut}% from left or top
                <input type="range" min="1" max="99" value={cut} onChange={e=>setCut(+e.target.value)}/>
              </label>
              <div className="pair">
                <button disabled={w<2} onClick={()=>divide(true)}>Left / right</button>
                <button disabled={h<2} onClick={()=>divide(false)}>Top / bottom</button>
              </div>
              {boxes.length>1 && <label className="scope">Join with
                <select value="" onChange={e=>join(+e.target.value)}>
                  <option disabled value="">Choose another sticker</option>
                  {boxes.map((v,i)=>i!==picked && <option key={i} value={i}>Sticker {i+1}{!canJoin(v) || !canJoin(box) ? ' (whole box)' : ''}</option>)}
                </select>
              </label>}
            </details>}
            {picked<0 && !full && !status.startsWith('Finding') && !status.startsWith('Scanning') &&
              <button onClick={()=>revise(editing<0?[]:[editing],[box])}>
                {editing<0?'Add box to batch':'Update sticker '+(editing+1)+' in batch'}
              </button>}
            {!!history.length && <button onClick={()=>{
              const last=history[history.length-1];
              found(last.boxes); setPaths(last.paths); exclude(last.excluded);
              remember(history.slice(0,-1)); edit(-1); select(undefined); set([0,0,W,H]);
              note('Last correction undone.');
            }}>Undo correction</button>}
          </>}
          {extract && <label>Longest side · {length} mm<input type="range" min={10} max={100} value={length} onChange={e => setLength(+e.target.value)} />
          </label>}
          {status && <small role="status">{status}</small>}
          {!!paths[picked]?.length && <svg role="img" aria-label="Selected contour preview"
            viewBox={x+' '+y+' '+w+' '+h} width="100%" height="112"
            style={{background:'#e7e5f2',borderRadius:8}}>
            <defs><clipPath id="sticker-preview-mask">
              {paths[picked].map((points,i)=><polygon key={i} points={points.map(([a,b])=>(a+.5)+','+(b+.5)).join(' ')}/>)}
            </clipPath></defs>
            <image href={'/api/assets?id='+id} width={W} height={H} clipPath="url(#sticker-preview-mask)"/>
          </svg>}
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
          {extract && !loops.has(box) && <label>
            <input type="checkbox" checked={!!region || remove} onChange={e => {
              if (e.target.checked) select(boxes.find(v=>v.every((n,i)=>n===box[i])));
              else select(undefined);
              clear(e.target.checked);
            }} /> Isolate background</label>}
          <small>{loops.has(box) ? 'Freehand outline · keeps original pixels inside' : region ? paths[picked]?.length ? 'Detected contour · preserves interior whites' : 'Adjusted box · uses sheet background' : extract ? 'Manual box · drag corners to adjust' : 'Original remains available'}</small>
          <button className="wide" onClick={() => {
            set([0, 0, W, H]);
            edit(-1);
            select(undefined);
          }}>Reset selection</button>
          {extract && boxes.length > 0 && <small>Batch extraction replaces the source on this page and adds more pages if needed. Undo restores the sheet.</small>}
        </div>
        <div className="scan-actions">
          <button className="primary" disabled={extract && full && !region} onClick={finish}>
            <Check />{extract ? 'Extract sticker' : 'Apply crop'}</button>
          {extract && boxes.length > 0 && <button className="wide" disabled={!included} onClick={addAll}>Extract {included} to {format}</button>}
        </div>
        </div>
      </div>
    </div>
  </div>;
}
