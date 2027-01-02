extends RefCounted

# One camera mix per local player. Never use the simulation's random stream.
# Each entry is a minimum interval in milliseconds and a level in dB.
const MIX={
 "hammer":[360,-14],
 "select":[85,-24],"order":[90,-23],"build":[900,-16],"ready":[720,-17],
 "danger":[2200,-21],"alarm":[5500,-19],"ping":[400,-15],"nuclear":[3500,-7],
 "rifle":[132,-15],"mg":[300,-18],"sniper":[350,-14],"chain":[435,-17],
 "tank":[235,-13],"howitzer":[480,-12],"mortar":[340,-15],"torpedo":[600,-14],
 "launch":[390,-18],"blast":[263,-14],"crash":[850,-14],"jet":[7000,-23],"rotor":[0,-24]}
const TAKES={"hammer":["mallet","nail","timber_tap","wood_knock","fasten_light","fasten_heavy"],"rifle":["rifle","burst","rifle2"],"tank":["tank","tank2"],"blast":["blast","blast2"]}
# Original construction-only impacts. Seed, duration, wood/body resonance,
# damping, metal resonance, metal fraction, contact noise, and light bounce.
# No external recording and no simulation random stream are used.
const HAMMER_MATERIAL={
 "mallet":[1913,.225,142.,45.,1717.,.10,.68,.016,.09],
 "nail":[7351,.205,211.,59.,2671.,.24,.80,.009,.12],
 "timber_tap":[8519,.18,185.,72.,1931.,.055,.62,.011,.07],
 "wood_knock":[9377,.25,116.,37.,1433.,.075,.74,.019,.16],
 "fasten_light":[2641,.19,239.,64.,3169.,.28,.78,.008,.07],
 "fasten_heavy":[5179,.235,171.,49.,2183.,.19,.85,.014,.14]}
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
# Keep the new construction timing/shuffle stream isolated from every
# existing cue's ordinary pitch-variation stream.
var hammer_rng=RandomNumberGenerator.new()
var scan=0
var hammer_crew=0
var hammer_order=[]
var rotor
var rotor_goal=-80.
var rotor_x=0.
var duck_until=0
var enabled=DisplayServer.get_name()!="headless"

# Short hand-tool Foley: filtered contact noise, several inharmonic wood
# and metal resonances, plus a quiet rebounding contact. Generate these six
# tiny mono clips once at audio rate. The varying attack/body/decay avoids
# two repeated pitched taps without needing an imported sound recording.
static func hammer_impact(id):
 var spec=HAMMER_MATERIAL[id]
 var sample=AudioStreamWAV.new()
 sample.format=AudioStreamWAV.FORMAT_16_BITS
 sample.mix_rate=44100
 var noise=RandomNumberGenerator.new()
 noise.seed=int(spec[0])
 var frames=roundi(sample.mix_rate*spec[1])
 var raw=PackedFloat32Array();raw.resize(frames)
 var low=0.
 var peak=0.
 var body=float(spec[2]);var damping=float(spec[3]);var ring=float(spec[4])
 var metal=float(spec[5]);var touch=float(spec[6]);var delay=float(spec[7]);var bounce=float(spec[8])
 for i in frames:
  var t=float(i)/sample.mix_rate
  var white=noise.randf_range(-1.,1.)
  low=lerpf(low,white,.14)
  var high=white-low
  var contact=(.66*high+.34*low)*exp(-280.*t)+.18*low*exp(-84.*t)
  var wood=(.48*sin(TAU*body*t)+.23*sin(TAU*body*1.79*t)*exp(-24.*t)+.14*sin(TAU*body*3.07*t)*exp(-55.*t)+.07*sin(TAU*body*5.83*t)*exp(-96.*t))*exp(-damping*t)
  var steel=.55*sin(TAU*ring*t)*exp(-52.*t)+.28*sin(TAU*ring*1.41*t)*exp(-94.*t)+.17*sin(TAU*ring*2.17*t)*exp(-135.*t)
  var rebound=0.
  if t>delay:
   var b=t-delay
   rebound=(.45*high*exp(-285.*b)+.55*sin(TAU*body*1.41*b)*exp(-180.*b))*bounce*minf(1.,b*5000.)
  var envelope=minf(1.,t*5000.)*minf(1.,(frames-1-i)/(sample.mix_rate*.012))
  raw[i]=(contact*touch+wood+steel*metal+rebound)*envelope
  peak=maxf(peak,absf(raw[i]))
 var pcm=PackedByteArray();pcm.resize(frames*2)
 # Match onset levels and leave ample headroom for the normal field limiter.
 # No sustained normalization, compression or extra volume on other cues.
 var gain=.69/maxf(peak,.001)
 for i in frames:pcm.encode_s16(i*2,roundi(raw[i]*gain*32767.))
 sample.data=pcm
 return sample

