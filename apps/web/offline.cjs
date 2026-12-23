const base='C:/Program Files/nodejs/node_modules/npm/node_modules/',c=require(base+'cacache'),tar=require(base+'tar'),sem=require(base+'semver'),fs=require('fs');
(async()=>{
let src='.cache/_cacache',all={},pkg=require('./package.json'),packages={'':pkg};
for(let [k,e] of Object.entries(await c.ls(src)))if(k.endsWith('.tgz')){
 let url=k.slice(k.indexOf('https:')),name=url.split('/-/')[0].split('.org/')[1],v=url.split('/-/')[1].slice(name.split('/').pop().length+1,-4);
 (all[name]??={})[v]={url,k,e}
}
async function add(n,r,parent='',optional=false){
 let v=sem.maxSatisfying(Object.keys(all[n]||{}),r)
 if(!v){if(!optional)console.log('missing',n,r,parent);return}
 let path='node_modules/'+n
 if(packages[path]&&sem.satisfies(packages[path].version,r))return
 if(packages[path])path=parent+'/'+path
 if(packages[path])return
 let {url,k,e}=all[n][v],d=await c.get(src,k),j
 await new Promise((resolve,reject)=>{let p=tar.t({onentry:t=>{if(t.path.split('/').slice(1).join('/')==='package.json'){let s='';t.on('data',b=>s+=b);t.on('end',()=>j=JSON.parse(s))}}});p.on('end',resolve);p.on('error',reject);p.end(d.data)})
 if(j.os&&!j.os.includes('win32')||j.cpu&&!j.cpu.includes('x64'))return
 packages[path]={version:v,resolved:url,integrity:e.integrity,license:j.license,dependencies:j.dependencies,optionalDependencies:j.optionalDependencies,bin:j.bin}
 if(!parent)console.log(n,v,j.license)
 for(let [a,b] of Object.entries(j.dependencies||{}))await add(a,b,path)
 for(let [a,b] of Object.entries(j.optionalDependencies||{}))await add(a,b,path,true)
}
for(let [a,b] of Object.entries({...pkg.dependencies,...pkg.devDependencies,postcss:'8.5.33'}))await add(a,b)
fs.writeFileSync('package-lock.json',JSON.stringify({name:pkg.name,lockfileVersion:3,requires:true,packages},null,2))
})()

