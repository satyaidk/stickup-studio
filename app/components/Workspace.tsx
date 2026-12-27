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
  const starting=!selectedItem&&!sheet;
  return <section className="workspace" aria-label="Sticker workspace">
    {!starting && <Toolbar />}
    <div className="stage" ref={stage}>{starting ? <Welcome /> : <Canvas />}</div>
    {!starting && (sheet ? <PageBar /> : <StatusBar />)}
  </section>;
}
