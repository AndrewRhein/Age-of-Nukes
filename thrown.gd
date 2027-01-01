extends RefCounted
# Soldiers in the air: the arc, the somersault and the landing, worked out
# from the match clock alone, so a pause, a rewind or a skipped frame always
# shows the same flight. march.gdshaderinc repeats loft() and roll() for the
# crowd; tools/thrown_test.gd keeps the two alike.
const Surge=preload("res://surge_animation.gd")
const AIR=.32 # Share of a reaction spent in the air; he lands on his last fall frame.
const HOP=.08 # The short bounce after it.
const BOUNCE=.14
const PIVOT=.42 # Middle of the body, in tiles above his feet.
# The way the fixed camera looks. Turning a sprite about it turns the picture.
const VIEW=Vector3(.612372,.5,.612372)
# The sprite's own plane with left and right changed over.
const MIRROR=Basis(Vector3(0.,0.,1.),Vector3(0.,1.,0.),Vector3(1.,0.,0.))
const PUFFS=5 # Most landings that raise dust in one frame.
var budget=0
var landed={}

# ---- Survivors: power is the apex in tiles, 0 just falls and gets up.
static func share(start:float,end:float,tick:float)->float:
 return clampf((tick-start)/maxf(end-start,.001),0.,1.)
static func loft(power:float,u:float)->float:
 if power<=0.:return 0.
 if u<AIR:
  var s=u/AIR
  return 4.*power*s*(1.-s)
 var b=(u-AIR)/HOP
 return 4.*BOUNCE*power*b*(1.-b) if b<1. else 0.
# Whole turns only, so he always lands lying the right way up.
static func turns(power:float,id:int)->float:
 return 0. if power<.35 else (1. if id%2 else -1.)*(2. if power>1.5 else 1.)
static func roll(way:float,u:float)->float:
 return way*TAU*clampf(u/AIR,0.,1.)
static func pack(frames:float,power:float)->float:
 return frames+64.*roundf(clampf(power,0.,8.)*32.)

# ---- Any sprite: lift it and turn it about its middle.
static func pose(sprite:Node3D,span:float,lift:float,angle:float,mirror:bool):
 var turn=Basis(VIEW,angle)
 var mid=Vector3(0.,PIVOT,0.)
 sprite.transform=Transform3D((turn*(MIRROR if mirror else Basis.IDENTITY)).scaled(Vector3.ONE*span),mid-turn*mid+Vector3(0.,lift,0.))

# ---- The dead. `toss` is [dx,dy,power] in tiles, or null for one who drops.
# No two neighbors fall alike: each has his own side, facing, pace and delay.
static func plan(id:int,yaw:float,toss,dirs:int)->Dictionary:
 var h=posmod(id*2654435,1000003)
 var mirror=h%2==1
 var d={"mirror":mirror,"delay":0.,"pace":15.,"time":0.,"move":Vector3.ZERO,"power":0.,"turn":0.}
 var face=yaw
 if toss is Array and toss.size()>=3 and (float(toss[2])>.02 or Vector2(toss[0],toss[1]).length()>.05):
  d.move=Vector3(toss[0],0.,toss[1])
  d.power=clampf(float(toss[2]),0.,8.)
  d.time=clampf(.62*sqrt(maxf(d.power,.12)),.24,1.5)
  d.pace=11./d.time
  d.turn=turns(d.power,h)
  # Blown off his feet backward: he looks at what hit him, more or less.
  if d.move.length()>.05:face=atan2(-d.move.z,-d.move.x)+(h/7%5-2)*.28
 else:
  d.delay=(h/3%7)*.035
  d.pace=11.+h/11%5*2.2
  face+=[0.,.55,-.55,1.15,-1.15,2.4][h/5%6]
 # A mirrored picture of someone facing 90 degrees minus his own heading.
 d.yaw=PI*.5-face if mirror else face
 return d
# Seconds he needs until he lies still.
static func settle(d:Dictionary)->float:
 return d.delay+maxf(maxf(12./d.pace,d.time*1.7),.56)
