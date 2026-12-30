extends RefCounted
# Authoritative per-recipient cues. This uses the existing organic magic atlas
# for light/healing; the narrow segmented rings are informational like squad
# selection rings. It is not a new model, geometry spell or replacement VFX.
# Crowd targets share one native moving batch. The fallback shares a native
# 2D batch per active status mask and zoom tier (normally only a few) plus
# two art batches. No per-effect scene nodes or heavy bursts.
const Art=preload("res://magic_vfx.gd")
const Crowd=preload("res://crowd.gd")
const GPU_SHADER=preload("res://unit_effect_marks.gdshader")
const HEAL_TICKS=15.
const COLORS=[Color("ff9963"),Color("f5dd80"),Color("82dfff"),Color("c7a6fb"),Color("83e7d9")]
const HEAL=Color("afeab3")
class Batch:
 var mesh=MultiMesh.new()
 var raw=PackedFloat32Array()
 var used=0
 func _init(shape):
  mesh.transform_format=MultiMesh.TRANSFORM_2D
  mesh.use_colors=true
  mesh.mesh=shape
 func clear():used=0
 func add(pt:Vector2,x:Vector2,y:Vector2,col:Color):
  var j=used*12
  if j+12>raw.size():raw.resize(maxi(16*12,raw.size()*2))
  raw[j]=x.x;raw[j+1]=y.x;raw[j+2]=0.;raw[j+3]=pt.x
  raw[j+4]=x.y;raw[j+5]=y.y;raw[j+6]=0.;raw[j+7]=pt.y
  raw[j+8]=col.r;raw[j+9]=col.g;raw[j+10]=col.b;raw[j+11]=col.a
  used+=1
 func flush(h,texture=null):
  if used==0:
   if mesh.instance_count:mesh.visible_instance_count=0
   return
  if mesh.instance_count!=raw.size()/12:
   mesh.instance_count=int(raw.size()/12)
  mesh.buffer=raw
  mesh.visible_instance_count=used
  h.draw_multimesh(mesh,texture)
var glow:Batch
var mend:Batch
var rings={}
# Crowd actors already have authoritative interpolation matrices. Reuse
# those in a separate native batch, only rewriting when the existing motion
# pipeline changes their step, or a new snapshot changes their effect.
# Ships/air/buildings and non-crowd rigs use the small canvas fallback.
var gpu_parent:Node3D
var gpu_batch
var gpu_entries={}
var gpu_ids={}
var requested={}
var last_rows=[]
var last_show=true
func sync_crowd(g,show_status=true,view_changed=false):
 var crowd=g.vis.get("crowd")
 if crowd==null:return
 if not is_instance_valid(gpu_parent) or gpu_parent!=crowd:
  gpu_parent=crowd
  gpu_entries.clear()
  gpu_batch=null
  view_changed=true
 var rows=g.state.get("unitEffects",[])
 # The report is sparse, absolute (no countdown changes), and often byte
 # identical for the full buff duration. Don't rescan or upload 2,000
 # stationary actors on every render frame or every identical snapshot.
 if not view_changed and show_status==last_show and rows==last_rows:return
 last_rows=rows
 last_show=show_status
 gpu_ids.clear()
 requested.clear()
 for row in rows:
  var id=int(row[0])
  var mask=int(row[1]) if show_status else 0
  # GL Compatibility may pack custom data in half precision. Use an exact
  # short wrapping tick, not a long absolute match clock in that field.
  var heal=float(posmod(int(row[2]),1024))+1. if row.size()>2 else 0.
  if mask==0 and heal==0.:continue
  requested[id]=Vector2(mask,heal)
  update_crowd_pose(g,id)
 for id in gpu_entries.keys():
  if not gpu_ids.has(id):
   gpu_batch.give(gpu_entries[id].slot)
   gpu_entries.erase(id)
