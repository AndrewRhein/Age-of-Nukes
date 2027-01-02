// Actual predecessor captures; the integrated clearance fix may change labor timing.
// No cross-version same-tick comparator here: the isolated HP gate stays intact.
import assert from 'node:assert/strict'
import {decode,encode} from '../engine/save.mjs'
import {spec} from '../engine/doctrine.mjs'
import {manifest,savedBytes} from './civilian_historical_fixture.mjs'
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b)
assert.deepEqual(manifest.building.map(x=>x.civ),[0,2,8])
for(const row of manifest.building){
 const w=decode(savedBytes(row)),p=w.players[0],o=w.ids[row.site.id],hq=w.ids[row.hq.id]
 assert.equal(w.tick,row.tick);assert.equal(p.civ,row.civ);assert.equal(p.hq,hq);assert.equal(o.k,'market')
 assert.deepEqual([hq.hp,hq.max],[row.hq.hp,row.hq.max])
 assert.deepEqual([o.hp,o.max,o.build,o.planPaid],[row.site.hp,row.site.max,row.site.build,row.site.planPaid])
 assert.deepEqual(p.stock,row.stock);assert(w.ids[row.worker]?.k==='worker')
 const newSiteControl=decode(encode(w)),newHome=newSiteControl.add(0,'home',70,70)
 assert.equal(newHome.max,spec({civ:row.civ,era:1},'home').hp);near(newHome.hp,newHome.max)
 assert.equal(decode(encode(newSiteControl)).ids[newHome.id].max,newHome.max)
 const restored=decode(encode(w)),r=restored.ids[o.id],rp=restored.players[0],rh=restored.ids[hq.id]
 assert.deepEqual([r.hp,r.max,r.build,r.planPaid,rp.stock],[o.hp,o.max,o.build,o.planPaid,row.stock])
 assert.deepEqual([rh.hp,rh.max],[row.hq.hp,row.hq.max])
 const spent=rp.record.spent,begin=restored.tick
 while(r.build&&restored.tick-begin<1600)restored.step()
 assert(!r.build,'historical paid site did not finish')
 assert.equal(r.max,row.site.max,'historical site max silently changed');near(r.hp,r.max)
 assert.deepEqual(rp.stock,row.stock,'historical paid construction charged again')
 assert.equal(rp.record.spent,spent,'historical paid receipt charged again')
 const end=decode(encode(restored));assert.deepEqual([end.ids[r.id].hp,end.ids[r.id].max,end.players[0].stock],[r.hp,r.max,row.stock])
 console.log('historical civ',row.civ,'paid market completion',restored.tick,'historic max',r.max)
}
console.log('Pass: three exact predecessor civilian paid saves retained historical HP and receipts through actual completion')
