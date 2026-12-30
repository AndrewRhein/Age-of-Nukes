extends SceneTree
const Guide=preload("res://tools/research_guide_test.gd")
const Deck=preload("res://command.gd")
const Discovery=preload("res://research_discovery.gd")
var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1
func row(id,k,seat=0,build=0,q=[]):
 return [id,k,seat,30,32,0,0,100,100,build,0,0,false,false,0,"idle",0,[],q]
func key_native(code,unicode=0,ctrl=false):
 for down in [true,false]:
  var e=InputEventKey.new();e.keycode=code;e.physical_keycode=code;e.unicode=unicode;e.ctrl_pressed=ctrl;e.pressed=down
  root.push_input(e,true);await process_frame
func type_native(value):
 for i in value.length():
  var c=value[i];await key_native(c.to_upper().unicode_at(0),c.unicode_at(0))
func joy(button):
 for down in [true,false]:
  var e=InputEventJoypadButton.new();e.button_index=button;e.pressed=down;e.pressure=1. if down else 0.
  root.push_input(e,true);await process_frame
func click(pt):
 for down in [true,false]:
  var e=InputEventMouseButton.new();e.position=pt;e.global_position=pt;e.pressed=down;e.button_index=MOUSE_BUTTON_LEFT
  root.push_input(e,true);await process_frame
func make_game():
 var g=Guide.Game.new()
 for child in [g.world,g.camera,g.hud,g.lens,g.ui,g.dash,g.chart]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.size=Vector2(1024,600);g.vis=Guide.Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 # The package gate uses the normal baked source roster. Sparse local runs
 # may use exact source-derived definitions without mutating generated atlas.
 if not g.db.types.has("sitePlanning"):
  var path=OS.get_environment("AON_MUNICIPAL_ROSTER")
  if path!="" and FileAccess.file_exists(path):
   var source=JSON.parse_string(FileAccess.get_file_as_string(path))
   for k in source.types:g.db.types[k]=source.types[k]
   g.db.types.university.train=source.train
 if not g.db.types.has("roadFreight"):
  var path=OS.get_environment("AON_FREIGHT_ROSTER")
  if path!="" and FileAccess.file_exists(path):
   var source=JSON.parse_string(FileAccess.get_file_as_string(path))
   for k in source.types:g.db.types[k]=source.types[k]
   for site in source.train:g.db.types[site].train=source.train[site]
 var seats=[]
 for i in 12:seats.append({"civ":i%4})
 g.session={"stress":false,"watch":false,"seat":0,"online":false,"players":seats,"municipalWorks":true,"freightResearch":true}
 g.state={"stock":[1000,1000,1000,1000,1000],"used":1,"pending":0,"cap":10,"tick":1,"flow":0,"breaks":[],"finances":{"gain":{},"rate":0,"housing":0},"pause":false,"speed":1,"tech":{},"locks":{"agricultureIII":"Advance to Modern Day at headquarters","prefabrication":"Advance to Modern Day at headquarters","buildingCare":"Advance to Modern Day at headquarters","oceanManifests":"Advance to Modern Day at headquarters"},"era":1,"dead":false,"win":-1}
 g.units={2:row(2,"hq"),10:row(10,"farm"),11:row(11,"mine",1),12:row(12,"university"),13:row(13,"lumber"),14:row(14,"refinery"),20:row(20,"market"),21:row(21,"port")}
 g.selected=[2];g.deck=Deck.new(g);g.hud.draw.connect(func():g.deck.buttons.clear();g.deck.layout();g.deck.draw_tree())
 return g
func open_guide(g):
 if not g.deck.tree_open:await key_native(KEY_F2)
 g.hud.queue_redraw();await process_frame;await process_frame
 var region=g.deck.buttons.filter(func(b):return b[1]==["research"])
 check(region.size()==1,"F2 native entry count: "+str(region.size()))
 if region.is_empty():return null
 await click(region[0][0].get_center());await process_frame;await process_frame
 return g.deck.research_browser
func query(b,text):
 b.search.text=text;b.search.text_changed.emit(text);await process_frame
func pick(b,k):
 check(k in b.row_keys,"Missing row "+k)
 if not k in b.row_keys:return
 var i=b.row_keys.find(k);b.rows.select(i);b.rows.ensure_current_is_visible();b.rows.deselect(i);await process_frame
 await click(b.rows.global_position+b.rows.get_item_rect(i).get_center());check(b.selected==k,"Actual row wanted "+k+" selected "+b.selected+" rect "+str(b.rows.get_item_rect(i))+" scroll "+str(b.rows.get_v_scroll_bar().value))
