// QA-only focused native integration. Never bake, export, save cache or publish.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {spawnSync,execFileSync} from 'node:child_process'
const head='b87be9ca67f1888d3c0e749aaf6135e1d7148f3e',parent='334fad59c6a66485ca6d868f16d569e07c7d3993',tree='443556c5ea070603c728e0ac1a9b811b0266e8f8'
const paths={
 "field_desk.gd": "41d790367cd063c7a637dfd82a4162e3055cafd4",
 "tools/worker_dashboard_test.gd": "3795b9797ffd6c3faa50d2af4e7376afbd0649e2",
 "tools/freight_board_test.gd": "ead453315ef1ac84ab7b6ca0ea6cbce06756ae22",
 "tools/worker_dashboard_profile.gd": "da234f6548b84b20647222ee64a5b916b4d2c330",
 "freight_board.gd": "08bbd46f739ea8afaeaa7c01061dee95fc6aa12c",
 "worker_board.gd": "3e18fe64338b549687168659fd3e50ec0dc7c73b",
 "tools/production_navigation_profile.gd": "fd2a7198678e50f76e4a13696ce42246514bc221",
 "tools/squad_selection_test.gd": "61bfd5f380c7aa59ce5ab926862fe430b21b76ac",
 "tools/production_navigation_test.gd": "d34b82b8dc4d01ee1163ff183c04562a98f7fff2",
 "command.gd": "313f2b3ea7ef226e0630967f1a080be76c7fd9c4",
 "tools/minimap_camera_test.gd": "345e50da17a8f17acc5ab078c154a6e819632e4b",
 "tools/neutral_selection_test.gd": "4d51691c47573c97b324b46f8ef9acda29e5ccff",
 "hud_owned_rows.gd": "6b8fcdbb02c96c8a741f2a62ccda37439ea6eee6",
 "tools/minimap_marker_profile.gd": "d333771a198e8af74dbaebc38bfc60f6e411e749",
 "main.gd": "d3a1761b831cae2884266265578feb483bcbbee5",
 "crowd.gd": "b9392c5b0c898f52194e4cb182e759194c8ffed6",
 "tools/workforce_display_gate.mjs": "2ab47030b21f11e2ff045dd1699a73b165a7097c",
 "tools/workforce_display_performance_test.gd": "0e911e8d48c6543d2da0705246a004f71117ec90",
 "tools/fixtures/ui-profile-baselines/README.md": "9cd56540c59a50748cec63f37dd743d5b79a738e",
 "tools/desktop.sh": "5858a8986d15e9f3f46ba770279337c522bc2ab4",
 "tools/ui_legacy_profiles_gate.mjs": "1484b5133850c81c2721bcb709675b50b402a89a",
 "tools/fixtures/ui-profile-baselines/worker_board.gd.txt": "488d78d77d3917ac1c462cd1072fa16eaadf176c",
 "tools/fixtures/ui-profile-baselines/freight_board.gd.txt": "3700350f0237508430d5ace12ddb927d997ffe2c",
 "tools/fixtures/ui-profile-baselines/command.gd.txt": "c187489284928e9929236f3a33793a12c5305b9d"
}
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const hash=b=>createHash('sha256').update(b).digest('hex')
assert.equal(process.versions.node,'22.17.0')
assert.match(execFileSync('godot',['--headless','--version'],{encoding:'utf8'}),/^4\.8\.stable/)
assert.equal(git('rev-parse','HEAD'),head)
assert.equal(git('rev-parse','HEAD^{tree}'),tree)
assert.equal(git('rev-parse','HEAD^'),parent)
assert.equal(git('rev-parse','HEAD^^{tree}'),'3335c755b38def65ac3223c60b05d48acae82f70')
assert.deepEqual(git('diff','--name-only','HEAD^','HEAD').split('\n').sort(),['crowd.gd','main.gd'])
assert.equal(git('rev-parse','HEAD:engine'),git('rev-parse',parent+':engine'))
assert.equal(git('rev-parse',head+':engine'),'5d3461cd22b73f0c16015b583f23628c1ebdac4f')
for(const name of ['data','art','vehicle-models','engine'])assert.equal(git('rev-parse',head+':'+name),git('rev-parse',parent+':'+name))
assert.equal(git('rev-parse',parent+':crowd.gd'),'89aab827aac0250154e2bd0a8458203b0fa20d06')
assert.equal(git('rev-parse',parent+':main.gd'),'26b45c71d88e3b8ca04b81ec4b7ace8ffad3f3c1')
for(const [name,sha] of Object.entries(paths)){
 assert.equal(git('rev-parse',head+':'+name),sha,name)
 assert.equal(git('ls-tree',head,'--',name),'100644 blob '+sha+'\t'+name,name+' mode')
 console.log('AON_UI_EXACT_BLOB',sha,name)
}
const bridge=fs.readFileSync('engine/bridge.mjs','utf8')
const tokens=['protocol','scenarioProtocol',...Array.from({length:6},(_,i)=>'scenarioProtocolV'+(i+2))].map(k=>bridge.match(new RegExp("^const "+k+"='([^']+)'$",'m'))?.[1])
assert.deepEqual(tokens,Array.from({length:8},(_,i)=>'AoN202701025'+i))
assert.equal(git('rev-parse',head+':engine/bridge.mjs'),'8794c6d097d154141ae0912c7713fcc2ee2a7ede')
console.log('AON_UI_EXACT_PRODUCT',head,tree,'engine unchanged',tokens.join(','))
const env={...process.env,CIVS:'none'}
delete env.AGE_OF_NUKES_CIVS
delete env.BAKE_FRESH
const run=(app,args,seconds,label,pass=null,localEnv=env)=>{
 console.log('AON_UI_CASE_START',label)
 const r=spawnSync(app,args,{encoding:'utf8',env:localEnv,timeout:seconds*1000,maxBuffer:64*1024*1024})
 process.stdout.write(r.stdout??'');process.stderr.write(r.stderr??'')
 assert.equal(r.status,0,label)
 assert.doesNotMatch((r.stdout??'')+(r.stderr??''),/ERROR:/,label)
 if(pass)assert.match(r.stdout??'',pass,label+' exact native output marker')
 console.log('AON_UI_CASE_END',label)
 return r.stdout??''
}
// Exact official cache key was saved by live PC321 normal main, with the same
// artwork/data/roster/source. Validate every recorded finished output before
// restoring it. No calling bake scripts, no rebuilding geometry/model art.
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
for(const [file,sha] of Object.entries(paths))assert.equal(git('hash-object',file),sha,'cache cannot alter a candidate QA/product blob '+file)
assert.equal(git('hash-object','engine/bridge.mjs'),'8794c6d097d154141ae0912c7713fcc2ee2a7ede')
assert.equal(git('hash-object','engine/sim.mjs'),'b8b5c3a70e8a778b26a9beb09bb6148b20d167f3')
console.log('AON_UI_OFFICIAL_CACHE_COMPLETE',outputs)
assert.equal(git('hash-object','crowd.gd'),'b9392c5b0c898f52194e4cb182e759194c8ffed6')
assert.equal(git('hash-object','tools/fixtures/gaze-original-crowd.gd.txt'),'89aab827aac0250154e2bd0a8458203b0fa20d06')
assert.equal(git('hash-object','tools/crowd_gaze_scope_candidate_test.gd'),'a50a5ea5cee70c4d614a65f6850eeaa9f4f57a37')
assert.equal(git('hash-object','tools/crowd_greet_noop_test.gd'),'7683a58b99143effdb8e37661c0878b2a737173c')
const td=fs.mkdtempSync(path.join(process.env.RUNNER_TEMP,'crowd-gaze-scope-candidate-'))
try{
 const isolated={...env,XDG_DATA_HOME:td,XDG_CONFIG_HOME:td,XDG_CACHE_HOME:td}
 run(process.execPath,['tools/import_art.mjs'],900,'actual-godot-import',/^Art to import:/m,isolated)
 // Reuse the repository's previously verified #496 software OpenGL path.
 // Mandatory standalone roundtrip before creating real fixture packets.
 const renderer=['-a','godot','--path','.','--rendering-method','gl_compatibility','--windowed','--resolution','1280x720','--audio-driver','Dummy','--script','tools/crowd_gaze_scope_candidate_test.gd']
 const software={...isolated,LIBGL_ALWAYS_SOFTWARE:'1'}
 const rendererProof=run('xvfb-run',renderer,120,'actual-renderer-nonempty-roundtrip',/^Pass: actual renderer exact nonempty MultiMesh roundtrip all four flag combinations$/m,{...software,AON_CROWD_RENDERER_PREFLIGHT:'1'})
 assert.match(rendererProof,/OpenGL API .*Compatibility.*llvmpipe/,'actual software OpenGL renderer')
 for(const custom of [false,true])for(const colors of [false,true]){
  const stride=12+(custom?4:0)+(colors?4:0)
  const marker='AON_CROWD_RENDERER_ROUNDTRIP custom='+custom+' colors='+colors+' start_floats='+(16*stride)+' grown_floats='+(32*stride)
  assert.equal(rendererProof.split(/\r?\n/).filter(line=>line===marker).length,1,'actual nonempty exact expected native stride '+marker)
 }
 const fixture=path.join(td,'crowd-fixture')
 fs.mkdirSync(fixture,{recursive:true})
 assert.equal(git('hash-object','tools/crowd_greet_fixture.mjs'),'25ec733b76c453b890b5a6ac0b1036fc36a91cf4')
 assert.equal(git('hash-object','tools/crowd_greet_noop_test.gd'),'7683a58b99143effdb8e37661c0878b2a737173c')
 run(process.execPath,['tools/crowd_greet_fixture.mjs',fixture],240,'actual-crowd-fixture',/^Pass: actual standard opening, legal civilian workers\/leaders and 32 incremental native presentation packets 448 12 2000 /m,isolated)
 const file=path.join(fixture,'colossal.json'),d=JSON.parse(fs.readFileSync(file,'utf8'))
 assert.equal(d.init.n,448)
 assert.equal(d.init.players.length,12)
 assert.equal(d.news.units.filter(u=>u[1]==='worker').length,2000)
 assert.equal(d.deltas.length,32)
 assert.ok(d.deltas.every(p=>p.full===false&&Array.isArray(p.units)))
 console.log('AON_CROWD_GAZE_CANDIDATE_FIXTURE',d.init.n,d.init.players.length,2000,d.deltas.length,hash(fs.readFileSync(file)))
 // Existing unchanged direct/actual fixture test remains independent of
 // the new scoped regression and continues to exercise original fallback.
 run('xvfb-run',['-a','godot','--path','.','--rendering-method','gl_compatibility','--windowed','--resolution','1280x720','--audio-driver','Dummy','--script','tools/crowd_greet_noop_test.gd'],360,'existing-direct-and-actual-crowd',/^Pass: native civilian greeting no-op exact transitions and optional real snapshot pose parity$/m,{...software,AON_CROWD_LEADER_FIXTURE:file})
 const log=run('xvfb-run',renderer,1200,'actual-civilian-gaze-scope-candidate',/^Pass: actual civilian scoped greeting, mutable\/replacement fallback, exact every-packet pose and native buffers, matched inclusive CPU$/m,{...software,AON_CROWD_RENDERER_PREFLIGHT:'0',AON_CROWD_LEADER_FIXTURE:file})
 assert.match(log,/OpenGL API .*Compatibility.*llvmpipe/,'actual attribution software OpenGL renderer')
 assert.match(log,/^Pass: actual renderer exact nonempty MultiMesh roundtrip all four flag combinations$/m)
 const results=log.split(/\r?\n/).filter(l=>l.startsWith('AON_CROWD_GAZE_CANDIDATE_RESULT ')).map(l=>JSON.parse(l.slice('AON_CROWD_GAZE_CANDIDATE_RESULT '.length)))
 assert.deepEqual(results.map(r=>r.actual_workers),[167,167,668,668,2000,2000])
 assert.deepEqual(results.map(r=>r.mode),['whole_step','ordinary_three_slices','whole_step','ordinary_three_slices','whole_step','ordinary_three_slices'])
 for(const r of results){
  assert.equal(r.all_exact,true)
  assert.equal(r.packets,32)
  assert.equal(r.sample_count,128)
  assert.ok(['whole_step','ordinary_three_slices'].includes(r.mode))
 }
 console.log('AON_CROWD_GAZE_CANDIDATE_COMPLETE',head,'actual 448/12/2000, 32 packets, exact actual prior/candidate native scope parity; CPU only')
}finally{fs.rmSync(td,{recursive:true,force:true})}
