extends RefCounted
const ImpactPaint=preload("res://impact_paint.gd")
# Battlefield rounds, trails, muzzle blasts and explosions as real objects in
# the 3D field, lit and depth-sorted with the units that fire them. Direct hits
# stay immediate in the simulation; indirect fire uses the launch event's
# flight time and a separate, sight-filtered impact event.
#
# Three cheap layers carry everything:
#  - pooled MeshInstance3D bodies baked from vehicle-models/projectiles, with the
#    unit armor material, so a round is shaded like the gun it left. "slug" is the
#    small body inside a tracer; "body" is one full-size round per trigger pull;
#  - one alpha-blended MultiMesh of smoke puffs and painted explosion cells;
#  - one additive MultiMesh of glows: muzzle stars, tracers and rocket flames.

# Weapon looks. speed is in tiles per second for direct fire. arc is the apex
# height as a share of the range; only indirect fire and climbing SAMs arc.
const LOOKS={
 "sabot":{"speed":42.,"arc":0.,"body":"dart","tracer":Color(1.,.55,.22),"tracer_len":1.5,"tracer_w":.11,"muzzle":"cannon","hit":"armor"},
 "naval":{"speed":40.,"arc":0.,"body":"naval","tracer":Color(1.,.7,.3),"tracer_len":1.3,"tracer_w":.12,"muzzle":"naval","hit":"shell"},
 "autocannon":{"speed":38.,"arc":0.,"slug":"slug","tracer":Color(1.,.62,.24),"tracer_len":.85,"tracer_w":.075,"muzzle":"small","hit":"sparks","gap":.07},
 "bullet":{"speed":34.,"arc":0.,"slug":"bullet","tracer":Color(1.,.86,.48),"tracer_len":.6,"tracer_w":.05,"muzzle":"tiny","hit":"dust","gap":.06},
 "rpg":{"speed":15.,"arc":0.,"body":"rpg","flame":.26,"trail":"thin","muzzle":"backblast","hit":"missile"},
 "agm":{"speed":21.,"arc":0.,"body":"missile","flame":.34,"trail":"thin","muzzle":"launch","hit":"missile"},
 "aam":{"speed":27.,"arc":0.,"body":"aam","flame":.36,"trail":"white","muzzle":"launch","hit":"air"},
 "sam":{"speed":20.,"arc":.1,"body":"sam","flame":.42,"trail":"white","muzzle":"launch","hit":"air"},
 "artillery":{"arc":.32,"body":"shell","trail":"wisp","muzzle":"howitzer","indirect":true},
 "mortar":{"arc":.62,"body":"mortar","muzzle":"mortar","indirect":true},
 "mlrs":{"arc":.2,"body":"rocket","flame":.5,"trail":"dense","muzzle":"salvo","indirect":true},
 "bomb":{"body":"bomb","indirect":true},
 "torpedo":{"speed":7.,"arc":0.,"body":"torpedo","trail":"wake","hit":"splash"},
 # The simulation sends a separate impact when the submarine missile hits.
 "breach":{"body":"slbm","flame":.8,"trail":"dense","muzzle":"breach"},
 # Flame streams: a quick burst of short, wide, slow glowing jets that
 # thicken and fade as they go, with soot where they land.
 "flame":{"speed":8.,"arc":.05,"tracer":Color(1.,.55,.15),"tracer_len":.5,"tracer_w":.17,"stream":.2,"muzzle":"flame","hit":"fire","trail":"soot","gap":.028},
 "flame_heavy":{"speed":9.,"arc":.04,"tracer":Color(1.,.52,.14),"tracer_len":.8,"tracer_w":.28,"stream":.34,"muzzle":"flame","hit":"fire","trail":"soot","gap":.024},
}
# Lengths the bodies are baked at. Keep them equal to `flying` in tools/kit.mjs.
const BODY_LENGTH={"dart":.36,"shell":.55,"naval":.55,"rocket":.82,"missile":.7,"aam":.7,"sam":.7,"rpg":.34,"bomb":.6,"mortar":.26,"torpedo":.7,"slbm":1.4}
# Every round is drawn in proportion to what fires it. Its length is this
# share of the launcher's length in tiles (a soldier counts 0.9), kept between
# a floor that stays readable at field zoom and a ceiling for big launchers:
# [share, shortest, longest].
const BODY_SIZE={"dart":[.1,.16,.3],"shell":[.1,.16,.32],"naval":[.1,.16,.32],"rocket":[.2,.24,.4],"missile":[.14,.2,.42],"aam":[.14,.2,.42],"sam":[.14,.2,.42],
 "rpg":[.38,.28,.36],"bomb":[.1,.22,.4],"mortar":[.29,.22,.28],"torpedo":[.1,.3,.5],"slbm":[.09,.4,.6]}

# Scale of a round's body, flame and trail for a launcher of this length.
static func round_scale(style,launcher):
 var key=LOOKS[style].get("body","")
 if key=="":return clampf(sqrt(launcher/2.),.7,1.15)
 var rule=BODY_SIZE[key]
 return clampf(float(rule[0])*launcher,float(rule[1]),float(rule[2]))/float(BODY_LENGTH[key])
# Rounds per trigger pull for automatic weapons.
const BURST={"mg":4,"bunker":4,"guard":3,"special":2,"hq":2,"fort":3,"bradley":3,"lav":2,"aa":4,"flak":4,
 "humvee":3,"boat":3,"carrier":5,"cas":6,"apache":4,"corvette":2,"flamer":7,"flameTank":9}

# The weapon a unit fires decides the round. Aircraft and ships switch to
# missiles against aircraft; attack helicopters alternate gun and Hellfire.
static func look(k,to_air=false,tick=0):
 if k=="flamer":return "flame"
 if k=="flameTank":return "flame_heavy"
 if k=="sub":return "torpedo"
 if k=="missileSub":return "breach"
 if k=="arty" or k=="superArty":return "artillery"
 if k=="mortar":return "mortar"
 if k=="mlrs":return "mlrs"
 if k=="bomber" or k=="heavyBomber":return "bomb"
 if k in ["tank","lightTank","heavyTank","superTank","destroyer","atGun"]:return "sabot"
 if k in ["sam","samSite","manpad"]:return "sam"
 if k in ["ship","frigate","cruiser","battleship","corvette","coastal"]:return "aam" if to_air else "naval"
 if k in ["fighter","jet"]:return "aam" if to_air else "agm"
 if k=="strikeDrone":return "agm"
 if k=="rocket":return "rpg"
 if k=="apache":return "aam" if to_air else ("agm" if int(tick)%2==0 else "autocannon")
 if k=="cas":return "autocannon" if int(tick)%3 else "agm"
 if k=="carrier":return "aam" if to_air and int(tick)%2==0 else "autocannon"
 if k in ["bradley","lav","aa","flak","humvee","boat","fort"]:return "autocannon"
 return "bullet"

