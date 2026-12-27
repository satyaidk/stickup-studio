import {defaultPaper, paperSchema, type Paper, type PdfOptions} from './model';
import { useDraft } from './useDraft';
import { activate, pagesOf, revisePages, type PageAction } from './pages';
import { prepareBatch } from './previews';
import type { Progress } from './components/BatchProgress';
import { createContext, useContext, useRef, useEffect, useState, type ReactNode } from 'react';
import { asset, project, quality, createItem, type Project, type Item, type Design } from './model';
import { alignLayers, type Alignment, arrange, place, fits, paginate, placeCopies, translateSelection } from './packing';
import { request, rememberRegions } from './apiClient';
const initial: Project = {
  id: '',
  version: 1,
  name: 'Untitled project',
  sheet: false,
  ppi: 300,
  items: []
};

export type SavedEntry = {id:string; name:string; revision:number};
export type TrashEntry = SavedEntry & {removed:number};
export type DraftEntry = {id:string; name:string; seq:number; updated:number; pages:number};
export type VersionEntry = {id:number; name:string; archived:number; pages:number};
type Snapshot = {doc: Project; ids: string[]}
type HistoryEntry = {before: Snapshot; after: Snapshot}

function useStudioController() {
  const [doc, setProject] = useState(initial),
    [past, setPast] = useState<HistoryEntry[]>([]),
    [future, setFuture] = useState<HistoryEntry[]>([]);
  const [clipboard, setClipboard] = useState<Item[]>();
  const [focused, setFocused] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 3000);
    return () => clearTimeout(timer);
  }, [copied, clipboard]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [selection, setSelection] = useState<string[]>([]),
    [inspectorOpen,setInspectorOpen] = useState(false),
    [panel, setPanel] = useState('Select'),
    [zoom, setZoom] = useState(1),
    [busy, setBusy] = useState(''),
    [errorMessage, setError] = useState('');
  const [modal, open] = useState(''),
    [list, setProjects] = useState<SavedEntry[]>([]),
    [trash, setTrash] = useState<TrashEntry[]>([]),
    [saved, setSaved] = useState<Project>();
  const revision = useRef(0);
  const [drafts,setDrafts] = useState<DraftEntry[]>([]);
  const [libraryError,setLibraryError] = useState(false);
  const [recovered,setRecovered] = useState<Project>();
  const dirty = doc!==saved && doc!==initial && doc!==recovered && !!doc.id;
  const draft = useDraft(doc,dirty);
  useEffect(()=>{
    let live=true;
    request('drafts').then(r=>r.json()).then(entries=>{
      if (live && Array.isArray(entries)) setDrafts(entries);
    }).catch(()=>{if(live)setLibraryError(true)});
    return ()=>{live=false};
  },[]);
  const [tool, setBrush] = useState<'Move' | 'Erase' | 'Restore' | 'Sample'>('Move'),
    [softness,setSoftness] = useState(0),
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
    editable = items.filter(i=>!i.hidden&&!i.locked),
    activeIds = selection.filter(id => editable.some(item => item.id === id)),
    activeGroups = new Set(editable.filter(i=>i.groupId && activeIds.includes(i.id)).map(i=>i.groupId)),
    validIds = [...editable.filter(i=>i.groupId && activeGroups.has(i.groupId) && !activeIds.includes(i.id)).map(i=>i.id),...activeIds],
    selectedItem = items.find(a => a.id === validIds.at(-1)) ?? (!sheet ? items.at(-1) : undefined),
    selectedIds = validIds.length ? validIds : selectedItem ? [selectedItem.id] : [],
    selectedIndex = selectedItem ? items.indexOf(selectedItem) : -1;
  const showSheet = sheet && (!focused || !selectedItem);
  function selectItem(id: string, additive = false) {
    const target=items.find(i=>i.id===id);
    const ids = additive ? selectedIds.includes(id)
      ? selectedIds.filter(key=>key!==id && !(target?.groupId && items.find(i=>i.id===key)?.groupId===target.groupId))
      : [...selectedIds,id] : id ? [id] : [];
    if (!ids.length || additive || target?.groupId) setFocused(false);
    if (ids.length!==1) setBrush('Move');
    setSelection(ids);
  }
  function selectAll() {
    if (!sheet || !items.length) return;
    setFocused(false);
    setSelection(editable.map(item=>item.id));
    choose('Layers');
  }
  function focusSticker() {
    if (!selectedItem) return;
    if (selectedItem.groupId) return setError('Ungroup in Layers to focus on one sticker.');
    setSelection([selectedItem.id]);
    setFocused(true);
    setZoom(1);
    choose('Select');
  }
  const gap = doc.gap ?? 3;
  const paper = doc.paper ?? defaultPaper;
  const [allSize, setBatchSize] = useState(35);
  const [snapping,setSnapping]=useState(true);
  const [rulers,setRulers]=useState(false);
  const [showGuides,setShowGuides]=useState(true);
  function addGuide(axis:'x'|'y',at:number) {
    const guides=doc.guides??[];
    setShowGuides(true);
    if(guides.some(g=>g.axis===axis && g.at===at))return;
    if(guides.length>=40)return setError('Remove a guide before adding another. Each page holds 40.');
    change({guides:[...guides,{axis,at}]});
  }
  const conflict = sheet && items.some(a => !fits(a, items, gap, paper));
  function layout(next: Item[], spacing = gap, label?: string) {
    if (next.length > 50) {
      setError('Up to 50 stickers fit in one page. Extract a smaller group.');
      return false;
    }
    const packed = arrange(next, spacing, paper);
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
  function changePaper(nextPaper:Paper) {
    if(!paperSchema.safeParse(nextPaper).success)return setError('Check paper dimensions and margin.');
    const pages = pagesOf(doc);
    for (const [index,page] of pages.entries()) {
      if (page.guides?.some(guide=>guide.at>(guide.axis==='x'?nextPaper.width:nextPaper.height))) {
        return setError('Remove guides outside the new paper on page '+(index+1)+' first.');
      }
      const gap=page.gap??3;
      const items = page.items.every(item=>fits(item,page.items,gap,nextPaper))
        ? page.items : arrange(page.items,gap,nextPaper);
      if (!items) return setError('Stickers do not fit the new paper on page '+(index+1)+'. Reduce their size or spacing first.');
      pages[index]={...page,items};
    }
    if(change({...activate({...doc,paper:nextPaper},pages,doc.pageIndex??0),id:doc.id||crypto.randomUUID()}))setZoom(1);
  }
  function split(designs: Item[]) {
    const batch = [...items.slice(0,selectedIndex), ...designs, ...items.slice(selectedIndex+1)];
    const pinned = batch.some(a=>a.groupId || a.locked || a.hidden);
    const packed = pinned ? paginate(designs,gap,items.filter(i=>i!==selectedItem),paper) : paginate(batch, gap, [], paper);
    if (!packed) return setError('A sticker is too large for this paper. Reduce its size first.');
    const pages = pagesOf(doc);
    const index = doc.pageIndex ?? 0;
    pages.splice(index,1,...packed.map(items=>({items,gap,background,guides:doc.guides})));
    const next = activate(doc,pages,index);
    if (!change({items:next.items, sheet:true, otherPages:next.otherPages, pageIndex:index}, [designs[0].id])) return;
    setZoom(1);
    selectItem(designs[0].id);
    choose('Arrange');
    open('');
  }
  function resetPageView(next:Project) {
    setFocused(false);
    selectItem(next.items.at(-1)?.id ?? '');
    setZoom(1);
    choose('Select');
    setInspectorOpen(false);
    open('');
  }
  function goToPage(index:number) {
    if (index === (doc.pageIndex ?? 0) && sheet) {setFocused(false); return}
    const next = activate(doc,pagesOf(doc),index);
    setProject(next);
    // Browsing pages alone does not edit the saved artwork.
    if (doc===saved) setSaved(next);
    if (doc===recovered) setRecovered(next);
    resetPageView(next);
  }
  function managePage(action:PageAction, target = doc.pageIndex ?? 0) {
    const pages = pagesOf(doc);
    if (!pages[target] || (action==='delete' && pages.length===1)) return;
    if (action==='delete' && pages[target].items.length &&
        !window.confirm('Delete page ' + (target+1) + ' and its stickers? You can undo this.')) return;
    const current = doc.pageIndex ?? 0;
    const base = target === current ? doc : activate(doc,pages,target);
    let next = revisePages(base,action);
    if(next===base) return;
    if (action==='delete' && target!==current) {
      next=activate(next,pagesOf(next),current-(target<current ? 1 : 0));
    }
    const {background,gap,guides,otherPages,pageIndex} = next;
    if (!change({sheet:true,items:next.items,background,gap,guides,otherPages,pageIndex}, next.items.slice(-1).map(item=>item.id))) return;
    resetPageView(next);
  }
  function switchSheet() {
    setFocused(false);
    setZoom(1);
    if (sheet) return;
    if (!items.every(a => fits(a, items, gap, paper))) return layout(items);
    const next = {...doc,sheet:true};
    setProject(next);
    if (doc===saved) setSaved(next);
    if (doc===recovered) setRecovered(next);
    setSelection(selectedIds);
  }
  const fit = Math.max(.1, Math.min((space[0] - 74) / (showSheet ? paper.width : 94), (space[1] - 74) / (showSheet ? paper.height : 94)));
  const scale = fit * zoom;
  const cut:NonNullable<Item['cut']> = selectedItem?.cut || {
    visible: false,
    color: '#ff0088'
  };
  const rad = (selectedItem?.angle ?? 0) * Math.PI / 180;
  const borderWidth = selectedItem ? selectedItem.w + 2 * (selectedItem.border + (selectedItem.outline?.width ?? 0)) : 0,
    borderHeight = selectedItem ? selectedItem.h + 2 * (selectedItem.border + (selectedItem.outline?.width ?? 0)) : 0;
  const rotatedWidth = Math.abs(Math.cos(rad)) * borderWidth + Math.abs(Math.sin(rad)) * borderHeight;
  const rotatedHeight = Math.abs(Math.sin(rad)) * borderWidth + Math.abs(Math.cos(rad)) * borderHeight;
  function fitView() {
    setZoom(showSheet || !selectedItem ? 1 : Math.min(12, Math.max(.05, Math.min((space[0] - 80) / rotatedWidth, (space[1] - 80) / rotatedHeight) / fit)));
  }
  const centerW = showSheet ? 0 : rotatedWidth,
    centerH = showSheet ? 0 : rotatedHeight;
  useEffect(() => {
    const el = stage.current;
    if (el) {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
    }
  }, [zoom, showSheet, centerW, centerH, scale]);
  function trace(all = false, includeArtwork = false) {
    if (all ? !items.length : !selectedItem) return;
    run(includeArtwork?'Rendering artwork and cutlines':'Tracing exterior paths', async () => {
      const blob = await (await request('render', {
        ...doc,
        mode: all ? (includeArtwork?'sheetSvg':'sheetCut') : (includeArtwork?'stickerSvg':'cutline'),
        items: all ? items : [selectedItem]
      })).blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = doc.name + (all && doc.otherPages?.length ? '-page-' + ((doc.pageIndex ?? 0)+1) : '') + (includeArtwork?'-artwork.svg':all?'-sheet-cutlines.svg':'-cutline.svg');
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
  function change(p: Partial<Project>, ids = selectedIds) {
    const next = project.safeParse({
      ...doc,
      id: doc.id || crypto.randomUUID(),
      ...p
    });
    if (!next.success) return setError('Check dimensions (1–500 mm), name and layer count (maximum 50).');
    if (new Blob([JSON.stringify(next.data)]).size > 2097152)
      return setError('This change exceeds the 2 MB project limit. Save and start a new project for more pages.');
    const after = {doc:next.data,ids:ids.filter(id=>next.data.items.some(item=>item.id===id))};
    setPast([...past.slice(-59), {before:{doc,ids:selectedIds},after}]);
    setFuture([]);
    setProject(after.doc);
    setSelection(after.ids);
    if (!after.ids.length) setBrush('Move');
    setError('');
    return true;
  }
  function edit(v: Partial<Item>, a = selectedItem) {
    if (!a || a.locked || a.hidden) return;
    const wanted = {
      ...a,
      ...v
    };
    if (a.groupId && (wanted.x!==a.x || wanted.y!==a.y)) {
      const moved=translateSelection(items,items.filter(i=>i.groupId===a.groupId).map(i=>i.id),wanted.x-a.x,wanted.y-a.y,gap,paper);
      if (!moved) return setError('No room to move the group here.');
      return change({items:moved},[a.id]);
    }
    const next = sheet && !a.groupId ? place(wanted, items, gap, true, paper) : wanted;
    if (a.groupId && !fits(wanted,items,gap,paper)) return setError('Ungroup or make room before changing the size.');
    if (!next) return setError('No room for that change. Reduce size or spacing, or arrange the sheet first.');
    change({
      items: items.map(b => b === a ? next : b)
    });
  }
  function restore(snapshot:Snapshot) {
    setProject(snapshot.doc);
    setSelection(snapshot.ids);
    setBrush('Move');
    if (snapshot.doc.pageIndex!==doc.pageIndex || snapshot.doc.sheet!==sheet ||
        !snapshot.ids.length || snapshot.ids.length>1) {
      setFocused(false);
      setZoom(1);
    }
    setError('');
  }
  function undo() {
    const entry = past.at(-1);
    if (!entry) return;
    setFuture([entry,...future]);
    setPast(past.slice(0,-1));
    restore(entry.before);
  }
  function redo() {
    const entry = future[0];
    if (!entry) return;
    setPast([...past,entry]);
    setFuture(future.slice(1));
    restore(entry.after);
  }
  function browse() {
    afterUpload.current = '';
    file.current?.click();
  }
  function choose(p: string) {
    if(p==='Arrange')setFocused(false);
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
    if (p==='Mask' && selectedItem) setSelection([selectedItem.id]);
    setPanel(p);
  }
  function add(a: Item) {
    if (items.length >= 50) return setError('This page has 50 stickers. Add another page.');
    const next = sheet || items.length ? place(a, items, gap, true, paper) : a;
    if (!next) return setError('No free space. Use Arrange to make room first.');
    setZoom(1);
    if (!change({items:[...items,next],sheet:sheet || !!items.length},[a.id])) return;
    setFocused(false);
    choose('Select');
    return true;
  }
  function applyDesign(spec:Design, image:Blob, size:number) {
    const previous=modal==='Edit design'?selectedItem:undefined;
    run('Preparing artwork',async()=>{
      const file=new File([image],'design.png',{type:'image/png'});
      const source=asset.parse(await (await request('assets',file)).json());
      const ratio=size/Math.max(source.w,source.h);
      const artwork={...createItem(source),design:spec,
        w:Math.max(1,source.w*ratio),h:Math.max(1,source.h*ratio)};
      if(!previous) {
        if(add(artwork))open('');
        return;
      }
      const replacement:Item={...previous,...artwork,id:previous.id,x:previous.x,y:previous.y,
        angle:previous.angle,border:previous.border,color:previous.color,smooth:previous.smooth,
        samples:undefined,trim:undefined,feather:undefined,region:undefined,joined:undefined,
        scan:undefined,localMask:undefined,lasso:undefined};
      const placed=sheet?place(replacement,items,gap,true,paper):replacement;
      if(!placed)throw Error('No room for this design. Reduce its size and try again.');
      if(change({items:items.map(i=>i===previous?placed:i)}))open('');
    });
  }
  function selectedArtwork() {
    return items.filter(item=>selectedIds.includes(item.id));
  }
  function copySticker() {
    if (!selectedItem) return;
    setClipboard(selectedArtwork());
    setCopied(true);
  }
  function insertCopies(source:Item[]) {
    if (!source.length) return;
    const groupIds=new Map<string,string>();
    const copies=source.map(item=>{
      if(item.groupId && !groupIds.has(item.groupId)) groupIds.set(item.groupId,crypto.randomUUID());
      return {...item,id:crypto.randomUUID(),groupId:item.groupId && groupIds.get(item.groupId)};
    });
    const next=placeCopies(items,copies,gap,paper);
    if (!next) return setError('The whole selection needs more room. Add a page or reduce the selection.');
    if (!change({items:next,sheet:true},copies.map(item=>item.id))) return;
    setFocused(false);
    choose('Select');
  }
  function pasteSticker() {
    if (!clipboard || busy || modal) return;
    setCopied(false);
    insertCopies(clipboard);
  }
  function duplicate() {
    insertCopies(selectedArtwork());
  }
  function remove() {
    if (!selectedItem) return;
    const remaining=items.filter(item=>!selectedIds.includes(item.id));
    if (change({items:remaining},[])) setFocused(false);
  }
  function moveSelection(dx:number,dy:number) {
    if (!selectedIds.length || (!dx && !dy)) return;
    const next = translateSelection(items,selectedIds,dx,dy,gap,paper);
    if (!next) return setError('Move blocked. Keep the selection inside the margins and clear of other stickers.');
    change({items:next});
  }
  function layer(n: number) {
    const copy = items.slice();
    copy.splice(selectedIndex, 1);
    copy.splice(n, 0, selectedItem!);
    change({
      items: copy
    });
  }
  function toggleLayer(item:Item, field:'hidden'|'locked') {
    const siblings=items.filter(i=>i===item || (item.groupId && i.groupId===item.groupId));
    const next=items.map(i=>siblings.includes(i)?{...i,[field]:!item[field]}:i);
    if (change({items:next},selectedIds.filter(id=>!siblings.some(i=>i.id===id)))) setFocused(false);
  }
  function groupLayers(ungroup=false) {
    if (!sheet || selectedIds.length<2) return;
    const groupId=ungroup?undefined:crypto.randomUUID();
    change({items:items.map(i=>selectedIds.includes(i.id)?{...i,groupId}:i)});
    setFocused(false);
  }
  function align(axis:'x'|'y', mode:Alignment) {
    const next=alignLayers(items,selectedIds,axis,mode,gap,paper);
    if (!next) return setError('Not enough space. Move stickers apart or reduce the gap.');
    if(next.some((i,n)=>i[axis]!==items[n][axis])) change({items:next});
    setFocused(false);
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
  function persist(copy:boolean) {
    run(copy?'Saving a copy':'Saving', async () => {
      const d = copy ? {...doc,id:crypto.randomUUID(),name:copyName(doc.name)}
        : doc.id ? doc : {...doc,id:crypto.randomUUID()};
      const base=!copy && saved?.id===d.id ? revision.current : 0;
      const response=await request('projects?base='+base+'&'+draft.saveParams(),d);
      const result=await response.json();
      revision.current=result.revision;
      draft.reset();
      setProject(d);
      setSaved(d);
      setRecovered(undefined);
      if (copy) {
        setPast([]);
        setFuture([]);
        open('');
      }
    });
  }
  function save() { persist(false); }
  function saveCopy() { persist(true); }
  function copyName(name:string) {
    return name.slice(0,73).replace(/[\uD800-\uDBFF]$/, '').trimEnd()+' (copy)';
  }
  async function refreshProjects() {
    const [projects,removed]=await Promise.all([
      request('projects').then(r=>r.json()),
      request('projects?trash=1').then(r=>r.json())
    ]);
    setProjects(projects);
    setTrash(removed);
  }
  function library() {
    run('Opening', async () => {
      const [recovery]=await Promise.all([
        request('drafts').then(r=>r.json()),
        refreshProjects()
      ]);
      setDrafts(recovery.filter((entry:DraftEntry)=>entry.id!==draft.activeKey()));
      setLibraryError(false);
      open('Open project');
    });
  }
  function trashProject(entry:SavedEntry) {
    if(!window.confirm('Move “'+entry.name+'” to Trash? You can restore it from this library.'))return;
    run('Moving project to Trash',async()=>{
      await request('trash-project?id='+entry.id+'&base='+entry.revision,{});
      if(saved?.id===entry.id)setSaved(undefined);
      await refreshProjects();
    });
  }
  function restoreProject(entry:TrashEntry) {
    run('Restoring project',async()=>{
      await request('restore-project?id='+entry.id+'&base='+entry.revision,{});
      await refreshProjects();
    });
  }
  function discardDraft(entry:DraftEntry) {
    if(!window.confirm('Remove the recovery draft for “'+entry.name+'”? Saved projects and earlier versions will stay available.'))return;
    run('Removing draft',async()=>{
      await request('discard?id='+entry.id+'&seq='+entry.seq,{});
      setDrafts(current=>current.filter(row=>row.id!==entry.id));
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
      a.download = doc.name + (all && doc.otherPages?.length ? '-page-' + ((doc.pageIndex ?? 0)+1) : '') + (all ? '-sheet' : mode === 'fourK' ? '-4K' : mode === 'hd' ? '-HD' : '') + '.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      open('');
    });
  }
  function downloadPdf(all:boolean,pdfOptions?:PdfOptions) {
    if(!all&&!selectedItem)return;
    run('Preparing print PDF', async()=>{
      const response=await request('render',all ? {...doc,mode:'sheetPdf',pdfOptions} :
        {...doc,mode:'singlePdf',items:[selectedItem]});
      const a=document.createElement('a');
      a.href=URL.createObjectURL(await response.blob());
      a.download=doc.name+(all?'-sheets.pdf':'-sticker.pdf');
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),5000);
      open('');
    });
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (busy || e.defaultPrevented) return;
      if (e.key === 'Escape') {
        if(modal) return open('');
        if (focused) setFocused(false);
        else if (sheet) selectItem('');
        choose('Select');
        return;
      }
      if (modal || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.target instanceof Element && e.target.closest('.page-bar')) {
        if (['Delete','Backspace','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key) ||
            ((e.ctrlKey || e.metaKey) && ['c','d','v'].includes(e.key.toLowerCase()))) return;
      }
      if (e.ctrlKey || e.metaKey) {
        const action = ({
          ...(sheet && items.length ? {a:selectAll} : {}),
          ...(sheet && selectedIds.length>1 ? {g:()=>groupLayers(e.shiftKey)} : {}),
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
        moveSelection(e.key==='ArrowLeft' ? -d : e.key==='ArrowRight' ? d : 0,
          e.key==='ArrowUp' ? -d : e.key==='ArrowDown' ? d : 0);
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  const nativePpi = selectedItem ? quality(selectedItem) : 0;
  const warning = items.some(a => quality(a) < ppi);
  function canReplaceProject() {
    return !dirty || window.confirm('Leave “'+doc.name+'”? Your changes will stay in a recovery draft.');
  }
  async function preserveCurrent() {
    if (!await draft.flush()) throw Error('Could not keep a recovery draft. Save the current project before leaving.');
  }
  function loadProject(id: string, source:'projects'|'drafts'|'versions'='projects', version?:number) {
    if (!canReplaceProject()) return;
    run('Loading', async () => {
      await preserveCurrent();
      const response=await request(source+'?id='+id+(version!==undefined?'&version='+version:''));
      const loaded=project.parse(await response.json());
      const d=source==='projects'?loaded:{...loaded,id:crypto.randomUUID(),name:copyName(loaded.name)};
      const scans = new Set<string>();
      for (const source of d.items.filter(item=>item.region)) {
        const id = source.asset.id;
        const scan = source.scan ?? 'legacy';
        const key = id + ':' + scan;
        if (scans.has(key)) continue;
        scans.add(key);
        const {
          boxes,
          paths
        } = await (await request('render', {
          ...d,
          mode: 'detect',
          items: [{...source,scan}]
        })).json();
        rememberRegions(id, boxes, paths, scan);
      }
      setZoom(1);
      setFocused(false);
      selectItem(d.items.at(-1)?.id ?? '');
      draft.reset();
      revision.current=source==='projects'?Number(response.headers.get('X-Revision')):0;
      setProject(d);
      setSaved(source==='projects'?d:undefined);
      setRecovered(source==='projects'?undefined:d);
      setPast([]);
      setFuture([]);
      choose('Select');
      open('');
    });
  }
  function startNew(sheetMode = false) {
    if (!canReplaceProject()) return;
    run('Starting project',async()=>{
      await preserveCurrent();
      draft.reset();
      revision.current=0;
      setRecovered(undefined);
      resetDocument(sheetMode);
    });
  }
  function resetDocument(sheetMode:boolean) {
    setInspectorOpen(false);
    const blank: Project = {
      ...initial,
      sheet: sheetMode,
      name: sheetMode ? 'Untitled sticker sheet' : 'Untitled project'
    };
    setFocused(false);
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
    if (name.trim() && name.trim()!==doc.name) change({name:name.trim()});
  }
  const status = draft.failed ? 'Draft failed' : doc===saved ? 'Saved locally'
    : doc===recovered ? 'Opened copy' : dirty ? draft.status : 'Local project';
  return {
    doc, paper, changePaper, goToPage, managePage, focusSticker, showSheet, moveSelection,
    snapping,setSnapping,rulers,setRulers,showGuides,setShowGuides,addGuide,
    change,
    edit,
    items,
    sheet,
    background,
    ppi,
    selectedItem,
    selectedIndex,
    panel, inspectorOpen, setInspectorOpen,
    choose,
    selectedIds,
    selectItem, selectAll,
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
    softness,setSoftness,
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
    layer, groupLayers, toggleLayer, align, editable,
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
    library, drafts, discardDraft, libraryError, saveCopy, trash, trashProject, restoreProject,
    draftFailed:draft.failed, retryDraft:()=>draft.flush(),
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
    download, downloadPdf,
    browse,
    file,
    upload,applyDesign,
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
