extends SceneTree

# Only load the visual data involved in the dog preview. No world, match,
# orders, network or unrelated geometry is created. Run after stock bake/import.
class DogArt extends "res://visuals.gd":
 func _init(parent):
  scene=parent
  db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
  db.built_in=db.nations.size()
  db.civ_keys={}
  for i in int(db.built_in):
   nation_art[i]=JSON.parse_string(FileAccess.get_file_as_string(art_file(i))).catalog if has_art(i) else {}
  for key in ["materials","tops","grain"]:
   var extension=".webp" if key=="materials" else ".png"
   textures[key]=load("res://art/"+key+extension)
  var models=[db.catalog.dog]
  for i in int(db.built_in):
   if nation_art[i].has("dog"):models.append(nation_art[i].dog)
  for model in models:
   textures[model.texture]=load("res://art/"+model.texture+".png")
  for code in db.colors:
   var color=Color(code)
   palette.append(color)
   var paint=ShaderMaterial.new()
   paint.shader=HULL_PAINT
   paint.set_shader_parameter("atlas",textures.materials)
   paint.set_shader_parameter("tops",textures.tops)
   paint.set_shader_parameter("grain_map",textures.grain)
   paint.set_shader_parameter("team",Vector3(color.r,color.g,color.b))
   team_mats.append(paint)
  fog=ImageTexture.create_from_image(clear_sky())

 # Load the actual stock dog mesh through the production decoder while
 # avoiding the remaining shared mesh records, retaining its original index.
 func load_dog_study():
  var idx=int(db.catalog.dog.studyMesh)
  var source=FileAccess.open("res://data/meshes.bin",FileAccess.READ)
  if not source:return false
  var record=PackedByteArray()
  for i in range(idx+1):
   var start=source.get_position()
   if start+20>source.get_length():return false
   source.seek(start+16)
   var packed=source.get_32()
   if packed<=0 or start+20+packed>source.get_length():return false
   if i==idx:
    source.seek(start)
    record=source.get_buffer(20+packed)
   else:source.seek(start+20+packed)
  source.close()
  var path="user://scout-dog-native-study.bin"
  var tmp=FileAccess.open(path,FileAccess.WRITE)
  if not tmp:return false
  tmp.store_buffer(record)
  tmp.close()
  meshes.resize(idx)
  load_meshes(path)
  DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
  if meshes.size()!=idx+1:return false
  var dog_mesh=meshes[idx]
  if not dog_mesh is ArrayMesh or dog_mesh.get_surface_count()!=1:return false
  var vertices=dog_mesh.surface_get_array_len(0)
  return vertices>900 and vertices<20000

func _init():
 call_deferred("run_checks")

func check_role(art,scene):
 var dog=art.db.catalog.dog
 if dog.source!="fr-dog" or not art.universal("dog") or dog.texture!="infantry_dog":return false
 var old_types=art.db.types.duplicate(true)
 for seats in [2,4,12]:
  for seat in seats:
   var civ=seat%int(art.db.built_in)
   if not is_same(art.model_for("dog",civ,seat),dog):return false
   var sprite=MeshInstance3D.new()
   scene.add_child(sprite)
   sprite.mesh=art.quad
   var rig={"model":dog,"sprite":sprite,"yaw":0.,"frame":-1}
   var u=[1,"dog",0,0.,0.,0.,0.,20,20,0,0.,0,false,false,0.,"idle",-1]
   art.update_soldier(rig,u,seat,0.,0)
   var paint=sprite.material_override
   var color=art.palette[seat]
   if paint.get_shader_parameter("sheet")!=art.textures[dog.texture] or not paint.get_shader_parameter("team").is_equal_approx(Vector3(color.r,color.g,color.b)):return false
   sprite.position=Vector3(seat*.7,0.,seats)

 for key in ["france","russia","israel","iran"]:
  var civ=-1
  for i in int(art.db.built_in):
   if art.art_key(i)==key:civ=i
  if civ<0 or not art.offers_model(civ,"dog"):return false
  var cfg=ConfigFile.new()
  cfg.set_value("unit_models","dog",key)
  art.load_models(cfg)
  if art.unit_models.get("dog")!=civ:return false
  for seat in 12:
   if not is_same(art.model_for("dog",seat%int(art.db.built_in),seat),art.nation_art[civ].dog):return false
  var saved=ConfigFile.new()
  art.save_models(saved)
  if saved.get_value("unit_models","dog")!=key:return false
  # Study inspects the explicit national role; it is separate from the
  # shared appearance preference.
  art.studying=true
  if not is_same(art.model_for("dog",civ),art.nation_art[civ].dog):return false
  art.studying=false
 var custom=int(art.db.built_in)
 var marker={"source":"example-own-dog"}
 art.db.civ_keys[custom]="example"
 art.nation_art[custom]={"dog":marker}
 if not is_same(art.model_for("dog",custom),marker):return false
 art.load_models(ConfigFile.new())
 if not art.unit_models.is_empty() or not is_same(art.model_for("dog",0),dog):return false
 return old_types==art.db.types

