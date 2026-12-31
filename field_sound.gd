extends RefCounted
const National=preload("res://national.gd")

# One camera mix per local player. Never use the simulation's random stream.
# Each entry is a minimum interval in milliseconds and a level in dB.
const MIX={
 "hammer":[510,-14],
 "select":[85,-24],"order":[90,-23],"build":[900,-16],"ready":[720,-17],
 "danger":[2200,-21],"alarm":[5500,-19],"ping":[400,-15],"nuclear":[3500,-7],
 "rifle":[132,-15],"mg":[300,-18],"sniper":[350,-14],"chain":[435,-17],
 "tank":[235,-13],"howitzer":[480,-12],"mortar":[340,-15],"torpedo":[600,-14],
 "launch":[390,-18],"blast":[263,-14],"crash":[850,-14],"jet":[7000,-23],"rotor":[0,-24]}
const TAKES={"hammer":["mallet","nail"],"rifle":["rifle","burst","rifle2"],"tank":["tank","tank2"],"blast":["blast","blast2"]}
const PRIORITY={"hammer":-1,"howitzer":4,"crash":4,"tank":3,"launch":3,"blast":2,"torpedo":2,"sniper":1}
const FIELD=10
const BUS="Field effects"
var bank={}
var voices=[]
var notices=[]
var pending={}
var last_heard={}
var next={}
var take={}
var rng=RandomNumberGenerator.new()
var scan=0
var rotor
var rotor_goal=-80.
var rotor_x=0.
var duck_until=0
var enabled=DisplayServer.get_name()!="headless"

# Short tool impacts: a sharp noisy strike, a wooden body and a quiet
# metallic ring. Build two mono clips once, independently of match RNG.
static func hammer_clip(nail):
 var sample=AudioStreamWAV.new()
 sample.format=AudioStreamWAV.FORMAT_16_BITS
 sample.mix_rate=22050
 var noise=RandomNumberGenerator.new()
 noise.seed=7351 if nail else 1913
 var frames=roundi(sample.mix_rate*.22)
 var pcm=PackedByteArray()
 pcm.resize(frames*2)
 var body=215. if nail else 148.
 var ring=2570. if nail else 1740.
 for i in frames:
  var t=float(i)/sample.mix_rate
  var hit=noise.randf_range(-.43,.43)*exp(-260.*t)
  var wood=(.35*sin(TAU*body*t)+.19*sin(TAU*body*2.61*t))*exp(-61.*t)
  var steel=(sin(TAU*ring*t)+.48*sin(TAU*ring*1.69*t))*exp(-25.*t)
  var level=hit+wood+steel*(.22 if nail else .095)
  var envelope=minf(1.,t*3200.)*minf(1.,(frames-1-i)/180.)
  pcm.encode_s16(2*i,roundi(level*envelope*24000.))
 sample.data=pcm
 return sample

func load_bank():
 for key in MIX:
  for id in TAKES.get(key,[key]):
   if bank.has(id):continue
   if key=="hammer":
    bank[id]=hammer_clip(id=="nail")
    continue
   var file="res://data/sfx_"+id+".bin"
   var clip=AudioStreamOggVorbis.load_from_buffer(FileAccess.get_file_as_bytes(file))
   if clip:
    clip.loop=id=="rotor"
    bank[id]=clip

func reset():
 for v in voices+notices:v.stop()
 if rotor:rotor.stop()
 pending.clear()
 last_heard.clear()
 next.clear()
 take.clear()
 scan=0
 rotor_goal=-80.
 duck_until=0

func create_voice(g):
 if AudioServer.get_bus_index(BUS)<0:
  AudioServer.add_bus()
  var bus=AudioServer.bus_count-1
  AudioServer.set_bus_name(bus,BUS)
  var limit=AudioEffectHardLimiter.new()
  limit.pre_gain_db=4.
  limit.ceiling_db=-1.5
  AudioServer.add_bus_effect(bus,limit)
 var v=AudioStreamPlayer2D.new()
 v.max_distance=100000.
 v.bus=BUS
 g.add_child(v)
 return v

func available(g,pool,cap):
 for v in pool:
  if not v.playing:return v
 if pool.size()>=cap:return null
 var v=create_voice(g)
 pool.append(v)
 return v

func play(g,key,location=null,pitch=1.,gain=0.):
 if not enabled or not g.sound or not MIX.has(key):return
 var now=Time.get_ticks_msec()
 if now<next.get(key,0):return
 if bank.is_empty():load_bank()
 var local=location!=null
 var at=g.size*.5
 if local:
  var offset=(g.screen(location)-at)/g.size
  if offset.abs().x>.77 or offset.abs().y>.79:return
  at.x+=clampf(offset.x,-.41,.41)*g.size.x
  gain-=offset.length_squared()*27.
  if now<duck_until:gain-=5.
  pitch*=rng.randf_range(.976,1.024)
 var v=available(g,voices,FIELD) if local else available(g,notices,5)
 if not v:
  if local or key not in ["nuclear","alarm","danger","ping"]:return
  v=notices[0]
  for other in notices:
   if other.volume_db<v.volume_db:v=other
 var ids=TAKES.get(key,[key])
 var index=take.get(key,0)
 if not bank.has(ids[index]):return
 take[key]=(index+1)%ids.size()
 next[key]=now+MIX[key][0]
 if key in ["nuclear","alarm","danger","ping"]:duck_until=now+(1400 if key=="nuclear" else 380)
 v.position=at
 v.stream=bank[ids[index]]
 v.volume_db=MIX[key][1]+gain
 v.pitch_scale=clampf(pitch,.94,1.06)
 v.play()

