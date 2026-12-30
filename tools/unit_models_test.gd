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
   for civ in int(db.built_in):
    if not is_same(art.model_for(k,civ),art.art_of(i)[k]):return false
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

# Both the individual preview and batched battlefield must recover the right
# tool and carried load from the current row, even after a stale prior trade.
func animations(art,game,model=null):
 if model==null:model=art.db.catalog.worker
 var c=model.clips
 art.palette=[Color.RED]
 for look in model.looks:
  var path="res://art/"+look.texture+".png"
  if not ResourceLoader.exists(path):return false
  var texture=load(path)
  if not texture is Texture2D or texture.get_width()<=0 or texture.get_height()<=0:return false
  art.textures[look.texture]=texture
 var sprite=MeshInstance3D.new()
 game.add_child(sprite)
 var rig={"sprite":sprite,"model":model,"look":7,"frame":-1,"civ":1,"yaw":0.,"fire":1.}
 var crowd=preload("res://crowd.gd").new(art)
 game.add_child(crowd)
 var p=crowd.Place.new()
 p.clips=c
 var u=[7,"worker",0,0,0,0,0,52,52,0,0.,2,false,false,0,"build",-100]
 u.resize(27)
 # job, assigned resource, action, carrying, carried resource, expected sheet.
 # A reassigned worker may still be walking home with the previous load.
 var phases=[
  ["idle",-1,0,false,-1,0],
  ["gather",1,1,false,-1,1],["gather",1,2,false,-1,1],
  ["gather",2,1,true,1,1],
  ["gather",2,1,false,-1,2],["gather",2,2,false,-1,2],
  ["gather",2,1,true,2,0],
  ["gather",0,1,false,-1,3],["gather",0,2,false,-1,3],
  ["build",-1,1,true,0,0],["build",-1,2,false,-1,0],
  ["idle",-1,0,false,-1,0]
 ]
 for step in phases:
  u[15]=step[0]
  u[26]=step[1]
  u[11]=step[2]
  u[12]=step[3]
  u[22]=step[4]
  var trade=int(step[5])
  var action=int(u[11])
  var key=model.looks[trade].texture
  rig.trade=(trade+1)%4
  art.update_soldier(rig,u,0,.3,action)
  if sprite.material_override.get_shader_parameter("sheet")!=art.textures[key]:return false
  var pose=c.carry if action==1 and u[12] else c.run if action==1 else c.work if action==2 else c.idle
  var stride=int(c.strides) if action==1 else int(c.workFrames) if action==2 else 1
  var individual_pose=int(pose)+(trade*int(c.workFrames) if action==2 else 0)
  if int(rig.pose)<individual_pose or int(rig.pose)>=individual_pose+stride:return false
  rig.trade=(trade+2)%4
  crowd.dress(rig,p,u,u,7,0.)
  if p.sheet!=crowd.sheets.get(key):return false
  if p.pose_mode!=(1 if action==1 else 2 if action==2 else 3) or p.base_pose!=pose:return false
 return true

# Exercise the actual worker selector, its five job previews, and the local
# model preference; a custom pack and gameplay definitions must not change.
func worker_choice(game):
 var art=game.vis
 var db=game.db
 var nation=db.nations.find_custom(func(n):return n[0]=="France")
 if nation<0 or not art.offers_model(nation,"worker"):return false
 var expected=art.art_of(nation).worker
 var old=db.types.duplicate(true)
 var custom=int(db.built_in)
 var own={"source":"custom-worker"}
 art.nation_art[custom]["worker"]=own
 var before=game.saves
 game.clear()
 game.study_civ=nation
 game.study_job=0
 game.study_controls("worker")
 var jobs:OptionButton
 var apply:Button
 for control in game.ui.get_children():
  if control is OptionButton:jobs=control
  elif control is Button:apply=control
 var labels=["Walk","Build and repair","Cut timber","Mine steel","Gather food"]
 if not jobs or not apply or apply.disabled or jobs.item_count!=labels.size():return false
 for i in labels.size():
  if jobs.get_item_text(i)!=labels[i]:return false
  jobs.select(i)
  jobs.item_selected.emit(i)
  if game.study_job!=i:return false
 if apply.text!="Use for all regular nations":return false
 apply.pressed.emit()
 if game.saves!=before+1 or art.unit_models.get("worker")!=nation:return false
 for i in int(db.built_in):
  if not is_same(art.model_for("worker",i),expected):return false
 if not is_same(art.model_for("worker",custom),own):return false
 var cfg=ConfigFile.new()
 art.save_models(cfg)
 if cfg.get_value("unit_models","worker")!="france":return false
 art.unit_models.clear()
 art.load_models(cfg)
 if not is_same(art.model_for("worker",1),expected):return false
 if not animations(art,game,art.model_for("worker",1)):return false
 game.study_civ=1
 game.study_controls("worker")
 var restore:Button
 for control in game.ui.get_children():
  if control is Button and not control is OptionButton:restore=control
 if not restore or restore.disabled or restore.text!="Restore default":return false
 restore.pressed.emit()
 for i in int(db.built_in):
  if not is_same(art.model_for("worker",i),db.catalog.worker):return false
 return game.saves==before+2 and not art.unit_models.has("worker") and is_same(art.model_for("worker",custom),own) and db.types==old

func _init():
 var game=Study.new()
 for node in [game.world,game.camera,game.hud,game.ui,game.lens,game.dash,game.chart]:game.add_child(node)
 if is_instance_valid(game.civ_files):game.add_child(game.civ_files)
 game.vis=Catalog.new()
 game.db=game.vis.db
 var ok=check(game) and workers(game.vis) and animations(game.vis,game) and worker_choice(game)
 game.free()
 if not ok:
  printerr("Unexpected shared appearance, saved choice or worker tool")
  quit(1)
  return
 print("Pass: shared roles across regular nations, national previews, local choices, custom art and real worker job/load transitions")
 quit()
