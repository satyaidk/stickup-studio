import { Handles } from './components/Handles'
import { rotation, resize } from './geometry'
import { useEffect, useState, useRef } from 'react';
import { fits } from './packing';
import {defaultPaper,type Item,type Project} from './model';
import {preview as fetchPreview} from './previews'
import { shapes } from './apiClient';
type Tool = 'Move' | 'Erase' | 'Restore' | 'Sample';

export default function Surface({
  doc,
  i,
  scale,
  marked, group, offset, previewMove, moveSelection,
  selected,
  select,
  actions,
  update,
  tool,
  radius,
  softness,
  original,
  fail
}: {
  doc: Project;
  i: Item;
  scale: number;
  marked: boolean;
  group:boolean;
  offset?:{dx:number,dy:number};
  previewMove:(offset?:{id:string,dx:number,dy:number},bypass?:boolean)=>{dx:number,dy:number};
  moveSelection:(dx:number,dy:number)=>void;
  selected: boolean;
  select: (additive?:boolean) => void;
  actions: (expanded:boolean,x:number,y:number)=>void;
  update: (v: Item) => void;
  tool: Tool;
  radius: number;
  softness: number;
  original: boolean;
  fail: (s: string) => void;
}) {
  const [draft, set] = useState<Item>();
  const [cursor,hover] = useState<[number,number]>();
  const drag = useRef<{
    x: number;
    y: number;
    handle: string;
    cx: number;
    cy: number;
  } | null>(null);
  const [preview, show] = useState<{url:string,pad:number}>();
  const {
    x,
    y,
    angle,
    id,
    flipX,
    flipY,
    ...settings
  } = i;
  const key = JSON.stringify(settings);
  const base = '/api/assets?id=' + i.asset.id;
  const [l, t, right, bottom] = i.crop;
  const shape = i.region && shapes.get(i.asset.id + ':' + (i.scan ?? 'legacy') + ':' + i.region);
  const exact = shape && i.region && Math.abs(l * i.asset.w - i.region[0]) < .01 && Math.abs(t * i.asset.h - i.region[1]) < .01 && Math.abs((1 - l - right) * i.asset.w - i.region[2]) < .01 && Math.abs((1 - t - bottom) * i.asset.h - i.region[3]) < .01;
  const refined = !!(i.samples?.length || i.trim || i.feather);
  const fast = exact && !refined && !i.joined?.length && !i.enhance && !i.strokes.length && !i.border && !i.outline?.width && !i.cut?.visible;
  const edited = !fast && (refined || !!i.lasso || !!i.enhance || !!i.region || !!i.cut?.visible || i.remove || i.border || i.outline?.width || i.strokes.length || i.crop.some(Boolean));
  const data = JSON.stringify({
    ...doc, otherPages:undefined, pageIndex:undefined,
    items: [{
      ...i,
      x: 0,
      y: 0,
      angle: 0
    }],
    mode: 'preview'
  });
  const latest = useRef(data);
  useEffect(() => {
    latest.current = data;
  }, [data]);
  useEffect(() => {
    if (!edited) return;
    let stale = false,
      url = '';
    const timer = setTimeout(async () => {
      try {
        const request = JSON.parse(latest.current) as Project;
        const artwork = request.items[0];
        const longest = Math.max(artwork.w,artwork.h) + 2*(artwork.border+(artwork.outline?.width??0));
        const density = 850/longest;
        const offset = artwork.cut?.visible ? artwork.cut.offset??0 : 0;
        const pad = offset ? (Math.ceil(offset*density)+2)/density : 0;
        const blob = await fetchPreview(request);
        if (!stale) {
          url = URL.createObjectURL(blob);
          show({url,pad});
        }
      } catch {
        if (!stale) fail('Preview unavailable. Check Python and image size.');
      }
    }, 150);
    return () => {
      stale = true;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [key, edited, fail]);
  const a = draft || i,
    brush = tool !== 'Move' && selected;
  const width = (a.w + 2 * (a.border + (a.outline?.width ?? 0))) * scale,
    height = (a.h + 2 * (a.border + (a.outline?.width ?? 0))) * scale;
  const sourceW = i.asset.w*(1-l-right), sourceH = i.asset.h*(1-t-bottom);
  const brushSize = Math.max(1,Math.round(radius/100*Math.min(sourceW,sourceH)));
  const inset = (i.border+(i.outline?.width??0))*scale;
  const mirrorX = flipX ? -1 : 1;
  const mirrorY = flipY ? -1 : 1;
  const artStyle:React.CSSProperties = {position:'absolute',inset,overflow:'hidden',pointerEvents:'none'};
  function locate(e:React.PointerEvent):[number,number] {
    const bounds = e.currentTarget.getBoundingClientRect(),
      dx = e.clientX - bounds.left - bounds.width / 2,
      dy = e.clientY - bounds.top - bounds.height / 2;
    const r = -angle * Math.PI / 180,
      c = Math.cos(r),
      s = Math.sin(r),
      [l, t, right, b] = i.crop;
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    return [l + clamp(.5 + mirrorX * (dx * c - dy * s) / scale / i.w) * (1 - l - right), t + clamp(.5 + mirrorY * (dx * s + dy * c) / scale / i.h) * (1 - t - b)];
  }
  function paint(point:[number,number], first: boolean) {
    hover(point);
    if (i.strokes.length>=500) {
      if (first) fail('Brush limit reached. Clear strokes or undo an edit.');
      return;
    }
    set(previous=>{
      const points = first ? [] : previous?.strokes.at(-1)?.points || [];
      if (points.length>=5000) return previous;
      return {
      ...i,
      strokes: [...i.strokes, {
        restore: tool === 'Restore',
        softness:softness/100,
        radius: radius / 100 * Math.min(sourceW,sourceH) / Math.min(i.asset.w, i.asset.h),
        points: [...points, point]
      }]
      };
    });
  }
  return <div role="button" aria-disabled={i.locked} aria-pressed={marked} tabIndex={i.locked?-1:0} aria-label={'Select sticker ' + id.slice(0, 4)} className={'object ' + (selected ? 'selected ' : marked ? 'marked ' : '') + (draft && !group && doc.sheet && !fits(draft, doc.items, doc.gap ?? 3, doc.paper ?? defaultPaper) ? 'blocked' : '')} style={{
    pointerEvents:i.locked?'none':undefined,
    width,
    height,
    left: doc.sheet ? (a.x+(offset?.dx??0)) * scale : '50%',
    top: doc.sheet ? (a.y+(offset?.dy??0)) * scale : '50%',
    transform: 'translate(-50%,-50%) rotate(' + a.angle + 'deg)',
    cursor: brush ? 'crosshair' : doc.sheet ? 'move' : 'default'
  }} onContextMenu={e=>{
    e.preventDefault()
    actions(true,e.clientX,e.clientY)
  }} onKeyDown={e => {
    if (e.key === ' ') {e.preventDefault(); select(e.shiftKey); return}
      if (e.key === 'Enter' || (e.shiftKey&&e.key==='F10')) {
      e.preventDefault()
      const box=e.currentTarget.getBoundingClientRect()
      if(e.key==='Enter'&&e.shiftKey)select(true)
      else actions(e.key==='F10',box.left,box.bottom)
    }
  }} onPointerDown={e => {
    if(e.button!==0 || !e.isPrimary)return
    const additive = e.shiftKey || e.ctrlKey || e.metaKey
    if (additive && !(e.target as HTMLElement).dataset.handle) {
      select(true)
      return
    }
    if (!selected && (!group || tool!=='Move')) {
      select()
      if(tool!=='Move') return
    }
    if (tool==='Sample') {
      if ((i.samples?.length??0)>=12) return fail('Clear a sample before adding another.');
      update({...i,samples:[...(i.samples??[]),locate(e)]});
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    drag.current = {
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
      x: e.clientX,
      y: e.clientY,
      handle: (e.target as HTMLElement).dataset.handle || ''
    };
    if (tool !== 'Move') paint(locate(e), true);
  }} onPointerLeave={()=>hover(undefined)} onPointerMove={e => {
    if(!e.isPrimary)return;
    const d = drag.current;
    if (!d) {
      if(brush && tool!=='Sample') hover(locate(e));
      return;
    }
    if (tool !== 'Move') return paint(locate(e), false);
    const dx = (e.clientX - d.x) / scale,
      dy = (e.clientY - d.y) / scale;
    if (d.handle === 'rotate') {
      const start = Math.atan2(d.y - d.cy, d.x - d.cx);
      const current = Math.atan2(e.clientY - d.cy, e.clientX - d.cx);
      set({ ...i, angle: rotation(angle, current - start, e.shiftKey) });
    } else if (d.handle) {
      set(resize(i, d.handle, dx, dy, doc.sheet));
    } else if (doc.sheet) {
      const delta=previewMove({id,dx,dy},e.altKey);
      set({...i,x:x+delta.dx,y:y+delta.dy});
    }
  }} onPointerCancel={() => {
    drag.current = null;
    previewMove();
    set(undefined);
  }} onPointerUp={e => {
    if(!e.isPrimary)return;
    const start=drag.current
    drag.current = null;
    if(start&&!start.handle&&tool==='Move'&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<4){
      actions(false,e.clientX,e.clientY)
    }else if (draft && group && start && !start.handle && tool==='Move') {
      moveSelection(draft.x-x,draft.y-y);
    }else if (draft) update(draft);
    previewMove();
    set(undefined);
  }}>
    <div style={{position:'absolute',inset:0,pointerEvents:'none',transform:`scale(${mirrorX},${mirrorY})`}}>
      {original ? <div style={artStyle}><img alt="Original crop" draggable={false} src={base} style={{
        position:'absolute',width:100/(1-l-right)+'%',height:100/(1-t-bottom)+'%',
        left:-100*l/(1-l-right)+'%',top:-100*t/(1-t-bottom)+'%'
      }}/></div> : exact && (fast || !preview) ? shape.map((path, n) =>
        <div key={n} style={{
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          clipPath: path,
          pointerEvents: 'none',
          position: 'absolute',
          inset: 0
        }}>
          <img draggable={false} alt="Extracted sticker" src={base} style={{
            position: 'absolute',
            width: 100 / (1 - l - right) + '%',
            height: 100 / (1 - t - bottom) + '%',
            left: -100 * l / (1 - l - right) + '%',
            top: -100 * t / (1 - t - bottom) + '%'
          }} />
        </div>) : <img draggable={false} alt="Sticker artwork" src={!edited ? base : preview?.url || base}
            style={edited && preview?.pad ? {position:'absolute',top:-preview.pad*scale,left:-preview.pad*scale,
              width:width+2*preview.pad*scale,height:height+2*preview.pad*scale,maxWidth:'none'} : undefined} />}
      {brush && tool!=='Sample' && cursor && <svg aria-hidden="true" style={artStyle}
        width={i.w*scale} height={i.h*scale} viewBox={`0 0 ${sourceW} ${sourceH}`} preserveAspectRatio="none">
        {draft && <polyline points={draft.strokes.at(-1)?.points.map(([u,v])=>
          (u-l)*i.asset.w+','+(v-t)*i.asset.h).join(' ')} stroke={tool==='Erase'?'#e33159':'#00896a'}
          fill="none" opacity=".45" strokeWidth={brushSize*2} strokeLinecap="round" strokeLinejoin="round"/>}
        <circle cx={(cursor[0]-l)*i.asset.w} cy={(cursor[1]-t)*i.asset.h} r={brushSize}
          fill="#ffffff33" stroke="#202035" strokeWidth={1.5} vectorEffect="non-scaling-stroke" style={{filter:'drop-shadow(0 0 1px white)'}}/>
      </svg>}
    </div>
    {selected && !group && !brush && <Handles angle={a.angle} compact={!draft || draft.angle === angle}
      below={doc.sheet && i.y * scale < height / 2 + 40} />}
    {draft && (draft.w !== i.w || draft.h !== i.h) &&
      <span className="dimension">{a.w.toFixed(1)} ? {a.h.toFixed(1)} mm</span>}
  </div>;
}
