import {useEffect,useLayoutEffect,useRef} from 'react'
import {Copy,ClipboardPaste,CopyPlus,Trash2,Scaling,Crop,ScanLine,Sparkles,RotateCw,ArrowUp,ArrowDown,Ellipsis,Download} from 'lucide-react'
import {useEditor} from '../editor'
import './sticker-actions.css'

export type Anchor={id:string,x:number,y:number,expanded:boolean}

export function StickerActions({anchor,show}:{anchor:Anchor,show:(value?:Anchor)=>void}){
  const {selectedItem,selectedIds,selectedIndex,items,stage,duplicate,remove,copySticker,pasteSticker,clipboard,
         open,edit,choose,layer,modal,busy,tool,setInspectorOpen}=useEditor()
  const ref=useRef<HTMLDivElement>(null)
  const expanded=anchor.expanded
  const active=selectedItem?.id===anchor.id&&!busy&&!modal&&tool==='Move'

  useLayoutEffect(()=>{
    if(!active)return
    const node=ref.current
    const viewport=stage.current
    const object=viewport?.querySelector('.object.selected')
    if(!node||!viewport||!object)return
    function position(){
      if(!node||!viewport||!object)return
      const rect=object.getBoundingClientRect()
      const view=viewport.getBoundingClientRect()
      const {offsetWidth:w,offsetHeight:h}=node
      const left=expanded?anchor.x:rect.left+(rect.width-w)/2
      const top=expanded?anchor.y:rect.top-h-42>=view.top?rect.top-h-42:rect.bottom+42
      node.style.left=Math.max(8,Math.min(left,window.innerWidth-w-8))+'px'
      node.style.top=Math.max(8,Math.min(top,window.innerHeight-h-8))+'px'
    }
    position()
    if(expanded)node.querySelector('button')?.focus({preventScroll:true})
    window.addEventListener('resize',position)
    return ()=>window.removeEventListener('resize',position)
  },[anchor,expanded,stage,active,selectedItem])

  useEffect(()=>{
    function outside(e:Event){
      if(!ref.current?.contains(e.target as Node))show(undefined)
    }
    function key(e:KeyboardEvent){
      if(e.key==='Escape')show(undefined)
      if(!expanded||!['ArrowUp','ArrowDown'].includes(e.key))return
      const buttons=Array.from(ref.current?.querySelectorAll('button:not(:disabled)')??[]) as HTMLButtonElement[]
      if(!buttons.length)return
      const index=buttons.indexOf(document.activeElement as HTMLButtonElement)
      buttons[(index+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus()
      e.preventDefault()
    }
    document.addEventListener('pointerdown',outside,true)
    document.addEventListener('scroll',outside,true)
    window.addEventListener('keydown',key,true)
    return ()=>{
      document.removeEventListener('pointerdown',outside,true)
      document.removeEventListener('scroll',outside,true)
      window.removeEventListener('keydown',key,true)
    }
  },[expanded,show])

  if(!active||!selectedItem)return null
  const actions=[
    {title:'Custom size',Icon:Scaling,run:()=>open('Custom size')},
    {title:'Copy',Icon:Copy,run:copySticker,shortcut:'Ctrl+C'},
    {title:'Paste',Icon:ClipboardPaste,run:pasteSticker,shortcut:'Ctrl+V',disabled:!clipboard,extra:true},
    {title:'Duplicate',Icon:CopyPlus,run:duplicate,shortcut:'Ctrl+D'},
    {title:'Crop',Icon:Crop,run:()=>choose('Crop')},
    {title:'Border and outline',Icon:ScanLine,run:()=>{choose('Outline');setInspectorOpen(true)},extra:true},
    {title:'Enhance',Icon:Sparkles,run:()=>choose('Enhance'),extra:true},
    {title:'Rotate 90°',Icon:RotateCw,run:()=>edit({angle:(selectedItem.angle+90)%360}),extra:true},
    {title:'Bring forward',Icon:ArrowUp,run:()=>layer(selectedIndex+1),disabled:selectedIndex===items.length-1,extra:true},
    {title:'Send backward',Icon:ArrowDown,run:()=>layer(selectedIndex-1),disabled:selectedIndex===0,extra:true},
    {title:'Export',Icon:Download,run:()=>open('Export artwork'),extra:true},
    {title:'Delete',Icon:Trash2,run:remove,shortcut:'Del'}
  ]
  return <div ref={ref} className={'sticker-actions '+(expanded?'expanded':'quick')} role={expanded?'menu':'toolbar'}
    aria-label={selectedIds.length>1 ? 'Selection actions' : 'Sticker '+(selectedIndex+1)+' actions'} onContextMenu={e=>e.preventDefault()}>
    {expanded&&<small>{selectedIds.length>1 ? selectedIds.length+' stickers selected' :
      'Sticker '+(selectedIndex+1)+' · '+selectedItem.w.toFixed(1)+' × '+selectedItem.h.toFixed(1)+' mm art'}</small>}
    {actions.filter(a=>(expanded||!a.extra) && (selectedIds.length===1 || ['Copy','Paste','Duplicate','Delete','Border and outline','Enhance'].includes(a.title))).map(({title,Icon,run,shortcut,disabled})=>
      <button key={title} role={expanded?'menuitem':undefined} title={title} aria-label={selectedIds.length>1 && ['Delete','Duplicate','Copy'].includes(title)?title+' '+selectedIds.length+' stickers':title} disabled={disabled}
        onClick={()=>{show(undefined);run()}}>
        <Icon/>{(expanded||title==='Custom size')&&title}
        {expanded&&shortcut&&<kbd>{shortcut}</kbd>}
      </button>)}
    {!expanded&&<button title="More actions" aria-label="More actions" onClick={e=>{
      const rect=e.currentTarget.getBoundingClientRect()
      show({...anchor,expanded:true,x:rect.left,y:rect.bottom})
    }}><Ellipsis/></button>}
  </div>
}
