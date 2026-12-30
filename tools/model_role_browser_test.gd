extends SceneTree

# Use the real catalog loader, library controls, Study button and explicit local
# Apply action. Isolate the native menu from the match server/renderer so the
# test can prove a preview has no packet, settings or gameplay side effects.
class Catalog extends "res://visuals.gd":
 func _init():
  db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
  db.built_in=db.nations.size()
  db.civ_keys={}
  for i in int(db.built_in):
   nation_art[i]=JSON.parse_string(FileAccess.get_file_as_string(art_file(i))).catalog if has_art(i) else {}

class Game extends "res://main.gd":
 var saves=0
 var packets=0
 var previews=0
 var saved=ConfigFile.new()
 func _ready():
  set_process(false)
  set_process_input(false)
  set_process_unhandled_input(false)
  for node in [world,camera,hud,chart,dash,lens,ui]:add_child(node)
  if is_instance_valid(civ_files):add_child(civ_files)
  vis=Catalog.new()
  db=vis.db
  for k in db.catalog:
   var model=db.catalog[k]
   if model.get("kit",false) and not model.get("flat",false) and not k in inspect_keys:inspect_keys.append(k)
  library=preload("res://library.gd").new()
  add_child(library)
  page="home"
 func home():
  vis.studying=false
  page="home"
  clear()
 func inspect():
  previews+=1
  page="inspect"
  vis.studying=true
  clear()
  var k=inspect_keys[inspect_idx]
  if vis.universal(k) and k!="president":study_controls(k)
  study_library_button(k)
 func send(_data):packets+=1
 func save_profile():
  saves+=1
  saved=ConfigFile.new()
  vis.save_models(saved)

var failures=0
func _init():call_deferred("test")
func check(ok,why):
 if not ok:
  failures+=1
  printerr(why)
func button_in(parent,caption):
 for node in parent.get_children():
  if node is Button and node.text==caption:return node
 return null
func press(parent,caption):
 var b=button_in(parent,caption)
 check(b!=null,"Missing visible button: "+caption)
 if b and not b.disabled:b.pressed.emit()
func row(lib,nation,id=""):
 for i in lib.shown.size():
  if lib.shown_bindings[i].get("nation","")==nation and (id=="" or lib.shown[i].id==id):return i
 return -1
func select(lib,index):
 check(index>=0 and index<lib.shown.size(),"Missing exact appearance row")
 if index<0 or index>=lib.shown.size():return
 lib.list.select(index)
 lib.list.item_selected.emit(index)

func layout(game,lib,vp):
 game.size=vp
 game.get_viewport().size=Vector2i(vp)
 await process_frame
 check(Vector2(game.get_viewport().size)==vp,"Native test viewport size did not change")
 lib.root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 await process_frame
 check(lib.root.size.is_equal_approx(vp),"Library root does not follow native viewport")
 lib.build()
 await process_frame
 var viewport=Rect2(Vector2.ZERO,vp)
 for control in [lib.role_choice,lib.role_context,lib.list,lib.detail_scroll,lib.detail_actions]:
  var box=control.get_global_rect()
  check(viewport.encloses(box),"Role control spills outside "+str(vp)+": "+str(box))
 check(lib.role_choice.get_global_rect().end.y<=lib.list.get_global_position().y,"Role picker overlaps list")
 check(lib.role_context.get_global_rect().end.y<=lib.list.get_global_position().y,"Role summary overlaps list")
 check(lib.list.get_global_rect().end.x<lib.detail_scroll.get_global_position().x,"List overlaps preview panel")
 check(lib.role_context.get_combined_minimum_size().y<=lib.role_context.size.y+.5,"Role summary is clipped "+str(vp))
 var preview=button_in(lib.detail_actions,"Preview in 3D")
 check(preview!=null and preview.get_global_rect().end.y<=vp.y,"Preview action not visible "+str(vp))

