import * as frontier from './frontier.mjs'
import {feedbackRows} from './unit_effect_feedback.mjs'
import {heroChoiceRoom,sharedOpeningHeroes,knownOpeningChoice,validOpeningVector} from './heroes.mjs'
import {localPlaytestOptions,activeLocalPlaytestRoom,localPlaytestReport} from './local_playtest_rules.mjs'
import {activeSharedRules,sharedEnabled,sharedRuleReport,sharedModeAllowed} from './shared_rules.mjs'
import {localMatchOptions,matchOptionsReport,magicEnabled} from './match_options.mjs'
import {report as battleReport} from './battle_powers.mjs'
import {packUnits,squadRoutes} from './unit_rows.mjs'
import {housingPlanner} from './housing_planner.mjs'
import {unifiedRoads} from './infrastructure.mjs'
import * as annex from './depot_annex.mjs'
import {municipalRoom} from './municipal.mjs'
import * as invocation from './invocation.mjs'
import * as domeSurge from './dome_surge.mjs'
import {report as abilityOrderReport} from './ability_orders.mjs'
import * as prophetSpells from './prophet_spells.mjs'
import {strikeRemaining} from './hero_power_status.mjs'
import {prioritySite} from './construction.mjs'
import * as recruitment from './recruitment.mjs'
import {civicReview} from './civic_review.mjs'
import {freightReport} from './trade.mjs'
import {report as prosperityReport} from './prosperity.mjs'
import {localEconomicProfile,normalizedEconomies} from './economic_personality.mjs'
import {normalizedHandicaps,normalizedAiTargets,normalizedWorkers,localSeatEras,normalizedSeatEras,depositAbundance,activeOnlineAiGrowth,assertOnlineAiGrowthRoom,ONLINE_AI_GROWTH_TARGET,ONLINE_AI_GROWTH_VERSION} from './handicaps.mjs'
import {ceiling as aiCeiling} from './commander.mjs'
import {brief,copiedPrices,regicideReport} from './dispatch.mjs'
import {observe,observeResources,observeOil,unworkedBuilding} from './recon.mjs'
import {mergeExplored,fogShade} from './fog_transport.mjs'
import {byteBase64 as b64} from './byte_encoding.mjs'
import {encodeCivilianDelta} from './civilian_row_cache.mjs'
import {ISLANDS,TEAM_ISLANDS,islandShore} from './islands.mjs'
import {unitAction} from './labor.mjs'
import {oilRate,capacity,gatheringPace} from './gathering.mjs'
import {Results,cityBuilding,marketSummary} from './results.mjs'
import {credit,points,standings as investments} from './investment.mjs'
import {visiblePatch,idleAssignmentAllowed,fieldOwner} from './economy.mjs'
import {finances,requirement,nationLimits,unavailable} from './rules.mjs'
import {report as civicReport} from './initiatives.mjs'
import {report as influenceReport,powerbookRoom,expandedRoom,gatheringTicks as influenceGatheringTicks} from './powerbook.mjs'
import {report as districtReport} from './districts.mjs'
// One local match process per desktop session. Multiplayer relays commands only.
import net from 'node:net'
import {randomUUID} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,rmSync,renameSync} from 'node:fs'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {Timeline} from './timeline.mjs'
import {formationEnvelope} from './formations.mjs'
import {clone} from './clone.mjs'
import {encode as encodeMatch,decode as decodeMatch} from './save.mjs'
import {World,N,nations,types,cell,sight,colors,basepoints,secondaryDeadlineMinutes,useSize,T,queueMembers,queueDuration} from './sim.mjs'
import {price} from './roster.mjs'
import {finiteFarms,FARM_SUPPLIES_WAIT} from './finite_farms.mjs'
import {VERSION,VERSION2,VERSION3,VERSION4,VERSION5,VERSION6,VERSION7,surfaceBytes,canonicalScenario,canonicalScenarioTriggers,checkScenarioRoom,scenarioRoom,scenarioOptions,scenarioHumans,scenarioTitle,readScenarioTitle,hashPrefix,scenarioAnnouncement,announcedHash,cleanScenarioChat} from './scenario_data.mjs'
import {scenarioPreview} from './scenario_world.mjs'
import {scenarioStore} from './scenario_store.mjs'
import {report as scenarioTriggerReport,validScenarioTriggerProgress} from './scenario_triggers.mjs'
import {scenarioPalette} from './scenario_palette.mjs'
import {applyScenario,ScenarioTransactionError} from './scenario_transactions.mjs'
import {scenarioTemplates,scenarioTemplate} from './scenario_templates.mjs'
import {scenarioTemplateOptions,configureScenarioTemplate} from './scenario_template_config.mjs'
import {prepareScenarioComparison,compareScenarioRevisions,scenarioRevisionSnapshot,ScenarioComparisonError} from './scenario_compare.mjs'
import {scenarioLint} from './scenario_lint.mjs'
import {geographicMap,GEOGRAPHIC_SIZE} from './geographic_maps.mjs'
import {startPoints,desert,desertPlan,terrainAt,biomes,mapEdge,MAX_SEATS,MAX_TEAMS,ALPINE_PASS,alpinePlan} from './maps.mjs'
const socket=net.createConnection(+process.argv[2],'127.0.0.1')
socket.setNoDelay(true);socket.setEncoding('utf8')
function send(data){
 if(reuseUnits&&data.units?.length)packUnits(data)
 socket.write(JSON.stringify(data)+'\n')
}
socket.on('connect',()=>send({token:process.argv[3]}))
socket.on('close',()=>process.exit())
socket.on('error',()=>process.exit(1))
let w,room,seat=0,speed=1,pause=false,stress=false,lastFx=-1,resources=[],online=false
let survey=0
// Once the client asks for changes only, a snapshot leaves out every unit
// whose row is the same as in the one before.
let changes=false,told=new Map()
let replay=null
// Watching a match between computer players. No seat is the viewer's own: the
// seat they follow only decides whose supplies and orders the snapshot details.
let watch=false,lost=[],board=[],pulse=[]
let explored=new Uint8Array(N*N)
let reuseFog=false,lastFog=null,reuseUnits=false
import {tileFrame} from './barriers.mjs'
import {PlacementView} from './placement.mjs'
let placement
import {front} from './conquest.mjs'
import {breaks as pipeBreaks} from './oil.mjs'
import * as air from './airfields.mjs'
import * as naval from './naval.mjs'
import * as mines from './mines.mjs'
import {warhead} from './strategic.mjs'
import {trait,offered} from './doctrine.mjs'
import * as transport from './transport.mjs'
import * as lobby from './lobby.mjs'
import {mark as civMark} from './civs.mjs'
import {view as marketView,DEFAULT_CASH_FLOOR} from './market.mjs'
// Commands are replayed locally. Bump this when movement or other match
// rules change, even when the command format itself stays the same.
// Games with different custom civs cannot play together either (engine/civs.mjs).
const protocol='AoN2027010260'
// Scenario rooms use their own immutable content title and protocol.
const scenarioProtocol='AoN2027010261'
const scenarioProtocolV2='AoN2027010262'
const scenarioProtocolV3='AoN2027010263'
const scenarioProtocolV4='AoN2027010264'
const scenarioProtocolV5='AoN2027010265'
const scenarioProtocolV6='AoN2027010266'
// QA changes transport only, never the production room identity.
// A requested but malformed loopback override must never fall back to the public relay.
const scenarioV6QARequested=process.env.AON_SCENARIO_V6_QA==='1'
const scenarioV6Relay=process.env.AON_SCENARIO_V6_QA_RELAY||''
const scenarioV6QA=scenarioV6QARequested&&/^http:\/\/127\.0\.0\.1:[1-9][0-9]{0,4}\/$/.test(scenarioV6Relay)&&Number(scenarioV6Relay.match(/:(\d+)\/$/)?.[1])<=65535
// V7 production uses the same identity on public or explicitly requested local QA transport.
const scenarioV7QARequested=process.env.AON_SCENARIO_V7_QA==='1'
const scenarioV7Relay=process.env.AON_SCENARIO_V7_QA_RELAY||''
const scenarioV7QA=!scenarioV6QARequested&&scenarioV7QARequested&&/^http:\/\/127\.0\.0\.1:[1-9][0-9]{0,4}\/$/.test(scenarioV7Relay)&&Number(scenarioV7Relay.match(/:(\d+)\/$/)?.[1])<=65535
const scenarioProtocolV7='AoN2027010267'
const scenarioQARelay=scenarioV7QA?scenarioV7Relay:scenarioV6QA?scenarioV6Relay:null
const scenarioBuild=version=>version===VERSION7?scenarioProtocolV7:version===VERSION6?scenarioProtocolV6:version===VERSION5?scenarioProtocolV5:version===VERSION4?scenarioProtocolV4:version===VERSION3?scenarioProtocolV3:version===VERSION2?scenarioProtocolV2:scenarioProtocol
// After the version comes the match setup (lobby.mjs), a space and the name.
const roomTitleOf=r=>lobby.readRoomTitle(r?.name,protocol,civMark)
const codeOf=r=>roomTitleOf(r)?.code||''
const compatible=r=>!!lobby.decode(codeOf(r))
const lockedOptions=o=>!!(o?.sharedRules||o?.aiGrowthTarget)
const requiresAgreement=r=>activeSharedRules(r)||activeOnlineAiGrowth(r)
const growthMeta=r=>activeOnlineAiGrowth(r)?{aiGrowthTarget:r.aiGrowthTarget,aiGrowthVersion:r.aiGrowthVersion,setup:r.setup,wireTitle:r.wireTitle,build:protocol}:{}
const hasGrowthMeta=o=>!!o&&(Object.hasOwn(o,'aiGrowthTarget')||Object.hasOwn(o,'aiGrowthVersion'))
function validGrowthSession(s){
 if(s?.aiGrowthTarget!==ONLINE_AI_GROWTH_TARGET||s.aiGrowthVersion!==ONLINE_AI_GROWTH_VERSION||s.build!==protocol||typeof s.wireTitle!=='string'||typeof s.setup!=='string')return false
 const title=lobby.readRoomTitle(s.wireTitle,protocol,civMark),original=title&&lobby.parse(title.code),proposed=lobby.parse(s.setup)
 return original?.aiGrowthTarget===ONLINE_AI_GROWTH_TARGET&&proposed?.aiGrowthTarget===ONLINE_AI_GROWTH_TARGET&&
  (original.sharedRules||0)===(proposed.sharedRules||0)&&lobby.encode(proposed)===s.setup
}
const sameGrowthMeta=(meta,r)=>validGrowthSession(meta)&&meta.setup===r.setup&&meta.wireTitle===r.wireTitle

