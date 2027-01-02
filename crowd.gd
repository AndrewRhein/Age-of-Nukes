extends Node3D
# Draws the units in view in batches. One draw call covers every hull of the
# same kind and owner, one every soldier on the same sheet and one per
# shadow sheet, instead of several calls for each unit. The rigs in visuals.gd still
# own every unit; their own nodes stay hidden (layers 0) while a batch shows
# them, and take over again when a unit dies.
#
# Soldiers and ordinary ground vehicles move by themselves: once per step of
# the match they get a pose for its start and its end, and the shaders walk,
# turn, aim and recoil in between by the match clock. A unit that stands still
# gets nothing. Aircraft, ships and other machines with moving parts still go
# through visuals.update() every frame.
class Batch:
 var mesh:=MultiMesh.new()
 var node:=MultiMeshInstance3D.new()
 var used=0
 # Stable handles stay with their rigs. Physical draw rows are packed:
 # moving the last live row into a gap does not change anyone's handle.
 var free:Array[int]=[]
 var slots:PackedInt32Array=[]
 var owners:PackedInt32Array=[]
 var transforms:Array[Transform3D]=[]
 var customs:PackedColorArray=[]
 # What an empty place holds. A batch whose instance rows carry a step of the
 # match, not a real transform, reads all zeros as the map's corner, so its
 # empty places point far off the map instead.
 var hide:=NOWHERE
 # The real part and what it is, for batches that can show pictures instead.
 var shape:Mesh
 var paint:Material
 var picture:ShaderMaterial
 func _init(parent,shape,material,tinted,layers,painted=false):
  mesh.transform_format=MultiMesh.TRANSFORM_3D
  mesh.use_custom_data=tinted
  # Without a color of its own an instance would turn the painted mesh black.
  mesh.use_colors=painted
  if tinted:hide=AWAY
  self.shape=shape
  paint=material
  mesh.mesh=shape
  mesh.instance_count=16
  size_mirrors()
  mesh.visible_instance_count=0
  # Everything here is in view already. Skip measuring the crowd's bounds.
  mesh.custom_aabb=AABB(Vector3(-50,-50,-50),Vector3(1000,200,1000))
  node.multimesh=mesh
  node.material_override=material
  node.layers=layers
  node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
  parent.add_child(node)
 func size_mirrors():
  owners.resize(mesh.instance_count)
  transforms.resize(mesh.instance_count)
  if mesh.use_custom_data:customs.resize(mesh.instance_count)
 func take()->int:
  if used==mesh.instance_count:
   # Resizing clears every place, so carry the buffer over.
   var old=mesh.buffer
   mesh.instance_count=used*2
   old.resize(mesh.instance_count*(12+(4 if mesh.use_custom_data else 0)+(4 if mesh.use_colors else 0)))
   mesh.buffer=old
   size_mirrors()
  var handle:int
  if free:
   handle=free.pop_back()
   slots[handle]=used
  else:
   handle=slots.size()
   slots.append(used)
  owners[used]=handle
  transforms[used]=hide
  mesh.set_instance_transform(used,hide)
  if mesh.use_custom_data:
   var clear=Color(0.,0.,0.,0.)
   customs[used]=clear
   mesh.set_instance_custom_data(used,clear)
  if mesh.use_colors:mesh.set_instance_color(used,Color.WHITE)
  used+=1
  mesh.visible_instance_count=used
  return handle
 func slot(handle:int)->int:
  return slots[handle]
 func set_transform(handle:int,pose:Transform3D):
  var i=slots[handle]
  transforms[i]=pose
  mesh.set_instance_transform(i,pose)
 func set_custom(handle:int,data:Color):
  var i=slots[handle]
  customs[i]=data
  mesh.set_instance_custom_data(i,data)
 func give(handle:int):
  var i=slots[handle]
  var last=used-1
  # Read from the small CPU-side mirror, rather than synchronizing the
  # render server for each unit or tree culled by a camera move.
  if i!=last:
   slots[owners[last]]=i
   owners[i]=owners[last]
   transforms[i]=transforms[last]
   mesh.set_instance_transform(i,transforms[i])
   if mesh.use_custom_data:
    customs[i]=customs[last]
    mesh.set_instance_custom_data(i,customs[i])
   # The optional painted batches always use WHITE for their instance color.
  slots[handle]=-1
  free.append(handle)
  used=last
  mesh.visible_instance_count=used

const Pictures=preload("res://pictures.gd")
var pictures=Pictures.new()
var card=QuadMesh.new()
# Batches that wait for their pictures, and whether pictures are in use.
var posing:Array[Batch]=[]
var flat_batches:Array[Batch]=[]
var close_up=false
var benchmark=false
var full_geometry=false
var stress_geometry
var benchmark_soldiers={}
var geometry_batches={}
const StressGeometry=preload("res://stress_geometry.gd")
const STRESS_SHEETS={"marine":"rifle","infantry_rocket":"rocket"}

# Show pictures where they are ready and sharp enough for this view.
func develop(zoom:float):
 var near=zoom*28.28427>Pictures.SHARP*1.12
 if near!=close_up:
  close_up=near
  for batch in flat_batches:wear(batch)
 if full_geometry:return # No dynamic impostor work in mesh-only mode.
 for i in range(posing.size()-1,-1,-1):
  var batch=posing[i]
  var album=pictures.of(batch.shape,batch.paint)
  if album==null:continue
  if album is bool:
   # Pictures rejected by the renderer or memory budget stay models.
   # Stop polling them every frame.
   posing.remove_at(i)
   continue
  var mat=ShaderMaterial.new()
  mat.shader=preload("res://picture.gdshader")
  mat.set_shader_parameter("paint",album.paint)
  mat.set_shader_parameter("solid",album.solid)
  mat.set_shader_parameter("middle",album.middle)
  mat.set_shader_parameter("half_size",album.half)
  mat.set_shader_parameter("cells",Vector2(Pictures.ACROSS,Pictures.DOWN))
  for name in ["team","role","rest","rocks"]:mat.set_shader_parameter(name,batch.paint.get_shader_parameter(name))
  batch.picture=mat
  posing.remove_at(i)
  flat_batches.append(batch)
  wear(batch)