func dump_evidence(game,lib):
 var path=OS.get_environment("AON_ROLE_BROWSER_EVIDENCE")
 if path=="":return
 var controls=[]
 for control in lib.root.get_children():
  if control is Control:
   var r=control.get_global_rect()
   controls.append({"type":control.get_class(),"text":control.text if control is Label or control is Button or control is LineEdit else control.get_item_text(control.selected) if control is OptionButton else "","rect":[r.position.x,r.position.y,r.size.x,r.size.y]})
 var rows=[]
 for i in lib.list.item_count:
  var m=lib.shown[i]
  var u=lib.shown_bindings[i]
  var icon=lib.list.get_item_icon(i)
  var image=icon.get_image() if icon else null
  var asset=""
  if image and not image.is_empty():
   asset=path.get_base_dir()+"/role-row-%d.png"%i
   image.save_png(asset)
  var r=lib.list.get_item_rect(i)
  var point=r.position+lib.list.get_global_position()
  rows.append({"id":m.id,"name":m.name,"source":lib.binding_label(u),"current":lib.binding_current(u),"text":lib.list.get_item_text(i),"asset":asset,"rect":[point.x,point.y,r.size.x,r.size.y]})
 var detail=[]
 for child in lib.detail.get_children():
  var r=child.get_global_rect()
  var d={"type":child.get_class(),"rect":[r.position.x,r.position.y,r.size.x,r.size.y]}
  if child is Label:
   d.text=child.text
   d.font_size=child.get_theme_font_size("font_size")
  detail.append(d)
 var actions=[]
 for child in lib.detail_actions.get_children():
  var r=child.get_global_rect()
  if child is Button:actions.append({"text":child.text,"rect":[r.position.x,r.position.y,r.size.x,r.size.y]})
 var clip=lib.detail_scroll.get_global_rect()
 var file=FileAccess.open(path,FileAccess.WRITE)
 file.store_string(JSON.stringify({"size":[game.size.x,game.size.y],"controls":controls,"rows":rows,"detail":detail,"actions":actions,"detail_clip":[clip.position.x,clip.position.y,clip.size.x,clip.size.y],"chosen":lib.chosen,"role":lib.role_filter,"summary":lib.role_context.text}))

