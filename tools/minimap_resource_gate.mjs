// Reproducible local native resource-overview correctness and CPU samples.
// Timings are descriptive, not flaky pass/fail thresholds.
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(process.cwd(),'.minimap-fixtures-'))
try{
 const env={...process.env,CIVS:'none',AON_QA_DELTA_FIXTURE:'1',AON_QA_SCORE_PRIVACY:'1',AON_QA_HUD_SUMMARY:'1',AON_MINIMAP_FIXTURE_DIR:dir}
 const run=spawnSync(process.execPath,['tools/minimap_resource_fixture.mjs',dir],{stdio:'inherit',env,timeout:120000})
 assert.equal(run.status,0,'actual generated civilian fixture')
 const marks=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/selection_marks_test.gd'],{encoding:'utf8',env,timeout:60000})
 process.stdout.write(marks.stdout ?? '')
 process.stderr.write(marks.stderr ?? '')
 assert.equal(marks.status,0,'actual crowd selection and field marks')
 assert.doesNotMatch(marks.stderr,/ERROR:/)
 assert.equal(marks.stdout.match(/"case":"unchanged selection and field marks"/g)?.length,6,'local and full selections at all three sizes')
 const scoreRoot=join(dir,'score-profile')
 mkdirSync(scoreRoot,{recursive:true})
 const score=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/minimap_score_test.gd'],{stdio:'inherit',env:{...env,XDG_DATA_HOME:scoreRoot,AON_SCORE_PROFILE_ROOT:scoreRoot},timeout:120000})
 assert.equal(score.status,0,'actual native public score layout, input and isolated profile')
 const native=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/minimap_resource_performance.gd'],{stdio:'inherit',env,timeout:120000})
 assert.equal(native.status,0,'actual native minimap geometry parity')
 const supply=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/resource_geometry_invalidation_test.gd'],{stdio:'inherit',env,timeout:120000})
 assert.equal(supply.status,0,'actual native unchanged resource geometry cache and source events')
 const chart=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/unchanged_chart_test.gd'],{stdio:'inherit',env,timeout:120000})
 assert.equal(chart.status,0,'actual native unchanged chart and redraw correctness')
 const delta=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/snapshot_reconcile_performance.gd'],{stdio:'inherit',env,timeout:180000})
 assert.equal(delta.status,0,'actual native incremental snapshot presentation parity')
 const viewport=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/viewport_coalescing_test.gd'],{stdio:'inherit',env,timeout:120000})
 assert.equal(viewport.status,0,'native viewport parity across coalesced packets')
 const camera=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/viewport_camera_cull_test.gd'],{encoding:'utf8',env,timeout:120000})
 process.stdout.write(camera.stdout ?? '')
 process.stderr.write(camera.stderr ?? '')
 assert.equal(camera.status,0,'native ordered horizontal camera cull parity')
 assert.doesNotMatch(camera.stderr,/ERROR:/)
 const hud=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/hud_owned_rows_test.gd'],{stdio:'inherit',env,timeout:120000})
 assert.equal(hud.status,0,'actual native ordered HUD owned-row index and fallback parity')
 const library=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/library_game_entry_memory_test.gd'],{encoding:'utf8',env,timeout:120000})
 process.stdout.write(library.stdout ?? '')
 process.stderr.write(library.stderr ?? '')
 assert.equal(library.status,0,'native model library match-entry lifetime')
 assert.doesNotMatch(library.stderr,/ERROR:/)
 assert.match(library.stdout,/Library native match-entry lifetime QA passed\./)
 console.log('Pass: actual generated local bridge resource overview, native marker, chart redraw and incremental reconciliation parity')
}finally{rmSync(dir,{recursive:true,force:true})}