func wear(batch:Batch):
 batch.mesh.mesh=batch.shape if close_up or full_geometry else card
 batch.node.material_override=batch.paint if close_up or full_geometry else batch.picture

# This switch changes only drawing for the local benchmark. Keep the actual
# batch slots, motion, visibility, shadows and selected units intact.
func set_full_geometry(enabled:bool)->bool:
 if not benchmark:return false
 if enabled==full_geometry:return true
 if enabled:
  if stress_geometry==null:stress_geometry=StressGeometry.new()
  if not stress_geometry.prepare():return false
 full_geometry=enabled
 pictures.set_process(not enabled)
 for batch in flat_batches:wear(batch)
 for name in sheets:
  if STRESS_SHEETS.has(name):sheets[name].node.layers=0 if enabled else 3
 if not enabled:
  for rig in benchmark_soldiers.values():drop_geometry(rig.place)
 else:
  for rig in benchmark_soldiers.values():show_geometry(rig)
 return true

func drop_geometry(p):
 if p.geometry_slot<0:return
 p.geometry.give(p.geometry_slot)
 p.geometry_slot=-1
 p.geometry=null

func show_geometry(rig):
 var p=rig.place
 if p.a==null:return
 var role=STRESS_SHEETS.get(rig.model.get("texture",""),"")
 if role=="":return
 sync(rig)
 var mesh=stress_geometry.frame(role,int(rig.pose))
 if mesh==null:return
 var mat=vis.armor(int(p.b[2]),rig.model)
 var key=[mesh,mat]
 if not geometry_batches.has(key):
  geometry_batches[key]=Batch.new(self,mesh,mat,false,3)
 var batch=geometry_batches[key]
 if batch!=p.geometry:
  drop_geometry(p)
  p.geometry=batch
  p.geometry_slot=batch.take()
 batch.set_transform(p.geometry_slot,Transform3D(Basis(Vector3.UP,-rig.yaw),p.root.position))

func geometry_counts()->Dictionary:
 var infantry=0
 var pictures_in_use=0
 for batch in geometry_batches.values():infantry+=batch.used
 for batch in flat_batches:
  if batch.mesh.mesh==card:pictures_in_use+=batch.used
 return {"infantry":infantry,"impostor_parts":pictures_in_use,"supported_infantry":benchmark_soldiers.size()}


const NOWHERE=Transform3D(Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO)
# An empty place in a batch whose rows hold a step (see crowd.gdshaderinc):
# a unit standing far outside the map, where no camera looks.
const AWAY=Transform3D(Vector3(-100000.,-100000.,0.),Vector3(-100000.,-100000.,0.),Vector3(0.,1.,0.),Vector3.ZERO)
enum {OTHER,SOLDIER,HULL}
# A unit's places and what the next step needs to know about the last one.
class Place:
 var kind:int=OTHER
 var root:Node3D
 var body:Node3D
 var shade:int=-1
 var caster:Batch
 var sheet:Batch=null
 var spot:int=-1
 var slots:Array[Batch]=[]
 var spots:Array[int]=[]
 var parts:Array=[]
 var turret:int=-1
 var barrel:int=-1
 var lean:float=.022
 var armor:bool=false
 var carry:bool=false
 var raise:float=0.
 var recoil:float=0.
 var half:float=0.
 var wide:float=0.
 var clips:Dictionary
 # The step in the batches now: rows at both ends, and its ticks.
 var a=null
 var b=null
 var t0:float=0.
 var t1:float=1.
 var gun1:float=0.
 var ground0:float=0.
 var ground1:float=0.
 var fired:float=-9999.
 var knelt:float=-1.
 var speed:float=0.
 var pitch0:float=0.
 var pitch1:float=0.
 var roll0:float=0.
 var roll1:float=0.
 var lift0:float=0.
 var lift1:float=0.
 var busy:bool=false
 var frame:Transform3D
 var mark:int=-1
 var deck_version:int=-1
 var base_pose:float=0.
 var pose_mode:int=0
 var surge_key=-1.
 # A hero is passing: the tick the salute begins and ends, and where to look.
 var greet_from:float=-1.
 var greet_to:float=-1.
 var gaze:float=0.
 var gazing:bool=false
 var cheering:bool=false
 var look0:float=0.
 var look1:float=0.
 var look_tick:float=-1.
 # A parked turret looking around: its turn at both ends of the step.
 var scans:bool=false
 var scan0:float=0.
 var scan1:float=0.
 var tracks:bool=false
 var geometry:Batch
 var geometry_slot:int=-1

var vis
var hulls={}
var sheets={}
var treads=preload("res://treads.gd").new()
var shadows:Batch
var casters={}
var marks:Batch
var team_colors=PackedVector3Array()
var soldier_shader=preload("res://crowd.gdshader")
var hull_shader=preload("res://hull.gdshader")
# Units whose nodes must follow each frame: those with cabin lights.
var followers={}
var clock:float=0.