# Use the checked-in original PCM, baked from the generator above, so the
# first click/build never waits for six procedural clips. The existing
# desktop data/*.bin export filter packs these tiny assets. A missing or
# malformed source asset still has a safe original generator fallback.
static func hammer_sample(id):
 var file="res://data/hammer_"+id+".bin"
 if FileAccess.file_exists(file):
  var pcm=FileAccess.get_file_as_bytes(file)
  if pcm.size()==roundi(44100*HAMMER_MATERIAL[id][1])*2 and pcm.decode_s16(0)==0 and pcm.decode_s16(pcm.size()-2)==0:
   var sample=AudioStreamWAV.new()
   sample.format=AudioStreamWAV.FORMAT_16_BITS
   sample.mix_rate=44100
   sample.data=pcm
   return sample
 return hammer_impact(id)

# Keep the two original material names available to existing tooling.
static func hammer_clip(nail):return hammer_sample("nail" if nail else "mallet")

# Construction remains a single representative camera cue. Larger nearby
# crews give a little more activity, never one AudioPlayer per builder.
static func hammer_gain(crew):return minf(2.,log(float(maxi(1,crew)))/log(2.)*.65)
func hammer_delay(crew):return maxi(MIX.hammer[0],hammer_rng.randi_range(440,740)-mini(100,maxi(0,crew-1)*16))
func reshuffle_hammers(previous):
 hammer_order=TAKES.hammer.duplicate()
 for i in range(hammer_order.size()-1,0,-1):
  var j=hammer_rng.randi_range(0,i)
  var saved=hammer_order[i]
  hammer_order[i]=hammer_order[j];hammer_order[j]=saved
 if hammer_order[0]==previous:
  var saved=hammer_order[0]
  hammer_order[0]=hammer_order[1];hammer_order[1]=saved

func load_bank():
 for key in MIX:
  for id in TAKES.get(key,[key]):
   if bank.has(id):continue
   if key=="hammer":
    bank[id]=hammer_sample(id)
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
 hammer_order.clear()
 hammer_crew=0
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
 if key=="hammer":
  if hammer_order.is_empty():hammer_order=ids.duplicate()
  ids=hammer_order
 var index=take.get(key,0)
 var id=ids[index]
 if not bank.has(id):return
 take[key]=(index+1)%ids.size()
 if key=="hammer":
  if take[key]==0:reshuffle_hammers(id)
  gain+=hammer_gain(hammer_crew)
  next[key]=now+hammer_delay(hammer_crew)
 else:next[key]=now+MIX[key][0]
 if key in ["nuclear","alarm","danger","ping"]:duck_until=now+(1400 if key=="nuclear" else 380)
 v.position=at
 v.stream=bank[id]
 v.volume_db=MIX[key][1]+gain
 v.pitch_scale=clampf(pitch,.94,1.06)
 v.play()

# Match the projectile the player actually sees, including aircraft that
# alternate between their gun and missile mounts.
static func weapon(k,air=false,tick=0):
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
 if key=="hammer":
  if absf(d.x)>.5 or absf(d.y)>.5:return
  hammer_crew+=1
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
  hammer_crew=0
  rotor_goal=-80.
  if not g.state.pause and g.state.win==-1:
   for u in g.units_in_view:
    if u[13]:continue
    # The visible work pose, not a queued assignment or an unseen site.
    # One nearby crew represents all construction, even along a long wall.
    if u[1] in ["worker","engineer"] and u[11]==2 and u[15]=="build":
     offer(g,"hammer",Vector2(u[3],u[4]))
    elif u[1] in ["apache","lift"]:
     var d=g.screen(Vector2(u[3],u[4]))/g.size-Vector2(.5,.5)
     var level=MIX.rotor[1]-d.length_squared()*34.
     if level>rotor_goal and d.length_squared()<.58:
      rotor_goal=level
      rotor_x=g.size.x*(.5+clampf(d.x,-.4,.4))
    elif u[1] in ["fighter","jet","cas","bomber","heavyBomber","airlift","awacs"]:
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
