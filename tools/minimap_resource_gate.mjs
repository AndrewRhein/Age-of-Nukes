// Reproducible local native resource-overview correctness and CPU samples.
// Timings are descriptive, not flaky pass/fail thresholds.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(process.cwd(),'.minimap-fixtures-'))
try{
 const env={...process.env,CIVS:'none',AON_MINIMAP_FIXTURE_DIR:dir}
 const run=spawnSync(process.execPath,['tools/minimap_resource_fixture.mjs',dir],{stdio:'inherit',env,timeout:120000})
 assert.equal(run.status,0,'actual generated civilian fixture')
 const native=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/minimap_resource_performance.gd'],{stdio:'inherit',env,timeout:120000})
 assert.equal(native.status,0,'actual native minimap geometry parity')
 const chart=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/unchanged_chart_test.gd'],{stdio:'inherit',env,timeout:120000})
 assert.equal(chart.status,0,'actual native unchanged chart and redraw correctness')
 console.log('Pass: actual generated local bridge resource overview, native marker and chart redraw parity')
}finally{rmSync(dir,{recursive:true,force:true})}
