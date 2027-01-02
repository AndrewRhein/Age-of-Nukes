import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {spawnSync,execFileSync} from 'node:child_process'
const mode=process.env.AON_VISUAL_MODE
const sources={base:['a89a40d4294f2cb2345ccec6560ecc2d7f3f20d9','4368e8c8046b9a1253a0b944d4d8babfc463b8ba'],cliff:['949d4c9051d54dd241795e90fca73f145e805a38','2f6c1aee3d53abc4982d3051eb9a2180724dd0fb'],fort:['c132b2690e3a1173f4182cd26e6a7bb0beb518c3','84d9dca018c1fe40d20b415a60f1e90ac86c81c9']}
const [head,tree]=sources[mode]
assert.equal(mode,'cliff')
const candidateTree='60114c4176cae610c2f1bc6da6fb839218ff080b'
const git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim()
const hash=b=>createHash('sha256').update(b).digest('hex')
assert.equal(git('rev-parse','HEAD'),head)
assert.equal(git('rev-parse','HEAD^{tree}'),tree)
assert.equal(git('write-tree'),candidateTree)
assert.deepEqual(git('diff','--cached','--name-only').split('\n').sort(),['cliff_rock.gdshader','figures.gd','tools/cliff_ridge_native_test.gd'])
assert.equal(git('hash-object','figures.gd'),'d63a4df53405f3ca0e91587a197a2570ff6c1f3b')
assert.equal(git('hash-object','cliff_rock.gdshader'),'5350f99ac07350681a783040d02b552e1a033ddb')
assert.equal(git('hash-object','tools/cliff_ridge_native_test.gd'),'034c7168e6941f0925921a4be650f2186b97841f')
assert.equal(git('rev-parse','HEAD:engine'),'5d3461cd22b73f0c16015b583f23628c1ebdac4f')
assert.equal(git('rev-parse','HEAD:data'),'366a2b1fba179044ce075f5fbff353d1393360c2')
assert.equal(git('rev-parse','HEAD:art'),'7eb69360e7651c17e228173f6b6de60ae2830fd6')
assert.equal(process.versions.node,'22.17.0')
assert.match(execFileSync('godot',['--headless','--version'],{encoding:'utf8'}),/^4\.8\.stable/)
assert.equal(process.env.AON_UI_CACHE_HIT,'true','exact PC321 art cache required')
const expected={shared:180,china:115,france:115,israel:115,iran:116,japan:45,russia:103,'stress-geometry':2}
const units=Object.keys(expected)
const available=fs.readdirSync('.bake').filter(name=>fs.existsSync(path.join('.bake',name,'kept.json'))).sort()
assert.ok(units.every(unit=>available.includes(unit)),'required official eight cached units'); // unrelated kept units, if any, are never restored
let outputs=0
const allPaths=new Set()
for(const unit of units){
 const root=path.join('.bake',unit),kept=JSON.parse(fs.readFileSync(path.join(root,'kept.json'),'utf8'))
 assert.equal(kept.unit,unit)
 assert.equal(kept.outputs.length,expected[unit],unit+' official previously observed output count')
 for(const [i,[file,sha]] of kept.outputs.entries()){
  assert.equal(typeof file,'string')
  assert.ok(!path.isAbsolute(file)&&!file.split(/[\\/]/).includes('..')&&!file.startsWith('.git/')&&!file.startsWith('.bake/'),'safe official generated output')
  assert.match(sha,/^[0-9a-f]{64}$/)
  const source=path.join(root,'files',String(i))
  assert.ok(fs.lstatSync(source).isFile()&&!fs.lstatSync(source).isSymbolicLink())
  const bytes=fs.readFileSync(source)
  assert.equal(hash(bytes),sha,unit+' '+file+' integrity')
  assert.ok(!allPaths.has(file),'disjoint cached output '+file)
  allPaths.add(file)
  fs.mkdirSync(path.dirname(file),{recursive:true})
  fs.writeFileSync(file,bytes)
  assert.equal(hash(fs.readFileSync(file)),sha)
  outputs++
 }
 console.log('AON_UI_OFFICIAL_CACHE_UNIT',unit,kept.outputs.length)
}
assert.equal(outputs,791,'exact official cache output count')

