extends RefCounted
# Pure visual experiment for one existing game unit. Never sends gameplay data.
const SHADER=preload("res://fireball_preview.gdshader")
const CAPACITY=192
const MAX_PATCHES=12
const LIFETIME=5.5
var node:MultiMeshInstance3D
var patches=[]
var sprites=[]

static func read_preference(cfg:ConfigFile)->bool:
 var value=cfg.get_value("options","experimental_fireball",true)
 return value if value is bool else true

static func write_preference(cfg:ConfigFile,value:bool):
 cfg.set_value("options","experimental_fireball",value)

func clear():
 patches.clear()
 sprites.clear()
 node=null

func begin():
 sprites.clear()

func sprite(at:Vector3,size:float,kind:float,seed:float,phase:float,alpha:float):
 if sprites.size()>=CAPACITY or alpha<=0.:return
 sprites.append([at,size,Color(1,1,1,alpha),Color(kind,seed,phase,0.)])

func flight(fx,r,pos:Vector3,age:float,low:bool):
 if sprites.size()>=CAPACITY-2:return
 # Read the existing presentation position, without mutating its route.
 var u=clampf(age/maxf(r.flight,.001),0.,1.)
 var collapse=smoothstep(.84,1.,u)
 var flicker=.92+.08*sin(age*39.+r.born*3.)
 var size=(1.25-.43*collapse)*flicker
 var seed=fposmod(r.born*.173,.99)
 sprite(pos,size,0.,seed,u,1.)
 fx.light(pos,size*2.25,Color(1.,.29,.03,.4))
 # Sample a short history of the existing visual position. No physics.
 var count=3 if low else 7
 for i in range(1,count+1):
  var t=u-float(i)*.035
  if t<=0.:break
  var w=fx.pose_at(r,t)[0]
  var taper=1.-float(i)/(count+1)
  sprite(w,size*(.30+.43*taper),0.,fposmod(seed+i*.137,1.),t,.78*taper)
 if collapse>.01:
  sprite(pos,1.9-1.12*collapse,3.,seed,collapse,.85)
 # A bounded, presentation-only smoke wake, time-based to avoid frame dependence.
 var step=clampi(floori(age/.09),0,18)
 var last=int(r.get("fireball_smoke_step",-1))
 if step>last:
  r.fireball_smoke_step=step
  var shade=Color(.26,.22,.19,.60)
  for i in range(maxi(last+1,step-2),step+1):
   var t=clampf(i*.09/maxf(r.flight,.001),0.,1.)
   var p:Vector3=fx.pose_at(r,t)[0]
   smoke(fx,p,Vector3(0,.22,0),r.born+i*.09,1.6,.42,1.12,shade,seed+i*.23)

func smoke(fx,at:Vector3,v:Vector3,born:float,life:float,s0:float,s1:float,c:Color,seed:float):
 # Use the existing batched smoke shader without consuming its ordinary RNG.
 fx.add_puff([at,v,born,life,s0,s1,c,-1,seed*TAU,.15,1.2,.35,seed])

func impact(fx,at:Vector3,born:float):
 patches=patches.filter(func(p):return born-float(p.born)<LIFETIME)
 # The visual budget is deliberate: a simultaneous barrage cannot enqueue
 # unbounded smoke or patches. The ordinary game event is untouched.
 if patches.size()>=MAX_PATCHES:return
 var seed=fposmod(at.x*.173+at.z*.319+born*.137,1.)
 var low=fx.rounds.size()>80
 patches.append({"at":at,"born":born,"seed":seed,"low":low})
 fx.flash(at+Vector3(0,.45,0),born,.3,3.8,Color(1.,.76,.32,.88),2)
 # Deliberately stagger a few dynamic smoke plumes, then let the GPU age them.
 for i in range(7 if low else 12):
  var a=seed*TAU+i*2.399963
  var d=Vector3(cos(a),0.,sin(a))
  var late=i>4
  var delay=.08+i*.24 if late else i*.035
  smoke(fx,at+d*(.23+.12*(i%4))+Vector3(0,.45,0),
   d*(.38 if late else 1.3)+Vector3(0,.68 if late else 1.12,0),
   born+delay,2.1 if late else 2.8,.64 if late else .47,1.75 if late else 2.35,
   Color(.28,.23,.19,.64 if late else .77),seed+i*.217)

func draw_impacts(fx,now:float):
 for i in range(patches.size()-1,-1,-1):
  var p=patches[i]
  var age=now-float(p.born)
  if age<0.:continue
  if age>=LIFETIME:
   patches.remove_at(i)
   continue
  var at:Vector3=p.at
  var seed=float(p.seed)
  var fade=1.-smoothstep(3.4,LIFETIME,age)
  if age<.52:
   var u=age/.52
   var collapse=1.-smoothstep(0.,.17,age)
   if collapse>0.:
    sprite(at+Vector3(0,.24,0),.6+3.2*collapse,3.,seed,1.-collapse,.90*collapse)
   var swell=sin(PI*clampf((age-.10)/.42,0.,1.))
   sprite(at+Vector3(0,.35+.65*swell,0),1.2+3.4*swell,0.,seed,u,clampf(swell*1.5,0.,1.))
   fx.light(at+Vector3(0,.4,0),5.4,Color(1.,.38,.07,1.-u))
  sprite(at+Vector3(0,.055,0),3.4,2.,seed,0.,fade*.86)
  # Small rising embers share the already batched additive light layer.
  for j in (2 if p.low else 5):
   var drift=fposmod(age*.68+j*.217+seed,1.)
   var a=j*2.399963+seed*TAU
   var d=Vector3(cos(a),0.,sin(a))*(.34+drift*.68)
   fx.light(at+d+Vector3(0,.18+drift*1.65,0),.12+.11*(1.-drift),Color(1.,.48+.28*(1.-drift),.07,fade*(1.-drift)))
  var count=4 if p.low else 8
  for j in count:
   var a=j*2.399963+seed*TAU
   var d=Vector3(cos(a),0.,sin(a))*(.30+.20*(j%4))
   var flicker=.87+.13*sin(age*14.+j*7.3)
   var size=(.68+.15*(j%3))*flicker*(.65+.35*fade)
   sprite(at+d+Vector3(0,size*.58,0),size,1.,fposmod(seed+j*.119,1.),age/LIFETIME,fade)

func flush(root:Node3D):
 if sprites.is_empty() and not is_instance_valid(node):return
 if not is_instance_valid(node):
  var mesh=MultiMesh.new()
  mesh.transform_format=MultiMesh.TRANSFORM_3D
  mesh.use_colors=true
  mesh.use_custom_data=true
  mesh.mesh=QuadMesh.new()
  mesh.instance_count=CAPACITY
  mesh.visible_instance_count=0
  node=MultiMeshInstance3D.new()
  node.name="ExperimentalFireball"
  node.multimesh=mesh
  node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
  var material=ShaderMaterial.new()
  material.shader=SHADER
  material.render_priority=7
  node.material_override=material
  node.custom_aabb=AABB(Vector3(-100,-60,-100),Vector3(420,260,420))
  root.add_child(node)
 var mm=node.multimesh
 for i in sprites.size():
  var s=sprites[i]
  mm.set_instance_transform(i,Transform3D(Basis.from_scale(Vector3.ONE*s[1]),s[0]))
  mm.set_instance_color(i,s[2])
  mm.set_instance_custom_data(i,s[3])
 mm.visible_instance_count=sprites.size()
