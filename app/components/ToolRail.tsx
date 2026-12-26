import { Upload, MousePointer2, Crop, Layers, Blend, ScanLine, Grid2X2, Scissors, Sparkles, Shapes } from 'lucide-react';
import { useEditor } from '../editor';
const tools = [['Select', MousePointer2], ['Upload', Upload], ['Design', Shapes], ['Extract', Scissors], ['Crop', Crop], ['Mask', Blend], ['Enhance', Sparkles], ['Outline', ScanLine], ['Arrange', Grid2X2], ['Layers', Layers]] as const;

export function ToolRail({expanded,toggle}:{expanded:boolean,toggle:(name:string,button:HTMLButtonElement)=>void}) {
  const {
    panel, selectedItem, items, selectedIds, sheet,
    browse,open,
    choose
  } = useEditor();
  return <nav aria-label="Editing tools">{tools.map(([name, Icon]) => {
    const inspector = ['Select','Mask','Outline','Arrange','Layers'].includes(name);
    const needsOne = ['Extract','Crop','Mask'].includes(name) && selectedIds.length>1;
    const needsSelection = !selectedItem && items.length>0 && !['Upload','Design','Layers','Select','Arrange'].includes(name);
    return <button title={needsOne ? 'Select one sticker first' : needsSelection ? 'Select artwork first' : name} key={name} className={panel === name ? 'active' : ''} aria-pressed={inspector ? panel === name : undefined}
      aria-controls={inspector ? 'properties' : undefined}
      data-expanded={inspector && expanded && panel === name}
      disabled={needsOne || needsSelection || (!items.length && inspector && name!=='Select' && !(sheet && name==='Arrange'))}
      onClick={e => {
        if(name==='Upload') return browse();
        if(name==='Design')return open('New design');
        if(inspector) {
          toggle(name,e.currentTarget);
          if(e.detail === 0 && (name!==panel || !expanded)) {
            requestAnimationFrame(()=>document.getElementById('properties')?.focus());
          }
        }
        choose(name);
      }}>
      <Icon />{name}</button>})}</nav>;
}
