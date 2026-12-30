extends "res://tools/scenario_native_tcp_qa.gd"
# Actual native keyboard/brush interactions and real local engine canonical
# previews. No game starts, no relay, no gameplay or production asset changes.
func key(code,unicode=0,ctrl=false):
 for down in [true,false]:
  var event=InputEventKey.new();event.keycode=code;event.unicode=unicode if down else 0;event.ctrl_pressed=ctrl;event.pressed=down;root.push_input(event,true)
  await process_frame
func choose_brush(e,kind):
 for item in e.brush_buttons:
  if item[1]==kind:
   e.sidebar.ensure_control_visible(item[0]);await process_frame;await button_click(item[0]);check(e.brush==kind,"Native brush selection failed: "+kind);return
 check(false,"Brush unavailable: "+kind)
func type_stock(e,value):
 e.sidebar.ensure_control_visible(e.stock_spin);await process_frame
 var line=e.stock_spin.get_line_edit()
 check(e.stock_spin.editable and line.editable,"Resource stock control not editable")
 await click(line.get_global_rect().get_center());check(line.has_focus(),"Stock line did not take keyboard focus")
 await key(KEY_A,0,true)
 for digit in str(value):await key(KEY_0+int(digit),digit.unicode_at(0))
 await key(KEY_ENTER)
 check(int(e.stock_spin.value)==value and e.stock==value,"Actual keyboard stock entry not committed: "+str([e.stock_spin.value,e.stock,value]))
func import_document(g,e,d):
 e.import_text(JSON.stringify(d));var id=e.import_pending
 check(id>0,"Native import did not request real preview")
 if not id:return {}
 var p=await packet(g,id)
 check(p.get("ok",false) and e.is_valid(),"Actual scenario rejected: "+str(p.get("error","")))
 return p
func civilian_fixture(version):
 var d=Draft.blank(version);d.name="Stock and clear V%d"%version;d.seats[1].bot=false
 if version<2:return d
 d.template.kind="blank";d.template.opening="minimal";d.seats[0].start=[40,40];d.seats[1].start=[140,140];d.description="Two settlements with a reserve and a civilian objective.";d.tags=["civic"]
 d.rules.era=1;d.rules.minutes=45;d.seats[0].stock=[100,200,300,400,500]
 d.terrain=[[75,73,5,"water"]];d.resources=[[65,65,"oil",2345]]
 d.sites=[[0,"home",34,36,0]] if version>=4 else [[0,"home",34,36]]
 d.units=[[0,"worker",42,45,null]] if version>=3 else [[0,"worker",42,45]]
 d.triggers={"format":"age-of-nukes-scenario-triggers","version":2,"objectives":[{"id":"civic","audience":"all","title":"Civilian task"}],"triggers":[{"id":"later","name":"Later","when":[{"kind":"timer","ticks":5}],"effects":[{"kind":"complete","objective":"civic"}]}]}
 if version>=4:
  d.sites.append([0,"airport",60,46,1]);d.berths=[[0,"airlift",60,46],[0,"airlift",60,46]]
 if version==5:
  d.triggers.version=3;d.triggers.regions=[{"id":"yard","name":"Town yard","x":40,"y":44,"width":5,"height":5}]
 return d
func clear_button(e):
 var stack=[e.sidebar_items]
 while not stack.is_empty():
  var n=stack.pop_back()
  if n is Button and n.text=="Clear authored edits":return n
  stack.append_array(n.get_children())
 return null
func clear_dialog(e):
 var b=clear_button(e);check(is_instance_valid(b),"No actual clear button")
 if not is_instance_valid(b):return
 e.sidebar.ensure_control_visible(b);await process_frame;await button_click(b);await process_frame
 check(e.confirmation.visible,"Actual native clear dialog not visible")
func dismissal(e,accept):
 # The real modal is a Window, so drive its actual native standard buttons.
 var b=e.confirmation.get_ok_button() if accept else e.confirmation.get_cancel_button()
 if is_instance_valid(b):b.pressed.emit()
 await process_frame
 check(not e.confirmation.visible,"Native modal did not close")
