import { useState } from 'react';
import { StickerActions, type Anchor } from './StickerActions';
import { ClipboardPaste, Upload } from 'lucide-react';
import { useEditor } from '../editor';
import Surface from '../Surface';
import {snapMove,type Motion} from '../packing';
import {Rulers} from './Rulers';

export function Canvas() {
  const [offset, setOffset] = useState<Motion & {id:string}>();
  const [anchor, show] = useState<Anchor>();
  const {
    showSheet:sheet, moveSelection,
    background,
    rotatedWidth,
    rotatedHeight,
    scale,
    selectedIds,
    modal,
    busy,
    selectedItem,
    items,
    doc, paper,
    browse, clipboard, pasteSticker,
    selectItem,
    rulers,showGuides,snapping,
    choose,
    edit,
    tool,
    radius,
    softness,
    original,
    setError
  } = useEditor();
  function previewMove(raw?:Motion & {id:string},bypass=false) {
    if(!raw){setOffset(undefined);return {dx:0,dy:0}}
    const ids=selectedIds.includes(raw.id)?selectedIds:[raw.id];
    const move=snapping&&!bypass?snapMove(showGuides?doc:{...doc,guides:undefined},ids,raw.dx,raw.dy,scale):raw;
    setOffset({...move,id:raw.id});
    return move;
  }
  return <>
    <div className="board" style={{
      width: Math.ceil((sheet ? paper.width : rotatedWidth) * scale) + 60,
      height: Math.ceil((sheet ? paper.height : rotatedHeight) * scale) + 60
    }}>
      <div style={{position:'relative'}}>
      {sheet && rulers && <Rulers/>}
      <div onPointerDown={e=>{
        if (sheet && e.target===e.currentTarget) {selectItem(''); show(undefined)}
      }} className={sheet ? 'paper' : 'transparent'} style={sheet ? {
        width: paper.width * scale,
        height: paper.height * scale,
        background: background?.mode === 'solid' ? background.color : 'repeating-conic-gradient(#fff 0 25%,#e4e5ef 0 50%) 0/24px 24px'
      } : {}}>
        {sheet && <div className="guide" style={{
          inset: paper.margin * scale
        }} />}
        {sheet && showGuides && doc.guides?.map(({axis,at},n)=>
          <span key={n} aria-hidden="true" className={'print-guide axis-'+axis}
            style={axis==='x'?{left:at*scale}:{top:at*scale}}/>)}
        {sheet && offset?.lineX!==undefined && <span aria-hidden="true" className="snap-line axis-x" style={{left:offset.lineX*scale}}/>}
        {sheet && offset?.lineY!==undefined && <span aria-hidden="true" className="snap-line axis-y" style={{top:offset.lineY*scale}}/>}
        {!items.length && <div className="blank-actions">
          <button className="primary" aria-label="Upload image" title="Upload image" onClick={browse}>
            <Upload />{paper.width*scale>=126 && 'Upload image'}</button>
          {clipboard && <button className="wide" aria-label="Paste copied stickers" title="Paste copied stickers" onClick={pasteSticker}>
            <ClipboardPaste />{paper.width*scale>=100 && 'Paste '+clipboard.length}</button>}
        </div>}
        {(sheet ? items.filter(i=>!i.hidden) : selectedItem ? [selectedItem] : []).map(a =>
          <Surface key={a.id} actions={(expanded, x, y) => {
            if (!selectedIds.includes(a.id)) selectItem(a.id);
            if (tool !== 'Move') choose('Select');
            show({
              id: selectedIds.includes(a.id) && selectedItem ? selectedItem.id : a.id,
              x,
              y,
              expanded
            });
          }} doc={sheet===doc.sheet?doc:{...doc,sheet}} i={a}
          group={selectedIds.length>1 && selectedIds.includes(a.id)}
          offset={offset && offset.id!==a.id && selectedIds.includes(a.id)?offset:undefined}
          previewMove={previewMove} moveSelection={moveSelection}
          marked={selectedIds.includes(a.id)} selected={selectedItem === a} select={additive => {
            selectItem(a.id, additive);
          }} scale={scale} update={v => edit(v, a)} tool={tool} radius={radius} softness={softness} original={original && a === selectedItem} fail={setError} />)}</div>
      </div>
    </div>
    {anchor && !modal && !busy && anchor.id === selectedItem?.id && <StickerActions anchor={anchor} show={show} />}
  </>;
}
