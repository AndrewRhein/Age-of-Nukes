// Strict parity on actual local bridge fixtures; timings are descriptive.
// Immutable test-only baselines are exact Git blobs (see fixtures README).
import assert from 'node:assert/strict'
import {copyFileSync,mkdtempSync,mkdirSync,readFileSync,rmSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'aon-ui-legacy-profiles-'))
const root='tools/fixtures/ui-profile-baselines'
function run(app,args,env,timeout,label){
 const child=spawnSync(app,args,{encoding:'utf8',env,timeout,maxBuffer:16*1024*1024})
 process.stdout.write(child.stdout ?? '')
 process.stderr.write(child.stderr ?? '')
 assert.equal(child.status,0,label)
 assert.doesNotMatch((child.stdout ?? '')+(child.stderr ?? ''),/ERROR:/)
 return child.stdout ?? ''
}
function oracle(name,sha){
 const path=join(dir,name)
 copyFileSync(join(root,name+'.txt'),path)
 assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),sha,'immutable exact '+name+' baseline')
 return path
}
try{
 const worker=oracle('worker_board.gd','bc5c6c8392a3242ed514fb906ead87b6fc8f25ea18b9cc7aaaddf0e241b35fd3')
 const freight=oracle('freight_board.gd','7897bb677be568f2d14f18fdfe0c94bd23d1346e39f5329cd0f7a229cf709098')
 const command=oracle('command.gd','25ceeab5dba844faac566993e2cdeaf2d8831ea14072c5aeff885cad1227b9c4')
 const fixture=join(dir,'fixtures')
 const env={...process.env,CIVS:'none',AON_QA_HUD_SUMMARY:'1',AON_QA_DELTA_FIXTURE:'1',AON_QA_SCORE_PRIVACY:'1',AON_MINIMAP_FIXTURE_DIR:fixture,AON_BOARD_BASELINE:worker,AON_FREIGHT_BOARD_BASELINE:freight,AON_PRODUCTION_BASELINE:command,AON_MARKER_BASELINE:command}
 const steps=[
  ['worker_dashboard_profile.gd','PASS dashboard exact ordered row parity'],
  ['production_navigation_profile.gd','PASS production navigation and overview ordered parity'],
  ['minimap_marker_profile.gd','Pass: exact ordered native minimap markers']
 ]
 run(process.execPath,['tools/minimap_resource_fixture.mjs',fixture],env,120000,'actual bridge opening, private view and eight deltas')
 for(const [script,marker] of steps){
  const profile=join(dir,script);mkdirSync(profile,{recursive:true})
  const log=run('godot',['--headless','--audio-driver','Dummy','--path','.','--script','tools/'+script],{...env,XDG_DATA_HOME:profile,XDG_CONFIG_HOME:profile,XDG_CACHE_HOME:profile},240000,script)
  assert.equal(log.split(/\r?\n/).filter(line=>line===marker).length,1,script+' exact native parity receipt')
 }
 console.log('Pass: worker and freight dashboards, production navigation and roster, full minimap marker rebuilds against exact pinned native baselines')
}finally{rmSync(dir,{recursive:true,force:true})}