func _init(owner_vis,local_benchmark=false):
 vis=owner_vis
 benchmark=local_benchmark
 card.size=Vector2(2.,2.)
 add_child(pictures)
 for i in 12:
  var c=vis.palette[i%vis.palette.size()]
  team_colors.append(Vector3(c.r,c.g,c.b))
 var shade_mat=ShaderMaterial.new()
 shade_mat.shader=preload("res://crowd_shadow.gdshader")
 shade_mat.set_shader_parameter("sight",vis.fog)
 shade_mat.render_priority=-5
 shadows=Batch.new(self,vis.shadow_plane,shade_mat,true,1)
 var mark_mat=ShaderMaterial.new()
 mark_mat.shader=preload("res://marks.gdshader")
 mark_mat.render_priority=9
 mark_mat.set_shader_parameter("colors",team_colors)
 marks=Batch.new(self,vis.quad,mark_mat,true,1)

func _exit_tree():
 followers.clear()

# Take a new unit over from its own nodes, where a batch can show it.
func adopt(rig,u,d):
 if not rig.model or not rig.model.get("kit",false):return
 if d.get("b",false):
  # A finished pipeline never moves. Its node shadow stays.
  var pipe=Place.new()
  pipe.root=rig.root
  pipe.body=rig.body
  for part in rig.parts:
   var key=[part.mesh,part.material_override,false]
   if not hulls.has(key):hulls[key]=Batch.new(self,part.mesh,part.material_override,false,1,true)
   pipe.slots.append(hulls[key])
   pipe.spots.append(hulls[key].take())
   pipe.parts.append(part)
   part.layers=0
  rig.place=pipe
  return
 var soldier=rig.model.get("marine",false)
 # Submarines fade under water one by one.
 if d.get("sub",false) or not soldier and rig.has("hatch"):return
 var p=Place.new()
 p.root=rig.root
 p.body=rig.body
 if soldier:
  # Scout dogs trot their own way. The Invoker and the Prophet hold cast poses.
  if rig.model.clips.has("sniff") or u[1] in ["invoker","prophet"]:return
  p.kind=SOLDIER
  p.clips=rig.model.clips
  rig.sprite.layers=0
 else:
  var keys=rig.model.keys
  var fixed=not d.get("air",false) and not d.get("sea",false) and keys.all(func(k):return k in ["body","turret","barrel"]) and rig.body.scale.is_equal_approx(Vector3.ONE)
  p.kind=HULL if fixed else OTHER
  p.turret=keys.find("turret")
  p.barrel=keys.find("barrel")
  p.recoil=float(rig.model.get("recoil",0.))
  p.lean=.05 if u[1] in vis.WHEELED else .022
  p.armor=rig.model.turret and u[1] in vis.ARMOR
  p.carry=d.get("carry",0)>0
  p.scans=fixed and p.turret>=0 and p.armor
  p.tracks=treads.tracked(str(rig.model.get("source","")),u[1] in vis.WHEELED)
  p.raise=float(vis.ELEVATE.get(u[1],0.))
  p.half=float(rig.model.footprint[0])*.5
  p.wide=float(rig.model.footprint[1])*float(rig.model.get("s",1.))
  for i in rig.parts.size():
   var part=rig.parts[i]
   var role=0 if not fixed else 1 if i==p.turret else 2 if i==p.barrel else 0
   # Meshes and materials are shared by every unit of this kind and owner.
   var key=[part.mesh,part.material_override,fixed]
   if not hulls.has(key):
    var mat=part.material_override
    if fixed:mat=moving_paint(rig,p,i,role)
    hulls[key]=Batch.new(self,part.mesh,mat,fixed,3,true)
    # Barrels are slim and lift and recoil: they stay models.
    if fixed and (role==0 or role==1 and not mat.get_shader_parameter("lifts")):posing.append(hulls[key])
   p.slots.append(hulls[key])
   p.spots.append(hulls[key].take())
   p.parts.append(part)
   part.layers=0
 rig.place=p
 if benchmark and soldier and STRESS_SHEETS.has(rig.model.get("texture","")):benchmark_soldiers[rig.look]=rig
 if rig.has("shadow"):
  rig.shadow.layers=0
  var s=rig.shadow
  p.caster=shadows
  var data=rig.model.get("cast")
  if data:
   if not casters.has(data.path):casters[data.path]=Batch.new(self,vis.shadow_plane,vis.sunlight(data,true),true,1)
   p.caster=casters[data.path]
  p.shade=p.caster.take()
  p.caster.set_custom(p.shade,Color(rig.body.scale.x,0.,0.,0.) if data else Color(s.scale.x,s.scale.z,s.position.x,s.position.z))

func moving_paint(rig,p,i,role):
 var part=rig.parts[i]
 var from=part.material_override
 var mat=ShaderMaterial.new()
 mat.shader=hull_shader
 for name in ["atlas","tops","grain_map","team"]:mat.set_shader_parameter(name,from.get_shader_parameter(name))
 mat.set_shader_parameter("role",role)
 mat.set_shader_parameter("rest",part.position)
 mat.set_shader_parameter("rocks",p.armor)
 mat.set_shader_parameter("lifts",role==1 and p.barrel<0 and p.raise>0.)
 if role==2:
  var box=part.get_aabb()
  mat.set_shader_parameter("trunnion",Vector3(box.position.x+box.size.x*.06,box.get_center().y,0.))
  mat.set_shader_parameter("recoil",p.recoil)
 return mat

# Burnt-out vehicles, planes and ships: one draw for all wrecks of a kind.
func lay(rig):
 if not rig.has("grave"):
  var slots:Array[Batch]=[]
  var spots:Array[int]=[]
  for part in rig.parts:
   var key=[part.mesh,part.material_override,false]
   if not hulls.has(key):hulls[key]=Batch.new(self,part.mesh,part.material_override,false,1,true)
   slots.append(hulls[key])
   spots.append(hulls[key].take())
   part.layers=0
  rig.grave=[slots,spots]
 for i in rig.parts.size():
  rig.grave[0][i].set_transform(rig.grave[1][i],rig.parts[i].global_transform)
