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

# A single tapered strip follows the existing visual sample, replacing a
# string of glowing spheres. The strip is just a presentation quad.
func ribbon(head:Vector3,tail:Vector3,width:float,seed:float):
 var axis=head-tail
 if axis.length_squared()<.0025 or sprites.size()>=CAPACITY:return
 sprites.append([head,axis.length(),Color(1,1,1,.87),Color(4.,seed,0.,0.),axis,width])

func flight(fx,r,pos:Vector3,age:float,low:bool):
 if sprites.size()>=CAPACITY-2:return
 # Read the existing presentation position, without mutating its route.
 var u=clampf(age/maxf(r.flight,.001),0.,1.)
 var collapse=smoothstep(.88,1.,u)
 var size=1.42-.24*collapse
 var seed=fposmod(r.born*.173,.99)
 # Continuous tapered wake, then a stable hot head. Surface animation happens
 # inside the shader rather than repeatedly bouncing the entire silhouette.
 var previous=maxf(0.,u-(.10 if low else .16))
 ribbon(pos,fx.pose_at(r,previous)[0],size*.82,seed)
 sprite(pos,size,0.,seed,u,1.)
 fx.light(pos,size*2.,Color(1.,.25,.035,.26))
 if collapse>.01:
  sprite(pos,1.6-.58*collapse,3.,seed,collapse,.27)
 # A bounded, more continuous smoke wake. The head consumes no ordinary RNG.
 var interval=.085 if low else .0625
 var step=clampi(floori(age/interval),0,24)
 var last=int(r.get("fireball_smoke_step",-1))
 if step>last:
  r.fireball_smoke_step=step
  var shade=Color(.22,.18,.15,.77)
  for i in range(maxi(last+1,step-2),step+1):
   var t=clampf(i*interval/maxf(r.flight,.001),0.,1.)
   var p:Vector3=fx.pose_at(r,t)[0]
   smoke(fx,p,Vector3(0,.17,0),r.born+i*interval,2.05,.57,1.47,shade,seed+i*.23)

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
 fx.flash(at+Vector3(0,.40,0),born+.10,.22,4.1,Color(1.,.61,.26,.76),0)
 # Deliberately stagger a few dynamic smoke plumes, then let the GPU age them.
 for i in range(8 if low else 15):
  var a=seed*TAU+i*2.399963
  var d=Vector3(cos(a),0.,sin(a))
  var late=i>5
  var delay=.22+(i-6)*.35 if late else i*.025
  smoke(fx,at+d*(.23+.12*(i%4))+Vector3(0,.45,0),
   d*(.25 if late else .92)+Vector3(0,.75 if late else 1.05,0),
   born+delay,2.8 if late else 3.1,.70 if late else .75,1.90 if late else 2.65,
   Color(.24,.21,.19,.72 if late else .90),seed+i*.217)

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
  if age<.70:
   # Quick contraction, then a one-way expanding, dissipating fire cloud.
   # No oscillating scale or HUD-like crisp ring.
   if age<.14:
    var u=clampf(age/.14,0.,1.)
    sprite(at+Vector3(0,.36,0),lerpf(2.9,.65,smoothstep(0.,1.,u)),3.,seed,u,.55*(1.-u))
   var u=clampf((age-.10)/.60,0.,1.)
   var growth=1.-pow(1.-u,2.2)
   var burst_alpha=smoothstep(0.,.11,u)*(1.-smoothstep(.34,1.,u))
   sprite(at+Vector3(0,.34+growth*.62,0),1.35+3.3*growth,0.,seed,u,burst_alpha)
   fx.light(at+Vector3(0,.36,0),4.8,Color(1.,.34,.055,.66*burst_alpha))
  var ignition=smoothstep(.14,.38,age)
  sprite(at+Vector3(0,.055,0),3.5,2.,seed,0.,fade*ignition*.76)
  # Small, irregular embers instead of bright, regularly bouncing dots.
  for j in (2 if p.low else 4):
   var drift=fposmod(age*.41+j*.239+seed,1.)
   var a=j*2.399963+seed*TAU
   var d=Vector3(cos(a),0.,sin(a))*(.27+drift*.76)
   var flicker=smoothstep(0.,.20,drift)*(1.-smoothstep(.43,1.,drift))
   fx.light(at+d+Vector3(0,.15+drift*1.9,0),.08+.06*(1.-drift),Color(1.,.46,.08,fade*ignition*flicker*.7))
  # Wide interlocking flame beds: fixed silhouette envelopes, upward-moving
  # shader detail and asymmetric placement. The fire never bobs or hops.
  var count=3 if p.low else 5
  for j in count:
   var a=j*2.399963+seed*TAU
   var d=Vector3(cos(a),0.,sin(a))*(.18+.18*(j%4))
   var size=(1.40+.22*((j+int(seed*11.))%3))*(.82+.18*fade)
   sprite(at+d+Vector3(0,size*.28,0),size,1.,fposmod(seed+j*.119,1.),age/LIFETIME,fade*ignition*.91)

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
  var basis=Basis.from_scale(Vector3.ONE*s[1])
  if s.size()>4:basis=Basis(s[4],Vector3(0,s[5],0),Vector3.ZERO)
  mm.set_instance_transform(i,Transform3D(basis,s[0]))
  mm.set_instance_color(i,s[2])
  mm.set_instance_custom_data(i,s[3])
 mm.visible_instance_count=sprites.size()
