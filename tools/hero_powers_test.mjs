// node tools/hero_powers_test.mjs [id]: every invented hero's power, or just one.
// A hero's own expectations live in tools/hero_powers/h20xx.mjs: export default ({w,p,hero,foe,cast,run,add,assert}) => {...}
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {World} from '../engine/sim.mjs'
import {callStrike} from '../engine/frontier.mjs'
import {heroPowers,bot} from '../engine/hero_powers/index.mjs'
import {inventedHeroes} from '../engine/heroes.mjs'
import {strikeRemaining} from '../engine/hero_power_status.mjs'
const only=+process.argv[2]||0,table=fs.readFileSync(new URL('../invented_heroes.gd',import.meta.url),'utf8')
assert.deepEqual(Object.keys(heroPowers).map(Number),[...inventedHeroes],'one power per invented hero')
export function stage(id){
 const w=new World({players:[{name:'Blue',civ:1},{name:'Red',civ:2}],map:0,seed:194},true)
 const p=w.players[0],foe=w.players[1];p.heroModel=id
 const hero=w.owned.find(u=>u.i===p.id&&u.k==='president')
 const add=(seat,k,dx,dy)=>{const u=w.add(seat,k,hero.x+dx,hero.y+dy);w.recount();return u}
 const run=n=>{for(let i=0;i<n;i++)w.step()}
 const cast=(dx=0,dy=0)=>callStrike(w,hero,hero.x+dx,hero.y+dy)
 return {w,p,foe,hero,add,run,cast,assert}
}
let n=0
for(const id of inventedHeroes){
 if(only&&id!==only)continue
 const d=heroPowers[id]
 assert(table.includes(`"power":${JSON.stringify(d.name)},"text":${JSON.stringify(d.text)}`),id+': the chooser text differs from the engine')
 assert(d.cooldown>=300&&d.cooldown<=900&&d.radius>0&&d.radius<=16&&d.text.length<=110,id+': card limits')
 const file=new URL('./hero_powers/h'+id+'.mjs',import.meta.url)
 assert(fs.existsSync(file),id+': no test')
 const s=stage(id);await (await import(file)).default(s);n++
 // Two worlds given the same orders stay identical.
 const twin=()=>{const s=stage(id);for(let i=0;i<5;i++){s.add(0,'rifle',1+i*.4,1);s.add(1,'rifle',2+i*.4,3)};s.cast(2,2);s.run(120);return JSON.stringify(s.w.owned.map(u=>[u.id,u.k,u.x,u.y,u.hp]))}
 assert.equal(twin(),twin(),id+': not deterministic')
}
console.log('Pass: '+n+' invented hero powers')
