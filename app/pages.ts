import type {Project, SheetPage} from './model'

export function pagesOf(doc: Project) {
  const pages = [...(doc.otherPages ?? [])]
  const {items, background, gap, guides} = doc
  pages.splice(doc.pageIndex ?? 0, 0, {items, background, gap, ...(guides ? {guides} : {})})
  return pages
}

export function activate(doc: Project, pages: SheetPage[], index: number): Project {
  if (!pages[index]) throw new RangeError('Page does not exist')
  const {items, background, gap, guides} = pages[index]
  return {...doc, sheet:true, pageIndex:index, items, background, gap, guides,
    otherPages:pages.filter((_,i)=>i!==index)}
}

export type PageAction = 'add'|'duplicate'|'delete'|'earlier'|'later'

export function revisePages(doc:Project, action:PageAction) {
  const pages = pagesOf(doc)
  let index = doc.pageIndex ?? 0
  const current = pages[index]
  if (action==='delete') {
    if (pages.length===1) return doc
    pages.splice(index,1)
    index = Math.min(index,pages.length-1)
  } else if (action==='add'||action==='duplicate') {
    const items = action==='add' ? [] : current.items.map(item=>({...item,id:crypto.randomUUID()}))
    pages.splice(++index,0,{...current,items})
  } else {
    const next = index + (action==='earlier' ? -1 : 1)
    if (!pages[next]) return doc
    pages.splice(index,1)
    pages.splice(next,0,current)
    index = next
  }
  return activate(doc,pages,index)
}