static func indirect(style):
 return LOOKS[style].get("indirect",false)

# Seconds a round takes. Indirect fire passes the simulation's flight time.
static func duration(style,distance,sim_flight=0.):
 if sim_flight>0.:return sim_flight
 if style=="breach":return clampf(.6+distance*.04,.7,1.4)
 if style in ["artillery","mortar","mlrs"]:return clampf(.3+distance*.09,.5,1.3)
 if style=="bomb":return .8
 return clampf(distance/float(LOOKS[style].speed),.06,1.6)

static func apex(style,a:Vector3,b:Vector3):
 var arc=float(LOOKS[style].get("arc",0.))
 if arc<=0.:return 0.
 var d=Vector2(b.x-a.x,b.z-a.z).length()
 if style=="sam":return clampf(d*arc,.25,1.4)
 return clampf(d*arc,1.2 if style=="mortar" else .9,6.)

# Position along the flight. Direct fire is a straight line from the muzzle.
static func point(a:Vector3,b:Vector3,t:float,style,top=-1.):
 t=clampf(t,0.,1.)
 if top<0.:top=apex(style,a,b)
 if style=="bomb":
  # Bombs keep the aircraft's forward speed and accelerate downward.
  var q=a.lerp(b,t)
  q.y=a.y+(b.y-a.y)*t*t
  return q
 if style=="breach":
  # Clear the water vertically, pitch over, then descend on the target.
  var q=a.lerp(b,smoothstep(.08,1.,t))
  q.y=lerpf(a.y,b.y,t)+4.*t*(1.-t)*clampf(a.distance_to(b)*.29,1.8,4.6)
  return q
 var p=a.lerp(b,t)
 p.y+=4.*top*t*(1.-t)
 return p

# ---------------------------------------------------------------- runtime
var scene
var atlas
var mats
var root
var smoke
var glow
var bodies={}
var pool={}
var rounds=[]
var puffs=[]
var flashes=[]
var lights=[]
var nuke_center=Vector3.ZERO
var clock=0.
var fantasy=preload("res://fantasy_vfx.gd").new()
var debris=preload("res://debris.gd").new()
# Set by visuals.gd: open water under a point, and what a unit id is made of
# (0 flesh or unknown, 1 armor, 2 masonry).
var wet=Callable()
var plated=Callable()
var surge=preload("res://surge_visual.gd").new()
var cap_puffs=1800
var cap_glow=700
var rng=RandomNumberGenerator.new()

func _init(parent,effects_texture,team_materials,meshes,rounds_baked):
 scene=parent
 atlas=effects_texture
 mats=team_materials
 rng.seed=77
 for key in rounds_baked:
  bodies[key]=meshes[int(rounds_baked[key].mesh)]
 build_bodies()

func ensure():
 if root and is_instance_valid(root) and root.is_inside_tree():return
 root=Node3D.new()
 root.name="Rounds"
 scene.add_child(root)
 smoke=layer(preload("res://smoke.gdshader"),cap_puffs,5,true)
 glow=layer(preload("res://glow.gdshader"),cap_glow,6,false)
 debris.build(root)
 pool.clear()
 for r in rounds:r.node=null
 puff_slot=0

func layer(shader,count,priority,textured):
 var mm=MultiMesh.new()
 mm.transform_format=MultiMesh.TRANSFORM_3D
 mm.use_colors=true
 mm.use_custom_data=true
 mm.mesh=QuadMesh.new()
 mm.instance_count=count
 mm.visible_instance_count=0
 var node=MultiMeshInstance3D.new()
 node.multimesh=mm
 var mat=ShaderMaterial.new()
 mat.shader=shader
 if textured:mat.set_shader_parameter("atlas",atlas)
 mat.render_priority=priority
 node.material_override=mat
 node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 node.custom_aabb=AABB(Vector3(-100,-60,-100),Vector3(420,260,420))
 root.add_child(node)
 return node

# The scene owner frees every child on a new match; drop our handles too.
func clear():
 surge.clear()
 fantasy.clear()
 rounds.clear()
 tremor=0.
 jolt=Vector2.ZERO
 nuke_center=Vector3.ZERO
 puffs.clear()
 marks.clear()
 flashes.clear()
 lights.clear()
 pool.clear()
 root=null

# Fire one trigger pull. Bursts become several rounds a few frames apart.
# opts: seat, to_air, flight (seconds, indirect fire), born (clock seconds), tick
func fire(a:Vector3,b:Vector3,k,opts={}):
 ensure()
 var style=opts.get("style",look(k,opts.get("to_air",false),opts.get("tick",0)))
 var p=LOOKS[style]
 var born=float(opts.get("born",clock))
 var seat=int(opts.get("seat",0))
 if style=="torpedo":
  a.y=.03
  b.y=.03
 var count=1 if p.has("body") else int(BURST.get(k,1))
 var sc=round_scale(style,float(opts.get("launcher",1.)))
 var spread=clampf(a.distance_to(b)*.03,.05,.35)
 var made=[]
 for j in count:
  var end=b
  if j:end+=Vector3(rng.randf_range(-spread,spread),rng.randf_range(-.08,.12),rng.randf_range(-spread,spread))
  var flight=duration(style,a.distance_to(end),float(opts.get("flight",0.)))
  var r={"style":style,"k":k,"a":a,"b":end,"born":born+j*float(p.get("gap",.07)),"flight":flight,
   "top":apex(style,a,end),"seat":seat,"node":null,"body_key":"","scale":sc,
   "hit":p.has("hit"),"muzzle":j>0 and not p.has("body") and j%2==1,"air":opts.get("to_air",false),"to":int(opts.get("to",0)),"struck":int(opts.get("to",0)),"off":Vector3.ZERO}
  if j and opts.has("burst"):
   r.socket=opts.burst
   r.round_index=j
  # A direct round stays on its target, so it lands where the damage does.
  if r.to and locate.is_valid():
   var mark=locate.call(r.to)
   if mark!=null:r.off=end-mark
   else:r.to=0
  rounds.append(r)
  made.append(r)
 # A burst of tracers should not erase a bomb or shell midway through
 # its flight. Walk past protected rounds only once for the whole burst.
 var limit=120 if opts.get("stress",false) else 280
 var victim=0
 while rounds.size()>limit:
  while victim<rounds.size() and indirect(rounds[victim].style):victim+=1
  # If every slot holds indirect fire, retire the oldest as before.
  if victim==rounds.size():victim=0
  release(rounds[victim])
  rounds.remove_at(victim)
 return made

