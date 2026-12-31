extends "res://tools/scenario_native_authoring_tcp_qa.gd"
const ShapeGeometry=preload("res://scenario_shapes.gd")
func pointer(canvas,tile,kind):
 var at=canvas.global_position+canvas.point_at(tile)
 if kind=="move":
  var motion=InputEventMouseMotion.new();motion.position=at;motion.global_position=at;root.push_input(motion,true)
 else:
  var event=InputEventMouseButton.new();event.button_index=MOUSE_BUTTON_LEFT;event.position=at;event.global_position=at;event.pressed=kind=="press";root.push_input(event,true)
 await process_frame
func key_input(code):
 var k=InputEventKey.new();k.keycode=code;k.pressed=true;root.push_input(k,true);await process_frame
 k=InputEventKey.new();k.keycode=code;k.pressed=false;root.push_input(k,true);await process_frame
func select_shape(e,index):
 e.sidebar.ensure_control_visible(e.shape_picker);await process_frame;await choose(e.shape_picker,index)
func expected_shape(e,mode,a,b,brush,width):
 var geometry=ShapeGeometry.geometry(mode,a,b,width,e.model.n)
 var result=e.model.terrain.duplicate(true);var blocked=0
 for row in geometry.spans:
  for x in range(row.y,row.z+1):
   var p=Vector2i(x,row.x)
   if brush=="erase-terrain":result.erase(p)
   elif not e.model.paint_allowed(p,brush):blocked+=1
   else:result[p]=brush
 return {"geometry":geometry,"terrain":result,"blocked":blocked}
