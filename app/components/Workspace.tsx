import { useEditor } from '../editor';
import { PageBar } from './PageBar';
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
  return <section className="workspace" aria-label="Sticker workspace">
    <Toolbar />
    <div className="stage" ref={stage}>{!selectedItem && !sheet ? <Welcome /> : <Canvas />}</div>
    {sheet ? <PageBar /> : <StatusBar />}
  </section>;
}
