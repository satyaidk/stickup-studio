import { useRef, useState } from 'react';
import { Sticker, Undo2, Redo2, Download, FolderOpen, Save, CircleHelp, FilePlus2, Grid2X2 } from 'lucide-react';
import { useEditor } from '../editor';

export function Header() {
  const {
    doc,
    rename,
    status,
    library,
    save,
    canUndo,
    canRedo,
    undo,
    redo,
    open,
    items,
    newProject,
    newSheet
  } = useEditor();
  const cancel=useRef(false);
  const [draft, setDraft] = useState<string>();
  return <header>
    <strong>
      <Sticker /><span>Sticker Studio</span></strong>
    <input className="name" aria-label="Project name" value={draft ?? doc.name} maxLength={80}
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
      }} />
    <small role="status" title={status==='Draft saved'?'Recovery draft on this device. Use Save to create a project version.':status}>
      {draft!==undefined ? (!draft.trim()?'Name required':'Editing name') : status}
    </small>
    <button title="New blank project" onClick={newProject}>
      <FilePlus2 />
    </button>
    <button title="New A4 project" onClick={newSheet}>
      <Grid2X2 />
    </button>
    <button title="Open project" onClick={library}>
      <FolderOpen />
    </button>
    <button data-save title="Save project (Ctrl S)" disabled={!doc.name.trim()} onClick={save}>
      <Save />
    </button>
    <span className="divider" />
    <button title="Undo" disabled={!canUndo} onClick={undo}>
      <Undo2 />
    </button>
    <button title="Redo" disabled={!canRedo} onClick={redo}>
      <Redo2 />
    </button>
    <button className="ml-auto" title="Print help" onClick={() => open('Print help')}>
      <CircleHelp />
    </button>
    <button aria-label="Export" className="primary" disabled={!items.some(i=>!i.hidden)} onClick={() => open('Export artwork')}>
      <Download /><span>Export</span></button>
  </header>;
}
