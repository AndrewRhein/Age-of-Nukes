extends "res://tools/scenario_native_v2_tcp_qa.gd"
func square_for(p,resource=false,avoid={}):
 var n=int(p.n);var mask=Marshalls.base64_to_raw(p.resourceMask if resource else p.editMask);var raw=Marshalls.base64_to_raw(p.preview)
 for y in range(12,n-12):
  for x in range(12,n-12):
   var ok=true;var land=raw[x+y*n]>=128
   for dy in range(-1,2):
    for dx in range(-1,2):
     var at=Vector2i(x+dx,y+dy)
     if not mask[at.x+at.y*n] or (raw[at.x+at.y*n]>=128)!=land or avoid.has(at):ok=false
   if ok:return {"point":Vector2i(x,y),"brush":"water" if land else "land"}
 return {}
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","real TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 if not is_instance_valid(e):check(false,"No actual editor");g.queue_free();quit(1);return
 await validate(g,e);await button_click(e.version_button);e.version_menu.id_pressed.emit(3);await process_frame
 if e.confirmation.visible:e.confirmation.confirmed.emit();e.confirmation.hide()
 await validate(g,e)
 await button_click(e.tabs[2]);await process_frame
 await choose(e.map_setup_panel.kind,1);await choose(e.map_setup_panel.opening,1)
 var p=await validate(g,e)
 check(e.model.v2() and e.model.config.template.kind=="blank","Actual blank V2 draft missing")
 await button_click(e.tabs[1]);await process_frame
 for i in 2:
  await choose(e.player_panel.seat_picker,i);await button_click(e.player_panel.place_start)
  await tile(e,Vector2i(40,40) if i==0 else Vector2i(140,140));p=await validate(g,e)
 await button_click(e.tabs[0]);await process_frame
 await button_click(named_button(e.sidebar_items,"Civilian assets"));await process_frame
 var road_a=Vector2i(56,56);var road_b=Vector2i(60,56);var worker_a=Vector2i(64,64);var worker_b=Vector2i(68,64)
 p=await place(e,g,"site","road",0,road_a);p=await place(e,g,"site","road",0,road_b)
 p=await place(e,g,"unit","worker",0,worker_a);p=await place(e,g,"unit","worker",0,worker_b)
 check(p.authoredSites.size()==2 and p.authoredUnits.size()==2,"Actual two adjacent road sites/workers not accepted")
 await button_click(named_button(e.sidebar_items,"Terrain / nodes"));await process_frame
 var start_hash=e.validated.hash;var start_doc=e.model.serialized().duplicate(true)
 var square=square_for(p)
 check(not square.is_empty(),"No legal actual terrain square")
 if square.is_empty():g.queue_free();quit(1);return
 for viewport in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=viewport;g.size=Vector2(viewport);e.arrange();await process_frame;await process_frame
  e.set_brush(square.brush);await choose(e.brush_size_picker,1)
  check(e.brush_size==3 and not e.brush_size_picker.disabled and e.map_canvas.brush_preview_diameter()==3 and e.brush_size_picker.get_item_text(e.brush_size_picker.selected)=="3 × 3 tiles","Actual terrain size control mismatch")
  await drag(e.map_canvas,square.point,square.point)
  check(e.model.terrain.size()==9,"Actual3x3 terrain stamp not 9 tiles")
  p=await validate(g,e);check(JSON.parse_string(p.canonical).terrain.size()==3,"Actual3x3 canonical terrain rows missing")
  e.undo();p=await validate(g,e);check(p.hash==start_hash,"Terrain Undo didn't restore exact digest")
  var res_square=square_for(p,true)
  check(not res_square.is_empty(),"No legal resource square")
  if res_square.is_empty():break
  e.set_brush("steel");e.stock=321;await choose(e.brush_size_picker,1)
  await drag(e.map_canvas,res_square.point,res_square.point)
  check(e.model.resources.size()==9,"Actual3x3 resource stamp not 9 nodes")
  p=await validate(g,e);check(JSON.parse_string(p.canonical).resources.size()==9,"Actual authoritative 9 resource nodes missing")
  e.undo();p=await validate(g,e);check(p.hash==start_hash,"Resource Undo didn't restore exact digest")
  for layer in ["site","unit"]:
   e.set_brush("steel");await choose(e.brush_size_picker,5)
   check(e.brush_size==11 and not e.brush_size_picker.disabled and e.map_canvas.brush_preview_diameter()==11,"Other area brushes lost stored size")
   var packet_count=g.sent.size()
   var selector=option_tooltip(e.sidebar_items,"Erase authored layers")
   check(is_instance_valid(selector),"Actual erase layer selector missing")
   await choose(selector,4 if layer=="site" else 5)
   check(e.active_brush()=="erase-"+layer and e.brush_size==11 and e.brush_size_picker.disabled and e.brush_size_picker.get_item_text(e.brush_size_picker.selected)=="11 × 11 tiles","Single-item size control doesn't preserve stored width or is still enabled")
   check(e.brush_size_picker.tooltip_text=="Single-item erase ignores brush size; other brushes keep your selected size." and "Click one authored site or unit" in e.shape_hint.text and "Dragging does not erase more items" in e.shape_hint.text,"Single-item eraser help missing")
   check(e.map_canvas.brush_preview_diameter()==1,"Actual single-item preview cursor claims area brush")
   var f=e.brush_size_picker.get_theme_font("font")
   check(f.get_string_size(e.brush_size_picker.get_item_text(e.brush_size_picker.selected),HORIZONTAL_ALIGNMENT_LEFT,-1,e.brush_size_picker.get_theme_font_size("font_size")).x+24<=e.brush_size_picker.size.x,"Stored brush-size label clipped")
   check(e.shape_hint.get_minimum_size().y<=e.shape_hint.size.y+.1,"Single-item hint clipped")
   var key=InputEventKey.new();key.keycode=KEY_BRACKETLEFT;key.pressed=true;g._unhandled_input(key);await process_frame
   check(e.brush_size==11 and e.brush_size_picker.selected==5 and g.sent.size()==packet_count,"Disabled brush width shortcut changed stored size or emitted packet")
   var a=road_a if layer=="site" else worker_a;var b=road_b if layer=="site" else worker_b
   check(Rect2(Vector2(a)-Vector2(5,5),Vector2(11,11)).has_point(Vector2(b)),"Second item outside nominal brush footprint")
   var before=e.model.past.size()
   await drag(e.map_canvas,a,b)
   var entries=e.model.sites if layer=="site" else e.model.units
   check(not entries.has(a) and entries.has(b) and entries.size()==1 and e.model.past.size()==before+1,"Actual erase single-click behavior did not preserve second item")
   p=await validate(g,e)
   check((p.authoredSites if layer=="site" else p.authoredUnits).size()==1,"Actual backend canonical erase removed more than one authored item")
   print("Actual native ",viewport," ",layer," stored ",e.brush_size_picker.get_item_text(e.brush_size_picker.selected)," disabled ",e.brush_size_picker.disabled," cursor ",e.map_canvas.brush_preview_diameter()," brush drag ",a," to ",b," removed only first, second preserved")
   var erased=p.hash;e.undo();p=await validate(g,e)
   check(p.hash==start_hash and e.model.serialized()==start_doc,"Exact single erase Undo did not restore original")
   e.redo();p=await validate(g,e);check(p.hash==erased,"Exact erase Redo mismatch")
   e.undo();p=await validate(g,e);check(p.hash==start_hash,"Final exact undo mismatch")
  # The ordinary all-layer eraser still uses the retained full area.
  var selector=option_tooltip(e.sidebar_items,"Erase authored layers")
  await choose(selector,0)
  check(e.active_brush()=="erase" and e.brush_size==11 and not e.brush_size_picker.disabled and e.map_canvas.brush_preview_diameter()==11,"All-layer erase failed to restore stored area width")
  await drag(e.map_canvas,road_a,road_a)
  check(e.model.sites.is_empty() and e.model.units.size()==2,"Existing all-layer area eraser changed")
  p=await validate(g,e);check(p.authoredSites.is_empty() and p.authoredUnits.size()==2,"Actual area erase validation changed")
  e.undo();p=await validate(g,e);check(p.hash==start_hash,"All-layer Undo didn't restore original")
  e.set_brush("land")
  check(e.brush_size==11 and not e.brush_size_picker.disabled and e.map_canvas.brush_preview_diameter()==11,"Returning to terrain did not restore stored width")
  check(e.model.serialized()==start_doc and e.model.sites.size()==2 and e.model.units.size()==2,"Repeated viewport changed authored original")
 check(g.sent.all(func(q):return str(q.op).begins_with("scenario_") or q.op in ["changes","reuse-fog","speed","reset"]),"Unexpected gameplay/network command")
 g.queue_free();await process_frame
 if not failures:print("Pass: native three-width actual 3x3 terrain/resource stamps versus truthful single-tile site/unit erase with stored 11x11 area width restored, exact authoritative undo/redo")
 quit(int(failures>0))
