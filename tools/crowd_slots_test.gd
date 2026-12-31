extends SceneTree
# Empty places in the unit batches. Batches whose instance rows carry a step of
# the match read an all-zero row as a unit standing at the map's corner, so a
# place nobody holds, new or given back, must point far off the map.
func fail(text)->bool:
 printerr("ERROR: "+text)
 quit(1)
 return true
class Field:
 var palette=[Color.BLUE,Color.RED]
 var fog:ImageTexture
 func _init():
  var sight=Image.create_empty(4,4,false,Image.FORMAT_L8)
  sight.fill(Color.WHITE)
  fog=ImageTexture.create_from_image(sight)
 var shadow_plane=QuadMesh.new()
 var quad=QuadMesh.new()
 var deck_version=0
 var decks=[]
 var objs={}
 var surge_reactions={} # Same empty/default reaction state as Visuals.
 var unit_defs={"rifle":{},"mg":{},"rocket":{},"tank":{"armor":true}}
 func deck_height(_x,_y):return 0.

func check_marks(crowd,seat):
 var id=7+seat
 var k="tank" if seat else "rifle"
 var row=[id,k,seat,5.,5.,0.,0.,100,100,0,0.,0,false,false,0,"idle",-100]
 var rig={"look":id,"model":{}}
 # Select offscreen, pan to the unit twice without changing the selection,
 # then deselect. Full health must not prevent a fresh batch slot.
 crowd.choose([id],0)
 for i in 2:
  var p=crowd.Place.new()
  p.kind=crowd.HULL if seat else crowd.SOLDIER
  p.clips={"idle":0.}
  rig.place=p
  crowd.vis.objs[id]=rig
  if not crowd.plot(row,row,row,0.,1.,0.):return false
  crowd.choose([id],0)
  if p.mark<0 or crowd.marks.used!=1:return false
  if i==0:
   crowd.drop(rig)
   crowd.vis.objs.erase(id)
   continue
  crowd.choose([],0)
  if p.mark>=0:return false
  var hurt=row.duplicate()
  hurt[7]=1
  crowd.plot(hurt,row,hurt,1.,2.,0.)
  if p.mark>=0:return false
  crowd.choose([id],0)
  if p.mark<0:return false
  crowd.choose([],0)
  if p.mark>=0:return false
  crowd.drop(rig)
  crowd.vis.objs.erase(id)
 return true

# A reaction-only snapshot may reuse identical actor rows. Verify the
# actual batched draw path changes its pose and then restores idle while
# keeping the stable batch handle and selection marker.
func check_surge(crowd,role="rifle"):
 var id=42
 var row=[id,role,0,5.,5.,0.,0.,86,100,0,0.,0,false,false,0,"idle",-100]
 var p=crowd.Place.new()
 p.kind=crowd.SOLDIER
 var atlas=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var authored=atlas.catalog[role].clips
 if authored.fall!=20 or authored.fallFrames!=11:return false
 p.clips={"idle":float(authored.idle),"fall":float(authored.fall),"fallFrames":float(authored.fallFrames)}
 var rig={"look":id,"model":{},"place":p}
 crowd.vis.objs[id]=rig
 crowd.choose([id],0)
 if not crowd.plot(row,row,row,0.,1.,0.) or p.pose_mode!=0 or p.mark<0:return false
 var handle=p.spot
 var marker=p.mark
 crowd.vis.surge_reactions[id]=Vector2(10.,32.)
 if not crowd.plot(row,row,row,0.,1.,0.) or p.pose_mode!=5 or p.spot!=handle or p.mark!=marker:return false
 if p.frame.origin!=Vector3(10.,32.,11.) or p.sheet.customs[p.sheet.slot(handle)]!=Color(20.,5.,0.,0.):return false
 for sample in [[9.,0],[10.,20],[20.,30],[27.,25],[32.,0]]:
  crowd.clock=sample[0]
  var pose=crowd.soldier_pose(p,0.,-1.)
  if sample[0]==27.:
   if pose<=20 or pose>=30:return false
  elif pose!=sample[1]:return false
 crowd.vis.surge_reactions.erase(id)
 if not crowd.plot(row,row,row,0.,1.,0.) or p.pose_mode!=0 or p.surge_key!=-1. or p.spot!=handle or p.mark!=marker:return false
 if p.sheet.customs[p.sheet.slot(handle)]!=Color(0.,0.,0.,0.):return false
 crowd.choose([],0)
 crowd.drop(rig)
 crowd.vis.objs.erase(id)
 return crowd.marks.used==0