func bounds(g,b):
 var view=Rect2(Vector2.ZERO,g.size)
 var controls=[b.title,b.context,b.back,b.close_button,b.search,b.categories,b.statuses,b.rows,b.count_label,b.reset,b.detail,b.locate,b.related_jump]
 check(view.encloses(b.panel.get_global_rect()),"Panel exceeds viewport")
 for i in controls.size():
  var a=controls[i]
  check(view.encloses(a.get_global_rect()),"Control outside viewport "+str(a))
  for j in range(i+1,controls.size()):check(not a.get_global_rect().intersects(controls[j].get_global_rect()),"Top-level controls overlap")
  if a is Button or a is OptionButton:check(a.get_theme_font("font").get_string_size(a.text,HORIZONTAL_ALIGNMENT_LEFT,-1,a.get_theme_font_size("font_size")).x+22<=a.size.x,"Button label clipped: "+a.text)
 for a in b.related_buttons.values():check(a.get_theme_font("font").get_string_size(a.text,HORIZONTAL_ALIGNMENT_LEFT,-1,a.get_theme_font_size("font_size")).x+20<=a.size.x,"Related label clipped: "+a.text)
func model():
 check(Discovery.matches("Crop rotation • Precision farming"," CROP  \tfarming "),"Multiword casefold failed")
 check(not Discovery.matches("Crop rotation","crop ore"),"Search incorrectly uses OR")
 var types={"ind":{"age":0},"avi":{"age":1},"sitePlanning":{"age":1},"prefabrication":{"age":2,"study":"sitePlanning"},"buildingCare":{"age":2,"study":"sitePlanning"},"hidden":{"age":2,"study":"sitePlanning"}}
 var choices=["ind","avi","sitePlanning","prefabrication","buildingCare"]
 var groups={"ind":1,"avi":1,"sitePlanning":7,"prefabrication":7,"buildingCare":7,"hidden":7}
 check(Discovery.dependencies("avi",types.avi)==["ind"] and Discovery.dependencies("prefabrication",types.prefabrication)==["avi","sitePlanning"],"Direct prerequisites incorrect")
 check(Discovery.links("sitePlanning",choices,types,groups)==[["ind","Prior"],["prefabrication","Next"],["buildingCare","Next"]],"Direct successors or hidden filtering wrong")
 check(Discovery.links("prefabrication",choices,types,groups)==[["avi","Prior"],["sitePlanning","Prior"],["buildingCare","Related"]],"Sibling dependency traversal wrong")
