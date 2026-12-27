// Finished art is reused only while everything behind it is the same. A toy bake
// in a folder of its own: each change that matters must bake again, and each
// change that doesn't must not.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bake-')),put=(p,text)=>{fs.mkdirSync(path.dirname(path.join(dir,p)),{recursive:true});fs.writeFileSync(path.join(dir,p),text)}
const get=p=>fs.readFileSync(path.join(dir,p),'utf8')
put('package.json','{"type":"module"}')
fs.mkdirSync(path.join(dir,'tools'))
fs.copyFileSync(fileURLToPath(new URL('./bake_cache.mjs',import.meta.url)),path.join(dir,'tools/bake_cache.mjs'))
put('engine/sim.mjs','export const types={tank:{size:2,hp:100},hq:{size:8}}\n')
put('engine/rules.mjs','export const bonus=1\n')
put('models/a.js','A');put('models/b.js','B')
put('tools/paint.mjs',"import {writeFileSync} from 'node:fs'\nexport const paint=text=>writeFileSync('art/out.txt',text)\n")
put('tools/unit.mjs',`import fs from 'node:fs'
import {types as all} from '../engine/sim.mjs'
import {cached,remember} from './bake_cache.mjs'
await cached('toy',all,async types=>{
 const {paint}=await import('./paint.mjs')
 const models=fs.readdirSync('models').map(f=>fs.readFileSync('models/'+f,'utf8')).join('')
 const slow=String(remember('step',['tools/paint.mjs'],[models],()=>{console.log('SLOW');return Buffer.from(models.toLowerCase())}))
 paint([models,slow,types.tank.size,!!types.boat,fs.existsSync('extra')].join(' '))
})
`)
fs.mkdirSync(path.join(dir,'art'))
const bake=(env={})=>{
 const r=spawnSync(process.execPath,['tools/unit.mjs'],{cwd:dir,encoding:'utf8',env:{...process.env,BAKE_FRESH:'',...env}})
 assert.equal(r.status,0,r.stderr)
 return {reused:r.stdout.includes('Reused toy'),slow:r.stdout.includes('SLOW'),text:r.stdout}
}
const again=(what,change,result,{slow=false}={})=>{
 change()
 const r=bake()
 assert(!r.reused,what+' did not bake again')
 assert.equal(r.slow,slow,what+': slow step '+(slow?'should':'should not')+' run')
 assert.equal(get('art/out.txt'),result,what)
 fs.rmSync(path.join(dir,'art/out.txt'))
 assert(bake().reused,what+' was not kept')
 assert.equal(get('art/out.txt'),result,what+' came back different')
}
again('The first bake',()=>{},'AB ab 2 false false',{slow:true})
const same=(what,change)=>{change();const r=bake();assert(r.reused,what+' baked for nothing: '+r.text)}
same('A number the bake never reads',()=>put('engine/sim.mjs','export const types={tank:{size:2,hp:70},hq:{size:9}}\n'))
same('Engine code',()=>put('engine/rules.mjs','export const bonus=2\n'))
same('A file saved without a change',()=>put('models/a.js','A'))
again('A changed model',()=>put('models/a.js','C'),'CB cb 2 false false',{slow:true})
again('A new model',()=>put('models/c.js','D'),'CBD cbd 2 false false',{slow:true})
again('A removed model',()=>fs.rmSync(path.join(dir,'models/c.js')),'CB cb 2 false false',{slow:true})
again('A number the bake reads',()=>put('engine/sim.mjs','export const types={tank:{size:3,hp:70},hq:{size:9}}\n'),'CB cb 3 false false')
again('A type that was missing',()=>put('engine/sim.mjs','export const types={tank:{size:3},hq:{},boat:{}}\n'),'CB cb 3 true false')
again('A file that was missing',()=>put('extra',''),'CB cb 3 true true')
again('A bake script',()=>put('tools/paint.mjs',"import {writeFileSync} from 'node:fs'\nexport const paint=text=>writeFileSync('art/out.txt',text+'!')\n"),'CB cb 3 true true!',{slow:true})
again('A damaged kept file',()=>put('.bake/toy/files/0','x'),'CB cb 3 true true!')
// A bake script that starts to read the engine itself makes all of it count.
again('A script that reads the engine',()=>put('tools/paint.mjs',"import {writeFileSync} from 'node:fs'\nimport {bonus} from '../engine/rules.mjs'\nexport const paint=text=>writeFileSync('art/out.txt',text+bonus)\n"),'CB cb 3 true true2',{slow:true})
again('The engine it reads',()=>put('engine/rules.mjs','export const bonus=3\n'),'CB cb 3 true true3')
const fresh=bake({BAKE_FRESH:'1'})
assert(!fresh.reused&&fresh.slow,'A fresh bake reused something')
fs.rmSync(dir,{recursive:true})
console.log('Pass: finished art is reused only while its models, scripts and numbers are the same')