# Match the projectile the player actually sees, including aircraft that
# alternate between their gun and missile mounts.
static func weapon(k,air=false,tick=0):
 if National.SOUNDS.has(k):return National.SOUNDS[k]
 match k:
  "mg":return "mg"
  "sniper":return "sniper"
  "mortar":return "mortar"
  "sub":return "torpedo"
  "tank","lightTank","heavyTank","superTank","destroyer","atGun":return "tank"
  "arty","superArty":return "howitzer"
  "battleship","ship","cruiser","coastal","frigate","corvette":return "launch" if air else "howitzer"
  "bradley","lav","aa","flak","humvee","boat","fort":return "chain"
  "apache":return "launch" if air or tick%2==0 else "chain"
  "cas":return "chain" if tick%3 else "launch"
  "carrier":return "launch" if air and tick%2==0 else "chain"
  "rocket","sam","samSite","manpad","mlrs","missileSub","fighter","jet","strikeDrone":return "launch"
  "flamer","flameTank","bomber","heavyBomber":return ""
 return "rifle"

func combat(g,f):
 if not enabled or not g.sound or f.get("melee",false) or f.get("bomb",false):return
 if f.get("nuclear",false):
  play(g,"nuclear")
  return
 var key
 if f.get("boom",false):
  if f.k=="worker" or g.db.types[f.k].get("category","")=="Infantry":return
  key="crash" if f.get("b",false) else "blast"
 elif f.get("impact",false):key="blast"
 else:key=weapon(f.k,f.get("toAir",false),int(f.t))
 offer(g,key,Vector2(f.x,f.y))

# One representative per weapon family, independent of unit iteration order.
func offer(g,key,where):
 var now=Time.get_ticks_msec()
 if not key or now<next.get(key,0):return
 var d=g.screen(where)/g.size-Vector2(.5,.5)
 if key=="hammer" and (absf(d.x)>.5 or absf(d.y)>.5):return
 if absf(d.x)>.77 or absf(d.y)>.79:return
 # Let less prominent weapons through between heavy volleys.
 var recent=maxf(0.,1.-(now-last_heard.get(key,-2000))/1550.)
 var score=PRIORITY.get(key,0)-d.length_squared()*12.-recent*7.
 if not pending.has(key) or score>pending[key][0]:pending[key]=[score,where]

func finish_frame(g,dt):
 if not enabled or not g.sound:return
 var now=Time.get_ticks_msec()
 if now>=scan:
  scan=now+180
  rotor_goal=-80.
  if not g.state.pause and g.state.win==-1:
   for u in g.units_in_view:
    if u[13]:continue
    # The visible work pose, not a queued assignment or an unseen site.
    # One nearby crew represents all construction, even along a long wall.
    if u[1] in ["worker","engineer"] and u[11]==2 and u[15]=="build":
     offer(g,"hammer",Vector2(u[3],u[4]))
    elif u[1] in ["apache","lift","harrier"]:
     var d=g.screen(Vector2(u[3],u[4]))/g.size-Vector2(.5,.5)
     var level=MIX.rotor[1]-d.length_squared()*34.
     if level>rotor_goal and d.length_squared()<.58:
      rotor_goal=level
      rotor_x=g.size.x*(.5+clampf(d.x,-.4,.4))
    elif u[1] in ["fighter","jet","cas","bomber","heavyBomber","airlift","awacs"] or u[1] in National.PLANES:
     offer(g,"jet",Vector2(u[3],u[4]))
 if rotor_goal> -80. and (not rotor or not rotor.playing):
  if bank.is_empty():load_bank()
  if not rotor:rotor=create_voice(g)
  rotor.position=Vector2(rotor_x,g.size.y*.5)
  rotor.volume_db=-65.
  rotor.stream=bank.rotor
  rotor.play()
 if rotor and rotor.playing:
  rotor.volume_db=lerpf(rotor.volume_db,rotor_goal-(5. if now<duck_until else 0.),1.-exp(-dt*4.))
  rotor.position.x=lerpf(rotor.position.x,rotor_x,1.-exp(-dt*6.))
  if rotor.volume_db< -65. and rotor_goal<= -80.:rotor.stop()
 if not pending:return
 var keys=pending.keys()
 keys.sort_custom(func(a,b):return pending[a][0]>pending[b][0])
 # Keep only the highest priority onsets. Never hold a stale shot
 # until a voice opens.
 var busy=0
 for v in voices:
  if v.playing:busy+=1
 var count=mini(3,FIELD-busy)
 for i in mini(count,keys.size()):
  var key=keys[i]
  last_heard[key]=now
  play(g,key,pending[key][1],1.,-minf(5.,(busy+i)*.58))
 pending.clear()