func test():
 var viewport=SubViewport.new()
 viewport.size=Vector2i(1280,720)
 viewport.disable_3d=true
 root.add_child(viewport)
 var game=Game.new()
 viewport.add_child(game)
 await process_frame
 var lib=game.library
 var art=game.vis
 var db=game.db
 var old_types=db.types.duplicate(true)
 var expected=[]
 for k in db.catalog:
  if art.universal(k) and k!="president":expected.append(k)
 var keys=lib.role_keys()
 check(keys.size()==expected.size() and keys.all(func(k):return expected.has(k)),"Role facet doesn't match all regular selectable roles")
 check(keys.size()>40 and not keys.has("president") and not keys.has("hq") and not keys.has("superTank"),"Facet includes non-selectable appearance roles")
 var total_bindings=0
 var multi_file={}
 var multi_role={}
 for k in keys:
  lib.role_filter=k
  var count=0
  for m in lib.models:
   var bindings=lib.role_bindings(m)
   if bindings.size()>1:multi_file={"model":m,"role":k,"uses":bindings}
   if bindings.size()>0 and m.uses.size()>bindings.size() and m.uses[0].key!=k:multi_role={"model":m,"role":k,"use":bindings[0]}
   for u in bindings:
    count+=1
    var source=lib.binding_source(u)
    check(source>=0 and source<int(db.built_in),"Role includes a non-regular source")
    check(source==1 or art.offers_model(source,k),"Indexed appearance is not available in its native catalog")
    lib.chosen=m.id
    lib.chosen_binding=u
    check(lib.target(m)==u,"Exact role/nation/style binding lost for "+m.id+" / "+k)
  check(count>0,"No indexed appearances for "+k)
  total_bindings+=count
 check(not multi_file.is_empty() and not multi_role.is_empty(),"Test needs actual multi-use source records")
 # The exact same model ID can occur twice for one role, by different nations.
 if not multi_file.is_empty():
  lib.open_role(multi_file.role)
  var seen=[]
  for i in lib.shown.size():
   if lib.shown[i].id==multi_file.model.id:
    select(lib,i)
    seen.append(lib.target(lib.shown[i]))
  check(seen.size()==multi_file.uses.size() and seen.all(func(u):return u in multi_file.uses),"Same-file nation bindings were collapsed or previewed incorrectly")
 # Exact role selection must not silently preview the file's first other role.
 if not multi_role.is_empty():
  lib.open_role(multi_role.role)
  for i in lib.shown.size():
   if lib.shown[i].id==multi_role.model.id and lib.shown_bindings[i]==multi_role.use:
    select(lib,i)
    check(lib.target(lib.shown[i]).key==multi_role.role,"First-use handoff ignored the role facet")
  check(game.saves==0 and game.packets==0,"Browsing model rows has side effects")
 # The general inventory stays intact, including search and categories.
 lib.open()
 check(lib.role_filter=="" and lib.shown.size()==int(lib.data.total),"All Models cannot return to full repository inventory")
 lib.query="cargoship"
 lib.fill()
 check(lib.shown.any(func(m):return m.id=="C-048"),"General model search regressed")
 # Choose the civilian trade role using the actual OptionButton event.
 var at=lib.role_keys().find("trade")+1
 lib.role_choice.select(at)
 lib.role_choice.item_selected.emit(at)
 await process_frame
 check(lib.role_filter=="trade" and lib.shown.size()>=2,"Exact role picker did not build the trade variants")
 check(lib.chosen_binding.get("nation","")=="" and lib.list.get_item_text(lib.list.get_selected_items()[0]).begins_with("CURRENT"),"Role opens on the current shared source")
 for i in lib.shown.size():
  var u=lib.shown_bindings[i]
  check(u.key=="trade" and lib.list.get_item_icon(i)!=null,"Civilian trade variant missing its real model portrait: "+lib.shown[i].id)
 var shared_model=art.db.catalog.trade
 var old_photo=lib.picture(lib.shown[0])
 check(old_photo!=null and old_photo.get_width()>=320,"Actual shared trade source picture missing")
 # All regular nations can share a previewed look, but no change happens until
 # the existing explicit Study Apply button is pressed.
 var france=db.nations.find_custom(func(n):return n[0]=="France")
 # If a source catalog wasn't installed, its indexed row is not offered as
 # a selectable appearance. Use the real resolver's cached catalog list.
 var fr_model=lib.shown[row(lib,"France")]
 var fr_roles=art.study_roles.get(france,[])
 art.study_roles[france]=[]
 check(lib.role_bindings(fr_model,"trade").is_empty(),"Missing national art exposed an unavailable appearance")
 art.study_roles[france]=fr_roles
 var custom=int(db.built_in)
 db.nations.append(["Custom test pack","","",""])
 db.civ_keys[custom]="model-role-test"
 art.nation_art[custom]={"trade":{"source":"custom-only-test"}}
 var fake={"uses":[{"key":"trade","nation":"Custom test pack","as":"model","skin":-1}]}
 check(lib.role_bindings(fake).is_empty(),"A custom pack can be chosen as a regular appearance")
 var france_row=row(lib,"France")
 select(lib,france_row)
 check(lib.list.get_item_text(france_row).begins_with("AVAILABLE") and art.unit_models.is_empty(),"Browsing applies or mislabels unselected appearance")
 press(lib.detail_actions,"Preview in 3D")
 check(game.inspect_keys[game.inspect_idx]=="trade" and game.study_civ==france and game.previews>0,"Unit Study did not receive exact civilian role/source")
 check(art.unit_models.is_empty() and game.saves==0 and game.packets==0,"Preview changed preferences or match packets")
 check(is_same(art.model_for("trade",france),art.art_of(france).trade),"Preview uses the wrong visual source")
 press(game.ui,"Use for all regular nations")
 check(game.saves==1 and game.saved.get_value("unit_models","trade","")=="france","Explicit Apply failed to save stable source key")
 art.studying=false
 for i in int(db.built_in):check(is_same(art.model_for("trade",i),art.art_of(france).trade),"Regular nation did not share applied appearance")
 check(art.model_for("trade",custom).source=="custom-only-test","Custom pack appearance was overwritten")
 art.unit_models.clear()
 art.load_models(game.saved)
 check(art.unit_models=={"trade":france},"Saved appearance did not round-trip")
 press(game.ui,"Models for this role")
 check(lib.role_filter=="trade" and lib.chosen_binding.get("nation","")=="France","Study link failed to focus current role and source")
 check(lib.list.get_item_text(lib.list.get_selected_items()[0]).begins_with("CURRENT"),"Applied appearance not labeled current")
 # Real native control layout at a compact, standard and wide viewport.
 for vp in [Vector2(960,540),Vector2(1280,720),Vector2(1920,1080)]:await layout(game,lib,vp)
 await layout(game,lib,Vector2(1280,720))
 dump_evidence(game,lib)
 # Search intersects the exact role instead of fuzzy searching all model roles.
 lib.query="france"
 lib.fill()
 check(lib.shown.size()==1 and lib.shown_bindings[0].get("nation","")=="France","Search within exact role returned unrelated entries")
 lib.query=""
 lib.fill()
 select(lib,row(lib,""))
 press(lib.detail_actions,"Preview in 3D")
 check(game.study_civ==1 and game.saves==1 and game.packets==0,"Viewing shared default reset preferences without approval")
 press(game.ui,"Restore default")
 check(game.saves==2 and art.unit_models.is_empty() and not game.saved.has_section_key("unit_models","trade"),"Explicit restore did not clear saved source")
 art.studying=false
 for i in int(db.built_in):check(is_same(art.model_for("trade",i),shared_model),"Restore default failed across regular nations")
 check(db.types==old_types and game.packets==0,"Appearance workflow touched stats or emitted network packets")
 lib.close()
 game.free()
 viewport.free()
 if not failures:print("Pass: ",keys.size()," selectable appearance roles, ",total_bindings," exact model bindings, actual civilian portraits, 3 native viewports, preview/read-only browsing, local apply/restore and custom isolation")
 quit(1 if failures else 0)
