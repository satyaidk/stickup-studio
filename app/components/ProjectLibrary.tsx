import {useState} from 'react';
import {Copy, FileClock, FolderOpen, History, Trash2} from 'lucide-react';
import {request} from '../apiClient';
import {useEditor, type SavedEntry, type VersionEntry} from '../editor';

const time = (timestamp:number) => new Date(timestamp).toLocaleString(undefined,{
  dateStyle:'medium',timeStyle:'short'
});
const pageCount = (n:number)=> n===1?'1 page':n+' pages';

function SavedProject(entry:SavedEntry) {
  const {id,name}=entry;
  const {loadProject,trashProject}=useEditor();
  const [versions,setVersions]=useState<VersionEntry[]>();
  const [waiting,setWaiting]=useState(false);
  const [failed,setFailed]=useState(false);
  async function toggleHistory() {
    if(versions){setVersions(undefined);return}
    setWaiting(true);
    setFailed(false);
    try {
      setVersions(await (await request('versions?id='+id)).json());
    } catch {
      setFailed(true);
    } finally {
      setWaiting(false);
    }
  }
  return <div className="library-entry">
    <div className="library-row">
      <button className="library-open" onClick={()=>loadProject(id)}>
        <FolderOpen/><span>{name}</span>
      </button>
      <button disabled={waiting} aria-expanded={!!versions} aria-label={'Version history for '+name}
        className="link" onClick={toggleHistory}><History/>{waiting?'Loading…':'History'}</button>
      <button className="warning" title={'Move '+name+' to Trash'} onClick={()=>trashProject(entry)}><Trash2/></button>
    </div>
    {failed && <small role="alert">Could not load history. Try again.</small>}
    {versions && <div className="version-list">
      <small>{versions.length?'Earlier saves open as independent copies.':'No earlier saves for this project.'}</small>
      {versions.map(v=><button key={v.id} className="library-open" onClick={()=>loadProject(id,'versions',v.id)}>
        <Copy/><span>{v.name}<small>Archived {time(v.archived)} · {pageCount(v.pages)}</small></span>
      </button>)}
    </div>}
  </div>
}

export function ProjectLibrary() {
  const {doc,list,drafts,discardDraft,loadProject,newProject,saveCopy,trash,restoreProject}=useEditor();
  return <div className="project-library">
    {!!drafts.length && <>
      <h3>Recovery drafts</h3>
      <p>Open a draft as a copy. Your saved project stays unchanged.</p>
      {drafts.map(d=><div className="library-entry library-row" key={d.id}>
        <button className="library-open" onClick={()=>loadProject(d.id,'drafts')}>
          <FileClock/><span>{d.name}<small>{time(d.updated)} · {pageCount(d.pages)}</small></span>
        </button>
        <button className="warning" title={'Remove draft for '+d.name} onClick={()=>discardDraft(d)}><Trash2/></button>
      </div>)}
    </>}
    <h3>Saved on this device</h3>
    {!list.length && <p>No projects saved yet. Use Save in the top bar to keep a version here.</p>}
    {list.map(a=><SavedProject key={a.id} {...a}/>)}
    {!!trash.length && <details>
      <summary>Trash ({trash.length})</summary>
      {trash.map(entry=><div className="library-entry library-row" key={entry.id}>
        <span>{entry.name}<small> · {time(entry.removed)}</small></span>
        <button className="link" aria-label={'Restore '+entry.name} onClick={()=>restoreProject(entry)}>Restore</button>
      </div>)}
    </details>}
    <div className="library-actions">
      <button className="link" onClick={newProject}>New project</button>
      {!!doc.id && <button className="wide" title="Save the open project under a new name and switch to the copy" onClick={saveCopy}>
        <Copy/>Save a copy</button>}
    </div>
  </div>;
}
