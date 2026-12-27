import {createHash, timingSafeEqual} from 'node:crypto'
import {resolve} from 'node:path'

type Access = {account: string | null} | {response: Response}
const accountName = /^[a-z][a-z0-9-]{0,31}$/
const tokenFormat = /^[A-Za-z0-9_-]{43}$/
const digestFormat = /^[0-9a-f]{64}$/
const unknownAccount = Buffer.alloc(32)

function denied() {
  return Response.json({error:'Sign in to open this workspace.'},{
    status:401,
    headers:{'WWW-Authenticate':'Basic realm="StickUp Studio", charset="UTF-8"','Cache-Control':'private, no-store'}
  })
}

function readAccounts(config:string) {
  const object:unknown=JSON.parse(config)
  if(!object || typeof object!=='object' || Array.isArray(object))throw Error('Invalid workspace configuration')
  const entries=Object.entries(object)
  if(!entries.length || entries.some(([name,value])=>!accountName.test(name) || typeof value!=='string' || !digestFormat.test(value))){
    throw Error('Invalid workspace configuration')
  }
  return new Map(entries.map(([name,value])=>[name,Buffer.from(value,'hex')]))
}

export function workspaceConfiguration() {
  const config=process.env.STUDIO_ACCOUNTS
  return config===undefined && process.env.STUDIO_REQUIRE_AUTH!=='1' ? null : readAccounts(config??'')
}

export function workspaceAccess(request:Request):Access {
  let accounts:ReturnType<typeof workspaceConfiguration>
  try {accounts=workspaceConfiguration()}
  catch {
    return {response:Response.json({error:'Private workspaces are unavailable. Check the server account configuration.'},{
      status:503,headers:{'Cache-Control':'private, no-store'}
    })}
  }

  if(accounts===null)return {account:null}

  const authorization=request.headers.get('authorization')
  const encoded=authorization?.match(/^Basic ([A-Za-z0-9+/]{1,104}={0,2})$/i)?.[1]
  if(!encoded)return {response:denied()}
  const decoded=Buffer.from(encoded,'base64').toString('utf8')
  const [account,token,...extra]=decoded.split(':')
  if(extra.length || !accountName.test(account) || !token || !tokenFormat.test(token))return {response:denied()}

  const expected=accounts.get(account)
  const submitted=createHash('sha256').update(token,'ascii').digest()
  return timingSafeEqual(submitted,expected??unknownAccount) && expected ? {account} : {response:denied()}
}

export function workspaceDirectory(root:string,account:string|null) {
  return account===null ? root : resolve(root,'workspaces','account-'+account)
}
