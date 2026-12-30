extends SceneTree

class MockGame extends Node:
 var page="home"
 var size=Vector2(1280,720)
 var vis={"textures":{}}
 var db={}
 var inspect_keys=["tank","home","flats","office","market","ship","cargo","worker"]
 var inspect_idx=0
 var inspect_calls=0
 var study_civ=1
 var study_job=0
 func home():page="home"
 func inspect():inspect_calls+=1

func _init():
 call_deferred("test")

func fail(message,code):
 printerr(message)
 quit(code)

func find_model(lib,id):
 for model in lib.models:
  if model.id==id:return model
 return null

func test():
 var game=MockGame.new()
 game.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 root.add_child(game)
 var lib=preload("res://library.gd").new()
 game.add_child(lib)
 await process_frame

 var total=lib.models.size()
 var used=lib.models.filter(func(model):return model.used).size()
 if total==0 or total!=int(lib.data.total) or used!=int(lib.data.used) or total-used!=int(lib.data.unused):
  fail("Model library totals do not match the generated inventory",61)
  return
 var leaders=lib.models.filter(func(m):return m.category=="World leader")
 if leaders.size()<30 or lib.CATEGORIES.find("World leader")<0:
  fail("Missing world leader portraits",80)
  return
 for m in leaders:
  var art=lib.picture(m)
  if not art or art.get_width()<320 or art.get_height()<320:
   fail("Missing portrait "+m.id,81)
   return
 var home_source:String=game.db.catalog.home.skins[3].source
 var home_id="S-"+home_source.get_file() if home_source.begins_with("building-standard/") else "B-094"
 if lib.ids_for("tank")!=["G-001"] or lib.ids_for("home",3)!=[home_id]:
  fail("Model role or city-style lookup failed",62)
  return
 if lib.ids_for("home").size()!=8 or lib.ids_for("market").size()!=1:
  fail("Model style families are incomplete",63)
  return

 var tank=find_model(lib,"G-001")
 var unused=find_model(lib,"G-003")
 var wall_ids=lib.ids_for("reinforced")
 var wall=find_model(lib,wall_ids[0]) if not wall_ids.is_empty() else null
 if tank==null or unused==null or wall==null or not tank.used or unused.used or not wall.used:
  fail("Stable model IDs or usage flags are missing",64)
  return

 if lib.picture(tank)==null or lib.picture(find_model(lib,"R-007"))==null:
  fail("Library pictures are missing",73)
  return

 lib.query="t-90m"
 lib.show=0
 lib.kind=0
 if not lib.matches(tank) or lib.matches(unused):
  fail("Model search failed",65)
  return
 lib.query=""
 lib.show=1
 if not lib.matches(tank) or lib.matches(unused):
  fail("Used-model filter failed",66)
  return
 lib.show=2
 if lib.matches(tank) or not lib.matches(unused):
  fail("Unused-model filter failed",67)
  return
 lib.show=0
 lib.kind=lib.CATEGORIES.find("Aircraft")
 if lib.matches(tank) or not lib.matches(find_model(lib,"V-021")):
  fail("Model category filter failed",68)
  return

 if lib.target(tank).get("key","")!="tank" or not lib.target(wall).is_empty():
  fail("3D viewer target or surface exclusion failed",69)
  return
 lib.query=""
 lib.show=0
 lib.kind=0
 lib.open()
 if not lib.root.visible or lib.shown.size()!=total or lib.list.item_count!=total:
  fail("Model library did not build the full list",70)
  return
 lib.query="cargoship"
 lib.fill()
 if not lib.shown.any(func(model):return model.id=="C-048"):
  fail("Search did not find the freight ship",71)
  return
 lib.chosen="G-001"
 lib.view()
 if game.inspect_calls!=1 or game.inspect_keys[game.inspect_idx]!="tank" or lib.root.visible:
  fail("View in 3D did not open the selected gameplay model",72)
  return
 lib.chosen="RU-045"
 lib.view()
 if game.inspect_keys[game.inspect_idx]!="ship" or game.db.nations[game.study_civ][0]!="Russia":
  fail("View in 3D did not open a national model with its nation",73)
  return

 # All seven worker families have four independently indexed job sources.
 # A source chosen in the library must open its own job, not the prior one.
 var workers=[
  ["United States",["C-001","C-005","C-007","C-003"]],
  ["Russia",["RU-081","RU-082","RU-083","RU-084"]],
  ["France",["FR-081","FR-082","FR-083","FR-084"]],
  ["Israel",["IL-081","IL-082","IL-083","IL-084"]],
  ["Iran",["IR-081","IR-082","IR-083","IR-084"]],
  ["China",["CN-061","CN-062","CN-063","CN-064"]],
  ["Japan",["JP-061","JP-062","JP-063","JP-064"]]
 ]
 var seen=0
 for family in workers:
  for i in family[1].size():
   var m=find_model(lib,family[1][i])
   if not m or lib.target(m).get("key","")!="worker":
    fail("Worker job source missing: "+family[1][i],82)
    return
   lib.chosen=m.id
   game.study_job=(i+2)%5
   game.vis.study_skin=5
   var calls=game.inspect_calls
   lib.view()
   if game.inspect_calls!=calls+1 or game.inspect_keys[game.inspect_idx]!="worker" or game.study_job!=i+1 or game.vis.study_skin!=0 or game.db.nations[game.study_civ][0]!=family[0] or lib.root.visible:
    fail("Worker job opened the wrong preview: "+m.id,83)
    return
   seen+=1
 # Switching to a non-worker model must leave the chosen worker job intact.
 lib.chosen="RU-045"
 lib.view()
 if game.study_job!=4 or game.inspect_keys[game.inspect_idx]!="ship" or seen!=28:
  fail("Worker job handoff affected an unrelated model",84)
  return
 print("Pass: model library totals, search, usage, styles, filters, 3D handoff and 28 exact worker job previews")
 quit(0)