# Explosion where an indirect round, a bomb or the strategic strike lands.
func blast(at:Vector3,k,born=-1.):
 ensure()
 if born<0.:born=clock
 at.y=maxf(at.y,0.)
 var paint=ImpactPaint.for_event(k)
 match k:
  "silo":detonate(at,born)
  "mortar":boom(at,born,.75,paint)
  "mlrs":boom(at,born,1.,paint)
  "heavyBomber":boom(at,born,1.75,paint)
  "superArty","tyulpan":boom(at,born,1.5,paint)
  "dongfeng":boom(at,born,2.2,paint)
  "bomber":boom(at,born,1.55,paint)
  "missileSub":boom(at,born,1.25,paint,false)
  _:boom(at,born,1.15,paint)

# A confirmed strike arrives as one public event, visible to every seat. Throw
# up dust across the lethal radius along with the blast at its centre.
func detonate(at:Vector3,born,radius=16.):
 ensure()
 at.y=maxf(at.y,0.)
 nuke_center=at
 nuke(at,born)
 # Several strikes can land on one tick. Each has its own shockwave.
 for j in range(1,76):
  var r=sqrt(j/75.)*radius
  var spot=at+Vector3(r*sin(j*2.4),0.,r*cos(j*2.4))
  var delay=r*.045
  dust(spot,born+delay,rng.randf_range(1.6,2.6),rng.randf_range(3.,4.6),rng.randf_range(3.,5.),Color(.5,.43,.35,.72))
  if rng.randf()<.35:fire_puff(spot+Vector3(0,.5,0),Vector3(0,1.1,0),born+delay,rng.randf_range(1.6,2.8),.9,rng.randf_range(2.2,3.4),Color(.24,.21,.19,.8))

# Ground zero: a white flash, a rising fireball, a stem and a spreading cap,
# and a dust shockwave racing out across the field.
func nuke(at,born):
 # Firelight on the ground, then the flash itself.
 flash(at,born,1.9,46.,Color(1.,.55,.22,.85),5)
 flash(at,born+.5,4.5,26.,Color(1.,.34,.10,.55),5)
 flash(at+Vector3(0,3.,0),born,.8,42.,Color(1.,.95,.85,1.),0)
 flash(at+Vector3(0,3.,0),born,.45,26.,Color(1.,.9,.7,1.),2)
 mark(at,born,13.,Color(.07,.058,.048,.85),90.)
 ring(at,born+.05,5.,44.,2.6,Color(.80,.72,.60,.75))
 ring(at,born+.45,3.,32.,3.4,Color(.62,.53,.42,.65))
 # The fireball: overlapping rolls of fire that climb, dim and turn to smoke.
 var soot=Color(.30,.25,.22,.92)
 for j in 7:
  var dir=Vector3.RIGHT.rotated(Vector3.UP,TAU*j/6.)*(1. if j else 0.)
  puff(at+dir*1.9+Vector3(0,2.6+(j%2)*.8,0),dir*1.2+Vector3(0,3.6 if j else 4.6,0),born+.05+.03*j,4.6+(j%3)*.5,5.5,10.5 if j else 12.5,soot,.42,.25,-2)
 for j in 12:
  var h=j*1.05
  puff(at+Vector3(rng.randf_range(-.4,.4),h,rng.randf_range(-.4,.4)),Vector3(0,.8,0),born+.4+j*.08,rng.randf_range(9.,12.),2.4,4.6,Color(.46,.39,.33,.85),.5,.25)
 for j in 16:
  var dir=Vector3.RIGHT.rotated(Vector3.UP,TAU*j/16.+rng.randf()*.3)
  puff(at+Vector3(0,12.5+rng.randf_range(-1,1),0)+dir*rng.randf_range(1.,3.),dir*1.4+Vector3(0,.5,0),born+1.+rng.randf()*.4,rng.randf_range(10.,13.),5.,9.,Color(.4,.34,.3,.88),.4,.25)
 for j in 6:
  # The underside of the cap still glows as it rolls outward.
  var dir=Vector3.RIGHT.rotated(Vector3.UP,TAU*j/6.+.4)
  puff(at+dir*1.8+Vector3(0,11.4,0),dir*1.3+Vector3(0,.7,0),born+1.05+.06*j,5.6,4.6,8.,Color(.36,.30,.27,.9),.4,.22,-2)
 for j in 44:
  var dir=Vector3.RIGHT.rotated(Vector3.UP,TAU*j/44.+rng.randf()*.15)
  puff(at+Vector3(0,.6,0)+dir*2.,dir*rng.randf_range(10.,13.),born+.15,rng.randf_range(6.,8.),3.,7.5,Color(.64,.57,.47,.82),.8,.15)

