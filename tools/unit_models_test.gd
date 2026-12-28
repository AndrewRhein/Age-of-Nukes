extends SceneTree

# Exercise the real role resolver and study controls without loading meshes.
class Catalog extends "res://visuals.gd":
 func _init():
  db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
  db.built_in=db.nations.size()
  db.civ_keys={}
  for i in int(db.built_in):
   nation_art[i]=JSON.parse_string(FileAccess.get_file_as_string(art_file(i))).catalog if has_art(i) else {}

class Study extends "res://main.gd":
 var saves=0
 func save_profile():saves+=1
 func inspect():clear()

func check(game):
 var art=game.vis
 var db=art.db
 var france=db.nations.find_custom(func(n):return n[0]=="France")
 if france<0 or not art.offers_model(france,"tank"):return false
 var local=art.art_of(france)
 # Every available built-in variant can be shared without replacing the
 # native catalog (including unique units borrowing a base chassis).
 for i in int(db.built_in):
  for k in art.art_of(i):
   if not art.universal(k):continue
   if not art.offers_model(i,k):return false
   art.unit_models[k]=i
   if not is_same(art.model_for(k,1),art.art_of(i)[k]):return false
   art.unit_models.erase(k)
 var old=db.types.duplicate(true)
 for i in int(db.built_in):
  for k in db.catalog:
   var d=db.types.get(k)
   if not d or d.get("b",false) or d.has("only_for"):continue
   if not is_same(art.model_for(k,i),db.catalog[k]):return false
 if not is_same(art.model_for("hq",france),local.hq):return false
 # The study previews national alternatives independently of the match.
 art.studying=true
 if not is_same(art.model_for("tank",france),local.tank):return false
 game.study_civ=france
 game.study_controls("tank")
 for control in game.ui.get_children():
  if control is Button:control.pressed.emit()
 if game.saves!=1 or art.unit_models.get("tank")!=france:return false
 art.studying=false
 var cfg=ConfigFile.new()
 art.save_models(cfg)
 if cfg.get_value("unit_models","tank")!="france":return false
 cfg.set_value("unit_models","worker","removed")
 cfg.set_value("unit_models","hq","france")
 cfg.set_value("unit_models","superTank","france")
 art.load_models(cfg)
 if art.unit_models!={"tank":france}:return false
 for i in int(db.built_in):
  if not is_same(art.model_for("tank",i),local.tank):return false
  if not is_same(art.model_for("worker",i),db.catalog.worker):return false
 # Custom packs and restricted units keep their own models.
 var custom=int(db.built_in)
 db.civ_keys[custom]="example"
 art.nation_art[custom]={"tank":{"source":"pack"}}
 if art.model_for("tank",custom).source!="pack":return false
 if art.universal("superTank") or art.universal("hq"):return false
 art.unit_models.jet=france
 var iran=db.nations.find_custom(func(n):return n[0]=="Iran")
 if art.model_for("kamikaze",iran).source!=art.native_model("jet",iran).source:return false
 art.unit_models.erase("jet")
 game.study_civ=1
 game.apply_model("tank")
 return game.saves==2 and art.unit_models.is_empty() and is_same(art.model_for("tank",france),db.catalog.tank) and db.types==old

func workers(art):
 var c=art.db.catalog.worker.clips
 var u=[]
 u.resize(27)
 u[12]=false
 u[15]="gather"
 for r in 3:
  u[26]=r
  if art.worker_trade(c,u)!=[3,1,2][r]:return false
 u[11]=1
 u[12]=true
 u[22]=1
 if art.worker_trade(c,u)!=1:return false
 u[12]=false
 for job in ["idle","build","attack"]:
  u[15]=job
  if art.worker_trade(c,u)!=0:return false
 return true

# The individual preview and batched battlefield should show the same tool.
func animations(art,game):
 var model=art.db.catalog.worker
 art.palette=[Color.RED]
 for look in model.looks:
  var path="res://art/"+look.texture+".png"
  art.textures[look.texture]=load(path) if ResourceLoader.exists(path) else ImageTexture.new()
 var sprite=MeshInstance3D.new()
 game.add_child(sprite)
 var rig={"sprite":sprite,"model":model,"look":7,"frame":-1,"civ":1,"yaw":0.,"fire":1.}
 var crowd=preload("res://crowd.gd").new(art)
 game.add_child(crowd)
 var p=crowd.Place.new()
 p.clips=model.clips
 var u=[7,"worker",0,0,0,0,0,52,52,0,0.,2,false,false,0,"build",-100]
 u.resize(27)
 for job in [["build",-1,0],["gather",1,1],["gather",2,2],["gather",0,3],["build",-1,0]]:
  u[15]=job[0]
  u[26]=job[1]
  var key=model.looks[job[2]].texture
  art.update_soldier(rig,u,0,.3,2)
  if sprite.material_override.get_shader_parameter("sheet")!=art.textures[key]:return false
  rig.erase("trade")
  crowd.dress(rig,p,u,u,7,0.)
  if p.sheet!=crowd.sheets.get(key) or p.pose_mode!=2:return false
 return true

func _init():
 var game=Study.new()
 for node in [game.world,game.camera,game.hud,game.ui,game.lens,game.dash,game.chart]:game.add_child(node)
 if is_instance_valid(game.civ_files):game.add_child(game.civ_files)
 game.vis=Catalog.new()
 game.db=game.vis.db
 var ok=check(game) and workers(game.vis) and animations(game.vis,game)
 game.free()
 if not ok:
  printerr("Unexpected shared appearance, saved choice or worker tool")
  quit(1)
  return
 print("Pass: shared roles, national previews, local choices, custom art and worker tools")
 quit()