// What this player last saw of the room they are in, for when the lobby
// service no longer lists the changes that led to it.
let known=null
// A room as the client and World read it: the setup it opened with and every
// change people made since. Members join in order, so the list of seats names
// each one's team and colour.
function decode(r,mine=false){
 const original=codeOf(r),initial=lobby.parse(original),mask=initial?.sharedRules||0,growth=initial?.aiGrowthTarget||0
 const previous=r.code&&known?.room===r.code?known:null
 if(previous&&(mask||growth||previous.mask||previous.growth)&&previous.title!==r.name)throw Error('The immutable shared room title changed. Rejoin a new room.')
 const {setup:code,log,sync,lines}=lobby.fold(original,r.chat,previous)
 if(mine)known={room:r.code,setup:code,lines,title:r.name,mask,...growth?{growth}:{}}
 const setup=lobby.decode(code)
 // Only the title codec defines ordinary shared rules, never relay extras.
 const {sharedRules:ignoredMask,sharedRulesVersion:ignoredVersion,matchOptionsVersion:ignoredOptions,disableMagic:ignoredMagic,disableWildlife:ignoredWildlife,enableMud:ignoredMud,mud:ignoredRawMud,aiGrowthTarget:ignoredGrowth,aiGrowthVersion:ignoredGrowthVersion,aiTargets:ignoredLocalAiTargets,...raw}=r
 return {...raw,...setup,...mask||growth?{wireTitle:r.name}:{},setup:code,options:lobby.parse(code),name:roomTitleOf(r).name,
  ...(Array.isArray(r.chat)?{chat:log,sync}:{}),
  ...(Array.isArray(r.players)?{players:r.players.map((p,i)=>({...p,color:setup.seats[i]?.color,team:setup.seats[i]?.team|0}))}:{})}
}
const mismatch='Different PC game version. Restart the launcher to update.'
// The folder the client keeps its profile in, for the online session file.
const home=process.argv[4]||''
const scenarios=scenarioStore(home)
const load=name=>{try{return JSON.parse(readFileSync(join(home,name),'utf8'))}catch{return null}}
const save=(name,v)=>{if(!home)return;try{mkdirSync(home,{recursive:true});writeFileSync(join(home,name),JSON.stringify(v))}catch{}}
// One lasting identity per installation, so the relay knows a player who
// comes back after a crash, a closed window or a restarted computer.
const identity=load('net.json')
let nick='Commander',civ=1,key=typeof identity?.key==='string'?identity.key:randomUUID(),generation=0,queue=[],lastNet=0
if(!identity?.key)save('net.json',{key})
// The online match in progress, kept until it ends or the player leaves.
const SESSION='session.json'
let session=load(SESSION)
if(session&&!(Date.now()-session.at<12*3600e3&&typeof session.code==='string'))session=null
const forget=()=>{session=null;if(home)try{rmSync(join(home,SESSION),{force:true})}catch{};unsave()}
// The online match on disk, every half minute, so a player whose game
// closed rejoins from there instead of replaying the whole match.
const MATCH='match.bin',MATCH_META='match.json'
let saved=null,saving=false,restored=null,resumedFrom=0,scenarioCueResume=false
const unsave=()=>{saved=null;if(home)for(const f of [MATCH,MATCH_META])try{rmSync(join(home,f),{force:true})}catch{}}
function keep(mark){
 if(!home||saving)return
 let bytes
 try{bytes=encodeMatch(mark.world)}catch(e){send({note:'Match save skipped: '+e.message});return}
 const meta={code:room.code,start:room.start,seat,tick:mark.tick,orders:tl.tally(mark.tick),...room.scenario?{scenarioHash:room.scenarioHash}:{},...activeSharedRules(room)?{sharedRulesVersion:room.sharedRulesVersion,sharedRules:room.sharedRules,setup:room.setup,wireTitle:room.wireTitle,build:protocol,...sharedOpeningHeroes(room)?{openingHeroChoices:room.openingHeroChoices}:{}}:{},...growthMeta(room)}
 saving=true
 mkdirSync(home,{recursive:true})
 // Write beside the old save, then swap, so a crash never leaves half a file.
 writeFile(join(home,MATCH+'.new'),bytes).then(()=>{
  renameSync(join(home,MATCH+'.new'),join(home,MATCH))
  save(MATCH_META,meta);saved=meta
 }).catch(()=>{}).finally(()=>{saving=false})
}
// The save for this match and seat, read back, or null.
function reload(r,id){
 const meta=load(MATCH_META)
 if(!meta||meta.code!==r.code||meta.start!==r.start||meta.seat!==id||r.scenario&&meta.scenarioHash!==r.scenarioHash)return null
 if(activeSharedRules(r)&&(meta.sharedRulesVersion!==r.sharedRulesVersion||meta.sharedRules!==r.sharedRules||meta.setup!==r.setup||meta.wireTitle!==r.wireTitle||meta.build!==protocol))return null
 if(activeOnlineAiGrowth(r)?!sameGrowthMeta(meta,r):hasGrowthMeta(meta))return null
 try{
  const world=decodeMatch(readFileSync(join(home,MATCH)))
  if(activeSharedRules(r)&&(!(world instanceof World)||!activeSharedRules(world.room)||world.room.sharedRules!==r.sharedRules||world.room.setup!==meta.setup||world.room.wireTitle!==r.wireTitle||world.room.code!==r.code||world.room.start!==r.start||world.tick!==meta.tick||world.n!==mapEdge(world.room)))return null
  if(!activeSharedRules(r)&&activeSharedRules(world.room))return null
  if(activeOnlineAiGrowth(r)){
   if(!(world instanceof World)||!activeOnlineAiGrowth(world.room)||world.room.aiGrowthTarget!==r.aiGrowthTarget||world.room.aiGrowthVersion!==r.aiGrowthVersion||world.room.setup!==meta.setup||world.room.wireTitle!==r.wireTitle||world.room.code!==r.code||world.room.start!==r.start||world.tick!==meta.tick||world.n!==mapEdge(r)||world.pop!==r.pop||world.players.length!==r.players.length)return null
   assertOnlineAiGrowthRoom(world.room)
   if(world.players.some(p=>p.bot&&p.mind&&p.mind.limit!==Math.min(world.pop,ONLINE_AI_GROWTH_TARGET)))return null
  }else if(hasGrowthMeta(world.room))return null
  if(sharedOpeningHeroes(r)&&(!validOpeningVector(world.room.players,world.room.openingHeroChoices)||!sameVector(meta.openingHeroChoices,world.room.openingHeroChoices)))return null
  if(r.scenario){
   if(!(world instanceof World)||!world.room?.scenario||world.room.code!==r.code||world.room.start!==r.start||world.room.scenarioHash!==r.scenarioHash||world.tick!==meta.tick||world.n!==mapEdge(r))return null
   checkScenarioRoom(world.room)
   if(r.scenario.version>=VERSION2){
    if(r.scenario.triggers){
     const expected=canonicalScenarioTriggers(JSON.stringify(r.scenario.triggers),r.players.length,r.scenario.version,world.n)
     const actual=canonicalScenarioTriggers(JSON.stringify(world.scenarioTriggers?.document),r.players.length,r.scenario.version,world.n)
     if(world.scenarioTriggers.hash!==expected.hash||actual.canonical!==expected.canonical||!validScenarioTriggerProgress(world.scenarioTriggers,world.tick,r.players.length))return null
    }else if(world.scenarioTriggers)return null
   }
  }
  return {meta,world}
 }catch{return null}
}
// Copies of the online match every ten seconds, the last ten of them.
let tl=null,catchup=0,marks=[]
// Each person's own nation and name. The lobby service may keep only what a
// player had when they joined, so every player also sends their choice as
// the match's first order. All PCs build the match again from tick 0 with
// it, and show the battlefield once every person's choice is in.
// The same goes for the match settings: everyone sends the ones they saw when
// the match started, and the host's count. All of this has to reach the relay
// within a few seconds of the start; every PC waits until it knows it all.
const GATHER_MS=5000
let picking=false,picked=new Set(),settler=Infinity
const SCENARIO_GATHER_MS=15000
let scenarioAgreements=new Set(),scenarioFault=''
const gathers=item=>item.stamp<=room.start+(room.scenario?SCENARIO_GATHER_MS:GATHER_MS)
const scenarioReady=()=>room.players.every((p,i)=>p.bot||scenarioAgreements.has(i))
function stopScenario(message){
 generation++;online=false;picking=false;catchup=0;w=room=tl=replay=null
 forget()
 send({scenario_result:true,action:'room_start',ok:false,error:message})
 send({error:message})
}
// Enabled ordinary rooms must agree before even the first civilian step.
// The relay authenticates an order's seat; chat display names do not.
const SHARED_GATHER_MS=15000
let sharedAgreement=null,sharedHeroDraft=null,sharedHeroLock=null,sharedHeroLockSerial=0
let sharedReady=null,sharedReadySerial=0
const sameVector=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const ownOpeningDraft=(r,id)=>sharedHeroDraft?.code===r.code&&sharedHeroDraft.seat===id&&knownOpeningChoice(sharedHeroDraft.heroModel)?sharedHeroDraft.heroModel:-1
const READY_NOTICE='Settings changed. Ready again to confirm.'
const READY_AGAIN='Ready setup changed. Recreate room and Ready again.'
// This is a local acknowledgement of the exact relay Ready response, not a
// chat claim and not persistent user preference. The authenticated seat's
// opening order later carries it as a fail-closed proof.
function readyContext(r,id,n=civ){
 if(!requiresAgreement(r)||!Number.isInteger(id)||id<0||!Number.isInteger(n)||n<0||n>=nations.length||typeof r.setup!=='string'||typeof r.wireTitle!=='string')return null
 return {code:r.code,title:r.wireTitle,seat:id,setup:r.setup,civ:n,...sharedOpeningHeroes(r)?{heroModel:ownOpeningDraft(r,id)}:{}}
}
const sameReady=(a,b)=>!!a&&!!b&&['code','title','seat','setup','civ','heroModel'].every(k=>a[k]===b[k])
function openingReady(r,id){
 const proof=id===0?readyContext(r,id):sharedReady
 return proof&&proof.code===r.code&&proof.title===r.wireTitle&&proof.seat===id?{readySetup:proof.setup,readyCiv:proof.civ,...sharedOpeningHeroes(r)?{readyHero:proof.heroModel}:{}}:{}
}
function clearSharedReady(){sharedReady=null;sharedReadySerial++}

