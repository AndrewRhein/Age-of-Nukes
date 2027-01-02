extends SceneTree
const Visuals=preload("res://visuals.gd")
const HULL_PAINT=preload("res://armor.gdshader")
func _init():run.call_deferred()
func rgb(c):return Vector3(c.r,c.g,c.b)
func check_vector(got,want,where):
 if not got.is_equal_approx(want):
  push_error(where+" actual "+str(got)+" expected "+str(want))
  quit(1)
  return false
 return true
func run():
 var db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 # No art bake required for uniform validation: use installed metadata and
 # actual renderer/shaders with an explicitly synthetic owner-mask texture.
 db["civ_keys"]={}
 var img=Image.create_empty(24,35,false,Image.FORMAT_RGBA8);img.fill(Color.BLUE)
 var tex=ImageTexture.create_from_image(img)
 var textures={"grass":tex,"ground_atlas":tex,"materials":tex,"tops":tex,"grain":tex,"people":tex,"marine":tex}
 var palette=[];var mats=[]
 for c in db.colors:
  var color=Color(c);palette.append(color)
  var m=ShaderMaterial.new();m.shader=HULL_PAINT
  m.set_shader_parameter("atlas",tex);m.set_shader_parameter("tops",tex);m.set_shader_parameter("grain_map",tex)
  m.set_shader_parameter("team",rgb(color));mats.append(m)
 var source={"surface_edges":"smooth","db":db,"textures":textures,"meshes":[],"nation_art":{},"nature_mask":BitMap.new(),"nature_frame":Vector2i(1,1),"nature":{},"base_palette":palette,"base_mats":mats,"shades":[],"burnt":mats[0],"assignments":{},"unit_models":{},"detailed_nature":false}
 var scene=Node3D.new();root.add_child(scene)
 var vis=Visuals.new(scene,source)
 # Exercise ordinary shared battlefield initialization, including native
 # ground/outline/minimap path, but no generated models or textures needed.
 vis.editor_only=false
 vis.nation_art= {0:{},1:{},2:{},3:{},4:{},5:{},6:{},7:{},8:{}}
 var raw=PackedByteArray();raw.resize(32*32);raw.fill(180)
 var terrain=Marshalls.raw_to_base64(raw)
 var cases=[
  {"colors":[0,1],"seat":0,"teams":[1,2],"editor":false,"name":"default local"},
  {"colors":[1,0],"seat":0,"teams":[1,1],"editor":false,"name":"red local / blue ally"},
  {"colors":[1,0],"seat":1,"teams":[1,2],"editor":false,"name":"blue peer / red opponent"},
  {"colors":[1,0],"seat":-1,"teams":[1,1],"editor":false,"name":"spectator"},
  {"colors":[0,1],"seat":1,"teams":[1,2],"editor":false,"name":"rejoin / recolor"},
  {"colors":[11,10,9,8,7,6,5,4,3,2,1,0],"seat":7,"teams":[1,2,1,2,1,2,1,2,1,2,1,2],"editor":false,"name":"12 seats"},
  {"colors":[1,0],"seat":0,"teams":[1,2],"editor":true,"name":"editor preview"}]
 for case in cases:
  vis.editor_only=case.editor
  var roster=[]
  for i in case.colors.size():roster.append({"color":case.colors[i],"civ":i%9,"team":case.teams[i]})
  vis.battlefield({"init":true,"players":roster,"seat":case.seat,"stress":false,"n":32,"terrain":terrain,"nodes":[]})
  assert(vis.local_seat==case.seat and vis.roster==roster)
  var model=db.catalog.rifle
  var batch=vis.crowd.sheet_for({"model":model},model.texture)
  var colors=vis.crowd.team_colors
  var sprite_colors=batch.paint.get_shader_parameter("colors")
  var mark_colors=vis.crowd.marks.paint.get_shader_parameter("colors")
  for i in roster.size():
   var expected=rgb(palette[case.colors[i]])
   if not check_vector(rgb(vis.palette[i]),expected,case.name+" palette "+str(i)):return
   if not check_vector(vis.team_mats[i].get_shader_parameter("team"),expected,case.name+" hull "+str(i)):return
   if not check_vector(colors[i],expected,case.name+" crowd "+str(i)):return
   if not check_vector(sprite_colors[i],expected,case.name+" batched infantry "+str(i)):return
   if not check_vector(mark_colors[i],expected,case.name+" marks "+str(i)):return
   var sprite=vis.sheet("people",0,6,4,i,.92)
   if not check_vector(sprite.get_shader_parameter("team"),expected,case.name+" ordinary sprite "+str(i)):return
  print("Pass: "+case.name+" owner palette, hull, infantry sheet, marks and ordinary sprite")
  await process_frame
 scene.queue_free();await process_frame;quit(0)
