// Draws single shared vehicles for a look, without the full bake: writes
// <folder>/<unit>.png (HUD portrait) and <unit>-<degrees>.png with the turret raised.
//   node tools/bake_unit.mjs /tmp/look tyulpan,dongfeng 0,.7,1.42
import fs from 'node:fs'
import {types} from '../engine/sim.mjs'
import {previewVehicles} from './kit.mjs'
const [folder='/tmp/look',units='tyulpan,dongfeng',raise='0']=process.argv.slice(2)
fs.mkdirSync(folder,{recursive:true})
previewVehicles(units.split(','),raise.split(',').map(Number),types,folder)
