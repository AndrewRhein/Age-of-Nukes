extends RefCounted
# Original generated organic particle stamps. These sprites are decorative
# only; callers own confirmation, visibility, event duration and any area cue.
const MAGIC=preload("res://art/magic-vfx.webp")
const WARM=preload("res://art/magic-warm-vfx.webp")
const CELL=256
const MAX_MARKERS=6
const MAX_EVENTS=6
# [main magic stamp, accent magic stamp, mist magic stamp, tint, warm mode]
# Warm mode selects a coherent four-frame flame/dust flipbook and gold wisps.
const PROFILES={
 "harvest":[0,1,8,Color("b1f1a0"),0],
 "mason":[4,6,5,Color("f2c986"),1],
 "renewal":[9,10,8,Color("ded3ff"),0],
 "workshop":[6,4,5,Color("ffc47f"),2],
 "wayfarer":[11,1,3,Color("8cebf0"),0],
 "invokerHush":[2,10,12,Color("c6a8ff"),0],
 "invokerStone":[5,4,6,Color("efbb78"),1],
 "invokerTide":[3,11,1,Color("91e8ff"),0],
 "invokerMend":[8,9,0,Color("b8f5b1"),0],
 "workday":[1,0,9,Color("b8f3dc"),0]
}
static func quality(g):
 # Throttle already reflects the native renderer's zoom/crowd detail level.
 if g.vis==null:return false
 if g.vis is Dictionary:return bool(g.vis.get("throttle",false))
 return bool(g.vis.get("throttle")) if "throttle" in g.vis else false

static func tex(h,atlas,cell,pos,extent,rotation,tint):
 if tint.a<=.008 or extent.x<=0. or extent.y<=0.:return
 h.draw_set_transform(pos,rotation,Vector2.ONE)
 h.draw_texture_rect_region(atlas,Rect2(-extent*.5,extent),Rect2((cell%4)*CELL,int(cell/4)*CELL,CELL,CELL),tint,false)

static func flip(h,atlas,first,pos,extent,rotation,tint,phase,low):
 var frame=clampf(phase,0.,1.)*3.
 var a=floori(frame)
 var mix_=frame-float(a)
 if low:
  tex(h,atlas,first+roundi(frame),pos,extent,rotation,tint)
 elif a>=3 or mix_<=.015:
  tex(h,atlas,first+a,pos,extent,rotation,tint)
 else:
  tex(h,atlas,first+a,pos,extent,rotation,Color(tint,tint.a*(1.-mix_)))
  tex(h,atlas,first+a+1,pos,extent,rotation,Color(tint,tint.a*mix_))

static func loop_flip(h,atlas,first,pos,extent,rotation,tint,phase,low):
 var frame=fposmod(phase,1.)*4.
 var a=floori(frame);var mix_=frame-float(a)
 if low:tex(h,atlas,first+posmod(roundi(frame),4),pos,extent,rotation,tint)
 elif mix_<=.015:tex(h,atlas,first+a,pos,extent,rotation,tint)
 else:
  tex(h,atlas,first+a,pos,extent,rotation,Color(tint,tint.a*(1.-mix_)))
  tex(h,atlas,first+posmod(a+1,4),pos,extent,rotation,Color(tint,tint.a*mix_))

static func square(amount):
 return Vector2.ONE*amount

static func tint(c,alpha,neutral=.55):
 # Preserve baked white-hot highlights and the original hues. The slight
 # profile tint ties separate organic stamps together, never flat fills.
 return Color(c.lerp(Color.WHITE,neutral),clampf(alpha,0.,1.))

static func angle_seed(seed):
 return float(posmod(seed,4093))/4093.*TAU