# An explosion on the ground: a flash that lights the grass, a dust ring running
# out, fire that rolls up and cools into smoke, thrown earth, and burnt ground
# that stays for a while. `s` is its size in tiles, about.
const SCORCH=Color(.075,.062,.05,.78)
func boom(at,born,s,paint=ImpactPaint.CINDER,show_ring=true):
 var ground=at.y<1.2
 if ground and is_wet(at):
  splash(at,born,s,paint)
  return
 flash(at+Vector3(0,.35*s,0),born,.13,2.*s,paint.flash,paint.shape)
 flash(at,born,.55,5.2*s,Color(1.,.40,.10,.60),5)
 if s>=1.5:
  # The heaviest hits bleach the ground white, then leave it glowing.
  flash(at+Vector3(0,.5*s,0),born,.09,4.4*s,Color(1.,.94,.80,.9),0)
  flash(at,born+.1,1.5,3.4*s,Color(1.,.26,.05,.50),5)
 if ground:
  mark(at,born,1.5*s,SCORCH)
  # The submarine effect keeps the existing fire, smoke and dust without
  # the conspicuous decorative circle, which reads as a placeholder.
  if show_ring:
   # A thin skirt of dust outruns the slow ring.
   if s>=1.:ring(at,born,.5*s,4.5*s,.34,Color(paint.dust,.5))
   ring(at,born+.03,.7*s,3.3*s,.8,Color(paint.dust,.55))
  for j in 3:
   var dir=Vector3.RIGHT.rotated(Vector3.UP,TAU*j/3.+rng.randf()*1.6)
   puff(at+dir*.4*s+Vector3(0,.15*s,0),dir*2.6*s,born+.02*j,2.1+.5*j,.5*s,1.75*s,Color(paint.dust,.62),3.2,.12)
  # Earth goes up in a tall spray with the heavier clods thrown low and wide.
  toss(at+Vector3(0,.1,0),born,2.4,.15*s,3.6*sqrt(s),1.45,.42,Color(paint.debris,1.))
  toss(at+Vector3(0,.1,0),born,3.2,.22*s,3.4*sqrt(s),.85,.85,Color(.34,.26,.17).lerp(paint.debris,.4),0,9)
 toss(at+Vector3(0,.3*s,0),born,.75,.075*s,5.2*sqrt(s),.75,.9,Color(1.,.55,.16),1,10)
 # A white-hot heart burns out first. The fire rolls out of it, and only
 # then does the smoke take over.
 fire_puff(at+Vector3(0,.3*s,0),Vector3(0,.8*s,0),born,.5,.55*s,1.3*s,Color(.95,.44,.12))
 for j in 5:
  # The core goes straight up, the rest roll outward around it.
  var dir=Vector3.RIGHT.rotated(Vector3.UP,TAU*j/4.+rng.randf()*.9)*(1. if j else 0.)
  var up=2.1 if j==0 else rng.randf_range(.5,1.3)
  fire_puff(at+dir*.30*s+Vector3(0,(.28+.07*j)*s,0),(dir*1.15+Vector3(0,up,0))*s,born+.035*j,rng.randf_range(1.3,1.9)+(.9 if j==0 else 0.),.50*s,(2.0 if j==0 else 1.45)*s,paint.smoke)
 # The column that stays and leans with the wind.
 for j in 3:puff(at+Vector3(rng.randf_range(-.2,.2)*s,(.5+.55*j)*s,0),Vector3(.25,(.8+.4*j)*s,.1),born+.32+.2*j,3.6+.8*j,(.7+.15*j)*s,(2.+.5*j)*s,Color(paint.smoke,.80-.12*j),.8,.42)

# Armor bursting throws plate and hot metal; blast.gd paints its fire.
func scrap(at:Vector3,born):
 ensure()
 toss(at,born,2.6,.17,4.2,1.3,.6,Color(.17,.17,.16),0,11)
 toss(at,born,.7,.07,5.,.9,.8,Color(1.,.58,.18),1,12)

# Only the heaviest hits near the view rock the camera, and only a little.
# main.gd reads `jolt`; the camera's lens shifts, never its position.
const HEAVY=["bomber","heavyBomber","superArty","dongfeng","tyulpan"]
var tremor=0.
var jolt=Vector2.ZERO
var rocked=0.
func shake(amount):
 tremor=minf(1.,maxf(tremor,amount))

func settle():
 if tremor<=0.:return
 var dt=clampf(clock-rocked,0.,.1)
 rocked=clock
 tremor=maxf(0.,tremor-dt*(.45+tremor))
 jolt=Vector2(sin(clock*47.)+.5*sin(clock*71.),sin(clock*53.+1.)+.5*sin(clock*83.))*tremor*tremor*.5

func is_wet(at):
 return wet.is_valid() and wet.call(at.x,at.z)

func toss(at,born,life,size,speed,lift,spread,color,kind=0,count=14,lean=Vector2.ZERO):
 debris.throw(at,born,life,size,speed,lift,spread,color,kind,count,lean,rng.randf()*50.)

# A heavy round in water: a white column, spray falling back and foam.
func splash(at,born,s,paint):
 at.y=.03
 flash(at+Vector3(0,.2,0),born,.1,1.5*s,paint.flash,0)
 column(at,born,1.35+.25*s,.8*s,2.5*s)
 column(at+Vector3(.22*s,0,-.1*s),born+.06,1.1+.2*s,.95*s,1.7*s)
 toss(at+Vector3(0,.3*s,0),born+.03,2.2,.11*s,4.6*sqrt(s),1.35,.5,Color(.86,.95,1.),2)
 ring(at,born+.05,.5*s,3.4*s,1.3,Color(.88,.96,1.,.6))
 puff(at+Vector3(0,.2*s,0),Vector3(0,.3,0),born+.25,1.9,.8*s,2.3*s,Color(.86,.92,.96,.5),1.5,.1)

func column(at,born,life,width,height):
 puff(at,Vector3.ZERO,born,life,width,height,Color(.90,.96,1.,.92),1.,0.,-5)

# A hand-to-hand blow: one short arc of steel and a scuff of dust. Heavy
# tools ring off armor and chip masonry.
func strike(at:Vector3,dir:Vector3,born=-1.,hit=0):
 ensure()
 if born<0.:born=clock
 puff(at,Vector3.ZERO,born,.20,.50,.66,Color(1.,.98,.90,.85),1.,0.,-6)
 puff(Vector3(at.x,maxf(at.y-.3,.08),at.z),dir*.5+Vector3(0,.3,0),born+.05,.42,.1,.36,Color(.66,.58,.46,.5),2.,.15)
 if hit==1:toss(at,born+.05,.32,.035,2.4,.8,.8,Color(1.,.66,.25),1,6)
 elif hit==2:toss(at,born+.05,.9,.06,1.8,1.1,.7,Color(.5,.47,.42),0,5)

# A smaller burst where a round strikes armor, a wall or an aircraft.
func burst(at,born,s,smoke_tint=Color(.25,.23,.22,.7),lit=true):
 if lit:flash(at,born,.32,3.*s,Color(1.,.42,.12,.5),5)
 for j in 3:
  var dir=Vector3(rng.randf_range(-1,1),rng.randf_range(.3,1.4),rng.randf_range(-1,1))
  fire_puff(at+dir*.12*s,dir*1.1*s,born+.015*j,rng.randf_range(1.,1.6),.40*s,1.05*s,smoke_tint)

func fire_puff(at,vel,born,life,s0,s1,smoke_tint):
 puff(at,vel,born,life,s0,s1,Color(smoke_tint,maxf(.86,smoke_tint.a)),2.6,.5,-2)

func ring(at,born,s0,s1,life,color):
 puff(at,Vector3.ZERO,born,life,s0,s1,color,1.,0.,-3)

