extends SceneTree
# Full-bake native render check. No fallback artwork and no combat orders:
# the real stand/run sheets must be used by both sprite render paths.
class Catalog extends "res://visuals.gd":
 func _init():
  db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
  presidents=db.catalog.president.skins
  for i in 12:palette.append(Color.WHITE)

func fail(message:String):
 printerr(message)
 quit(1)

func _init():run.call_deferred()

func run():
 var art=Catalog.new()
 if art.presidents.size()!=37:
  fail("Expected all 37 real hero figures")
  return
 var seen={}
 for i in art.presidents.size():
  var model=art.presidents[i]
  var path="res://art/"+model.texture+".png"
  if seen.has(model.texture) or not ResourceLoader.exists(path):
   fail("Missing or duplicated real hero sheet: "+model.name)
   return
  seen[model.texture]=true
  var texture=ResourceLoader.load(path,"Texture2D",ResourceLoader.CACHE_MODE_IGNORE)
  if not texture is Texture2D or texture.get_width()<=0 or texture.get_height()<=0 or texture.get_width()%int(model.dirs)!=0 or texture.get_height()%int(model.poses)!=0 or texture.get_width()/int(model.dirs)!=texture.get_height()/int(model.poses):
   fail("Invalid generated hero sheet dimensions: "+model.name)
   return
  art.textures[model.texture]=texture
  var seat=i%12
  art.roster=[]
  for n in 12:art.roster.append({"civ":n,"heroModel":int(art.presidents[(i+n+1)%37].heroModel)})
  art.roster[seat].heroModel=int(model.heroModel)
  art.studying=false
  if not is_same(art.model_for("president",seat,seat),model):
   fail("Match renderer chose another seat's hero: "+model.name)
   return
  art.studying=true
  art.study_skin=i
  if not is_same(art.model_for("president",(seat+1)%12,(seat+1)%12),model):
   fail("Study renderer chose a seat instead of the selected figure: "+model.name)
   return
  art.studying=false
  var sprite=MeshInstance3D.new()
  sprite.mesh=art.quad
  root.add_child(sprite)
  var rig={"sprite":sprite,"model":model,"look":7,"frame":-1,"civ":seat,"yaw":0.,"fire":2.}
  var u=[7,"president",seat,0,0,0,0,350,350,0,0.,0,false,false,0,"idle",-100]
  var crowd=preload("res://crowd.gd").new(art)
  root.add_child(crowd)
  var p=crowd.Place.new()
  p.clips=model.clips
  for action in [0,1]:
   u[11]=action
   u[10]=.37 if action else 0.
   art.update_soldier(rig,u,seat,.3,action)
   if not sprite.material_override or sprite.material_override.get_shader_parameter("sheet")!=texture:
    fail("Individual hero used the wrong real sheet: "+model.name)
    return
   var pose=int(rig.pose)
   var c=model.clips
   if (action==0 and pose!=int(c.idle)) or (action==1 and (pose<int(c.run) or pose>=int(c.run)+int(c.strides))):
    fail("Individual hero chose the wrong stand/run frame: "+model.name)
    return
   crowd.dress(rig,p,u,u,7,0.)
   if p.sheet!=crowd.sheets.get(model.texture) or p.sheet.paint.get_shader_parameter("sheet")!=texture or p.pose_mode!=(1 if action else 0) or p.base_pose!=(c.run if action else c.idle):
    fail("Batched hero chose the wrong sheet or stand/run clip: "+model.name)
    return
  # Inspect real pixels of the supplied Trump figurine, not a mock texture.
  if int(model.heroModel)==189:
   var pixels=Image.load_from_file(path)
   if pixels==null or pixels.is_empty():
    fail("Supplied Trump figure pixels are missing")
    return
   var side=pixels.get_width()/int(model.dirs)
   var stand=pixels.get_region(Rect2i(0,0,side,side))
   var run=pixels.get_region(Rect2i(0,side*int(model.clips.run),side,side))
   if stand.get_used_rect().size.x<=0 or run.get_used_rect().size.x<=0 or hash(stand.get_data())==hash(run.get_data()):
    fail("Supplied Trump stand and run artwork are blank or identical")
    return
  sprite.free()
  crowd.free()
  # Release each large sheet before opening the next one.
  art.sheets.clear()
  art.textures.clear()
 print("Pass: 37 actual hero texture/model bindings and idle/run frames in individual and batched native renderers")
 quit()
