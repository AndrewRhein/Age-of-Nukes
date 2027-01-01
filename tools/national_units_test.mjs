import assert from 'node:assert/strict'
import {types,nations,builtIn} from '../engine/sim.mjs'
import {spec,offered} from '../engine/doctrine.mjs'
import {advantage} from '../engine/ballistics.mjs'

// A nation's own product list can replace a shared one (the Fortress), so a
// unit it alone may field must still be on sale somewhere.
const units=Object.values(types).filter(d=>!d.b&&!d.tech&&d.facility&&!d.transient&&!d.magicLocal&&!d.visualTest&&Object.values(types).some(b=>b.b&&b.train?.includes(d.k)))
for(let civ=0;civ<builtIn;civ++)for(const d of units){
 if(!offered(civ,d.k))continue
 assert(Object.values(types).some(b=>b.b&&spec({civ},b.k).train?.includes(d.k)),nations[civ][0]+' has nowhere to train '+d.k)
}
console.log('Pass: every nation can train each unit it is offered')

// Breaching tools work on hulls and walls; ordinary blades do not.
for(const k of ['tank','bunker','heavyTank'])assert(advantage('breacher',k)>=1.5&&advantage('raider',k)<=.3,k)
assert(advantage('breacher','rifle')<=advantage('raider','rifle'))
console.log('Pass: breachers smash armor and buildings, other melee troops do not')