static func frame(d:Dictionary,t:float,frames:int)->int:
 return clampi(floori((t-d.delay)*d.pace),0,frames-1)
# Flies most of the way, bounces once, and slides the last bit.
static func travel(d:Dictionary,t:float)->float:
 if d.time<=0.:return 0.
 var s=t/d.time
 if s<1.:return .76*s
 if s<1.38:return .76+.15*(s-1.)/.38
 var e=1.-clampf((s-1.38)/.32,0.,1.)
 return 1.-.09*e*e
static func height(d:Dictionary,t:float)->float:
 if d.time<=0.:return 0.
 var s=t/d.time
 if s<1.:return 4.*d.power*s*(1.-s)
 var b=(s-1.)/.38
 return 4.*BOUNCE*d.power*b*(1.-b) if b<1. else 0.
static func spin(d:Dictionary,t:float)->float:
 return d.turn*TAU*clampf(t/d.time,0.,1.) if d.time>0. else 0.

func begin(rig,id:int,toss,start_height:float=0.):
 rig.fling=plan(id,rig.yaw,toss,int(rig.model.dirs))
 rig.fling.from=rig.root.position
 rig.fling.drop=start_height
 rig.fling.rest=settle(rig.fling)
 rig.fling.still=false
 rig.fling.posed=false
 if start_height>0.:pose(rig.sprite,rig.model.span,start_height,0.,false)

func advance(vis,rig,t:float):
 var d=rig.fling
 # Once he lies still nothing about him changes until the ground takes him.
 # Most of a big pile is in this state: keep it nearly free.
 var still:bool=t>=d.rest
 if still and d.still:return
 d.still=still
 var c=rig.model.clips
 # Only now: until the death is on screen he still looks where he looked.
 rig.yaw=d.yaw
 vis.infantry_frame(rig,rig.seat,int(c.fall)+frame(d,t,int(c.fallFrames)))
 var at:Vector3=d.from+d.move*travel(d,t)
 rig.root.position=at
 var lift=height(d,t)
 # Hit again in mid-air: he comes down from where he was.
 if d.drop>0.:lift+=d.drop*maxf(0.,1.-pow(t/maxf(d.time,.35),2.))
 if d.time>0. or d.drop>0. or not d.posed:
  d.posed=true
  pose(rig.sprite,rig.model.span,lift,spin(d,t),d.mirror)
 rig.shadow.scale.z=lerpf(.54,1.03,clampf((t-d.delay)*1.8,0.,1.))
 if not d.has("dusted") and t>=d.time+d.delay and d.power>.1:
  d.dusted=true
  # Skip it after a jump of the clock; that landing is long past.
  if t<d.time+d.delay+.4:dust(vis,at,d.power,vis.fx.clock)

func dust(vis,at:Vector3,power:float,now:float):
 if budget<=0:return
 budget-=1
 var s=clampf(.5+power*.4,.5,1.2)
 for j in 2:
  var a=at.x*3.1+at.z*1.7+j*PI
  vis.fx.puff(at+Vector3(0.,.07,0.),Vector3(cos(a)*.8,.3,sin(a)*.8),now,.75,.14*s,.5*s,Color(.58,.53,.40,.40),2.6,.08)

# Survivors raise dust too, once each, when they hit the ground.
func step(vis,tick:float):
 budget=PUFFS
 if vis.surge_reactions.is_empty():
  if not landed.is_empty():landed.clear()
  return
 for id in vis.surge_reactions:
  var r=vis.surge_reactions[id]
  if not r is Vector3 or r.z<=.1 or landed.get(id,-1.)==r.x:continue
  var u=share(r.x,r.y,tick)
  if u<AIR:continue
  landed[id]=r.x
  if u>AIR+.15:continue
  var rig=vis.objs.get(id)
  if rig==null:continue
  if vis.crowd:vis.crowd.sync(rig)
  dust(vis,rig.root.position,r.z,vis.fx.clock)