func animations(art,scene):
 var dog=art.db.catalog.dog
 var clips=dog.clips
 var sprite=MeshInstance3D.new()
 scene.add_child(sprite)
 sprite.mesh=art.quad
 var models=[dog]
 for i in int(art.db.built_in):
  if art.nation_art[i].has("dog"):models.append(art.nation_art[i].dog)
 for model in models:
  var texture=art.textures.get(model.texture)
  if not texture is Texture2D or texture.get_width()<=0 or texture.get_height()<=0:return false
  if texture.get_width()%int(model.dirs)!=0 or texture.get_width()/model.dirs!=texture.get_height()/model.poses:return false
  for direction in 16:
   var seen={}
   var rig={"model":model,"sprite":sprite,"yaw":direction*TAU/16.,"frame":-1}
   # Only passive idle/sniff and movement pose selection in the renderer.
   var u=[1,"dog",0,0.,0.,0.,0.,20,20,0,0.,0,false,false,0.,"idle",-1]
   for action in [0,1]:
    for step in 24:
     u[10]=step*.17
     art.update_soldier(rig,u,0,step*.5,action)
     var pose=int(rig.pose)
     var frame=int(rig.frame)
     var rect=sprite.material_override.get_shader_parameter("rect")
     if frame!=pose*16+direction:return false
     if not rect.is_equal_approx(Vector4(direction/16.,pose/19.,1./16.,1./19.)):return false
     if sprite.material_override.get_shader_parameter("sheet")!=texture:return false
     seen[pose]=true
   if not seen.has(int(clips.idle)):return false
   for n in int(clips.strides):
    if not seen.has(int(clips.run)+n):return false
   if not seen.has(int(clips.sniff)):return false
 sprite.free()
 return true

func study(art,scene):
 if not art.load_dog_study():return false
 var turntable=preload("res://tech_turntable.gd").new()
 scene.add_child(turntable)
 turntable.size=Vector2(240,180)
 if not turntable.show_role(art,"dog",0,0):return false
 if not turntable.active or turntable.turn.get_child_count()!=1:return false
 if turntable.turn.get_child(0).mesh!=art.meshes[int(art.db.catalog.dog.studyMesh)]:return false
 var before=turntable.turn.rotation.y
 turntable._process(.1)
 var rotated=not is_equal_approx(before,turntable.turn.rotation.y)
 turntable.free()
 return rotated

func run_checks():
 var scene=Node3D.new()
 root.add_child(scene)
 var art=DogArt.new(scene)
 var passed=check_role(art,scene) and animations(art,scene) and study(art,scene)
 scene.free()
 art=null
 if not passed:
  printerr("Dog appearance, passive animation, model preference or Study failed")
  quit(1)
  return
 print("Pass: 18 regular default dog seats (2/4/12), four old appearance keys, native idle/run/sniff textures, authored Study mesh and custom override isolation")
 quit(0)