func run():
 model()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=make_game();var b=await open_guide(g)
 check(b!=null and b.entries.size()==16,"Visible roster incomplete")
 if not b:quit(1);return
 # Actual keyboard search via Ctrl+F and real text input. No chat/worker
 # shortcuts are consumed by the game; Enter only moves focus to results.
 await key_native(KEY_F,0,true);check(root.gui_get_focus_owner()==b.search,"Ctrl+F did not focus native search")
 await type_native("crop rotation");check(b.query=="crop rotation" and b.row_keys==["agricultureII","agricultureIII"],"Actual multi-term name/prerequisite search wrong: "+str(b.row_keys))
 await key_native(KEY_ENTER);check(root.gui_get_focus_owner()==b.rows and not g.chatting and g.sent.is_empty(),"Search Enter leaked to chat/game or failed focus")
 # Actual live status filter: shortage at same tick changes a matched row;
 # no stale inspect details and no focus churn when another balance updates.
 await key_native(KEY_F,0,true);await query(b,"need supplies");g.state.stock=[0,0,0,0,0];b.sync();check(b.row_keys.size()>0 and root.gui_get_focus_owner()==b.search,"Live shortage search/focus incorrect")
 g.state.stock=[10000,10000,10000,10000,10000];b.sync();check(b.row_keys.is_empty() and b.fields.name.text=="No matching research" and not b.progress_bar.visible and b.locate.disabled,"No-match state retained stale details")
 await click(b.reset.get_global_rect().get_center());check(b.query=="" and b.row_keys.size()==16,"Reset filters not restoring full actual roster")
 # Select locked Prefabrication through search. Checklist shows multiple
 # live blockers separately from quoted affordability and direct links.
 await query(b,"prefabrication");await pick(b,"prefabrication");g.state.stock[0]=0;b.sync()
 check("Modern Day — Missing" in b.fields.requirements.text and "University — Met" in b.fields.requirements.text and "Site Planning — Missing" in b.fields.requirements.text,"Live prerequisite checklist incomplete: "+b.fields.requirements.text)
 check("Short" in b.fields.affordability.text and "220 Food" in b.fields.affordability.text and "Locked" in b.fields.status.text,"Locked quote did not show independent live shortage")
 var prior=b.related_buttons.get("sitePlanning");check(prior!=null and b.related_buttons.has("avi") and b.related_buttons.has("buildingCare"),"Direct and related links missing")
 if prior:
  check(not b.related_jump.disabled and "3" in b.related_jump.text,"Related shortcut/count missing")
  await click(b.related_jump.get_global_rect().get_center());check(root.gui_get_focus_owner() in b.related_buttons.values(),"Related shortcut did not focus links")
  b.detail.ensure_control_visible(prior);await process_frame;await click(prior.get_global_rect().get_center())
 check(b.selected=="sitePlanning" and b.query=="" and b.category==0 and b.status_filter==0 and root.gui_get_focus_owner()==b.rows,"Related click did not reset incompatible filters/select row")
 # Actual active and waiting paid queue progress; completion is visible even
 # after stock falls; no new resource requirement for queued/completed work.
 g.state.stock=[0,0,0,0,0];g.units[12][18]=[["sitePlanning",90]];b.sync();check(b.progress_bar.visible and is_equal_approx(b.progress_bar.value,.5) and "9 s" in b.fields.progress.text and "no new payment" in b.fields.affordability.text,"Active queue progress or already-paid funding incorrect")
 g.units[12][18]=[["tools",10],["sitePlanning",180]];b.sync();check(b.progress_bar.visible and b.progress_bar.value==0. and "position 2" in b.fields.progress.text,"Waiting study progress incorrect")
 g.units[12][18]=[];g.state.tech.sitePlanning=true;b.sync();check(b.progress_bar.visible and b.progress_bar.value==1. and "completed" in b.fields.affordability.text.to_lower(),"Researched progress not complete")
 # Editing while the snapshot changes keeps the same search control/caret;
 # related buttons update status in place without stealing focus.
 await key_native(KEY_F,0,true);await query(b,"site planning");b.search.caret_column=4;g.state.stock[0]=5000;b.sync();check(root.gui_get_focus_owner()==b.search and b.search.caret_column==4 and b.selected=="sitePlanning","Live state update caused search focus or caret churn")
 var button=b.related_buttons.get("prefabrication")
 if button:
  button.grab_focus();g.state.era=2;g.state.locks={};g.state.stock=[10000,10000,10000,10000,10000];b.sync();check(b.related_buttons.get("prefabrication")==button and root.gui_get_focus_owner()==button and "Available" in button.text,"Related status rebuild stole focus")
 # Choose least-busy legitimate own site, not a lower id with long queue.
 g.units[12][18]=[["tools",400]];g.units[22]=row(22,"university",0,0,[["tools",10],["prefabrication",20]]);g.units[23]=row(23,"university",1)
 b.reset_filters();await query(b,"building care");await pick(b,"buildingCare");check(int(b.entries.buildingCare.id)==22,"Locate did not choose the actual shortest own queue")
 # All viewport controls and actual related labels fit, scroll only within
 # the native detail panel. Native paid selection remains elsewhere.
 for size_ in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=size_;root.size=Vector2i(size_);b.arrange();await process_frame;await process_frame;bounds(g,b)
 check(g.sent.is_empty() and g.selected==[2] and not g.chatting,"Read-only guide altered selection or sent an order")
 await click(Vector2(3,3));check(g.sent.is_empty() and g.deck.tree_open,"Outer modal click-through")
 # Real native Locate button selects the least-busy own site without an order.
 await click(b.locate.get_global_rect().get_center());check(not g.deck.tree_open and g.selected==[22] and g.centered==22 and g.sent.is_empty(),"Actual locate chose wrong site or issued research")
 b=await open_guide(g);check(b!=null,"Could not reopen after legitimate locate")
 if not b:quit(1);return
 # Native controller-style D-pad and A/B, where the engine maps UI actions.
 b.reset_filters();b.rows.grab_focus();b.rows.select(0);b.on_row(0);var first=b.selected
 var dpad=InputEventJoypadButton.new();dpad.button_index=JOY_BUTTON_DPAD_DOWN;dpad.pressed=true
 if InputMap.event_is_action(dpad,"ui_down"):
  await joy(JOY_BUTTON_DPAD_DOWN);check(b.selected!=first,"Native controller D-pad did not navigate list")
 var accept=InputEventJoypadButton.new();accept.button_index=JOY_BUTTON_A;accept.pressed=true
 if InputMap.event_is_action(accept,"ui_accept"):
  await query(b,"road freight");b.reset.grab_focus();await joy(JOY_BUTTON_A);check(b.query=="" and b.row_keys.size()==16,"Native controller reset activation failed")
 # Current followed seat only; Watch never locates or orders. B dismisses
 # the entire modal, independent of which control currently has focus.
 g.session.watch=true;g.session.seat=1;g.state.tech={};b.sync();await query(b,"steel");check(b.locate.disabled,"Watch allowed locate")
 b.locate_site();check(g.sent.is_empty() and g.selected==[22],"Watch navigation issued a command")
 await joy(JOY_BUTTON_B);check(not g.deck.tree_open and not is_instance_valid(g.deck.research_browser),"Controller B did not dismiss guide")
 check(not g.chatting and g.sent.is_empty(),"Native keyboard/controller guide sent gameplay")
 g.free()
 if failures:quit(1)
 else:print("Pass: actual F2 multiword input, live filters/checklists/affordability/progress, related navigation and no focus churn, least-busy own site, keyboard/controller modal isolation, 1024/1600/1920");quit()
func _init():run.call_deferred()