# Burnt earth. Close hits share one patch instead of piling up.
var marks=[]
func mark(at,born,s,color,life=26.):
 marks=marks.filter(func(m):return m[1]>born and m[1]-born<=life*2.)
 for m in marks:
  if Vector2(m[0].x-at.x,m[0].z-at.z).length()<.45*s:return
 marks.append([at,born+life*.5])
 if marks.size()>90:marks.pop_front()
 puff(at,Vector3.ZERO,born,life,s*1.35,s*1.6,color,1.,0.,-4)

# ---------------------------------------------------------- particles
# puff: [origin, velocity, born, life, size0, size1, color, cell, rotation, spin, drag, rise, seed]
# A negative rise means a ballistic fleck (debris) falling under gravity.
func puff(at:Vector3,vel:Vector3,born,life,s0,s1,color:Color,drag=1.2,rise=.35,cell_index=-1):
 add_puff([at,vel,float(born),float(life),s0,s1,color,cell_index,rng.randf()*TAU,rng.randf_range(-.6,.6),maxf(drag,.01),rise,rng.randf()*9.])

func cell(at,born,life,s0,s1,color,first,last):
 # Painted explosion frames from art/effects, played in place and crossfaded.
 var span=float(last-first+1)
 for j in range(first,last+1):
  var start=born+life*(j-first)/span
  add_puff([at,Vector3.ZERO,start,life/span*1.35,lerpf(s0,s1,(j-first)/span),lerpf(s0,s1,(j-first+1)/span),color,j,0.,0.,1.,.3,0.])

func dust(at,born,s0,s1,life,color):
 var dir=Vector3(rng.randf_range(-1,1),0,rng.randf_range(-1,1)).normalized()
 puff(at+Vector3(0,s0*.2,0),dir*1.4+Vector3(0,.4,0),born,life,s0,s1,color,2.2,.12)

# flash: [at, born, life, size, color, shape, axis, width, rotation]
# shapes: 0 soft glow, 1 streak along axis, 2 star, 3 flame along axis, 5 light on the ground
func flash(at,born,life,s,color,shape=0,axis=Vector3.ZERO,width=0.):
 flashes.append([at,float(born),float(life),s,color,shape,axis,width,rng.randf()*TAU])

# A glow for this frame only, for effects driven by an animation (the silo).
func light(at,s,color,shape=0,axis=Vector3.ZERO,width=0.):
 lights.append([at,s,color,shape,axis,width,0.])

func muzzle(r):
 var p=LOOKS[r.style]
 var a=r.a
 var dir=(point(r.a,r.b,.03,r.style,r.top)-a).normalized()
 if dir==Vector3.ZERO:dir=Vector3.RIGHT
 var side=dir.cross(Vector3.UP).normalized()
 if side==Vector3.ZERO:side=Vector3.RIGHT
 var born=r.born
 match p.get("muzzle",""):
  "cannon","naval":
   var s=1.3 if p.muzzle=="naval" else 1.
   flash(a+dir*.2*s,born,.09,1.5*s,Color(1.,.78,.42),2)
   flash(a+dir*.5*s,born,.07,.9*s,Color(1.,.62,.25),1,dir*1.1*s,.45*s)
   if p.muzzle=="cannon":
    flash(Vector3(a.x,0.,a.z)+dir*.5,born,.16,2.6,Color(1.,.66,.30,.45),5)
    ring(Vector3(a.x,0.,a.z)+dir*.35,born,.4,1.7,.55,Color(.66,.58,.45,.34))
   for j in 4:
    var v=dir*(2.6 if j<2 else .8)+side*(.5 if j<2 else 1.7)*(1. if j%2 else -1.)+Vector3(0,.25,0)
    puff(a+dir*.25,v*s,born,.8+.3*j,.3*s,1.05*s,Color(.74,.7,.62,.6),3.,.25)
  "small":
   flash(a+dir*.1,born,.05,.55,Color(1.,.75,.35),2)
  "flame":
   var s=float(p.stream)/.2
   flash(a+dir*.12*s,born,.09,.45*s,Color(1.,.62,.22),2)
  "tiny":
   flash(a+dir*.06,born,.04,.3,Color(1.,.82,.45),2)
  "backblast":
   flash(a+dir*.15,born,.07,.6,Color(1.,.7,.35),2)
   for j in 3:puff(a-dir*.25,-dir*(1.8+j)+Vector3(0,.3,0),born,.8,.2,.7,Color(.8,.77,.72,.65),3.,.2)
  "launch":
   var m=float(r.get("scale",1.))
   flash(a,born,.08,.7*m,Color(1.,.75,.4),0)
   for j in 3:puff(a-dir*.3*m,-dir*(.8+j*.6)*m+Vector3(rng.randf_range(-.4,.4),.2,rng.randf_range(-.4,.4))*m,born,1.1,.3*m,.9*m,Color(.86,.85,.83,.7),2.,.3)
  "howitzer":
   flash(a+dir*.35,born,.12,2.4,Color(1.,.78,.45),2)
   flash(a+dir*.6,born,.1,1.4,Color(1.,.6,.25),1,dir*1.8,.8)
   for j in 6:
    puff(a+dir*.4,dir*rng.randf_range(1.,3.)+side*rng.randf_range(-1.4,1.4)+Vector3(0,.5,0),born+j*.03,1.6+.25*j,.5,1.7,Color(.72,.68,.61,.66),2.2,.35)
   dust(Vector3(a.x,0.,a.z),born,.8,2.,1.6,Color(.6,.53,.42,.5))
   flash(Vector3(a.x,0.,a.z)+dir*.4,born,.2,4.2,Color(1.,.66,.30,.5),5)
   ring(Vector3(a.x,0.,a.z),born,.6,2.8,.7,Color(.64,.56,.44,.42))
  "mortar":
   flash(a,born,.07,.6,Color(1.,.75,.4),2)
   puff(a,Vector3(0,1.4,0),born,1.,.3,1.,Color(.76,.73,.67,.6),2.,.4)
  "salvo":
   var m=float(r.get("scale",1.))
   flash(a,born,.1,1.*m,Color(1.,.72,.35),0)
   for j in 3:puff(a-dir*.5*m,-dir*rng.randf_range(1.,2.5)*m+Vector3(rng.randf_range(-.6,.6),.4,rng.randf_range(-.6,.6))*m,born,1.8,.45*m,1.5*m,Color(.75,.73,.7,.7),1.8,.3)
  "breach":
   var m=float(r.get("scale",1.))
   cell(Vector3(a.x,.1,a.z),born,.8,.8*m,1.6*m,Color(1,1,1,.9),12,15)
   for j in 3:puff(Vector3(a.x,.2,a.z),Vector3(rng.randf_range(-1,1),.8,rng.randf_range(-1,1))*m,born,1.4,.5*m,1.5*m,Color(.9,.92,.95,.7),2.,.3)