func check_clear(g,e,p,version):
 var before=e.model.serialized();var old_history=e.model.past.size();var revision=e.model.revision
 var terrain=e.model.terrain.size();var resource_count=e.model.resources.size();var removals=e.model.removals.size();var sites=e.model.sites.size();var units=e.model.units.size();var berths=e.model.berth_count()
 await clear_dialog(e)
 var txt=e.confirmation.dialog_text
 check("ALL authored map edits" in txt and "Terrain cells: %d"%terrain in txt and "Resource additions: %d"%resource_count in txt and "One Undo" in txt,"Clear confirmation omits terrain/resource counts")
 if version>=2:check("Generated resource removals: %d"%removals in txt and "Sites: %d"%sites in txt and "Units: %d"%units in txt and "custom starts" in txt and "objectives/triggers stay" in txt,"Clear confirmation omits changed layers/retained data")
 else:check("Sites:" not in txt and "Facility berths:" not in txt,"V1 shows nonexistent layers")
 if version>=4:check("Facility berths: %d"%berths in txt,"Berth row count wrong")
 else:check("Facility berths:" not in txt,"Pre-V4 shows nonexistent berths")
 check(e.confirmation.size.x<=root.size.x and e.confirmation.size.y<=root.size.y,"Confirmation exceeds viewport")
 await dismissal(e,false)
 check(e.model.revision==revision and e.model.serialized()==before and e.is_valid(),"Cancel changed validated scenario")
 await clear_dialog(e);await dismissal(e,true)
 check(e.model.past.size()==old_history+1 and e.model.revision==revision+1 and not e.is_valid(),"Clear was not a single invalidated edit")
 var cleared=await validate(g,e);var expected=before.duplicate(true)
 for layer in ["terrain","resources","removals","sites","units","berths"]:
  if expected.has(layer):expected[layer]=[]
 check(e.model.serialized()==expected and JSON.stringify(JSON.parse_string(cleared.canonical))==JSON.stringify(JSON.parse_string(JSON.stringify(expected))) and not e.host_button.disabled,"Clear removed preserved starts/rules/triggers or failed real two-human validation")
 e.undo();var restored=await validate(g,e)
 check(restored.hash==p.hash and restored.canonical==p.canonical and e.model.serialized()==before,"Single Undo did not restore exact full scenario")
 e.redo();var redone=await validate(g,e)
 check(redone.hash==cleared.hash and redone.canonical==cleared.canonical,"Redo did not restore exact cleared scenario")
 e.undo();restored=await validate(g,e)
 check(restored.hash==p.hash,"Second Undo lost exact scenario")
 print("V%d %s: stock, cleared %s, exact undo/redo and Host eligibility"%[version,str(root.size),str([terrain,resource_count,removals,sites,units,berths])])
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","real TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 for version in [1,2,3,4,5]:
  root.size=Vector2i(1024,600) if version<=2 else Vector2i(1600,900) if version==3 else Vector2i(1920,1080)
  g.size=Vector2(root.size);await process_frame;await process_frame
  var p=await import_document(g,e,civilian_fixture(version))
  if not p.get("ok",false):g.queue_free();quit(1);return
  e.select_tab(0);await process_frame
  await choose_brush(e,"water");check(not e.stock_spin.editable,"Terrain should not edit stock")
  if version==1:
   check(not e.brush_buttons.any(func(item):return item[1]=="oil"),"V1 unexpectedly exposes Oil")
   var path=run_for(p,1);e.brush_size=1;e.set_brush(path.brush);await drag(e.map_canvas,path.a,path.a);p=await validate(g,e)
   var resource=point_for(Marshalls.base64_to_raw(p.resourceMask),e.model.n,{path.a:true});await choose_brush(e,"food");await type_stock(e,4321);await drag(e.map_canvas,resource,resource);p=await validate(g,e)
   check(e.model.resources.get(resource)==["food",4321],"V1 keyboard stock did not paint actual food")
  else:
   await choose_brush(e,"oil");var value=5430+version;await type_stock(e,value);e.brush_size=1
   var oil=Vector2i(95,65);await drag(e.map_canvas,oil,oil);p=await validate(g,e)
   check(e.model.resources.get(oil)==["oil",value] and p.oilFields.any(func(o):return int(o[0])==oil.x and int(o[1])==oil.y and int(o[2])==value),"Keyboard-entered oil did not reach real authored World")
   await choose_brush(e,"remove");check(not e.stock_spin.editable,"Generated removal should not edit stock")
   await choose_brush(e,"food");check(e.stock_spin.editable,"Food lost stock editability")
  await check_clear(g,e,p,version)
 # A real generated resource removal is restored by the same action, never
 # silently preserved or mistaken for an authored resource addition.
 var generated=Draft.blank(2);generated.seats[1].bot=false
 var p=await import_document(g,e,generated);var mask=Marshalls.base64_to_raw(p.removalMask);var removed=Vector2i(-1,-1)
 for i in mask.size():
  if mask[i] in [1,2,3]:removed=Vector2i(i%e.model.n,i/e.model.n);break
 check(removed.x>=0,"No actual generated removal tile")
 if removed.x>=0:
  await choose_brush(e,"remove");e.brush_size=1;await drag(e.map_canvas,removed,removed);p=await validate(g,e)
  check(e.model.removals.size()==1,"Real generated removal missing")
  await check_clear(g,e,p,2)
 g.queue_free();await process_frame
 if failures:quit(1)
 else:print("Pass: actual native keyboard paint stock V1–V5, version-correct Oil, exact all-layer destructive confirmation, cancel/undo/redo, 3 viewports and real TCP two-human scenario validation");quit()