function openingOutcome(r,world,id){
 if(!sharedOpeningHeroes(r)||!validOpeningVector(r.players,r.openingHeroChoices)||!Number.isInteger(id)||!r.players[id]||r.players[id].bot)return null
 const requested=r.openingHeroChoices[id],assigned=world.players[id].heroModel
 return {requested,assigned,reason:requested===-1?'random':requested===assigned?'chosen':'duplicate'}
}
function stopShared(message){
 generation++;online=false;picking=false;catchup=0;w=room=tl=replay=null;sharedAgreement=null
 clearSharedReady();forget();send({error:message,sharedRoomError:true})
}
function beginShared(r,resume=false){
 const hero=sharedOpeningHeroes(r)
 const growth=activeOnlineAiGrowth(r)?r.aiGrowthTarget:0
 return requiresAgreement(r)?{mask:r.sharedRules||0,growth,hero,expectedGrowthSetup:resume&&growth?session?.setup:undefined,expectedHeroVector:resume&&hero?session?.openingHeroChoices:undefined,members:r.players.filter(p=>!p.bot).map(p=>({...p})),setups:new Map(),picks:new Map(),fault:'',complete:false}:null
}
function recordShared(item,c){
 const a=sharedAgreement
 if(!a||a.complete||!Number.isInteger(item.seat)||!a.members[item.seat]||!Number.isFinite(item.stamp)||item.stamp>room.start+SHARED_GATHER_MS)return
 const seat=item.seat
 if(c.kind==='setup'){
  const parsed=lobby.parse(c.what)
  if(!parsed||lobby.encode(parsed)!==c.what||!sharedModeAllowed(a.mask,parsed.mode)||(parsed.sharedRules||0)!==a.mask||(parsed.aiGrowthTarget||0)!==a.growth||a.setups.has(seat)&&a.setups.get(seat)!==c.what){a.fault='Players did not confirm the same shared rules and setup.';return}
  a.setups.set(seat,c.what)
 }else if(c.kind==='pick'){
  const n=Number(c.what),name=typeof c.name==='string'&&c.name.trim()?c.name.trim().slice(0,24):a.members[seat].name
  if(!Number.isInteger(n)||n<0||n>=nations.length)return
  if(a.hero&&(!knownOpeningChoice(c.heroModel)||Object.hasOwn(c,'seat'))){a.fault='A player sent an invalid authenticated opening hero identity.';return}
  const ready=lobby.parse(c.readySetup)
  if(!ready||lobby.encode(ready)!==c.readySetup||!sharedModeAllowed(a.mask,ready.mode)||(ready.sharedRules||0)!==a.mask||(ready.aiGrowthTarget||0)!==a.growth||!Number.isInteger(c.readyCiv)||c.readyCiv!==n||Object.hasOwn(c,'seat')||Object.hasOwn(c,'readySeat')||
   (a.hero?!knownOpeningChoice(c.readyHero)||c.readyHero!==c.heroModel:Object.hasOwn(c,'readyHero'))){a.fault=READY_AGAIN+' No match was played.';return}

  const old=a.picks.get(seat),value={civ:n,name,readySetup:c.readySetup,readyCiv:c.readyCiv,...a.hero?{heroModel:c.heroModel,readyHero:c.readyHero}:{}}
  if(old&&(old.civ!==n||old.name!==name||old.readySetup!==value.readySetup||old.readyCiv!==value.readyCiv||a.hero&&(old.heroModel!==value.heroModel||old.readyHero!==value.readyHero))){a.fault='A player sent conflicting opening choices.';return}
  a.picks.set(seat,value)
 }
}
function finishShared(){
 const a=sharedAgreement
 if(!a||a.complete)return true
 if(a.fault){stopShared(a.fault);return false}
 // On every peer, wait for the relay's complete page THROUGH the deadline,
 // not just the first apparently complete batch (late conflicting records
 // might still exist in that same agreement window).
 if(!tl.heardAt||tl.clock<=room.start+SHARED_GATHER_MS)return false
 const code=a.setups.get(0),setup=lobby.decode(code)
 if(!setup||a.setups.size!==a.members.length||a.picks.size!==a.members.length||[...a.setups.values()].some(v=>v!==code)){
  stopShared('Not every player confirmed the identical shared room setup. No match was played.');return false
 }
 if([...a.picks.values()].some(p=>p.readySetup!==code)){stopShared(READY_AGAIN+' No match was played.');return false}
 const players=lobby.roster(setup,a.members,nations)
 if(a.growth){
  if(a.expectedGrowthSetup!==undefined&&a.expectedGrowthSetup!==code){stopShared('The saved AI growth setup does not match the authenticated room. No match was played.');return false}
  try{assertOnlineAiGrowthRoom({...room,...setup,players})}catch(e){stopShared(e.message);return false}
 }
 for(const [i,pick] of a.picks)Object.assign(players[i],{civ:pick.civ,name:pick.name})
 const vector=a.hero?players.map((p,i)=>p.bot?-1:a.picks.get(i)?.heroModel):null
 if(a.hero&&(!validOpeningVector(players,vector)||a.expectedHeroVector!==undefined&&!sameVector(a.expectedHeroVector,vector))){stopShared('The saved or authenticated opening hero identities do not match. No match was played.');return false}
 const authoritative={...room,...setup,setup:code,players,...a.hero?{openingHeroChoices:vector}:{}}
 const same=restored&&room.setup===code&&room.players.length===players.length&&players.every((p,i)=>['name','civ','color','team','bot'].every(k=>p[k]===room.players[i][k]))&&(!a.hero||sameVector(room.openingHeroChoices,vector))
 room=authoritative
 if(!same){
  if(restored){restored=null;resumedFrom=0;unsave()}
  tl.base=0;raise();w.results=new Results(w);tl.repace(pace());tl.rewind(0);marks=[];replay=null
 }else w.room=room
 if(a.hero&&session){session.openingHeroChoices=vector.slice();save(SESSION,session)}
 if(a.growth&&session){Object.assign(session,growthMeta(room));save(SESSION,session)}
 a.complete=true;settler=0;picked=new Set(a.picks.keys());return true
}
// Settings from one seat. The lowest seat heard from decides, so every PC
// ends up with the same ones whatever order they arrive in.
function settle(from,code){
 const setup=from<settler&&lobby.decode(code)
 if(!setup)return false
 settler=from
 if(code===room.setup)return false
 room={...room,...setup,setup:code}
 room.players=lobby.roster(setup,room.players.filter(p=>!p.bot),nations)
 tl.repace(pace())
 return true
}
// The battlefield from its first tick, by the settings as they are now known.
function raise(solo=false){
 w=new World(room,solo)
 explored=new Uint8Array(N*N)
 explored.fill(room.reveal===1?108:0)
 lost=room.players.map(()=>0)
 speed=room.speed===2?2:1
}
function pick(seat,c){
 const p=room.players[seat],n=Math.floor(Number(c.what))
 if(!p||p.bot||!(n>=0&&n<nations.length))return false
 if(room.scenario&&p.civ!==n){scenarioFault='A peer selected a civilization different from the scenario file.';return false}
 picked.add(seat)
 const name=typeof c.name==='string'&&c.name.trim()?c.name.trim().slice(0,24):p.name
 if(p.civ===n&&p.name===name)return false
 p.civ=n;p.name=name
 return true
}
const round=n=>Math.round(n*1000)/1000
function fixture(){
 for(const u of w.army)delete w.ids[u.id]
 w.owned=w.owned.filter(u=>u.b)
 w.objs=w.objs.filter(u=>u.b||u.i<0&&(u.x<55||u.x>152||u.y<35||u.y>170))
 for(let y=35;y<=169;y++)for(let x=55;x<=151;x++){
  let j=cell(x,y);w.land[j]=1;w.block[j]=0;w.terrain[j]=7
 }
 for(let i=0;i<4;i++)for(let j=0;j<500;j++){
  const dir=i%2?-1:1,x=104-dir*(1.35+j%25*1.15),y=65+Math.floor(i/2)*60+Math.floor(j/25)*1.17
  const u=w.add(i,['rifle','rifle','rocket','apc','humvee','tank','arty','rifle'][j%8],x,y)
  // Tanks take a plain move so the fixture keeps shots fired on the move.
  u.angle=dir<0?Math.PI:0;w.order(u,x+dir*12,y,null,u.k!=='tank')
 }
 w.recount()
}
// Only local setup can supply a seed. Preserve the old random fallback.
const validSeed=n=>Number.isInteger(n)&&n>=0&&n<0x7fffffff
function terrain(){
 told.clear()
 lastFog=null
 const nodes=w.objs.filter(u=>u.i<0)
 resources=nodes.map(o=>({id:o.id,tile:cell(o.x,o.y),stage:0}))
 placement=new PlacementView(w,seat,resources)
 const p=w.players[seat]
 // Generated mud patches show as the dead grass appearance.
 const appearance=surfaceBytes(w.room.scenario,N)||(w.mud&&Uint8Array.from(w.mud,v=>v?2:0))
 const playtest=localPlaytestReport(room),shared=sharedRuleReport(room),heroOutcome=openingOutcome(room,w,seat)
 send({init:true,...room.scenario?.triggers?.triggers?.some(t=>t.effects.some(e=>e.kind==='showCue'))?{scenarioCueResume}:{},...Object.keys(matchOptionsReport(room)).length?{matchOptions:matchOptionsReport(room)}:{},...heroOutcome?{heroOpeningOutcome:heroOutcome}:{},...online&&shared?{sharedRules:shared,...finiteFarms(room)?{finiteFarmRules:1}:{},...unifiedRoads(room)?{unifiedRoads:true}:{},...sharedEnabled(room,'civilianPlanner')?{civilianPlanner:1}:{}}:{},...!online&&seat===0&&playtest.version===1?{localPlaytestRules:playtest,...heroChoiceRoom(room)?{heroChoice:true}:{},...finiteFarms(room)?{finiteFarmRules:1}:{},...unifiedRoads(room)?{unifiedRoads:true}:{},...room.civilianPlanner===1?{civilianPlanner:1}:{}}:{},...civicReview()?{civicReview:true}:{},...!online&&idleAssignmentAllowed(w,p)?{idleAssignment:true}:{},...municipalRoom(room)?{municipalWorks:true,freightResearch:true}:{},...room.scenario?{scenarioHash:room.scenarioHash,scenarioName:room.scenario.name,...room.scenario.version>=VERSION2?{scenarioVersion:room.scenario.version,scenarioDescription:room.scenario.description,scenarioTags:room.scenario.tags}:{}}:{},...housingPlanner(room)&&!p.bot&&seat===0?{housingPlanner:true,...magicEnabled(room)?{invoker:true}:{},...civicReview()?{depotAnnex:true}:{}}:{},...!online?{seed:room.seed}:{},...!online&&room.depositAbundance?{depositAbundance:room.depositAbundance}:{},...!online&&w.players[0].gatherPace?{gatherPace:w.players[0].gatherPace}:{},...!online&&room.aiTargets?.length?{aiTargets:w.players.map(p=>p.bot?aiCeiling(w,p):0)}:{},...activeOnlineAiGrowth(room)?{aiGrowthTarget:room.aiGrowthTarget,aiGrowthCeilings:w.players.map(p=>p.bot?aiCeiling(w,p):0)}:{},...!online&&localEconomicProfile(room)&&room.aiEconomy?.length?{aiEconomy:room.aiEconomy}:{},...!online&&localSeatEras(room)&&room.seatEras?.length?{seatEras:room.seatEras}:{},...resumedFrom?{from:resumedFrom}:{},victory:w.victory||"conquest",limit:w.deadlineTick||0,...!online&&w.secondaryDeadlineTick?{secondaryLimit:w.secondaryDeadlineTick}:{},popLimit:w.pop,n:N,seat,online,stress,watch,conquest:!!room.conquest,front:!!room.front,center:room.front?[102.2,102.2]:stress?[104,76]:[p.hq.x,p.hq.y],
   cheats:w.allowGod&&online,map:room.map|0,biome:biomes[room.map|0]||'temperate',
   teams:w.teams,allies:w.alliance,players:w.players.map(({name,civ,color,team,heroModel},i)=>({name,civ,heroModel,team:team|0,color:Number.isInteger(color)?color:i})),
   deathMatch:!!room.deathMatch,
   ...appearance?{surfaceMask:b64(appearance)}:{},cliffs:w.cliffs||[],terrain:b64(w.islands||geographicMap(room.map)?islandShore(w.terrain,N):Uint8Array.from(w.terrain,v=>Math.max(0,Math.min(255,128+v*15)))),
   nodes:nodes.map(o=>[o.id,o.x,o.y,o.sprite,round(o.scale),o.r]),
   // Every oil reserve gets its ground art from the start; fog hides what is unexplored.
   oilFields:[...w.reserves.values()].map(a=>[a.x,a.y])})
}
function start(r,id=0,large=false,solo=false,resume=false){
 assertOnlineAiGrowthRoom(r)
 const resumedGrowthSetup=resume&&activeOnlineAiGrowth(r)?session?.setup:undefined
 // Isolated native/TCP verification only. Production default, ordinary
 // protocol and every authored scenario version remain unchanged.
 replay=null
 scenarioCueResume=!!resume
 // Only one match runs at a time; any older relay loop stops here.
 generation++
 watch=!!r.watch;board=[];pulse=[]
 if(solo&&r.mode)Object.assign(r,lobby.modeRules(r.mode))
 if(geographicMap(r.map))r.size=GEOGRAPHIC_SIZE
 survey=0;room=r;seat=id;settler=Infinity;sharedAgreement=beginShared(r,resume);raise(solo);stress=large;online=!!room.code
 lastNet=Date.now();pause=stress;queue=[];lastFx=-1
 tl=online?new Timeline(room.start,pace()):null
 marks=[]
 restored=null
 if(online&&!resume)unsave()
 // Back from a closed game: start from the save on disk, if it is this match.
 if(online&&resume){
  const back=reload(r,id)
  if(back){
   // The saved match knows the settings and nations it was played with.
   w=back.world;room=w.room;tl.repace(pace());speed=room.speed===2?2:1
   explored=new Uint8Array(N*N);explored.fill(room.reveal===1?108:0)
   restored=back.meta;tl.base=restored.tick;saved=restored;settler=-1
  }
 }
 if(online){session={code:room.code,nick,civ,at:Date.now(),...room.scenario?{scenarioHash:room.scenarioHash}:{},...activeSharedRules(room)?{sharedRulesVersion:room.sharedRulesVersion,sharedRules:room.sharedRules,wireTitle:room.wireTitle,build:protocol}:{},...growthMeta(room),...resumedGrowthSetup!==undefined?{setup:resumedGrowthSetup}:{}};save(SESSION,session)}
 // A returning player replays the match so far before seeing it.
 catchup=resume?1:0
 if(stress)fixture()
 if(r.front)front(w)
 if(!restored)w.results=new Results(w)
 // A returning player first replays the match out of sight; the battlefield
 // appears once it is back to the present, or once everyone's nation is in.
 picking=false;picked=new Set();scenarioAgreements=new Set();scenarioFault=''
 if(online&&!resume&&!watch){
  picking=true
  queue.push({kind:'pick',what:String(room.scenario?room.players[seat].civ:civ),name:nick,ids:[],x:0,y:0,target:0,...sharedOpeningHeroes(room)?{heroModel:ownOpeningDraft(room,seat)}:{},...requiresAgreement(room)?openingReady(room,seat):{}},
   {kind:'setup',what:room.scenario?scenarioAnnouncement(room.scenarioHash,room.scenario.version):room.setup,ids:[],x:0,y:0,target:0})
 }
 sharedHeroDraft=sharedHeroLock=null;clearSharedReady()
 if(!catchup&&!picking){terrain();snapshot()}
 // The lobby says the match is starting while the nations come in.
 if(picking)send({starting:true,...activeSharedRules(room)?{sharedRules:sharedRuleReport(room)}:{}})
 if(online)sync(generation)
 if(picking)push(generation)
}
// One line per player for the viewer's table: seat, out of the match, era,
// population, its limit, workers, fighting units, finished buildings, units
// lost, and the two investment scores.
function standings(){
 const rows=w.players.map(p=>[p.id,!!p.dead,p.era,p.used,p.cap,0,0,0,lost[p.id]])
 const pairs=w.players.map(()=>[0,0])
 for(const u of w.owned){
  const d=credit(w,u,pairs[u.i])
  if(!d)continue
  const row=rows[u.i]
  if(d.b){if(cityBuilding(d))row[7]++}
  else if(u.k==='worker')row[5]++
  else if(d.category!=='Civil')row[6]++
 }
 for(const row of rows)row.push(...points(pairs[row[0]]))
 return rows
}
// Count the units that fell in the step just taken.
function tally(){
 for(const f of w.fx)if(f.boom&&f.t===w.tick&&!f.b&&f.seat>=0&&types[f.k]&&!types[f.k].transient)lost[f.seat]++
}
// Steps per tenth of a second over the last second or so. A big match may not
// keep up with the speed the viewer asked for, and motion should match it.
function rate(){
 const now=performance.now()
 while(pulse.length>2&&now-pulse[0][0]>1200)pulse.shift()
 if(pulse.length<2)return speed
 const [t,tick]=pulse[0]
 return now-t<250?speed:Math.min(speed,Math.max(.1,(w.tick-tick)*100/(now-t)))
}
function breaks(world,player){
 if(!player.cuts.size)return []
 placement.prepare()
 return pipeBreaks(world,player,placement)
}
// Some nationally restricted units have no prerequisites or upgrades.
// Preselect the relevant entries once, then use the current seat's rules.
const nationalRules=nations.map((_,civ)=>({civ,limits:nationLimits(civ)}))
const lockTypes=Object.values(types).filter(d=>d.line||d.requires||d.study||d.tiers||d.limit||d.municipal||d.freightResearch||
 nationalRules.some(p=>offered(p.civ,d.k)&&unavailable(p,d)))

