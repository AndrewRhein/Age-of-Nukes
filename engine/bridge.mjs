import {observe,observeResources,observeOil} from './recon.mjs'
import {ISLANDS,TEAM_ISLANDS,islandShore} from './islands.mjs'
import {workTicks,oilRate,capacity} from './gathering.mjs'
import {visiblePatch} from './economy.mjs'
import {finances,requirement} from './rules.mjs'
// One local match process per desktop session. Multiplayer relays commands only.
import net from 'node:net'
import {randomUUID} from 'node:crypto'
import {World,N,nations,types,cell,sight,colors,basepoints} from './sim.mjs'
import {startPoints,desert,desertPlan,terrainAt,biomes,MAX_SEATS,MAX_TEAMS} from './maps.mjs'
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
let replay=null
let explored=new Uint8Array(N*N)
let reuseFog=false,lastFog=null,reuseUnits=false
import {tileFrame} from './barriers.mjs'
import {PlacementView} from './placement.mjs'
let placement
import {front} from './conquest.mjs'
import {breaks as pipeBreaks} from './oil.mjs'
import * as air from './airfields.mjs'
import * as naval from './naval.mjs'
import * as transport from './transport.mjs'
import {view as marketView} from './market.mjs'
// Commands are replayed locally. Bump this when movement or other match
// rules change, even when the command format itself stays the same.
const protocol='AoN28 '
// After the version: C or S (Conquest or Skirmish), an optional map tag and
// an optional team list, one digit per seat (0 free for all, 1-6 a team).
const layout=/^([CS])([GODIT]?)(?:\.([0-6]{2,12}))? /
const compatible=r=>typeof r?.name==='string'&&
 r.name.startsWith(protocol)&&layout.test(r.name.slice(protocol.length))
