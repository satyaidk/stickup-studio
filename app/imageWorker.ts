import {execFile} from 'node:child_process'
import {resolve} from 'node:path'

const parallelWorkers = 2
const waitingCapacity = 8
let active = 0
const waiting: Array<()=>void> = []

export class ImageWorkerUnavailable extends Error {
  constructor(message:string, readonly status:number) {
    super(message)
  }
}

function reserve(signal:AbortSignal) {
  signal.throwIfAborted()
  if (active < parallelWorkers) {
    active++
    return Promise.resolve()
  }
  if (waiting.length >= waitingCapacity) {
    throw new ImageWorkerUnavailable('Image processing is busy. Try again in a moment.',503)
  }
  return new Promise<void>((resolve,reject)=>{
    function start() {
      signal.removeEventListener('abort',cancel)
      resolve()
    }
    function cancel() {
      const index=waiting.indexOf(start)
      if(index>=0)waiting.splice(index,1)
      reject(signal.reason)
    }
    waiting.push(start)
    signal.addEventListener('abort',cancel,{once:true})
  })
}

function release() {
  const next=waiting.shift()
  if(next)next()
  else active--
}

export async function processImage(action:string,input:string,directory:string,requestSignal:AbortSignal) {
  const timeout=AbortSignal.timeout(45_000)
  const signal=AbortSignal.any([requestSignal,timeout])
  try {
    await reserve(signal)
    try {
      signal.throwIfAborted()
      return await new Promise<Buffer>((resolveOutput,reject)=>{
        const child=execFile(process.env.STUDIO_PYTHON||'python',[resolve('services/image-service/worker.py'),action],{
          cwd:directory,maxBuffer:100*1024*1024,encoding:'buffer',windowsHide:true,
          env:{...process.env,STUDIO_ACCOUNTS:undefined,OPENCV_FOR_THREADS_NUM:'1',OPENBLAS_NUM_THREADS:'1'}
        },(error,output)=>{
          signal.removeEventListener('abort',cancel)
          if(error)reject(Error('Processing failed'))
          else resolveOutput(output)
        })
        function cancel(){child.kill('SIGKILL')}
        signal.addEventListener('abort',cancel,{once:true})
        child.stdin?.on('error',()=>{})
        child.stdin?.end(input)
      })
    } finally {
      release()
    }
  } catch(error) {
    if(requestSignal.aborted)throw new ImageWorkerUnavailable('Image processing was cancelled.',503)
    if(timeout.aborted)throw new ImageWorkerUnavailable('Image processing timed out. Try a smaller export.',504)
    throw error
  }
}
