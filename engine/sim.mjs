import {authorized,riotStep,suppressed,statusTick} from './operations.mjs'
import * as recruitment from './recruitment.mjs'
import {canSubmitEra,completedGovernment} from './government_centers.mjs'
import {civicReview} from './civic_review.mjs'
import * as prosperity from './prosperity.mjs'
import {percent as handicapPercent,localHandicaps,workerTarget,localSeatEras,normalizedSeatEras,scaleNeutralDeposits} from './handicaps.mjs'
import {dealHeroes,openingHero,localHeroRecruitment,replacementHero,completedHeroIdentity} from './heroes.mjs'
import {heroMeleeTarget,attackCooldown,startAttackCooldown} from './hero_melee.mjs'
import {mentorDelivery,mentorPulse,indexActiveHeroes,startWorkday,workdayLabor} from './hero_leadership.mjs'
import {standing,standings,scale} from './investment.mjs'
import * as frontier from './frontier.mjs'
import * as civic from './initiatives.mjs'
import {advance as advanceScenarioTriggers} from './scenario_triggers.mjs'

import * as battlePowers from './battle_powers.mjs'
import {magicEnabled,mudEnabled} from './match_options.mjs'
import * as influence from './powerbook.mjs'
import * as districts from './districts.mjs'
import * as annex from './depot_annex.mjs'
import {municipalRoom,municipalLabor,municipalRepair} from './municipal.mjs'
import * as invoker from './invocation.mjs'
import * as domeSurge from './dome_surge.mjs'
import * as prophetSpells from './prophet_spells.mjs'
import * as abilityOrders from './ability_orders.mjs'
import {startRecord,sample,message as dispatchMessage,complete,damage} from './dispatch.mjs'
import * as strategic from './strategic.mjs'
import {islandMap,TEAM_ISLANDS} from './islands.mjs'
import {nationLimits,setEpoch,tier,applyTier,requirement,income,MONEY,resources} from './rules.mjs'
import {spec,label,trait,offered,factoryRate,isPiece,minelayers} from './doctrine.mjs'
import * as mines from './mines.mjs'
import * as scorpion from './scorpion.mjs'
import * as naval from './naval.mjs'
import * as air from './airfields.mjs'
import * as transport from './transport.mjs'
import {advantage,indirect,launch,resolve,shoot,land,arrive} from './ballistics.mjs'
import {reserve,connect,repair,refresh,pump,supplyBase} from './oil.mjs'
import {fitSquad,prepareRanks,marchRank,dressRanks,SPACING as SQUAD_SPACING} from './ranks.mjs'
import {placeSquad,squadPopulation} from './squad_production.mjs'
import {selectCommand,queueCohorts,releaseQueued} from './squad_commands.mjs'
import {passing,STRIDE,exits,crewTraffic,clearStep,indexTraffic,bucketIndex,resetBuckets,steer,sail,carryWay,detour,gateStep,hullRadius,hullLength,reach,face,convoy,pace,makeWay,stalled} from './traffic.mjs'
import {barrier,buildLine,gateDoor,gateGap,gatePanel,GATE} from './barriers.mjs'
import {commandBase} from './commander.mjs'
import {deploy} from './conquest.mjs'
import {regions,regionKey,nearest,workerNearest} from './regions.mjs'
import {marchPath,approach,medium} from './march.mjs'
import {mounts} from './mounts.mjs'
import {begin,afterBuild,buildDistance,clearWay,reservedSites,setPriority,constructionHold} from './construction.mjs'
import {civilianPlan,planReceipt,refundCivilianPlan} from './plan_receipts.mjs'
import {finiteFarms,initialField,finalizeOpeningFields,exhaustedField,finishFieldHarvest,plantField,replantField,keepFieldSupplyWait} from './finite_farms.mjs'
import {unifiedRoads,buildInfrastructure} from './infrastructure.mjs'
import {buildHousing} from './housing_planner.mjs'
import {fullUnloadMark} from './civilian_haul_reallocation.mjs'
import {walkTo,closeIn,stand} from './labor.mjs'
import {activeCivilianHaulGoal,REACH,claimField,fieldOwner,access,dropFor,deliver,expireLoads,unloadCargo,assignment,startPatch,fieldPlan,distribute,resumeGather,assignIdle,setGatherSource} from './economy.mjs'
import {plate,startTrade,sameTradeAssignment,tradeStep,paved,truckExit,onRoad} from './trade.mjs'
import * as market from './market.mjs'
import {workTicks,farmWorkTicks,capacity,felled,gatheringPace} from './gathering.mjs'
import {placeMud,mudPace,MUD_PACE} from './mud.mjs'
import {geographicMap,geographicIslands,geographicResources,geographicHill,geographicTerrain,GEOGRAPHIC_SIZE} from './geographic_maps.mjs'
import {startPoints,mapEdge,desert,desertPlan,terrainAt,prepareTerrainInputs,prepareIslandTerrain,placeDesert,plenty,classic,alliances,ringLayout,spin,RIVER_VALLEY,ALPINE_PASS,WILLOW_MARSH,willowMeadowClear,alpinePlan,alpinePassClear,pine} from './maps.mjs'
import {checkScenarioRoom,VERSION2} from './scenario_data.mjs'
import {applyScenarioWorld,scenarioBases,scenarioOpeningSite} from './scenario_world.mjs'
import {install as installScenarioTriggers} from './scenario_triggers.mjs'
// All simulation changes run in fixed 100 ms steps. Only player orders travel over the wire.
// The edge of the current battlefield in tiles. Every module reads these live
// bindings; a world selects its own size whenever it is built or stepped, so
// matches of different sizes can share a process.
export let N=208,mid=N/2
export function useSize(n){N=n;mid=n/2}
export const POP=2000, T=10, clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), cell=(x,y)=>Math.floor(x)+N*Math.floor(y);
// Secondary clock is local and opt-in. Keep the primary Time-limit
// option and all scripted/online room representations exactly as before.
export function secondaryDeadlineMinutes(room){
 if(room.code||room.city||room.front||room.stress||room.deathMatch||room.regicide||
    room.mode!=null&&![0,1].includes(room.mode)||
    !['conquest','hq','prosperity'].includes(room.victory??'conquest'))return 0
 return [15,30,45,60,90].includes(room.secondaryDeadline)?room.secondaryDeadline:0
}
// Player colours, one per seat. Seats use them in order unless the setup screen picks others.
export const colors=['#3687ff','#f2574c','#00c198','#edb12b','#a65ee8','#35d0e3','#ff8a2b','#b9b9b9','#ff6fc0','#94673a','#a3dd2f','#8c1f43']
const GOD_STOCK=999999,DEFEND_RANGE=4
import {types,price,swivels,sight,foot,excludedFlyingPlane,canBuild,liveConstructionReason,QUEUE_LIMIT,maps,queueMembers,queuePopulation,queuePrice} from './roster.mjs'
import {slots,fit,formations,common,formationEnvelope} from './formations.mjs'
export * from './roster.mjs'
// The match's random numbers. The state rides on the function, so a copied
// match (engine/clone.mjs) draws the same numbers as the original.
export function rng(seed){
 const next=()=>((next.state=(Math.imul(1664525,next.state)+1013904223)>>>0)/4294967296)
 next.state=seed
 next.copy=()=>rng(next.state)
 return next
}
const dirs=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]],round=x=>Math.round(x*10000)/10000;
export const basepoints=classic;
function yieldsTo(unit,other,tick){
 if(!unit.yieldLeft)return false
 if(unit.move)return true
 if(unit.giveWay)return other.move&&other.i===unit.i&&other.blockedAt>=tick-1
 return !other.move
}
// Heavy tanks run over enemy infantry.
// How far a squad's soldier may stray from the middle of its squad, in
// tiles, and how far apart soldiers stand in a squad's block.
const SQUAD_LEASH=2.42,SQUAD_FIGHT=2.68,SQUAD_REJOIN=3.1
export {SQUAD_LEASH}
// Let a compact squad finish the turn before it spreads out to fire.
// Mixed orders need an earlier handoff for their wider formation.
// Keep squads approaching a fixed footprint together for one more tile
// before the front files break off and block the others' firing lanes.
const firingApproach=(p,u)=>spec(p,u.k).range+(u.march?.ranked?2:u.march?.site?4:5)
const sharesPursuit=u=>u.stance==='aggressive'&&!u.escort&&
 (u.job==='advance'||u.job==='idle'&&!u.route.length)
