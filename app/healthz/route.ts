import {accessSync,constants,mkdirSync} from 'node:fs'
import {studioStorageRoot} from '../studioStorage'
import {workspaceConfiguration,workspaceDirectory} from '../workspaceAccess'

export const dynamic='force-dynamic'

export function GET() {
  let ready=false
  try {
    const accounts=workspaceConfiguration()
    const directories=[studioStorageRoot,...(accounts===null ? [] :
      [...accounts.keys()].map(account=>workspaceDirectory(studioStorageRoot,account)))]
    for(const directory of directories){
      mkdirSync(directory,{recursive:true})
      accessSync(directory,constants.R_OK|constants.W_OK|constants.X_OK)
    }
    ready=true
  } catch {}
  return Response.json({status:ready?'ready':'unavailable'},{
    status:ready?200:503,
    headers:{'Cache-Control':'no-store'}
  })
}
