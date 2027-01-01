// Bakes only the national soldiers, for a look at their sheets without the whole
// bake: node tools/bake_elites.mjs [unit ...]. Writes art/infantry_<unit>.png.
import {bakeElites} from './kit.mjs'
import {types} from '../engine/roster.mjs'
const catalog={},only=process.argv.slice(2)
bakeElites(catalog,types,only.length?only:undefined)
for(const [k,m] of Object.entries(catalog))console.log(k,m.texture,m.dirs+' x '+m.poses,'span',m.span.toFixed(2),'clips',JSON.stringify(m.clips))
