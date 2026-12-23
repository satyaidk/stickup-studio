import { useEditor } from '../editor';
import { Toolbar } from './Toolbar';
import { Canvas } from './Canvas';
import { StatusBar } from './StatusBar';
import { Welcome } from './Welcome';

export function Workspace() {
  const {
    stage,
    selectedItem,
    sheet
  } = useEditor();
  return <section>
    <Toolbar />
    <div className="stage" ref={stage}>{!selectedItem && !sheet ? <Welcome /> : <Canvas />}</div>
    <StatusBar />
  </section>;
}