func impact(r):
 var p=LOOKS[r.style]
 var at=r.b
 var born=r.born+r.flight
 var dir=(r.b-point(r.a,r.b,.97,r.style,r.top)).normalized()
 match p.get("hit",""):
  "armor":
   flash(at,born,.1,1.3,Color(1.,.85,.5),2)
   burst(at,born,.85)
   puff(at,Vector3(0,.8,0)-dir*.6,born+.12,2.,.4,1.3,Color(.25,.23,.22,.5),1.5,.4)
   toss(at,born,.45,.055,3.6,.8,.8,Color(1.,.62,.22),1,12,Vector2(-dir.x,-dir.z)*.5)
  "shell":
   flash(at,born,.12,1.6,Color(1.,.8,.45),2)
   burst(at+Vector3(0,.25,0),born,1.25,Color(.34,.30,.26,.75))
   if at.y<.6:
    if is_wet(at):column(at,born,1.1,.5,1.7)
    else:toss(at,born,1.8,.12,3.,1.2,.6,Color(.26,.21,.15),0,9)
    ring(at,born,.4,2.,.6,Color(.60,.53,.42,.5))
   dust(at,born,.5,1.5,1.9,Color(.55,.48,.38,.6))
  "sparks","dust":
   small_hit(r,at,born,dir,p.hit=="sparks")
  "missile":
   # Every missile and rocket bursts where it strikes: a flash, a small
   # fireball, a puff of smoke and flying debris, sized to the round.
   var m=clampf(float(r.get("scale",1.))*1.4,.6,1.3)
   flash(at,born,.12,1.5*m,Color(1.,.82,.5),2)
   burst(at+Vector3(0,.15*m,0),born,1.15*m)
   if at.y<.6:ring(at,born,.35*m,1.7*m,.5,Color(.60,.53,.42,.45))
   puff(at,Vector3(0,.9,0)-dir*.4,born+.1,1.6,.4*m,1.3*m,Color(.27,.25,.23,.62),1.4,.45)
   toss(at,born,.5,.06*m,3.8*m,.9,.8,Color(1.,.62,.22),1,10,Vector2(-dir.x,-dir.z)*.4)
  "air":
   flash(at,born,.12,1.4,Color(1.,.8,.45),0)
   burst(at,born,1.05,Color(.30,.28,.26,.7),false)
   puff(at,Vector3(.1,.3,.05),born+.12,1.4,.3,.9,Color(.3,.28,.26,.5),1.2,.2)
  "splash":
   cell(Vector3(at.x,.05,at.z),born,.9,.9,1.8,Color(1,1,1,.95),12,15)
  "fire":
   var s=float(p.stream)/.2
   flash(at,born,.12,.42*s,Color(1.,.45,.12),2)
   if rng.randf()<.45:puff(at,Vector3(rng.randf_range(-.2,.2),.7,rng.randf_range(-.2,.2)),born+.05,1.1,.12*s,.5*s,Color(.2,.18,.16,.5),1.4,.5)

# What a bullet or a small shell does depends on what it meets: sparks fly
# back off armor, masonry chips, and dirt or water kicks up.
func small_hit(r,at,born,dir,heavy):
 var on=plated.call(r.struck) if r.get("struck",0) and plated.is_valid() else 0
 var back=Vector2(-dir.x,-dir.z)*.7
 if on==1:
  flash(at,born,.05,.5 if heavy else .28,Color(1.,.82,.45),2)
  if heavy or rng.randf()<.5:toss(at,born,.3,.04 if heavy else .028,3. if heavy else 2.2,.8,.7,Color(1.,.64,.24),1,7 if heavy else 4,back)
  return
 if heavy:flash(at,born,.05,.45,Color(1.,.78,.4),2)
 if rng.randf()>.6:return
 var low=Vector3(at.x,maxf(at.y-.3,.08),at.z)
 if on==2:
  toss(at,born,.8,.05 if heavy else .035,1.8,.9,.6,Color(.55,.52,.47),0,4,back)
  puff(at,Vector3(0,.4,0),born,.55,.12,.42,Color(.70,.67,.61,.55),2.,.15)
 elif is_wet(at):column(Vector3(at.x,.03,at.z),born,.45,.16 if heavy else .1,.7 if heavy else .45)
 else:
  # A narrow spurt of earth, then a wisp that hangs where it landed.
  puff(low,Vector3(back.x*.4,2.1 if heavy else 1.5,back.y*.4),born,.42,.07,.26 if heavy else .18,Color(.58,.49,.36,.8),.01,-2.2)
  puff(low,Vector3(0,.45,0),born+.04,.6,.1,.45 if heavy else .32,Color(.66,.6,.5,.5),2.,.15)

# --------------------------------------------------------------- bodies
func release(r):
 if r.node and is_instance_valid(r.node):
  r.node.visible=false
  pool[r.body_key].append(r.node)
 r.node=null

func body_for(r):
 var key=LOOKS[r.style].get("body",LOOKS[r.style].get("slug",""))
 if key=="":return null
 if not pool.has(key):pool[key]=[]
 var node
 if pool[key]:node=pool[key].pop_back()
 else:
  node=MeshInstance3D.new()
  node.mesh=bodies[key]
  node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
  root.add_child(node)
 node.material_override=mats[clampi(r.seat,0,mats.size()-1)]
 node.visible=true
 r.body_key=key
 return node

static func aim(dir:Vector3):
 var x=dir.normalized()
 var up=Vector3.UP if absf(x.y)<.96 else Vector3.RIGHT
 var z=x.cross(up).normalized()
 return Basis(x,z.cross(x),z)

# Nose position and travel direction of a live round, for tests and tools.
func where(r,now=-1.):
 if now<0.:now=clock
 return pose_at(r,clampf((now-r.born)/r.flight,0.,1.))

func pose_at(r,t):
 var pos=point(r.a,r.b,t,r.style,r.top)
 var ahead=point(r.a,r.b,minf(1.,t+.02),r.style,r.top)
 var behind=point(r.a,r.b,maxf(0.,t-.02),r.style,r.top)
 var dir=ahead-behind
 if dir.length()<.0001:dir=r.b-r.a
 return [pos,dir.normalized()]

# ---------------------------------------------------------------- frame
# Confirmed/local presentation callers can request a purely decorative spell.
# Selection, payments and future gameplay abilities belong outside this API.
func play_fantasy(id:String,origin:Vector3,target:Vector3,born=-1.)->bool:
 ensure()
 return fantasy.play(id,origin,target,clock if born<0. else born)