func follow_crowd_pose(g,id:int):
 # During the regular step budget only the interpolation matrix changes;
 # avoid rebuilding status/HP/duration data for each affected soldier.
 if not is_instance_valid(gpu_parent) or gpu_parent!=g.vis.crowd:return
 var old=gpu_entries.get(id)
 if old==null:
  update_crowd_pose(g,id)
  return
 var rig=g.vis.objs.get(id)
 if not rig:return
 var place=rig.get("place")
 if place==null or place.kind==0 or place.a==null:return
 if old.frame!=place.frame:
  old.frame=place.frame
  gpu_batch.set_transform(old.slot,old.frame)
func update_crowd_pose(g,id:int):
 if not requested.has(id):return
 var rig=g.vis.objs.get(id)
 var u=g.units.get(id)
 if not rig or not u or u[7]<=0 or u[9]:return
 var place=rig.get("place")
 if place==null or place.kind==0 or place.a==null:return
 # Every actual crowd.plot changes this basis at most once per match step.
 # On frames with no state/view change, only its already scheduled affected
 # actors call here. The shader interpolates the rest without CPU uploads.
 gpu_ids[id]=true
 if gpu_batch==null:
  var mat=ShaderMaterial.new()
  mat.shader=GPU_SHADER
  mat.render_priority=8
  mat.set_shader_parameter("magic_atlas",Art.MAGIC)
  gpu_batch=Crowd.Batch.new(g.vis.crowd,g.vis.quad,mat,true,1)
 var frame:Transform3D=place.frame
 var row:Vector2=requested[id]
 var data=Color(row.x,row.y,int(g.db.types[u[1]].get("armor",false)),id%17)
 var old=gpu_entries.get(id)
 if old==null:
  old={"slot":gpu_batch.take(),"frame":frame,"data":data}
  gpu_entries[id]=old
  gpu_batch.set_transform(old.slot,frame)
  gpu_batch.set_custom(old.slot,data)
 else:
  if old.frame!=frame:
   old.frame=frame
   gpu_batch.set_transform(old.slot,frame)
  if old.data!=data:
   old.data=data
   gpu_batch.set_custom(old.slot,data)
func _init():
 glow=Batch.new(stamp_mesh(13))
 mend=Batch.new(stamp_mesh(8))
static func stamp_mesh(cell:int):
 var a=[]
 a.resize(Mesh.ARRAY_MAX)
 a[Mesh.ARRAY_VERTEX]=PackedVector2Array([Vector2(-.5,-.5),Vector2(.5,-.5),Vector2(-.5,.5),Vector2(.5,.5)])
 var p=Vector2(cell%4,int(cell/4))*.25
 # Inset half a texel; preserve the actual atlas transparent gutter.
 var low=p+Vector2.ONE*.00048828125
 var high=p+Vector2.ONE*(.25-.00048828125)
 a[Mesh.ARRAY_TEX_UV]=PackedVector2Array([low,Vector2(high.x,low.y),Vector2(low.x,high.y),high])
 a[Mesh.ARRAY_INDEX]=PackedInt32Array([0,1,2,2,1,3])
 var m=ArrayMesh.new()
 m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
 return m
static func ring_mesh(mask:int,tier:int):
 var a=[]
 a.resize(Mesh.ARRAY_MAX)
 var vertices=PackedVector2Array()
 var colors=PackedColorArray()
 var indices=PackedInt32Array()
 var active=[]
 for i in COLORS.size():
  if mask&(1<<i):active.append(COLORS[i])
 var count=active.size()
 var gap=0. if count==1 else .085
 var span=TAU/count-gap*2.
 var steps=maxi(6,ceili(40./count))
 # One multicolored informational ring per recipient (one instance, even
 # with five overlaps), not one draw or instance per active effect.
 var width=[.19,.080,.032][tier]
 for i in count:
  var offset=vertices.size()
  for k in steps+1:
   var theta=-PI*.5+i*TAU/count+gap+span*k/steps
   var axis=Vector2.from_angle(theta)
   for j in 4:
    vertices.append(axis*(1.+[-1.6,-.55,.55,1.6][j]*width))
    colors.append(Color(active[i],0. if j==0 or j==3 else 1.))
   if k<steps:
    for j in 3:
     var ix=offset+k*4+j
     indices.append_array(PackedInt32Array([ix,ix+4,ix+1,ix+1,ix+4,ix+5]))
 a[Mesh.ARRAY_VERTEX]=vertices
 a[Mesh.ARRAY_COLOR]=colors
 a[Mesh.ARRAY_INDEX]=indices
 var m=ArrayMesh.new()
 m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
 return m
