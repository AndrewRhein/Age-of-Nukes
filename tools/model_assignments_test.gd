extends SceneTree

class Catalog extends "res://visuals.gd":
 func _init():
  db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
  db.built_in=db.nations.size()
  db.civ_keys={}
  for i in db.built_in:
   nation_art[i]=JSON.parse_string(FileAccess.get_file_as_string(art_file(i))).catalog if has_art(i) else {}
  configure_models()

class Menu extends "res://main.gd":
 var saves=0
 func save_profile():saves+=1
 func send(_packet):assert(false,"Model edits sent a packet")

func pick(cell,index):
 cell.select(index)
 cell.item_selected.emit(index)

func _init():
 call_deferred("run")

func run():
 var g=Menu.new()
 for n in [g.world,g.camera,g.hud,g.ui,g.lens,g.dash,g.chart]:g.add_child(n)
 if is_instance_valid(g.civ_files):g.add_child(g.civ_files)
 var art=Catalog.new()
 g.vis=art
 g.db=art.db
 var plan=art.assignments
 var before=art.db.types.duplicate(true)
 var fr=plan.keys.find("france")
 var us=plan.keys.find("united-states")
 var de=plan.keys.find("germany")
 assert(fr>=0 and us>=0 and de>=0)
 var options=0
 for k in art.db.types:
  var d=art.db.types[k]
  if d.get("tech",false) or d.has("only_for") or k=="president":
   assert(not plan.choices.has(k))
   continue
  assert(plan.choices.has(k),k)
  for token in plan.choices[k]:
   plan.put(k,us,token)
   plan.refresh(k)
   var choice=plan.choices[k][token]
   var expected=art.native_model(k,choice.civ)
   if choice.style>=0:expected=expected.skins[choice.style]
   assert(is_same(art.model_for(k,us),expected),k+" "+token)
   options+=1
  plan.put(k,us,"")
 plan.refresh()
 assert(is_same(art.model_for("tank",fr),art.art_of(fr).tank))
 assert(is_same(art.model_for("hq",fr),art.art_of(fr).hq))
 assert(is_same(art.model_for("tank",de),art.db.catalog.tank))
 assert(is_same(art.model_for("superTank",de),art.native_model("superTank",de)))
 g.remove_child(g.ui)
 root.add_child(g.ui)
 g.size=Vector2(960,540)
 g.open_model_table()
 var t=g.model_table
 assert(t.roles.size()==plan.choices.size())
 t.search.text="tank"
 t.filter_rows()
 assert(t.cells.has("tank"))
 var keys=plan.choices.tank.keys()
 pick(t.cells.tank[-1],keys.find("france"))
 assert(is_same(art.model_for("tank",de),art.art_of(fr).tank))
 pick(t.cells.tank[us],1)
 assert(is_same(art.model_for("tank",us),art.db.catalog.tank))
 pick(t.cells.tank[fr],0)
 pick(t.cells.tank[-1],keys.find("japan"))
 assert(is_same(art.model_for("tank",fr),art.art_of(plan.keys.find("japan")).tank))
 assert(is_same(art.model_for("tank",us),art.db.catalog.tank))
 t.change("hq",fr,"")
 t.change("home",-1,plan.choices.home.keys()[1])
 var cfg=ConfigFile.new()
 art.save_models(cfg)
 var loaded=ConfigFile.new()
 assert(loaded.parse(cfg.encode_to_text())==OK)
 var saved=plan.edits.duplicate(true)
 t.share_all()
 t.undo()
 assert(plan.edits==saved)
 t.reset_all()
 art.load_models(loaded)
 assert(plan.edits==saved and is_same(art.model_for("hq",fr),art.db.catalog.hq))
 assert(is_same(art.model_for("home",us),art.db.catalog.home.skins[0]))
 art.studying=true
 assert(is_same(art.model_for("hq",fr),art.art_of(fr).hq))
 art.studying=false
 assert(not plan.import_plan({"format":plan.FORMAT,"rows":{"tank":{"*":"unlisted"}}}))
 assert(plan.edits==saved)
 assert(plan.import_plan({"format":plan.FORMAT,"rows":{"tank":{"*":"shared","france":"france"}}}))
 assert(is_same(art.model_for("tank",fr),art.art_of(fr).tank))
 assert(is_same(art.model_for("tank",de),art.db.catalog.tank))
 var old=ConfigFile.new()
 old.set_value("unit_models","tank","france")
 art.load_models(old)
 assert(is_same(art.model_for("tank",us),art.art_of(fr).tank))
 art.share_model("tank",1)
 assert(is_same(art.model_for("tank",fr),art.db.catalog.tank))
 t.search.text="no such role"
 t.filter_rows()
 assert(t.cells.is_empty())
 t.search.text=""
 t.filter_rows()
 for size in [Vector2(960,540),Vector2(1280,720),Vector2(1920,1080)]:
  g.size=size
  t.layout()
  await process_frame
  t.down.value=t.down.max_value
  t.across.value=t.across.max_value
  await process_frame
  var last=t.cells[t.roles.back()][plan.keys.size()-1]
  assert(last.get_global_rect().end.x<=size.x and last.get_global_rect().end.y<=size.y)
 assert(g.saves>0 and art.db.types==before)
 # A newly installed custom pack is an additional column. A plan from
 # the built-in editor leaves its explicit local choices alone.
 var custom=art.db.nations.size()
 art.db.civ_keys[custom]="sample"
 art.db.nations.append(["Sample"])
 art.nation_art[custom]={}
 art.configure_models()
 var extended=art.assignments
 extended.put("tank",custom,"japan")
 assert(extended.import_plan({"format":plan.FORMAT,"rows":{"tank":{"*":"france","germany":""}}}))
 assert(is_same(art.model_for("tank",custom),art.art_of(plan.keys.find("japan")).tank))
 assert(is_same(art.model_for("tank",de),art.art_of(fr).tank))
 print("Pass: ",plan.choices.size()," roles, ",options," compatible choices, national overrides, inheritance, fixed styles, undo, import, profile and last visible cells")
 g.ui.free()
 g.free()
 quit()