// Keep the identity of every newer map in the versioned room prefix. The relay
// only understands the original three map indices, even when listing a room.
const mapTags={3:'G',4:'O',5:'D',[ISLANDS]:'I',[TEAM_ISLANDS]:'T'}
function decode(r){
 const title=r.name.slice(protocol.length),[head,mode,tag,teams]=title.match(layout)
 const extra=+Object.keys(mapTags).find(k=>mapTags[k]===tag)||null
 const out={...r,...(extra?{map:extra}:{}),conquest:mode==='C',name:title.slice(head.length)}
 // Seats join in order, so the host's list names each seat's team.
 if(teams){
  out.teams=[...teams].map(Number)
  if(Array.isArray(out.players))out.players=out.players.map((p,i)=>({...p,team:out.teams[i]|0}))
 }
 return out
}
const mismatch='Different PC game version. Restart the launcher to update.'
let nick='Commander',civ=1,key=randomUUID(),generation=0,history=[],next=0,target=0,queue=[],lastNet=0
const b64=a=>Buffer.from(a).toString('base64')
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
  const u=w.add(i,['rifle','rifle','rocket','bradley','humvee','tank','arty','rifle'][j%8],x,y)
  u.angle=dir<0?Math.PI:0;w.order(u,x+dir*12,y,null,true)
 }
 w.recount()
}
function terrain(){
 lastFog=null
 const nodes=w.objs.filter(u=>u.i<0)
 resources=nodes.map(o=>({id:o.id,tile:cell(o.x,o.y),stage:0}))
 placement=new PlacementView(w,seat,resources)
 const p=w.players[seat]
 send({init:true,seat,online,stress,conquest:!!room.conquest,front:!!room.front,center:room.front?[102.2,102.2]:stress?[104,76]:[p.hq.x,p.hq.y],
   map:room.map|0,biome:biomes[room.map|0]||'temperate',
   teams:w.teams,allies:w.alliance,players:w.players.map(({name,civ,color,team},i)=>({name,civ,team:team|0,color:Number.isInteger(color)?color:i})),
   terrain:b64(w.islands?islandShore(w.terrain,N):Uint8Array.from(w.terrain,v=>Math.max(0,Math.min(255,128+v*15)))),
   nodes:nodes.map(o=>[o.id,o.x,o.y,o.sprite,round(o.scale),o.r]),
   // Every oil reserve gets its ground art from the start; fog hides what is unexplored.
   oilFields:[...w.reserves.values()].map(a=>[a.x,a.y])})
}
function start(r,id=0,large=false,solo=false){
 replay=null
 survey=0;room=r;seat=id;w=new World(r,solo);stress=large;online=!!room.code
 explored.fill(!online&&r.reveal===1?108:0)
 lastNet=Date.now();pause=stress;speed=!online&&r.speed===2?2:1;queue=[];history=[];next=target=0;lastFx=-1
 if(stress)fixture()
 if(r.front)front(w)
 terrain();snapshot()
 if(online)sync(generation)
}
// Scores measure standing investments in tens of resources. Count
// garrisons and hangars, never planned sites, FPVs, stocks or queues.
const weights=new Map(Object.values(types).map(d=>[d.k,{
 side:['Economy','Civil'].includes(d.category)?0:1,
 value:(d.cost||[]).reduce((sum,v)=>sum+v,0)
}]))
function scores(){
 const value=[0,0]
 for(const u of w.owned){
  if(u.i!==seat||u.build||u.hp<=0||types[u.k].transient)continue
  const weight=weights.get(u.k)
  value[weight.side]+=weight.value
 }
 return value.map(v=>Math.floor(v/10))
}
function breaks(world,player){
 if(!player.cuts.size)return []
 placement.prepare()
 return pipeBreaks(world,player,placement)
}
// Resolve explored tiles before comparing frames. A snapshot owns a fresh
// visibility array, so retaining its buffer never aliases the next frame.
// Omit both images together only on the ordered, opted-in local connection.
function fogFrame(vis,god){
 for(let j=0;j<vis.length;j++){
  if(vis[j]){if(!god)explored[j]=108}
  else vis[j]=explored[j]
 }
 if(reuseFog){
  const light=Buffer.from(vis.buffer,vis.byteOffset,vis.byteLength)
  if(lastFog&&light.equals(lastFog))return {shade:null,b64:()=>''}
  lastFog=light
 }
 const shade=Buffer.alloc(vis.length*2)
 for(let j=0;j<vis.length;j++)shade[2*j+1]=vis[j]===255?0:vis[j]?112:222
 return {shade,b64}
}
// Compress only filtered rows in this one local packet. Group by kind,
// owner and cooldown (slot 23) for longer matches in combat. Send the
// first row in full. A short row ends with its template index. Never infer
// orders, contacts or inventory from a different seat or an earlier tick.
function packUnits(packet){
 const rows=packet.units,width=rows[0].length,templates=new Map()
 for(let i=0;i<rows.length;i++){
  const row=rows[i],key=row[1]+':'+row[2]+':'+row[23],index=templates.get(key)
  if(index===undefined){templates.set(key,i);continue}
  const base=rows[index]
  let end=width
  while(end>3){
   const a=row[end-1],b=base[end-1]
   if(a!==b&&!(Array.isArray(a)&&!a.length&&Array.isArray(b)&&!b.length))break
   end--
  }
  // Avoid an extra slice on the client for a handful of fields.
  if(width-end<16)continue
  row.length=end
  row.push(index)
  packet.unitWidth=width
 }
}
function snapshot(){
 if(socket.writableLength>500000)return
 // A late order may take several slices to reconstruct. Never publish
 // historical positions, contacts or effects as the current battlefield.
 if(replay&&w.tick<replay.view.tick&&w.win===-1)return
 const contacts=new Set()
 const p=w.players[seat],units=[],vis=new Uint8Array(N*N)
 if(stress||p.god||!online&&room.reveal===2)vis.fill(255)
 else observe(w,p,vis)
 for(const u of w.active){
  if(u.plan&&u.i!==seat)continue
  if(u.i!==seat&&!stress){
   if(!vis[cell(u.x,u.y)])continue
   if(types[u.k].sub)contacts.add(u.id)
  }
  units.push([u.id,u.k,u.i,round(u.x),round(u.y),round(u.angle||0),round(u.turret??u.angle??0),
   Math.ceil(u.hp),u.max,u.build||0,round(u.walk||0),u.busy?2:u.move?1:0,!!u.cargo,!!u.landed,u.k==='silo'&&u.started!=null?w.tick-u.started+1:u.k==='fpv'?round(u.height):u.k==='airport'?round(air.doors(u)):u.b?tileFrame(w,u,cell(u.x,u.y),N):air.fixed(u.k)?round(transport.pose(w,u)):0,u.job||'',u.fired??-100,
   u.b&&u.i===seat?w.orders(u):[],u.i===seat?u.q.map(q=>[q.k,q.left,q.serial]):[],u.i===seat&&u.rally?[u.rally.x,u.rally.y]:[],u.fuel??0,u.cargo||0,u.carry??-1,u.cd||0,u.i===seat?u.follow||[]:[],u.i===seat?u.target||0:0,u.resource??-1,
   sight(u,w.players[u.i]),u.stance,transport.load(w,u),u.i===seat?u.route.map(o=>[o.x,o.y]):[],u.i===seat&&u.retryAt>w.tick&&u.retryLayout===w.layout?'Route blocked':u.patrol?'Patrol':u.escort?(u.escort.guard?'Guard':'Follow'):'',u.tier??-1,u.attack??0,u.i===seat&&u.job==='trade'?{load:u.trade.load,value:u.trade.value,phase:u.trade.phase}:u.i===seat&&u.k==='operator'?{active:!!u.drone}:u.i===seat&&u.k==='silo'?{spent:!!u.spent,aim:u.aim}:types[u.k].sub?naval.report(w,u,seat):u.k==='pipe'||u.k==='oil'?{linked:u.linked,mask:u.mask,remaining:w.reserves.get(cell(u.x,u.y))?.stock}:u.i===seat&&(air.capacity(u.k)||air.fixed(u.k))?air.report(w,u):null,
   u.i===seat&&!u.b?u.formation||'line':''])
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
 for(const d of Object.values(types))if(d.line||d.requires||d.study||d.tiers||d.limit){
  const reason=requirement(p,d,types)||w.limitReason(p,d.k)
  if(reason)locks[d.k]=reason
 }
 const deposits=observeOil(w,seat,vis)
 placement.update(w,units,vis,deposits,correction?.stable)
 // Local UI selection only. Never return a live count through fog.
 const node=survey<0?w.reserves.get(-survey):w.ids[survey]
 const surveyPatch=visiblePatch(w,node,vis)
 const bareField=survey<0&&node&&deposits.some(([x,y])=>cell(x,y)===-survey)
 const inspection=surveyPatch||bareField
  ?[survey,node.r??3,node.stock,node.initialStock,node.x,node.y]:[]
 send({producers:p.producers,scores:scores(),inspection,deadline:w.deadline&&!w.players[w.deadline.i].dead?w.deadline:null,alerts:w.alerts?.filter(a=>a.end>w.tick).map(a=>a.text)||[],strikes:w.strikes,echoes:naval.echoes(w,seat,contacts),deposits,breaks:breaks(w,p),flow:p.flow,delivered:p.delivered||[0,0,0],gathering:{ticks:[0,1,2].map(r=>workTicks(p,r)),oil:oilRate(p),load:capacity(p)},finances:finances(p),market:marketView(w.market),locks,tick:w.tick,army:w.army.length,mine:stress?w.army.filter(a=>a.i===seat).length:0,win:w.win,dead:p.dead,speed,pause,era:p.era,stock:p.stock.map(Math.floor),used:p.used,cap:p.cap,pending:p.pending,tech:p.tech,power:p.power,refinery:p.refinery,god:!!p.god,chat:w.chat.slice(-6).map(({seat,text,t})=>[seat,text,t]),
  note:w.notes.filter(n=>w.tick-n.t<48&&(n.i===-1||n.i===seat)).at(-1)?.text||'',lost,drain,units,fx,correction,
  surveyPatch,shade:!stress||w.tick===0?b64(shade):'',fog:!stress||w.tick===0?b64(vis):'',reconnecting:online&&Date.now()-lastNet>3500})
}
async function api(op,extra={}){
 const r=await fetch('https://iron-tide-command.woodsycoral.chatgpt.site/api/fleet',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,name:nick,civ,key,revision:5,city:true,code:room?.code,...extra}),signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error('Lobby unavailable')
 const v=await r.json();if(v.error)throw Error(v.error);return v
}
async function sync(gen){
 let q=[],batch='',seq=0,seen=new Set()
 while(gen===generation&&online&&w.win===-1){
  if(!q.length){q=queue.splice(0,5);batch=randomUUID()}
  try{
   const v=await api('sync',{q,batch,after:seq})
   if(gen!==generation)return
   lastNet=Date.now();q=[]
   let rewind=false
   for(const item of v.orders){
    seq=item.seq;let id=item.seat+'#'+item.nonce;if(seen.has(id))continue;seen.add(id)
    const at=Math.max(0,Math.floor((item.stamp-room.start)/100))
    const c=JSON.parse(item.data)
    history.push({at,seat:item.seat,c})
    if(at<w.tick||replay&&at<replay.view.tick){
     replay??={view:w,changed:Infinity}
     // Chat changes no entity IDs. Other orders can change the order
     // in which new IDs are assigned, starting with this tick.
     if(c.kind!=='chat')replay.changed=Math.min(replay.changed,at)
     if(at<w.tick)rewind=true
    }
   }
   if(rewind){w=new World(room);next=0;replay.stable=undefined}
   if(v.orders.length===256)continue
   target=Math.max(target,Math.floor((v.clock-room.start)/100))
  }catch{await new Promise(r=>setTimeout(r,850))}
  await new Promise(r=>setTimeout(r,queue.length?5:135))
 }
}
async function handle(m){
 if(m.op==='reuse-fog'){
  reuseFog=true
  reuseUnits=m.unitTails===true
  lastFog=null
  return
 }
 if(m.op==='resign'&&online){
  api('sync',{q:[{kind:'giveup',ids:[],x:0,y:0,target:0,what:''}],batch:randomUUID(),after:0}).catch(()=>{})
  return
 }
 if(m.op==='reset'){
  if(room?.code&&!online)api('leave').catch(()=>{})
  generation++;w=room=replay=null;online=false;return
 }
 if(m.op==='solo'){
  generation++
  const count=m.stress?4:m.front?2:Math.max(2,Math.min(MAX_SEATS,m.count|0))
  const players=Array.from({length:count},(_,i)=>{
   const seat=Array.isArray(m.seats)?m.seats[i]:null
   const c=m.stress?1:Number.isInteger(seat?.civ)?seat.civ%nations.length:(m.civ+i)%nations.length
   const color=Number.isInteger(seat?.color)?seat.color%colors.length:i%colors.length
   // Team 0 is free for all. Benchmarks and Frontline stay free for all.
   const team=m.stress||m.front?0:Math.max(0,Math.min(MAX_TEAMS,seat?.team|0))
   return {name:i?nations[c][0]:m.name,civ:c,color,team,bot:i>0&&!m.stress}
  })
  // Benchmarks and scripted scenarios keep their fixed maps and rules.
  const custom=!m.stress&&!m.front
  start({front:m.front,seed:m.city||m.stress||m.front?24129:Math.floor(Math.random()*0x7fffffff),map:m.front||m.stress?0:m.map,players,city:m.city,conquest:m.conquest||m.front,stress:m.stress,peace:m.level===0,hard:m.level===2,
   ...custom?{size:m.size,resources:m.resources,era:m.era,pop:m.pop,victory:m.victory,minutes:m.minutes,reveal:m.reveal,speed:m.speed,god:!!m.god}:{}},0,m.stress,true)
 }else if(m.op==='preview'){
  // Setup screen map preview: terrain only, no units or resources.
  const count=Math.max(2,Math.min(MAX_SEATS,m.count|0||2))
  const room={map:m.map|0,size:m.size??2,seed:1,players:Array.from({length:count},(_,i)=>({team:Array.isArray(m.teams)?m.teams[i]|0:0}))}
  const bases=startPoints(room,basepoints,N/2)
  const plan=desert(room.map)?desertPlan(room,bases,N/2):null
  const tiles=new Uint8Array(N*N)
  for(let j=0;j<N*N;j++)tiles[j]=Math.max(0,Math.min(255,128+terrainAt(room,j%N+.5,(j/N|0)+.5,N/2,bases,plan)*15))
  send({preview:b64(tiles),biome:biomes[room.map]||'temperate',map:room.map,size:room.size,bases})
 }else if(m.op==='room'){
  let gen=generation
  nick=m.name;civ=m.civ
  try{
   const opts={...m.args}
   if(m.action==='create'){
    const tag=mapTags[opts.map]||''
    opts.cap=Math.max(2,Math.min(MAX_SEATS,opts.cap|0||2))
    // Team Islands is always north against south.
    const teams=opts.map===TEAM_ISLANDS?[]:Array.isArray(opts.teams)?opts.teams.slice(0,opts.cap).map(t=>Math.max(0,Math.min(MAX_TEAMS,t|0))):[]
    while(teams.length&&teams.length<opts.cap)teams.push(0)
    opts.title=protocol+(opts.conquest?'C':'S')+tag+(teams.some(t=>t)?'.'+teams.join(''):'')+' '+opts.title
    delete opts.teams
    if(tag)opts.map=0
    delete opts.conquest
   }
   if(m.action==='join'){
    const peek=await api('peek',{code:opts.code})
    if(!peek.room)throw Error('Room unavailable.')
    if(!compatible(peek.room))throw Error(mismatch)
   }
   const v=await api(m.action,opts)
   if(v.rooms)v.rooms=v.rooms.filter(compatible).map(decode)
   if(v.room&&!compatible(v.room))throw Error(mismatch)
   if(v.room)v.room=decode(v.room)
   if(gen!==generation)return
   if(v.room){room=v.room;seat=v.seat;if(room.start){start(room,seat);return}}
   send({lobby:v})
  }catch(e){if(gen===generation)send({error:e.message})}
 }else if(w){
  // Input feedback must refer to the same world the player can see.
  const view=replay?.view??w
  if(m.op==='inspect'&&Number.isInteger(m.id)){
   survey=m.id
   if(!survey)return // Closing the panel needs no extra simulation snapshot.
  }
  if(m.op==='check'){send(placement.check(m));return}
  if(m.op==='command'){
   if(m.mark)send({mark:m.mark,slots:view.markers(seat,m.data)})
   if(online){queue.push(m.data);return}
   w.command(seat,m.data);w.recount()
  }
  if(!online&&m.op==='speed'){speed=m.speed;pause=m.pause}
  snapshot()
 }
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
let half=0
setInterval(()=>{
 if(!w||pause||w.win!==-1)return
 half^=1
 if(speed===1&&half)return
 let times=online?Math.min(50,Math.max(target-w.tick,0)):1
 for(let t=0;t<times&&w.win===-1;t++){
  if(replay&&w.tick===replay.changed)replay.stable=w.last
  while(next<history.length&&history[next].at<=w.tick){
   const c=history[next++];w.command(c.seat,c.c)
  }
  w.step()
 }
 snapshot()
},50)
