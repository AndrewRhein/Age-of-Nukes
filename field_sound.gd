extends RefCounted

# Mono Vorbis clips are loaded once. UI and field cues share a bounded mixer,
# with the last four voices reserved for news and player feedback.
const DELAY={"order":85,"build":900,"ready":700,"danger":2200,"alarm":4000,"ping":420,
 "tank":220,"rifle":150,"launch":360,"blast":275,"crash":660,"jet":5200,"rotor":4100}
const LEVEL={"order":-13,"build":-12,"ready":-14,"danger":-18,"alarm":-13,"ping":-15,
 "tank":-11,"rifle":-16,"launch":-14,"blast":-12,"crash":-11,"jet":-19,"rotor":-21}
var bank={}
var voices=[]
var next={}
var scan=0

func load_bank():
 for key in DELAY:
  var file="res://data/sfx_"+key+".bin"
  if FileAccess.file_exists(file):
   var clip=AudioStreamOggVorbis.load_from_buffer(FileAccess.get_file_as_bytes(file))
   if clip:bank[key]=clip

func reset():
 for v in voices:v.stop()
 next.clear()
 scan=0

func play(g,key,location=null,pitch=1.,gain=0.):
 if not g.sound or DisplayServer.get_name()=="headless":return
 var now=Time.get_ticks_msec()
 if now<next.get(key,0):return
 if bank.is_empty():load_bank()
 if not bank.has(key):return
 var at=g.size*.5
 if location!=null:
  var offset=(g.screen(location)-at)/g.size
  if absf(offset.x)>.82 or absf(offset.y)>.85:return
  at+=Vector2(clampf(offset.x,-.46,.46)*g.size.x,0.)
  gain-=offset.length()*10.
  pitch*=randf_range(.92,1.07)
 var player
 for i in (12 if location==null else 8):
  if i==voices.size():
   var v=AudioStreamPlayer2D.new()
   v.max_distance=10000
   g.add_child(v)
   voices.append(v)
  if not voices[i].playing:
   player=voices[i]
   break
 if not player:return
 next[key]=now+DELAY[key]
 player.position=at
 player.stream=bank[key]
 player.volume_db=LEVEL[key]+gain
 player.pitch_scale=pitch
 player.play()

func combat(g,f):
 if not g.sound or f.get("melee",false):return
 if f.get("nuclear",false):
  play(g,"blast",null,.52,4.)
  return
 var key="rifle"
 if f.get("boom",false):
  if f.k=="worker" or g.db.types[f.k].get("category","")=="Infantry":return
  key="crash" if f.get("b",false) else "blast"
 elif f.get("impact",false):key="blast"
 elif f.get("bomb",false):return
 elif f.k in ["rocket","sam","samSite","manpad","mlrs","missileSub","apache","fighter","jet","strikeDrone"]:key="launch"
 elif f.k in ["lightTank","heavyTank","tank","superTank","atGun","arty","superArty","mortar","ship","frigate","cruiser","battleship","coastal","destroyer"]:key="tank"
 if Time.get_ticks_msec()>=next.get(key,0):play(g,key,Vector2(f.x,f.y),.82 if f.k in ["arty","superArty","battleship"] else 1.)

func aircraft(g):
 var now=Time.get_ticks_msec()
 if not g.sound or now<scan or g.state.pause or g.state.win!=-1 or DisplayServer.get_name()=="headless":return
 scan=now+450
 if now<next.get("jet",0) and now<next.get("rotor",0):return
 for u in g.units_in_view:
  if u[13]:continue
  if u[1] in ["apache","lift"]:play(g,"rotor",Vector2(u[3],u[4]))
  elif u[1] in ["fighter","jet","cas","bomber","heavyBomber","airlift","awacs"]:play(g,"jet",Vector2(u[3],u[4]))
  if now<next.get("jet",0) and now<next.get("rotor",0):break
