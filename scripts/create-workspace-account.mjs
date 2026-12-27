import {createHash,randomBytes} from 'node:crypto'

const [name,...extra]=process.argv.slice(2)
if(!name || !/^[a-z][a-z0-9-]{0,31}$/.test(name) || extra.length){
  console.error('Run: node scripts/create-workspace-account.mjs <account-name>')
  process.exit(1)
}
const token=randomBytes(32).toString('base64url')
const digest=createHash('sha256').update(token,'ascii').digest('hex')
console.log('Account: '+name)
console.log('Password: '+token)
console.log('STUDIO_ACCOUNTS entry: '+JSON.stringify({[name]:digest}))