function report(news,units){
 if(!online&&activeLocalPlaytestRoom(room)&&heroChoiceRoom(room)&&seat===0)news.heroChoiceModel=w.players[0].heroModel
 // Even eliminated players must wait until every side has finished.
 if(w.win!==-1)news.results={rows:w.results.rows,history:w.results.history,marketLots:marketSummary(w)}
 if(w.hill)news.hill=w.hill
 if(w.wonder)news.wonder=w.wonder
 if(w.prosperity)news.prosperity=prosperityReport(w)
 if(room.regicide)Object.assign(news,regicideReport(w,seat,units))
 if(!changes){send(news);return}
 // A corrected timeline may reuse ids, so the client starts over too.
 if(news.correction)told.clear()
 const delta=encodeCivilianDelta(told,news,units)
 told=delta.told
 const rows=delta.rows
 socket.write(JSON.stringify(news).slice(0,-1)+',"units":['+rows.join(',')+']}\n')
}
// Resolve explored tiles before comparing frames. A snapshot owns a fresh
// visibility array, so retaining its buffer never aliases the next frame.
// Omit both images together only on the ordered, opted-in local connection.
function fogFrame(vis,god){
 mergeExplored(vis,explored,god)
 if(reuseFog){
  const light=Buffer.from(vis.buffer,vis.byteOffset,vis.byteLength)
  if(lastFog&&light.equals(lastFog))return {shade:null,b64:()=>''}
  lastFog=light
 }
 const shade=fogShade(vis)
 return {shade,b64}
}
function finiteFieldReport(world,field){
 const owner=fieldOwner(world,field)
 return {field:{remaining:field.stock,capacity:field.fieldCapacity,assigned:!!owner,waiting:!!owner?.fieldReplantWait}}
}
function snapshot(){
 if(socket.writableLength>500000&&w.win===-1)return
 // A late order may take several slices to reconstruct. Never publish
 // historical positions, contacts or effects as the current battlefield.
 if(replay&&w.tick<replay.view.tick&&w.win===-1)return
 const contacts=new Set()
 const p=w.players[seat],units=[],vis=new Uint8Array(N*N)
 const finiteLocal=finiteFarms(room)&&(activeLocalPlaytestRoom(room)||activeSharedRules(room))
 let queuedSquad=false
 const civilianTotals=civicReview()?recruitment.count(w,seat):null
 const researchPrices=copiedPrices(p)
 const seeMine=mines.visibility(w,seat)
 // Once the match is decided there is nothing left to hide.
 if(stress||watch||p.god||w.win!==-1||room.reveal===2)vis.fill(255)
 else observe(w,p,vis)
 // Full map reveal is not permission to inspect an opponent's unworked
 // reservation. Preserve existing spectator/admin/end/debug observations.
 const concealed=u=>u.b&&u.build>0&&!stress&&!watch&&!p.god&&w.win===-1&&!w.allied(u.i,seat)&&unworkedBuilding(w,u,T)
 for(const u of w.active){
  if(u.plan&&u.i!==seat||concealed(u))continue
  // A mine is only on the map of those who laid it or have a ship close by.
  if(u.k==='seaMine'&&!stress&&!watch&&!p.god&&!seeMine(u))continue
  if(u.i!==seat&&!stress){
   if(!vis[cell(u.x,u.y)])continue
   if(types[u.k].sub)contacts.add(u.id)
  }
  // A rival can finish the same upgrade after we paid. Until cancellation
  // or completion the tree should show the amount actually refundable.
  if(u.i===seat&&u.q.length)for(const q of u.q){
   if(q.paid&&researchPrices[q.k])researchPrices[q.k]=q.paid
  }
  if(!watch&&u.i===seat&&u.sq&&u.route.length)queuedSquad=true
  units.push([u.id,u.k,u.i,round(u.x),round(u.y),round(u.angle||0),round(u.turret??u.angle??0),
   Math.ceil(u.hp),u.max,u.build||0,round(u.walk||0),unitAction(u),!!u.cargo,!!u.landed,u.k==='silo'&&u.started!=null?w.tick-u.started+1:u.k==='fpv'?round(u.height):u.k==='airport'?round(air.doors(u)):u.b?tileFrame(w,u,cell(u.x,u.y),N):air.fixed(u.k)?round(transport.pose(w,u)):u.settled?round(u.settled/transport.SETTLE):0,u.job||'',u.fired??-100,
   (u.b||u.k==='carrier')&&u.i===seat?w.orders(u):[],u.i===seat?u.q.map(q=>types[q.k].specialistSquad?[q.k,q.left,q.serial,queueDuration(p,q)*T,queueMembers(q)]:[q.k,q.left,q.serial]):[],u.i===seat&&u.rally?[u.rally.x,u.rally.y]:[],u.fuel??0,u.cargo||0,u.carry??-1,u.k==='president'&&u.i===seat?strikeRemaining(w,p,u):u.cd||0,u.i===seat?u.follow||[]:[],u.i===seat?u.target||0:0,u.resource??-1,
   sight(u,w.players[u.i]),u.stance,transport.load(w,u),u.i===seat?u.route.map(o=>[o.x,o.y]):[],finiteLocal&&u.i===seat&&u.fieldReplantWait?FARM_SUPPLIES_WAIT:u.i===seat&&u.retryAt>w.tick&&u.retryLayout===w.layout?'Route blocked':u.patrol?'Patrol':u.escort?(u.escort.guard?'Guard':'Follow'):'',u.tier??-1,u.attack??0,u.i===seat&&u.job==='trade'?(invocation.localInvoker(w,p)&&u.invocationTideUntil>w.tick?{...freightReport(u,seat,watch),tide:u.invocationTideUntil-w.tick}:freightReport(u,seat,watch)):u.i===seat&&u.k==='operator'?{active:!!u.drone}:finiteLocal&&u.i===seat&&u.k==='field'&&Number.isFinite(u.fieldCapacity)?finiteFieldReport(w,u):u.k==='gate'&&w.allied(u.i,seat)?{locked:!!u.locked}:u.i===seat&&u.k==='silo'?{spent:!!u.spent,aim:u.aim}:types[u.k].sub?naval.report(w,u,seat):u.k==='pipe'||u.k==='oil'?{linked:u.linked,mask:u.mask,remaining:w.reserves.get(cell(u.x,u.y))?.stock}:u.i===seat&&(air.capacity(u.k)||air.fixed(u.k))?air.report(w,u):u.i===seat&&['hq','townCenter'].includes(u.k)?{...u.k==='townCenter'&&(civicReview()||u.district)?{district:districtReport(p,u)}:{},...civicReview()?{repeat:recruitment.report(u,civilianTotals)}:{}}:u.i===seat&&!watch&&!p.dead&&w.win===-1&&civicReview()&&annex.depotAnnex(room)&&annex.eligible(u.k)&&!u.build&&u.hp>0?{annex:annex.report(p,u)}:u.i===seat&&!watch&&invocation.localInvoker(w,p)&&u.k==='university'&&!u.build?{sanctuary:invocation.charterReport(p,u)}:u.i===seat&&!watch&&invocation.localInvoker(w,p)&&u.k==='invoker'?{invocation:invocation.report(w,p,u)}:u.i===seat&&!watch&&invocation.localInvoker(w,p)&&u.k==='prophet'?{surge:domeSurge.report(w,p,u)}:u.i===seat&&invocation.localInvoker(w,p)&&u.k==='worker'&&u.invocationHushUntil>w.tick?{hush:u.invocationHushUntil-w.tick}:u.i===seat&&!watch&&invocation.localInvoker(w,p)&&['fishing','cargo'].includes(u.k)&&u.invocationTideUntil>w.tick?{tide:u.invocationTideUntil-w.tick}:null,
   u.i===seat&&!u.b?u.formation||'line':'',u.sq||0])
  if(u.riot||u.covid||u.empUntil>w.tick||u.blitzUntil>w.tick){
   const row=units.at(-1)
   row[34]={...row[34],...u.covid?{covid:Math.ceil((300+u.covid.t-w.tick)/10),severe:u.covid.severe}:{},...u.riot?{riot:{open:!!u.riot.open,molotov:u.riot.molotov,flame:u.riot.flame}}:{},emp:u.empUntil>w.tick,blitz:u.blitzUntil>w.tick}
  }
  if(u.i===seat&&!watch&&u.abilityOrder){const row=units.at(-1);row[34]={...row[34],abilityOrder:abilityOrderReport(w,u)}}
  // Optional mobile row tail. Send only a start tick after visibility
  // filtering, never the strike target. Leave slot 34's cargo/flight data intact.
  if(u.skyTick!=null&&(u.support||w.tick-u.skyTick<24))units.at(-1).push(u.skyTick)
  if(u.i===seat&&!watch&&!p.dead&&w.win===-1&&prioritySite(u))units.at(-1).push(u.buildPriority===true)
 }
 const {lost,restored,drain}=observeResources(w,resources,vis,p.god)
 const correction=replay||restored.length?{restored,stable:replay?.stable}:undefined
 replay=null
 // Everyone already saw the strike target and outcome. Individual casualties
 // and conventional effects still require current sight.
 const fx=w.fx.filter(f=>f.t>lastFx&&(f.nuclear===true||vis[cell(f.x,f.y)]))
 lastFx=w.tick
 const {shade,b64}=fogFrame(vis,p.god)
 const locks={}
 for(const d of lockTypes){
  if(d.magicLocal&&!invocation.localInvoker(w,p)||(d.municipal||d.freightResearch)&&!municipalRoom(room))continue
  const reason=requirement(p,d,types)||w.limitReason(p,d.k)
  if(reason)locks[d.k]=reason
 }
 const deposits=observeOil(w,seat,vis,concealed)
 placement.update(w,units,vis,deposits,correction?.stable)
 // Local UI selection only. Never return a live count through fog.
 // Keep the running cache cadence, but pause may stop on any tick and
 // no subsequent simulation sample will refresh the displayed board.
 const refreshBoard=watch&&(!board.length||pause||w.tick%5===0||w.win!==-1)
 if(refreshBoard)board=standings()
 // The minimap shares only the two rounded totals. Detailed rows stay spectator-only.
 const playerScores=refreshBoard?board.map(row=>row.slice(9)):investments(w).map(points)
 const currentScores=playerScores[seat]
 const node=survey<0?w.reserves.get(-survey):w.ids[survey]
 const surveyPatch=visiblePatch(w,node,vis)
 const bareField=survey<0&&node&&deposits.some(([x,y])=>cell(x,y)===-survey)
 const inspection=surveyPatch||bareField
  ?[survey,node.r??3,node.stock,node.initialStock,node.x,node.y]:[]
 const unitEffects=stress?[]:feedbackRows(w,units,seat,watch,invocation.localInvoker(w,p),invocation.protectedAt)
 const surgeReactions=stress?[]:domeSurge.visibleReactions(w,units)
 const invocationMarkers=invocation.localInvoker(w,p)?units.filter(row=>row[2]===seat&&(row[34]?.invocation||row[34]?.sanctuary?.active)).map(row=>row[0]):[]
 const news={...w.discoveries?{discoveries:w.discoveries.filter(([x,y])=>vis[cell(x,y)])}:{},...(!stress?battleReport(w,p,vis,watch):{}),...w.scenarioTriggers?{scenarioObjectives:scenarioTriggerReport(w,seat,vis),scenarioObjectiveSeat:seat}:{},wild:frontier.visibleWildlife(w,vis),producers:p.producers,scores:currentScores,inspection,deadline:w.deadline&&!w.players[w.deadline.i].dead?w.deadline:null,alerts:w.alerts?.filter(a=>a.end>w.tick).map(a=>a.text)||[],strikes:w.strikes,echoes:naval.echoes(w,seat,contacts),deposits,breaks:watch?[]:breaks(w,p),flow:p.flow,delivered:p.delivered||[0,0,0],gathering:{ticks:[0,1,2].map(r=>influenceGatheringTicks(w,p,r)),...p.gatherPace?{pace:p.gatherPace}:{},oil:Math.round(oilRate(p)*(trait(p,'oil')||1)*10)/10,load:capacity(p)},finances:finances(p),...civicReview()?{civic:civicReport(w,p)}:{},...!online&&powerbookRoom(room)&&(expandedRoom(room)||!watch&&p.id===0)?{powerbook:influenceReport(w,p)}:{},market:marketView(w.market,p,!watch),researchPrices,rearm:warhead(p).cost,locks,tick:w.tick,army:w.army.length,mine:stress?w.army.filter(a=>a.i===seat).length:0,win:w.win,dead:p.dead,speed,pause,era:p.era,stock:p.stock.map(Math.floor),used:p.used,cap:p.cap,pending:p.pending,tech:p.tech,power:p.power,refinery:p.refinery,god:!!p.god,...brief(w,seat),
  ...watch?{board,rate:round(rate())}:{},
  playerScores,
  ...unitEffects.length?{unitEffects}:{},
  ...invocationMarkers.length?{invocationMarkers}:{},
  ...invocation.localInvoker(w,p)&&w.invocationEvents?{invocationEvents:w.invocationEvents.filter(e=>vis[cell(e.x,e.y)]===255)}:{},
  ...invocation.localInvoker(w,p)&&!watch&&w.surgeEvents?{surgeEvents:domeSurge.publicEvents(w,p)}:{},
  ...surgeReactions.length?{surgeReactions}:{},
  ...invocation.localInvoker(w,p)&&!watch&&w.prophetEvents?{prophetEvents:prophetSpells.publicEvents(w,p)}:{},
  // A viewer only needs the news that concerns the whole match.
  note:w.notes.filter(n=>w.tick-n.t<48&&(n.i===-1||n.i===seat&&!watch)).at(-1)?.text||'',lost,drain,...changes?{}:{units},fx,correction,
  surveyPatch,shade:!stress||w.tick===0?b64(shade):'',fog:!stress||w.tick===0?b64(vis):'',reconnecting:online&&Date.now()-lastNet>2500?Math.floor((Date.now()-lastNet)/1000):0,
  ping:tl?Math.round(tl.rtt):0,lead:tl?tl.leadAt(tl.clock):0}
 if(queuedSquad)news.squadRoutes=squadRoutes(w.active,seat)
 report(news,units)
}
async function api(op,extra={},timeout=8000){
 if(scenarioV6QARequested&&(!scenarioV6QA||scenarioV7QARequested)||scenarioV7QARequested&&!scenarioV7QA)throw Error('Invalid isolated scenario QA relay.')
 const r=await fetch(scenarioQARelay||'https://iron-tide-command.woodsycoral.chatgpt.site/api/fleet',{...scenarioQARelay?{redirect:'error'}:{},method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,name:nick,civ,key,revision:5,city:true,code:room?.code,...extra}),signal:AbortSignal.timeout(Math.round(timeout))}).catch(()=>{throw Error('Could not reach the lobby service. Check your connection.')})
 if(!r.ok)throw Error('Lobby unavailable')
 const v=await r.json();if(v.error){const e=Error(v.error);e.relayRejected=true;throw e}return v
}
// Milliseconds of real time per simulation step in an online match.
const pace=()=>room.speed===2?50:100
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
// What one relay reply says: new orders and the relay's clock.
function absorb(v,asked){
 lastNet=Date.now()
 let rewind=false,earliest=Infinity,repick=false
 for(const item of v.orders){
  link.seq=Math.max(link.seq,item.seq)
  let c
  try{c=JSON.parse(item.data)}catch{continue}
  const at=tl.add(item,c)
  if(at<0)continue
  if(sharedAgreement){if(!sharedAgreement.complete)recordShared(item,c);if(!sharedAgreement.complete||c.kind==='setup'||c.kind==='pick')continue}
  if(room.scenario&&c.kind==='setup'){
   if(gathers(item)&&room.players[item.seat]&&!room.players[item.seat].bot){
    if(c.what===scenarioAnnouncement(room.scenarioHash,room.scenario.version))scenarioAgreements.add(item.seat)
    else scenarioFault='A peer has a different scenario digest. Import the identical file before playing.'
   }
   continue
  }
  // The lead makes this rare: only a relay that stamps out of order can
  // deliver an order for a tick already played.
  // Already inside a match read back from disk: counted, not replayed.
  if(at<tl.base)continue
  if(c.kind==='pick'){if(gathers(item)&&pick(item.seat,c))repick=true;continue}
  if(c.kind==='setup'){if(gathers(item)&&settle(item.seat,c.what))repick=true;continue}
  if(at<w.tick||replay&&at<replay.view.tick){
   replay??={view:w,changed:Infinity}
   // A gift can change later spending and entity IDs. Ordinary
   // conversation and tactical pings cannot. God mode changes both.
   if(c.kind!=='chat'||/^\s*(\/give\s|\/god\s*$|god\s+mode\s*$)/i.test(c.what))replay.changed=Math.min(replay.changed,at)
   if(at<w.tick){rewind=true;earliest=Math.min(earliest,at)}
  }
 }
 if(repick){
  // A nation, a name or a setting changed: build the match again from its
  // first tick.
  raise();w.results=new Results(w);tl.rewind(0);marks=[];replay=null;rewind=false
  if(!catchup&&!picking)terrain()
 }
 if(rewind){
  // Back to the newest copy from before the late order, not the first tick.
  while(marks.length&&marks.at(-1).tick>earliest)marks.pop()
  const mark=marks.at(-1)
  w=mark?clone(mark.world):new World(room);if(!mark){w.results=new Results(w);tl.base=0;restored=null}tl.rewind(mark?.tick||0);replay.stable=undefined;rewinds++
  // The save on disk is from after the late order: it no longer holds.
  if(saved&&earliest<saved.tick)unsave()
 }
 // A full page means more is waiting; its clock would claim too much.
 if(v.orders.length<256)tl.heard(v.clock,asked,Date.now())
 return v.orders.length===256
}
let link={seq:0,sending:false}
// Pause between polls of the relay.
const POLL=110
// A request that takes far longer than usual is lost; ask again.
const patience=()=>Math.round(Math.min(4000,Math.max(1200,tl.rtt*4+400)))
const backoff=fails=>sleep(Math.min(2000,60*2**Math.min(fails,6))*(.6+Math.random()*.4))
// Orders go out the moment they are given, not with the next poll. A lost
// request is sent again with the same batch, so the relay never adds it twice.
async function push(gen){
 if(link.sending)return
 link.sending=true
 try{
  let fails=0
  while(gen===generation&&online&&queue.length){
   const q=queue.slice(0,8),batch=randomUUID()
   for(;;){
    const asked=Date.now()
    try{
     const v=await api('sync',{q,batch,after:link.seq},patience())
     if(gen!==generation)return
     queue.splice(0,q.length);absorb(v,asked);break
    }catch{if(gen!==generation)return;fails++;await backoff(fails)}
   }
  }
 }finally{link.sending=false}
}
// The relay loop. It never gives up while the match is on: lost requests
// are retried with growing pauses, and a relay that forgets this player
// is asked to let them back in, under the same identity.
async function sync(gen){
 link={seq:0,sending:false}
 let fails=0,replies=0,reported=0,reportedAt=0
 while(gen===generation&&online&&w.win===-1){
  const asked=Date.now()
  try{
   const v=await api('sync',{q:[],batch:'',after:link.seq},patience())
   if(gen!==generation)return
   fails=0
   if(absorb(v,asked))continue
  }catch(e){
   if(gen!==generation)return
   fails++
   if(/room|member|not in/i.test(e.message)&&fails%3===0)await api('join',{code:room.code}).catch(()=>{})
   await backoff(fails)
   continue
  }
  // Tell the room what this connection needs, when it changes and now and
  // then, so the order lead keeps up with the slowest player.
  const need=tl.need(POLL)
  if(++replies>5&&(Math.abs(need-reported)>=50&&Date.now()-reportedAt>3000||Date.now()-reportedAt>20000)){
   reported=need;reportedAt=Date.now()
   queue.push({kind:'lag',what:String(need),ids:[],x:0,y:0,target:0});push(gen)
  }
  await sleep(POLL)
 }
}
// Members a room may have, tried in turn: the service sets its own limit.
const CAPS=[12,8,6,4]
let repeated=0
// Validate actual terrain and objects, restoring the engine-wide dimensions
// before returning. A preview may never change an active match's globals.
function checkedScenario(input,preview=false,lint=false,comparison=false){
 if(w)throw Error('Leave the current match before editing a scenario.')
 const value=canonicalScenario(input),prior=N
 try{
  const world=new World(scenarioRoom(value.scenario,{watch:true}))
  return {...value,...preview?{preview:scenarioPreview(world,true)}:{},...lint?{report:scenarioLint(world)}:{},...comparison?{comparison:scenarioRevisionSnapshot(world)}:{}}
 }finally{useSize(prior)}
}
const scenarioResult=(m,action,data)=>send({scenario_result:true,action,requestId:m.requestId??null,...data})
const scenarioTitleOf=r=>{
 for(const version of [VERSION,VERSION2,VERSION3,VERSION4,VERSION5,VERSION6,VERSION7]){
  const protocol=scenarioBuild(version),title=readScenarioTitle(r?.name,protocol,civMark)
  if(title)return {...title,version,protocol}
 }
 return null
}
function scenarioLobby(r,{knownHash=null,knownCode=null,knownTitle=null,requireFile=false}={}){
 const title=scenarioTitleOf(r)
 if(!title)throw Error('Different scenario or PC game version.')
 if(typeof r.code!=='string'||!r.code||r.code.length>128||knownCode!==null&&r.code!==knownCode||knownTitle!==null&&r.name!==knownTitle)throw Error('The scenario room identity changed.')
 if(requireFile&&!Array.isArray(r.players))throw Error('The relay did not return scenario members.')
 const announced=announcedHash(r.chat,title.prefix,title.version)
 const anchored=knownHash&&knownCode===r.code&&hashPrefix(knownHash)===title.prefix?knownHash:null
 if(announced&&anchored&&announced!==anchored)throw Error('Scenario lobby digest changed.')
 const hash=announced||anchored
 const file=hash&&scenarios.get(hash)
 if(requireFile&&!hash)throw Error('The host has not announced a full scenario digest yet. Try again.')
 if(requireFile&&!file)throw Error('Import the identical scenario file first. Required SHA256: '+hash)
 if(file&&(file.scenario.version!==title.version||r.name!==scenarioTitle(title.protocol,civMark,hash,file.scenario.name)))throw Error('The immutable scenario title changed.')
 const common={...r,wireTitle:r.name,name:file?.scenario.name||title.name,scenario:true,scenarioLobby:true,scenarioHash:hash,hash,prefix:title.prefix,...title.version>=VERSION2?{scenarioVersion:title.version}:{},missingScenario:!file,digestPending:!hash,chat:cleanScenarioChat(r.chat,title.version)}
 if(!file)return common
 const options=scenarioOptions(file.scenario),setup=lobby.encode(options),rules=lobby.decode(setup),players=Array.isArray(r.players)?r.players:[]
 if(players.length>scenarioHumans(file.scenario))throw Error('All designated human scenario seats are full.')
 return {...common,...rules,mode:0,setup,options,players:players.map((p,i)=>({...p,civ:options.seats[i].civ,color:options.seats[i].color,team:options.seats[i].team}))}
}
function scenarioStart(r,id,resume=false){
 if(!Number.isInteger(id)||id<0||id>=r.humans||r.players.length!==r.humans)throw Error('Scenario start has a different human seat count or seat assignment.')
 const file=scenarios.get(r.scenarioHash)
 if(!file)throw Error('Import the identical scenario file first.')
 const actual=scenarioRoom(file.scenario,{server:r,members:r.players,seat:id})
 start(actual,id,false,false,resume)
}
let scenarioBusy=false
// One ordinary room admission per installation until the relay reply and
// any canceled-membership compensation finish. A newer admission cannot
// accidentally be removed by the older request's exact leave.
let ordinaryAdmission=null,ordinaryAdmissionNotice=''
const admissionWaiting='Previous room request is still finishing. Wait, then try again.'
const admissionCode=code=>typeof code==='string'&&code.length>0&&code.length<=128
function ordinaryAdmissionReply(a,v){
 const r=v?.room,id=v?.seat
 return !!r&&!r.start&&admissionCode(r.code)&&r.name===a.title&&Number.isInteger(id)&&id>=0&&id<(r.players?.length||0)&&
  (a.action==='create'?id===0:id>0&&r.code===a.code)
}
async function finishOrdinaryAdmission(a){
 if(a.generation===generation||!a.sent)return
 let v=a.ack
 // A join with a timed-out HTTP response has a known requested code, but
 // must first prove this installation's actual guest membership again.
 // An unknown create code cannot safely be guessed from public listings.
 if(!v&&a.action==='join'&&a.timedOut&&admissionCode(a.code)){
  try{v=await api('poll',{code:a.code})}catch{}
 }
 if(!ordinaryAdmissionReply(a,v)){
  if(a.timedOut&&a.action==='create')ordinaryAdmissionNotice='A canceled host request timed out before returning its room code. The room may still be listed; check before hosting again.'
  else if(v?.room||a.timedOut)ordinaryAdmissionNotice='The canceled room membership could not be confirmed left. Check the room before trying again.'
  return
 }
 const code=v.room.code
 // An active match or current accepted room is never compensation.
 if(room?.code===code||online&&session?.code===code)return
 try{await api('leave',{code})}
 catch{ordinaryAdmissionNotice='Could not confirm leaving canceled room '+code+'. Check the room before trying again.'}
}
async function handleScenarioRoom(m){
 const action=m.action,reply=data=>scenarioResult(m,'room_'+action,data)
 if(scenarioBusy){reply({ok:false,error:'A scenario lobby request is already in progress.'});return}
 if(ordinaryAdmission&&['create','join'].includes(action)){reply({ok:false,error:admissionWaiting});return}
 scenarioBusy=true
 const gen=generation
 const stale=()=>gen!==generation
 try{
  if(w)throw Error('Leave the current match before opening a scenario lobby.')
  if(!['create','list','join','poll','ready','chat','start','leave'].includes(action))throw Error('Scenario seats and rules are fixed by the file.')
  if(typeof m.name==='string'&&m.name.trim())nick=m.name.trim().slice(0,24)
  if(action==='list'){
   const v=await api('list')
   if(stale())return
   // Missing local content is discoverable, but cannot be joined without
   // importing the identical file and its verified full digest.
   const rooms=[]
   for(const r of v.rooms||[])if(scenarioTitleOf(r))try{rooms.push(scenarioLobby(r))}catch{}
   reply({ok:true,lobby:{rooms}});return
  }
  let v,expectedHash=null,expectedCode=null,expectedTitle=null
  if(action==='create'){
   if(room?.code)throw Error('Leave the current lobby before hosting another scenario.')
   const value=checkedScenario(m.scenario),s=value.scenario,humans=scenarioHumans(s)
   if(humans<2)throw Error('Multiplayer requires at least two designated human seats.')
   const file=scenarios.put(value);expectedHash=file.hash;civ=scenarioOptions(s).seats[0].civ
   const title=scenarioTitle(scenarioBuild(s.version),civMark,file.hash,s.name),caps=CAPS.filter(c=>c>=humans)
   for(const cap of caps){
    try{v=await api('create',{title,map:0,cap});break}catch(e){if(cap===caps.at(-1)||/Could not reach/.test(e.message))throw e}
   }
   if(stale()){if(v?.room?.code&&v.seat===0)await api('leave',{code:v.room.code}).catch(()=>{});return}
   if(!v?.room||v.room.name!==title||v.seat!==0){
    if(v?.room?.code&&v.seat===0)await api('leave',{code:v.room.code}).catch(()=>{})
    throw Error('The lobby service changed the scenario room title. Please host again.')
   }
   const code=v.room.code
   if(typeof code!=='string'||!code||code.length>128)throw Error('The relay did not return a scenario room code.')
   expectedCode=code;expectedTitle=title
   try{
    const announced=await api('chat',{code,msg:scenarioAnnouncement(file.hash,s.version)})
    if(stale()){await api('leave',{code}).catch(()=>{});return}
    if(!announced.room)throw Error('The lobby did not return the scenario announcement.')
    if(announced.room.code!==code||announced.room.name!==title||announced.seat!==0||announcedHash(announced.room.chat,hashPrefix(file.hash),s.version)!==file.hash)throw Error('The lobby did not preserve the full scenario digest.')
    v=announced
   }catch(e){await api('leave',{code}).catch(()=>{});throw e}
  }else if(action==='join'){
   if(room?.code)throw Error('Leave your current lobby before joining a scenario.')
   const code=m.code??m.args?.code
   if(typeof code!=='string'||!code||code.length>128)throw Error('Invalid scenario room code.')
   const peek=await api('peek',{code})
   if(stale())return
   if(!peek.room)throw Error('Scenario room unavailable.')
   const r=scenarioLobby(peek.room,{requireFile:true})
   if(r.start)throw Error('Scenario room has already started.')
   if(r.players.length>=r.humans)throw Error('All designated human scenario seats are full.')
   checkedScenario(scenarios.get(r.scenarioHash).canonical)
   expectedHash=r.scenarioHash;expectedCode=code;expectedTitle=peek.room.name;civ=r.options.seats[r.players.length].civ
   v=await api('join',{code})
   if(stale()){await api('leave',{code}).catch(()=>{});return}
   try{
    if(!v.room||v.room.start||scenarioLobby(v.room,{knownHash:expectedHash,knownCode:expectedCode,knownTitle:expectedTitle,requireFile:true}).scenarioHash!==expectedHash)throw Error('Scenario room changed while joining.')
   }catch(e){await api('leave',{code}).catch(()=>{});throw e}
  }else{
   if(!room?.scenarioLobby||!room.code)throw Error('No scenario lobby is open.')
   expectedHash=room.scenarioHash;expectedCode=room.code;expectedTitle=room.wireTitle
   if(action==='leave'){
    await api('leave');if(stale())return;room=null;reply({ok:true,lobby:{}});return
   }
   if(action==='start'||action==='ready'){
    if(action==='start'&&seat!==0)throw Error('Only the host can start the scenario.')
    const fresh=await api('poll')
    if(stale())return
    const r=scenarioLobby(fresh.room,{knownHash:expectedHash,knownCode:expectedCode,knownTitle:expectedTitle,requireFile:true})
    if(!Number.isInteger(fresh.seat)||fresh.seat!==seat||!r.players[seat])throw Error('The relay returned a different scenario seat.')
    if(action==='start'&&(r.players.length!==r.humans||!r.players.every(p=>p.ready===true)))throw Error('Every designated human seat must join and be ready.')
    if(action==='ready'&&typeof m.args?.ready!=='boolean')throw Error('Ready state must be true or false.')
   }
   const args=action==='chat'?{msg:m.args?.msg}:action==='ready'?{ready:m.args.ready}:{}
   if(action==='chat'&&(typeof args.msg!=='string'||!args.msg.trim()||args.msg.length>90||/!scenario-v[1234567]/.test(args.msg)))throw Error('Invalid scenario chat message.')
   v=await api(action,args)
   if(stale())return
   if(!v.room)v=await api('poll')
  }
  if(stale())return
  if(!v?.room)throw Error('Scenario lobby unavailable.')
  const r=scenarioLobby(v.room,{knownHash:expectedHash,knownCode:expectedCode,knownTitle:expectedTitle,requireFile:true})
  if(r.scenarioHash!==expectedHash)throw Error('Scenario lobby digest changed.')
  if(!Number.isInteger(v.seat)||v.seat<0||v.seat>=r.humans||v.seat>=r.players.length)throw Error('The relay did not return a designated scenario seat.')
  room=r;seat=v.seat
  if(r.start){
   scenarioStart(r,seat)
   reply({ok:true,lobby:{room:r,seat},starting:true});return
  }
  // Host refreshes the full digest if ordinary chat displaced the original.
  if(seat===0&&!announcedHash(v.room.chat,r.prefix,r.scenarioVersion??VERSION)){
   const repeat=await api('chat',{msg:scenarioAnnouncement(expectedHash,r.scenarioVersion??VERSION)})
   if(stale())return
   if(!repeat.room||announcedHash(repeat.room.chat,r.prefix,r.scenarioVersion??VERSION)!==expectedHash)throw Error('Could not refresh the scenario digest.')
   room=scenarioLobby(repeat.room,{knownHash:expectedHash,knownCode:expectedCode,knownTitle:expectedTitle,requireFile:true})
  }
  reply({ok:true,lobby:{room,seat}})
 }catch(e){if(!stale())reply({ok:false,error:e.message})}
 finally{scenarioBusy=false}
}
async function handle(m){
 if(m.op==='changes'){changes=true;told.clear();return}
 if(m.op==='reuse-fog'){
  reuseFog=true
  reuseUnits=m.unitTails===true
  lastFog=null
  return
 }
 if(m.op==='resign'&&online){
  // Sent on its own so it still goes out if the player leaves right away.
  const batch=randomUUID(),q=[{kind:'giveup',ids:[],x:0,y:0,target:0,what:''}]
  ;(async()=>{for(let i=0;i<6;i++){try{await api('sync',{q,batch,after:1e9},3000);return}catch{await sleep(500*(i+1))}}})()
  forget()
  return
 }
 if(m.op==='reset'){
  sharedHeroDraft=sharedHeroLock=null;clearSharedReady()
  if(room?.code&&!online)api('leave').catch(()=>{})
  if(online&&w?.win!==-1)forget()
  generation++;w=room=replay=tl=null;online=false;return
 }
 if(m.op==='scenario_compare'){
  try{
   if(w)throw new ScenarioComparisonError('request','Leave the current match before comparing scenarios.')
   const prepared=prepareScenarioComparison(m.before,m.after,m.expectedBeforeHash,m.expectedAfterHash,m.detailLimit)
   const {before,after}=prepared
   let left,right
   try{left=checkedScenario(before.canonical,false,false,true).comparison}
   catch(e){throw new ScenarioComparisonError('before',e.message,before.hash,after.hash)}
   if(before.hash===after.hash)right=left // one actual valid World is sufficient for equal canonical bytes
   else try{right=checkedScenario(after.canonical,false,false,true).comparison}
   catch(e){throw new ScenarioComparisonError('after',e.message,before.hash,after.hash)}
   const report=compareScenarioRevisions(prepared,left,right)
   scenarioResult(m,'compare',{ok:true,beforeHash:before.hash,afterHash:after.hash,report})
  }catch(e){scenarioResult(m,'compare',{ok:false,stage:e.stage??'compare',error:String(e.message).slice(0,512),beforeHash:e.beforeHash??null,afterHash:e.afterHash??null})}
  return
 }
 if(m.op==='scenario_lint'){
  try{const value=checkedScenario(m.scenario,false,true);scenarioResult(m,'lint',{ok:true,canonical:value.canonical,hash:value.hash,report:value.report})}
  catch(e){scenarioResult(m,'lint',{ok:false,error:e.message})}
  return
 }
 if(m.op==='scenario_template_options'){
  try{scenarioResult(m,'template_options',{ok:true,...scenarioTemplateOptions(m.id)})}
  catch(e){scenarioResult(m,'template_options',{ok:false,error:e.message})}
  return
 }
 if(m.op==='scenario_template_configure'){
  try{
   if(w)throw Error('Leave the current match before configuring a scenario template.')
   const selected=configureScenarioTemplate(m.id,m.parameters),value=checkedScenario(selected.canonical,true)
   scenarioResult(m,'template_configure',{ok:true,id:m.id,parameters:selected.parameters,baseTemplateHash:selected.baseTemplateHash,canonical:value.canonical,hash:value.hash,...value.preview})
  }catch(e){scenarioResult(m,'template_configure',{ok:false,error:e.message})}
  return
 }
 if(m.op==='scenario_templates'){
  try{scenarioResult(m,'templates',{ok:true,templates:scenarioTemplates()})}
  catch(e){scenarioResult(m,'templates',{ok:false,error:e.message})}
  return
 }
 if(m.op==='scenario_template'){
  try{
   if(w)throw Error('Leave the current match before choosing a scenario template.')
   const selected=scenarioTemplate(m.id),value=checkedScenario(selected.canonical,true)
   scenarioResult(m,'template',{ok:true,id:m.id,canonical:value.canonical,hash:value.hash,...value.preview})
  }catch(e){scenarioResult(m,'template',{ok:false,error:e.message})}
  return
 }
 if(m.op==='scenario_apply'){
  try{
   if(w)throw new ScenarioTransactionError('world','Leave the current match before editing a scenario.')
   if(m.preview!==undefined&&typeof m.preview!=='boolean')throw new ScenarioTransactionError('operations','Preview must be true or false.')
   const edited=applyScenario(m.scenario,m.expectedHash,m.operations)
   let value
   try{value=checkedScenario(edited.canonical,m.preview!==false)}
   catch(e){throw new ScenarioTransactionError('world',e.message,null,edited.baseHash)}
   scenarioResult(m,'apply',{ok:true,baseHash:edited.baseHash,operationCount:edited.operationCount,canonical:value.canonical,hash:value.hash,...value.preview||{}})
  }catch(e){scenarioResult(m,'apply',{ok:false,error:e.message,stage:e.stage||'world',operationIndex:e.operationIndex??null,baseHash:e.baseHash??null})}
  return
 }
 if(m.op==='scenario_palette'){
  try{scenarioResult(m,'palette',{ok:true,...scenarioPalette(m.version,m.civ,m.era)})}
  catch(e){scenarioResult(m,'palette',{ok:false,error:e.message})}
  return
 }
 if(m.op==='scenario_triggers_validate'){
  try{
   const value=canonicalScenarioTriggers(m.document,m.seatCount,m.scenarioVersion??VERSION4,m.mapEdge??null)
   scenarioResult(m,'triggers_validate',{ok:true,...value})
  }catch(e){scenarioResult(m,'triggers_validate',{ok:false,error:e.message})}
  return
 }
 if(m.op==='scenario_room'){await handleScenarioRoom(m);return}
 if(m.op==='shared_hero_choice'){
  const own=room?.players?.[seat]
  if(online||!sharedOpeningHeroes(room)||!own||own.bot||m.roomCode!==room.code||m.seat!==seat||!knownOpeningChoice(m.heroModel)||sharedHeroLock?.code===room.code&&sharedHeroLock.seat===seat||seat!==0&&own.ready===true){send({sharedHeroDraft:true,ok:false,roomCode:typeof m.roomCode==='string'?m.roomCode:'',seat:Number.isInteger(m.seat)?m.seat:-1,error:'Opening identity can only be selected in your current unready shared room.'});return}
  sharedHeroDraft={code:room.code,seat,heroModel:m.heroModel}
  send({sharedHeroDraft:true,ok:true,roomCode:room.code,seat,heroModel:m.heroModel});return
 }

 if(['scenario_validate','scenario_preview','scenario_import','scenario_play'].includes(m.op)){
  const action=m.op.slice(9)
  try{
   const value=checkedScenario(m.scenario,action==='preview')
   if(action==='import')scenarios.put(value)
   if(action==='play'){
    if(room?.code)throw Error('Leave the multiplayer lobby before playtesting.')
    const r=scenarioRoom(value.scenario,{watch:m.watch===true,seat:m.seat??0,name:m.name})
    start(r,m.watch===true?0:m.seat??0,false,true)
   }
   scenarioResult(m,action,{ok:true,canonical:value.canonical,hash:value.hash,...value.preview||{}})
  }catch(e){scenarioResult(m,action,{ok:false,error:e.message})}
  return
 }
 if(m.op==='solo'){
  generation++
  const count=m.stress?4:m.front?2:Math.max(2,Math.min(MAX_SEATS,m.count|0))
  const viewer=!!m.watch&&!m.stress
  const players=Array.from({length:count},(_,i)=>{
   const seat=Array.isArray(m.seats)?m.seats[i]:null
   const c=m.stress?1:Number.isInteger(seat?.civ)?seat.civ%nations.length:(m.civ+i)%nations.length
   const color=Number.isInteger(seat?.color)?seat.color%colors.length:i%colors.length
   // Team 0 is free for all. Benchmarks and Frontline stay free for all.
   const team=m.stress||m.front?0:Math.max(0,Math.min(MAX_TEAMS,seat?.team|0))
   return {name:i||viewer?nations[c][0]:m.name,civ:c,color,team,bot:(i>0||viewer)&&!m.stress}
  })
  // Two Germanies need telling apart in the table.
  if(viewer)for(const p of players){
   const same=players.filter(o=>o.civ===p.civ)
   if(same.length>1)p.title=p.name+' '+(same.indexOf(p)+1)
  }
  for(const p of players)if(p.title){p.name=p.title;delete p.title}
  // Benchmarks and scripted scenarios keep their fixed maps and rules.
  const custom=!m.stress&&!m.front
  const mode=custom&&!m.city?m.mode:0
  // Only the local setup route can supply handicaps and scripted modes
  // retain their fixed stocks. An absent/default modifier leaves the old
  // room representation and opening unchanged.
  const handicaps=custom&&!m.city&&mode!==6?normalizedHandicaps(m.handicaps,count):[]
  const aiTargets=custom&&!m.city&&mode!==6?normalizedAiTargets(m.aiTargets,players):[]
  const seatWorkers=custom&&!m.city&&mode!==6?normalizedWorkers(m.seatWorkers,count):[]
  const gatherPace=custom&&!m.city&&mode!==6?gatheringPace(m.gatherPace):100
  const abundance=depositAbundance(m)
  const secondary=secondaryDeadlineMinutes(m)
  const aiEconomy=localEconomicProfile({...m,code:null,mode,watch:viewer})?normalizedEconomies(m.aiEconomy,players):[]
  const seatEras=localSeatEras({mode,front:m.front,city:m.city,conquest:m.conquest,stress:m.stress,victory:m.victory})?normalizedSeatEras(m.seatEras,count):[]
  const playtest=localPlaytestOptions(m,mode,viewer)
  start({...playtest,...localMatchOptions(m,mode,viewer),mode,front:m.front,watch:viewer,seed:m.city||m.stress||m.front?24129:validSeed(m.seed)?m.seed:Math.floor(Math.random()*0x7fffffff),map:m.front||m.stress?0:m.map,players,city:m.city&&!viewer,conquest:m.conquest||m.front,stress:m.stress,peace:m.level===0,hard:m.level===2,
   ...expandedRoom({...m,code:null,mode,watch:viewer})?{expandedPowerbook:true}:{},...aiEconomy.length?{aiEconomy}:{},...handicaps.length?{handicaps}:{},...aiTargets.length?{aiTargets}:{},...seatWorkers.length?{seatWorkers}:{},...gatherPace!==100?{gatherPace}:{},...abundance!==100?{depositAbundance:abundance}:{},...seatEras.length?{seatEras}:{},...secondary?{secondaryDeadline:secondary}:{},...custom?{size:m.size,resources:m.resources,era:m.era,pop:m.pop,victory:m.victory,minutes:m.minutes,reveal:m.reveal,speed:m.speed,god:!!m.god&&!viewer}:{}},0,m.stress,true)
 }else if(m.op==='rejoin'){
  // Back into the online match this installation was playing.
  if(ordinaryAdmission)return send({error:admissionWaiting,resume:session})
  if(!session)return send({error:'No match to rejoin.'})
  let gen=++generation
  nick=session.nick||m.name||nick;civ=session.civ??civ
  room={code:session.code}
  try{
   if(hasGrowthMeta(session)&&!validGrowthSession(session))throw Error('The saved AI growth room uses a different setup or game version. Host a new room.')
   let v
   try{v=await api('join',{code:session.code})}catch{v=await api('poll',{code:session.code})}
   if(gen!==generation)return
   if(!v.room?.start)throw Error('That match has ended.')
   if(session.scenarioHash){
    const r=scenarioLobby(v.room,{knownHash:session.scenarioHash,knownCode:session.code,requireFile:true})
    if(r.scenarioHash!==session.scenarioHash)throw Error('The saved scenario digest no longer matches.')
    scenarioStart(r,v.seat,true)
   }else{
    if(!compatible(v.room))throw Error('That match has ended.')
    const r=decode(v.room,true)
    if(activeSharedRules(r)?session.sharedRulesVersion!==r.sharedRulesVersion||session.sharedRules!==r.sharedRules||session.wireTitle!==r.wireTitle||session.build!==protocol:session.sharedRulesVersion!==undefined)throw Error('The saved shared room rules no longer match. Start a new room.')
    if(activeOnlineAiGrowth(r)?!validGrowthSession(session)||session.aiGrowthTarget!==r.aiGrowthTarget||session.aiGrowthVersion!==r.aiGrowthVersion||session.wireTitle!==r.wireTitle:hasGrowthMeta(session))throw Error('The saved AI growth room no longer matches. Host a new room.')
    r.players=lobby.roster(r,r.players,nations)
    start(r,v.seat,false,false,true)
   }
  }catch(e){
   if(gen!==generation)return
   if(/ended|unavailable|full|started/i.test(e.message))forget()
   room=null
   send({error:e.message,resume:session})
  }
 }else if(m.op==='preview'){
  // Setup screen map preview: terrain only, no units or resources.
  const count=Math.max(2,Math.min(MAX_SEATS,m.count|0||2))
  const room={map:m.map|0,size:m.size??2,seed:validSeed(m.seed)?m.seed:1,players:Array.from({length:count},(_,i)=>({team:Array.isArray(m.teams)?m.teams[i]|0:0}))}
  if(geographicMap(room.map))room.size=GEOGRAPHIC_SIZE
  const n=mapEdge(room),mid=n/2
  const bases=startPoints(room,basepoints,mid)
  const plan=desert(room.map)?desertPlan(room,bases,mid):null
  let tiles
  if(geographicMap(room.map)){const heights=new Float32Array(n*n);for(let j=0;j<n*n;j++)heights[j]=terrainAt(room,j%n+.5,(j/n|0)+.5,mid,bases,plan);tiles=islandShore(heights,n)}else{tiles=new Uint8Array(n*n);for(let j=0;j<n*n;j++)tiles[j]=Math.max(0,Math.min(255,128+terrainAt(room,j%n+.5,(j/n|0)+.5,mid,bases,plan)*15))}
  send({preview:b64(tiles),n,seed:room.seed,biome:biomes[room.map]||'temperate',map:room.map,size:room.size,bases,...room.map===ALPINE_PASS?{cliffs:alpinePlan(room,bases,n).ridges}:{}})
 }else if(m.op==='room'){
  if(room?.scenarioLobby||room?.scenario)return send({error:'Use the fixed scenario lobby controls.'})
  let gen=generation,heroLock=0,readyAttempt=null,readyNotice='',admission=null
  // Only the exact accepted ordinary setup can be invalidated by its own
  // authenticated poll. A newer successful room reply or reset wins.
  const pollScope=m.action==='poll'&&room?.code&&!online&&!w&&Number.isInteger(seat)&&room.players?.[seat]?{room,code:room.code,seat,generation:gen}:null
  if(['create','join'].includes(m.action)){
   if(ordinaryAdmission||scenarioBusy)return send({error:admissionWaiting})
   if(room?.code||w||online)return send({error:'Leave the current room or match before joining another.'})
   ordinaryAdmission=admission={action:m.action,generation:gen,code:null,title:null,sent:false,ack:null,timedOut:false}
   ordinaryAdmissionNotice=''
  }
  nick=m.name;civ=m.civ
  try{
   let opts={...m.args},action=m.action,peekTitle=null
   if(m.action==='create'){
    // Everyone who comes finds a seat, as many as the service allows in.
    // It only knows its own three maps and a member limit.
    // Preserve the entire setup within the service's 48-character title.
    opts={title:lobby.roomTitle(protocol,civMark,opts),map:0,cap:CAPS[0]}
    admission.title=opts.title
   }
   if(action==='set'){
    // Someone changed settings: what they saw, and what they made of it.
    const to=lobby.encode(opts.options||{}),from=opts.base?lobby.encode(opts.base):room?.setup
    const current=lobby.parse(room?.setup),old=lobby.parse(from),next=lobby.parse(to),immutable=current?.sharedRules||0,growth=current?.aiGrowthTarget||0
    if((old?.sharedRules||0)!==immutable||(next?.sharedRules||0)!==immutable||(old?.aiGrowthTarget||0)!==growth||(next?.aiGrowthTarget||0)!==growth)throw Error('Shared rules and AI growth target are fixed when the host creates the room.')
    if(from&&from!==to){action='chat';opts={msg:lobby.change(from,to)}}
    else{action='poll';opts={}}
   }
   if(requiresAgreement(room)&&action==='start'&&seat!==0)throw Error('Only the host can start a shared rules room.')
   if(activeOnlineAiGrowth(room)&&action==='start')assertOnlineAiGrowthRoom({...room,players:lobby.roster(room,room.players,nations)})
   if(requiresAgreement(room)&&action==='ready'&&typeof opts.ready!=='boolean')throw Error('Ready state must be true or false.')
   if(requiresAgreement(room)&&action==='ready'&&seat>0){
    clearSharedReady()
    if(opts.ready){const proof=readyContext(room,seat);if(!proof)throw Error('Cannot confirm Ready without the exact shared setup and opening choice.');readyAttempt={serial:sharedReadySerial,proof}}
   }

   // Lock the local draft during the authenticated Ready or Start request,
   // including the interval before its asynchronous relay response arrives.
   if(sharedOpeningHeroes(room)&&['ready','start'].includes(action)){
    heroLock=++sharedHeroLockSerial;sharedHeroLock={code:room.code,seat,serial:heroLock}
   }
   if(m.action==='join'){
    const peek=await api('peek',{code:opts.code})
    if(gen!==generation)return
    if(!peek.room||peek.room.code!==opts.code||!admissionCode(opts.code))throw Error('Room unavailable.')
    if(!compatible(peek.room))throw Error(mismatch)
    peekTitle=peek.room.name;admission.code=opts.code;admission.title=peekTitle
   }
   let v
   for(const cap of action==='create'?CAPS:[0]){
    if(gen!==generation)return
    if(admission)admission.sent=true
    try{
     v=await api(action,cap?{...opts,cap}:opts)
     if(admission)admission.ack=v?.room?{room:{...v.room},seat:v.seat}:null
     break
    }catch(e){
     if(admission&&/Could not reach/.test(e.message))admission.timedOut=true
     if(gen!==generation||!cap||cap===CAPS.at(-1)||/Could not reach/.test(e.message))throw e
    }
   }
   // A canceled admission can return a genuine authenticated membership.
   // Compensate in finally, before any newer admission begins.
   if(gen!==generation)return
   // An answer that leaves the room out says nothing about it.
   if(!v.room&&room?.code&&!online&&['ready','chat','start'].includes(action))v=await api('poll')
   if(v.rooms)v.rooms=v.rooms.filter(compatible).map(r=>decode(r))
   // A shortened setup can even decode as fewer seats. Never put the host
   // in that room or tell them to reinstall a matching game.
   if(action==='create'&&v.room&&(codeOf(v.room)!==codeOf({name:opts.title})||lockedOptions(lobby.parse(codeOf({name:opts.title})))&&v.room.name!==opts.title)){
    if(v.room.code&&v.seat===0)await api('leave',{code:v.room.code}).catch(()=>{})
    throw Error('The lobby service changed the room setup. Please host again.')
   }
   if(v.room&&!compatible(v.room))throw Error(mismatch)
   if(v.room&&peekTitle!==null&&(lockedOptions(lobby.parse(codeOf(v.room)))||lockedOptions(lobby.parse(codeOf({name:peekTitle}))))&&(v.room.name!==peekTitle||v.room.code!==opts.code))throw Error('The immutable shared room changed while joining.')
   if(v.room)v.room=decode(v.room,true)
   if(gen!==generation)return
   if(v.room?.start&&online&&w&&room?.code===v.room.code)return
   // Ready belongs to the exact setup and own opening choices actually
   // acknowledged while still in the lobby. If another edit arrived while
   // Ready was in flight, never bless the newer setup implicitly.
   if(v.room&&!online&&requiresAgreement(v.room)&&Number.isInteger(v.seat)&&v.seat>0&&!v.room.start){
    const context=readyContext(v.room,v.seat),member=v.room.players?.[v.seat]
    if(readyAttempt&&readyAttempt.serial===sharedReadySerial&&member?.ready===true&&sameReady(readyAttempt.proof,context))sharedReady=readyAttempt.proof
    if(member?.ready===true&&!sameReady(sharedReady,context)){
     const identity={code:v.room.code,title:v.room.wireTitle,seat:v.seat}
     clearSharedReady();readyNotice=READY_NOTICE
     let undone=await api('ready',{code:identity.code,ready:false})
     if(gen!==generation)return
     if(!undone.room)undone=await api('poll',{code:identity.code})
     if(gen!==generation)return
     if(!undone.room||undone.room.code!==identity.code||undone.room.name!==identity.title||undone.seat!==identity.seat||!compatible(undone.room))throw Error('Shared room changed while clearing Ready. Rejoin and Ready again.')
     v={...undone,room:decode(undone.room,true)}
     if(!v.room.start&&v.room.players?.[v.seat]?.ready===true)throw Error('Could not clear stale Ready. Cancel Ready and try again.')
    }else if(member?.ready!==true&&sharedReady)clearSharedReady()
   }

   if(v.room){if(sharedReady&&(sharedReady.code!==v.room.code||sharedReady.seat!==v.seat||!requiresAgreement(v.room)))clearSharedReady();if(sharedHeroDraft&&(sharedHeroDraft.code!==v.room.code||sharedHeroDraft.seat!==v.seat))sharedHeroDraft=null;if(sharedHeroLock&&(sharedHeroLock.code!==v.room.code||sharedHeroLock.seat!==v.seat))sharedHeroLock=null;room=v.room;seat=v.seat;if(room.start){
    // Computer players take their seats after the people who came.
    room.players=lobby.roster(room,room.players,nations)
    start(room,seat);return
   }}
   send({lobby:v,...readyNotice?{readyInvalidated:readyNotice}:{},...action==='list'&&ordinaryAdmissionNotice?{membershipNotice:ordinaryAdmissionNotice}:{}})
   // The host keeps the current settings within the end of the conversation.
   if(v.room?.sync&&seat===0&&Date.now()-repeated>3000){repeated=Date.now();api('chat',{msg:v.room.sync}).catch(()=>{})}
  }catch(e){
   if(gen===generation){
    if(pollScope&&pollScope.generation===generation&&room===pollScope.room&&room.code===pollScope.code&&seat===pollScope.seat&&!online&&!w&&e.relayRejected===true&&e.message==='Room unavailable.'){
     // The relay explicitly rejected this current room, unlike a
     // transport failure. There is no room to leave or setup to Ready.
     room=null;generation++;sharedHeroDraft=sharedHeroLock=null;clearSharedReady()
     ordinaryAdmissionNotice='Room is no longer available. Choose another room.'
     send({roomMembershipLost:true,roomCode:pollScope.code,seat:pollScope.seat,error:ordinaryAdmissionNotice})
     return
    }
    if(admission?.timedOut&&admission.action==='create')ordinaryAdmissionNotice='Host request timed out before returning its room code. The room may still be listed; check before hosting again.'
    send({error:ordinaryAdmissionNotice&&admission?.timedOut&&admission.action==='create'?ordinaryAdmissionNotice:e.message})
   }
  }finally{
   if(heroLock&&sharedHeroLock?.serial===heroLock)sharedHeroLock=null
   if(admission){
    await finishOrdinaryAdmission(admission)
    if(ordinaryAdmission===admission)ordinaryAdmission=null
   }
  }
 }else if(w){
  // Input feedback must refer to the same world the player can see.
  const view=replay?.view??w
  if(m.op==='inspect'&&Number.isInteger(m.id)){
   survey=m.id
   if(!survey)return // Closing the panel needs no extra simulation snapshot.
  }
  if(m.op==='check'){send(placement.check(m));return}
  // Facing previews stay on this PC, including in a room or during rollback.
  // Use the same visibility-safe placement as the post-order marker.
  if(m.op==='squadPreview'){
   const c=m.data
   const legacy=c?.kind==='go'&&c.ids?.length===1&&Number.isSafeInteger(c.ids[0])&&c.ids[0]<0
   if(!watch&&(legacy||formationEnvelope(c))&&Number.isFinite(c.x)&&Number.isFinite(c.y)&&Number.isSafeInteger(m.request))
    send({squadPreview:m.request,...view.markers(seat,c,true,true)})
   return
  }
  if(m.op==='follow'){
   if(!watch||!w.players[m.seat])return
   seat=m.seat
  }
  if(m.op==='command'){
   // Nobody watching has a side to give orders to.
   if(watch||m.data.kind==='buildInfrastructure'&&!unifiedRoads(room)||m.data.kind==='assignIdle'&&(online||!idleAssignmentAllowed(w,w.players[seat]))||m.data.kind==='buildPlot'&&!housingPlanner(room)||m.data.kind==='up'&&annex.isOrder(m.data.what)&&!annex.depotAnnex(room)||m.data.kind==='powerbook'&&(online||!powerbookRoom(room))||m.data.kind==='up'&&(prophetSpells.isOrder(m.data.what)||m.data.what===domeSurge.KEY)&&(!invocation.localInvoker(w,w.players[seat])||room.scenario)||m.data.kind==='up'&&invocation.isOrder(m.data.what)&&!invocation.localInvoker(w,w.players[seat])||m.data.kind==='train'&&m.data.what==='invoker'&&!invocation.localInvoker(w,w.players[seat])||m.data.kind==='train'&&(types[m.data.what]?.municipal||types[m.data.what]?.freightResearch)&&!municipalRoom(room))return
   // Only a confirmed explicit local match can receive replacement choice
   // metadata. Other modes retain ordinary recruitment.
   if(m.data.heroModel!==undefined&&(online||!activeLocalPlaytestRoom(room)||!heroChoiceRoom(room)||seat!==0)){
    const {heroModel:ignored,...ordinary}=m.data
    m.data=ordinary
   }
   if(m.mark)send({mark:m.mark,...view.markers(seat,m.data,true,true)})
   if(online){queue.push(m.data);push(generation);return}
   w.command(seat,m.data)
   // A demolished building stays on the field until the next step reports its
   // death, so its ruins replace it instead of leaving a bare lot.
   if(m.data.kind!=='delete')w.recount()
  }
  if(!online&&m.op==='speed'){speed=[1,2,...watch?[4,8]:[]].includes(m.speed)?m.speed:1;pause=!!m.pause;pulse=[]}
  snapshot()
 }
}
// Test hook: a fingerprint of the whole battlefield at one tick, so the
// multiplayer harness can prove every client simulated the same match.
const digestAt=+process.env.AON_DIGEST_AT||0
let rewinds=0
function digest(world){
 let h=2166136261>>>0
 const mix=s=>{for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0}
 for(const u of [...world.objs].sort((a,b)=>a.id-b.id)){
  mix(u.id+u.k+u.i+u.x.toFixed(4)+u.y.toFixed(4)+Math.round(u.hp*100))
  if(u.riot||u.covid||u.covidSeen||u.blitzUntil||u.empUntil||u.boomUntil)mix(JSON.stringify([u.riot,u.covid,u.covidSeen,u.blitzUntil,u.empUntil,u.boomUntil]))
  if(u.district)mix(JSON.stringify(u.district))
  if(u.depotAnnex)mix(JSON.stringify(u.depotAnnex))
  if(u.sanctuaryCharter)mix(JSON.stringify(u.sanctuaryCharter))
  if(u.sanctuaryArchive)mix(JSON.stringify(u.sanctuaryArchive))
  if(u.invocationTideUntil)mix(String(u.invocationTideUntil))
  if(u.invocation)mix(JSON.stringify(u.invocation))
  if(u.invocationHushUntil)mix(String(u.invocationHushUntil))
  if(u.task?.carcass)mix(JSON.stringify(u.task))
  if(u.planPaid)mix(JSON.stringify(u.planPaid))
  if(u.buildPriority)mix('priority')
  if(u.heroMeleeReady)mix(String(u.heroMeleeReady))
  if(u.abilityOrder)mix(JSON.stringify(u.abilityOrder))
  if(u.route?.some(v=>v.ability))mix(JSON.stringify(u.route.filter(v=>v.ability)))
 }
 for(const p of world.players){
  mix(p.stock.map(n=>n.toFixed(3)).join())
  mix(JSON.stringify(p.civic||{}))
  mix(JSON.stringify([p.marketReserve||[0,0,0,0],p.marketRestock||[0,0,0,0],p.marketCashFloor??DEFAULT_CASH_FLOOR]))
  // Hero model assignment and civilian leadership ranks are persistent
  // gameplay state even before a future recovery pulse changes hitpoints.
  mix(JSON.stringify([p.heroModel??null,p.heroXp??0,p.workday??null,p.strikeReady??0]))
 }
 if(world.carcasses?.length)mix(JSON.stringify(world.carcasses))
 if(activeSharedRules(world.room)){
  mix(JSON.stringify(sharedRuleReport(world.room)))
  if(sharedOpeningHeroes(world.room))mix(JSON.stringify(world.room.openingHeroChoices))
  for(const u of [...world.owned].filter(u=>u.k==='field'||u.k==='worker'||u.roadCorridor).sort((a,b)=>a.id-b.id))mix(JSON.stringify([u.id,u.stock??null,u.fieldCapacity??null,!!u.fieldReplantWait,u.cargo??null,u.job??null,u.source??null,u.planPaid??null,!!u.roadCorridor]))
 }
 if(activeOnlineAiGrowth(world.room))mix(JSON.stringify([world.room.aiGrowthTarget,world.room.aiGrowthVersion,world.players.map(p=>p.bot?p.mind?.limit??null:null)]))
 if(world.prosperity)mix(JSON.stringify(world.prosperity))
 return h.toString(16)
}
let buffer=''
socket.on('data',chunk=>{
 buffer+=chunk
 while(buffer.includes('\n')){
  const i=buffer.indexOf('\n'),line=buffer.slice(0,i);buffer=buffer.slice(i+1)
  handle(JSON.parse(line)).catch(e=>send({error:e.message}))
 }
})
// Keep double speed on the same fixed-step timeline, one sample per step.
// Above that several steps share a sample, as many as fit in the time.
let half=0
setInterval(()=>{
 if(!w||pause||w.win!==-1)return
 const began=performance.now()
 if(online){
  // Keep time with the relay. Far behind (rejoining, a long freeze) the
  // match fast-forwards within most of the frame; otherwise one step at a
  // time, as real time passes.
  const goal=tl.goal(Date.now())
  const behind=goal-w.tick
  // Hold the first tick until every person's nation is in, or a few seconds pass.
  if(room.scenario&&scenarioFault){stopScenario(scenarioFault);return}
  if(sharedAgreement&&!finishShared())return
  if(picking){
   if(room.scenario){
    if(!scenarioReady()||!room.players.every((p,i)=>p.bot||picked.has(i))){
     if(tl.heardAt&&tl.clock>room.start+SCENARIO_GATHER_MS){stopScenario('A player did not confirm the identical scenario file. No match was played.')}
     return
    }
   }else if(tl.clock<=room.start+GATHER_MS&&!(settler===0&&room.players.every((p,i)=>p.bot||picked.has(i))))return
   picking=false;terrain();snapshot()
   return
  }
  if(room.scenario&&catchup&&!scenarioReady()){
   if(tl.heardAt&&tl.clock>room.start+SCENARIO_GATHER_MS){stopScenario('Cannot replay a scenario without all original matching file confirmations.')}
   return
  }
  if(catchup&&tl.heardAt&&behind<=2){
   // A match read back must have had exactly the orders the relay holds
   // for its past. If not, replay the whole match after all.
   if(restored&&tl.tally(restored.tick)!==restored.orders){
    w=new World(room);w.results=new Results(w);tl.base=0;tl.rewind(0);marks=[];restored=null;resumedFrom=0;unsave()
    return
   }
   resumedFrom=restored?.tick||0;restored=null
   catchup=0;terrain()
  }
  for(let t=0;t<behind&&w.win===-1;t++){
   if(t&&performance.now()-began>(catchup?48:behind>4?40:8))break
   if(replay&&w.tick===replay.changed)replay.stable=w.last
   if(w.tick%100===0&&w.tick>(marks.at(-1)?.tick??-1)){
    marks.push({tick:w.tick,world:clone(w)});if(marks.length>10)marks.shift()
    // Save a copy from twenty seconds back: no late order can still change it.
    if(!catchup&&w.tick%300===0&&marks.length>=3)keep(marks.at(-3))
   }
   for(const o of tl.due(w.tick))if(o.c.kind!=='pick'&&o.c.kind!=='setup')w.command(o.seat,o.c)
   w.step()
   w.results.record(w)
   if(digestAt&&w.tick===digestAt)send({digest:digest(w),at:w.tick,rewinds})
  }
  if(w.win!==-1)forget()
  // Rejoining: only the progress, twice a second.
  if(catchup){
   if(++half%10===0)send({catchup:Math.max(1,Math.min(99,Math.floor(100*w.tick/Math.max(1,goal))))})
   return
  }
  snapshot()
  return
 }
 half^=1
 if(speed===1&&half)return
 let times=Math.max(1,speed/2)
 for(let t=0;t<times&&w.win===-1;t++){
  if(t&&performance.now()-began>45)break
  w.step()
  w.results.record(w)
  if(watch)tally()
 }
 if(watch)pulse.push([performance.now(),w.tick])
 snapshot()
},50)
// Tell the client about a match it can rejoin, once it is listening.
socket.on('connect',()=>{if(session)send({resume:{code:session.code}})})