func draw(g,show_status=true):
 clear()
 var rows=g.state.get("unitEffects",[])
 if rows.size()==gpu_ids.size():
  flush(g.hud)
  return
 var clock=minf(g.motion.cursor,float(g.state.tick))
 var low=rows.size()-gpu_ids.size()>240 or g.zoom<.65
 # Every report derives from current visible rows, including delta packets.
 # Do not remember old cues across fog, rewind, expiry, or death.
 for row in rows:
  var id=int(row[0])
  if gpu_ids.has(id) or not g.vis.objs.has(id):continue
  var u=g.units.get(id)
  if u==null or u[7]<=0 or u[9]:continue
  var d=g.db.types[u[1]]
  var band=g.band(u)
  var center:Vector2=band[0]
  var radius=clampf((23.*1.13 if d.get("armor",false) or d.get("sea",false) else 10.*.95)*g.zoom,5.,75.)
  if d.get("b",false):radius=clampf(float(d.size)*14.*g.zoom,8.,120.)
  if not Rect2(Vector2.ONE*-radius*3.,g.size+Vector2.ONE*radius*6.).has_point(center):continue
  var age=clock-float(row[2]) if row.size()>2 else HEAL_TICKS
  paint(center,radius,float(band[1]),int(row[1]) if show_status else 0,age,clock,id,low)
 flush(g.hud)
func clear():
 glow.clear()
 mend.clear()
 for b in rings.values():b.clear()
func flush(h):
 glow.flush(h,Art.MAGIC)
 for b in rings.values():b.flush(h)
 mend.flush(h,Art.MAGIC)
func paint(center:Vector2,radius:float,height:float,mask:int,heal_age:float,clock:float,id:int,low=false):
 if mask>0:
  var pulse=.8+.2*sin(clock*.24+float(id%17)*.37)
  var tint=Color.WHITE
  for i in COLORS.size():
   if mask&(1<<i):
    tint=COLORS[i]
    break
  # Heal already supplies the same ground wash. Avoid a redundant pass
  # when several thousand targets get a heal while under a buff.
  if (heal_age<0. or heal_age>=HEAL_TICKS) and not low:
   glow.add(center,Vector2(radius*2.75,0.),Vector2(0.,radius*1.25),Color(tint,.27*pulse))
  var tier=0 if radius<13. else 1 if radius<34. else 2
  var key=mask*3+tier
  if not rings.has(key):rings[key]=Batch.new(ring_mesh(mask,tier))
  rings[key].add(center,Vector2(radius,0.),Vector2(0.,radius*.5),Color(Color.WHITE,.87*pulse))
 if heal_age>=0. and heal_age<HEAL_TICKS:
  var phase=heal_age/HEAL_TICKS
  var strength=smoothstep(-.025,.12,phase)*(1.-smoothstep(.42,1.,phase))
  # Two restrained organic authored stamps anchored to each recipient.
  if not low:glow.add(center,Vector2(radius*(2.6+.35*phase),0.),Vector2(0.,radius*1.15),Color(HEAL,.64*strength))
  var width=clampf(radius*2.15,12.,105.)*(.78+.3*phase)
  var lift=minf(height*.62,radius*2.4)
  mend.add(center-Vector2(0.,lift*(.35+.65*phase)),Vector2(width,0.),Vector2(0.,width),Color(HEAL.lerp(Color.WHITE,.4),.83*strength))
