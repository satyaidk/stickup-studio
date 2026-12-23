import { prepareBatch } from './previews';
import type { Progress } from './components/BatchProgress';
import { toggleSelection } from './scope';
import { createContext, useContext, useRef, useEffect, useState, type ReactNode } from 'react';
import { asset, project, quality, createItem, type Project, type Item } from './model';
import { arrange, place, fits } from './packing';
import { request, rememberRegions } from './apiClient';
const initial: Project = {
  id: '',
  version: 1,
  name: 'Untitled project',
  sheet: false,
  ppi: 300,
  items: []
};

function useStudioController() {
  const [doc, setProject] = useState(initial),
    [past, setPast] = useState<Project[]>([]),
    [future, setFuture] = useState<Project[]>([]);
  const [clipboard, setClipboard] = useState<Item>();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 3000);
    return () => clearTimeout(timer);
  }, [copied, clipboard]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [selection, setSelection] = useState<string[]>([]),
    [panel, setPanel] = useState('Select'),
    [zoom, setZoom] = useState(1),
    [busy, setBusy] = useState(''),
    [errorMessage, setError] = useState('');
  const [modal, open] = useState(''),
    [list, setProjects] = useState<{
      id: string;
      name: string;
    }[]>([]),
    [saved, setSaved] = useState<Project>();
  const [tool, setBrush] = useState<'Move' | 'Erase' | 'Restore'>('Move'),
    [radius, setRadius] = useState(4),
    [original, setOriginal] = useState(false);
  const [space, setViewport] = useState([700, 650]),
    [unit, setUnits] = useState(1);
  const afterUpload = useRef('');
  const file = useRef<HTMLInputElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const {
    items,
    sheet,
    background,
    ppi
  } = doc,
    validIds = selection.filter(id => items.some(item => item.id === id)),
    selectedItem = items.find(a => a.id === validIds.at(-1)) || items.at(-1),
    selectedIds = validIds.length ? validIds : selectedItem ? [selectedItem.id] : [],
    selectedIndex = selectedItem ? items.indexOf(selectedItem) : -1;
  function selectItem(id: string, additive = false) {
    setSelection(additive ? toggleSelection(selectedIds, id) : id ? [id] : []);
  }
  const gap = doc.gap ?? 3;
  const [allSize, setBatchSize] = useState(35);
  const conflict = sheet && items.some(a => !fits(a, items, gap));
  function layout(next: Item[], spacing = gap, label?: string) {
    if (next.length > 50) {
      setError('Up to 50 stickers fit in one project. Extract a smaller group.');
      return false;
    }
    const packed = arrange(next, spacing);
    if (!packed) {
      setError('No free layout found. Reduce sticker size or spacing and try again.');
      return false;
    }
    const patch = {
      sheet: true,
      items: packed,
      gap: spacing
    };
    if (label) applyBatch(patch, label); else change(patch);
    setZoom(1);
    return true;
  }
  function split(designs: Item[]) {
    if (!layout([...items.slice(0, selectedIndex), ...designs, ...items.slice(selectedIndex + 1)])) return;
    selectItem(designs[0].id);
    choose('Arrange');
    open('');
  }
  function switchSheet() {
    if (items.every(a => fits(a, items, gap))) change({
      sheet: true
    }); else layout(items);
  }
  const fit = Math.max(.1, Math.min((space[0] - 74) / (sheet ? 210 : 94), (space[1] - 74) / (sheet ? 297 : 94)));
  const scale = fit * zoom;
  const cut = selectedItem?.cut || {
    visible: false,
    color: '#ff0088'
  };
  const rad = (selectedItem?.angle ?? 0) * Math.PI / 180;
  const borderWidth = selectedItem ? selectedItem.w + 2 * (selectedItem.border + (selectedItem.outline?.width ?? 0)) : 0,
    borderHeight = selectedItem ? selectedItem.h + 2 * (selectedItem.border + (selectedItem.outline?.width ?? 0)) : 0;
  const rotatedWidth = Math.abs(Math.cos(rad)) * borderWidth + Math.abs(Math.sin(rad)) * borderHeight;
  const rotatedHeight = Math.abs(Math.sin(rad)) * borderWidth + Math.abs(Math.cos(rad)) * borderHeight;
  function fitView() {
    setZoom(sheet || !selectedItem ? 1 : Math.min(12, Math.max(.05, Math.min((space[0] - 80) / rotatedWidth, (space[1] - 80) / rotatedHeight) / fit)));
  }
  const centerW = sheet ? 0 : rotatedWidth,
    centerH = sheet ? 0 : rotatedHeight;
  useEffect(() => {
    const el = stage.current;
    if (el) {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
    }
  }, [zoom, sheet, centerW, centerH]);
  function trace(all = false) {
    if (!selectedItem) return;
    run('Tracing exterior paths', async () => {
      const blob = await (await request('render', {
        ...doc,
        mode: all ? 'sheetCut' : 'cutline',
        items: all ? items : [selectedItem]
      })).blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = doc.name + (all ? '-A4-cutlines.svg' : '-cutline.svg');
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    });
  }
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setViewport([e.contentRect.width, e.contentRect.height]));
    o.observe(stage.current!);
    return () => o.disconnect();
  }, []);
  function applyBatch(patch: Partial<Project> & {
    items: Item[];
  }, label: string) {
    if (busy) return;
    const parsed = project.safeParse({
      ...doc,
      ...patch
    });
    if (!parsed.success) return setError('Check sticker sizes and settings.');
    const targets = parsed.data.items.filter((item, index) => {
      const previous = items[index];
      return !previous || JSON.stringify(previous) !== JSON.stringify(item);
    });
    if (!targets.length) return;
    const total = targets.length;
    setProgress({
      completed: 0,
      total
    });
    void run(label, async () => {
      try {
        await prepareBatch(parsed.data, targets, completed => setProgress({
          completed,
          total
        }));
        change(patch);
        await new Promise(resolve => setTimeout(resolve, 420));
      } finally {
        setProgress(null);
      }
    });
  }
  function change(p: Partial<Project>) {
    const next = project.safeParse({
      ...doc,
      id: doc.id || crypto.randomUUID(),
      ...p
    });
    if (!next.success) return setError('Check dimensions (1–500 mm), name and layer count (maximum 50).');
    setPast([...past.slice(-59), doc]);
    setFuture([]);
    setProject(next.data);
    setError('');
  }
  function edit(v: Partial<Item>, a = selectedItem) {
    if (!a) return;
    const wanted = {
      ...a,
      ...v
    };
    const next = sheet ? place(wanted, items, gap) : wanted;
    if (!next) return setError('No room for that change. Reduce size or spacing, or arrange the sheet first.');
    change({
      items: items.map(b => b === a ? next : b)
    });
  }
  function undo() {
    if (past.length) {
      setFuture([doc, ...future]);
      setProject(past.at(-1)!);
      setPast(past.slice(0, -1));
    }
  }
  function redo() {
    if (future.length) {
      setPast([...past, doc]);
      setProject(future[0]);
      setFuture(future.slice(1));
    }
  }
  function browse() {
    afterUpload.current = '';
    file.current?.click();
  }
  function choose(p: string) {
    setBrush('Move');
    setOriginal(false);
    if (p === 'Extract' || p === 'Crop' || p === 'Enhance') {
      if (selectedItem) open(p); else {
        afterUpload.current = p;
        file.current?.click();
      }
      ;
      return;
    }
    setPanel(p);
  }
  function add(a: Item) {
    if (items.length >= 50) return setError('This project already has 50 stickers.');
    const next = sheet || items.length ? place(a, items, gap) : a;
    if (!next) return setError('No free space. Use Arrange to make room first.');
    setZoom(1);
    change({
      items: [...items, next],
      sheet: sheet || !!items.length
    });
    selectItem(a.id);
    choose('Select');
  }
  function copySticker() {
    if (!selectedItem) return;
    setClipboard({
      ...selectedItem
    });
    setCopied(true);
  }
  function pasteSticker() {
    if (!clipboard || busy || modal) return;
    setCopied(false);
    add({
      ...clipboard,
      id: crypto.randomUUID(),
      x: clipboard.x + 6,
      y: clipboard.y + 6
    });
  }
  function duplicate() {
    if (selectedItem) add({
      ...selectedItem,
      id: crypto.randomUUID(),
      x: selectedItem.x + 6,
      y: selectedItem.y + 6
    });
  }
  function remove() {
    if (selectedItem) change({
      items: items.filter(a => a !== selectedItem)
    });
  }
  function layer(n: number) {
    const copy = items.slice();
    copy.splice(selectedIndex, 1);
    copy.splice(n, 0, selectedItem!);
    change({
      items: copy
    });
  }
  async function run(label: string, task: () => Promise<void>) {
    setBusy(label);
    setError('');
    try {
      await task();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Try again');
    } finally {
      setBusy('');
    }
  }
  function upload(f?: File) {
    if (f) run('Importing image', async () => {
      if (f.size > 10485760) throw Error('Choose an image under 10 MB');
      const action = afterUpload.current;
      afterUpload.current = '';
      add(createItem(asset.parse(await (await request('assets', f)).json())));
      if (action) open(action);
    });
  }
  function save() {
    run('Saving', async () => {
      const d = {
        ...doc,
        id: doc.id || crypto.randomUUID()
      };
      await request('projects', d);
      setProject(d);
      setSaved(d);
    });
  }
  function library() {
    run('Opening', async () => {
      setProjects(await (await request('projects')).json());
      open('Open project');
    });
  }
  function download(all: boolean, mode = 'single') {
    run('Rendering PNG', async () => {
      const blob = await (await request('render', {
        ...doc,
        mode: all ? 'sheet' : mode,
        items: all ? items : [selectedItem]
      })).blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = doc.name + (all ? '-A4' : mode === 'fourK' ? '-4K' : mode === 'hd' ? '-HD' : '') + '.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      open('');
    });
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        open('');
        choose('Select');
      }
      if (busy || modal || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.ctrlKey || e.metaKey) {
        const action = ({
          z: e.shiftKey ? redo : undo,
          y: redo,
          d: duplicate,
          ...(selectedItem && !window.getSelection()?.toString() ? {
            c: copySticker
          } : {}),
          ...(clipboard ? {
            v: pasteSticker
          } : {}),
          s: save
        } as Record<string, () => void>)[e.key.toLowerCase()];
        if (action) {
          e.preventDefault();
          action();
        }
      } else if (e.key === 'Delete') remove(); else if (sheet && selectedItem && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        const d = e.shiftKey ? 5 : 1;
        edit({
          x: selectedItem.x + (e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0),
          y: selectedItem.y + (e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0)
        });
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  const nativePpi = selectedItem ? quality(selectedItem) : 0;
  const warning = items.some(a => quality(a) < ppi);
  function loadProject(id: string) {
    run('Loading', async () => {
      const d = project.parse(await (await request('projects?id=' + id)).json());
      for (const id of new Set(d.items.filter(a => a.region).map(a => a.asset.id))) {
        const source = d.items.find(a => a.asset.id === id);
        const {
          boxes,
          paths
        } = await (await request('render', {
          ...d,
          mode: 'detect',
          items: [source]
        })).json();
        rememberRegions(id, boxes, paths);
      }
      setZoom(1);
      selectItem('');
      setProject(d);
      setSaved(d);
      setPast([]);
      setFuture([]);
      choose('Select');
      open('');
    });
  }
  function startNew(sheetMode = false) {
    const blank: Project = {
      ...initial,
      sheet: sheetMode,
      name: sheetMode ? 'Untitled sticker sheet' : 'Untitled project'
    };
    setProject(blank);
    setSaved(undefined);
    setPast([]);
    setFuture([]);
    selectItem('');
    setZoom(1);
    choose('Select');
    open('');
  }
  function newProject() {
    startNew(false);
  }
  function newSheet() {
    startNew(true);
  }
  function rename(name: string) {
    setProject({
      ...doc,
      name
    });
  }
  const status = doc === saved ? 'Saved locally' : doc === initial ? 'Local project' : 'Unsaved';
  return {
    doc,
    change,
    edit,
    items,
    sheet,
    background,
    ppi,
    selectedItem,
    selectedIndex,
    panel,
    choose,
    selectedIds,
    selectItem,
    zoom,
    setZoom,
    fitView,
    stage,
    scale,
    conflict,
    rotatedWidth,
    rotatedHeight,
    borderWidth,
    borderHeight,
    cut,
    tool,
    setBrush,
    radius,
    setRadius,
    original,
    setOriginal,
    unit,
    setUnits,
    nativePpi,
    warning,
    allSize,
    setBatchSize,
    gap,
    layout,
    split,
    layer,
    duplicate,
    clipboard,
    copied,
    copySticker,
    pasteSticker,
    remove,
    modal,
    open,
    list,
    loadProject,
    newProject,
    newSheet,
    library,
    save,
    rename,
    status,
    undo,
    redo,
    canUndo: !!past.length,
    canRedo: !!future.length,
    busy,
    applyBatch,
    progress,
    errorMessage,
    setError,
    trace,
    download,
    browse,
    file,
    upload,
    switchSheet
  };
}
const Context = createContext<ReturnType<typeof useStudioController> | null>(null);

export function EditorProvider({
  children
}: {
  children: ReactNode;
}) {
  const editor = useStudioController();
  return <Context.Provider value={editor}>{children}</Context.Provider>;
}

export function useEditor() {
  const editor = useContext(Context);
  if (!editor) throw Error('EditorProvider is required');
  return editor;
}
