import {useState} from 'react'
import {useEditor} from '../editor'
import {paperFormats, paperName, type Paper} from '../model'

export function PaperSettings() {
  const {paper,changePaper}=useEditor()
  return <PaperForm key={JSON.stringify(paper)} paper={paper} apply={changePaper}/>
}

function PaperForm({paper,apply}:{paper:Paper;apply:(paper:Paper)=>void}) {
  const [format,setFormat]=useState(paperName(paper))
  const [landscape,setLandscape]=useState(paper.width>paper.height)
  return <form className="guide-form" onSubmit={e=>{
    e.preventDefault()
    const data=new FormData(e.currentTarget)
    const dimensions=paperFormats[format]
    const [width,height]=dimensions
      ? landscape?[dimensions[1],dimensions[0]]:dimensions
      : [Number(data.get('width')),Number(data.get('height'))]
    apply({width,height,margin:Number(data.get('margin'))})
  }}>
    <label>Paper size<select value={format} onChange={e=>setFormat(e.target.value)}>
      {[...Object.keys(paperFormats),'Custom'].map(name=><option key={name}>{name}</option>)}
    </select></label>
    {format==='Custom' ? <div className="pair">
      <label>Paper width (mm)<input required type="number" name="width" min={50} max={500} step="any" defaultValue={paper.width}/></label>
      <label>Paper height (mm)<input required type="number" name="height" min={50} max={500} step="any" defaultValue={paper.height}/></label>
    </div> : <label>Orientation<select value={landscape?'landscape':'portrait'} onChange={e=>setLandscape(e.target.value==='landscape')}>
      <option value="portrait">Portrait</option><option value="landscape">Landscape</option>
    </select></label>}
    <label>Page margin (mm)<input required type="number" name="margin" min={0} max={25} step="any" defaultValue={paper.margin}/></label>
    <button className="wide">Apply paper settings</button>
    <small>Applies to every page and keeps the sticker sizes.</small>
  </form>
}
