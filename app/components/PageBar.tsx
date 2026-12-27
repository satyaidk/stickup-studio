import {ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Copy, Files, Plus, Trash2} from 'lucide-react'
import {useEffect, useRef, useState} from 'react'
import type {Paper,SheetPage} from '../model'
import {shapes} from '../apiClient'
import {useEditor} from '../editor'
import {pagesOf} from '../pages'

function Thumbnail({page,paper}:{page:SheetPage;paper:Paper}) {
  return <span aria-hidden="true" className="page-preview" style={{
    width:'auto',aspectRatio:paper.width/paper.height,
    backgroundColor:page.background?.mode==='solid'?page.background.color:'#fff'
  }}>
    {page.items.filter(i=>!i.hidden).map(item=>{
      const [l,t,r,b] = item.crop
      const parts = item.region ? [item.region,...(item.joined??[])] : []
      const clips = parts.flatMap(([x,y,w,h])=>{
        const paths = shapes.get(item.asset.id+':'+(item.scan??'legacy')+':'+[x,y,w,h])
        return (paths??[]).map((clipPath,k)=><span key={x+'-'+y+'-'+w+'-'+h+'-'+k} style={{
          clipPath,left:(x/item.asset.w-l)/(1-l-r)*100+'%',top:(y/item.asset.h-t)/(1-t-b)*100+'%',
          width:w/item.asset.w/(1-l-r)*100+'%',height:h/item.asset.h/(1-t-b)*100+'%',
          backgroundImage:'url(/api/assets?id='+item.asset.id+')',
          backgroundSize:item.asset.w/w*100+'% '+item.asset.h/h*100+'%',
          backgroundPosition:(x/(item.asset.w-w||1)*100)+'% '+(y/(item.asset.h-h||1)*100)+'%'
        }}/>)
      })
      return <span key={item.id} style={{
        left:item.x/paper.width*100+'%',top:item.y/paper.height*100+'%',width:item.w/paper.width*100+'%',
        height:item.h/paper.height*100+'%',transform:'translate(-50%,-50%) rotate('+item.angle+'deg)',
        overflow:'hidden',
          clipPath:item.lasso && 'polygon('+item.lasso.map(([x,y])=>(x-l)/(1-l-r)*100+'% '+(y-t)/(1-t-b)*100+'%').join(',')+')',
        backgroundImage:clips.length?undefined:'url(/api/assets?id='+item.asset.id+')',
        backgroundSize:100/(1-l-r)+'% '+100/(1-t-b)+'%',
        backgroundPosition:(l+r ? 100*l/(l+r):0)+'% '+(t+b ? 100*t/(t+b):0)+'%'
      }}>{clips}</span>
    })}
  </span>
}

export function PageBar() {
  const [visible,show] = useState(false)
  const strip = useRef<HTMLDivElement>(null)
  const {doc,paper, managePage, goToPage, open, conflict, selectedItem, selectedIds, nativePpi} = useEditor()
  const index = doc.pageIndex ?? 0
  const count = (doc.otherPages?.length ?? 0)+1
  useEffect(()=>{
    if(visible) strip.current?.querySelector('[aria-current]')?.scrollIntoView({block:'nearest',inline:'nearest'})
  },[visible,index,count])
  return <footer className="page-bar" aria-label="Sheet page controls">
    {visible && <div className="page-film" ref={strip} id="page-thumbnails">
      {pagesOf(doc).map((page,n)=><div key={n} className="page-tile">
        <button className="preview-button" aria-current={n===index?'page':undefined}
          aria-label={'Open page '+(n+1)} onClick={()=>goToPage(n)}
          onKeyDown={e=>{
            if(e.key==='Delete'||e.key==='Backspace'){
              e.preventDefault()
              if(!e.repeat) managePage('delete',n)
            } else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='d'){
              e.preventDefault()
              managePage('duplicate',n)
            } else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
              e.preventDefault()
              const buttons=strip.current?.querySelectorAll<HTMLButtonElement>('.preview-button')
              buttons?.[n+(e.key==='ArrowLeft'?-1:1)]?.focus()
            }
          }}>
          <Thumbnail page={page} paper={paper}/>{n+1}
        </button>
        {count>1&&<button className="tile-delete" title={'Delete page '+(n+1)} onClick={()=>managePage('delete',n)}><Trash2/></button>}
      </div>)}
      <button className="append-page" title="Add page at end" onClick={()=>managePage('add',count-1)}><Plus/></button>
    </div>}
    <div className="page-tools">
    <button title="Show or hide pages" aria-expanded={visible} aria-controls="page-thumbnails" onClick={()=>show(!visible)}>
      <Files/><span>Pages</span>
    </button>
    <button title="Previous page" disabled={!index} onClick={()=>goToPage(index-1)}><ChevronLeft/></button>
    <button title="Manage sheet pages" aria-label={`Manage sheet pages, page ${index+1} of ${count}`} aria-haspopup="dialog" onClick={()=>open('Sheet pages')}>
      <span aria-live="polite">{index+1} / {count}</span>
    </button>
    <button title="Next page" disabled={index===count-1} onClick={()=>goToPage(index+1)}><ChevronRight/></button>
    <button className="add-page" onClick={()=>managePage('add')}><Plus/>Add page</button>
    <button className="page-copy" title="Duplicate page" onClick={()=>managePage('duplicate')}><Copy/></button>
    <button className="delete-page" title="Delete page" disabled={count===1} onClick={()=>managePage('delete')}><Trash2/></button>
    <span className={'page-status'+(conflict?' warning':'')}>
      {conflict ? 'Check spacing in Arrange' : selectedIds.length>1 ? selectedIds.length+' selected' : selectedItem ?
        selectedItem.w.toFixed(1)+' × '+selectedItem.h.toFixed(1)+' mm · '+nativePpi+' PPI' : `${paper.width} × ${paper.height} mm`}
    </span>
    </div>
  </footer>
}

export function PageManager() {
  const {doc,paper, goToPage, managePage, open} = useEditor()
  const pages = pagesOf(doc)
  const current = doc.pageIndex ?? 0
  return <>
    <p>New pages use this page’s background and spacing. Duplicate a page to keep its stickers too.</p>
    <div className="page-list">
      {pages.map((page,index)=>
        <div className="manager-line" key={index}>
          <button className={'wide'+(index===current?' active':'')}
            aria-current={index===current?'page':undefined}
            onClick={()=>index===current ? open('') : goToPage(index)}>
            <Thumbnail page={page} paper={paper}/>
            Page {index+1}
            <small>{page.items.length} {page.items.length===1?'sticker':'stickers'}</small>
          </button>
          <button title={'Duplicate page '+(index+1)} onClick={()=>managePage('duplicate',index)}><Copy/></button>
          <button title={'Delete page '+(index+1)} disabled={pages.length===1} onClick={()=>managePage('delete',index)}><Trash2/></button>
        </div>)}
    </div>
    <strong>Page {current+1}</strong>
    <div className="page-options pair">
      <button className="wide" disabled={!current} onClick={()=>managePage('earlier')}><ArrowUp/>Move up</button>
      <button className="wide" disabled={current===pages.length-1} onClick={()=>managePage('later')}><ArrowDown/>Move down</button>

    </div>
    <button className="primary" onClick={()=>managePage('add')}><Plus/>Add blank page</button>
  </>
}
