extends SceneTree
const Draft=preload("res://scenario_draft.gd")
class Game extends "res://main.gd":
 var sent=[]
 var closed=false
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true))
 func close_scenario_editor():closed=true;scenario_editor.queue_free();scenario_editor=null
var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1
func button_click(b):
 check(is_instance_valid(b) and not b.disabled,"Button unavailable: "+str(b))
 if not is_instance_valid(b) or b.disabled:return
 await click(b.get_global_rect().get_center())
func click(pt):
 var motion=InputEventMouseMotion.new();motion.position=pt;motion.global_position=pt;root.push_input(motion,true);await process_frame
 for down in [true,false]:
  var event=InputEventMouseButton.new();event.button_index=MOUSE_BUTTON_LEFT;event.position=pt;event.global_position=pt;event.pressed=down;root.push_input(event,true)
  await process_frame
func drag(canvas,a,b):
 var p=canvas.global_position+canvas.point_at(a);var q=canvas.global_position+canvas.point_at(b)
 var start=InputEventMouseButton.new();start.button_index=MOUSE_BUTTON_LEFT;start.pressed=true;start.position=p;start.global_position=p;root.push_input(start,true);await process_frame
 var motion=InputEventMouseMotion.new();motion.position=q;motion.global_position=q;motion.relative=q-p;motion.button_mask=MOUSE_BUTTON_MASK_LEFT;root.push_input(motion,true);await process_frame
 var end=InputEventMouseButton.new();end.button_index=MOUSE_BUTTON_LEFT;end.pressed=false;end.position=q;end.global_position=q;root.push_input(end,true);await process_frame
func response(packet,edge=184):
 var scenario=JSON.parse_string(packet.scenario) if packet.scenario is String else packet.scenario
 var text=JSON.stringify(scenario)
 var raw=PackedByteArray();raw.resize(edge*edge);raw.fill(173)
 # A small generated lake and resource/start positions, not authored edits.
 for y in range(25,30):
  for x in range(25,30):raw[x+y*edge]=113
 for run in scenario.terrain:
  for x in range(int(run[0]),int(run[0])+int(run[2])):
   if x<edge and int(run[1])<edge:raw[x+int(run[1])*edge]=173 if run[3]=="land" else 113 if run[3]=="water" else 83
 var edit=PackedByteArray();edit.resize(edge*edge);edit.fill(1)
 var resources=edit.duplicate()
 edit[90+90*edge]=0;resources[90+90*edge]=0
 for node in scenario.resources:edit[int(node[0])+int(node[1])*edge]=0;resources[int(node[0])+int(node[1])*edge]=0
 return {"scenario_result":true,"action":"preview","requestId":packet.requestId,"ok":true,"canonical":text,"hash":text.sha256_text(),"n":edge,"preview":Marshalls.raw_to_base64(raw),"editMask":Marshalls.raw_to_base64(edit),"resourceMask":Marshalls.raw_to_base64(resources),"bases":[[30,30],[150,150]],"nodes":[[40,40,0,1500],[50,50,1,1500]],"map":0,"size":0,"biome":"temperate","seed":0}
func validate(g,e):
 e.preview_due=-1.;e.request_preview()
 var packet=g.sent.back();check(packet.op=="scenario_preview","Expected scenario preview request")
 var p=response(packet);g.receive(p);check(e.is_valid(),"Authoritative response not accepted: "+e.notice)
 return p
