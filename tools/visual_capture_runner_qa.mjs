import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {spawnSync,execFileSync} from 'node:child_process'
const mode=process.env.AON_FORT_VARIANT
const sources={baseline:['334fad59c6a66485ca6d868f16d569e07c7d3993','3335c755b38def65ac3223c60b05d48acae82f70','5d3461cd22b73f0c16015b583f23628c1ebdac4f',1],corrected:['66ba5e02ea5fb5c260029a0378c6597cea456974','f7a26039eb0301bb302bc83870a0b84fe938f210','b82e49014200565509a2128ef0e2843c5502cc6a',1.15]}
const [head,tree,engine,growth]=sources[mode]
const git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim()
const hash=b=>createHash('sha256').update(b).digest('hex')
assert.equal(git('rev-parse','HEAD'),head)
assert.equal(git('rev-parse','HEAD^{tree}'),tree)
assert.equal(git('rev-parse','HEAD:engine'),engine)
assert.equal(git('rev-parse','HEAD:tools/kit_test.gd'),'2ebc54ffc240c59530e3fd75285ef04c9a7e33c3')
if(mode==='corrected'){
 assert.equal(git('rev-parse','HEAD^'),'aa10ee5472e494d06343748aee9d2fc5a5cc3bac')
 assert.deepEqual(git('diff','--name-only','HEAD^','HEAD').split('\n').sort(),['tools/fortress_visual_scale_test.gd','visuals.gd'])
 assert.equal(git('rev-parse','HEAD:visuals.gd'),'8c698cdd0f45aa899a33fdb2d1b959f731c3ef6f')
 assert.equal(git('rev-parse','HEAD:tools/fortress_visual_scale_test.gd'),'022ca7921545a98e89a19a2d385efbf8f67a4996')
}
assert.equal(git('rev-parse','HEAD:data'),'366a2b1fba179044ce075f5fbff353d1393360c2')
assert.equal(git('rev-parse','HEAD:art'),'7eb69360e7651c17e228173f6b6de60ae2830fd6')
assert.equal(process.versions.node,'22.17.0')
assert.match(execFileSync('godot',['--headless','--version'],{encoding:'utf8'}),/^4\.8\.stable/)
assert.equal(process.env.AON_UI_CACHE_HIT,'true','exact published PC323 art cache required')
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
const env={...process.env,CIVS:'none',XDG_DATA_HOME:td,XDG_CONFIG_HOME:td,XDG_CACHE_HOME:td,LIBGL_ALWAYS_SOFTWARE:'1',AON_VISUAL_MODE:'fort',AON_FORT_GROWTH:String(growth),AON_VISUAL_CAPTURE:capture,AON_VISUAL_FORT_DOC:path.join(td,'fort.json')}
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
run('godot',['--headless','--audio-driver','Dummy','--script','tools/kit_test.gd'],180,'actual unchanged native kit gate',/^Validated shared models, aim, recoil and infantry poses for 101 roles$/m)
if(mode==='corrected')run('godot',['--headless','--audio-driver','Dummy','--script','tools/fortress_visual_scale_test.gd'],120,'corrected native fortress gate',/^PASS native fortress visual growth, grounded geometry, stages, independent casts, scope, exact logical footprint\/selection and placement preview$/m)
run(process.execPath,['tools/visual_fort_fixture_qa.mjs',env.AON_VISUAL_FORT_DOC],60,'actual authored fort fixture',/^VISUAL_FORT_FIXTURE /m)
const log=run('xvfb-run',['-a','-s','-screen 0 1280x720x24','godot','--path','.','--rendering-method','gl_compatibility','--windowed','--resolution','1280x720','--audio-driver','Dummy','--script','tools/visual_review_qa.gd','--','--test=visual-review'],1500,'native actual-art scene captures',/^PASS native actual-art renderer visual review /m)
assert.match(log,/OpenGL API .*Compatibility.*llvmpipe/,'actual renderer software compatibility')
const frames=log.split(/\r?\n/).filter(l=>l.startsWith('VISUAL_FRAME ')).map(l=>JSON.parse(l.slice('VISUAL_FRAME '.length)))
assert.equal(frames.length,7,'all actual two-seat captures')
assert.deepEqual(frames.map(f=>f.name).sort(),['fort-seat-0-context','fort-seat-0-controlled-construction','fort-seat-0-controlled-construction-and-ghost','fort-seat-0-detail','fort-seat-1-context','fort-seat-1-controlled-construction','fort-seat-1-detail'])
const forts=log.split(/\r?\n/).filter(l=>l.startsWith('VISUAL_FORT ')).map(l=>JSON.parse(l.slice('VISUAL_FORT '.length)))
const construction=log.split(/\r?\n/).filter(l=>l.startsWith('VISUAL_CONSTRUCTION ')).map(l=>JSON.parse(l.slice('VISUAL_CONSTRUCTION '.length)))
assert.deepEqual(forts.map(f=>[f.seat,f.civ]),[[0,1],[1,0]],'both exact national completed rows')
assert.deepEqual(construction.map(f=>[f.seat,f.civ]),[[0,1],[0,1],[0,1],[0,1],[1,0],[1,0],[1,0],[1,0]],'all exact national construction stages')
assert.ok(construction.every((f,i)=>Math.abs(f.fraction-[.9,.5,.1,.6][i%4])<1e-6),'exact predeclared construction fractions')
for(const f of [...forts,...construction]){
 assert.deepEqual(f.lot,[5,5]);assert.ok(f.bodyScale.every(x=>Math.abs(x-growth)<.0001))
 assert.ok(Math.abs(f.shadowPosition[0])<.0001&&Math.abs(f.shadowPosition[2])<.0001)
 assert.ok(Math.abs(f.shadowScale[0]-f.kit[0])<.0001&&Math.abs(f.shadowScale[2]-f.kit[1])<.0001)
 assert.ok(Math.abs(f.shadowPosition[0])+f.shadowScale[0]/2<=2.501&&Math.abs(f.shadowPosition[2])+f.shadowScale[2]/2<=2.501)
}
for(const f of forts)assert.ok(f.castPose?.length===3&&f.castPose.every((x,i)=>Math.abs(x-[0,0,growth][i])<.0001),'exact completed national cast pose')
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
fs.writeFileSync(path.join(capture,'manifest.json'),JSON.stringify({mode,head,tree,artCache:'art-58b635438bffb910bea5899ea29bcd2e',outputs,cacheManifest,frames:files,forts,construction,fixtureSha:hash(fs.readFileSync(env.AON_VISUAL_FORT_DOC)),renderer:log.split(/\r?\n/).find(l=>l.includes('OpenGL API')),note:'Native actual-art framebuffer, ordinary match snapshots held; construction and uncertain ghost controlled native visual fixtures; no real hardware FPS claim.'},null,2))
console.log('VISUAL_CAPTURE_COMPLETE',mode,head,frames.length,outputs)
