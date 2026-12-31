extends RefCounted
# A tree that was seen being felled leans, falls along its own log and settles.
# The match has already swapped it for its stump and logs; this only hides them
# until the crown lands. Picking, stock, minimap and saves never wait for it.
const CAP=28
const FALL=1.25
const REST=.40
const SETTLE=.85
var live=[]
var spare=[]

func clear():
 # The scene that owned the nodes is going away.
 live.clear()
 spare.clear()

# rig: the felled model just planted. row: [id, x, z, kind, size, class, stage]
func begin(vis,rig,row,now:float):
 if not rig or not rig.get("detailed",false) or not vis.grove:return
 if live.size()>=CAP:finish(live.pop_front())
 var node=spare.pop_back() if spare else null
 if node==null or not is_instance_valid(node):
  node=MeshInstance3D.new()
  node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
  vis.scene.add_child(node)
 var kind=int(row[3])
 node.mesh=vis.grove.model(kind,0)
 node.material_override=vis.grove.material
 var size=float(row[4])
 var item={"node":node,"rig":rig,"at":Vector3(row[1],0.,row[2]),"yaw":fposmod(row[1]*2.4+row[2]*1.37,TAU),"s":size,
  "born":now,"tall":node.mesh.get_aabb().end.y*size,"landed":false,"palm":kind>=11}
 live.append(item)
 cover(item,true)
 pose(item,0.,1.)

# Hide or show the logs under a falling tree, whichever way they are drawn.
func cover(item,hide:bool):
 var rig=item.rig
 if rig.has("spots") and rig.spots.size()>1 and rig.has("pose"):
  if rig.get("gone",false):return
  var zero=Transform3D(Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO)
  rig.spots[1][0].set_transform(rig.spots[1][1],zero if hide else rig.pose)
 elif rig.has("img") and is_instance_valid(rig.img):rig.img.visible=not hide

func finish(item):
 cover(item,false)
 if is_instance_valid(item.node):
  item.node.hide()
  spare.append(item.node)

func pose(item,angle:float,crown:float):
 # Fall along the log: local +X. A lying crown spreads and flattens.
 var turn=Basis(Vector3.UP,item.yaw)*Basis(Vector3.BACK,-angle)
 var flat=lerpf(1.,.62,smoothstep(.9,1.5,angle))
 var basis=Basis.from_scale(Vector3(1.,flat,1.))*turn*Basis.from_scale(Vector3(crown,1.,crown)*item.s)
 item.node.transform=Transform3D(basis,item.at+Vector3.UP*.06*sin(minf(angle,PI*.5)))
 item.node.show()

func advance(vis,now:float):
 for i in range(live.size()-1,-1,-1):
  var item=live[i]
  var t:float=now-item.born
  if t<0. or t>FALL+REST+SETTLE or not is_instance_valid(item.node):
   finish(item)
   live.remove_at(i)
   continue
  if t<FALL:
   # It hangs for a moment, then its weight takes over.
   var u:=t/FALL
   pose(item,1.47*(.10*sin(u*PI*.5)+.90*pow(u,3.1)),1.)
   continue
  var after:=t-FALL
  if not item.landed:
   item.landed=true
   cover(item,false)
   thud(vis,item,item.born+FALL)
  var jolt:=-.07*exp(-after*9.)*sin(after*26.)
  var settle:=smoothstep(REST,REST+SETTLE,after)
  pose(item,1.47+jolt+.05*settle,lerpf(1.,.24,settle*settle))

# Leaves and dust fly up along the crown where it hits the ground.
func thud(vis,item,born:float):
 var along=Basis(Vector3.UP,item.yaw)*Vector3.RIGHT
 for j in 4:
  var spot=item.at+along*item.tall*(.42+.17*j)
  vis.fx.puff(spot+Vector3(0.,.12,0.),along.rotated(Vector3.UP,PI*.5*(1 if j%2 else -1))*1.1+Vector3(0.,.35,0.),born,1.3,.28*item.s,.95*item.s,Color(.58,.53,.40,.42),2.6,.10)
 for j in 9:
  var spot=item.at+along*item.tall*(.45+.06*j)
  var out=Vector3(sin(j*2.4),0.,cos(j*2.4))
  vis.fx.puff(spot+Vector3(0.,.25,0.),out*1.2+Vector3(0.,1.5+.12*j,0.),born,.95,.075*item.s,.05*item.s,Color(.46,.58,.22,.95) if j%3 else Color(.62,.60,.25,.95),.01,-1.1)
