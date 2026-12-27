import {defaultPaper,type Item,type Paper,type SheetPage} from './model.ts';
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
    w: w * c + h * s + 2 * (a.cut?.offset ?? 0),
    h: h * c + w * s + 2 * (a.cut?.offset ?? 0)
  };
}

export function fits(a: Item, others: Item[], gap: number, paper=defaultPaper) {
  const {width,height,margin}=paper;
  const {
    x,
    y,
    w,
    h
  } = bounds(a);
  if (x - w / 2 < margin - epsilon || x + w / 2 > width - margin + epsilon || y - h / 2 < margin - epsilon || y + h / 2 > height - margin + epsilon) return false;
  return others.every(o => {
    if (o.id === a.id) return true;
    const b = bounds(o);
    return Math.abs(x - b.x) + epsilon >= (w + b.w) / 2 + gap || Math.abs(y - b.y) + epsilon >= (h + b.h) / 2 + gap;
  });
}

// Every free rectangle has an edge at a page margin or another item's edge.

export function place(a: Item, items: Item[], gap: number, nearest = true, paper=defaultPaper) {
  const {width,height,margin}=paper;
  const others = items.filter(b => a.id !== b.id);
  if (nearest && fits(a, others, gap, paper)) return a;
  const {
    w,
    h
  } = bounds(a);
  const xs = [margin + w / 2, width - margin - w / 2],
    ys = [margin + h / 2, height - margin - h / 2];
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
    }, others, gap, paper)) {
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

export function arrange(items: Item[], gap: number, paper=defaultPaper) {
  const fixed = (a:Item)=>a.locked || a.hidden || a.groupId;
  const sorted = items.filter(a=>!fixed(a)).sort((a, b) => bounds(b).h - bounds(a).h);
  const packed = items.filter(fixed);
  if (!packed.every(a=>fits(a,packed,gap,paper))) return;
  for (const a of sorted) {
    const next = place(a, packed, gap, false, paper);
    if (!next) return;
    packed.push(next);
  }
  return items.map(a => packed.find(b => b.id === a.id)!);
}

// Preserve the print scale when a batch needs more than one sheet.
export function paginate(items:Item[], gap:number, fixed:Item[] = [], paper=defaultPaper) {
  const pages:Item[][] = [[...fixed]]
  for (const item of items) {
    let current = pages[pages.length-1]
    let positioned = current.length < 50 ? place(item,current,gap,false,paper) : undefined
    if (!positioned) {
      positioned = place(item,[],gap,false,paper)
      if (!positioned) return
      current = []
      pages.push(current)
    }
    current.push(positioned)
  }
  return pages
}

// A multi-selection moves as a rigid set. Reject collisions instead of
// silently moving individual stickers away from their neighbors.
export function translateSelection(items: Item[], ids: string[], dx:number, dy:number, gap:number, paper=defaultPaper) {
  const selected = new Set(ids)
  if (items.some(i=>selected.has(i.id) && (i.locked||i.hidden))) return
  const moved = items.map(item=>selected.has(item.id)
    ? {...item,x:item.x+dx,y:item.y+dy} : item)
  return moved.every(item=>!selected.has(item.id) || fits(item,moved,gap,paper)) ? moved : undefined
}

export function placeCopies(items:Item[], copies:Item[], gap:number, paper=defaultPaper) {
  if (items.length + copies.length > 50) return
  if (!items.length && copies.every(item=>fits(item,copies,gap,paper))) return copies
  if (copies.length>1) {
    // Try one translation for the entire copied arrangement before packing
    // individual copies into the remaining spaces.
    const boxes=copies.map(bounds)
    const left=Math.min(...boxes.map(b=>b.x-b.w/2))
    const right=Math.max(...boxes.map(b=>b.x+b.w/2))
    const top=Math.min(...boxes.map(b=>b.y-b.h/2))
    const bottom=Math.max(...boxes.map(b=>b.y+b.h/2))
    const envelope={...copies[0],x:(left+right)/2,y:(top+bottom)/2,
      w:right-left,h:bottom-top,angle:0,border:0,outline:undefined,cut:undefined}
    const slot=place(envelope,items,gap,true,paper)
    if (slot) return [...items,...copies.map(item=>({...item,
      x:item.x+(slot.x-envelope.x),y:item.y+(slot.y-envelope.y)}))]
  }
  if (copies.some(i=>i.groupId)) return
  const result = [...items]
  for (const item of copies) {
    const next = place({...item,x:item.x+6,y:item.y+6},result,gap,true,paper)
    if (!next) return
    result.push(next)
  }
  return result
}

export type Alignment = 'start'|'center'|'end'|'space'

export function selectionBounds(items:Item[]) {
  const boxes=items.map(bounds)
  const left=Math.min(...boxes.map(b=>b.x-b.w/2))
  const right=Math.max(...boxes.map(b=>b.x+b.w/2))
  const top=Math.min(...boxes.map(b=>b.y-b.h/2))
  const bottom=Math.max(...boxes.map(b=>b.y+b.h/2))
  return {x:(left+right)/2,y:(top+bottom)/2,w:right-left,h:bottom-top}
}

export type Motion={dx:number,dy:number,lineX?:number,lineY?:number}
export function snapMove(page:SheetPage & {paper?:Paper},ids:string[],dx:number,dy:number,scale:number):Motion {
  const moving=page.items.filter(i=>ids.includes(i.id))
  if(!moving.length)return {dx,dy}
  const box=selectionBounds(moving)
  const fixed=page.items.filter(i=>!i.hidden&&!ids.includes(i.id)).map(bounds)
  const gap=page.gap??3
  const paper=page.paper??defaultPaper
  const {width,height,margin}=paper
  function nearest(axis:'x'|'y',delta:number) {
    const size=axis==='x'?'w':'h'
    const limit=axis==='x'?width:height
    const center=box[axis]+delta, half=box[size]/2
    let best:{adjust:number,line:number}|undefined
    function match(anchor:number,line:number) {
      const adjust=line-anchor
      if(Math.abs(adjust)*scale<=5 && (!best || Math.abs(adjust)<Math.abs(best.adjust))) best={adjust,line}
    }
    for(const g of page.guides??[]) if(g.axis===axis) {
      match(center,g.at); match(center-half,g.at); match(center+half,g.at)
    }
    match(center,limit/2); match(center-half,margin); match(center+half,limit-margin)
    for(const other of fixed) {
      const start=other[axis]-other[size]/2,end=other[axis]+other[size]/2
      match(center,other[axis]); match(center-half,start); match(center+half,end)
      match(center-half,end+gap); match(center+half,start-gap)
    }
    return best
  }
  const x=nearest('x',dx),y=nearest('y',dy)
  for(const [a,b] of [[x,y],[x,undefined],[undefined,y]]) {
    if(!a&&!b)continue
    const mx=dx+(a?.adjust??0),my=dy+(b?.adjust??0)
    if(translateSelection(page.items,ids,mx,my,gap,paper))return {dx:mx,dy:my,lineX:a?.line,lineY:b?.line}
  }
  return {dx,dy}
}

// Keep grouped artwork rigid. A single unit aligns to the printable page.
export function alignLayers(items:Item[], ids:string[], axis:'x'|'y', mode:Alignment, gap:number, paper=defaultPaper) {
  const {width,height,margin}=paper;
  const groups = new Map<string,Item[]>()
  const size = axis==='x'?'w':'h'
  for (const item of items) {
    if (!ids.includes(item.id)) continue
    if (item.locked || item.hidden) return
    const key=item.groupId??item.id
    groups.set(key,[...(groups.get(key)??[]),item])
  }
  const units=Array.from(groups.values(),members=>{
    const boxes=members.map(bounds)
    const start=Math.min(...boxes.map(b=>b[axis]-b[size]/2))
    const end=Math.max(...boxes.map(b=>b[axis]+b[size]/2))
    return {members,start,end,length:end-start}
  }).sort((a,b)=>a.start-b.start)
  if (!units.length || (mode==='space' && units.length<3)) return
  const low=units.length===1?margin:units[0].start
  const high=units.length===1?(axis==='x'?width:height)-margin:Math.max(...units.map(u=>u.end))
  const spacing=(high-low-units.reduce((sum,u)=>sum+u.length,0))/Math.max(1,units.length-1)
  if (mode==='space' && spacing<gap-epsilon) return
  const shifts=new Map<string,number>()
  let cursor=low
  for (const unit of units) {
    const delta=mode==='space'?cursor-unit.start:mode==='start'?low-unit.start:
      mode==='end'?high-unit.end:(low+high-unit.start-unit.end)/2
    for(const item of unit.members) shifts.set(item.id,delta)
    cursor+=unit.length+spacing
  }
  const next=items.map(i=>shifts.has(i.id)?{...i,[axis]:i[axis]+shifts.get(i.id)!}:i)
  return next.every(i=>fits(i,next,gap,paper))?next:undefined
}