func clear_wreck(rig):
 if not rig.has("grave"):return
 for i in rig.grave[0].size():rig.grave[0][i].give(rig.grave[1][i])
 rig.erase("grave")

# Give the places back. The unit left the view, or its wreck takes over.
func drop(rig):
 var p=rig.get("place")
 if p==null:return
 rig.erase("place")
 treads.forget(int(rig.look))
 followers.erase(rig.look)
 if benchmark:
  benchmark_soldiers.erase(rig.look)
  drop_geometry(p)
 if p.shade>=0:p.caster.give(p.shade)
 if p.spot>=0:p.sheet.give(p.spot)
 if p.mark>=0:marks.give(p.mark)
 for i in p.slots.size():p.slots[i].give(p.spots[i])

func release(rig):
 if not rig.has("place"):return
 sync(rig)
 drop(rig)
 if rig.has("shadow"):
  rig.shadow.layers=1
  rig.shadow.rotation.y=-rig.yaw
 if rig.model.get("marine",false):rig.frame=-1

# Share instance data, including pose and turn interpolation, without a
# second per-soldier upload. The cast never enters the owner-outline pass.
func cast_figures(batch:Batch,source:ShaderMaterial):
 var shade=ShaderMaterial.new()
 shade.shader=preload("res://march_shadow.gdshader")
 for key in ["sheet","cells","anchor","size","strides","stride_length","work_frames","shots","colors"]:
  var value=source.get_shader_parameter(key)
  if value!=null:shade.set_shader_parameter(key,value)
 shade.render_priority=-5
 var node=MultiMeshInstance3D.new()
 node.multimesh=batch.mesh
 node.material_override=shade
 node.layers=1
 node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 add_child(node)

func sheet_for(rig,name)->Batch:
 if not sheets.has(name):
  var m=rig.model
  var c=m.clips
  var mat=ShaderMaterial.new()
  mat.shader=soldier_shader
  mat.render_priority=1
  mat.set_shader_parameter("sheet",vis.picture(name))
  mat.set_shader_parameter("sight",vis.fog)
  mat.set_shader_parameter("cells",Vector2(m.dirs,m.poses))
  mat.set_shader_parameter("anchor",m.anchor)
  mat.set_shader_parameter("size",float(m.span))
  mat.set_shader_parameter("strides",float(c.strides))
  mat.set_shader_parameter("stride_length",float(c.strideLength))
  mat.set_shader_parameter("work_frames",float(c.get("workFrames",1)))
  if not c.has("work"):mat.set_shader_parameter("shots",Vector4(c.aim,c.fire,c.get("lowFire",c.fire),c.get("low",c.idle)))
  mat.set_shader_parameter("colors",team_colors)
  sheets[name]=Batch.new(self,vis.quad,mat,true,3)
  cast_figures(sheets[name],mat)
  if full_geometry and STRESS_SHEETS.has(name):sheets[name].node.layers=0
 return sheets[name]

func flight_shadow(body):
 return Color(body.scale.x,maxf(0.,body.position.y),0.,0.)

# Copy the pose of a unit that visuals.update() just moved.
func feed(rig):
 var p:Place=rig.place
 var at=p.root.transform
 if p.shade>=0:
  var s=rig.shadow
  var yaw:float=rig.yaw
  var xy=Vector3(at.origin.x,at.origin.z,yaw)
  p.caster.set_transform(p.shade,Transform3D(xy,xy,Vector3(0.,1.,at.origin.y),Vector3(rig.gun,rig.gun,0.)))
  var values=Color(s.scale.x,s.scale.z,s.position.x,s.position.z)
  if p.caster!=shadows:values=flight_shadow(p.body)
  p.caster.set_custom(p.shade,values)
 at*=p.body.transform
 for i in p.parts.size():
  var part=p.parts[i]
  p.slots[i].set_transform(p.spots[i],at*part.transform if part.visible else NOWHERE)

# Aircraft, ships and buildings: one unit, one frame.
func present(u,dt:float,time:float):
 var rig=vis.objs.get(int(u[0]))
 # Finished buildings without moving parts wait for news.
 if rig!=null and is_same(rig.get("row"),u):return
 vis.update(u,dt,time)
 rig=vis.objs.get(int(u[0]))
 if rig==null:return
 if u[1]=="pipe" and u[9]<=0:
  if not rig.has("place"):adopt(rig,u,vis.unit_defs.pipe)
  rig.row=u
 if rig.has("place"):feed(rig)
 elif rig.model and rig.model.get("flat",false) and rig.has("tile") and not rig.tile.has("anim") and not rig.has("mount") and u[9]<=0:rig.row=u

