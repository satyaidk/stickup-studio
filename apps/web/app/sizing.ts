import type { Item } from './model'

export type Dimensions = Pick<Item,'w'|'h'>

export function edgeAllowance(item:Item){
  return 2*(item.border+(item.outline?.width??0))
}

export function resizeDimension(original:Dimensions, current:Dimensions, axis:keyof Dimensions,
  value:number, unit:number, allowance:number, linked:boolean):Dimensions {
  const mm=value*unit-allowance
  if(!linked) return {w:axis==='w'?mm:current.w,h:axis==='h'?mm:current.h}
  const ratio=mm/original[axis]
  return axis==='w'?{w:mm,h:original.h*ratio}:{w:original.w*ratio,h:mm}
}

export function validDimensions({w,h}:Dimensions){
  return [w,h].every(size=>Number.isFinite(size)&&size>=1&&size<=500)
}
