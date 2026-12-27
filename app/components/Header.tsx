import { useEffect, useRef, useState } from 'react';
import { Sticker, Undo2, Redo2, Download, FolderOpen, Save, CircleHelp, FilePlus2, Grid2X2, ChevronDown } from 'lucide-react';
import { useEditor } from '../editor';

export function Header() {
  const {doc,rename,status,library,save,canUndo,canRedo,undo,redo,open,items,newProject,newSheet}=useEditor();
  const cancel=useRef(false);
  const menu=useRef<HTMLDetailsElement>(null);
  const [draft,setDraft]=useState<string>();
  useEffect(()=>{
    function dismiss(e:PointerEvent){
      if(menu.current?.open && !menu.current.contains(e.target as Node))menu.current.open=false;
    }
    document.addEventListener('pointerdown',dismiss);
    return ()=>document.removeEventListener('pointerdown',dismiss);
  },[]);
  function projectAction(action:()=>void) {
    if(menu.current) {
      menu.current.open=false;
      menu.current.querySelector('summary')?.focus({preventScroll:true});
    }
    action();
  }
  return <header className="studio-header">
    <strong className="studio-brand" aria-label="StickUp Studio">
      <Sticker aria-hidden="true"/><span>StickUp<span className="brand-studio"> Studio</span></span>
    </strong>
    <div className="project-identity">
      <input className="name" aria-label="Project name" title="Rename project" value={draft ?? doc.name} maxLength={80}
        onChange={e=>setDraft(e.target.value)}
        onBlur={()=>{
          if (draft!==undefined && !cancel.current) rename(draft);
          cancel.current=false;
          setDraft(undefined);
        }}
        onKeyDown={e=>{
          if (e.nativeEvent.isComposing) return;
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='s') {
            e.preventDefault();
            e.currentTarget.blur();
            requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('header [data-save]')?.click());
            return;
          }
          if (e.key==='Enter') e.currentTarget.blur();
          if (e.key==='Escape') {
            e.stopPropagation();
            cancel.current=true;
            setDraft(undefined);
            e.currentTarget.blur();
          }
        }}/>
      <small role="status" className="project-status"
        title={status==='Draft saved'?'Recovery draft on this device. Use Save to create a project version.':status}>
        {draft!==undefined ? (!draft.trim()?'Name required':'Editing name') : status}
      </small>
    </div>
    <div className="project-actions" aria-label="Project actions">
      <details ref={menu} className="project-menu" onKeyDown={e=>{
        if(e.key==='Escape'&&menu.current?.open){
          e.stopPropagation();
          menu.current.open=false;
          menu.current.querySelector('summary')?.focus();
        }
      }}>
        <summary aria-label="New project"><FilePlus2 aria-hidden="true"/><span>New</span><ChevronDown aria-hidden="true"/></summary>
        <div className="project-menu-list">
          <button title="New blank project" onClick={()=>projectAction(newProject)}><FilePlus2/>New sticker</button>
          <button title="New A4 project" onClick={()=>projectAction(newSheet)}><Grid2X2/>New sticker sheet</button>
          <button title="Print help" onClick={()=>projectAction(()=>open('Print help'))}><CircleHelp/>Print help</button>
        </div>
      </details>
      <button title="Open project" aria-label="Open project" onClick={library}><FolderOpen/><span>Open</span></button>
      <button data-save title="Save project (Ctrl S)" aria-label="Save project" disabled={!doc.name.trim()} onClick={save}><Save/><span>Save</span></button>
      <div className="history-actions">
        <button title="Undo" aria-label="Undo" disabled={!canUndo} onClick={undo}><Undo2/></button>
        <button title="Redo" aria-label="Redo" disabled={!canRedo} onClick={redo}><Redo2/></button>
      </div>
    </div>
    <button aria-label="Export" className="primary studio-export" disabled={!items.some(i=>!i.hidden)} onClick={()=>open('Export artwork')}>
      <Download/><span>Export</span>
    </button>
  </header>;
}
