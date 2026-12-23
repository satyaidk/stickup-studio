import { useEditor } from '../editor';
import { Header } from './Header';
import { ToolRail } from './ToolRail';
import { Workspace } from './Workspace';
import { Inspector } from './Inspector';
import { Dialogs } from './Dialogs';
import { Feedback } from './Feedback';

export function Studio() {
  const {
    file,
    busy,
    upload
  } = useEditor();
  return <main onDragOver={e => e.preventDefault()} onDrop={e => {
    e.preventDefault();
    if (!busy) upload(e.dataTransfer.files[0]);
  }}>
    <input ref={file} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={e => {
      upload(e.target.files?.[0]);
      e.target.value = '';
    }} />
    <div style={{display:'contents'}} inert={!!busy}>
    <Header />
    <ToolRail />
    <Workspace />
    <Inspector />
    <Dialogs />
    </div>
    <Feedback />
  </main>;
}