# The renderer takes already validated byte masks. Keep color, alpha,
# order, dimensions and fresh texture behavior exact for every byte value.
func mask_raster_checks(e):
 var domain=PackedByteArray()
 for byte in 256:domain.append(byte)
 var transparent=PackedByteArray([0,0,0,0])
 for removable in [false,true]:
  var active=PackedByteArray([83,233,213,215] if removable else [201,76,54,75])
  var expected=PackedByteArray()
  for byte in domain:
   expected.append_array(active if (byte>0 if removable else byte==0) else transparent)
  var tex=e.map_canvas.mask_texture(domain,16,removable)
  var img=tex.get_image()
  check(img.get_size()==Vector2i(16,16) and img.get_format()==Image.FORMAT_RGBA8 and not img.has_mipmaps(),"Mask texture dimensions/format changed")
  check(img.get_data()==expected,"Mask RGBA byte order, alpha or transparent pixels changed")
  var second=e.map_canvas.mask_texture(domain,16,removable)
  check(second!=tex and second.get_image().get_data()==expected,"Mask redraw reused or altered texture")
  check(e.map_canvas.mask_texture(PackedByteArray([1,2]),16,removable)==null,"Malformed raster mask length accepted")

# Validate the entire unsigned byte domain, independent of network framing.
# Short masks keep the exhaustive test fast; the actual native TCP gates
# separately exercise real V1–V5 map packets and validation history.
func mask_domain_checks(g,e):
 var data=Draft.blank(Draft.VERSION5)
 var p=response({"scenario":data,"requestId":0})
 p.n=3;p.preview=Marshalls.raw_to_base64(PackedByteArray([173,173,173,173,173,173,173,173,173]))
 p.authoredBerths=[];p.authoredRegions=[]
 var binary=PackedByteArray([0,1,0,1,0,1,0,1,0])
 var removal=PackedByteArray([0,1,2,3,4,0,1,2,3])
 p.editMask=Marshalls.raw_to_base64(binary);p.resourceMask=p.editMask
 p.removalMask=Marshalls.raw_to_base64(removal)
 var accepted=e.validated_packet(p)
 check(not accepted.is_empty() and accepted.edit==binary and accepted.resource==binary and accepted.removal==removal,"Valid mixed mask domain or exact decoded bytes changed")
 for key in ["editMask","resourceMask","removalMask"]:
  var values=removal if key=="removalMask" else binary
  var limit=4 if key=="removalMask" else 1
  for at in [0,4,8]:
   for value in 256:
    var changed=values.duplicate();changed[at]=value
    var q=p.duplicate(false);q[key]=Marshalls.raw_to_base64(changed)
    var result=e.validated_packet(q)
    check(result.is_empty()==(value>limit),"Mask domain mismatch "+key+" "+str(at)+" "+str(value))
    if value<=limit:
     var decoded_key={"editMask":"edit","resourceMask":"resource","removalMask":"removal"}[key]
     check(result.get(decoded_key)==changed,"Mask decoded order changed")
  for length in [8,10,20]:
   var changed=values.duplicate();changed.resize(length)
   var q=p.duplicate(false);q[key]=Marshalls.raw_to_base64(changed)
   check(e.validated_packet(q).is_empty(),"Malformed mask length accepted: "+key)
  for value in [null,17,[],{}]:
   var q=p.duplicate(false);q[key]=value
   check(e.validated_packet(q).is_empty(),"Wrong mask type accepted: "+key)
 # A malformed current reply must invalidate play but not mutate the native
 # draft, history, map masks or existing raster. A later valid reply recovers.
 var doc=e.model.serialized();var revision=e.model.revision
 var past=e.model.past.duplicate(true);var future=e.model.future.duplicate(true)
 var raster=e.map_canvas.base_texture;var terrain_mask=e.model.edit_mask;var resource_mask=e.model.resource_mask
 e.preview_due=-1.;e.request_preview()
 var invalid=response(g.sent.back());var raw=Marshalls.base64_to_raw(invalid.editMask)
 raw[raw.size()-1]=2;invalid.editMask=Marshalls.raw_to_base64(raw)
 g.receive(invalid)
 check(not e.is_valid() and e.play_button.disabled and e.notice=="Invalid scenario preview from match service. Try Validate.","Native malformed mask rejection diagnostic or play guard changed")
 check(e.model.serialized()==doc and e.model.revision==revision and e.model.past==past and e.model.future==future,"Malformed mask altered draft/history")
 check(e.map_canvas.base_texture==raster and e.model.edit_mask==terrain_mask and e.model.resource_mask==resource_mask,"Malformed mask replaced accepted raster or masks")
 validate(g,e)