# ---- Peacetime: soldiers with nothing to do follow a passing hero with their
# eyes and salute the leader. Drawn only: no order, target or stance changes, and
# every PC may show it differently.
const GREET_RANGE=3.6
const GLANCE_EVERY=230
const GLANCE_LASTS=26
# Parked turrets sweep the horizon, one vehicle after another.
const SCAN_EVERY=420
const SCAN_LASTS=130
const GREET_KINDS={"president":true,"prophet":false,"invoker":false}
# [position, seat, salute, tick it last walked] by hero id.
var heroes={}
# Immutable current watch-owned rows, grouped only for a synchronous plot
# slice. Direct or replaced sources always retain the original lookup.
var gaze_slice_active=false
var gaze_slice_source={}
var gaze_slice_by_seat={}
const GAZE_EMPTY=[]
# Seats whose soldiers cheer: the winners, once the match is over.
var jubilant={}
func watch_heroes(rows,following,tick:float):
 var seen={}
 for u in rows:
  if not GREET_KINDS.has(u[1]) or u[7]<=0 or u[9]:continue
  var id=int(u[0])
  var b=following.get(id)
  if b==null:b=u
  var old=heroes.get(id)
  var walked=tick if int(b[11])==1 or (old!=null and old[0].distance_squared_to(Vector2(b[3],b[4]))>.0004) else (old[3] if old!=null else -99.)
  var meta=[Vector2(b[3],b[4]),int(b[2]),GREET_KINDS[u[1]],walked]
  meta.make_read_only()
  seen[id]=meta
 seen.make_read_only()
 heroes=seen

func begin_gaze_slice():
 end_gaze_slice()
 # watch_heroes constructs immutable rows and a fresh immutable dictionary.
 # An external/direct mutable dictionary (including nested arrays) is not
 # an eligible source; do not assume its membership remains unchanged.
 if not heroes.is_read_only() or heroes.size()<2:return
 var grouped={}
 for h in heroes.values():
  if not h is Array or h.size()<4 or not h.is_read_only() or not h[1] is int:return
  var seat=h[1]
  if not grouped.has(seat):grouped[seat]=[]
  grouped[seat].append(h)
 gaze_slice_source=heroes
 gaze_slice_by_seat=grouped
 gaze_slice_active=true

func end_gaze_slice():
 if not gaze_slice_active:return
 gaze_slice_active=false
 gaze_slice_source={}
 gaze_slice_by_seat={}

# Answers true when this soldier's manner changed and it must be drawn again.
func greet(p:Place,a,b,id:int,t1:float,glance:bool=false)->bool:
 var c=p.clips
 # Gun crews stay on the tube. Workers look up but have no salute.
 var worker:bool=b[1]=="worker"
 if not c.has("salute") and not worker:return false
 var idle:bool=int(b[11])==0 and not (b.size()>28 and b[28]=="stand") and t1-p.fired>45. and b[16]==a[16]
 var cheer:bool=not worker and jubilant.has(int(b[2]))
 # Moving, non-cheering actors with no active glance already return false.
 if not idle and not cheer and not p.gazing and not p.cheering:return false
 var before=[p.gazing,p.cheering,p.greet_from,p.greet_to,p.gaze]
 p.cheering=cheer
 if cheer:
  # Everyone faces out of the screen for the final picture.
  p.gazing=true
  p.gaze=PI*.25+(id%5-2)*.22
  return true
 var near=null
 var best=GREET_RANGE*GREET_RANGE
 if idle and not cheer:
  var at=Vector2(b[3],b[4])
  var visible=gaze_slice_by_seat.get(int(b[2]),GAZE_EMPTY) if gaze_slice_active and is_same(heroes,gaze_slice_source) else heroes.values()
  for h in visible:
   if h[1]!=int(b[2]) or t1-h[3]>14.:continue
   var d=at.distance_squared_to(h[0])
   if d<best and d>.01:
    best=d
    near=h
 if near!=null:
  var want=atan2(near[0].y-float(b[4]),near[0].x-float(b[3]))
  if not p.gazing:p.gaze=b[5]
  # Heads and shoulders come round at a walking hero's pace.
  p.gaze+=clampf(angle_difference(p.gaze,want),-.55,.55)
  if near[2] and not worker:
   if p.greet_to<t1:p.greet_from=t1+float(id*7%5)
   p.greet_to=t1+9.
  p.gazing=true
 elif glance and idle and t1>=p.greet_to:
  if not p.gazing:p.gaze=b[5]
  var aside=float(b[5])+(.75 if (id+int(t1)/GLANCE_EVERY)%2 else -.75)
  p.gaze+=clampf(angle_difference(p.gaze,aside),-.16,.16)
  p.gazing=true
 elif p.gazing:
  # Finish the salute, then turn back to where he was looking.
  var home=angle_difference(p.gaze,float(b[5]))
  if not idle:
   p.gazing=false
   p.greet_to=-1.
  elif t1>=p.greet_to:
   p.gaze+=clampf(home,-.4,.4)
   p.gazing=absf(home)>.4
 return p.gazing or before!=[p.gazing,p.cheering,p.greet_from,p.greet_to,p.gaze]

