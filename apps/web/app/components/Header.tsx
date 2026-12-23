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
    selectedItem,
    newProject,
    newSheet
  } = useEditor();
  return <header>
    <strong>
      <Sticker />Sticker Studio</strong>
    <input className="name" aria-label="Project name" value={doc.name} onChange={e => rename(e.target.value)} maxLength={80} />
    <small>{status}</small>
    <button title="New blank project" onClick={newProject}>
      <FilePlus2 />
    </button>
    <button title="New A4 sticker sheet" onClick={newSheet}>
      <Grid2X2 />
    </button>
    <button title="Open project" onClick={library}>
      <FolderOpen />
    </button>
    <button title="Save project (Ctrl S)" disabled={!doc.name.trim()} onClick={save}>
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
    <button className="primary" disabled={!selectedItem} onClick={() => open('Export PNG')}>
      <Download />Export</button>
  </header>;
}