func model_test():
 var d=Draft.new();d.n=8
 d.begin_stroke();d.line(Vector2i(1,1),Vector2i(6,1),"land");check(d.finish_stroke(),"Model drag failed")
 check(d.terrain.size()==6 and d.serialized().terrain==[[1,1,6,"land"]],"Canonical RLE merges horizontal run")
 d.begin_stroke();d.stamp(Vector2i(3,1),"steel",1,750);check(d.finish_stroke(),"Resource addition failed")
 check(d.serialized().resources==[[3,1,"steel",750]],"Resource coordinate/stock wrong")
 d.begin_stroke();d.stamp(Vector2i(3,1),"erase");check(d.finish_stroke(),"Erase failed")
 check(not d.terrain.has(Vector2i(3,1)) and d.resources.is_empty(),"Erase only authored edit pair")
 check(d.undo() and d.terrain.has(Vector2i(3,1)) and d.resources.has(Vector2i(3,1)),"Undo did not restore pair")
 check(d.redo() and not d.terrain.has(Vector2i(3,1)),"Redo did not restore erase")
 var raw=PackedByteArray();raw.resize(64);raw.fill(173)
 for y in range(4,6):
  for x in range(1,4):raw[x+y*8]=113
 check(d.fill(Vector2i(1,4),"deep-water",raw) and d.terrain.get(Vector2i(3,5))=="deep-water" and not d.terrain.has(Vector2i(4,5)),"Connected fill leaked across boundary")
 var big=Draft.new();big.n=300;var large=PackedByteArray();large.resize(90000);large.fill(173)
 check(not big.fill(Vector2i(0,0),"water",large) and big.terrain.is_empty() and not big.error.is_empty(),"Oversized fill must be atomic")
 check(not Draft.parse_text("[1,2]").ok and not Draft.parse_text("x".repeat(Draft.MAX_BYTES+1)).ok,"Untrusted input preflight failed")
func check_bounds(g,e):
 var visible=Rect2(Vector2.ZERO,g.size)
 var controls=[e.header,e.name_box,e.validation_badge,e.back,e.side,e.canvas_bar,e.map_canvas,e.status_box,e.inspector]+e.workspace_buttons+e.footer
 for i in controls.size():
  var a=controls[i]
  check(visible.encloses(a.get_global_rect()),"Outside viewport: "+str(a)+" "+str(a.get_global_rect()))
  for j in range(i+1,controls.size()):
   var b=controls[j]
   if a==e.status_box and b==e.inspector or b==e.status_box and a==e.inspector:
    if e.inspector.visible:check(e.inspector.get_global_rect().encloses(e.status_box.get_global_rect()),"Status must stay inside its inspector background")
   else:check(not a.get_global_rect().intersects(b.get_global_rect()),"Controls overlap: "+str(a)+" / "+str(b))
  if a is Button:
   var text_w=a.get_theme_font("font").get_string_size(a.text,HORIZONTAL_ALIGNMENT_LEFT,-1,a.get_theme_font_size("font_size")).x
   check(text_w+12<=a.size.x,"Button clipped: "+a.text+" "+str(a.size.x)+" vs "+str(text_w))