const paceRanks=a=>a.march?.pursuit||a.patrol&&a.job==='advance'
// Hulls turn on the spot when the way ahead is more than this far off
// their nose (radians), at this rate per tick.
const PIVOT=1.3,PIVOT_RATE=.26
const TRAMPLERS=new Set(['heavyTank','superTank'])
// Approach and swing at the same point, including the individual panels
// of a diagonal gate. Mobile reach is already measured along the center line.
function meleePoint(u,t){
 if(!t.b)return t
 const panel=t.diagonal?gatePanel(t,u.x,u.y):0
 const x=t.x+panel*(t.diagonal||0),y=t.y+panel
 const hx=t.diagonal?.5:(t.span||t.size)/2,hy=t.diagonal?.5:t.size/2
 return {x:clamp(u.x,x-hx,x+hx),y:clamp(u.y,y-hy,y+hy)}
}
export class World{
 constructor(room,allowGod=false){
 // Online only a room that allows cheats has god mode, for everyone in it.
 this.allowGod=!room.scenario&&room.victory!=='prosperity'&&(room.code?!!room.cheats:allowGod)
 if(room.scenario)checkScenarioRoom(room)
 const geo=geographicMap(room.map)
 if(geo)room.size=GEOGRAPHIC_SIZE
 useSize(this.n=mapEdge(room))
 this.islands=islandMap(room.map)||geographicIslands(room.map)
 if(room.victory==='wonder'||room.victory==='defend'){
  this.wonder={cost:[0,800,600,0,1000],duration:180*T,hold:room.victory==='defend'?300*T:0,sites:[]}
 }
 if(room.victory==='hill'){
  // Keep the terrain intact. On the two lake maps include the banks,
  // so ground forces approaching from any direction can hold the zone.
  const lake=room.map===2?23:room.map===4?15:0
  this.hill={...(geo?geographicHill(room.map):{x:mid,y:mid}),radius:9+Math.ceil(lake*N/208),side:-1,contested:false,held:0,goal:180*T}
 }
 // Alliance key per seat: teammates share one, free-for-all seats keep their own.
 this.alliance=alliances(room)
 if(room.victory==='prosperity')this.prosperity=prosperity.create(room.minutes,this.alliance)
 this.teams=new Set(this.alliance).size<this.alliance.length
 this.roadVersion=0;this.layout=0;this.room=room;this.tick=0;this.last=0;this.objs=[];this.owned=[];this.ids={};this.players=[];this.contacts=new Map();this.droneTargets=new Map();this.strikes=[];this.shells=[];this.hits=[];this.fx=[];this.notes=[];this.chat=[];this.win=-1;this.market=market.createMarket();this.random=rng(room.seed);
 const rand=this.random;this.land=new Uint8Array(N*N);this.block=new Int32Array(N*N);this.fields=new Int32Array(N*N);this.terrain=new Float32Array(N*N);
 // Match options. Defaults reproduce the original large maps and rules.
 this.pop=clamp(Math.round(+room.pop||POP),25,POP)
 const v2=room.scenario?.version>=VERSION2?room.scenario:null
 const blank=v2?.template.kind==='blank',minimal=v2?.template.opening==='minimal'
 const generated=startPoints(room,basepoints,mid)
 const bases=this.bases=v2?scenarioBases(v2,generated,N):generated
 const plan=!blank&&desert(room.map)?desertPlan(room,bases,mid):null
 const islandTerrain=!blank&&!geo&&this.islands?prepareIslandTerrain(room,mid,bases):null
 const prepared=!blank&&!geo?prepareTerrainInputs(room,mid,plan):null
 if(geo&&!blank)geographicTerrain(room.map,this.terrain,this.land)
 else for(let j=0;j<N*N;j++){
 const d=blank?3:terrainAt(room,j%N+.5,(j/N|0)+.5,mid,bases,plan,islandTerrain,prepared)
 this.terrain[j]=d;this.land[j]=+(d>=0);
 }
 this.mud=placeMud(this,room,bases,N,mid,!mudEnabled(room)||blank||geo||!!room.scenario||this.islands)
 this.oilLand=new Int32Array(N*N);this.reserves=new Map();this.oilDirty=true
 const gatherPace=localHandicaps(room)&&room.mode!==6?gatheringPace(room.gatherPace):100
 const alpine=!blank&&room.map===ALPINE_PASS?alpinePlan(room,bases,N):null
 if(alpine)frontier.installRidges(this,alpine.ridges)
 const passClear=alpine?(x,y,pad=0)=>alpinePassClear(alpine,x+.5,y+.5,N,pad):null
 room.players.forEach((m,i)=>{
 const [x,y]=bases[i],p={...m,id:i,record:startRecord(),dispatch:[],god:false,stock:[435,555,360,205,300],taxCarry:0,limits:nationLimits(m.civ),known:new Set(),sites:{},era:0,dead:false,tech:{},next:0};delete p.battleBook;this.players.push(p);
 // The match-wide value is copied onto each seat only when customized.
 // Never trust per-seat input or change the default/online opening object.
 if(gatherPace!==100)p.gatherPace=gatherPace;else delete p.gatherPace
 if(trait(p,'net'))p.net=new Map()
 p.origin={x:x+.5,y:y+.5}
 const opening=(k,X,Y)=>v2||geo?scenarioOpeningSite(this,i,k,X,Y):this.add(i,k,X,Y)
 p.hq=opening('hq',x+.5,y+.5);
 if(!minimal){opening('home',x-5,y+1);opening('camp',x+1.5,y-5.5);opening('farm',x+6.5,y-.5);opening('field',x+10.5,y-.5);}
 const reserved=reserve(this,x+6,y-6);p.pad=this.reserves.get(cell(x+6,y-6));p.cuts=new Set()
 if((v2||geo)&&!reserved)throw Error('Seat '+(i+1)+' has no legal starting oil field. Choose another start.')
 if(minimal)return
 let sources=[];
 for(let [dx,dy,r] of [[-4,6,0],[-5,-4,1],[-1,7,2]]){
 let group=[];
 for(let k=0;k<(r===1?15:4);k++){
 for(let a=0;a<60;a++){
 let X=x+dx+Math.round((rand()-.5)*(r===1?5:2)),Y=y+dy+Math.round((rand()-.5)*(r===1?5:2));
 if(this.free(X,Y)){group.push(this.node(X,Y,r));break}
 }}
 sources.push(group);
 }
 // The camera looks from +x,+y: start every worker on the two sides that face it.
 for(let h=0;h<8;h++){
 let r=h%3,n=sources[r][h<4?0:1]||sources[r][0],s=this.add(i,'worker',x+[.5,3.5,1.5,3.5,-1.5,3.5,-.5,3.5][h],y+[3.5,1.5,3.5,.5,3.5,-.5,3.5,-1.5][h]);if(this.block[cell(s.x,s.y)]){s.x=x+2.5;s.y=y+3.5}if(n&&p.bot)this.order(s,n.x,n.y,n)
 }
 const guard=this.newSquad()
 for(let h=0;h<3;h++)this.add(i,'rifle',x+2.85+h*.6,y+5.1-h*.6).sq=guard
 let armor=this.add(i,'tank',x+6,y+3);armor.angle=-.37;
 if(room.regicide){p.commandTank=armor.id;armor.stance='stand'}
 let best=1e6,sx,sy;
 const openingBoats=geo?this.owned.filter(o=>types[o.k]?.sea):[]
 for(let j=0;j<N*N;j++){
 if(this.terrain[j]>-1.75)continue;
 let X=j%N+.5,Y=Math.floor(j/N)+.5;
 let score=(X-x)**2+(Y-y)**2+Math.abs(X-Y-x+y)*10;
 // A non-improving candidate never changes the original row-major winner.
 // Only improving deep-water tiles need the existing spacing predicate.
 if(score<best&&(!geo||!openingBoats.some(o=>Math.hypot(o.x-X,o.y-Y)<2))){best=score;sx=X;sy=Y}
 }
 // Inland maps can lack open water within reach of a start.
 if(sx!==undefined){let boat=this.add(i,'boat',sx,sy);boat.angle=-.46}
 
 });
 if(room.conquest&&!room.stress){
  this.recount()
  for(const p of this.players){deploy(this,p);this.recount()}
  for(const u of this.army)applyTier(u,this.players[u.i],types[u.k])
 }
 if(geo){
  for(const [x,y,kind,stock] of geographicResources(room.map)){
   if(!this.free(x,y))throw Error('Geographic resource overlaps ordinary opening at '+x+','+y)
   if(kind==='oil'){
    if(!reserve(this,x,y))throw Error('Geographic oil reserve cannot be placed at '+x+','+y)
    const a=this.reserves.get(cell(x,y));a.stock=a.initialStock=stock
   }else{
    const r={food:0,timber:1,steel:2}[kind],o=this.node(x,y,r)
    o.stock=o.initialStock=stock
   }
  }
  this.kit(bases,rand)
 }else if(!blank){
 if(plan)placeDesert(this,plan,N,rand,reserve,bases)
 else if(ringLayout(room)||room.map===RIVER_VALLEY||room.map===ALPINE_PASS||room.map===WILLOW_MARSH){this.kit(bases,rand,passClear);this.scatter(bases,rand,room.map===WILLOW_MARSH?(x,y,pad=0)=>willowMeadowClear(room,x+.5,y+.5,mid,pad):passClear)}
 else for(let i=0;i<Math.round(520*(N/208)**2);i++){
 let x=12+rand()*(N-24)|0,y=12+rand()*(N-24)|0,r=i%6<3?1:i%6===3?2:i%6===4?3:0;
 if(r===3){
  // Use a smaller number of paired outlying deposits. Preserve the
  // starting well and avoid consuming random numbers used for terrain.
  const away=(x,y)=>bases.every(([a,b])=>Math.hypot(x-a,y-b)>22)
  if(i%12===4&&away(x,y)&&reserve(this,x,y)){
   for(const [dx,dy] of [[6,0],[0,-6],[-6,0],[0,6]]){
    if(away(x+dx,y+dy)&&reserve(this,x+dx,y+dy,5))break
   }
  }
  continue
 }
 let many=r===1?12+rand()*24:4;
 for(let j=0;j<many;j++){
 let X=Math.round(x+(rand()-.5)*Math.sqrt(many)),Y=Math.round(y+(rand()-.5)*Math.sqrt(many));
 if(this.free(X,Y)&&bases.every(([a,b])=>Math.hypot(X-a,Y-b)>20))this.node(X,Y,r)
 }}
 }
 this.recount();
 if(room.city&&!room.code&&!room.conquest)this.city();
 if((!room.code||room.seats)&&!room.stress)this.options(room)
 if(!room.stress){
  dealHeroes(this.players,room.seed,rng,room)
  openingHero(this.players,room)
  if(!minimal)for(const p of this.players){
   if(!this.spawn(p.hq,'president'))throw Error('No opening hero exit for seat '+p.id)
  }
  this.recount()
 }
 // The normal opening (including hero) is already built. Optional local
 // workforce adjustments never change the ordinary opening's RNG, stock,
 // or other units. No additional worker is forced into blocked ground.
 if(localHandicaps(room)&&Array.isArray(room.seatWorkers)){
  for(const p of this.players){
   const target=workerTarget(room.seatWorkers[p.id])
   if(!target)continue
   const god=p.god
   if(god)this.godMode(p,false)
   const workers=this.owned.filter(o=>o.i===p.id&&o.k==='worker')
   if(target<workers.length){
    const removed=new Set(workers.slice(target).map(o=>o.id))
    this.owned=this.owned.filter(o=>!removed.has(o.id))
    this.objs=this.objs.filter(o=>!removed.has(o.id))
    for(const id of removed)delete this.ids[id]
    this.recount()
   }else{
    for(let n=workers.length;n<target&&p.used+(types.worker.pop||1)<=p.cap;n++){
     if(!this.spawn(p.hq,'worker',false,true))break
     this.recount()
    }
   }
   // This is the first actual population, not a training or loss event.
   p.record.peak=p.used
   if(god)this.godMode(p,true)
  }
 }
 if(blank){this.wild=[];this.cliffs=[];this.wildId=0}
 else frontier.populate(this,alpine)
 scaleNeutralDeposits(this)
 if(room.scenario)applyScenarioWorld(this,room.scenario)
 finalizeOpeningFields(this)
 if(v2?.triggers)installScenarioTriggers(this,JSON.stringify(v2.triggers))
 this.timeline=[];this.interval=300;sample(this)
 }
 // The same outlying resources for every seat on a ring: two woodlines,
 // berries, steel and an oil field, drawn once in each seat's own frame
 // (facing the centre) at 22-28 tiles. A patch that would fall in water or
 // off the map is mirrored across the seat's axis, then pulled closer.
 kit(bases,rand,passClear=null){
  const items=[[1,18],[1,14],[0,6],[2,5],[3,1]]
  const plan=items.map(([r,count],j)=>({r,count,a:j/items.length*Math.PI*2+(rand()-.5)*.6,d:22+rand()*6,
   cells:Array.from({length:count*3},()=>[(rand()-.5)*Math.sqrt(count)*1.7,(rand()-.5)*Math.sqrt(count)*1.7])}))
  for(const [bx,by] of bases){
   const facing=Math.atan2(mid-by,mid-bx)
   // Crowded rings keep each seat's patches nearer its own start.
   const near=Math.min(...bases.filter(o=>o[0]!==bx||o[1]!==by).map(([x,y])=>Math.hypot(x-bx,y-by)))
   const reach=clamp(near/42,.6,1)
   for(const it of plan){
    let done=false
    for(const k of [1,.8,.62,.48])for(const turn of [0,.45,-.45,.9,-.9,1.4,-1.4])for(const side of [1,-1]){
     if(done)break
     const a=facing+side*it.a+turn,cx=bx+.5+Math.cos(a)*it.d*k*reach,cy=by+.5+Math.sin(a)*it.d*k*reach
     if(cx<12||cy<12||cx>N-12||cy>N-12)continue
     // Each patch stays clearly nearer its own start than any other.
     const own=Math.hypot(cx-bx-.5,cy-by-.5)
     if(bases.some(([x,y])=>(x!==bx||y!==by)&&Math.hypot(cx-x-.5,cy-y-.5)<own+6))continue
     if(it.r===3){done=!passClear?.(Math.floor(cx),Math.floor(cy),2)&&reserve(this,Math.floor(cx),Math.floor(cy),9);continue}
     const spots=it.cells.map(([dx,dy])=>[Math.floor(cx+dx),Math.floor(cy+dy)]).filter(([X,Y])=>this.free(X,Y)&&!passClear?.(X,Y))
     // Duplicated sample cells and cells outside the home radius do
     // not count as a full starting patch.
     if(new Set(spots.filter(([x,y])=>Math.hypot(x-bx,y-by)<30).map(([x,y])=>x+y*N)).size<it.count)continue
     let placed=0
     for(const [X,Y] of spots)if(placed<it.count&&Math.hypot(X-bx,Y-by)<30&&this.free(X,Y)){this.node(X,Y,it.r);placed++}
     done=true
    }
   }
  }
 }
 // Wild resources for a ring of starts: every cluster is drawn once in the
 // slice between seat 0 and the next seat, then copied to every other slice
 // by rotating it about the centre, so each seat finds the same ground.
 scatter(bases,rand,passClear=null){
  const n=bases.length,start=Math.atan2(bases[0][1]-mid,bases[0][0]-mid)
  const away=(x,y,r)=>bases.every(([a,b])=>Math.hypot(x-a,y-b)>r)
  const copies=(x,y)=>Array.from({length:n},(_,k)=>spin(x+.5,y+.5,mid,k*Math.PI*2/n).map(Math.floor))
  for(let i=0;i<Math.ceil(520*(N/208)**2/n)*1.25;i++){
   const a=start+rand()*Math.PI*2/n,d=Math.sqrt(rand())*96*N/208
   const x=Math.floor(mid+Math.cos(a)*d),y=Math.floor(mid+Math.sin(a)*d)
   const r=i%6<3?1:i%6===3?2:i%6===4?3:0
   if(r===3){
    // Paired outlying oil wells in every slice.
    if(i%12===4)for(const [X,Y] of copies(x,y)){
     if(!away(X,Y,32)||passClear?.(X,Y,2)||!reserve(this,X,Y))continue
     for(const [dx,dy] of [[6,0],[0,-6],[-6,0],[0,6]])if(away(X+dx,Y+dy,32)&&!passClear?.(X+dx,Y+dy,2)&&reserve(this,X+dx,Y+dy,5))break
    }
    continue
   }
   const many=r===1?12+rand()*24:4,cells=[]
   for(let j=0;j<many;j++)cells.push([Math.round(x+(rand()-.5)*Math.sqrt(many)),Math.round(y+(rand()-.5)*Math.sqrt(many))])
   for(const [cx,cy] of cells)for(const [X,Y] of copies(cx,cy))
    if(X>11&&Y>11&&X<N-12&&Y<N-12&&this.free(X,Y)&&away(X,Y,32)&&!passClear?.(X,Y))this.node(X,Y,r)
  }
 }
 // Match setup screen options, applied after the opening is built.
 options(room){
  const more=plenty[room.resources]??1
  // The fourth choice grants the standard technology tree; special local
  // Municipal Works studies still require their ordinary paid research.
  const globalStart=clamp(room.era|0,0,3)
  const overrides=room.scenario?room.scenario.seats.map(s=>s.era??-1):localSeatEras(room)?normalizedSeatEras(room.seatEras,this.players.length):[]
  for(const p of this.players){
   const start=overrides[p.id]>=0?overrides[p.id]:globalStart,era=Math.min(2,start)
   if(room.deathMatch)p.stock.fill(50000)
   else if(more!==1)p.stock=p.stock.map(v=>Math.round(v*more))
   const handicap=localHandicaps(room)&&Array.isArray(room.handicaps)?handicapPercent(room.handicaps[p.id]):100
   if(handicap!==100)p.stock=p.stock.map(v=>Math.round(v*handicap/100))
   if(room.scenario&&room.scenario.seats[p.id].stock!==null)p.stock=room.scenario.seats[p.id].stock.slice()
   if(era>p.era){
    setEpoch(p,era)
    for(const u of this.owned)if(u.i===p.id)applyTier(u,p,types[u.k])
   }
   if(start===3){
    for(const d of Object.values(types))if(d.tech&&!d.line&&!d.municipal&&!d.freightResearch&&offered(p.civ,d.k))p.tech[d.k]=true
    this.oilDirty=true
   }
  }
  if(['hq','time','regicide','hill','wonder','defend','prosperity'].includes(room.victory))this.victory=room.victory
  if(room.victory==='time')this.deadlineTick=clamp(room.minutes|0||30,5,240)*60*T
  const secondary=secondaryDeadlineMinutes(room)
  if(secondary)this.secondaryDeadlineTick=secondary*60*T
  this.recount()
  if(room.god&&this.allowGod)this.godMode(this.players[0],true)
 }
 godMode(p,on){
  if(on&&this.prosperity)return
  if(!!p.god===on)return
  influence.godTransition(p,on)
  p.god=on
  if(on){
   p.savedStock=p.stock
   p.stock=p.stock.map(()=>GOD_STOCK)
  }else{
   p.stock=p.savedStock
   delete p.savedStock
  }
  this.recount()
 }
 // Optional solo scene, using the actual placement grid, economy and unit orders.
 city(){
  const p=this.players[0],X=Math.floor(p.origin.x),Y=Math.floor(p.origin.y);
  supplyBase(this,p)
  const plot=(k,x,y)=>{
   const s=this.snap(k,X+x,Y+y)
   if(this.site(k,s))return this.add(0,k,s.x,s.y)
  }
  for(let y=-6;y<=10;y+=2)plot('home',-10,y)
  for(let y=-2;y<=6;y+=2)plot('home',-13,y)
  for(let x=4;x<=14;x+=2)plot('home',x,-10)
  for(let y of [10.5,13.5])for(let x of [-5.5,-2.5,.5,3.5])plot(x===-2.5&&y===10.5?'farm':'field',x,y)
  plot('field',13.5,-.5)
  for(const [kind,dx,dy] of [['market',-9,6],['market',22,14],['mill',11,-15],['armory',-6.5,-15.5],['works',16,-6],['airport',18.5,5.5],['heliport',-12,12],['academy',-16,4],...(p.civ===2?[]:[['silo',12,20]])]){
   let done=false
   for(let r=0;r<15&&!done;r++)for(let y=-r;y<=r&&!done;y++)for(let x=-r;x<=r;x++){
    if(Math.max(Math.abs(x),Math.abs(y))===r&&plot(kind,dx+x,dy+y)){done=true;break}
   }
  }
  plot('hospital',-5.5,-10.5)
  plot('camp',-.5,-11.5);plot('lab',1.5,-16.5);
  for(let [x,y] of [[-12,11],[6,12],[10,12],[17,-2],[0,-9],[-9,-9]])plot('guard',x,y)
  for(let x=-6;x<5;x++)if(x< -3||x>2)plot('reinforced',x+.5,16.5)
  const entrance={x:X,y:Y+16.5,size:1,span:GATE}
  if(this.site('gate',entrance))this.add(0,'gate',X,Y+16.5,false,entrance)
  for(let y=17;y<=19;y++){plot('reinforced',-5.5,y+.5);plot('reinforced',4.5,y+.5)}
  this.recount()
  for(const [kind,tx,ty] of [['port',-15,-7],['port',-6,-19],['shipyard',5,-20]]){
   let best=Infinity,site
   for(let dx=-29;dx<7;dx++)for(let dy=-29;dy<7;dy++){
    const pos=this.snap(kind,X+dx,Y+dy),score=(dx-tx)**2+(dy-ty)**2
    let water=0;this.footprint(pos,j=>{if(!this.land[j])water++})
    const rank=score+Math.abs(water-12)*3
    if(rank<best&&this.site(kind,pos)){best=rank;site=pos}
   }
   if(site)this.add(0,kind,site.x,site.y)
  }
  this.recount()
  let farms=this.active.filter(o=>o.i===0&&o.k==='field')
  for(let f of farms){
   f.crop=(farms.indexOf(f)*43+24)%150;this.add(0,'worker',f.x,f.y)
  }
  const guard=this.newSquad()
  let specialists
  for(let x=0;x<6;x++)for(let y=0;y<3;y++){
    const a=X+3+x*.94,b=Y+6.4+y*.85;
    if(this.free(Math.floor(a),Math.floor(b))){
     const man=this.add(0,x===5?'rocket':'rifle',a,b)
     man.angle=.18
     man.sq=x!==5?guard:(specialists??=this.newSquad())
    }
  }
  for(let x of ([10.65,14.5,18.35]))if(this.free(Math.floor(X+x),Y+8))this.add(0,'tank',X+x,Y+8.6).angle=.03;
  {
    for(const [k,dx,dy] of [['operator',5.3,5.6],['apc',13.6,13.15],['humvee',17.35,13.15],['arty',21.1,13.15],['apache',15.9,2.3],['jet',20.1,1.8]]){
      for(let j=0;j<15;j++){
        const x=X+dx+j%4,y=Y+dy+Math.floor(j/4)
        if(!this.free(x|0,y|0))continue
        const u=this.add(0,k,x,y);u.angle=-.11
        if(types[k].specialistSquad){u.sq=this.newSquad();u.squadCapacity=1}
        break
      }
    }
    const port=this.owned.find(a=>!a.i&&a.k==='port')
    if(port){
      let best=Infinity,water
      for(let j=0;j<N*N;j++)if(this.terrain[j]<-1.3&&!this.block[j]){
        const x=j%N+.5,y=Math.floor(j/N)+.5,d=Math.hypot(x-port.x,y-port.y)
        if(d>5.4&&d<best){best=d;water={x,y}}
      }
      if(water)this.add(0,'ship',water.x,water.y).angle=-.46
    }
  }
  const yard=this.owned.find(a=>!a.i&&a.k==='shipyard')
  if(yard)for(const k of ['sub','missileSub']){
   const hull=this.spawn(yard,k)
   if(hull)hull.angle=-.55
  }
  p.stock=[1900,2800,1600,800,1500];
  // The visual city study opens with the entire roster ready to inspect.
  p.tech={guns:true,tools:true,sensors:true,armorTech:true};setEpoch(p,2)
  for(const u of this.owned)if(u.i===0)applyTier(u,p,types[u.k])
  this.recount()
 }
 layoutChanged(){this.layout++;this.regions=null}
 free(x,y){let j=x+y*N;return !this.oilLand[j]&&this.land[j]&&!this.block[j]&&!this.fields[j]}
 node(x,y,r){if(r===3)throw Error('Oil requires a pump');let o=this.add(-1,'supply',x+.5,y+.5);o.r=r;o.stock=o.initialStock=[240,150,4400][r];o.sprite=r===1?(pine(this.room.map)?4+(this.random()*3|0):desert(this.room.map)?[11,12,13,6,11][this.random()*5|0]:this.random()*7|0):[10,0,8,9][r];o.scale=.78+this.random()*.44;return o}
 footprint(o,f){
 if(o.diagonal){
  for(let t=-(GATE-1)/2;t<GATE/2;t++)f(cell(o.x+t*o.diagonal,o.y+t))
  return
 }
 const d=o.size/2,dx=(o.span||o.size)/2
 for(let y=Math.round(o.y-d);y<o.y+d-.01;y++)for(let x=Math.round(o.x-dx);x<o.x+dx-.01;x++)f(y*N+x)
 }
 add(i,k,x,y,unfinished=false,shape=null){
 let p=this.players[i],d=(p?spec(p,k):types[k])||{hp:1,size:1},max=d.hp;
 let o={id:++this.last,k,i,x,y,max,hp:unfinished?max*.12:max,size:d.size,span:d.span,b:!!d.b,radius:d.b||i<0?d.size/2:hullRadius(k),ext:d.b||i<0?0:hullLength(k),build:unfinished?d.time*T:0,q:[],cd:0,angle:.7,walk:0,fuel:360,job:'idle',stance:k==='president'?'defensive':'aggressive',route:[],passengers:[]};
 if(['pipe','oil','refinery'].includes(k))this.oilDirty=true
 if(p&&k==='pipe')p.cuts.delete(cell(x,y))
 if(shape){
  o.size=shape.size;o.span=shape.span;o.radius=Math.max(o.size,o.span)/2
  if(shape.turn)o.turn=shape.turn
  if(shape.diagonal)o.diagonal=shape.diagonal
 }
 // A replacement shows just the remaining recharge in the command panel.
 if(k==='president'&&p.strikeReady>this.tick)o.cd=p.strikeReady-this.tick
 if(k==='invoker')invoker.init(o)
 if(k==='airport')o.angle=(o.turn||0)*Math.PI/2
 if(unfinished)o.plan=true
 if(d.sub)naval.init(o)
 if(air.fixed(k)){o.flight='airborne';o.fuel=air.MAX_FUEL;if(air.LOAD[k])o.bombs=air.LOAD[k]}
 if(p)applyTier(o,p,d)
 this.objs.push(o);if(i>=0)this.owned.push(o);this.ids[o.id]=o;if(k==='field'){
   this.footprint(o,j=>this.fields[j]=o.id);o.r=0;o.stock=Infinity;o.crop=0;initialField(this,o,p,unfinished)
 }else if(d.surface)this.footprint(o,j=>this.fields[j]=o.id)
 else if(o.b||i<0){this.footprint(o,j=>this.block[j]=o.id);this.layoutChanged()}
 if(k==='bridge'&&!unfinished)this.layoutChanged()
 if((k==='road'||k==='bridge')&&!unfinished)this.roadVersion++
 return o
 }
 spawn(a,k,probe=false,opening=false){
 // A pure probe exists only for civilian repeat recruitment and the
 // opt-in island town's ordinary fishing boat purchase. Opening still
 // accepts workers only; other non-worker probe guards are unchanged.
 if(opening&&k!=='worker'||probe&&k!=='worker'&&k!=='fishing')return null
 let d=types[k],z=a.size/2;
 if(air.fixed(k))return air.commission(this,a,k)
 if(d.air){
   const u=this.add(a.i,k,a.x,a.y);u.home=a.id;u.angle=0
   if(a.rally)this.order(u,a.rally.x,a.rally.y,this.ids[a.rally.id],true)
   return u
 }
 // Only units near the search area can block an exit. Gather once per
 // attempt, including troops spawned earlier this tick and newly unloaded
 // passengers. The widest hull needs 5.7 tiles beyond the last probe.
 const layers=k==='trade'?1:d.sea?13:8
 const exitsTo=k==='trade'?truckExit(this,a):null
 const extent=z+layers-.5+(d.sea?5.7:2.5)
 const blockers=this.owned.filter(o=>!o.b&&!o.inside&&o.hp>0&&!types[o.k].buoy&&
  Math.abs(o.x-a.x)<=extent&&Math.abs(o.y-a.y)<=extent&&!types[o.k].air)
 let reachable
 for(let l=0;l<layers;l++)for(let [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]])for(let off=z-.5;off>-z;off--){
 let x=a.x+dx*(z+.5+l)+dy*off,y=a.y+dy*(z+.5+l)+dx*off,j=cell(x,y);
 if(k==='trade'&&(!paved(this,j)||exitsTo&&!exitsTo.has(plate(j))))continue
 if(d.sea){
  // Leave room for both ends of a long hull and for a turn out of port.
  const radius=d.sub?3.3:d.large?3:1.7
  if(this.terrain[j]>-radius||dirs.some(([u,v])=>{
   const t=cell(x+u*radius,y+v*radius)
   return this.land[t]||this.block[t]
  }))continue
  if(blockers.some(o=>types[o.k].sea&&Math.hypot(o.x-x,o.y-y)<radius+2.4))continue
 }
 if(x>1&&y>1&&x<N-1&&y<N-1&&!this.block[j]&&(!opening||!this.fields[j]&&!this.oilLand[j])&&this.land[j]===+!d.sea&&
    !blockers.some(o=>Math.abs(o.x-x)<2.5&&Math.abs(o.y-y)<2.5&&
      Math.hypot(o.x-x,o.y-y)<(d.armor||d.sea?2.1:types[o.k].armor?1.4:.85))){
 // An immediate neighbor already shares a face with the building.
 if(l>0){
  reachable??=exits(this,a,d.sub?'boat':k,N,layers,blockers).seen
  if(!reachable.has(j))continue
 }
 if(probe)return true
 let u=this.add(a.i,k,x,y);u.home=a.id
 if(a.rally?.patch&&k==='worker')startPatch(this,u,a.rally)
 else if(a.rally)this.order(u,a.rally.x,a.rally.y,this.ids[a.rally.id],true)
 return u
 }}
 return null // Keep a blocked producer at 100% until an exit opens.
 }
 recount(){
 for(let p of this.players){p.sites={};p.residentialWings=0;p.producers=0;p.used=0;p.cap=14;p.pending=0;p.power=false;p.refinery=false}
 this.army=[];this.active=[];this.airfields=[];this.detectors=this.players.map(()=>[]);const heroes=[]
 const soldiers=this.players.map(()=>[])
 // The ordinary live civilian worker cannot receive a squad reservation
 // or structure/detector bookkeeping. Keep the original path for inside,
 // support, any altered roster or old unusual building-marked rows.
 const workerType=types.worker,plainWorkers=this.owned.length>=512&&Object.getPrototypeOf(this)===World.prototype&&workerType&&!workerType.sonar&&!workerType.squad&&!workerType.transient
 for(let o of this.owned)if(o.i>=0&&o.hp>0){
 let p=this.players[o.i];if(o.inside){if(o.abilityOrder||o.route?.some(v=>v.ability)){abilityOrders.clear(o);o.route=(o.route||[]).filter(v=>!v.ability)}if(types[o.k].squad)soldiers[o.i].push(o);else p.used+=types[o.k].pop||1;continue}this.active.push(o)
 if(plainWorkers&&o.k==='worker'&&!o.support&&!o.b){p.used+=workerType.pop||1;this.army.push(o);continue}
 if(o.k==='president')heroes.push(o);if(o.support)continue;
 if(types[o.k].sonar||o.k==='lab'||o.k==='radar')this.detectors[o.i].push(o)
 if(o.b||o.k==='carrier'){if(air.capacity(o.k)&&!o.build)this.airfields.push(o)}
 if(o.k==='carrier')for(const q of o.q)if(!types[q.k].tech)p.pending+=queuePopulation(q)
 if(o.b){if(!o.build){if(types[o.k].producer&&(o.k!=='fort'||this.orders(o).length))p.producers++;p.sites[o.k]=(p.sites[o.k]||0)+1;p.residentialWings+=districts.residential(o);p.cap=Math.min(this.pop,p.cap+(spec(p,o.k).capacity||(isPiece(o.k)?0:trait(p,'crowd')||0))+districts.housing(o));if(o.k==='power'||o.k==='refinery')p[o.k]=true}for(const q of o.q)if(!types[q.k].tech){
   // Old saves can have part of the paid squad on the map. Count its
   // reservation only once, even if the exit is still obstructed.
   if(q.made&&q.sq){
    let deployed=false
    for(const u of this.owned)if(u.i===o.i&&u.sq===q.sq&&u.hp>0){
     u.squadCapacity=queueMembers(q);deployed=true
    }
    if(deployed)continue
   }
   p.pending+=queuePopulation(q)
  }
 }
 else if(!types[o.k].transient){if(types[o.k].squad)soldiers[o.i].push(o);else p.used+=types[o.k].pop||1;this.army.push(o)}
 }
 indexActiveHeroes(this.active,heroes)
 for(const p of this.players)p.used+=squadPopulation(soldiers[p.id],true)
 for(const p of this.players){if(p.god)p.cap=this.pop;if(p.used>p.record.peak)p.record.peak=p.used}
 refresh(this)
 }
 // turn: quarter turns clockwise, for the airfield and its runway.
 snap(k,x,y,turn=0){
  let {size,span}=types[k]
  if(turn%2&&span)[size,span]=[span,size]
  const width=span||size,grid=types[k].grid
  // Roads, bridges and markets share one even grid, so that they always meet.
  if(grid)return {span,x:Math.round((x-size/2)/grid)*grid+size/2,y:Math.round((y-size/2)/grid)*grid+size/2,size}
  return {span,x:Math.round(x-width/2)+width/2,y:Math.round(y-size/2)+size/2,size,...(turn?{turn}:{})}
 }
 site(k,o,owner=-1){
 if(k==='oil'&&!this.reserves.has(cell(o.x,o.y)))return false
 const half=(o.span||o.size)/2,deep=Math.max(o.size/2,3);let ok=o.x>Math.max(half,3)&&o.x<N-Math.max(half,3)&&o.y>=deep&&o.y<=N-deep,water=0;
 this.footprint(o,j=>{if(this.block[j]||this.fields[j]||k!=='oil'&&this.oilLand[j])ok=false;if(!this.land[j])water++});
 // A rejected footprint cannot become legal from an occupancy check.
 // Only skip it for ordinary large game worlds and native row arrays.
 if(!ok&&N>=376&&Object.getPrototypeOf(this)===World.prototype){
  const army=Object.getOwnPropertyDescriptor(this,'army')?.value
  if(Array.isArray(army)&&army.length>=128&&Object.getPrototypeOf(army)===Array.prototype&&!Object.hasOwn(army,'some')&&Object.getPrototypeOf(o)===Object.prototype&&Object.hasOwn(types,k)&&Number.isSafeInteger(owner)&&Number.isFinite(half)&&half>0&&Number.isFinite(deep)&&deep>0){
   const x=Object.getOwnPropertyDescriptor(o,'x')?.value,y=Object.getOwnPropertyDescriptor(o,'y')?.value,size=Object.getOwnPropertyDescriptor(o,'size')?.value
   if(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(size)&&size>0)return false
  }
 }
 if(this.army?.some(a=>a.i!==owner&&!types[a.k].air&&Math.abs(a.x-o.x)<half&&Math.abs(a.y-o.y)<o.size/2))return false;
 return ok&&(types[k].shore?water>2&&water<o.size**2-1:k==='bridge'?water>0:water===0)
 }
 // Build limits count plans and unfinished sites too.
 limitReason(p,k){
  const d=spec(p,k)
  if(!d?.limit)return ''
  let n=0
  for(const o of this.owned)if(o.i===p.id&&o.hp>0){
   if(o.k===k)n++
   if(!d.b)for(const q of o.q)if(q.k===k)n+=d.specialistSquad?queueMembers(q):1
  }
  if(d.hero&&n>=d.limit)return 'You already have a hero or one in training.'
  if(k==='invoker'&&n>=d.limit)return 'You already have an Invoker or one in training.'
  return n+(d.specialistSquad?d.squad:1)>d.limit?'Limit of '+d.limit+' '+d.name.toLowerCase()+'s reached':''
 }
 // The headquarters or any completed town center keeps the seat of government.
 seated(p){
  if(p.hq.hp>0&&!p.hq.plan)return true
  return this.owned.some(a=>a.i===p.id&&a.k==='townCenter'&&a.hp>0&&!a.build)
 }
 note(i,text){this.notes.push({i,text,t:this.tick});if(this.notes.length>30)this.notes.shift()}
 pay(p,k){let priceList=price(p,k);if(p.god)return true;if(priceList.some((v,j)=>v>p.stock[j])){this.note(p.id,'Insufficient supplies');return false}priceList.forEach((v,j)=>{p.stock[j]-=v;p.record.spent+=v});return true}
 orders(a){
  let p=this.players[a.i];if(a.build||(!a.b&&a.k!=='carrier'))return []
  let list=a.k==='carrier'?['fighter']:spec(p,a.k).train.slice()
  if(canSubmitEra(this,p,a)&&p.era<2)list.push(p.era?'avi':'ind')
  if(invoker.canTrain(this,p,a))list.push('invoker')
  // Preserve the literal roster facility/IDs and standard paid queue. These
  // additional offers are only for a completed civic center of the eligible
  // local human. The ordinary global hero limit still counts every queue.
  if(completedGovernment(a,p.id)&&!this.room.scenario&&invoker.localInvoker(this,p)&&!list.includes('prophet'))list.push('prophet')
  if(a.k==='townCenter'&&localHeroRecruitment(this,p,a)&&!list.includes('president'))list.push('president')
  return list.filter(k=>!types[k].retired&&!p.tech[k]&&(!(types[k].municipal||types[k].freightResearch)||municipalRoom(this.room))&&offered(p.civ,types[k].line||k)&&(!types[k].line||types[k].tier===tier(p,types[k].line)+1))
 }
 newSquad(){return this.squads=(this.squads||0)+1}
 selection(i,c){const units=selectCommand(this,i,c);return units.some(u=>u.riot)?units.filter(u=>!u.riot):units}
 // A blocked squad stays paid and queued at 100%. Commit all members
 // before issuing a single rally order, including for AI producers.
 muster(a,k){
  const ids=placeSquad(this,a,k,queueMembers(a.q[0]),a.q[0])
  if(!ids)return false
  const rally=a.rally
  if(rally)this.command(a.i,{kind:'go',ids,x:Math.round(rally.x*100),y:Math.round(rally.y*100),target:rally.id})
  return true
 }
 // Patrols reverse as a block. A soldier arriving first waits for the
 // others, who may still be rounding a corner or fighting on the way.
 turnPatrol(m){
  let waiting
  for(const u of m)if(u.patrol&&u.job==='idle'){
   const post=u.patrol[0]
   if(post.regroup){
    post.regroup=false
    this.order(u,post.x,post.y,null,true)
    u.march=post.march
   }else waiting=u
  }
  if(!waiting)return
  const leg=waiting.patrol[0].march
  const ranks=m.filter(u=>u.patrol&&u.patrol[0].march===leg)
  // If another soldier occupies the exact slot, turn once the rear
  // has caught up rather than waiting out a full traffic timeout.
  // A queued squad leg is released by the common barrier, not a patrol's
  // early-arrival tolerance. Wait here instead of reversing part of it.
  if(ranks.some(u=>u.route[0]?.squadLeg))return
  const ready=ranks.reduce((n,u)=>n+(u.job==='idle'),0)
  const reach=ready>ranks.length/2?SQUAD_LEASH:1.25
  if(ranks.some(u=>u.job!=='idle'&&(u.job!=='advance'||dist(u,u.patrol[0])>reach)))return
  // Build one reverse field from the surviving soldiers' own posts.
  const march={x:0,y:0,rx:0,ry:0}
  for(const u of ranks){
   const next=u.patrol[1]
   march.x+=next.x;march.y+=next.y
  }
  march.x/=ranks.length;march.y/=ranks.length
  for(const u of ranks){
   // Shift orders take precedence over another lap, but leave together.
   if(u.route.length){u.patrol=null;this.dispatch(u,u.route.shift());continue}
   u.patrol[0].march=null
   u.patrol.reverse()
   const next=u.patrol[0]
   march.rx=Math.max(march.rx,Math.abs(next.x-march.x))
   march.ry=Math.max(march.ry,Math.abs(next.y-march.y))
   this.order(u,next.x,next.y,null,true)
   u.march=next.march=march
  }
 }
 // Rebuild from live locks before anyone moves. Even the last file in
 // simulation order can spot for the whole block on the following tick.
 // A borrowed lock cannot sustain itself after the last observer is lost.
 squadContacts(){
  const contacts=new Map()
  for(const u of this.army){
   if(!u.sq||!u.foe||contacts.has(u.sq)||u.hp<=0||u.inside||!sharesPursuit(u))continue
   const t=this.ids[u.foe]
   if(t&&!types[t.k]?.peaceful&&this.can(u,t)&&this.gap(u,t)<=sight(u,this.players[u.i]))
    contacts.set(u.sq,{spotter:u,contact:t})
  }
  return contacts
 }
 // Soldiers of a squad fight on their own but keep together: one that has
 // drifted or chased too far from the rest comes back to its place beside
 // them. Soldiers on an order of the player's keep to it.
 keepSquads(){
  const squads=new Map()
  let patrolWaiting=false
  for(const a of this.army)if(a.sq&&a.hp>0&&!a.inside){
   let m=squads.get(a.sq)
   if(!m)squads.set(a.sq,m=[])
   m.push(a)
   if(a.patrol&&a.job==='idle')patrolWaiting=true
  }
  for(const [sq,m] of squads){
   if(m.some(a=>a.surgeReaction?.end>this.tick))continue
   if(!this.players[m[0].i].bot)releaseQueued(this,m)
   if(patrolWaiting)this.turnPatrol(m)
   if(m.length===1){m[0].rankPace=1;m[0].closeRanks=0;continue}
   if((this.tick+sq)%2)continue
   let cx=0,cy=0,dx=0,dy=0,marching=0
   for(const a of m){cx+=a.x;cy+=a.y;if(a.dest&&(a.job==='move'||a.job==='advance')){dx+=a.dest.x;dy+=a.dest.y;marching++}}
   cx/=m.length;cy/=m.length;dx/=marching||1;dy/=marching||1
   // Measure progress against each member's slot so the front can
   // slow down without stopping the flow through a narrow passage.
   let lag=0
   // Rally on a contact while closing. A soldier with a shot keeps
   // firing until the squad's common target comes within reach.
   let focus=null,nearest=Infinity
   for(const a of m){
    if(paceRanks(a))lag=Math.max(lag,dist(a,a.dest))
    const t=this.ids[a.job==='attack'?a.target:a.foe]
    if(!t||t.hp<=0||t.inside||!this.hostile(a.i,t.i))continue
    const gap=Math.hypot(t.x-cx,t.y-cy)
    if(gap<nearest){nearest=gap;focus=t}
   }
   // Do not follow a wide, stale formation slot after the main body
   // has reached an immobile game contact. Release only files that
   // are actually separated; others keep their original approach.
   if(focus?.b){
    const arrived=m.filter(a=>a.job==='attack'&&a.target===focus.id&&!a.march&&this.gap(a,focus)<=firingApproach(this.players[a.i],a)).length
    if(arrived>=Math.ceil(m.length/2))for(const a of m){
     if(a.job!=='attack'||a.target!==focus.id||!a.march?.pursuit||a.march.ranked||!a.dest)continue
     if(Math.hypot(a.dest.x-cx,a.dest.y-cy)<=SQUAD_REJOIN||Math.hypot(a.x-cx,a.y-cy)<=SQUAD_REJOIN)continue
     a.march=null;a.path=null;a.approach=null;a.rankStep=null
    }
   }
   for(const a of m){
    const t=this.ids[a.foe]
    if(focus&&focus!==t&&a.stance!=='passive'&&(!a.escort||a.escort.guard)&&(a.job==='idle'||a.job==='advance')&&this.can(a,focus)){
     const range=spec(this.players[a.i],a.k).range
     if((!t||t.hp<=0||this.gap(a,t)>range)&&(a.stance!=='stand'||this.gap(a,focus)<=range))a.foe=focus.id
    }
    const goal=a.job==='attack'?this.ids[a.target]:this.ids[a.foe]||a.dest||focus
    // Stop the rear rank at weapon range. The front takes another
    // rank or two of ground, so it does not screen its own teammates.
    if(focus)a.halt=null
    a.closeRanks=0
    if(focus&&goal===focus){
     const forward=((a.x-cx)*(focus.x-cx)+(a.y-cy)*(focus.y-cy))/Math.max(.1,nearest)
     // Leave a tile for the following squads to get into range. Even
     // the last rank can otherwise hold the firing line at maximum
     // range and screen soldiers from a different squad indefinitely.
     const reserve=a.job==='attack'&&focus.b&&a.dest?.jointAssault?1:0
     a.closeRanks=clamp(.35+Math.min(1.32,m.length*.1)+forward,reserve,3)
    }
    a.rankPace=1
    if(paceRanks(a)&&lag-dist(a,a.dest)>2)a.rankPace=.5
    if(!goal)continue
    // Pace a detour along the actual path. A rear file may be closer
    // to the final click even though it is behind at the current bend.
    if(!paceRanks(a)&&a.march&&a.path?.length&&goal===a.dest){
     const j=a.path[0],vx=j%N+.5-a.x,vy=(j/N|0)+.5-a.y
     const lead=((a.x-cx)*vx+(a.y-cy)*vy)/Math.max(.1,Math.hypot(vx,vy))
     a.rankPace=Math.min(a.rankPace,clamp(1-(lead-.86)*.75,.32,1))
     continue
    }
    const len=Math.max(.1,Math.hypot(goal.x-cx,goal.y-cy))
    const lead=((a.x-cx)*(goal.x-cx)+(a.y-cy)*(goal.y-cy))/len
    if(lead>1.15&&len>1)a.rankPace*=clamp(1-(lead-1.15)*.66,.45,1)
   }
   if(!focus&&!marching)dressRanks(this,m,cx,cy,N)
   // Most squads are in formation. Skip the pairwise search in that case.
   if(!m.some(a=>!a.march?.pursuit&&(a.x-cx)**2+(a.y-cy)**2>SQUAD_LEASH**2))continue
   // The soldier standing nearest the rest marks where most of the squad
   // is, even when an obstacle has split it in two.
   let mid=m[0],best=Infinity
   for(const a of m){let t=0;for(const b of m)t+=Math.hypot(a.x-b.x,a.y-b.y);if(t<best){best=t;mid=a}}
   const specialistSlots=types[m[0].k].specialistSquad?new Map(slots(m,{x:cx,y:cy},'squad',SQUAD_SPACING,u=>u,m[0].rankFacing??m[0].angle).map(s=>[s.unit.id,s])):null
   m.forEach((a,n)=>{
    const far=Math.hypot(a.x-cx,a.y-cy)
    if(far<=SQUAD_LEASH||a.march?.pursuit||a.patrol?.[0].regroup||a.job==='idle'&&a.route[0]?.squadLeg)return
    const t=this.ids[a.foe]||this.ids[a.target]
    // A marching soldier that went its own way round an obstacle walks
    // over to the main body, then carries on to its place in the block.
    if((a.job==='move'||a.job==='advance')&&a.dest&&!a.march&&!a.patrol&&!a.route.length&&!(t?.hp>0)&&a!==mid&&Math.hypot(a.x-mid.x,a.y-mid.y)>SQUAD_REJOIN){
     const resume={x:a.dest.x,y:a.dest.y,attack:a.job==='advance',facing:a.facing??undefined}
     // Aim beside the main body, at its own place in the block, so the
     // soldiers coming back do not all crowd one spot.
     const ox=clamp(mid.x+clamp((a.dest.x-dx)*.5,-1,1),1,N-1),oy=clamp(mid.y+clamp((a.dest.y-dy)*.5,-1,1),1,N-1)
     this.order(a,round(ox),round(oy),null,a.job==='advance')
     if(marching>1)a.route.push(resume)
     return
    }
    if(a.job!=='idle'&&a.job!=='attack'&&a.job!=='advance')return
    // A soldier already shooting at a foot soldier's range may stand a
    // little wider, so the rear ranks can get their shots in.
    if(far<=SQUAD_FIGHT&&t?.hp>0&&t.i!==a.i&&this.gap(a,t)<=types[a.k].range+.5)return
    // A rear or side file closing on the same building is already
    // catching up. A fixed regroup point can send it backwards as the
    // front advances. Compare footprint distances, allowing one tile
    // of lead, and still regroup a soldier with no accessible approach.
    if(a.job==='attack'&&t===focus&&t?.b&&a.fallback!==this.layout){
     const gap=this.gap(a,t)
     if(gap>spec(this.players[a.i],a.k).range&&gap+1>=this.gap({x:cx,y:cy},t))return
    }
    // When the patrol turns to fight, a trailing file on a live path
    // to that same enemy is already rejoining. Sending it to an old
    // center instead can leave it chasing the patrol from behind.
    if(t&&t===focus&&sharesPursuit(a)&&a.move&&a.routeId===t.id&&a.fallback!==this.layout&&
       far<=2*SQUAD_FIGHT&&(a.x-cx)*(t.x-cx)+(a.y-cy)*(t.y-cy)<0)return
    // When chasing the same mobile contact, a trailing rifleman is
    // already closing on the squad. A fixed regroup order would send
    // him back to where his squad used to be on every other tick.
    if(a.job==='attack'&&t===focus&&t?.move&&(a.x-cx)*(t.x-cx)+(a.y-cy)*(t.y-cy)<0)return
    // On an attack-move, a soldier still marching to its place in the
    // block is not straying; the march keeps the squad together.
    if(a.job==='advance'&&(!(t?.hp>0)||far<=SQUAD_FIGHT||Math.hypot(a.x-mid.x,a.y-mid.y)<=SQUAD_REJOIN)&&a.dest&&Math.hypot(a.dest.x-dx,a.dest.y-dy)<=SQUAD_LEASH)return
    // Break off a long chase without losing the attack-move destination
    // or skipping a queued turn. A plain move keeps the same enemy from
    // immediately pulling this soldier back out of formation.
    if(a.job==='advance'&&a.dest&&!a.patrol){
     a.route.unshift({...a.dest,attack:true,facing:a.facing,march:a.march,convoy:a.convoy})
     this.order(a,round(mid.x),round(mid.y),null,false)
     return
    }
    // Rejoining is not the end of the patrol leg. Walk back to the
    // squad before resuming the same post and any queued turn.
    if(a.patrol){
     a.patrol[0].regroup=true
     this.order(a,round(mid.x),round(mid.y),null,false)
     return
    }
    const slot=specialistSlots?.get(a.id)
    const x=clamp(slot?.x??cx+(n%5-2)*SQUAD_SPACING,1,N-1),y=clamp(slot?.y??cy+(Math.floor(n/5)-1)*SQUAD_SPACING,1,N-1)
    if(a.job==='attack'&&t?.hp>0)a.route.unshift({x:t.x,y:t.y,id:a.target,attack:true})
    this.order(a,round(x),round(y),null,false)
   })
  }
 }
 // Ranks leave room for the widest hull; vehicle ranks get extra depth
 // for their length so a column does not drive nose to tail.
 spacing(group){
  if(group.some(u=>types[u.k].sea))return 2.55
  const r=group.reduce((m,u)=>Math.max(m,u.radius),0)
  if(r<=.3)return 1.04
  const side=Math.max(1.7,2*r+.4),share=group.filter(u=>u.ext).length/group.length
  return {side,front:side*(1+.45*Math.min(1,share*2))}
 }
 // An order may name a formation (the AI does). The player's orders say
 // "unit": each unit keeps its own formation and the most common one wins.
 positions(group,c,x,y,facing,assault=false){
  const asked=String(c.what||'').split(' ')[0]
  const shape=formations.includes(asked)?asked:common(group)
  // A right-drag carries whole world degrees in the existing formation
  // word. Keep the mode empty so queued legs and convoy rules still apply.
  // Markers and dispatch both resolve against the live squad here.
  if(c.kind==='go'&&!c.target&&!c.attack&&c.ids?.length===1&&c.ids[0]<0&&
     group.length&&group.every(u=>u.sq===-c.ids[0])&&typeof c.what==='string'&&/^unit@[0-9]{1,3}$/.test(c.what)){
   const degrees=Number(c.what.slice(5))
   if(degrees<360)facing=(degrees>180?degrees-360:degrees)*Math.PI/180
  }
  const requested=formationEnvelope(c)
  const tokens=requested?new Set(c.ids):null
  // Only canonical owned command entities enter the new envelope. A member
  // lost after selection may shrink it, but cannot add an unrelated actor.
  const envelope=requested&&group.length&&group.every(u=>tokens.has(u.sq?-u.sq:u.id))?requested:null
  if(envelope)facing=envelope.heading
  // The first queued turn starts at the current leg's formation slots.
  const origin=u=>c.queue&&(u.route.at(-1)||u.sq&&(u.job==='move'||u.job==='advance')&&u.dest)||u
  const plan=this.squadSlots(group,x,y,shape,origin,facing,assault,envelope)||slots(group,{x,y},shape,this.spacing(group),origin,facing)
  if(c.target)for(const s of plan){s.x=clamp(s.x,1,N-1);s.y=clamp(s.y,1,N-1)}
  else{
   fit(plan,x,y,N)
   if(c.kind==='go'&&group.length>1&&group[0].sq&&group.every(u=>u.sq===group[0].sq))fitSquad(this,plan,N)
  }
  if(facing!=null)plan.explicitFacing=true
  return plan
 }
 // Each squad in an order stands as one tight block, and the group's
 // formation arranges the blocks (and any other units, as one more block)
 // side by side, so soldiers of different squads never mix.
 squadSlots(group,x,y,shape,origin,facing,assault,envelope){
  const bySq=new Map()
  for(const u of group)if(u.sq){let m=bySq.get(u.sq);if(!m)bySq.set(u.sq,m=[]);m.push(u)}
  // The last surviving actor still represents its own squad block.
  const blocks=[...bySq.values()]
  if(!blocks.length&&!envelope)return null
  const inBlock=new Set(blocks.flat()),rest=group.filter(u=>!inBlock.has(u))
  const parts=blocks.map(m=>({m,shape:'squad',spacing:SQUAD_SPACING,token:-m[0].sq}))
  if(envelope){
   // Each independent game actor reserves its own block in a user-sized
   // mixed envelope. Keep entire squads as indivisible blocks.
   for(const u of rest)parts.push({m:[u],shape,spacing:this.spacing([u]),token:u.id})
  }else if(rest.length)parts.push({m:rest,shape,spacing:this.spacing(rest)})
  const mid=(m,k)=>m.reduce((t,u)=>t+origin(u)[k],0)/m.length
  const all=group.length,cx=group.reduce((t,u)=>t+origin(u).x,0)/all,cy=group.reduce((t,u)=>t+origin(u).y,0)/all
  const heading=facing??Math.atan2(y-cy,x-cx),co=Math.cos(heading),si=Math.sin(heading)
  // Measure each part laid out on its own, facing the same way.
  for(const q of parts){
   const local=slots(q.m,{x:0,y:0},q.shape,q.spacing,origin,heading)
   let wide=0,deep=0
   for(const t of local){wide=Math.max(wide,Math.abs(t.y*co-t.x*si));deep=Math.max(deep,Math.abs(t.x*co+t.y*si))}
   q.wide=2*wide+1;q.deep=2*deep+1
   if(envelope){
    // Singletons have no inner width: reserve the same ordinary game
    // spacing envelope as the existing movement layout.
    q.wide=Math.max(q.wide,typeof q.spacing==='number'?q.spacing:q.spacing.side)
    q.deep=Math.max(q.deep,typeof q.spacing==='number'?q.spacing:q.spacing.front)
    const displayRange=spec(this.players[q.m[0].i],q.m[0].k).range
    q.displayRange=Number.isFinite(displayRange)?displayRange:0
   }
   q.side=(mid(q.m,'y')-cy)*co-(mid(q.m,'x')-cx)*si
   q.front=(mid(q.m,'x')-cx)*co+(mid(q.m,'y')-cy)*si
  }
  // Rows of blocks: the leading parts in front, each row left to right.
  parts.sort(envelope?(a,b)=>a.displayRange-b.displayRange||a.token-b.token:(a,b)=>b.front-a.front||a.m[0].id-b.m[0].id)
  const per=Math.min(parts.length,envelope?envelope.columns:Math.ceil(Math.sqrt(parts.length)*(shape==='box'?1:1.9)))
  const rows=[]
  for(let i=0;i<parts.length;i+=per)rows.push(parts.slice(i,i+per).sort(envelope?(a,b)=>a.side-b.side||a.token-b.token:(a,b)=>a.side-b.side||a.m[0].id-b.m[0].id))
  // When a broad line attacks a building, sorting by depth first
  // can send a whole flank across the other squads to join a short
  // back row. Match left to right across all rows, using the relative
  // column in each row. Preserve established columns and mixed orders.
  const jointAssault=assault&&!rest.length&&rows.length>1
  if(jointAssault&&shape==='line'){
   const depthSpan=parts[0].front-parts.at(-1).front
   parts.sort((a,b)=>a.side-b.side||b.front-a.front)
   if(parts.at(-1).side-parts[0].side>depthSpan){
    const places=rows.flatMap((row,i)=>row.map((_,j)=>({i,j,side:(j+.5)/row.length})))
    places.sort((a,b)=>a.side-b.side||a.i-b.i)
    places.forEach(({i,j},k)=>rows[i][j]=parts[k])
   }
  }
  const GAP=.8,plan=[]
  const depth=rows.reduce((t,r)=>t+Math.max(...r.map(q=>q.deep)),0)+GAP*(rows.length-1)
  let front=depth/2
  for(const row of rows){
   const rowDeep=Math.max(...row.map(q=>q.deep))
   const width=row.reduce((t,q)=>t+q.wide,0)+GAP*(row.length-1)
   let side=-width/2
   for(const q of row){
    const sd=side+q.wide/2,fr=front-rowDeep/2
    const at={x:x+fr*co-sd*si,y:y+fr*si+sd*co}
    plan.push(...slots(q.m,at,q.shape,q.spacing,origin,heading))
    side+=q.wide+GAP
   }
   front-=rowDeep+GAP
  }
  plan.heading=heading
  if(jointAssault)plan.jointAssault=true
  return plan
 }
 // Ground pace on mud. A squad keeps one pace: while any of its soldiers
 // is in the mud, all of them slow, so the block doesn't stretch.
 mudPace(u,d){
  if(!this.mud)return 1
  if(!u.sq)return mudPace(this,cell(u.x,u.y),d)
  if(this.mudTick!==this.tick){
   this.mudTick=this.tick;this.mudSquads=new Set()
   for(const a of this.army)if(a.sq&&a.hp>0&&!a.inside&&this.mud[cell(a.x,a.y)])this.mudSquads.add(a.sq)
  }
  return this.mudSquads.has(u.sq)&&!d.air&&!d.sea?MUD_PACE:1
 }
 // Local feedback uses the same facing, spacing, queued origins and bounds
 // as dispatch. Never send preview data to the room or look up hidden foes.
 markers(i,c,detailed=false,identity=false){
  if(N!==this.n)useSize(this.n)
  if(c.kind!=='go'||c.target||String(c.what).endsWith(' bombard'))return detailed?{slots:[],squads:[],...identity?{entities:[]}:{} }:[]
  const group=this.selection(i,c).filter(u=>!u.b)
  const cohorts=this.players[i].bot?new Map():queueCohorts(group,c.queue)
  const plan=this.positions(group,c,clamp(c.x/100,1,N-1),clamp(c.y/100,1,N-1))
   .filter(({unit:u})=>u.job!=='fuel'&&!(c.queue&&u.k!=='worker'&&u.route.length>=20)&&!cohorts.get(u.sq)?.full)
  if(!detailed)return plan.map(s=>[round(s.x),round(s.y)])
  const slots=[],blocks=new Map(),kinds=new Map(),entities=[]
  for(const {unit,x,y} of plan){
   const pt=[round(x),round(y)]
   if(!unit.sq){
    slots.push(pt)
    if(identity)entities.push({token:unit.id,kind:unit.k,point:pt,count:1})
   }else{
    let m=blocks.get(unit.sq)
    if(!m)blocks.set(unit.sq,m=[])
    m.push(pt)
    if(identity&&!kinds.has(unit.sq))kinds.set(unit.sq,unit.k)
   }
  }
  // Optional local-only marker identity comes from the exact filtered
  // planned slots, never from the UI selection's ordering.
  if(identity)for(const [sq,points] of blocks){
   const point=[0,1].map(axis=>round(points.reduce((t,p)=>t+p[axis],0)/points.length))
   entities.push({token:-sq,kind:kinds.get(sq),point,count:points.length})
  }
  if(identity)entities.sort((a,b)=>a.token-b.token)
  return {slots,squads:[...blocks.values()],...identity?{entities}:{}}
 }
 command(i,c){
 if(N!==this.n)useSize(this.n)
 const p=this.players[i];if(!p||p.dead||p.forfeit||this.win!==-1)return;
 const {kind,what:k}=c,d=Object.hasOwn(types,k)?types[k]:null,units=this.selection(i,c),a=units[0],tar=this.ids[c.target],x=clamp(c.x/100,1,N-1),y=clamp(c.y/100,1,N-1);
 if(kind==='giveup'){p.forfeit='resigned';return}
 if(kind==='chat'){
  if(typeof k!=='string')return
  const message=Array.from(k.replace(/\s+/g,' ').trim()).slice(0,120).join('')
  if(!message)return
  if(['/god','god mode'].includes(message.toLowerCase())){
   if(!this.allowGod||!this.room.code&&i!==0)return this.note(i,this.prosperity?'God mode is disabled for the Prosperity race.':'God mode is off. The lobby has to allow cheats before the match starts.')
   this.godMode(p,!p.god)
   this.note(i,'God mode '+(p.god?'enabled: infinite resources, instant construction and training, full vision, maximum population, '+(magicEnabled(this.room)?'unlimited test power points and instant power recharge.':'hero power recharge; non-hero magic stays disabled.'):'disabled.'))
   return
  }
  dispatchMessage(this,p,message)
  return
 }
 if(kind==='up'&&typeof k==='string'&&/^pp[+!]/.test(k))return battlePowers.act(this,p,k,c.x/100,c.y/100)
 if(kind==='powerbook')return influence.act(this,p,k)
 if(kind==='assignIdle')return assignIdle(this,p,units,k,c.target)
 if(!a)return;
 if(kind==='go'&&tar?.riot&&tar.i===i&&tar.hp>0){
  if(!c.attack)return this.note(i,'Use Attack on a rioter to authorize fire against this mob.')
  const guards=units.filter(u=>types[u.k].damage&&!types[u.k].only&&!u.build)
  if(!guards.length)return
  for(const v of this.active)if(v.i===i&&v.riot?.id===tar.riot.id)v.riot.open=true
  for(const u of guards)if(!u.b){this.clearRoute(u);this.order(u,tar.x,tar.y,tar)}
  return
 }
 if(kind==='build'||kind==='buildPlot'){const retired=liveConstructionReason(k);if(retired)return this.note(i,retired)}
 if(kind==='up'&&abilityOrders.isTargeted(k))return Array.isArray(c.ids)&&c.ids.length===1&&units.length===1&&abilityOrders.order(this,p,a,k,c)
 if(kind==='up'&&k===domeSurge.KEY)return Array.isArray(c.ids)&&c.ids.length===1&&units.length===1&&domeSurge.cast(this,p,a)
 if(kind==='up'&&invoker.isOrder(k))return units.length===1&&invoker.invoke(this,p,a,k,c)
 if(kind==='stop'||kind==='go'&&!c.queue)for(const u of units){if(u.abilityOrder)abilityOrders.cancel(this,u);if(u.invocation?.cast)invoker.cancel(this,u);if(u.surgeCast)domeSurge.cancel(this,u)}
 if(kind==='buildPlot')return buildHousing(this,p,units.filter(u=>u.k==='worker'),k,c,N)
 if(kind==='up'&&k==='buildPriority')return units.length===1&&setPriority(p,a,c.target)
 if(kind==='up'&&k==='communityWorkday')return startWorkday(this,p,units.length===1?a:null)
 if(kind==='up'&&k==='harvestWild')return frontier.harvestOrder(this,p,units,c.target)
 if(kind==='up'&&k==='hunt'){
  const v=this.wild?.find(v=>v.id===c.target&&v.hp>0)
  if(v)for(const u of units){
   const def=spec(p,u.k)
   if(u.b||!def.damage||def.air||def.sea||def.only||def.oneWay||u.k==='operator'||dist(u,v)>sight(u,p))continue
   this.idle(u);u.route=[];u.job='hunt';u.quarry=v.id
  }
  return
 }
 if(kind==='up'&&Object.hasOwn(civic.POWERS,k))return civicReview()&&civic.invoke(this,p,a,k)
 if(kind==='up'&&districts.isOrder(k))return civicReview()&&districts.invoke(this,p,a,k)
 if(kind==='up'&&annex.isOrder(k))return civicReview()&&units.length===1&&annex.invoke(this,p,a,k)
 if(kind==='up'&&k==='repeatWorkers'){if(civicReview()&&units.length===1)recruitment.set(this,p,a,c.target);return}
 if(kind==='up'&&k==='wonder')return this.startWonder(p,a)
 if(a.k==='silo'&&(kind==='up'||kind==='go'))return strategic.control(this,p,a,c,x,y)
 if(kind==='train'&&d&&this.orders(a).includes(k)){
 if(a.q.length>=QUEUE_LIMIT)return this.note(i,'Production queue full');
 const lock=requirement(p,d,types)
 if(lock)return this.note(i,lock)
 if(d.tech&&this.active.some(u=>u.i===i&&u.q.some(q=>q.k===k)))return;
 if(air.fixed(k)&&air.available(a)<=0)return this.note(i,'Airfield capacity reached. Build another airfield.')
 const full=!d.b&&!d.tech&&this.limitReason(p,k);if(full)return this.note(i,full)
 if(!d.tech&&p.used+p.pending+(d.pop||1)>p.cap)return this.note(i,'Population limit. Build a house.');
 // Record the actual supplies charged, not the nominal quote. God
 // mode creates a zero receipt so a later cancellation cannot mint stock.
 const paid=price(p,k).map(v=>p.god?0:v)
 // A selected hero portrait is metadata on the already valid paid receipt.
 // It cannot bypass availability, cost, population or the normal queue.
 const choose=k==='president'&&c.heroModel!==undefined&&this.room.heroChoice===true;
 if(choose&&!replacementHero(this,p,a,c.heroModel))return this.note(i,'Choose an available hero identity.');
 if(this.pay(p,k)){a.q.push({k,paid,left:spec(p,k).time*T,serial:a.nextSlot=(a.nextSlot||0)+1,...d.specialistSquad?{members:d.squad}:{},...choose?{heroModel:c.heroModel}:{}});if(!d.tech)p.pending+=d.pop||1}
 }else if(kind==='cancel'&&(a.b||a.k==='carrier')&&a.q.length){
 let slot=c.target?a.q.findIndex(v=>v.serial===c.target):a.q.length-1;
 if(slot<0)return;
 const [q]=a.q.splice(slot,1);recruitment.canceled(this,a,q)
 // The real stockpile is parked while cheats are active. As with town
 // service cancellation, refund the receipt there and reverse the
 // original expense regardless of the current God setting.
 const stock=p.god?(p.savedStock||p.stock):p.stock,refund=queuePrice(p,q)
 refund.forEach((v,j)=>{if(v){stock[j]+=v;p.record.spent-=v}})
 this.recount()
 }else if(kind==='buildInfrastructure'){
  // Explicit ordinary prototype only. Legacy road/bridge commands (and
  // all immutable scenarios) still execute their original exact rules.
  if(!unifiedRoads(this.room)||k!=='road')return
  const builders=units.filter(u=>canBuild(u,types.road)&&canBuild(u,types.bridge))
  if(!builders.length)return
  return buildInfrastructure(this,p,builders,c.target,cell(x,y),c.queue,N)
 }
 if(kind==='build'&&d?.b&&d.age<=p.era&&units.some(u=>canBuild(u,d))){
 const lock=requirement(p,d,types);if(lock)return this.note(i,lock)
 if(k==='hq'&&p.hq.hp>0)return this.note(i,'You already have a headquarters or a reserved site.')
 const full=this.limitReason(p,k);if(full)return this.note(i,full)
 if(k==='pipe')return connect(this,p,units,c.target,cell(x,y),c.queue)
 const builders=units.filter(u=>canBuild(u,d))
 if(!this.canSchedule(builders,c.queue))return
 if(barrier(k)||k==='road')return buildLine(this,p,builders,k,c.target,cell(x,y),c.queue,N)
 const turn=k==='airport'&&Number.isInteger(c.target)?c.target&3:0
 let spot=this.snap(k,x,y,turn);
 if(k==='oil'&&!this.reserves.has(cell(spot.x,spot.y)))return this.note(i,'Place the pump on a marked oil field')
 if(!this.site(k,spot,i))return this.note(i,k==='port'?'Place the structure across the shoreline':'Building site obstructed');
 const paid=civilianPlan(k)?planReceipt(p,price(p,k)):null
 if(!this.pay(p,k))return;
 let o=this.add(i,k,spot.x,spot.y,true,turn?spot:null);
 if(paid)o.planPaid=paid
 if(k==='hq')p.hq=o
 if(k==='silo'){
  strategic.announce(this,p.name+' has begun building a nuclear missile silo!')
  for(const defender of this.players)if(defender.bot&&!this.allied(defender.id,p.id))defender.siloWarning=true
 }
 if(k==='field')this.assignField(builders,o,c.queue)
 else this.schedule(builders,[o],c.queue)
 }else if(kind==='up'){
   if(k==='dispatch')return air.dispatch(this,a,c.target)
   if(k==='patch')return repair(this,p,units,cell(x,y),c.target,c.queue)
   if(k==='fish'){
    for(const u of units)if(u.k==='fishing'&&!this.land[cell(u.x,u.y)]){
     this.clearRoute(u);this.idle(u);u.braced=false;u.job='fish';u.busy=0
    }
   }else if(['aggressive','defensive','stand','passive'].includes(k)){
    for(const u of units)if(!u.b){
     u.stance=k;u.foe=0;u.anchor=null
     if(u.job==='returnPost')this.idle(u)
    }
   }else if(formations.includes(k)){
    this.reform(units,k)
   }else if(k==='dive'||k==='surface'){
    for(const u of units)if(types[u.k].sub)naval.request(u,k==='dive',this)
   }else if(k==='lock'||k==='unlock'){
    let changed=false
    for(const u of units)if(u.k==='gate'&&!!u.locked!==(k==='lock')){
     u.locked=k==='lock';changed=true
     if(u.locked)u.openUntil=0
    }
    if(changed)this.layoutChanged()
   }else if(k==='standDown'){
    // Stop the airfield sending planes out: those in the hangar stay, those
    // flying come home and stay.
    for(const u of units)if(u.berths)air.standDown(this,u)
   }else if(k==='unload')for(const u of units)transport.disembark(this,u)
   else if(a.k==='market'&&!a.build&&!a.plan&&/^reserve[0-3]$/.test(k))market.cycleReserve(p,Number(k.at(-1)))
   else if(a.k==='market'&&!a.build&&!a.plan&&/^restock[0-3]$/.test(k))market.cycleRestock(p,Number(k.at(-1)))
   else if(a.k==='market'&&!a.build&&!a.plan&&k==='marketFloor')market.cycleCashFloor(p)
   else if(a.k==='market'&&!a.build&&/^(buy|sell)[0-3]$/.test(k)){
    // Shift trades five lots. Every lot moves the shared price.
    const sell=k.startsWith('sell'),r=Number(k.at(-1)),lots=c.queue?5:1
    const done=market.recordedTrade(this,p,r,sell,lots)
    if(!done)this.note(i,sell?'Need '+market.LOT+' '+resources[r].toLowerCase()+' to sell':'Need '+market.quote(this.market,r).buy+' Money to buy '+market.LOT+' '+resources[r].toLowerCase())
   }
 }else if(kind==='go'){
   const [,mode]=String(k||'line').split(' ')
   // Workers sent to one field spread out over the free fields around it.
   const plot=!mode&&!c.attack&&tar?.k==='field'&&tar.i===i&&!tar.build&&tar.hp===tar.max&&units.some(u=>u.k==='worker')
   const fields=mode==='farm'||plot?fieldPlan(this,units,tar):null
   if(plot&&fields.size<units.filter(u=>u.k==='worker').length)this.note(i,'No more free fields nearby.')
   if(mode==='farm'&&!fields.size)return this.note(i,'No reachable finished fields nearby.')
   const patch=tar?.i===-1&&tar.r!==undefined?assignment(tar):null
   // An airfield's launch buttons send only its aircraft. A plain order
   // also moves its rally point.
   if(air.sortieMode(mode)){
    for(const u of units)if(u.berths)air.scramble(this,u,mode,x,y,tar)
    return
   }
   const rallyPatch=patch||(!mode&&tar?.k==='field'&&tar.i===i&&!tar.build&&tar.hp===tar.max?assignment(tar):null)
   for(const u of units)if((!fields||plot)&&u.b)u.rally={x,y,id:tar?.id,patch:rallyPatch,spread:true}
   if(!mode)for(const u of units)if(u.b&&u.berths)air.scramble(this,u,'sortie',x,y,tar)
   const group=units.filter(u=>!u.b)
   if(mode==='bombard'){
    for(const u of group)if(indirect(u.k)||air.LOAD[u.k]){
     this.clearRoute(u);this.idle(u)
     u.job='bombard';u.dest={x,y}
    }
    return
   }
   if(mode==='mine')return mines.order(this,p,group,x,y,c.queue)
   const assault=tar?.b&&tar.i>=0&&!this.allied(tar.i,i)
   // Casualties shouldn't send the survivors down separate paths. Keep
   // the shared field for a squad even below the usual large-order cutoff.
   const squad=group.length>1&&group[0].sq&&group.every(u=>u.sq===group[0].sq)
   const march=(group.length>=12||squad)&&(!tar||assault)?{x:assault?tar.x:x,y:assault?tar.y:y,rx:0,ry:0,
    target:tar?.id,width:assault?(tar.span||tar.size)/2:0}:null
   // Rifle squads use formation slots on the way to a designated target.
   // Keep their distance field separate from vehicle and siege orders.
   const pursuit=!mode&&tar&&this.hostile(i,tar.i)&&group.length>1&&group.some(u=>u.sq)?
    {x:tar.x,y:tar.y,rx:0,ry:0,pursuit:true,ranked:squad,
     site:assault?{halfX:(tar.span||tar.size)/2,halfY:tar.size/2}:null}:null
   const spread=patch&&c.queue&&group.filter(u=>u.k==='worker').length>1
   const split=c.queue?null:distribute(this,group,tar)
   // Boarding: the nearest units fill the clicked transport and the rest
   // take the next nearest ones with space. Each transport comes to meet them.
   const seats=!c.queue&&!mode&&tar&&types[tar.k]?.carry&&tar.i===i?transport.assign(this,group,tar):null
   // Plain moves and attack-moves keep the group together on the way.
   const together=!seats&&!fields&&!patch&&!mode&&!(tar&&tar.i!==i)?{land:convoy(group.filter(u=>!types[u.k].air&&!types[u.k].sea),this),sea:convoy(group.filter(u=>types[u.k].sea),this)}:null
   const cohorts=p.bot?new Map():queueCohorts(group,c.queue)
   if([...cohorts.values()].some(c=>c.full))this.note(i,'Squad order queue full')
   const plan=this.positions(group,c,x,y,undefined,assault)
   if(march&&!assault&&plan.center){march.x=plan.center.x;march.y=plan.center.y}
   for(const slot of plan){
    let u=slot.unit
    const cohort=cohorts.get(u.sq)
    if(u.job==='fuel'||cohort?.full)continue
    if(!mode&&!c.attack&&!c.queue&&sameTradeAssignment(this,u,tar))continue
    const order={march,x:slot.x,y:slot.y,id:tar?.id,attack:c.attack||mode==='patrol',mode,facing:!tar&&!fields&&!patch&&(plan.length>1||plan.explicitFacing)?plan.heading:undefined}
    if(together&&!types[u.k].air)order.convoy=together[types[u.k].sea?'sea':'land']
    if(fields){
     const f=fields.get(u.id)
     // The rest of the group waits beside the crops.
     if(!f&&!plot)continue
     if(f){order.patch=assignment(f);order.id=f.id;order.x=f.x;order.y=f.y}
     else order.id=undefined
    }
    if(patch&&c.queue&&u.k==='worker'&&!mode){order.patch=patch;order.spread=spread}
    if(march){
     march.rx=Math.max(march.rx,Math.abs(order.x-(assault?x:march.x)))
     march.ry=Math.max(march.ry,Math.abs(order.y-(assault?y:march.y)))
     if(assault){order.x+=tar.x-x;order.y+=tar.y-y}
    }
    if(pursuit&&u.sq){
     order.march=pursuit
     if(plan.jointAssault)order.jointAssault=true
     order.offset={x:slot.x-x,y:slot.y-y}
    }
    if(cohort?.wait)order.squadLeg=cohort.leg
    if(c.queue&&(cohort?.wait||u.route.length||u.invocation?.cast||u.surgeCast||u.sq&&u.patrol||['advance','move','attack','attackTo','build','mine'].includes(u.job)||u.k==='worker'&&['gather','return','blocked'].includes(u.job))){
     if(u.job==='blocked'&&!u.cargo){this.clearRoute(u);this.dispatch(u,order);continue}
     // A queued repair stays a repair. A teammate finishing it must not
     // turn it into a move or a boarding order for a restored bunker.
     if(!mode&&tar?.b&&tar.i===i&&tar.k!=='field'&&tar.hp<tar.max&&['worker','engineer'].includes(u.k))order.repair=true
     if(u.k==='worker'||u.route.length<20){if(u.civilianUnload)delete u.civilianUnload;u.route.push(order)}
    }else{
     this.clearRoute(u)
     if(split?.has(u.id))order.id=split.get(u.id).id
     if(seats?.has(u.id))order.id=seats.get(u.id)?.id
     this.dispatch(u,order)
     if(split&&u.job==='gather')u.task=assignment(tar)
     this.dropTask(u)
    }
   }
   if(seats){
    for(const t of new Set(seats.values()))if(t)transport.pickup(this,t)
    if([...seats.values()].some(t=>!t))this.note(i,'Transports full')
   }
 }else if(kind==='delete'){
   // One unit or building per command, like the Delete key in the client.
   const o=units.at(-1)
   if(o.id===p.commandTank)return this.note(i,'Protect your command tank. Resign to leave the match.')
   // A Delete order can have been issued before the tank boarded.
   if(p.commandTank&&transport.outerUnit(this,this.ids[p.commandTank])===o)
    return this.note(i,'Move the command tank out first.')
   if(o.passengers?.length)this.unload(o)
   if(o.plan&&!refundCivilianPlan(p,o))price(p,o.k).forEach((v,j)=>{p.stock[j]+=v;if(!p.god)p.record.spent-=v})
   o.hp=0
 }else if(kind==='stop')for(let u of units){
   u.rally=null;this.clearRoute(u);u.prev=null;u.follow=[];u.task=null;setGatherSource(this,u,0);u.resource=undefined
   if(u.job!=='fuel'){this.idle(u);u.braced=true}
 }
 }
 // Choosing a formation stores it on each selected unit (they keep it for
 // later group moves) and re-forms them where they stand: the slots centre
 // on the group's current centre and face its average heading.
 reform(units,shape){
  const group=units.filter(u=>!u.b&&!u.inside)
  for(const u of group)u.formation=shape
  const mobile=group.filter(u=>u.job!=='fuel'&&!(air.fixed(u.k)&&!u.landed))
  if(mobile.length<2)return
  for(const part of [mobile.filter(u=>!types[u.k].sea),mobile.filter(u=>types[u.k].sea)]){
   if(part.length<2)continue
   const x=part.reduce((a,u)=>a+u.x,0)/part.length,y=part.reduce((a,u)=>a+u.y,0)/part.length
   const c=part.reduce((a,u)=>a+Math.cos(u.angle||0),0),s=part.reduce((a,u)=>a+Math.sin(u.angle||0),0)
   const facing=Math.hypot(c,s)>.2*part.length?Math.atan2(s,c):part[0].angle||0
   const together=convoy(part.filter(u=>!types[u.k].air),this)
   for(const slot of this.positions(part,{what:shape},x,y,facing)){
    const u=slot.unit
    this.clearRoute(u)
    this.dispatch(u,{x:slot.x,y:slot.y,facing,convoy:types[u.k].air?null:together})
    this.dropTask(u)
   }
  }
 }
 clearRoute(u){abilityOrders.clear(u);u.route=[];u.patrol=null;u.escort=null;u.anchor=null}
 // A Shift placement reserves its site immediately but takes its turn
 // with moves and deliveries. Check capacity before buying any foundations.
 canSchedule(workers,queue){
  if(!queue||workers.every(u=>u.k==='worker'||u.route.length<20))return true
  this.note(workers[0].i,'Construction queue full')
  return false
 }
 schedule(workers,sites,queue){
  const first=sites[0],ids=sites.map(o=>o.id)
  for(const u of workers){
   const wall=u.job==='build'&&barrier(first.k)&&barrier(this.ids[u.target]?.k)
   if(wall&&!u.route.length){if(u.civilianUnload)delete u.civilianUnload;(u.follow??=[]).push(...ids);continue}
   if(queue&&(u.route.length||['advance','move','attack','attackTo','build','return','gather','blocked'].includes(u.job))){
    if(u.civilianUnload)delete u.civilianUnload
    u.route.push({sites:ids,x:first.x,y:first.y})
    continue
   }
   this.clearRoute(u)
   this.startSites(u,ids)
   this.dropTask(u)
  }
 }
 // One worker per field. The order goes to the selected worker with the
 // fewest fields still to build, nearest first. Everyone else in the
 // group waits beside the plot instead of doubling up; a Shift order
 // leaves busy workers and their queues alone.
 fieldLoad(u){
  let n=0
  for(const id of reservedSites(this,u)){
   const o=this.ids[id]
   if(o?.k==='field'&&o.build&&o.hp>0&&o.i===u.i)n++
  }
  return n
 }
 assignField(builders,o,queue){
  const load=new Map(builders.map(u=>[u.id,this.fieldLoad(u)]))
  const pick=builders.slice().sort((a,b)=>load.get(a.id)-load.get(b.id)||dist(a,o)-dist(b,o)||a.id-b.id)[0]
  o.crew=pick.id
  // A worker still walking to wait at an earlier plot takes this one now.
  this.schedule([pick],[o],queue&&!(pick.piled&&pick.job==='move'))
  const waiting=builders.filter(u=>u!==pick&&!load.get(u.id)&&
   (!queue||!u.route.length&&['idle','move'].includes(u.job)))
  if(waiting.length)this.pileUp(waiting,o)
 }
 // Gather spare workers just outside a plot, on the side they come from.
 pileUp(group,o){
  let x=0,y=0
  for(const u of group){x+=u.x;y+=u.y}
  x=x/group.length-o.x;y=y/group.length-o.y
  const reach=o.size/2+1.2,len=Math.hypot(x,y)||1
  const side=Math.abs(x)>Math.abs(y)?[Math.sign(x)||1,0]:[0,Math.sign(y)||1]
  if(len<.01){side[0]=0;side[1]=1}
  const px=clamp(o.x+side[0]*reach,1,N-1),py=clamp(o.y+side[1]*reach,1,N-1)
  for(const slot of this.positions(group,{what:'box'},px,py)){
   const u=slot.unit
   this.clearRoute(u);u.task=null;setGatherSource(this,u,0);u.resource=undefined
   this.order(u,slot.x,slot.y,null)
   u.piled=o.id
  }
 }
 // A direct construction order replaces a player's gathering assignment.
 // Shift-queued sites and repairs return to the old patch afterwards.
 dropTask(u){
  if(u.k==='worker'&&u.job==='build'&&this.ids[u.target]?.build&&!this.players[u.i].bot){u.task=null;setGatherSource(this,u,0)}
 }
 startSites(u,ids){
  this.idle(u);u.braced=false;u.follow=ids.slice()
  this.finishSite(u)
 }
 dispatch(u,v){
   if(v.ability)return abilityOrders.dispatch(this,u,v.ability)
   if(v.mode==='mine')return mines.start(this,u,v)
   if(v.patch)return startPatch(this,u,v)
   if(v.sites)return this.startSites(u,v.sites)
   const o=this.ids[v.id]
   if(v.repair){
    this.idle(u);u.follow=[];u.braced=false
    if(!o||o.hp<=0||!o.build&&o.hp>=o.max)return this.finishSite(u)
    u.job='build';if(o.build)u.project={x:o.x,y:o.y};u.target=o.id;u.dest={x:o.x,y:o.y}
    return
   }
   if(o&&o!==u&&o.i===u.i&&['guard','follow'].includes(v.mode)){
    u.escort={id:o.id,guard:v.mode==='guard'};this.idle(u);u.task=null;return
   }
   if(v.mode==='patrol'){u.patrol=[v,{x:u.x,y:u.y}];this.order(u,v.x,v.y,null,true);u.march=v.march;return}
   this.order(u,v.x,v.y,o,v.attack);u.march=v.march
   if(v.offset){
    if(v.jointAssault&&u.job==='attack')u.dest.jointAssault=true
    if(u.job!=='attack'||this.gap(u,o)<=firingApproach(this.players[u.i],u))u.march=null
    else{
     u.dest.offset=v.offset
     u.dest.x=clamp(v.march.x+v.offset.x,1,N-1);u.dest.y=clamp(v.march.y+v.offset.y,1,N-1)
    }
   }
   if(v.convoy&&(u.job==='move'||u.job==='advance'))u.convoy=v.convoy
   u.facing=v.facing
 }
 unload(t){
   if(!t.passengers?.length)return
   const left=[],radius=6+(t.b?t.size/2:0)
   const near=this.owned.filter(v=>!v.inside&&v.hp>0&&!v.b&&!types[v.k].air&&
    Math.abs(v.x-t.x)<=radius&&Math.abs(v.y-t.y)<=radius)
   const occupied=new Set(near.map(v=>cell(v.x,v.y)))
   const {cells}=exits(this,t,'rifle',N,5,near)
   let next=0
   for(const id of t.passengers){
    const a=this.ids[id]
    if(!a)continue
    let found=false
    while(next<cells.length){
     const j=cells[next++]
     if(this.block[j]||occupied.has(j))continue
     const x=j%N+.5,y=Math.floor(j/N)+.5
     if(near.some(v=>Math.hypot(v.x-x,v.y-y)<v.radius+a.radius))continue
     a.inside=0;a.x=x;a.y=y;this.idle(a);near.push(a);found=true;break
    }
    if(!found)left.push(id)
   }
   t.passengers=left
   if(left.length)this.note(t.i,'Move closer to open ground')
 }
 regionWalkable(u){
   const fallback=j=>this.walkable(u,j)
   if(u.k!=='worker'||this.walkable!==ordinaryRegionWalkable||this.ids[0]||types.worker.sea||types.worker.sub)return fallback
   const {land,fields,block,closed}=this
   // Region construction supplies a fixed ordinary worker kind and never
   // changes the layout during this pure scan. Empty cells need only land
   // and the existing closed-cell check. Occupied/bridge cells use the
   // authoritative ordinary predicate unchanged.
   return j=>fields[j]||block[j]?fallback(j):Boolean(land[j])&&!(closed?.size&&closed.has(j))
 }
  walkable(u,j){
   const tile=this.ids[this.fields[j]],b=this.ids[this.block[j]]
   const bridge=tile?.k==='bridge'&&!tile.build
   if(onRoad(u))return paved(this,j)
   if(this.closed?.size&&this.closed.has(j))return false
   if(types[u.k].sub&&this.terrain[j]>-naval.SHALLOW)return false
   return Boolean(this.land[j]||bridge)===!types[u.k].sea&&(!b||b.plan||b.k==='gate'&&!b.build&&this.admits(b,u)&&gateDoor(b,j,N)||b.r===1&&b.i<0&&(types[u.k].woods||felled(b)))
 }
 // A gate lets its owner and their allies through until it is locked. A
 // unit already in the doorway can still step out.
 admits(gate,u){
   if(!this.allied(gate.i,u.i))return false
   return !gate.locked||u.x!==undefined&&this.block[cell(u.x,u.y)]===gate.id
 }
 // Units that reach their formation slot turn to face the formation.
 idle(u){
 abilityOrders.clear(u)
 if(u.civilianUnload)delete u.civilianUnload
 if(u.constructionAside)delete u.constructionAside
 if(u.fieldReplantWait)delete u.fieldReplantWait
 if(u.sq){
  if(u.facing!=null)u.rankFacing=u.facing
  u.halt=null;u.rankStep=null;u.laneCheck=null;u.arrival=null
 }
 u.stallAt=0;u.stalls=0;u.turnTo=(u.job==='move'||u.job==='advance')&&u.facing!=null&&u.dest&&Math.hypot(u.dest.x-u.x,u.dest.y-u.y)<2.5?u.facing:null;u.facing=null;if(u.trade)u.trade=null;u.piled=0;u.project=null;u.waitDrop=0;u.lane=null;u.retryAt=0;u.coverBase=false;u.fallback=undefined;u.approach=null;u.bypass=0;u.checkAt=0;u.lastObstruction=null;u.holds=0;u.march=null;u.convoy=null;u.job='idle';u.target=0;u.path=null;u.foe=0;u.busy=0;u.move=false}
 order(u,x,y,o,attack=false){
 if(u.job==='fuel')return;
 if(u.k==='worker'&&o?.k==='field'&&o.i===u.i&&!o.build&&o.hp===o.max&&!claimField(this,u,o))return
 this.idle(u);u.braced=false;u.follow=[];u.dest={x,y};u.job=attack?'advance':'move';
 if(o?.hp>0){
 if(transport.fits(this,o,u)){u.job='board';u.boardUntil=this.tick+600}
 else if((this.hostile(o.i,u.i)||authorized(this,u,o))&&types[u.k].damage&&this.can(u,o))u.job='attack';
 else if(['trade','cargo'].includes(u.k)&&startTrade(this,u,o))return
 else if(u.k==='worker'&&u.cargo&&dropFor(u,o)&&o.hp>=o.max)u.job='return';
 else if(['worker','engineer'].includes(u.k)&&o.i===u.i&&o.b&&(o.build||o.hp<o.max))u.job='build';
 else if(u.k==='worker'&&o.r!==undefined&&(o.i<0||o.i===u.i)){u.job='gather';setGatherSource(this,u,o.id);u.resource=o.r;u.task=assignment(o)}
 if(u.job==='build'&&o.build)u.project={x:o.x,y:o.y}
 if(!['move','advance'].includes(u.job))u.target=o.id;
 }
 if(u.k==='worker'&&!['gather','build','return'].includes(u.job))u.task=null
 }
 near(u,test,list=this.active){let best=null,d=Infinity;for(let a of list)if(a.hp>0&&test(a)){let r=(a.x-u.x)**2+(a.y-u.y)**2;if(r<d){d=r;best=a}}return best}
 // Build a broad phase before movement. A unit advances less than one tile per
 // tick. Include this margin, then test exact positions and rectangular footprints.
 indexTargets(){
   this.hasFPV=false
   for(const targets of this.droneTargets.values())targets.clear()
   // Enemy scans can skip bins occupied entirely by the same alliance.
   const bins=this.bins??=new Map()
   for(const a of bins.values()){a.length=0;a.alliance=-1}
   for(const o of this.active){
     if(o.k==='fpv'){
      this.hasFPV=true
      strategic.claim(this,o)
     }
     const alliance=o.riot?.open?-2:this.alliance[o.i]
     const dx=o.b?(o.span||o.size)/2:0,dy=o.b?o.size/2:0
     for(let y=Math.floor((o.y-dy)/5);y<=Math.floor((o.y+dy)/5);y++)
       for(let x=Math.floor((o.x-dx)/5);x<=Math.floor((o.x+dx)/5);x++){
         const key=y*128+x
         if(!bins.has(key))bins.set(key,[])
         const group=bins.get(key)
         group.alliance=!group.length||group.alliance===alliance?alliance:-1
         group.push(o)
       }
   }
 }
 // Visit each target once, including structures spanning several bins.
 // A one-tile margin accounts for movement since the tick began.
 nearby(o,radius){
  if(!this.bins)return this.active
  const r=radius+1,found=this.neighbors??=[]
  found.length=0
  const mark=this.visit=(this.visit||0)+1
  const bottom=Math.floor((o.y+r)/5),right=Math.floor((o.x+r)/5)
  for(let y=Math.floor((o.y-r)/5);y<=bottom;y++)for(let x=Math.floor((o.x-r)/5);x<=right;x++){
   const bin=this.bins.get(y*128+x)
   if(!bin)continue
   for(const v of bin){
    if(v.b){
     if(v.visited===mark)continue
     v.visited=mark
    }
    found.push(v)
   }
  }
  return found
 }
 enemy(u,range){
   if(!this.bins)return this.near(u,a=>(this.hostile(a.i,u.i)||authorized(this,u,a))&&!types[a.k].peaceful&&this.can(u,a)&&this.gap(u,a)<=range)
   // A structure's reach starts at its walls; widen the center prefilter.
   const reach=u.b?range+Math.hypot((u.span||u.size)/2,u.size/2):range
   const r=reach+1,l=Math.floor((u.x-r)/5),right=Math.floor((u.x+r)/5),end=Math.floor((u.y+r)/5)
   const alliance=this.alliance[u.i],reachSq=reach*reach+.000001
   let best=null,d=Infinity
   for(let y=Math.floor((u.y-r)/5);y<=end;y++)for(let x=l;x<=right;x++){
     const bin=this.bins.get(y*128+x)
     if(!bin||bin.alliance===alliance)continue
     for(const a of bin){
       if(this.alliance[a.i]===alliance&&!authorized(this,u,a)||a.hp<=0||types[a.k].peaceful)continue
       const delta=(a.x-u.x)**2+(a.y-u.y)**2
       if(delta>d||delta===d&&a.id>best.id||(!a.b&&delta>reachSq))continue
       if(this.can(u,a)&&this.gap(u,a)<=range){best=a;d=delta}
     }
   }
   return best
 }
 // The one hostility test. Resources and other neutral objects (seat -1) are nobody's ally.
 allied(a,b){return a===b||a>=0&&b>=0&&this.alliance[a]!==undefined&&this.alliance[a]===this.alliance[b]}
 hostile(a,b){return a>=0&&b>=0&&!this.allied(a,b)}
 // Slow only the hulls already permitted to fell trees. Look one ordinary
 // movement budget ahead of the drawn hull so it cannot spend its entire
 // normal stride entering a standing trunk. Nearby cleared logs do not
 // slow a follower. A hull keeps the lower pace while it is still in
 // contact with a tree it has just felled, preventing stop-start lurches
 // between successive trunks, and restores normal pace once clear.
 forestPace(u,budget,dx,dy){
  const touching=(tree,x=0,y=0)=>{
   if(!tree||tree.i>=0||tree.r!==1||tree.hp<=0)return false
   const dx=tree.x-u.x-x,dy=tree.y-u.y-y,distance=Math.hypot(dx,dy)
   return distance<=reach(u,dx,dy,distance)+.16
  }
  if(u.crushedTrees){
   u.crushedTrees=u.crushedTrees.filter(id=>touching(this.ids[id]))
   if(u.crushedTrees.length)return budget*.4
   delete u.crushedTrees
  }
  const length=Math.hypot(dx,dy),step=length?Math.min(1,budget/length):0
  const vx=dx*step,vy=dy*step
  const span=u.radius+(u.ext||0)+.16+Math.min(length,budget)
  for(let y=Math.max(0,Math.floor(u.y-span));y<=Math.min(N-1,Math.floor(u.y+span));y++){
   for(let x=Math.max(0,Math.floor(u.x-span));x<=Math.min(N-1,Math.floor(u.x+span));x++){
    const tree=this.ids[this.block[x+y*N]]
    if(tree&&!felled(tree)&&(touching(tree)||touching(tree,vx,vy)))return budget*.4
   }
  }
  return budget
 }
 // Test trunks against the moving hull, never the canopy or a planned
 // route. Keep the node in block for patch searches and site reservations.
 fellTrees(u){
  const cx=Math.floor(u.x),cy=Math.floor(u.y)
  let opened=false
  for(let y=Math.max(0,cy-1);y<=Math.min(N-1,cy+1);y++){
   for(let x=Math.max(0,cx-1);x<=Math.min(N-1,cx+1);x++){
    const tree=this.ids[this.block[x+y*N]]
    if(!tree||tree.i>=0||tree.r!==1||tree.hp<=0||felled(tree))continue
    const dx=tree.x-u.x,dy=tree.y-u.y
    const distance=Math.hypot(dx,dy)
    if(distance>reach(u,dx,dy,distance)+.16)continue
    tree.felled=true
    u.crushedTrees??=[];u.crushedTrees.push(tree.id)
    opened=true
   }
  }
  return opened
 }
 // A heavy tank on the move runs down enemy infantry in its path.
 trample(u){
  const reach=(u.radius||.5)+.25
  for(const v of this.nearby(u,reach+.5)){
   if(v.b||v.hp<=0||v.inside||v.i<0||!foot(v)||!this.hostile(u.i,v.i)||types[v.k].air)continue
   if(Math.hypot(v.x-u.x,v.y-u.y)<reach)damage(this,v,v.hp+1,u.i,u.id)
  }
 }
 can(u,t){
   const d=types[u.k],v=types[t.k]
   if(!v||t.plan||t.inside||t.hp<=0||this.allied(t.i,u.i)&&!authorized(this,u,t)||t.i<0||suppressed(this,u,t))return false
   // A hero's basic unarmed attack is a contact action against personnel,
   // never a way to target vehicles, structures or aircraft.
   if(u.k==='president')return u.hp>0&&!u.inside&&heroMeleeTarget(t.k)
   if(v.sub&&t.depth==='submerged'&&!d.sonar)return false
   if(v.buoy)return mines.spotted(u,t)
   if(excludedFlyingPlane(d,v,t.landed))return false
   if(v.air&&t.landed)return !d.only
   if(d.only)return !!v[d.only]
   // Helicopters cannot fire at planes.
   if(d.rotor&&v.air&&v.facility==='airport')return false
   return !v.air||!!d.anti
 }
 // Measure from a structure's walls in both directions, so a tower's range
 // counts from its edge exactly like a unit's range to that tower.
 gap(u,o){return o.diagonal?gateGap(o,u.x,u.y):o.b||o.i<0?Math.hypot(Math.max(0,Math.abs(o.x-u.x)-(o.span||o.size)/2),Math.max(0,Math.abs(o.y-u.y)-o.size/2)):u.b?this.gap(o,u):dist(u,o)}
 // Deterministic A* with reusable arrays. Keep the closest fallback for coasts
 // and occupied sites, and forbid moving diagonally between blocked corners.
 route(u,o,range,projected=false,busy=null,goals=null){
 if(u.job==='build'&&o.b&&o.id===u.target&&!goals){
  goals=(x,y)=>buildDistance(o,x,y)
  projected=true
 }
 const start=cell(u.x,u.y);
 const mem=this.nav??={from:new Int32Array(N*N),cost:new Float64Array(N*N),seen:new Uint32Array(N*N),serial:0,heap:[],rank:[]};
 const {from,cost,seen,heap,rank}=mem,serial=++mem.serial;
 let end=0,best=start,score=Infinity;
 // Ordinary civilian worker move/work queries can use the exact
 // empty-cell predicate. The built-in scalar haul goal is also pure
 // during its scoped request; custom callbacks/routes and other jobs
 // keep the original query path and every occupied-cell rule.
 const civilian=u.k==='worker'&&!u.defending&&!u.foe&&(u.job==='idle'||u.job==='move'||u.job==='gather'||u.job==='return'||u.job==='build'||u.job==='blocked')
 const haulGoal=!!goals&&projected===true&&!busy&&u.cargo>0&&(u.job==='gather'||u.job==='return')&&this.route===ordinaryRouteMethod&&activeCivilianHaulGoal(this,u,goals)
 const valid=civilian&&(!goals||haulGoal)&&this.regionWalkable===ordinaryRegionFactory&&this.gap===ordinaryRouteGap&&(!busy||busy instanceof Set&&busy.has===ordinaryRouteSetHas)?this.regionWalkable(u):j=>this.walkable(u,j);
 function push(j,r){
   let i=end++;
   while(i){let p=(i-1)>>1;if(rank[p]<=r)break;heap[i]=heap[p];rank[i]=rank[p];i=p}
   heap[i]=j;rank[i]=r
 }
 function pop(){
   const j=heap[0],k=heap[--end],r=rank[end];let i=0;
   while(2*i+1<end){
    let l=2*i+1;if(l+1<end&&rank[l+1]<rank[l])l++;
    if(rank[l]>=r)break;
    heap[i]=heap[l];rank[i]=rank[l];i=l
   }
   heap[i]=k;rank[i]=r;return j
 }
 push(start,0);cost[start]=0;seen[start]=serial;
 const half=o.b||o.i<0?o.size/2:0,wide=o.span?o.span/2:half;
 // A formation slot can be inside a building, forest or lake. The
 // ordinary fallback remembers the closest reachable cell. Stop as soon
 // as that cell is provably optimal instead of exhausting the whole map.
 let stopSq=range*range
 if(!half&&!wide&&!valid(cell(o.x,o.y))){
  const cx=Math.floor(o.x),cy=Math.floor(o.y)
  let closest=Infinity
  for(let r=1;r<=12;r++){
   for(let y=cy-r;y<=cy+r;y++)for(let x=cx-r;x<=cx+r;x++){
    if(x<0||x>=N||y<0||y>=N||Math.max(Math.abs(x-cx),Math.abs(y-cy))!==r)continue
    if(valid(x+y*N))closest=Math.min(closest,(x+.5-o.x)**2+(y+.5-o.y)**2)
   }
   // All unexamined centers are at least r + 0.5 tiles away.
   if(closest<=(r+.5)**2){stopSq=Math.max(stopSq,closest);break}
  }
 }
 // Short routes stay local. If this search gets expensive, share
 // connectivity with the rest of the army instead of proving the same
 // destination unreachable with a full-map search for every soldier.
 let probe=projected||o.diagonal||onRoad(u)?-1:this.regions?.[regionKey(u)]?0:192
 while(end){
  if(probe--===0){
   const map=regions(this,u,N,types[u.k].sea),id=map.labels[start]
   if(id&&map.labels[cell(o.x,o.y)]!==id){
    const j=u.k==='worker'?workerNearest(map,id,N,o,wide,half,u.i,this.layout):nearest(map,id,N,o,wide,half),x=j%N+.5,y=(j/N|0)+.5
    if(this.gap({x,y},o)>range){
     u.fallback=this.layout
     return this.route(u,{x,y},.01,true,busy)
    }
   }
  }
  let j=pop();if(seen[j]===serial+0x80000000)continue;seen[j]=serial+0x80000000;
  let x=j%N,y=j/N|0,dx=Math.max(0,Math.abs(x+.5-o.x)-wide),dy=Math.max(0,Math.abs(y+.5-o.y)-half),s=o.diagonal?gateGap(o,x+.5,y+.5)**2:dx*dx+dy*dy;
  if(goals){
   if(goals(x+.5,y+.5)===0&&valid(j)){best=j;break}
  }else if(s<score&&valid(j)){score=s;best=j;if(s<=stopSq)break}
  for(let l=0;l<8;l++){
   const ax=dirs[l][0],ay=dirs[l][1],X=x+ax,Y=y+ay,n=X+Y*N;
   if(X<0||X>=N||Y<0||Y>=N||seen[n]===serial+0x80000000||!valid(n))continue;
   if(ax&&ay&&(!valid(j+ax)||!valid(j+ay*N)))continue;
   const occupied=busy&&(busy.has(n)||ax&&ay&&(busy.has(j+ax)||busy.has(j+ay*N)))
   const g=cost[j]+(l>=4?1.4142:1)+(occupied?24:0);
   if(seen[n]===serial&&cost[n]<=g)continue;
   seen[n]=serial;cost[n]=g;from[n]=j;
   // Multi-goal hauls use the exact heuristic weight. Ordinary movement
   // retains the existing slightly greedy single-target ordering.
   if(goals){push(n,g+goals(X+.5,Y+.5));continue}
   const a=Math.max(0,Math.abs(X+.5-o.x)-wide),b=Math.max(0,Math.abs(Y+.5-o.y)-half)
   push(n,g+1.08*(Math.max(a,b)+.4142*Math.min(a,b)))
  }
 }
 let path=[];while(best!==start){path.push(best);best=from[best]}
 return path
 }
 moveTo(u,o,range=.47){
 if((air.fixed(u.k)||air.flies(u.k))&&!u.landed&&!u.inside)return air.fly(this,u,o)
 const d=spec(this.players[u.i],u.k);let target=o;
 if(!d.air){
 const original=o
 if((u.job==='move'||u.job==='advance'||u.job==='mine')&&o===u.dest){
  const stall=stalled(this,u,N)
  if(stall==='stop'){this.idle(u);return false}
  if(stall==='reroute'){
   const path=this.route(u,o,Math.max(range,.72),false,crewTraffic(this,u,N))
   if(path.length){u.march=null;u.approach=null;u.path=path;u.segment=false;u.routeId=o.id;u.repath=this.tick+1200}
  }
 }
 if(u.sq&&u.facing!=null&&o===u.dest){
  // A parked hull or held line may occupy the exact slot. Stop nearby
  // after two seconds without getting closer, even if we can sidestep.
  const gap=dist(u,o)
  if(gap>2.2)u.arrival=null
  else if(!u.arrival||gap<u.arrival.best-.06)u.arrival={best:gap,tick:this.tick}
  else if(this.tick-u.arrival.tick>=20)return false
 }
 if(u.rankStep&&o===u.dest){
  const road=this.ids[this.fields[cell(u.x,u.y)]]
  const speed=(u.blitzUntil>this.tick?1.5:1)*(u.rankStep.formed?d.speed:pace(this,u,d.speed))/T*(road?.k==='road'&&!road.build?1.35:1)*this.mudPace(u,d)
  if(marchRank(this,u,N,speed))return true
 }
 if(u.march){
  if(u.approach&&u.approach.version!==this.layout){u.approach=null;u.path=null}
  o=approach(this,u,o,N,d.sea,range)
  if(o!==original){
   if(this.gap(u,o)<.46)return false
   range=.47
  }
 }
 // A direct attack on a stationary contact across a closed frontier can
 // reuse the reachable approach. Keep the order, and retry as soon as
 // the target, weapon range or navigable layout changes.
 const pursuit=u.job==='attack'&&u.target===o.id
 const sealed=pursuit&&u.fallback===this.layout&&u.routeId===o.id&&
  u.sealX===o.x&&u.sealY===o.y&&u.sealRange===range
 if(u.fallback!==undefined&&(u.fallback!==this.layout||pursuit&&!sealed))u.path=null
 if(this.traffic&&u.path?.length&&u.routeId===o.id&&['build','return','gather','trade'].includes(u.job)){
  if(!u.checkAt||this.tick>=u.checkAt){
   if(u.checkAt&&Math.hypot(u.x-u.checkX,u.y-u.checkY)<1.25){
    const busy=crewTraffic(this,u,N)
    if(busy.size){
     const path=this.route(u,o,Math.max(range,.72),false,busy)
     if(path.length){u.path=path;u.segment=false}
    }

   }
   u.checkAt=this.tick+18+u.id%9;u.checkX=u.x;u.checkY=u.y
  }
 }
 const blocked=u.path?.length&&(!this.walkable(u,u.path.at(-1))||!this.walkable(u,u.path[0]))
 if(blocked&&u.segment&&u.march)u.march[medium(u)]=null
 if(!u.path||!u.path.length&&u.segment||blocked||u.routeId!==o.id||!sealed&&this.tick>u.repath){
 u.fallback=undefined
 const leg=marchPath(this,u,o,N,d.sea,range)
 u.segment=!!leg
 u.path=leg||this.route(u,o,Math.max(range,.72));u.routeId=o.id;u.repath=this.tick+(o.k&&!o.b&&o.i>=0?8:1200)
 if(pursuit&&u.fallback===this.layout){u.sealX=o.x;u.sealY=o.y;u.sealRange=range}
 }
 if(!u.path.length){
 if(u.job==='build'&&o.b&&o.id===u.target){
  if(buildDistance(o,Math.floor(u.x)+.5,Math.floor(u.y)+.5)>0||!this.walkable(u,cell(u.x,u.y)))return false
  u.path=[cell(u.x,u.y)]
 }
 else if(range<1&&this.gap({x:Math.floor(u.x)+.5,y:Math.floor(u.y)+.5},o)<.81&&this.gap(u,o)>REACH)u.path=[cell(u.x,u.y)];
 // The search measures range from cell centers. A gun standing off-center can
 // be a hair short of its reach in a cell that qualifies. Close that gap
 // instead of giving up on a target in plain sight.
 else if(range>=1&&this.gap(u,o)>range&&this.gap({x:Math.floor(u.x)+.5,y:Math.floor(u.y)+.5},o)<=range)u.path=[cell(u.x,u.y)];
 else return false
 }
 {
   const tile=this.ids[this.fields[cell(u.x,u.y)]]
   let budget=pace(this,u,d.speed)*(u.blitzUntil>this.tick?1.5:1)*(u.sq?u.rankPace??1:1)/T*(tile?.k==='road'&&!tile.build?1.35:1)*this.mudPace(u,d)
   if(!d.sea&&o===u.dest&&gateStep(this,u,o,N,budget))return true
   if(d.sea&&u.path.length)budget*=sail(this,u,N)
   // A tank or truck turns its hull toward where it is going before it
   // drives, and only drives forward: it never slides sideways.
   if(u.ext&&!d.sea&&u.path.length){
    const j=u.path.at(-1),hx=j%N+.5-u.x,hy=(j/N|0)+.5-u.y
    if(hx*hx+hy*hy>.0225){
     const delta=Math.atan2(Math.sin(Math.atan2(hy,hx)-u.angle),Math.cos(Math.atan2(hy,hx)-u.angle))
     if(Math.abs(delta)>PIVOT){u.angle+=Math.max(-PIVOT_RATE,Math.min(PIVOT_RATE,delta));u.move=true;return true}
    }
   }
   const sx=u.x,sy=u.y
   let forestSlow=false
   while(u.path.length&&budget>1e-6){
     const j=u.path.at(-1)
     if(!this.walkable(u,j)){u.path=null;return true}
     const dx=j%N+.5-u.x,dy=(j/N|0)+.5-u.y,len=Math.hypot(dx,dy)
     if(len<.64&&cell(u.x,u.y)===j&&u.segment&&u.path.length===1){u.path.pop();break}
     if(len<.65&&u.path.length>1){
      const next=u.path.at(-2)
      if(clearStep(this,u,next%N+.5,(next/N|0)+.5,N)){u.path.pop();continue}
     }
     if(len<.0001){u.path.pop();continue}
     // A hull doesn't carry on to a later waypoint that lies off its nose.
     if(u.ext&&!d.sea&&u.move&&len>.15&&Math.cos(Math.atan2(dy,dx)-u.angle)<Math.cos(PIVOT))break
     if(d.fellsTrees&&!forestSlow){
      const speed=this.forestPace(u,budget,dx,dy)
      forestSlow=speed<budget;budget=speed
     }
     const ds=Math.min(len,budget)
     const vx=dx*ds/len,vy=dy*ds/len
     if(!clearStep(this,u,round(u.x+vx),round(u.y+vy),N)){u.path=null;return true}
     if((o===u.dest||o===u.approach)&&(u.job==='move'||u.job==='advance')){
      if(!u.checkAt||this.tick>=u.checkAt){
       if(u.checkAt&&Math.hypot(u.x-u.checkX,u.y-u.checkY)<.8){
        if(this.gap(u,o)<1.75){this.idle(u);return false}
        u.bypass=this.tick+20
       }
       u.checkAt=this.tick+25;u.checkX=u.x;u.checkY=u.y
      }
     }
     const side=steer(this,u,vx,vy,N)
     if(side<0){u.blockedAt=this.tick;makeWay(this,u,vx,vy,N)}
     if(side){
      if((o===u.dest||o===u.approach)&&(u.segment||u.path.length>1||this.gap(u,o)>1.75)){
       if(u.lastObstruction!==j){u.lastObstruction=j;u.holds=0}
       if(++u.holds>=8){
        u.holds=0
        detour(this,u,o,N)
        break
       }
      }
      // In a fight a hull only edges round a neighbour in the direction it
      // faces; on the road it steers round as before.
      if(side>0&&(!u.ext||d.sea||!(u.foe||u.job==='attack')||(u.shiftX*Math.cos(u.angle)+u.shiftY*Math.sin(u.angle))>=.7*Math.hypot(u.shiftX,u.shiftY))){
       // Steering may choose a different lane from the prospective path.
       // Shortening its already collision-checked segment remains safe.
       const step=d.fellsTrees&&!forestSlow?this.forestPace(u,ds,u.shiftX,u.shiftY):ds
       const scale=step/ds
       u.x=round(u.x+u.shiftX*scale);u.y=round(u.y+u.shiftY*scale);u.walk+=step;u.move=true
      }else if(side>0){
       // Swing the nose toward the way round instead.
       const delta=Math.atan2(Math.sin(Math.atan2(u.shiftY,u.shiftX)-u.angle),Math.cos(Math.atan2(u.shiftY,u.shiftX)-u.angle))
       u.angle+=Math.max(-PIVOT_RATE,Math.min(PIVOT_RATE,delta));u.move=true
      }
      // A stationary unit can occupy an intermediate waypoint forever.
      // Skip just that point when the next point is directly accessible.
      if(u.path.length>1){
       const next=u.path.at(-2),x=next%N+.5,y=(next/N|0)+.5
       if(Math.abs(x-u.x)<1.7&&Math.abs(y-u.y)<1.7&&clearStep(this,u,x,y,N))u.path.pop()
      }else if(!o.k&&this.gap(u,o)<1.25)u.path.pop()
      break
     }
     u.x=round(u.x+vx);u.y=round(u.y+vy)
     u.walk+=ds;budget-=ds;u.move=true
     if(ds>=len-.0001)u.path.pop()
   }
   if(u.move)face(u,u.x-sx,u.y-sy)
   return u.move||u.segment||u.path.length>0
 }
 }
 let dx=target.x-u.x,dy=target.y-u.y,len=Math.hypot(dx,dy);
 let step=Math.min(len,d.speed/T);
 if(len>.001){u.x=round(u.x+dx/len*step);u.y=round(u.y+dy/len*step);u.angle=Math.atan2(dy,dx);u.walk+=step;u.move=true}
 return true
 }
 gather(u){resumeGather(this,u)}
 // A loaded human can be unable to unload precisely because their own
 // explicitly queued new drop-off has not been built. Only run that
 // single paid matching head project after ordinary delivery failed.
 resumeQueuedDrop(u,p){
  if(p.bot||p.god||u.k!=='worker'||u.inside||!u.task||!u.cargo||u.job!=='blocked')return false
  const head=u.route[0],o=head?.sites?.length===1?this.ids[head.sites[0]]:null
  if(!o||o.i!==u.i||o.hp<=0||!o.plan||!o.build||!Array.isArray(o.planPaid)||!o.planPaid.some(v=>v>0)||
     !['farm','lumber','mine'].includes(o.k)||!types[o.k].drop?.includes(u.carry)||!access(this,u,o,buildDistance))return false
  this.dispatch(u,u.route.shift())
  if(u.job==='build'&&u.target===o.id&&u.project){u.project.queuedDrop=o.id;return true}
  // Defensive fallback: a rejected dispatch does not erase the paid queue.
  u.route.unshift(head);deliver(this,u);return false
 }
 finishSite(u,done){
  if(u.project?.queuedDrop){
   // A rescued camp resolves the older held load before any later order.
   // Ordinary deliver/idle also clears the marker if the site disappeared.
   delete u.project.queuedDrop
   if(u.cargo){deliver(this,u);return}
  }
  if(u.follow?.length){
   // Spread crews across reachable, unclaimed panels. Start at the
   // drag origin for a single wall builder. Keep gates in queue order.
   const left=u.follow.filter(id=>this.ids[id]?.hp>0&&this.ids[id].build)
   u.follow=left
   if(left.length){
    let pick=0,best=Infinity
    for(let j=0;j<left.length;j++){
     const o=this.ids[left[j]]
     const panel=o.k==='wall'||o.k==='reinforced'
     if(left.length===1||!panel&&o.k!=='pipe'&&o.k!=='road'&&!(o.k==='bridge'&&o.roadCorridor))break
     const other=this.ids[o.builder]
     const busy=other?.hp>0&&other.job==='build'&&other.target===o.id
     const score=(busy?N*N*2:0)+(panel?j:(o.x-u.x)**2+(o.y-u.y)**2)
     if(score<best&&access(this,u,o,buildDistance)){
      pick=j;best=score
      if(panel&&!busy)break
     }
    }
    const o=this.ids[left.splice(pick,1)[0]]
    if(o.k==='pipe'||o.k==='road'||o.k==='wall'||o.k==='reinforced'||o.k==='bridge'&&o.roadCorridor)o.builder=u.id
    this.idle(u);u.project={x:o.x,y:o.y};u.job='build';u.target=o.id;u.dest={x:o.x,y:o.y}
    return
   }
  }
  if(done&&u.project&&afterBuild(this,u,done))return
  // The previous panel is often the nearest face of the last road tile.
  // Clear the lane using a normal move, without replacing queued orders.
  if(done?.k==='road'&&!u.route.length&&!u.task&&paved(this,cell(u.x,u.y))){
   for(const [dx,dy] of dirs.slice(0,4)){
    const x=Math.floor(u.x)+.5+dx,y=Math.floor(u.y)+.5+dy,j=cell(x,y)
    if(!this.fields[j]&&!this.block[j]&&this.walkable(u,j)){
     // A move stops within .46 of its target. Aim beyond the center
     // so both truck lanes (offset .29) have room to pass.
     this.order(u,x+.4*dx,y+.4*dy,null)
     return
    }
   }
  }
  if(u.task)this.gather(u)
  else this.idle(u)
 }
 blockedWork(u,o){
  if(u.job==='gather'){resumeGather(this,u,o);return}
  if(u.job==='build'){
   if(this.players[u.i].bot){this.finishSite(u);return}
   u.retryAt=this.tick+20+u.id%10;u.retryLayout=this.layout;u.busy=0;u.path=null
   return
  }
  if(u.job==='return'&&u.cargo){deliver(this,u,o);return}
  this.idle(u)
 }
 work(u){
 let p=this.players[u.i],o=this.ids[u.target];
 if(u.k==='worker'&&u.job==='build'&&u.constructionAside){
  const aside=u.constructionAside
  if(aside.until>this.tick&&this.moveTo(u,{x:aside.x,y:aside.y,id:-cell(aside.x,aside.y)},.36))return
  delete u.constructionAside;u.path=null;u.checkAt=0;u.retryAt=0
 }
 if(u.project?.queuedDrop&&(!o||o.hp<=0||o.id!==u.project.queuedDrop||o.i!==u.i||!types[o.k]?.drop?.includes(u.carry))){
  this.finishSite(u);return
 }
 if(u.k==='worker'&&u.job==='gather'&&u.task?.carcass)
  return frontier.harvest(this,u,()=>u.invocationHushUntil>this.tick&&invoker.hushLabor(this,u)?0:
   influence.gatheringRate(this,p,0,u)*(u.boomUntil>this.tick?2:u.battleLabor>this.tick?1.5:1),workTicks(p,0),capacity(p))
 if(!o||o.hp<=0){if(u.job==='build'){this.finishSite(u);return}if(u.job==='gather')this.gather(u);else if(u.job==='return'&&u.cargo)deliver(this,u);else this.idle(u);return}
 if(u.job==='build'&&!o.build&&o.hp>=o.max){this.finishSite(u,o);return}
 if(u.job==='build'&&constructionHold(this,u,o))return
 if(u.job==='build'&&u.retryAt>this.tick&&u.retryLayout===this.layout)return
 if(u.job==='gather'&&u.cargo){deliver(this,u);return}
 // A removed or changed depot must not accept an outdated delivery order.
 if(u.job==='return'&&u.cargo&&!dropFor(u,o)){deliver(this,u,o);return}
 if(u.job==='gather'&&o.k==='field'&&o.build&&finiteFarms(this.room)){
   // A paid planting can be resumed, but its zero stock is never
   // extracted before construction actually completes.
   if(u.task?.field===o.id&&o.i===u.i&&!u.route.length&&claimField(this,u,o)){u.job='build';u.project={x:o.x,y:o.y}}
   else{this.gather(u);return}
 }
 const building=u.job==='build'&&o.b
 const buildGap=building?buildDistance(o,u.x,u.y):0
 // A field builder's completed route can leave a tiny fractional offset
 // in its already accepted working cell. Keep the ordinary movement
 // endpoint tolerance here; the real walkable/reachable cell is required.
 const fieldEdge=buildGap>0&&buildGap<=.001&&u.k==='worker'&&o.k==='field'&&o.i===u.i&&o.build&&!u.inside&&
  u.path?.length===0&&u.routeId===o.id&&buildDistance(o,Math.floor(u.x)+.5,Math.floor(u.y)+.5)===0&&
  this.walkable(u,cell(u.x,u.y))&&access(this,u,o,buildDistance)
 const outOfReach=building?buildGap>0&&!fieldEdge:this.gap(u,o)>REACH
 // A soldier may approach the near side of a wall. A civilian needs
 // actual access to the job. Recheck an existing route after a breach,
 // new construction or a traffic blockade, even midway through a haul.
 if(!u.path||u.workLayout!==this.layout){
  u.workLayout=this.layout
  if(outOfReach&&this.walkable(u,cell(u.x,u.y))&&!access(this,u,o,building?buildDistance:null)){
   this.blockedWork(u,o);return
  }
 }
 // A worker inside a solid reservation must clear it before it can close.
 if(o.plan&&building){
  const inside=this.gap(u,o)===0&&!types[o.k].surface&&o.k!=='field'
  if((inside||!outOfReach)&&!begin(this,u,o))return
 }
 if(o.k==='field'&&u.job==='gather'){
   if(!claimField(this,u,o)){resumeGather(this,u);return}
   if(this.gap(u,o)>0){if(this.moveTo(u,{id:-o.id,x:o.x,y:o.y},.72))return}
   else{
    // The farmer works along the rows, a few strokes at each stand. A short
    // walk to the next stand inside the plot is part of the job.
    const spot=stand(o)
    u.path=null
    if(dist(u,spot)>.12&&walkTo(this,u,spot.x,spot.y))face(u,spot.x-u.x,spot.y-u.y)
   }
 }
 if(outOfReach||this.block[cell(u.x,u.y)]===o.id&&!felled(o)){
  if(building&&!this.players[u.i].bot)clearWay(this,u,o)
  if(!this.moveTo(u,o,.8))this.blockedWork(u,o)
  return
 }
 // Step right up to a tree, a rock face or a wall before swinging at it.
 if(!(o.k==='field'&&u.job==='gather')&&u.job!=='return'&&closeIn(this,u,o))return
 if(!(o.k==='field'&&u.job==='gather'))u.angle=Math.atan2(o.y-u.y,o.x-u.x)
 else if(!u.move)u.angle=stand(o).angle
 // An exhausted field stays as a bare plot. Only its assigned farmer,
 // after the final food was delivered, can buy the next planting here.
 if(o.k==='field'&&u.job==='gather'&&exhaustedField(this,o)){
   if(u.route.length){this.gather(u);return}
   replantField(this,u,o,T);return
 }
 if(u.k==='worker'&&(u.job==='gather'||u.job==='build')&&u.invocationHushUntil>this.tick&&invoker.hushLabor(this,u))return
 u.busy+=u.job==='gather'&&o.k!=='field'?influence.gatheringRate(this,p,u.resource,u)*(u.boomUntil>this.tick?2:u.battleLabor>this.tick?1.5:1):1;
 if(o.k==='field'&&u.job==='gather'){
   // Only labor advances a plot. Deliver three loads per harvest before replanting.
   // Fixed-point labor keeps existing growth and harvest markers intact.
   // Two loads of labor ripen a plot, then each load takes one more.
   const ticks=workTicks(p,0)
   o.labor=(o.labor||0)+(o.crop<100?800:400)*influence.gatheringRate(this,p,0,u)*(u.boomUntil>this.tick?2:u.battleLabor>this.tick?1.5:1)/farmWorkTicks(p)
   const next=o.crop<100?100:o.crop<125?125:150
   const work=Math.min(next-o.crop,Math.floor(o.labor/16+1e-6))
   o.crop+=work;o.labor-=work*16
   if(o.crop<next)return
   if(o.crop===150)o.crop=0
   u.busy=ticks
 }
 if(u.job==='build'){
 // Custom civ build times can end between two labor ticks. Clamp the last
 // step to zero so they complete, including a fractional timer from a save.
 if(o.build){const labor=Math.max(1,Math.min(o.build,Math.max(workdayLabor(this,p,u,o),influence.masonLabor(this,p,u,o),municipalLabor(this,p,u,o))*(u.boomUntil>this.tick?2:u.battleLabor>this.tick?1.5:1)));o.build=p.god?0:Math.max(0,o.build-labor);if(!o.build){delete o.buildPriority;if(o.k==='field'&&finiteFarms(this.room))plantField(o,p);if(!isPiece(o.k))complete(this,o,'built',o.k);this.oilDirty=true;if(o.k==='road'||o.k==='bridge')this.roadVersion++;if(o.k==='gate'||o.k==='bridge')this.layoutChanged()}o.hp=p.god?o.max:Math.min(o.max,o.hp+labor*o.max*.88/(spec(p,o.k).time*T))}
 // Buildings have twice the health since Dec 27; repairs mend twice as fast
 // so a repair takes as long as it did.
 else o.hp=Math.min(o.max,o.hp+municipalRepair(this,p,u,o));
 if(!o.build&&o.hp>=o.max-.01){o.hp=o.max;this.finishSite(u,o)}
 }else if(u.job==='gather'&&u.busy>=workTicks(p,u.resource)){
 if(o.r===1&&!felled(o))this.layoutChanged()
 u.cargo=Math.min(o.stock,capacity(p));u.carry=o.r;o.stock-=u.cargo;if(o.stock<=0&&!finishFieldHarvest(this,o))o.hp=0;
 deliver(this,u)
 }else if(u.job==='return'){
  const civilianUnload=fullUnloadMark(this,p,u,o)
  influence.earnRaw(this,p,u)
  const bonus=mentorDelivery(this,u)
  districts.delivery(this,p,o,u.carry,u.cargo)
  u.cargo+=bonus
  prosperity.earn(this,p.id,u.cargo)
  this.results?.earn(p.id,u.carry,u.cargo)
  unloadCargo(p,u,this.tick);this.gather(u)
  if(civilianUnload&&u.job==='gather'&&u.task===civilianUnload.task&&u.source===civilianUnload.source)u.civilianUnload=civilianUnload
 }
 }
 // The first ranks used to converge on the same occupied tile, then
 // repeatedly abandon the attack to regroup. March together until the
 // last few tiles, where each rifleman needs its own firing position.
 advanceSquad(u,target,reach){
  const march=u.march,spot=u.dest
  if(this.gap(u,target)>firingApproach(this.players[u.i],u)){
   // Refresh one shared field after a mobile target moves a few tiles.
   if(dist(march,target)>3){
    march.x=target.x;march.y=target.y;march.land=null;march.progress=null
   }
   const x=clamp(march.x+spot.offset.x,1,N-1),y=clamp(march.y+spot.offset.y,1,N-1)
   if(spot.x!==x||spot.y!==y){
    // The rank translation and lane check used the old target position.
    spot.x=x;spot.y=y;u.path=null;u.approach=null
    u.rankStep=null;u.laneCheck=null
   }
   if(this.moveTo(u,spot))return true
  }
  u.march=null;u.approach=null;u.path=null
  return this.moveTo(u,target,reach)
 }
 // Building gaps already end at the footprint. Mobile gaps are measured
 // center to center, including the extra hull length along a tank's heading.
 meleeReach(u,t,contact){
  if(t.b)return u.radius+.025
  const dx=u.x-t.x,dy=u.y-t.y,range=contact??(u.radius+reach(t,dx,dy)+.025)
  // A blocked swing must keep pathfinding until the obstacle is cleared.
  return dx*dx+dy*dy<=(range+1)**2&&!this.meleeLane(u,t,(x,y)=>this.walkable(u,x+y*N))?0:range
 }
 // A long hull can project within tool range through a wall. Check only
 // intervening cells, never the target cell (a boat can be in water).
 meleeLane(u,t,clear){
  let x=Math.floor(u.x),y=Math.floor(u.y)
  const tx=Math.floor(t.x),ty=Math.floor(t.y)
  const sx=Math.sign(tx-x),sy=Math.sign(ty-y),dx=Math.abs(t.x-u.x),dy=Math.abs(t.y-u.y)
  while(x!==tx||y!==ty){
   // Compare the next vertical and horizontal grid crossings without division.
   const a=x===tx?Infinity:Math.abs(x+(sx>0?1:0)-u.x)*dy
   const b=y===ty?Infinity:Math.abs(y+(sy>0?1:0)-u.y)*dx
   if(a===b&&!clear(x+sx,y)&&!clear(x,y+sy))return false
   if(a<=b)x+=sx
   if(b<=a)y+=sy
   if((x!==tx||y!==ty)&&!clear(x,y))return false
  }
  return true
 }
 approachMelee(u,t,range){
  // A route ends at a tile center. Take the last step to the nearest
  // face on foot, with the usual terrain and crowd checks.
  const gap=this.gap(u,t)
  // Fan out one tile before contact, including around a mobile
  // target when the first attackers already occupy the near side.
  if(range>0&&gap<=(t.b?1+u.radius:range+1)){
   const aim=meleePoint(u,t),ox=u.x,oy=u.y
   // Leave a sliver of clearance for rounding against a braced unit.
   // walkTo needs a step of at least .02, even at the edge of reach.
   const step=(gap-range+.021)/gap
   const x=ox+(aim.x-ox)*step,y=oy+(aim.y-oy)*step
   if((!t.b||clearStep(this,u,round(x),round(y),N))&&walkTo(this,u,x,y,true)){
    face(u,u.x-ox,u.y-oy)
    return true
   }
  }
  return this.moveTo(u,t,Math.max(.72,range))
 }
 fire(u,t){
 if(u.riot||suppressed(this,u,t))return
  const p=this.players[u.i],d=spec(p,u.k);if(excludedFlyingPlane(d,types[t.k],t.landed))return
  if(d.oneWay)return strategic.detonate(this,u,t)
  if(u.k==='president'&&!this.can(u,t))return
  if(d.melee&&this.gap(u,t)>this.meleeReach(u,t))return
  if(!air.fixed(u.k)&&!swivels(u,p)){
   const aim=d.melee?meleePoint(u,t):t
   u.angle=Math.atan2(aim.y-u.y,aim.x-u.x);u.turnTo=null
  }
  if(d.sub&&!naval.engage(u,this))return
 if(attackCooldown(this,u)>0)return;
 if(u.k==='operator')return strategic.deploy(this,u,t)
 // Fixed wings fire short bursts on each pass at a ground target.
 startAttackCooldown(this,u,u.blitzUntil>this.tick?Math.ceil(d.delay/1.5):air.fixed(u.k)&&!types[t.k].air?Math.ceil(d.delay/2):d.delay);
 if(d.sub)naval.ping(this,u)
 let dmg=(u.attack??d.damage)*(p.tech.guns&&u.k!=='president'?1.25:1)*(u.battleFury>this.tick?1.35:1);
 if(indirect(u.k))return launch(this,u,t,dmg)
 if(air.LOAD[u.k])return air.drop(this,u,t,dmg)
 // Strike fighters bomb surface targets, one stick per pass, and use the gun on aircraft.
 if(u.k==='jet'&&!(types[t.k].air&&!t.landed)){u.cd=d.delay*2;return air.drop(this,u,t,dmg)}
 dmg*=advantage(u.k,t.k)
 // Contact weapons land at once. Every other round has to get there first.
 if(d.melee){
  land(this,{u,i:u.i,k:u.k,target:t,power:dmg})
  u.fired=this.tick
  this.fx.push({from:u.id,seat:u.i,x:u.x,y:u.y,k:u.k,t:this.tick,melee:true});return
 }
 const travel=shoot(this,u,t,dmg)
 u.fired=this.tick
 this.fx.push({from:u.id,to:t.id,travel,hull:u.launchAngle??u.angle,angle:u.turret??u.angle,seat:u.i,x:u.launchX??u.x,y:u.launchY??u.y,b:u.b,sky:!!d.air,height:t.height??(air.fixed(t.k)?4.8:2.5),toAir:!!types[t.k].air&&!t.landed,tx:t.x,ty:t.y,k:u.k,t:this.tick})
 }
 stepUnit(u,squadFire){
 let p=this.players[u.i],d=spec(p,u.k);u.move=false;if(u.cd)u.cd--;
 if(u.riot)return riotStep(this,u)
 if(u.empUntil>this.tick&&!air.fixed(u.k))return
 if(u.surgeCast||u.surgeReaction&&domeSurge.react(this,u))return
 if(u.invocation&&invoker.tickUnit(this,u))return
 if(u.invocationHushUntil&&u.invocationHushUntil<=this.tick)delete u.invocationHushUntil
 if(u.invocationTideUntil&&!invoker.tideActive(this,u))delete u.invocationTideUntil
 if(u.inside)return
 if(u.abilityOrder&&abilityOrders.advance(this,u))return
 if(u.support)return frontier.flyStrike(this,u,d)
 if(u.job==='hunt')return frontier.hunt(this,u,d)
 if(u.k==='fpv')return strategic.fly(this,u)
 if(d.buoy)return mines.tick(this,u)
 if(u.dodge&&scorpion.dodge(this,u,d))return
 if(transport.preStep(this,u))return
 if(d.sub)naval.tick(u,this)
 if(u.berths&&u.hp>0)air.service(this,u)
 // Carrier production reserves a berth without turning the mobile unit into a building.
 if(u.k==='carrier'&&u.q.length&&(u.q[0].left=p.god?0:u.q[0].left-factoryRate(p,u.k)*influence.workerTraining(this,p,u))<=0){
  const k=u.q[0].k
  if(k==='fighter'&&this.spawn(u,k)){u.q.shift();u.opened=this.tick}
  else u.q[0].left=0
 }
 if(d.repairs&&!u.build&&this.tick%10===0)for(const a of this.nearby(u,4+(u.size||1))){
  if(!a.b&&!a.inside&&a.i===u.i&&a!==u&&a.hp>0&&a.hp<a.max&&a.fixed!==this.tick&&(d.sea?types[a.k].sea:types[a.k].armor)&&this.gap(a,u)<=4){
   a.hp=Math.min(a.max,a.hp+d.repairs);a.fixed=this.tick
  }
 }
 if(u.b){
 if(u.build)return;
 if(u.district)districts.tick(this,u)
 if(u.depotAnnex)annex.tick(this,u)
 if(u.sanctuaryCharter)invoker.tickCharter(this,u)
 if(u.sanctuaryArchive)invoker.tickArchive(this,u)
 if(u.k==='gate'){
  if(!u.locked)for(const a of this.nearby(u,1.5+GATE/2))if(this.allied(a.i,u.i)&&!a.b&&a.hp>0&&!a.inside&&!types[a.k].air&&!types[a.k].sea&&this.gap(a,u)<1.15){
   u.openUntil=this.tick+6;break
  }
 }
 if(u.k==='hospital'&&this.tick%10===0){
   for(const a of this.nearby(u,5+u.size))if(!a.inside&&a.i===u.i&&a.hp>0&&a.hp<a.max&&foot(a)&&this.gap(a,u)<=5&&a.treated!==this.tick){a.hp=Math.min(a.max,a.hp+5);a.treated=this.tick}
 }

 // God mode finishes the current order on its first step.
 if(u.q.length&&(u.q[0].left=p.god?0:u.q[0].left-factoryRate(p,u.k)*influence.workerTraining(this,p,u))<=0){
 const k=u.q[0].k
 if(!types[k].tech){
  const placed=queueMembers(u.q[0])>1?this.muster(u,k):this.spawn(u,k)
  if(!placed){u.q[0].left=0;return}
  // Only instant orders that actually put a vehicle in the world.
  // Commissioned planes still have to leave their hangar via the runway.
  if(p.god&&placed!==true&&!placed.inside&&(types[k].armor||types[k].sea||types[k].air||k==='trade'))placed.skyTick=this.tick
 }
 const receipt=u.q.shift()
 if(receipt.heroModel!==undefined)completedHeroIdentity(this,p,u,receipt)
 if(types[k].tech){
  p.tech[k]=true;complete(this,u,'study',k)
  for(const q of this.players)if(q!==p)q.known.add(k)
  if(types[k].resource===3)this.oilDirty=true
  if(k==='ind'||k==='avi')p.era++
  const line=types[k].line
  if(line)for(const v of this.owned)if(v.i===u.i&&v.k===line&&v.hp>0)applyTier(v,p,types[line])
  this.note(u.i,label(this.players[u.i].civ,k)+' complete')
 }
 else u.opened=this.tick
 }
 if(!d.damage)return;
 }
 if(u.k==='medic'&&this.tick%10===0){
 let friend=this.near(u,t=>!t.inside&&t!==u&&t.i===u.i&&foot(t)&&t.hp<t.max&&dist(t,u)<5,this.nearby(u,5));
 if(friend)friend.hp=Math.min(friend.max,friend.hp+14)
 }
 if(air.fixed(u.k)){
  const x=u.x,y=u.y
  if(!air.sortie(this,u)&&!(u.empUntil>this.tick))this.stepOrders(u,p,d)
  if(!(u.empUntil>this.tick))air.bombStep(this,u)
  // Orders, cooldowns and a lost target can all leave a plane without
  // a movement step. A release can also clear the movement flag.
  if(u.hp>0&&!u.landed&&u.fuelTick===this.tick){
   if(u.x===x&&u.y===y)air.fly(this,u)
   u.move=true
  }
  return
 }
 if(air.flies(u.k)&&!u.inside){
  const x=u.x,y=u.y
  this.stepOrders(u,p,d)
  if(u.hp>0&&u.x===x&&u.y===y){air.fly(this,u);u.move=true}
  return
 }
 this.stepOrders(u,p,d,squadFire)
 }
 // A worker at work drops its job to hit back at a close attacker, then
 // carries on with the same job. Stop, passive and move orders opt out.
 defend(u){
  if(!['gather','build','return','blocked'].includes(u.job)||u.stance==='passive'){u.defending=0;return false}
  let t=u.defending&&this.ids[u.defending]
  const threat=u.attacker&&this.tick-u.hit<=20&&this.ids[u.attacker]
  if(threat&&threat!==t&&this.can(u,threat)&&this.gap(u,threat)<=DEFEND_RANGE)t=threat
  // Stand ground permits a swing at contact, never a chase away from work.
  if(!t||t.hp<=0||!this.can(u,t)||this.gap(u,t)>(u.stance==='stand'?this.meleeReach(u,t):DEFEND_RANGE+1)){
   if(u.defending)u.path=null
   u.defending=0;return false
  }
  if(u.defending!==t.id)u.path=null
  u.defending=t.id
  const range=this.meleeReach(u,t)
  if(this.gap(u,t)>range){
   if(!this.approachMelee(u,t,range)){u.defending=0;u.path=null}
   return true
  }
  this.fire(u,t)
  return true
 }
 // Helicopters and drones fly without fuel. Only fixed wings refuel.
 stepOrders(u,p,d,squadFire){
 if(d.civilian&&this.defend(u))return
 if(u.job==='blocked'){
  if(u.cargo){if((this.tick>=u.waitDrop||this.layout!==u.retryLayout)&&!deliver(this,u))this.resumeQueuedDrop(u,p)}
  else if((this.tick>=u.retryAt||this.layout!==u.retryLayout)&&!keepFieldSupplyWait(this,u,p))this.gather(u)
  return
 }
 if(['gather','build','return'].includes(u.job)){this.work(u);return}
 if(u.job==='board'){transport.boardStep(this,u);return}
 if(u.job==='pickup'){transport.pickupStep(this,u);return}
 if(u.job==='drop'){transport.dropStep(this,u);return}
 if(u.job==='mine'){mines.lay(this,u);return}
 if(u.job==='fish'){
  if(u.k==='fishing'&&invoker.tideActive(this,u)&&this.tick%2===1)return
  if(++u.busy===10){p.stock[0]+=2;p.record.income+=2;this.results?.earn(p.id,0,2);prosperity.earn(this,p.id,2);u.busy=0}
  return
 }
 if(u.job==='trade'){tradeStep(this,u);return}
 if(u.job==='idle'&&u.turnTo!=null&&!u.move){
  const delta=Math.atan2(Math.sin(u.turnTo-u.angle),Math.cos(u.turnTo-u.angle))
  if(Math.abs(delta)<.33||!u.ext){u.angle=u.turnTo;u.turnTo=null}else u.angle+=Math.sign(delta)*.32
 }
 if(u.job==='idle'&&!u.b&&!(u.sq&&u.patrol)){
  if(u.route.length){if(!u.route[0].squadLeg){u.patrol=null;this.dispatch(u,u.route.shift());if(u.abilityOrder){abilityOrders.advance(this,u);return}if(u.invocation?.cast||u.surgeCast)return}}
  else if(u.patrol){
   u.patrol.reverse()
   const o=u.patrol[0];this.order(u,o.x,o.y,null,true)
  }
 }
 if(u.volley&&this.tick>=u.volley.next){
  const v=u.volley;launch(this,u,v,v.power,v.round)
 }
 const manual=u.job==='attack',bombard=u.job==='bombard'
 let range=d.range||0
 const view=sight(u,p)
 if(u.k==='operator'&&u.job==='advance'&&u.stance!=='passive'&&!u.drone&&!u.cd&&(this.tick+u.id)%4===0)
  strategic.opportunity(this,u,view)
 const moving=['move','advance'].includes(u.job)
 const swivel=swivels(u)
 const escort=u.escort&&this.ids[u.escort.id]
 if(u.escort&&(!escort||escort.hp<=0||escort.inside))u.escort=null
 // A plain move keeps ownership of the tracks and only fires on the way.
 // Everything else closes on whatever it can see: idle troops, troops at the
 // end of a move and every unit on an attack-move. On an attack-move a
 // unit with a target in range stops and fights, then rolls on.
 const hold=u.b||(!manual&&!bombard&&u.stance==='stand')||(u.job==='move'&&swivel)||(u.job==='idle'&&!!u.route[0]?.squadLeg)
 const scan=hold?range:view
 const acquire=u.k!=='operator'&&(!d.oneWay||u.job==='advance')&&d.damage&&u.stance!=='passive'&&(!u.escort||u.escort.guard)&&(!moving||swivel||u.job==='advance')
 let target=bombard?u.dest:manual?this.ids[u.target]:acquire?this.ids[u.foe]:null
 // A direct order owns the weapon. Transport, diving, a grounded jet
 // or a closed route may pause it but cannot hand it to auto-acquisition.
 if(manual){
  if(!target||target.hp<=0||this.allied(u.i,target.i)&&!authorized(this,u,target)){this.idle(u);return}
  // A formerly parked plane is no longer a legal infantry contact after
  // takeoff. Release the stale attack so the squad can resume its orders.
  if(excludedFlyingPlane(d,types[target.k],target.landed)){this.idle(u);return}
  if(!this.can(u,target))return
 }
 if(!manual&&!bombard&&acquire){
  // A recent attacker takes priority over an incidental auto-lock.
  // Respect passive, stand ground, defensive leash and plain move orders.
  // Civilians never go looking for a fight: they only hit back at close range.
  const leash=d.civilian?DEFEND_RANGE:p.net&&!hold&&!moving?Math.max(scan,scorpion.REACH):scan
  const threat=u.attacker&&this.tick-u.hit<=20&&this.ids[u.attacker]
  const squad=u.sq&&squadFire?.get(u.sq)
  const focus=squad?.aim,spotter=squad?.spotter,contact=squad?.contact
  if(threat&&this.can(u,threat)&&this.gap(u,threat)<=leash){
   target=threat;u.foe=threat.id
  }else if(focus&&this.can(u,focus)&&this.gap(u,focus)<=Math.min(range,leash)){
   target=focus;u.foe=focus.id
  }else if(spotter&&spotter!==u&&spotter.i===u.i&&sharesPursuit(u)&&
           (!target||!this.can(u,target)||this.gap(u,target)>range)&&
           spotter.hp>0&&!spotter.inside&&dist(u,spotter)<=2*SQUAD_FIGHT&&
           this.can(u,contact)&&this.gap(spotter,contact)<=sight(spotter,p)){
   // A nearby squadmate can guide the approach beyond personal sight.
   // Retaliation and shots in reach still take priority over pursuit.
   target=contact;u.foe=contact.id
  }else if(!target||!this.can(u,target)||this.gap(u,target)>leash+(d.civilian?1:0)){
   target=d.civilian?null:this.enemy(u,scan)||(p.net&&!hold&&u.job==='idle'&&!u.b&&u.stance==='aggressive'?scorpion.called(this,p,u):null);u.foe=target?.id
  }
  // Dedicated air defense covers a passing drone before resuming its
  // previous auto-lock. Do not spend a cooling weapon chasing a drone.
  if(this.hasFPV&&!u.cd&&(d.only==='air'||u.k==='aa')&&target?.k!=='fpv'&&
     !(threat&&target===threat&&this.gap(u,target)<=range)){
   let best=Infinity
   for(const v of this.nearby(u,range+(u.size||1))){
    if(v.k!=='fpv'||this.allied(v.i,u.i)||v.hp<=0)continue
    const gap=this.gap(u,v)
    if(gap<=range&&gap<best){target=v;best=gap}
   }
  }
  if(target&&u.stance==='defensive'&&!hold){
   u.anchor??={x:u.x,y:u.y}
   if(dist(u,u.anchor)>4.5||this.gap(u.anchor,target)>range+4.5)target=null
  }
 }
 if(p.net&&target&&target.id&&!d.civilian&&this.gap(u,target)<=view)scorpion.report(this,p,u,target)
 if(!target&&u.anchor){
  if(dist(u,u.anchor)>.83&&this.moveTo(u,u.anchor,.72))return
  u.anchor=null
 }
 if(target&&d.melee)range=this.meleeReach(u,target)
 const rolls=!u.b&&!d.air&&!d.sea&&!foot(u)&&range>=1
 let reach=rolls&&target&&u.closing===target.id?Math.max(.6,range*.85-.3):range
 if(reach<range&&this.gap(u,target)<=reach){u.closing=0;reach=range}
 if(target&&u.sq&&u.closeRanks&&!hold&&!bombard)reach=Math.max(.72,range-u.closeRanks)
 if(target&&this.gap(u,target)>reach&&!hold){
  if(manual&&this.tick<u.retryAt&&u.retryLayout===this.layout)return
  if(u.extend)u.extend=0
  if(rolls)u.closing=target.id
  const advanced=manual&&u.march?.pursuit?this.advanceSquad(u,target,reach):
   d.melee?this.approachMelee(u,target,reach):this.moveTo(u,target,reach)
  if(!advanced&&(!u.closeRanks||this.gap(u,target)>range)){
   if(manual){
    if(u.fallback===this.layout&&u.routeId===target.id)u.retryAt=0
    else{u.retryAt=this.tick+8+u.id%5;u.retryLayout=this.layout;u.path=null}
   }else if(bombard)this.idle(u)
   u.foe=null
  }
 }else if(moving&&(!target||swivel&&u.job==='move')){
  // A fixed wing overflies a waypoint rather than stopping on it.
  if(dist(u,u.dest)<(air.fixed(u.k)?1.2:d.air?.72:u.rankStep?.015:.46)||!this.moveTo(u,u.dest))this.idle(u)
 }else if(u.escort&&(!target||!u.escort.guard)&&dist(u,escort)>2.6)this.moveTo(u,escort,1.7)
 else if(u.coverBase&&u.job==='idle'&&!target&&!u.escort)air.coverBase(this,u)
 if(swivel){
  u.launchX=u.x;u.launchY=u.y;u.launchAngle=u.angle
  const [px,pz,lateral]=mounts[u.k]||[2.4,0,0] // legacy ship
  const hull=u.b?0:u.angle
  const prior=u.turret??hull
  let heading=hull
  if(target){
   const dx=target.x-u.x-px*Math.cos(hull)+pz*Math.sin(hull)
   const dz=target.y-u.y-px*Math.sin(hull)-pz*Math.cos(hull)
   heading=Math.atan2(dz,dx)-Math.asin(clamp(lateral/Math.max(.01,Math.hypot(dx,dz)),-1,1))
  }
  const delta=Math.atan2(Math.sin(heading-prior),Math.cos(heading-prior))
  u.turret=prior+clamp(delta,-.23,.23)
  if(Math.abs(delta)>.23)return
 }
 if(target&&this.gap(u,target)<=range){
  // The first automatic firing solution in simulation order sets the
  // squad's aim this tick. Never extend another soldier's weapon range.
  if(u.sq&&squadFire&&!manual&&!bombard){
   const squad=squadFire.get(u.sq)
   if(squad)squad.aim??=target
   else squadFire.set(u.sq,{aim:target})
  }
  if(air.fixed(u.k)&&!air.attackRun(this,u,target,range))return
  if(bombard&&air.LOAD[u.k]){
   if(u.cd>0)return
   u.cd=d.delay
   air.drop(this,u,target,(u.attack??d.damage)*(p.tech.guns?1.25:1))
  }else this.fire(u,target)
  if(air.LOAD[u.k]&&u.fired===this.tick){
   u.bombs--
   if(u.route.length)this.idle(u)
   if(!u.bombs)air.recall(this,u)
  }
 }
 }

 // Resolve after combat and production. A facility completed this tick
 // counts immediately. Resignation and political defeat bypass recovery.
 settleDefeats(){
  for(const p of this.players){
   if(p.dead)continue
   if(!p.forfeit&&this.room.regicide){
    // Resolve the whole trip through a transport and its hangar now,
    // so simultaneous command losses still draw.
    if(!transport.outerUnit(this,this.ids[p.commandTank]))p.forfeit='lost the command tank'
   }
   if(!p.forfeit&&this.victory==='hq'&&!this.seated(p))p.forfeit='lost the headquarters'
   if(!p.forfeit){
    if(p.hq.hp>0&&!p.hq.build)continue
    if(this.owned.some(a=>a.i===p.id&&a.b&&a.hp>0&&!a.build&&types[a.k].producer&&(a.k!=='fort'||this.orders(a).length))){
     if(p.hq.hp<=0&&p.reportedLoss!==p.hq.id){
      p.reportedLoss=p.hq.id
      this.note(p.id,'HQ lost. Rebuild with a worker under Military.')
     }
     continue
    }
   }
   p.dead=true
   this.results?.close(this,p)
   for(const a of this.owned)if(a.i===p.id)a.hp=0
   this.note(-1,p.name+' '+(p.forfeit||'lost the last unit producer'))
  }
 }
 // Time limit: the highest standing investment wins, ties to the lower seat.
 worth(p){
  const [economy,army]=standing(this,p.id)
  return (economy+army)/scale
 }
 timeUp(){
  const live=this.players.filter(p=>!p.dead&&!p.forfeit)
  if(!live.length)return
  // Price each active seat once, before elimination clears any assets.
  const totals=new Map(),shares=standings(this),investment=[]
  for(const p of live){
   const key=this.alliance[p.id]
   const [economy,army]=shares[p.id]
   investment[p.id]=economy+army
   totals.set(key,(totals.get(key)||0)+investment[p.id])
  }
  if(totals.size<2)return
  const side=p=>totals.get(this.alliance[p.id])
  for(const p of live)this.results?.deadline(p.id,investment[p.id]/scale,side(p)/scale)
  const best=live.reduce((a,b)=>side(b)>side(a)?b:a)
  for(const p of live)if(!this.allied(p.id,best.id)){
   p.forfeit=side(p)===side(best)?'lost the time-limit tiebreak':'was outscored at the time limit'
  }
 }
 // Expand an existing university. Its ID stays private, even though
 // every commander knows the project location and both deadlines.
 startWonder(p,a){
  const plan=this.wonder
  if(!plan||a.k!=='university'||a.plan||a.build||a.i!==p.id||a.hp<=0)return
  if(p.wonderId)return this.note(p.id,'A Wonder is already underway.')
  if(!p.god){
   if(plan.cost.some((v,j)=>p.stock[j]<v))return this.note(p.id,'Insufficient supplies for a Wonder.')
   plan.cost.forEach((v,j)=>{p.stock[j]-=v;p.record.spent+=v})
  }
  const ready=this.tick+plan.duration
  p.wonderId=a.id
  plan.sites.push({i:p.id,x:a.x,y:a.y,ready,end:ready+plan.hold})
  plan.sites.sort((a,b)=>a.end-b.end||a.i-b.i)
  strategic.announce(this,p.name+' has started a Wonder!')
 }
 // The first deadline can belong to multiple seats. Resolve them together
 // after damage, resignations and producer losses, never by command order.
 scoreWonders(live){
  const plan=this.wonder
  plan.sites=plan.sites.filter(site=>{
   const p=this.players[site.i]
   if(p.dead||!this.ids[p.wonderId]){
    delete p.wonderId
    strategic.announce(this,p.name+' lost the Wonder.')
    return false
   }
   if(this.win===-1&&plan.hold&&this.tick===site.ready)strategic.announce(this,p.name+' completed a Wonder. Five minutes to stop it!')
   return true
  })
  const first=plan.sites[0]
  if(this.win!==-1||!first||this.tick<first.end||live.every(p=>this.allied(p.id,live[0].id)))return
  this.win=plan.sites.some(s=>s.end===first.end&&!this.allied(first.i,s.i))?-2:first.i
  plan.decided=true
 }
 // Resolve after casualties, transport losses and producer defeat. Only
 // the public alliance and clock leave the simulation, never unit IDs.
 scoreHill(live){
  const h=this.hill
  let side=-1,contested=false,present=false
  for(const u of this.army){
   if((u.x-h.x)**2+(u.y-h.y)**2>h.radius**2)continue
   const d=types[u.k]
   if(!d.damage||d.civilian||d.sea||d.air)continue
   const key=this.alliance[u.i]
   if(key===h.side)present=true
   if(side<0)side=key
   else if(side!==key)contested=true
  }
  h.contested=contested
  if(!present){
   h.side=contested?-1:side
   h.held=0
  }
  if(!contested&&side>=0&&++h.held>=h.goal)
   this.win=live.find(p=>this.alliance[p.id]===side).id
 }
 ai(p){commandBase(this,p);influence.aidComputer(this,p);battlePowers.bot(this,p)}
 step(){
 if(this.win!==-1)return;
 if(N!==this.n)useSize(this.n)
 this.tick++;
 battlePowers.step(this)
 domeSurge.advance(this,damage)
 prophetSpells.advance(this)
 for(const p of this.players)if(p.god)p.stock.fill(GOD_STOCK)
 strategic.tick(this)
 if(this.tick%10===0)for(const [id,p] of this.contacts)if(this.tick>=p.until)this.contacts.delete(id)
 if(this.tick%T===0){pump(this);market.recover(this.market);market.sellSurplus(this);market.buyShortages(this)}
 // Use completed buildings at the start of this tick. Carry fractions exactly.
 for(const p of this.players)if(!p.dead){
  expireLoads(p,this.tick)
  if(civicReview())civic.advance(this,p)
  p.taxCarry+=income(p)*(p.boomUntil>this.tick?2:1)
  const earned=Math.floor(p.taxCarry/(60*T))
  p.stock[MONEY]+=earned;p.record.income+=earned
  if(earned){this.results?.earn(p.id,MONEY,earned);prosperity.earn(this,p.id,earned)}
  p.taxCarry-=earned*60*T
 }
 // Civic recovery is much less frequent than ordinary computer planning.
 if(civicReview())for(const p of this.players)if(p.bot&&!p.dead){civic.aidComputer(this,p);districts.aidComputer(this,p)}
 // Computer players think once every two seconds, each on its own tick.
 for(const p of this.players)if(p.bot&&!p.dead&&(this.tick+(p.id+19)*7)%20===0)this.ai(p)
 if(civicReview())recruitment.tick(this)
 this.indexTargets()
 statusTick(this)
 resolve(this)
 arrive(this)
 scorpion.warn(this)
 frontier.wildlife(this)
 indexTraffic(this,N)
 prepareRanks(this,N)
 const squadFire=this.squadContacts()
 for(let o of this.active)if(o.hp>0){
  if(!types[o.k].sea||types[o.k].buoy){
   const busy=o.busy
   this.stepUnit(o,squadFire)
   // A displaced or defending builder keeps its assignment. End the
   // hammer pose if work() didn't advance the count this tick.
   if(o.job==='build'&&o.busy===busy)o.busy=0
   if(o.move&&TRAMPLERS.has(o.k))this.trample(o)
   continue
  }
  const x=o.x,y=o.y,angle=o.angle
  this.stepUnit(o)
  carryWay(this,o,x,y,angle,N)
 }
 air.separate(this)
 // Passive hero healing uses simulated time, not renderer or wall time.
 // Include living heroes in transport and the local Prophet test hero.
 // Dead or unfinished entities never regenerate, and healing caps at max HP.
 if(this.tick%T===0)for(const o of this.owned)if(o.hp>0&&o.hp<o.max&&!o.plan&&!o.build&&(types[o.k].hero||o.k==='prophet'))o.hp=Math.min(o.max,o.hp+o.max*.01)
 mentorPulse(this)
 this.keepSquads()
 // Limit displacement over the whole tick, regardless of crowd size.
 // Passing traffic yields to a stationary worker, guard or firing line.
 // Parked units told nothing in particular give way to a friend that has
 // no way around them this tick; Stop and Stand ground hold their place.
 // Traffic captured the starting positions before orders ran. Resolve
 // all cuts together so a column invalidates connectivity once per tick.
 let opened=false
 for(let a of this.army){
  if(a.move&&types[a.k].fellsTrees&&a.hp>0&&!a.inside&&(a.x!==a.px||a.y!==a.py)&&this.fellTrees(a))opened=true
  a.giveWay=!a.move&&a.job==='idle'&&!a.braced&&a.stance!=='stand'&&!a.route.length
  a.yieldLeft=onRoad(a)?0:a.move?.045:a.job==='idle'?(a.giveWay?.03:0):.012
 }
 if(opened)this.layoutChanged()
 // Collision corrections total at most .045 per unit. Adjacent 2x2
 // buckets cover all possible contacts. Preserve original pair order.
 const index=this.contactIndex??=bucketIndex()
 const cells=resetBuckets(index),candidates=[]
 for(let n=0;n<this.army.length;n++){
 let a=this.army[n];if(types[a.k].air)continue;
 const key=Math.floor(a.x*.5)+STRIDE*Math.floor(a.y*.5)
 candidates.length=0
 for(let dy=-STRIDE;dy<=STRIDE;dy+=STRIDE)for(let dx=-1;dx<=1;dx++){
   const bucket=cells[key+dx+dy]
   if(!bucket)continue
   for(const j of bucket){
    // Units with no displacement budget cannot push one another.
    // Their budget can only shrink during this pass.
    const b=this.army[j]
    if(!a.yieldLeft&&!b.yieldLeft)continue
    // Only a can move before this pair is visited. Leave room for its
    // entire correction budget plus rounding, then recheck in ID order.
    const span=a.radius+b.radius+(a.ext||0)+(b.ext||0)+.06
    if(Math.abs(a.x-b.x)<=span&&Math.abs(a.y-b.y)<=span)candidates.push(j)
   }
 }
 const bucket=cells[key]??=[]
 if(!bucket.length)index.used.push(bucket)
 bucket.push(n)
 if(candidates.length>1)candidates.sort((a,b)=>a-b)
 for(const j of candidates){
 const b=this.army[j]
 if(Math.abs(a.x-b.x)>2||Math.abs(a.y-b.y)>2)continue
 // A parked unit can yield to a blocked friend with a move order.
 // Evaluate that per pair before measuring a separation we may never use.
 const yieldA=yieldsTo(a,b,this.tick),yieldB=yieldsTo(b,a,this.tick)
 if(!yieldA&&!yieldB)continue
 let dx=a.x-b.x,dy=a.y-b.y;if(!dx&&!dy)dx=.1;
 // Most broad-phase pairs cannot touch even nose to nose. Test only
 // after earlier corrections, then share the exact gap for both hulls.
 const clearance=a.move||b.move?(passing(a,b)?.54:.94):.72
 const max=(a.radius+b.radius+(a.ext||0)+(b.ext||0))*clearance+.00001
 if(dx*dx+dy*dy>max*max)continue
 const gap=Math.hypot(dx,dy),limit=(reach(a,-dx,-dy,gap)+reach(b,dx,dy,gap))*clearance
 let push=(limit-gap)*.13;
 if(push>0)for(let o of [a,b]){
 if(o===a?!yieldA:!yieldB)continue
 let shift=Math.min(push,o.yieldLeft),s=(o===a?shift:-shift)/gap,x=round(o.x+dx*s),y=round(o.y+dy*s);
 // A hull is eased forward or back along its length, never shoved sideways.
 if(o.ext&&(!o.move||o.foe||o.job==='attack')&&!types[o.k].sea){const c=Math.cos(o.angle),n=Math.sin(o.angle),along=(dx*c+dy*n)*s;x=round(o.x+c*along);y=round(o.y+n*along)}
 if(x>0&&y>0&&x<N&&y<N&&clearStep(this,o,x,y,N)){o.x=x;o.y=y;o.yieldLeft-=shift}
 }
 }}
 if(this.deadlineTick&&this.tick===this.deadlineTick){
  // Last-tick producer losses take precedence over a win on points.
  this.settleDefeats()
  this.timeUp()
 }else if(this.secondaryDeadlineTick&&this.tick===this.secondaryDeadlineTick&&this.win===-1){
  // A primary resolution on this very tick takes precedence: eliminated
  // sides never score and a reached income goal beats the secondary clock.
  this.settleDefeats()
  if(this.prosperity)prosperity.settle(this)
  if(this.win===-1)this.timeUp()
 }
 // God mode holds every stock at its fixed amount, after the step's income.
 for(const p of this.players)if(p.god)p.stock.fill(GOD_STOCK)
 this.settleDefeats()
 for(const a of this.owned)if(a.inside){
  const t=transport.outerUnit(this,a)
  if(!t)a.hp=0
  else{a.x=t.x;a.y=t.y}
 }
 // Most ticks lose nothing: keep the lists as they are then.
 let lost=false
 for(const o of this.objs)if(!(o.hp>0)){lost=true;break}
 if(!lost)for(const o of this.owned)if(!(o.hp>0)){lost=true;break}
 if(lost)this.owned=this.owned.filter(o=>o.hp>0);
 if(lost)this.objs=this.objs.filter(o=>{
 if(o.hp>0)return true;
 if(o.i>=0&&!o.b&&!o.departed)this.results?.loss(o)
 if(o.k==='fpv')strategic.reload(this,o)
 if(air.fixed(o.k))air.release(this,o);
 if(['pipe','oil','refinery'].includes(o.k))this.oilDirty=true
 if(o.k==='pipe'){const p=this.players[o.i];if(!p.cuts.size)this.note(o.i,'Pipeline hit. Shift-click Oil to locate damage.');p.cuts.add(cell(o.x,o.y))}
 if(o.k==='road'||o.k==='bridge')this.roadVersion++
 if(o.i<0||o.k==='bridge'||o.b&&!types[o.k].surface&&o.k!=='field')this.layoutChanged()
 if(o.b||o.i<0)this.footprint(o,j=>{if(this.block[j]===o.id)this.block[j]=0;if(this.fields[j]===o.id)this.fields[j]=0});
 if(o.i>=0&&!o.inside&&!o.plan&&!o.replaced)this.fx.push({x:o.x,y:o.y,t:this.tick,boom:true,height:o.height??(air.fixed(o.k)?4.8:2.5),b:o.b,k:o.k,from:o.id,seat:o.i,angle:o.angle,sky:!!types[o.k].air&&!o.landed});
 delete this.ids[o.id];return false
 });
 this.fx=this.fx.filter(f=>this.tick-f.t<10);if(this.invocationEvents){this.invocationEvents=this.invocationEvents.filter(e=>e.end>this.tick);if(!this.invocationEvents.length)delete this.invocationEvents}this.recount();
 const live=this.players.filter(p=>!p.dead)
 // Score special objectives after casualties and before the final report.
 // A sole surviving alliance wins outright, even on an objective deadline.
 if(this.hill&&live.some(p=>!this.allied(p.id,live[0].id)))this.scoreHill(live)
 if(this.wonder&&this.wonder.sites.length)this.scoreWonders(live)
 if(this.prosperity)prosperity.settle(this)
 if(!live.length)this.win=-2
 else if(live.every(p=>this.allied(p.id,live[0].id)))this.win=live[0].id
 if(this.scenarioTriggers&&this.win===-1)advanceScenarioTriggers(this)
 if(this.win!==-1||this.tick%this.interval===0)sample(this)
 }
}

// Retain the actual implementation to honor custom prototype overrides.
const ordinaryRegionWalkable=World.prototype.walkable

// A custom route callback or predicate is authoritative.
const ordinaryRegionFactory=World.prototype.regionWalkable,ordinaryRouteGap=World.prototype.gap,ordinaryRouteSetHas=Set.prototype.has

const ordinaryRouteMethod=World.prototype.route