# Start with a 2,000-unit crowd, then pan/cull nineteen out of every
# twenty instances (including many interior holes). Each survivor keeps its
# handle, animated pose and instance data, but only the live rows get drawn.
func check_packed(batch,tinted):
 var handles:Array[int]=[]
 for i in 2000:
  var handle:int=batch.take()
  handles.append(handle)
  batch.set_transform(handle,Transform3D(Basis.IDENTITY,Vector3(i+1.,i%6,i%13)))
  if tinted:batch.set_custom(handle,Color(i*.125,i%5,i%11,i*.25))
 if batch.mesh.visible_instance_count!=2000:return false
 for i in handles.size():
  if i%20!=19:batch.give(handles[i])
 if batch.used!=100 or batch.mesh.visible_instance_count!=100:return false
 var seen={}
 for i in range(19,handles.size(),20):
  var handle=handles[i]
  var slot:int=batch.slot(handle)
  if slot<0 or slot>=100 or seen.has(slot):return false
  seen[slot]=true
  var pose=Transform3D(Basis.IDENTITY,Vector3(i+1.,i%6,i%13))
  if batch.transforms[slot]!=pose:return false
  var ink=Color(i*.125,i%5,i%11,i*.25)
  if tinted and not batch.customs[slot].is_equal_approx(ink):return false
  # The dummy driver always reads back identity/transparent black.
  if DisplayServer.get_name()!="headless":
   if not batch.mesh.get_instance_transform(slot).is_equal_approx(pose):return false
   if tinted and not batch.mesh.get_instance_custom_data(slot).is_equal_approx(ink):return false
   if batch.mesh.use_colors and not batch.mesh.get_instance_color(slot).is_equal_approx(Color.WHITE):return false
  var moved=Transform3D(Basis.IDENTITY,Vector3(i+2.,1.,2.))
  batch.set_transform(handle,moved)
  if batch.transforms[slot]!=moved:return false
 var recycled:int=batch.take()
 if recycled!=handles[1998] or batch.slot(recycled)!=100:return false
 if batch.transforms[100]!=batch.hide:return false
 if tinted and batch.customs[100]!=Color(0.,0.,0.,0.):return false
 batch.give(recycled)
 for i in range(19,handles.size(),20):batch.give(handles[i])
 return batch.used==0 and batch.mesh.visible_instance_count==0 and batch.free.size()==2000

func check_pictures(crowd):
 var pictures=crowd.pictures
 var Pictures=load("res://pictures.gd")
 # Check the estimator against Godot's real mipmapped image sizes.
 for size in [Vector2i(1,1),Vector2i(2,7),Vector2i(9,13),Vector2i(112,80)]:
  var bytes=0
  for format in [Image.FORMAT_RGBA8,Image.FORMAT_RG8]:
   var img=Image.create_empty(size.x,size.y,false,format)
   img.generate_mipmaps()
   bytes+=img.get_data_size()
  if bytes!=Pictures.sheet_bytes(size):return false
 var model=BoxMesh.new()
 var paint=ShaderMaterial.new()
 paint.shader=preload("res://hull.gdshader")
 var key=[model,paint.get_shader_parameter("tops")]
 # Drive start() directly with less than one sheet left. Nothing is drawn
 # and no atlas should be charged against the cap.
 pictures.bytes=Pictures.MOST_BYTES-1
 pictures.albums[key]=null
 pictures.start([key,model,paint])
 if pictures.job!=null or pictures.bytes!=Pictures.MOST_BYTES-1 or pictures.of(model,paint)!=false:return false
 # An already queued request at the exact cap must resolve, not keep
 # busy() (and the performance measurement) waiting forever.
 pictures.bytes=Pictures.MOST_BYTES
 pictures.albums[key]=null
 pictures.waiting.append([key,model,paint])
 pictures._process(0.)
 if pictures.busy() or pictures.of(model,paint)!=false:return false
 var batch=crowd.Batch.new(crowd,model,paint,true,1)
 crowd.posing.append(batch)
 crowd.develop(1.)
 return crowd.posing.is_empty() and batch.mesh.mesh==model and batch.node.material_override==paint

func _init():
 var Crowd=load("res://crowd.gd")
 var parent=Node3D.new()
 root.add_child(parent)
 var steps=Crowd.Batch.new(parent,BoxMesh.new(),StandardMaterial3D.new(),true,1)
 var plain=Crowd.Batch.new(parent,BoxMesh.new(),StandardMaterial3D.new(),false,1)
 if steps.hide!=Crowd.AWAY and fail("an empty place in a step batch reads as the map's corner"):return
 if plain.hide!=Crowd.NOWHERE and fail("an empty place in a plain batch is not collapsed"):return
 # Read AWAY the way crowd.gdshaderinc does: the start and end of the step.
 var at=Vector2(Crowd.AWAY.basis.x.x,Crowd.AWAY.basis.x.y)
 if (at.length()<10000. or Vector2(Crowd.AWAY.basis.y.x,Crowd.AWAY.basis.y.y)!=at) and fail("hidden units would stand on the map"):return
 for i in 40:steps.take()
 steps.give(5)
 if steps.take()!=5 and fail("a place given back is not reused"):return
 for spec in [[true,true],[true,false],[false,true],[false,false]]:
  var batch=Crowd.Batch.new(parent,BoxMesh.new(),StandardMaterial3D.new(),spec[0],1,spec[1])
  if not check_packed(batch,spec[0]) and fail("draw rows not compact after culling or survivor pose changed"):return
 var field=Field.new()
 var crowd=Crowd.new(field)
 root.add_child(crowd)
 if crowd.shadows.node.material_override.get_shader_parameter("sight")!=field.fog and fail("crowd shadows did not bind the exact visibility texture"):return
 crowd.sheets.marine=Crowd.Batch.new(crowd,QuadMesh.new(),StandardMaterial3D.new(),true,1)
 if not check_pictures(crowd) and fail("photo queue or memory cap keeps a rejected request busy"):return
 for seat in [0,1]:
  if not check_marks(crowd,seat) and fail("selection bar missing or stale after panning for seat "+str(seat)):return
 if (not check_surge(crowd) or not check_surge(crowd,"mg") or not check_surge(crowd,"rocket")) and fail("batched infantry reaction failed to animate, clear or preserve selected handle"):return
 print("Pass: batched rifleman and specialist reactions use authored clips, recover pose on unchanged rows and keep stable selection")
 print("Pass: selected friendly and enemy health bars survive panning, deselection releases them")
 print("Pass: empty places in the unit batches stand far off the map, never in its corner")
 print("Pass: 2,000-to-100 packed draw rows retain all stable handles, poses and colors; empty batches draw zero rows")
 print("Pass: photo atlas memory cap counts both mipmapped sheets and rejects unfinishable requests")
 quit(0)