func run():
 model_test()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new()
 for child in [g.world,g.camera,g.hud,g.lens,g.ui,g.dash,g.chart]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600);g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"));g.page="home"
 var original_profile=g.profile.duplicate(true)
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 check(e!=null and g.page=="scenario","Native builder not mounted")
 if e==null:quit(1);return
 var p=validate(g,e);await process_frame
 check(e.model.n==184 and e.map_canvas.base_texture!=null and e.map_canvas.restricted_terrain!=null and e.model.edit_mask.size()==184*184 and not e.play_button.disabled and e.host_button.disabled,"First preview/play/host validation incorrect")
 check_bounds(g,e)
 mask_domain_checks(g,e)
 mask_raster_checks(e)
 # Navigation is a read-only control on the real editor; clicking the overview
 # or jumping must not paint, issue a packet or change the authoritative draft.
 var canonical=e.model.serialized()
 var revision=e.model.revision
 var request_count=g.sent.size()
 check(e.navigation.visible,"Docked overview should be visible by default")
 await button_click(e.navigation_button);check(not e.navigation.visible,"Overview collapse did not hide dock")
 await button_click(e.navigation_button)
 check(e.navigation.visible and e.navigation.current and e.navigation.raster==e.map_canvas.base_texture,"Overview did not use current validated raster")
 check(not e.map_canvas.get_global_rect().intersects(e.navigation.get_global_rect()) and Rect2(Vector2.ZERO,g.size).encloses(e.navigation.get_global_rect()),"Docked overview overlaps canvas or lies outside editor")
 e.map_canvas.zoom_by(2.,e.map_canvas.size*.5)
 e.refresh_navigation()
 var point=Vector2i(80,85)
 e.navigation.x_box.text=str(point.x);e.navigation.y_box.text=str(point.y)
 await button_click(e.navigation.jump_button)
 check(e.map_canvas.tile_at(e.map_canvas.size*.5)==point,"Exact navigation jump missed center tile")
 check(e.navigation.map_view.viewport_outline().size.x>0.,"Overview viewport marker missing")
 var target=Vector2i(100,100)
 await click(e.navigation.map_view.global_position+e.navigation.map_view.point_at(target))
 check(e.map_canvas.tile_at(e.map_canvas.size*.5)==target,"Overview click did not recenter")
 check(e.model.serialized()==canonical and e.model.revision==revision and g.sent.size()==request_count and e.is_valid(),"Navigation changed draft or sent a command")
 await button_click(e.navigation.fit_button)
 check(e.map_canvas.zoom==1. and e.map_canvas.pan==Vector2.ZERO,"Navigation Fit did not restore whole map")
 await button_click(e.navigation.close_button)
 check(not e.navigation.visible,"Close did not hide overview")
 await button_click(e.validation_badge);check("SHA-256 copied" in e.notice,"Exact digest-copy action missing")
 await button_click(e.mask_button);check(not e.map_canvas.show_mask,"Native mask switch did not hide overlay")
 await button_click(e.mask_button);check(e.map_canvas.show_mask,"Native mask switch did not restore overlay")
 e.set_brush("water");e.brush_size=1
 var prior=e.model.revision
 await drag(e.map_canvas,Vector2i(60,60),Vector2i(70,60))
 check(e.model.terrain.size()==11 and e.model.revision==prior+1 and e.model.past.size()==1,"Actual native drag was not one interpolated gesture: "+str(e.model.terrain.size()))
 check(not e.is_valid() and e.play_button.disabled,"Unvalidated stroke playable")
 await button_click(e.undo_button);check(e.model.terrain.is_empty(),"Actual Undo button failed")
 await button_click(e.redo_button);check(e.model.terrain.size()==11,"Actual Redo button failed")
 e.set_brush("steel");e.stock=1234
 await drag(e.map_canvas,Vector2i(80,80),Vector2i(80,80))
 check(e.model.resources.get(Vector2i(80,80))==["steel",1234],"Native resource stock brush failed")
 # Stale preview and forged digest never make modified content playable.
 e.preview_due=-1.;e.request_preview();var old=g.sent.back()
 e.set_brush("erase");await drag(e.map_canvas,Vector2i(80,80),Vector2i(80,80))
 g.receive(response(old));check(not e.is_valid(),"Stale reply validated later revision")
 e.preview_due=-1.;e.request_preview();var wrong=response(g.sent.back());wrong.hash="a".repeat(64);g.receive(wrong)
 check(not e.is_valid(),"Wrong digest marked validated")
 p=validate(g,e);check(e.model.resources.is_empty(),"Erase changed template resource state")
 e.set_brush("water");await drag(e.map_canvas,Vector2i(89,90),Vector2i(91,90))
 check(e.model.terrain.has(Vector2i(89,90)) and not e.model.terrain.has(Vector2i(90,90)) and e.model.terrain.has(Vector2i(91,90)) and "protected tile" in e.notice,"Authoritative protected-cell mask ignored")
 e.undo();p=validate(g,e)
 # Actual wheel zoom changes view while fitting remains deterministic.
 var wheel=InputEventMouseButton.new();wheel.button_index=MOUSE_BUTTON_WHEEL_UP;wheel.pressed=true;wheel.position=e.map_canvas.get_global_rect().get_center();wheel.global_position=wheel.position;root.push_input(wheel,true);await process_frame
 wheel.pressed=false;root.push_input(wheel,true);await process_frame
 check(e.map_canvas.zoom>1.,"Native wheel zoom failed")
 await button_click(e.fit_button);check(e.map_canvas.zoom==1. and e.map_canvas.pan==Vector2.ZERO,"Fit did not reset view: "+str(e.map_canvas.zoom)+" "+str(e.fit_button.get_global_rect()))
 # Export / save exact bytes; use an isolated test file, never profile.
 var path="user://scenario-editor-test-%d.json"%OS.get_process_id()
 check(e.write_file(path) and FileAccess.get_file_as_string(path)==p.canonical,"Exact validated local save failed")
 DirAccess.remove_absolute(path)
 # Import is transactional. Late response, edits while import pending,
 # bad hash and parse errors must not overwrite current state.
 var current=e.model.serialized();var candidate=current.duplicate(true);candidate.name="Imported valley"
 e.import_text(JSON.stringify(candidate));var request=g.sent.back()
 var rejected=e.model.config.duplicate(true);rejected.name="Edit during import";e.change_config(rejected,false)
 check(e.model.config.name==current.name and not e.can_paint(),"Import did not lock draft mutation")
 g.receive({"scenario_result":true,"requestId":request.requestId,"action":"preview","ok":false,"error":"Imported resource outside bounds"})
 check(e.model.serialized()==current and "outside bounds" in e.notice,"Invalid import mutated draft or hid error")
 e.import_text(JSON.stringify(candidate),"b".repeat(64));check(e.model.serialized()==current and "digest mismatch" in e.notice,"Library expected digest not checked")
 var duplicate=JSON.stringify(candidate).replace("\"name\":","\"name\":\"Duplicate\",\"name\":")
 e.import_text(duplicate);request=g.sent.back();check(request.scenario==duplicate,"Original raw file with duplicate keys was normalized before backend validation")
 g.receive({"scenario_result":true,"requestId":request.requestId,"ok":false,"error":"Duplicate JSON key"});check(e.model.serialized()==current and "Duplicate" in e.notice,"Duplicate-key rejection not surfaced")
 e.import_text(JSON.stringify(candidate));request=g.sent.back();g.receive(response(request));check(e.model.config.name=="Imported valley" and e.is_valid() and e.model.past.is_empty(),"Validated import not adopted exactly")
 # Player component actual native selection and whole draft updates; 12
 # seats and two contiguous humans are preserved for hosting.
 await button_click(e.tabs[1]);await process_frame
 var players=e.player_panel;check(players!=null,"Player panel not integrated: tab="+str(e.tab)+" pending="+str(e.pending)+" rect="+str(e.tabs[1].get_global_rect()))
 if players==null:quit(1);return
 players.count_picker.select(10);players.count_picker.item_selected.emit(10)
 players.human_picker.select(1);players.human_picker.item_selected.emit(1)
 check(e.model.config.seats.size()==12 and e.human_count()==2 and e.play_seat_picker.item_count==12,"Player count/human/picker sync failed")
 check(e.model.config.seats.map(func(s):return s.color).size()==12,"Seat colors missing")
 p=validate(g,e);check(not e.host_button.disabled,"Validated two-human room cannot host")
 # Native layout both narrow and wide; verify actual menu/footer rects.
 for display in [Vector2(1024,600),Vector2(1920,1080)]:
  root.size=Vector2i(display);g.size=display;e.arrange();await process_frame;await process_frame;check_bounds(g,e)
 # Exact host/join protocol packets are UI-level fixtures; the backend
 # independently validates rooms. No ordinary game commands are sent.
 await button_click(e.host_button)
 var host=g.sent.back();check(host.op=="scenario_room" and host.action=="create" and host.scenario==e.validated.canonical,"Host did not use exact validated scenario")
 var fixed=e.model.config.duplicate(true)
 g.receive({"scenario_result":true,"action":"room_create","requestId":host.requestId,"ok":true,"lobby":{"seat":0,"room":{"name":"Locked fixture","hash":e.validated.hash,"code":"ABC123","players":[{"name":"Host","ready":true}],"chat":[]}}})
 check(e.in_room() and e.workspace_buttons.filter(func(b):return b!=e.tabs[3]).all(func(b):return b.disabled) and e.play_button.disabled,"Scenario room settings not locked")
 var edit=e.model.config.duplicate(true);edit.name="changed";e.change_config(edit,false);check(e.model.config==fixed,"Room locked config mutated")
 e.room_request("leave");var leave=g.sent.back();g.receive({"scenario_result":true,"action":"room_leave","requestId":leave.requestId,"ok":true,"lobby":{"rooms":[{"name":"Other","code":"XYZ123","hash":"f".repeat(64)}]}})
 var before=g.sent.size();e.join_code("XYZ123");check(g.sent.size()==before and "different exact scenario" in e.notice,"Known mismatched scenario attempted join")
 e.lobby.rooms=[{"name":"Match","code":"XYZ123","hash":e.validated.hash}];e.join_code("XYZ123");var cache=g.sent.back()
 check(cache.op=="scenario_import","Join must preimport exact scenario")
 g.receive({"scenario_result":true,"action":"import","requestId":cache.requestId,"ok":true,"hash":e.validated.hash});var join=g.sent.back()
 check(join.op=="scenario_room" and join.action=="join" and join.code=="XYZ123","Join did not follow exact import")
 g.receive({"scenario_result":true,"action":"room_join","requestId":join.requestId,"ok":false,"error":"Missing scenario"})
 check("Missing scenario" in e.notice and not e.in_room(),"Room mismatch failure hidden")
 e.select_tab(0);p=validate(g,e);await button_click(e.play_button)
 var play=g.sent.back();check(play.op=="scenario_play" and not play.watch and play.scenario==e.validated.canonical,"Playtest didn't send exact scenario")
 edit=e.model.config.duplicate(true);edit.name="edit during launch";e.change_config(edit,false);check(e.model.config.name==fixed.name and not e.can_paint(),"Playtest pending edit race")
 g.receive({"scenario_result":true,"action":"play","requestId":play.requestId,"ok":false,"error":"Test start rejected"})
 check("Test start rejected" in e.notice and e.is_valid(),"Failed playtest did not preserve draft")
 await button_click(e.library_button);check(is_instance_valid(e.library) and e.library.visible,"Native library entry missing")
 if is_instance_valid(e.library):await button_click(e.library.close_button)
 check(not is_instance_valid(e.library),"Library did not close back to draft")
 check(g.profile==original_profile,"Scenario editor overwrote normal profile")
 check(g.sent.all(func(q):return str(q.op).begins_with("scenario_")),"Editor emitted a normal gameplay command")
 g.free()
 if failures:quit(1)
 else:print("Pass: bounded scenario model, native continuous brush/fill/undo/redo/zoom, responsive controls, exact digest and async import/playtest guards, local save, twelve players, locked scenario room preimport and mismatch flow, normal profile unchanged");quit()
func _init():run.call_deferred()