# Soldiers and hulls: one unit, one step of the match, from row a to row b.
# Answers false for a unit that needs present() instead.
func plot(u,a,b,t0:float,t1:float,time:float)->bool:
 var id:=int(u[0])
 var rig=vis.objs.get(id)
 if rig==null:
  vis.update(u,0.,time)
  rig=vis.objs.get(id)
  if rig==null:return false
 if rig.has("dropping") and not vis.Arrivals.active(u) and (b==null or not vis.Arrivals.active(b)):
  vis.Arrivals.clear(rig)
  rig.body.position.y=0.
  rig.erase("dropping")
  adopt(rig,u,vis.unit_defs[u[1]])
 var p=rig.get("place")
 if p==null:return false
 if p.kind==OTHER:return false
 if b==null:b=u
 if a==null:a=b
 var reaction_key=-1.
 if p.kind==SOLDIER and p.clips.has("fall") and p.clips.has("fallFrames") and not vis.surge_reactions.is_empty() and vis.surge_reactions.has(id):reaction_key=float(vis.surge_reactions[id].x)
 # A soldier at rest glances aside now and then, each in his own time.
 var glance:bool=(int(t1)+id*53)%GLANCE_EVERY<GLANCE_LASTS
 var manner:bool=p.kind==SOLDIER and (glance or p.gazing or p.cheering or not heroes.is_empty() or not jubilant.is_empty()) and greet(p,a,b,id,t1,glance)
 var same_rows:bool=is_same(p.a,a) and is_same(p.b,b) and p.surge_key==reaction_key
 p.surge_key=reaction_key
 var deck_changed:bool=p.deck_version!=vis.deck_version
 var sweep:bool=p.scans and (int(t1)+id*97)%SCAN_EVERY<SCAN_LASTS
 if same_rows and not manner and not sweep and not deck_changed and (not p.busy or t0==p.t0 and t1==p.t1):return true
 p.deck_version=vis.deck_version
 var fresh:bool=p.a==null
 if fresh:
  p.ground1=vis.deck_height(a[3],a[4])
  p.gun1=a[6]
 elif t0!=p.t0:
  p.ground0=p.ground1
  p.pitch0=p.pitch1
  p.roll0=p.roll1
  p.lift0=p.lift1
  p.scan0=p.scan1
 p.t0=t0
 p.t1=t1
 p.a=a
 p.b=b
 var x0:float=a[3]
 var z0:float=a[4]
 var x1:float=b[3]
 var z1:float=b[4]
 if not vis.decks.is_empty():p.ground1=vis.deck_height(x1,z1)
 else:p.ground1=0.
 if fresh:p.ground0=p.ground1
 elif deck_changed:p.ground0=vis.deck_height(x0,z0)
 # A deck change may regenerate the same step. Count a shot once for it.
 # The existing leader atlases have no authored melee clip. Do not show
 # rifle recoil as a punch; retain the genuine idle/run/fall poses.
 if b[1]!="president" and b[16]!=a[16] and (not same_rows or p.fired!=t1):
  p.fired=t1
  rig.shots=rig.get("shots",0)+1
 var first:=Vector3(x0,z0,a[5])
 var last:=Vector3(x1,z1,b[5])
 if p.kind==SOLDIER:
  if p.gazing:
   first.z=p.look0 if p.look_tick==t0 else p.look1
   last.z=p.gaze
   p.look0=first.z
   p.look1=last.z
   p.look_tick=t0
  else:p.look1=b[5]
  p.frame=Transform3D(first,last,Vector3(t0,t1,p.ground1),Vector3.ZERO)
  dress(rig,p,a,b,id,t0)
 else:
  roll(rig,p,a,b,first,last,t0,t1,id)
 if p.shade>=0:p.caster.set_transform(p.shade,p.frame)
 # A selected unit can enter the view without a selection change.
 if p.mark>=0 or (fresh and picked.has(id)):mark(rig,b)
 return true

func dress(rig,p:Place,a,b,id:int,t0:float):
 var c=p.clips
 var walk:bool=a[10]!=b[10] or int(b[11])==1
 var action:int=1 if walk else int(b[11])
 var pose:float=c.idle
 var mode:=0.
 var third:=Vector3(a[10],b[10],p.fired)
 var texture=rig.model.get("texture","marine")
 if walk:
  mode=1.
  pose=c.run
 if c.has("work"):
  # Custom packs retain their last trade while off duty.
  if action==2 or not vis.db.civ_keys.has(int(rig.civ)):rig.trade=vis.worker_trade(c,b)
  if walk and b[12]:pose=c.carry
  elif not walk:
   mode=3.
   third.x=c.work
   if action==2:
    mode=2.
    pose=c.work
    third.x=id%64
  if rig.model.has("looks"):texture=rig.model.looks[posmod(int(rig.get("trade",rig.look)),rig.model.looks.size())].texture
 elif not walk and action==0 and b.size()>28 and b[28]=="stand":
  if p.knelt<0.:p.knelt=t0
  mode=4.
  pose=c.kneel
  third.x=p.knelt
 if mode!=4.:p.knelt=-1.
 if p.cheering:
  mode=7.
  pose=c.cheer
  third.x=id*5%7
 elif mode==0. and p.gazing and p.greet_to>=t0:
  mode=6.
  pose=c.salute
  third=Vector3(p.greet_from,p.greet_to,p.fired)
 if p.surge_key>=0. and vis.surge_reactions.has(id):
  var reaction=vis.surge_reactions[id]
  mode=5.
  pose=c.fall
  third=Vector3(reaction.x,reaction.y,c.fallFrames)
 var sheet:=sheet_for(rig,texture)
 if p.sheet!=sheet:
  if p.sheet!=null:p.sheet.give(p.spot)
  p.sheet=sheet
  p.spot=sheet.take()
 # Cache the sheet's inputs for effects that need the live muzzle.
 p.base_pose=pose
 p.pose_mode=int(mode)
 p.frame.origin=third
 sheet.set_transform(p.spot,p.frame)
 sheet.set_custom(p.spot,Color(pose,mode,int(b[2]),0.))