func set_clock(now):
 clock=now

# Ground position of a unit by id, or null once it is out of sight.
var locate=Callable()
func advance(dt=0.):
 clock+=dt
 settle()
 if not (root and is_instance_valid(root) and root.is_inside_tree()):
  if rounds or puffs or flashes or lights or not fantasy.active.is_empty() or not surge.events.is_empty():ensure()
  else:return
 var glows=lights
 lights=[]
 for j in range(rounds.size()-1,-1,-1):
  var r=rounds[j]
  var age=clock-r.born
  if age<0.:
   if r.node:r.node.visible=false
   continue
  if r.has("socket"):
   var origin=r.socket.call(r.round_index)
   r.erase("socket")
   if origin!=null:
    r.a=origin
    r.muzzle=false
  if not r.muzzle:
   r.muzzle=true
   muzzle(r)
  if r.get("to",0):
   var mark=locate.call(r.to)
   if mark==null:r.to=0
   else:r.b=mark+r.off
  if age>=r.flight:
   if LOOKS[r.style].has("trail"):emit_trail(r,1.,pose_at(r,1.))
   if r.hit:impact(r)
   release(r)
   rounds.remove_at(j)
   continue
  draw_round(r,age,glows)
 for j in range(flashes.size()-1,-1,-1):
  var f=flashes[j]
  var age=clock-f[1]
  if age>f[2]:
   flashes.remove_at(j)
   continue
  if age<0.:continue
  var fade=1.-age/f[2]
  var c=f[4]
  glows.append([f[0],f[3]*(.75+.25*fade),Color(c.r,c.g,c.b,c.a*fade),f[5],f[6],f[7],f[8]])
 fantasy.advance(self,clock,root)
 surge.advance(self,clock,root)
 glows.append_array(lights)
 lights=[]
 write_glow(glows)
 write_smoke()
 debris.sweep(clock)

func draw_round(r,age,glows):
 var style=r.style
 var p=LOOKS[style]
 var sc=float(r.get("scale",1.))
 var w=where(r)
 var pos:Vector3=w[0]
 var dir:Vector3=w[1]
 if p.has("body") or p.has("slug"):
  if not r.node:r.node=body_for(r)
  r.node.visible=true
  var at=pos
  if style=="torpedo":at.y=-.02
  r.node.transform=Transform3D(aim(dir).scaled(Vector3.ONE*float(r.get("scale",1.))),at)
 if p.has("tracer"):
  # The visible streak never reaches back past the muzzle.
  var length=minf(float(p.tracer_len),r.a.distance_to(pos))
  if length>.02:glows.append([pos,length,Color(p.tracer.r,p.tracer.g,p.tracer.b,1.),1,dir*length,float(p.tracer_w)*sc,0.])
 var back=float(BODY_LENGTH.get(p.get("body",""),0.))*sc
 if p.has("stream"):
  # A tongue of flame: overlapping glows trail each jet back toward the
  # nozzle, widening with distance, yellow-hot near the gun, red at the tip.
  var t=clampf(age/maxf(r.flight,.001),0.,1.)
  var flicker=.85+.15*sin(clock*61.+r.born*11.)
  for j in 4:
   var tj=t-j*.07
   if tj<0.:break
   var q=point(r.a,r.b,tj,style,r.top)
   var wide=float(p.stream)*(.5+tj*1.3)*flicker*(1.-j*.12)
   glows.append([q,wide,Color(1.,.62-.38*tj,.16-.08*tj,(1.-tj*.5)*(1.-j*.18)),0,Vector3.ZERO,0.,0.])
 if p.has("flame"):
  # A slim motor flame and a small halo, in proportion to the round.
  var f=float(p.flame)*sc*(.85+.15*sin(clock*53.+r.born*7.))
  var tail=pos-dir*back
  glows.append([tail,f,Color(1.,.72,.36,1.),3,dir*f*1.6,f*.32,0.])
  glows.append([tail,f*.9,Color(1.,.5,.18,.55),0,Vector3.ZERO,0.,0.])
 if p.has("trail"):emit_trail(r,age/r.flight,w)

const TRAIL_SPACING={"thin":.13,"white":.13,"dense":.14,"wake":.24,"wisp":.2,"soot":.5}

# Follow the tail through the turn and descent, even across skipped frames.
# Carry unused distance into the next frame to keep the spacing uniform.
func emit_trail(r,t,pose):
 var from_t=r.get("trail_t",0.)
 if t<=from_t:return
 var p=LOOKS[r.style]
 var kind=p.trail
 var sc=r.scale
 var spacing=TRAIL_SPACING[kind]*clampf(sc,.5,1.)
 var back=float(BODY_LENGTH.get(p.get("body",""),0.))*sc
 if not r.has("tail"):
  var start=pose_at(r,0.)
  r.tail=start[0]-start[1]*back
 var steps=1
 if r.top>0. or r.style=="breach":steps=ceili((t-from_t)*32.)
 var prev_t=from_t
 var offset=r.get("trail_left",spacing)
 for i in range(1,steps+1):
  var next_t=lerpf(from_t,t,float(i)/steps)
  var next=pose if i==steps else pose_at(r,next_t)
  var tail=next[0]-next[1]*back
  var distance=r.tail.distance_to(tail)
  while offset<=distance:
   var share=offset/distance
   var at=r.tail.lerp(tail,share)
   var born=r.born+r.flight*lerpf(prev_t,next_t,share)
   offset+=spacing
   match kind:
    # Thin trails that widen slowly, never fatter than the round's scale.
    "thin":puff(at,Vector3(0,.15,0),born,1.,.1*sc,.36*sc,Color(.72,.7,.67,.5),1.,.2)
    "white":puff(at,Vector3(0,.1,0),born,1.6,.1*sc,.44*sc,Color(.93,.93,.91,.6),1.,.15)
    "dense":puff(at,Vector3(rng.randf_range(-.2,.2),.2,rng.randf_range(-.2,.2))*sc,born,1.5,.16*sc,.62*sc,Color(.7,.68,.66,.6),1.,.25)
    "wisp":puff(at,Vector3(0,.1,0),born,.9,.12*sc,.36*sc,Color(.72,.7,.66,.4),1.,.1)
    "wake":puff(Vector3(at.x,.04,at.z),Vector3.ZERO,born,1.2,.18*sc,.55*sc,Color(.88,.96,1.,.7),1.,0.)
    "soot":puff(at,Vector3(0,.35,0),born,.7,float(p.stream)*.5,float(p.stream)*2.,Color(.3,.27,.24,.32),1.2,.4)
  offset-=distance
  r.tail=tail
  prev_t=next_t
 r.trail_left=offset
 r.trail_t=t

