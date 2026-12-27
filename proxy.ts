import {NextResponse,type NextRequest} from 'next/server'
import {workspaceAccess} from './app/workspaceAccess'

export function proxy(request:NextRequest) {
  const access=workspaceAccess(request)
  if('response' in access)return access.response
  const response=NextResponse.next()
  if(access.account!==null)response.headers.set('Cache-Control','private, no-store')
  return response
}

// Challenge the first page navigation. API handlers independently authorize storage access.
export const config={matcher:['/']}