func roll(rig,p:Place,a,b,first:Vector3,last:Vector3,t0:float,t1:float,id:int=0):
 var seconds:=maxf((t1-t0)*.1,.02)
 # The hull squats when it pulls away, dips when it stops and leans in turns.
 var now:=((last.x-first.x)*cos(last.z)+(last.y-first.y)*sin(last.z))/seconds
 var turning:=clampf(angle_difference(first.z,last.z)/seconds,-3.,3.)
 var pitch:=clampf(.016*clampf((now-p.speed)/maxf(seconds,.1),-6.,6.),-.06,.06)
 var side:=clampf(-p.lean*turning*absf(now)*.35,-.07,.07)
 var away:bool=now>.25 and p.speed<.05 and t1-t0<5.
 p.speed=now
 if p.scans:
  # Only with the engine idling and the gun at rest over the bow.
  var look:=0.
  var phase:=(int(t1)+id*97)%SCAN_EVERY
  if now==0. and phase<SCAN_LASTS and int(b[11])==0 and t1-p.fired>60. and a[6]==b[6]:
   look=sin(TAU*float(phase)/float(SCAN_LASTS))*(.75 if id%2 else -.75)
  # Orders and targets bring the gun back in a hurry, a shot at once.
  p.scan1=0. if p.fired==t1 else move_toward(p.scan0,look,(.55 if look!=0. else 2.4)*seconds)
 p.pitch1=lerpf(p.pitch0,pitch,.5) if absf(p.pitch0)>.002 or pitch!=0. else 0.
 p.roll1=lerpf(p.roll0,side,.5) if absf(p.roll0)>.002 or side!=0. else 0.
 if p.raise>0.:
  # Raise the gun as the shot comes up; lower it a while after the last.
  var want:=p.raise if t1-p.fired<45. else 0.
  p.lift1=p.raise if p.fired==t1 else move_toward(p.lift0,want,1.6*seconds)
 p.busy=p.pitch1!=0. or p.roll1!=0. or p.lift1!=0. or p.lift0!=0. or p.speed!=0. or p.scan0!=0. or p.scan1!=0.
 var ground:=floorf(p.lift1*64.)*64.+floorf(p.lift0*64.)+clampf((p.ground0+p.ground1)*.5,0.,.98)
 p.frame=Transform3D(first,last,Vector3(t0,t1,ground),Vector3(a[6]+p.scan0,b[6]+p.scan1,p.fired))
 var tilt:=Color(p.pitch0,p.pitch1,p.roll0,p.roll1)
 for i in p.slots.size():
  var batch:=p.slots[i]
  batch.set_transform(p.spots[i],p.frame)
  batch.set_custom(p.spots[i],tilt)
 # Dust and cabin lights are nodes of their own.
 var dusty:bool=absf(p.speed)>.35 and not vis.throttle
 if (away or absf(now)>.15) and not vis.throttle:
  if away:
   # Black diesel smoke as the driver opens the throttle.
   var stern:=Vector3(first.x-cos(last.z)*p.half*.95,p.ground0+.28,first.y-sin(last.z)*p.half*.95)
   for i in 3:vis.fx.puff(stern,Vector3(-cos(last.z)*.35,.55+.15*i,-sin(last.z)*.35),vis.fx.clock+.11*i,1.9,.18,.85,Color(.15,.14,.13,.58),1.4,.34)
  if absf(now)>.15 and p.ground1==0. and p.ground0==0.:
   treads.roll(vis,id,Vector2(last.x,last.y),p.wide,p.tracks,vis.fx.clock)
 if dusty or rig.has("trail"):
  var back:=Vector3(-cos(last.z),0.,-sin(last.z))
  vis.leave_trail(rig,dusty,false,Vector3(first.x,p.ground0,first.y)+back*p.half,back)
 var lit:=false
 if p.carry:
  vis.load_lights(rig,b,vis.unit_defs[b[1]])
  lit=rig.get("lit",0)>0
 if lit:followers[rig.look]=rig
 else:followers.erase(rig.look)

# Where the unit is right now, for whatever is not drawn by a batch: muzzles,
# health bars over the panel, dust, lights and the wreck it leaves.
func sync(rig):
 var p=rig.get("place")
 if p==null or p.kind==OTHER or p.a==null:return
 var a=p.a
 var b=p.b
 var t:=clampf((clock-p.t0)/maxf(p.t1-p.t0,.001),0.,1.4)
 rig.yaw=lerp_angle(p.look0,p.look1,t) if p.gazing else lerp_angle(a[5],b[5],t)
 rig.gun=lerp_angle(a[6],b[6],t)+lerpf(p.scan0,p.scan1,t)
 var since:float=(clock-p.fired)*.1
 rig.fire=maxf(0.,since)
 var height:float=p.ground1 if p.kind==SOLDIER else (p.ground0+p.ground1)*.5
 p.root.position=Vector3(lerpf(a[3],b[3],t),height,lerpf(a[4],b[4],t))
 if p.kind==SOLDIER:
  rig.pose=soldier_pose(p,t,since)
  return
 var rel:float=rig.gun-rig.yaw
 var lift:=lerpf(p.lift0,p.lift1,t)
 rig.elev=lift
 p.body.rotation=Vector3(lerpf(p.roll0,p.roll1,t),-rig.yaw,lerpf(p.pitch0,p.pitch1,t))
 if p.turret>=0:
  p.parts[p.turret].rotation.y=-rel
  if p.barrel>=0:vis.pose_barrel(rig,lift,p.recoil*pow(maxf(0.,1.-rig.fire/.24),2.))
  else:p.parts[p.turret].rotation.z=lift

# Mirror the sprite shader when a projectile or a death needs the pose on
# the CPU. This runs for effects, while the GPU animates the full crowd.
func soldier_pose(p:Place,t:float,since:float)->int:
 var c=p.clips
 var pose=int(p.base_pose)
 var data=p.frame.origin
 var low=0.
 match p.pose_mode:
  1:pose+=posmod(floori(lerpf(data.x,data.y,t)*c.strides/c.strideLength),int(c.strides))
  2:pose+=posmod(floori(clock*.9)+int(data.x),int(c.workFrames))
  3:
   if since>=0. and since<.6:pose=int(data.x)+mini(int(c.workFrames)-1,floori(since/.6*c.workFrames))
  4:
   low=maxf(0.,(clock-data.x)*.1)
   pose=mini(int(c.low),pose+floori(minf(low,.26)/.065))
  5:
   return preload("res://surge_animation.gd").frame(data.x,data.y,clock,int(c.fall),int(c.fallFrames))
  6:
   var held:=minf(clock-data.x,data.y-clock)
   return int(c.idle) if held<0. else pose+int(held>=1.3)
  7:return pose+posmod(floori(Time.get_ticks_msec()*.0032+data.x*.31),2)
 if not c.has("work") and since>=0.:
  if since<.105:pose=int(c.lowFire if low>.16 else c.fire)
  elif p.pose_mode==0 and since<.64:pose=int(c.aim)
 return pose