func write_glow(list):
 var mm=glow.multimesh
 var n=mini(list.size(),cap_glow)
 if n==0 and mm.visible_instance_count==0:return
 if n<220:
  for i in n:
   var g=list[i]
   var at:Vector3=g[0]
   var shape=Basis.from_scale(Vector3.ONE*float(g[1]))
   if int(g[3]) in [1,3]:shape=Basis(g[4],Vector3(0.,float(g[5]),0.),Vector3.ZERO)
   mm.set_instance_transform(i,Transform3D(shape,at))
   mm.set_instance_color(i,g[2])
   mm.set_instance_custom_data(i,Color(float(g[3]),float(g[6]),0.,0.))
  mm.visible_instance_count=n
  return
 var buf=PackedFloat32Array()
 buf.resize(cap_glow*20)
 for i in n:
  var g=list[i]
  var o=i*20
  var at:Vector3=g[0]
  if int(g[3]) in [1,3]:
   var axis:Vector3=g[4]
   var w=float(g[5])
   buf[o]=axis.x;buf[o+3]=at.x
   buf[o+4]=axis.y;buf[o+5]=w;buf[o+7]=at.y
   buf[o+8]=axis.z;buf[o+11]=at.z
  else:
   var s=float(g[1])
   buf[o]=s;buf[o+3]=at.x
   buf[o+5]=s;buf[o+7]=at.y
   buf[o+10]=s;buf[o+11]=at.z
  var c:Color=g[2]
  buf[o+12]=c.r;buf[o+13]=c.g;buf[o+14]=c.b;buf[o+15]=c.a
  buf[o+16]=float(g[3]);buf[o+17]=float(g[6])
 mm.buffer=buf
 mm.visible_instance_count=n

# A puff is written once. smoke.gdshader moves, swells and fades it by the
# effects clock, so a field full of smoke costs no script.
var puff_slot=0
var swept=0.
func add_puff(q):
 if puffs.size()>=cap_puffs:puffs.pop_front()
 puffs.append(q)
 ensure()
 var mm:MultiMesh=smoke.multimesh
 var i:int=puff_slot
 puff_slot=(puff_slot+1)%cap_puffs
 mm.set_instance_transform(i,Transform3D(q[0],q[1],Vector3(q[2],q[3],q[4]),Vector3(q[5],q[10],q[11])))
 mm.set_instance_color(i,q[6])
 mm.set_instance_custom_data(i,Color(q[7],q[8],q[9],q[12]))
 if mm.visible_instance_count<i+1:mm.visible_instance_count=i+1

func write_smoke():
 RenderingServer.global_shader_parameter_set("smoke_clock",clock)
 if puffs.is_empty() or absf(clock-swept)<.3:return
 swept=clock
 var now=clock
 puffs=puffs.filter(func(q):return now-q[2]<=q[3])
 if puffs.is_empty():
  # Start over at the front so an empty sky draws nothing.
  puff_slot=0
  smoke.multimesh.visible_instance_count=0

# ------------------------------------------------------------ meshes
# Low-poly rounds built along +X with the nose at the origin, colored by
# vertex like the unit models (alpha 0 = plain paint, 1 = team color).
func build_bodies():
 var dark=Color(.15,.16,.16,0.)
 var team=Color(1,1,1,1.)
 # Strategic re-entry vehicle: blunt nose, long cone, scorched heat shield.
 bodies.rv=solid([[0.,.06,Color(.2,.17,.14,0.)],[-.06,.13,Color(.22,.18,.15,0.)],[-.2,.2,dark],[-.95,.4,dark],[-1.,.4,team],[-1.04,.36,dark]],[],12)

# profile: [x, radius, color] from nose to tail; fins: [x0, x1, span, thickness, color]
static func solid(profile,fins,segments):
 var v=PackedVector3Array()
 var nrm=PackedVector3Array()
 var col=PackedColorArray()
 for i in profile.size()-1:
  var x0=float(profile[i][0])
  var r0=float(profile[i][1])
  var x1=float(profile[i+1][0])
  var r1=float(profile[i+1][1])
  var c:Color=profile[i+1][2]
  # Outward normal of the segment in the (axis, radius) plane.
  var flat=Vector2(r1-r0,-(x1-x0)).normalized()
  for s in segments:
   var a0=TAU*s/segments
   var a1=TAU*(s+1)/segments
   var am=(a0+a1)*.5
   var n=Vector3(flat.x,flat.y*cos(am),flat.y*sin(am))
   var p=[Vector3(x0,r0*cos(a0),r0*sin(a0)),Vector3(x0,r0*cos(a1),r0*sin(a1)),Vector3(x1,r1*cos(a1),r1*sin(a1)),Vector3(x1,r1*cos(a0),r1*sin(a0))]
   for idx in [0,1,2,0,2,3]:
    v.append(p[idx])
    nrm.append(n)
    col.append(c)
 var last=profile.back()
 var lx=float(last[0])
 var lr=float(last[1])
 for s in segments:
  var a0=TAU*s/segments
  var a1=TAU*(s+1)/segments
  for p in [Vector3(lx,0,0),Vector3(lx,lr*cos(a1),lr*sin(a1)),Vector3(lx,lr*cos(a0),lr*sin(a0))]:
   v.append(p)
   nrm.append(Vector3(-1,0,0))
   col.append(last[2])
 for f in fins:
  for q in 4:
   var ang=TAU*q/4.+PI/4.
   var out=Vector3(0,cos(ang),sin(ang))
   var side=Vector3(0,-sin(ang),cos(ang))
   var fx0=float(f[0])
   var fx1=float(f[1])
   var span=float(f[2])
   var tri=[Vector3(fx0,0,0)+out*.02,Vector3(fx1,0,0)+out*(span+.02),Vector3(fx1,0,0)+out*.02]
   for flip in [1.,-1.]:
    for p in tri:
     v.append(p+side*float(f[3])*flip)
     nrm.append(side*flip)
     col.append(f[4])
 var arrays=[]
 arrays.resize(Mesh.ARRAY_MAX)
 arrays[Mesh.ARRAY_VERTEX]=v
 arrays[Mesh.ARRAY_NORMAL]=nrm
 arrays[Mesh.ARRAY_COLOR]=col
 var mesh=ArrayMesh.new()
 mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
 return mesh