const td=fs.mkdtempSync(path.join(process.env.RUNNER_TEMP,'visual-qa-'))
const capture=path.join(process.env.RUNNER_TEMP,'visual-capture')
fs.mkdirSync(capture,{recursive:true})
const env={...process.env,CIVS:'none',XDG_DATA_HOME:td,XDG_CONFIG_HOME:td,XDG_CACHE_HOME:td,LIBGL_ALWAYS_SOFTWARE:'1',AON_VISUAL_CAPTURE:capture,AON_VISUAL_FORT_DOC:path.join(td,'fort.json')}
delete env.AGE_OF_NUKES_CIVS;delete env.BAKE_FRESH
const run=(app,args,seconds,label,pass=null)=>{
 const r=spawnSync(app,args,{encoding:'utf8',env,timeout:seconds*1000,maxBuffer:64*1024*1024})
 process.stdout.write(r.stdout??'');process.stderr.write(r.stderr??'')
 assert.equal(r.status,0,label+' '+r.error)
 assert.doesNotMatch((r.stdout??'')+(r.stderr??''),/ERROR:|VISUAL QA FAILURE:/,label)
 if(pass)assert.match(r.stdout??'',pass,label)
 return r.stdout??''
}
run(process.execPath,['tools/import_art.mjs'],900,'actual native art import',/^Art to import:/m)
const fixture=path.join(td,'ridges.json')
run(process.execPath,['tools/cliff_ridge_fixture.mjs',fixture],120,'exact pinned ordinary ridge fixture')
const nativeEnv={...env,AON_CLIFF_FIXTURE:fixture}
for(const [script,marker] of [['tools/cliff_ridge_native_test.gd',/^PASS actual native terrain ridge footprint/m],['tools/qa_cliff_exact_parity.gd',/^PASS exact #748 complete native ridge arrays and mineral bytes/m]]){
 const r=spawnSync('godot',['--headless','--audio-driver','Dummy','--path','.','--script',script],{encoding:'utf8',env:nativeEnv,timeout:240000,maxBuffer:64000000})
 process.stdout.write(r.stdout??'');process.stderr.write(r.stderr??'');assert.equal(r.status,0,script);assert.doesNotMatch((r.stdout??'')+(r.stderr??''),/ERROR:/,script);assert.match(r.stdout??'',marker)
}
assert.equal(git('write-tree'),candidateTree)
if(mode!=='cliff')run(process.execPath,['tools/visual_fort_fixture_qa.mjs',env.AON_VISUAL_FORT_DOC],60,'actual authored fort fixture',/^VISUAL_FORT_FIXTURE /m)
const log=run('xvfb-run',['-a','-s','-screen 0 1280x720x24','godot','--path','.','--rendering-method','gl_compatibility','--windowed','--resolution','1280x720','--audio-driver','Dummy','--script','tools/visual_review_qa.gd','--','--test=visual-review'],1500,'native actual-art scene captures',/^PASS native actual-art renderer visual review /m)
assert.match(log,/OpenGL API .*Compatibility.*llvmpipe/,'actual renderer software compatibility')
const frames=log.split(/\r?\n/).filter(l=>l.startsWith('VISUAL_FRAME ')).map(l=>JSON.parse(l.slice('VISUAL_FRAME '.length)))
assert.equal(frames.length,mode==='base'?12:6,'all capture frames')
assert.equal(new Set(frames.map(f=>f.name)).size,frames.length)
const files=frames.map(f=>{
 const file=path.join(capture,f.name+'.png'),bytes=fs.readFileSync(file)
 assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
 assert.equal(bytes.readUInt32BE(16),1280);assert.equal(bytes.readUInt32BE(20),720)
 return {...f,bytes:bytes.length,sha256:hash(bytes)}
})
let cacheManifest=[]
for(const unit of Object.keys(expected)){
 const kept=JSON.parse(fs.readFileSync(path.join('.bake',unit,'kept.json'),'utf8'))
 cacheManifest.push({unit,sha256:hash(Buffer.from(JSON.stringify(kept.outputs))),outputs:kept.outputs.length})
}
fs.writeFileSync(path.join(capture,'manifest.json'),JSON.stringify({mode,head,tree,candidateTree,artCache:'art-58b635438bffb910bea5899ea29bcd2e',outputs,cacheManifest,frames:files,forts:log.split(/\r?\n/).filter(l=>l.startsWith('VISUAL_FORT ')),ridges:log.split(/\r?\n/).filter(l=>l.startsWith('VISUAL_RIDGE ')),fixtureSha:mode==='cliff'?null:hash(fs.readFileSync(env.AON_VISUAL_FORT_DOC)),renderer:log.split(/\r?\n/).find(l=>l.includes('OpenGL API')),note:'Native actual-art framebuffer, ordinary match snapshots held; construction and uncertain ghost controlled native visual fixtures; no real hardware FPS claim.'},null,2))
console.log('VISUAL_ALT_CAPTURE_COMPLETE',candidateTree,frames.length,outputs)
