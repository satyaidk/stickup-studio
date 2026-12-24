import {useCallback, useEffect, useRef, useState} from 'react'
import type {Project} from './model'

type Result = {doc: Project | null, failed:boolean}
type Session = {
  id:string
  seq:number
  started:number
  last?:Result
  pending?:{doc:Project|null, promise:Promise<boolean>}
}

function session():Session {
  return {id:crypto.randomUUID(),seq:0,started:0}
}

// Each open document gets its own writer. Two tabs editing the same project
// cannot erase one another's crash recovery snapshots.
export function useDraft(doc:Project, dirty:boolean) {
  const writer = useRef<Session | null>(null)
  const [result,setResult] = useState<Result>()
  const target = dirty && doc.id ? doc : null
  const persisted = result?.doc===target && !result.failed
  const failed = result?.doc===target && result.failed
  const flush = useCallback(async (leaving=false) => {
    const current = writer.current ??= session()
    if (current.pending?.doc===target) return current.pending.promise
    if (!current.pending && (current.last?.doc===target && !current.last.failed ||
        !target && !current.seq)) return true
    current.started=0
    setResult(undefined)
    const seq=++current.seq
    const body=JSON.stringify(target ?? {})
    const action=target ? 'drafts' : 'clear'
    const promise=fetch('/api/'+action+'?id='+current.id+'&seq='+seq,{
      method:'POST',body,signal:AbortSignal.timeout(15000),keepalive:leaving && new Blob([body]).size<60000
    }).then(async response=>response.ok && (await response.json()).written===true)
      .catch(()=>false)
      .then(ok=>{
        if (writer.current===current && current.seq===seq) {
          current.pending=undefined
          current.last={doc:target,failed:!ok}
          setResult(current.last)
        }
        return ok
      })
    current.pending={doc:target,promise}
    return promise
  },[target])

  useEffect(()=>{
    const current = writer.current ??= session()
    if(persisted || (!target && !current.seq)) return
    if(!current.started) current.started=Date.now()
    const wait=target ? Math.min(800,Math.max(0,4000-(Date.now()-current.started))) : 0
    const timer=setTimeout(()=>{if(writer.current===current) void flush()},wait)
    const onHide=()=>{ if(document.visibilityState==='hidden') void flush(true) }
    const onLeave=(event:BeforeUnloadEvent)=>{
      if (target && !persisted) {
        void flush(true)
        event.preventDefault()
        event.returnValue=true
      }
    }
    document.addEventListener('visibilitychange',onHide)
    window.addEventListener('beforeunload',onLeave)
    return ()=>{
      clearTimeout(timer)
      document.removeEventListener('visibilitychange',onHide)
      window.removeEventListener('beforeunload',onLeave)
    }
  },[target,flush,persisted])

  function reset() {
    writer.current=session()
    setResult(undefined)
  }
  function saveParams() {
    const current = writer.current ??= session()
    // Manual save retires this writer. Even an in-flight visibility flush
    // cannot overwrite its watermark when the transaction completes.
    return 'draft='+current.id+'&seq='+Number.MAX_SAFE_INTEGER
  }
  return {flush,reset,saveParams,failed,persisted,
    activeKey:()=>writer.current?.id,
    status:failed?'Draft failed':persisted?'Draft saved':'Saving draft'}
}
