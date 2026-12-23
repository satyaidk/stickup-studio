import { useEditor } from '../editor';

export function ProjectLibrary() {
  const {
    list,
    loadProject,
    newProject
  } = useEditor();
  return <>
    <p>{list.length ? 'Opening replaces unsaved changes.' : 'No saved projects yet.'}</p>
    {list.map(a =>
      <button key={a.id} className="wide" onClick={() => loadProject(a.id)}>{a.name}</button>)}
    <button className="link" onClick={newProject}>New blank project</button>
  </>;
}