# A confirmed burst: soft anticipation, bright core, multi-layer wisps,
# animated smoke/flame and drifting sparks, then a fully transparent finish.
# The same normalized phase/seed always yield the same bounded render.
static func burst(hud,center:Vector2,extent:float,kind:String,phase:float,low:bool,seed:int=0):
 if not PROFILES.has(kind) or phase<0. or phase>=1. or extent<=0.:return
 var p=PROFILES[kind]
 var c:Color=p[3]
 var warm=int(p[4])
 var t=phase
 var rise=smoothstep(0.,.2,t)
 var tail=1.-smoothstep(.53,1.,t)
 var energy=(.19+.81*rise)*tail
 var air=1.-smoothstep(.7,1.,t)
 var theta=angle_seed(seed)
 var lift=Vector2(0,-extent*(.11+.16*t))
 # Feathered light pooled on the ground, with an upward haze behind the
 # bright core. The gradient and wisps are baked pixels, not a solid disc.
 tex(hud,MAGIC,13,center+Vector2(0,extent*.06),Vector2(extent*(.85+.25*t),extent*(.31+.12*t)),0.,tint(c,.38*energy,.3))
 var haze_pos=center+Vector2(cos(theta)*extent*.07,-extent*(.1+.28*t))
 if warm:
  var mist_alpha=(.1+.43*smoothstep(.05,.44,t))*air
  flip(hud,WARM,4,haze_pos,square(extent*(.63+.5*t)),(sin(theta)*.15),tint(Color("c7b5ae"),mist_alpha,.45),t,low)
 else:
  tex(hud,MAGIC,p[2],haze_pos,square(extent*(.62+.4*t)),sin(theta)*.24+.35*t,tint(c,.31*air,.5))
 # Main core differs per spell, with workshop a genuine animated flame/
 # smoke envelope; warm construction/earth uses amber wisps and dust.
 var core_pos=center+lift
 var core_extent=square(extent*(.46+.45*rise+.08*t))
 if warm==2:
  flip(hud,WARM,0,core_pos,core_extent,-.6+sin(theta)*.13+.37*t,tint(Color.WHITE,.98*energy),t,low)
  if not low:tex(hud,MAGIC,p[0],core_pos+Vector2(0,-extent*.09),square(extent*.54),theta*.09,tint(c,.64*energy))
 elif warm==1:
  tex(hud,MAGIC,p[0],core_pos,core_extent,sin(theta)*.17+.28*t,tint(c,.92*energy))
  flip(hud,WARM,12,core_pos+Vector2(0,-extent*.03),square(extent*.64),theta*.14-.4*t,tint(c,.65*energy),t,low)
 else:
  tex(hud,MAGIC,p[0],core_pos,core_extent,sin(theta)*.2+.43*t,tint(c,.96*energy))
  if not low:tex(hud,MAGIC,p[1],core_pos+Vector2(0,-extent*.07),square(extent*(.45+.12*rise)),-theta*.12-.48*t,tint(c,.62*energy))
 # Curving envelopes of layered, tapered textured ribbons; their offsets
 # are aesthetic screen-space only, not inferred targets or gameplay radii.
 var wisps=2 if low else 5
 for j in wisps:
  var a=theta+TAU*float(j)/wisps+t*(1.25 if warm else 1.85)
  var wave=.9+.1*sin(a*2.+theta)
  var away=extent*(.17+.30*t)
  var pt=center+Vector2(cos(a)*away,sin(a)*away*.48-extent*(.08+.19*t))*wave
  var scale=extent*(.25+.12*rise+.07*sin(a+theta))
  var alpha=energy*(.48+.13*sin(a*2.+theta))
  if warm:
   var stamp=12+posmod(j,4) if warm==1 else 8+posmod(j,4)
   tex(hud,WARM,stamp,pt,square(scale),a-PI*.33,tint(c,alpha))
  else:
   tex(hud,MAGIC,p[1] if j%2==0 else 12,pt,square(scale),a-PI*.35,tint(c,alpha))
 # Tiny real textured glints, not outlined circles or solid dots.
 var motes=3 if low else 7
 for j in motes:
  var a=theta+TAU*float(j)/motes-t*.95
  var spread=extent*(.2+.29*t)
  var drift=extent*(.12+.31*t)
  var pt=center+Vector2(cos(a)*spread,sin(a)*spread*.51-drift*(.65+.35*sin(a+theta)))
  var amount=extent*(.105+.04*(.5+.5*sin(a*3.+theta)))*(1.-.35*t)
  tex(hud,MAGIC,14,pt,square(amount),a,tint(c,energy*(.58+.2*cos(a+theta))))
 hud.draw_set_transform(Vector2.ZERO)

# Confirmed concentration is only an anticipation visual. No impact/peak
# flare until the backend publishes a completed invocation event.
static func channel(hud,center:Vector2,extent:float,kind:String,progress:float,clock:float,low:bool,seed:int=0):
 if not PROFILES.has(kind):return
 var p=PROFILES[kind];var c:Color=p[3]
 var t=clampf(progress,0.,1.)
 var glow=(.22+.28*t)
 var theta=angle_seed(seed)
 tex(hud,MAGIC,13,center,Vector2(extent*.66,extent*.23),0.,tint(c,glow,.25))
 var count=2 if low else 4
 for j in count:
  var a=theta+TAU*float(j)/count+clock*.15
  var r=extent*(.3-.12*t)
  var pt=center+Vector2(cos(a)*r,sin(a)*r*.5-extent*(.08+.09*t))
  tex(hud,MAGIC,p[1],pt,square(extent*(.2+.14*t)),a,tint(c,glow))
 hud.draw_set_transform(Vector2.ZERO)

# Confirmed local Workday: a gentle indefinitely looping teal/gold aura,
# not a world-state range cue. No stored particle state survives rewind.
static func aura(hud,center:Vector2,extent:float,clock:float,low:bool):
 var phase=clock*TAU*.62
 var teal=Color("b4f6df");var gold=Color("ffdc8d")
 tex(hud,MAGIC,13,center,Vector2(extent*.73,extent*.24),0.,tint(teal,.22,.4))
 var count=2 if low else 4
 for j in count:
  var a=phase+TAU*float(j)/count
  var pt=center+Vector2(cos(a)*extent*.30,sin(a)*extent*.15-extent*(.12+.07*sin(a*2.)))
  var amount=extent*(.29+.06*sin(a*2.+phase))
  if j%2==0:tex(hud,MAGIC,1,pt,square(amount),a-PI*.25,tint(teal,.70))
  else:loop_flip(hud,WARM,12,pt,square(amount),a-PI*.25,tint(gold,.65),clock*.62+j*.17,low)
 var count_m=2 if low else 4
 for j in count_m:
  var a=-phase*.61+TAU*float(j)/count_m
  var pt=center+Vector2(cos(a)*extent*.25,sin(a)*extent*.13-extent*(.2+.07*sin(a)))
  tex(hud,MAGIC,14,pt,square(extent*.15),a,tint(teal if j%2==0 else gold,.64))
 hud.draw_set_transform(Vector2.ZERO)