func advance(now:float):
 clock=now
 RenderingServer.global_shader_parameter_set("battle_clock",now)
 for rig in followers.values():sync(rig)
 if full_geometry:
  for rig in benchmark_soldiers.values():show_geometry(rig)

# Only selected units own a health bar, regardless of team or damage.
var picked={}
var picked_ids=[]
var home_seat=0
func mark(rig,u):
 var p=rig.get("place")
 if p==null or p.kind==OTHER:return
 var id=int(u[0])
 if not picked.has(id):
  if p.mark>=0:
   marks.give(p.mark)
   p.mark=-1
  return
 if p.mark<0:p.mark=marks.take()
 marks.set_transform(p.mark,Transform3D(p.frame.basis,Vector3.ZERO))
 # Keep each health bar. The HUD draws one ring around the whole squad.
 var ring=not (u.size()>36 and u[36])
 marks.set_custom(p.mark,Color(clampf(float(u[7])/u[8],0.,1.),int(ring)+(2 if vis.unit_defs[u[1]].get("armor",false) else 0)+(0 if int(u[2])==home_seat else 4),int(u[2]),0.))

func choose(ids,seat):
 # Input can edit the array in place or replace it with an identical copy.
 # A size check and subset test would miss [a,b] becoming [a,a].
 if seat==home_seat and ids==picked_ids:return
 picked_ids=ids.duplicate()
 var current={}
 for id in ids:current[id]=true
 # Reordering a group or repeating an ID doesn't change its live marks.
 if seat==home_seat and current==picked:return
 var stale=picked
 picked=current
 home_seat=seat
 for id in picked:stale[id]=true
 for id in stale:
  var rig=vis.objs.get(id)
  if rig!=null and rig.has("place") and rig.place.b!=null:mark(rig,rig.place.b)

# Whether the marks batch already shows this unit's bar and ring.
func marks_unit(id):
 var rig=vis.objs.get(id)
 if rig==null:return false
 var p=rig.get("place")
 return p!=null and p.kind!=OTHER

# ---- Trees, bushes and ore ---------------------------------------------------
# They only change when somebody works them, so each is written once. Answers
# the record visuals.gd keeps in place of nodes.
var scenery={}
var leaves:Batch
func plant(o,kind:int,stage:int,s:float,spread:Vector2,offset:float,canopy:Material)->Dictionary:
 var at:=Vector3(o[1],0.,o[2])
 var plot_at:=Vector3(o[1],o[2],0.)
 var row:=Transform3D(plot_at,plot_at,Vector3(0.,1.,0.),Vector3(0.,0.,-9999.))
 var rig={"tree":true,"detailed":vis.detailed_nature,"at":at,"spots":[]}
 var shade:=shadows
 if canopy:
  if not scenery.has(canopy):scenery[canopy]=Batch.new(self,vis.shadow_plane,canopy,false,1)
  shade=scenery[canopy]
 var i:=shade.take()
 if canopy:
  # A fixed world transform keeps the shadow independent of trunk yaw.
  var pos=at+Vector3(-offset*s,.006,.42*offset*s)
  shade.set_transform(i,Transform3D(Basis.from_scale(Vector3(s*spread.x,1.,s*spread.y)),pos))
 else:
  shade.set_transform(i,row)
  shade.set_custom(i,Color(s*spread.x,s*spread.y,-offset*s,.42*offset*s))
 rig.spots.append([shade,i])
 if vis.detailed_nature:
  var shape=vis.grove.model(kind,stage)
  if not scenery.has(shape):scenery[shape]=Batch.new(self,shape,vis.grove.material,false,1,true)
  var b:Batch=scenery[shape]
  var j:=b.take()
  rig.mesh=shape
  rig.pose=Transform3D(Basis(Vector3.UP,fposmod(o[1]*2.4+o[2]*1.37,TAU)).scaled(Vector3.ONE*s),at)
  b.set_transform(j,rig.pose)
  rig.spots.append([b,j])
  return rig
 var n=vis.nature
 if leaves==null:
  var mat=ShaderMaterial.new()
  mat.shader=soldier_shader
  mat.set_shader_parameter("sheet",vis.picture("nature"))
  mat.set_shader_parameter("sight",vis.fog)
  mat.set_shader_parameter("cells",Vector2(n.cols,n.rows))
  mat.set_shader_parameter("anchor",n.anchor)
  mat.set_shader_parameter("size",float(n.span))
  mat.set_shader_parameter("colors",team_colors)
  leaves=Batch.new(self,vis.quad,mat,true,1)
  cast_figures(leaves,mat)
 var cell:=int(n.kinds[str(kind)][stage])
 var cols:=int(n.cols)
 # The sheet's column takes the place of a soldier's heading.
 row.basis.x.z=float(cell%cols)*TAU/cols
 row.basis.y.z=row.basis.x.z
 var j:=leaves.take()
 leaves.set_transform(j,row)
 leaves.set_custom(j,Color(floorf(cell/float(cols)),0.,0.,s))
 rig.spots.append([leaves,j])
 return rig

func uproot(rig):
 rig.gone=true
 for spot in rig.spots:spot[0].give(spot[1])
