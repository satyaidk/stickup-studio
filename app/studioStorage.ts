import {tmpdir} from 'node:os'
import {resolve} from 'node:path'

export const serverlessStorage=!!(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME ||
 process.env.LAMBDA_TASK_ROOT || process.cwd()==='/var/task')

export const studioStorageRoot=resolve(process.env.STUDIO_DATA ||
 (serverlessStorage ? resolve(tmpdir(),'stickup-studio') : 'data'))