func prospective(e,a,b,mode,brush,width):
 var c=e.map_canvas;var original=e.model.serialized().duplicate(true);var rev=e.model.revision;var history=e.model.past.duplicate(true)
 var expected=expected_shape(e,mode,a,b,brush,width)
 await pointer(c,a,"move");await pointer(c,a,"press");await pointer(c,b,"move")
 check(c.shape_dragging and c.shape_guide==expected.geometry and e.model.serialized()==original and e.model.revision==rev and e.model.past==history and not e.model.painting,"Live shape guide was inaccurate or mutated before release")
 return expected
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual shape TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 await validate(g,e)
 e.select_workspace("tools",false);await process_frame
 await button_click(named_button(e.sidebar_items,"Quick-start templates…"))
 if not await until(func():return is_instance_valid(e.template_panel) and e.template_panel.catalog.size()==7,"actual two-human township catalog"):g.queue_free();quit(1);return
 var tp=e.template_panel;await template_select(tp,"balanced-two-townships")
 var start=g.sent.size();await button_click(tp.verify_button);var p=await packet(g,last_request(g,"scenario_template",start))
 check(p.get("ok",false),"Actual township preview unavailable")
 await button_click(tp.use_button);await process_frame
 if e.confirmation.visible:e.confirmation.hide();e.confirmation.confirmed.emit();await process_frame
 e.select_tab(0,false);await process_frame
 check(e.model.config.version==2 and e.human_count()==2 and e.is_valid(),"Actual two-human V2 scenario unavailable")
 var base=e.model.serialized().duplicate(true);var base_hash=e.validated.hash;var original_history=e.model.past.duplicate(true)
 for dims in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080),Vector2i(1024,600)]:
  root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame;await process_frame
  e.sidebar.ensure_control_visible(e.shape_picker);await process_frame
  check(Rect2(Vector2.ZERO,Vector2(dims)).encloses(e.sidebar.get_global_rect()) and e.sidebar.get_global_rect().encloses(e.shape_picker.get_global_rect()) and e.shape_picker.item_count==4,"Native shape selector inaccessible at "+str(dims))
 var c=e.map_canvas;c.fit();c.zoom_by(3.0,c.size*.5)
 # Pan to the actual upper-left map tiles at a useful scale.
 c.pan+=c.size*.5-c.point_at(Vector2i(15,15));c.clamp_pan();await process_frame
 e.set_brush("water")
 await select_shape(e,2)
 var a=Vector2i(0,0);var b=Vector2i(7,6)
 var expected=await prospective(e,a,b,"rectangle","water",e.brush_size)
 check(expected.blocked>0 and expected.terrain.size()>0,"Actual edge mask fixture lacks protected and editable cells")
 await pointer(c,b,"release")
 check(e.model.terrain==expected.terrain and e.model.blocked_points.size()==expected.blocked and e.model.past.size()==original_history.size()+1 and not c.shape_dragging,"Protected shape release changed wrong cells or history")
 check(not e.can_shape() or e.is_valid(),"Unvalidated next shape remained enabled")
 p=await validate(g,e)
 check(p.get("ok",false) and e.is_valid(),"Actual strict shape rectangle preview rejected")
 var rectangle_doc=e.model.serialized().duplicate(true);var rectangle_hash=p.hash
 e.undo();p=await validate(g,e);check(p.hash==base_hash and e.model.serialized()==base and e.model.past==original_history,"Actual rectangle Undo not exact")
 e.redo();p=await validate(g,e);check(p.hash==rectangle_hash and e.model.serialized()==rectangle_doc,"Actual rectangle Redo not exact")
 # Reverse straight line guide and exact one-stroke commit. Keyboard selects
 # the mode, existing bracket width and zoom controls remain separate.
 e.set_brush("deep-water");await key_input(KEY_L)
 check(e.shape_tool=="line","Native L did not select straight strip")
 e.brush_size=3
 a=Vector2i(18,18);b=Vector2i(8,12)
 expected=await prospective(e,a,b,"line","deep-water",3)
 var before_count=e.model.past.size();await pointer(c,b,"release")
 check(e.model.terrain==expected.terrain and e.model.past.size()==before_count+1,"Actual reverse line shape not one history edit")
 p=await validate(g,e);check(p.get("ok",false),"Actual line preview rejected")
 # Cancel during a live rectangle: escape neither changes tiles nor leaves
 # the editor. Then test an actual outside-map release.
 await key_input(KEY_O);check(e.shape_tool=="outline","Native O did not choose outline")
 a=Vector2i(5,23);b=Vector2i(16,30);var before=e.model.serialized();var hist=e.model.past.duplicate(true)
 await prospective(e,a,b,"outline","deep-water",3)
 await key_input(KEY_ESCAPE);await pointer(c,b,"release")
 check(g.page=="scenario" and not c.shape_dragging and e.model.serialized()==before and e.model.past==hist,"Escape changed shape/draft or left editor")
 await pointer(c,a,"move");await pointer(c,a,"press");await pointer(c,Vector2i(-2,20),"move");await pointer(c,Vector2i(-2,20),"release")
 check(not c.shape_dragging and e.model.serialized()==before and e.model.past==hist,"Outside-map release changed tiles")
 # Real pending native config signal invalidates the originally captured
 # revision even though the shape itself had not changed a tile.
 await prospective(e,a,b,"outline","deep-water",3)
 e.name_box.text="Shape geometry test";e.name_box.text_changed.emit(e.name_box.text);await process_frame
 var config_only=e.model.serialized();var config_history=e.model.past.duplicate(true)
 await pointer(c,b,"release")
 check(not c.shape_dragging and e.model.serialized()==config_only and e.model.past==config_history,"Stale captured shape applied after configuration changed")
 p=await validate(g,e);check(p.get("ok",false),"Validated stale-cancel configuration")
 expected=await prospective(e,a,b,"outline","deep-water",3);before_count=e.model.past.size()
 await pointer(c,b,"release");check(e.model.terrain==expected.terrain and e.model.past.size()==before_count+1,"Actual outlined rectangle failed exact one edit")
 p=await validate(g,e);check(p.get("ok",false),"Actual outline preview rejected")
 # Shapes must not apply to broad erase or resources. Only explicit terrain
 # erase in V2; other layers retain byte-identical authored rows.
 e.set_brush("food");check(e.shape_tool=="freehand" and e.shape_picker.disabled and not e.can_shape(),"Resource brush allowed a shape")
 e.erase_layer="erase";e.set_brush("erase");check(e.shape_picker.disabled,"All-layer erase allowed a shape")
 var layer=option_tooltip(e.sidebar_items,"Erase authored layers");await choose(layer,1)
 check(e.active_brush()=="erase-terrain" and not e.shape_picker.disabled,"Explicit terrain-erase layer did not enable shapes")
 await select_shape(e,2)
 a=Vector2i(2,2);b=Vector2i(4,4);var resources=e.model.resources.duplicate(true);var sites=e.model.sites.duplicate(true);var units=e.model.units.duplicate(true)
 expected=await prospective(e,a,b,"rectangle","erase-terrain",e.brush_size);await pointer(c,b,"release")
 check(e.model.terrain==expected.terrain and e.model.resources==resources and e.model.sites==sites and e.model.units==units,"Shape erasure touched a nonterrain layer")
 p=await validate(g,e);check(p.get("ok",false),"Actual terrain-only erase rejected")
 e.set_brush("land");await key_input(KEY_F)
 check(e.fill_mode and e.shape_tool=="freehand","Existing fill not independent from shape")
 await key_input(KEY_F);check(not e.fill_mode,"Existing fill toggle off failed")
 await key_input(KEY_F);check(e.fill_mode,"Existing fill toggle on failed")
 await key_input(KEY_B);check(e.shape_tool=="freehand" and not e.fill_mode,"Native B did not restore freehand from active fill")
 var out=OS.get_environment("AON_QA_EXPORT");var selfcontained=out.is_empty()
 if selfcontained:out=ProjectSettings.globalize_path("user://native-shape-result.json")
 check(e.write_file(out) and FileAccess.get_sha256(out)==p.hash,"Exact shape export failed")
 check(g.profile==profile and not g.profile_writes,"Shape authoring changed normal profile")
 print("Actual native shape-authored file: ",out," SHA256 ",p.hash)
 g.queue_free();await process_frame;await process_frame
 if selfcontained and not failures:
  OS.set_environment("AON_SCENARIO_CASE","native-authored");OS.set_environment("AON_SCENARIO_AUTHORED_FILE",out)
  var node=OS.get_environment("AON_QA_NODE")
  if node.is_empty():node="node"
  var report=[];var status=OS.execute(node,["tools/scenario_multiplayer_qa.mjs"],report,true)
  for line in report:print(line)
  check(status==0,"Actual shape-file peer roundtrip failed")
 if not failures:print("Pass: actual native exact shape guide, protected edge, release/cancel/stale, one-step undo/redo, terrain-only erase, freehand/fill keys, 3 viewport sizes and exact real preview/export/peers")
 quit(int(failures>0))
