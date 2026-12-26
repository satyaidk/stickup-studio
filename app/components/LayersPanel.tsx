import { ArrowUp, ArrowDown, Eye, EyeOff, Lock, LockOpen, Group, Ungroup,
  AlignStartVertical, AlignCenterVertical, AlignEndVertical, AlignStartHorizontal,
  AlignCenterHorizontal, AlignEndHorizontal, Columns3, Rows3 } from 'lucide-react';
import { useEditor } from '../editor';

export function LayersPanel() {
  const {
    items,
    selectedIndex,
    selectedIds,
    selectedItem,
    layer, edit, editable, toggleLayer, groupLayers, align,
    selectItem, selectAll, sheet
  } = useEditor();

  const selected=items.filter(i=>selectedIds.includes(i.id));
  const groups=[...new Set(items.map(i=>i.groupId).filter(Boolean))];
  const units=new Set(selected.map(i=>i.groupId??i.id)).size;
  const grouped=selected.some(i=>i.groupId);
  return <article className="layers-list">
    {selectedItem && selectedIds.length===1 && <label>Layer name
      <input type="text" key={selectedItem.id+selectedItem.layerName} maxLength={60}
        placeholder={'Sticker '+(selectedIndex+1)} defaultValue={selectedItem.layerName}
        onKeyDown={e=>{
          if(e.key==='Enter')e.currentTarget.blur();
          if(e.key==='Escape'){e.stopPropagation();e.currentTarget.value=selectedItem.layerName??'';e.currentTarget.blur()}
        }}
        onBlur={e=>{
          const layerName=e.target.value.trim()||undefined;
          if(layerName!==selectedItem.layerName)edit({layerName});
        }}/>
    </label>}
    {selectedItem && selectedIds.length===1 && <div className="row">
      <button disabled={selectedIndex === items.length - 1} onClick={() => layer(selectedIndex + 1)}>
        <ArrowUp />Forward</button>
      <button disabled={!selectedIndex} onClick={() => layer(selectedIndex - 1)}>
        <ArrowDown />Back</button>
    </div>}
    {sheet && <div className="row">
      <small>{selectedIds.length} of {editable.length} editable</small>
      {selectedIds.length===editable.length && editable.length>0
        ? <button className="link" onClick={()=>selectItem('')}>Clear selection</button>
        : <button className="link" disabled={!editable.length} onClick={selectAll}>Select all</button>}
    </div>}
    {sheet && units>0 && <>
      {selected.length>1 && <div className="row">
        {units>1 && <button title="Ctrl+G" onClick={()=>groupLayers()}><Group/>Group</button>}
        {grouped && <button title="Ctrl+Shift+G" onClick={()=>groupLayers(true)}><Ungroup/>Ungroup</button>}
      </div>}
      <small>Align to {units===1?'page margins':'selection'}</small>
      <div className="layer-align">
        {([
          ['Left','x','start',AlignStartVertical],['Center horizontally','x','center',AlignCenterVertical],
          ['Right','x','end',AlignEndVertical],['Top','y','start',AlignStartHorizontal],
          ['Center vertically','y','center',AlignCenterHorizontal],['Bottom','y','end',AlignEndHorizontal]
        ] as const).map(([label,axis,mode,Icon])=>
          <button key={label} title={label} aria-label={label} onClick={()=>align(axis,mode)}><Icon/></button>)}
      </div>
      {units>=3 && <div className="pair">
        <button title="Equal horizontal gaps" onClick={()=>align('x','space')}><Columns3/>Space X</button>
        <button title="Equal vertical gaps" onClick={()=>align('y','space')}><Rows3/>Space Y</button>
      </div>}
    </>}
    {items.some(i=>i.hidden) && <small>Hidden stickers keep their space and stay out of exports.</small>}
    {items.map((a,n)=>{
      const name=a.layerName||a.design?.text.trim()||a.design?.shape||'Sticker '+(n+1);
      const group=a.groupId?'Group '+(groups.indexOf(a.groupId)+1):'';
      const disabled=a.locked||a.hidden;
      return <div className="layer-choice" key={a.id}>
        <input disabled={disabled} aria-label={'Select '+name} type="checkbox" checked={selectedIds.includes(a.id)} onChange={()=>selectItem(a.id,true)}/>
        <button disabled={disabled} aria-pressed={selectedIds.includes(a.id)} className={'layer-label '+(selectedIds.includes(a.id)?'active':'')}
          onClick={e=>selectItem(a.id,e.shiftKey||e.ctrlKey||e.metaKey)}>
          <span>{name}{group && <small>{group}</small>}</span></button>
        {sheet && <>
          <button title={(a.locked?'Unlock ':'Lock ')+(group||name)} onClick={()=>toggleLayer(a,'locked')}>{a.locked?<Lock/>:<LockOpen/>}</button>
          <button title={(a.hidden?'Show ':'Hide ')+(group||name)} onClick={()=>toggleLayer(a,'hidden')}>{a.hidden?<EyeOff/>:<Eye/>}</button>
        </>}
      </div>
    }).reverse()}</article>;
}
