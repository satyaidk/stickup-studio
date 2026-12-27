import { useEffect, useRef, useState } from 'react';
import { useEditor } from '../editor';
import { Header } from './Header';
import { ToolRail } from './ToolRail';
import { Workspace } from './Workspace';
import { Inspector } from './Inspector';
import { Dialogs } from './Dialogs';
import { Feedback } from './Feedback';

export function Studio() {
  const {
    modal, panel, file, selectedItem, sheet, inspectorOpen:expanded, setInspectorOpen:expand,
    busy,
    upload
  } = useEditor();
  useEffect(() => {
    document.getElementById('properties')?.scrollTo(0,0);
  }, [expanded,panel]);
  const [dragging, drag] = useState(false);
  const controls = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!modal) return;
    const dialog = document.querySelector<HTMLElement>('[role=dialog]');
    if (!dialog) return;
    const previous = modal==='Open project'
      ? controls.current?.querySelector('[title="Open project"]')
      : document.activeElement;
    const background = controls.current;
    if (background) background.inert = true;
    dialog.setAttribute('aria-modal', 'true');
    dialog.tabIndex = -1;
    (dialog.querySelector<HTMLElement>('[data-initial-focus=true]') ?? dialog).focus({preventScroll:true});
    function cycle(e: KeyboardEvent) {
      if (e.key !== 'Tab' || !dialog) return;
      const targets = Array.from(dialog.querySelectorAll<HTMLElement>('button,input,textarea,select,summary,[tabindex="0"]'))
        .filter(el => !el.matches(':disabled,details:not([open]) button') && el.getClientRects().length);
      const first = targets[0], last = targets.at(-1);
      if (!first || !last) return;
      if (document.activeElement === dialog || document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    }
    document.addEventListener('keydown', cycle);
    return () => {
      document.removeEventListener('keydown', cycle);
      if (background) background.inert = false;
      if (previous instanceof HTMLElement && previous.isConnected && previous.getClientRects().length && previous !== document.body) {
        previous.focus({preventScroll:true});
      } else {
        background?.querySelector<HTMLElement>('.object.selected')?.focus({preventScroll:true});
      }
    };
  }, [modal]);
  function closePanel() {
    expand(false);
    trigger.current?.focus({preventScroll:true});
  }
  return <main className={expanded ? 'panel-open' : ''} data-drag={dragging} data-start={!selectedItem&&!sheet}
    onKeyDown={e => {if(e.key==='Escape' && expanded && !modal) closePanel()}}
    onDragEnter={e => {if(!modal && !busy && e.dataTransfer.types.includes('Files')) drag(true)}}
    onDragLeave={e => {if(!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) drag(false)}}
    onDragOver={e => e.preventDefault()} onDrop={e => {
    e.preventDefault();
    drag(false);
    if (!busy && !modal) upload(e.dataTransfer.files[0]);
  }}>
    <input ref={file} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={e => {
      upload(e.target.files?.[0]);
      e.target.value = '';
    }} />
    <div style={{display:'contents'}} inert={!!busy}>
    <div ref={controls} style={{display:"contents"}}>
    <Header />
    <ToolRail expanded={expanded} toggle={(name,button)=>{
      trigger.current = button;
      const compact=matchMedia('(max-width:850px), (max-height:560px)').matches;
      expand(!compact || name !== panel || !expanded);
    }} />
    <Workspace />
    <Inspector close={closePanel} />
    </div>
    <Dialogs />
    </div>
    <Feedback />
  </main>;
}
