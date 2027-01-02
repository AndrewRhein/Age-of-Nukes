import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
const root=resolve(process.argv[2]||'.')
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim()
const source='5aa53a59b9543166538fa3af76e6f02d9879d4dc',tree='4ea476b9235711d771df5371bae54e1ec6900954'
assert.equal(process.version,'v22.17.0');assert.equal(git('rev-parse','HEAD'),source);assert.equal(git('rev-parse','HEAD^{tree}'),tree);assert.equal(git('status','--porcelain','--untracked-files=no'),'')
const get=f=>import(pathToFileURL(join(root,'engine',f)))
const {World,types}=await get('sim.mjs'),{price}=await get('roster.mjs'),{Results}=await get('results.mjs'),{encode}=await get('save.mjs'),{front}=await get('conquest.mjs')
const hash=b=>createHash('sha256').update(b).digest('hex'),pack=w=>{const b=encode(w);return {sha256:hash(b),bytes:b.length,gzip:gzipSync(b,{level:9}).toString('base64')}}
const building=[],scout=[]
for(const [civ,seed] of [[0,329],[2,41],[8,752]]){
 const w=new World({players:[{civ,bot:false},{civ:1,bot:false}],seed,map:0,size:0,mode:0,peace:true,era:1})
 const p=w.players[0];w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();w.wild=[];w.carcasses=[]
 p.stock=[1000,3000,1500,0,1000]
 const u=w.add(0,'worker',89,84),a=w.snap('market',90,84)
 w.recount();w.results=new Results(w);assert(w.site('market',a,0));w.command(0,{kind:'build',ids:[u.id],what:'market',x:a.x*100,y:a.y*100})
 const o=w.owned.find(o=>o.k==='market');assert(o?.build&&o.planPaid);assert.deepEqual(o.planPaid,price(p,'market'))
 for(let t=0;t<150;t++)w.step()
 assert(o.build>0&&o.build<480)
 p.hq.hp=p.hq.max*.42
 building.push({civ,seed,tick:w.tick,hq:{id:p.hq.id,hp:p.hq.hp,max:p.hq.max},site:{id:o.id,hp:o.hp,max:o.max,build:o.build,planPaid:o.planPaid},stock:p.stock.slice(),worker:u.id,save:pack(w)})
}
for(const [civ,seed] of [[0,41],[3,329],[8,752]]){
 const w=new World({players:[{civ},{civ}],mode:1,conquest:true,seed,map:0,size:0,resources:1,pop:500,hard:true})
 const camp=w.owned.find(o=>o.i===0&&o.k==='camp'&&!o.build);assert(w.orders(camp).includes('scout'));w.command(0,{kind:'train',what:'scout',ids:[camp.id],x:0,y:0,target:0});assert(camp.q.some(q=>q.k==='scout'))
 front(w)
 const inherited=w.owned.filter(o=>o.k==='scout').map(o=>[o.id,o.i,o.k,o.hp,o.sq??null]);assert(inherited.length)
 scout.push({civ,seed,camp:camp.id,queue:camp.q,inherited,save:pack(w)})
}
const out={source,tree,node:process.version,sourceFileHashes:Object.fromEntries(['sim.mjs','roster.mjs','save.mjs','conquest.mjs'].map(f=>[f,hash(readFileSync(join(root,'engine',f)))])),building,scout}
// Store test-only compressed captures separately to keep the manifest small.
const dest=resolve(process.argv[3]||'tools/fixtures/civilian-pc323');mkdirSync(dest,{recursive:true})
for(const group of ['building','scout'])for(const item of out[group]){
 const raw=Buffer.from(item.save.gzip,'base64'),name=group+'-'+item.civ+'.save.gz'
 writeFileSync(join(dest,name),raw)
 item.save={sha256:item.save.sha256,bytes:item.save.bytes,file:name,gzipSha256:hash(raw)}
}
const priorAtlas=JSON.parse(readFileSync(join(root,'data','atlas.json'),'utf8'))
out.movement=Object.fromEntries(Object.entries(priorAtlas.types).filter(([,d])=>Number.isFinite(d.speed)).map(([k,d])=>[k,{speed:d.speed,national:priorAtlas.nations.map((_,civ)=>d.national?.[civ]?.speed??d.speed)}]))
writeFileSync(join(dest,'manifest.json'),JSON.stringify(out,null,2)+'\n')
console.log('Historical captured',building.length,scout.length)
