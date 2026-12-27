import {useRef,useState} from 'react';
import { Upload, MousePointer2, Crop, Layers, Blend, ScanLine, Grid2X2, Scissors, Sparkles, Shapes, Ellipsis, X } from 'lucide-react';
import { useEditor } from '../editor';

const groups = [
  {title:'Create', tools:[['Upload',Upload],['Design',Shapes]]},
  {title:'Edit', tools:[['Select',MousePointer2],['Crop',Crop],['Mask',Blend],['Outline',ScanLine],['Extract',Scissors],['Enhance',Sparkles]]},
  {title:'Layout', tools:[['Arrange',Grid2X2],['Layers',Layers]]}
] as const;

export function ToolRail({expanded,toggle}:{expanded:boolean;toggle:(name:string,button:HTMLElement)=>void}) {
  const {panel, selectedItem, items, selectedIds, sheet, browse, open, choose}=useEditor();
  const [more,setMore]=useState(false);
  const rail=useRef<HTMLElement>(null);
  const moreButton=useRef<HTMLButtonElement>(null);
  function activateTool(name:string, inspector:boolean, button:HTMLButtonElement, keyboard:boolean) {
    const restore=more&&moreButton.current&&getComputedStyle(moreButton.current).display!=='none'&&button.dataset.dock==='false';
    const trigger=restore?moreButton.current??button:button;
    if(restore)trigger.focus({preventScroll:true});
    setMore(false);
    if(name==='Upload')return browse();
    if(name==='Design')return open('New design');
    if(inspector) {
      toggle(name,trigger);
      if(keyboard && (name!==panel || !expanded)){
        requestAnimationFrame(()=>document.getElementById('properties')?.focus());
      }
    }
    choose(name);
  }

  return <nav ref={rail} className="studio-tools" aria-label="Editing tools" data-more={more} onKeyDown={e=>{
    if(e.key==='Escape'&&more){e.stopPropagation();setMore(false);moreButton.current?.focus();}
  }}>
    {groups.map(({title,tools})=><div className="tool-group" key={title}>
      <span className="tool-group-title">{title}</span>
      {tools.map(([name,Icon])=>{
        const inspector=['Select','Mask','Outline','Arrange','Layers'].includes(name);
        const needsOne=['Extract','Crop','Mask'].includes(name)&&selectedIds.length>1;
        const needsSelection=!selectedItem&&items.length>0&&!['Upload','Design','Layers','Select','Arrange'].includes(name);
        const disabled=needsOne||needsSelection||(!items.length&&inspector&&!(sheet&&(name==='Select'||name==='Arrange')));
        const dock=['Upload','Select','Outline',sheet&&!selectedItem?'Arrange':'Mask'].includes(name);
        return <button type="button" data-dock={dock} key={name} title={name}
          className={inspector && panel===name?'active':''} aria-pressed={inspector?panel===name:undefined}
          aria-controls={inspector?'properties':undefined} aria-expanded={inspector?expanded&&panel===name:undefined}
          data-expanded={inspector&&expanded&&panel===name} disabled={disabled}
          onClick={e=>activateTool(name,inspector,e.currentTarget,e.detail===0)}>
          <Icon aria-hidden="true"/><span>{name==='Select'?'Edit':name==='Mask'?'Background':name==='Outline'?'Border':name}</span>
        </button>;
      })}
    </div>)}
    <button type="button" className="tools-more" ref={moreButton} aria-label={more?'Show fewer tools':'Show all tools'}
      aria-expanded={more} onClick={e=>{
        setMore(!more);
        if(!more&&e.detail===0)requestAnimationFrame(()=>rail.current?.querySelector<HTMLButtonElement>('[data-dock="false"]:enabled')?.focus());
      }}>
      {more?<X aria-hidden="true"/>:<Ellipsis aria-hidden="true"/>}<span>{more?'Less':'More'}</span>
    </button>
  </nav>;
}
