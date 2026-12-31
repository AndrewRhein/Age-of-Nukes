extends SceneTree
const Draft=preload("res://scenario_draft.gd")
class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true))
var fails=0
func check(ok,why):
 if not ok:printerr(why);fails+=1
func click(pt):
 var motion=InputEventMouseMotion.new();motion.position=pt;motion.global_position=pt;root.push_input(motion,true);await process_frame
 for down in [true,false]:
  var q=InputEventMouseButton.new();q.button_index=MOUSE_BUTTON_LEFT;q.pressed=down;q.position=pt;q.global_position=pt;root.push_input(q,true);await process_frame
func button(b):
 if not is_instance_valid(b) or b.disabled:check(false,"Unavailable native button");return
 await click(b.get_global_rect().get_center())
func tile(e,p):await click(e.map_canvas.global_position+e.map_canvas.point_at(p))
# Deterministic contract fixture for the native authoring UI. The actual
# Node/World V2, trigger and separate peer integrations have their own gates.
func response(packet,edge=184):
 var data=JSON.parse_string(packet.scenario) if packet.scenario is String else packet.scenario
 var text=JSON.stringify(data);var raw=PackedByteArray();raw.resize(edge*edge);raw.fill(173)
 var edit=PackedByteArray();edit.resize(edge*edge);edit.fill(1);var resource=edit.duplicate()
 for run in data.terrain:
  for x in range(int(run[0]),int(run[0])+int(run[2])):raw[x+int(run[1])*edge]=173 if run[3]=="land" else 113 if run[3]=="water" else 83
 for row in data.resources:edit[int(row[0])+int(row[1])*edge]=0;resource[int(row[0])+int(row[1])*edge]=0
 var bases=[]
 for i in data.seats.size():bases.append(data.seats[i].get("start") if data.seats[i].get("start")!=null else [30+i*40,30+i*40])
 var p={"scenario_result":true,"action":"preview","requestId":packet.requestId,"ok":true,"canonical":text,"hash":text.sha256_text(),"n":edge,"preview":Marshalls.raw_to_base64(raw),"editMask":Marshalls.raw_to_base64(edit),"resourceMask":Marshalls.raw_to_base64(resource),"bases":bases,"nodes":[[70,70,1,900]],"map":0,"size":0,"biome":"temperate","seed":0}
 if int(data.version)==2:
  var remove=PackedByteArray();remove.resize(edge*edge)
  if data.template.kind=="generated" and not data.removals.any(func(row):return int(row[0])==70 and int(row[1])==70):remove[70+70*edge]=2
  var authored=[];var people=[];var rows=[]
  for row in data.sites:authored.append([row[0],row[1],row[2],row[3],float(row[2])+1.5,float(row[3])+.5])
  for row in data.units:people.append([row[0],row[1],row[2],row[3],float(row[2])+.5,float(row[3])+.5])
  for i in data.seats.size():rows.append({"seat":i,"stock":[100,200,300],"fields":1,"nearest":[12,15,16],"oilStock":50})
  p.merge({"removalMask":Marshalls.raw_to_base64(remove),"oilFields":[[80,80,777]],"authoredSites":authored,"authoredUnits":people,"fairness":{"rows":rows,"warnings":[]}},true)
 return p
func validate(g,e):
 e.preview_due=-1.;e.request_preview();var packet=g.sent.back();var p=response(packet);g.receive(p);check(e.is_valid(),"Authoritative format fixture not accepted: "+e.notice);return p
func model_checks():
 var d=Draft.new();d.n=300;var old=d.serialized();d.begin_stroke();d.stamp(Vector2i(30,30),"land");d.finish_stroke()
 check(d.upgrade() and d.v2() and d.terrain.has(Vector2i(30,30)) and d.config.seats[0].start==null,"V1 upgrade dropped edits/settings")
 check(d.undo() and not d.v2() and not d.serialized().has("sites") and d.terrain.has(Vector2i(30,30)),"Undo upgrade did not restore exact V1 schema")
 check(d.redo() and d.v2(),"Redo upgrade failed")
 check(d.place_start(Vector2i(50,50),0,0) and not d.place_start(Vector2i(51,50),1,1),"Start color/spacing validation failed")
 check(not d.place_start(Vector2i(5,5),1,1) and not d.place_start(Vector2i(100,100),1,0),"Start edge/stale color guard failed")
 check(d.place_asset(Vector2i(80,80),"home",0,"site"),"Civilian site authored")
 check(d.place_asset(Vector2i(83,80),"worker",1,"unit") and not d.place_asset(Vector2i(83,80),"missile",1,"unit"),"Civilian only unit guard missing")
 d.begin_stroke();d.stamp(Vector2i(80,80),"erase-site");d.finish_stroke();check(d.sites.is_empty() and d.units.size()==1,"Layer-specific erase failed")
 check(d.undo() and d.sites.size()==1 and d.redo() and d.sites.is_empty(),"Placement erase undo/redo failed")
 var v2=Draft.blank(2);v2.template.kind="blank";d.load_canonical(v2,300)
 var grid=PackedByteArray();grid.resize(90000);grid.fill(173)
 check(d.fill(Vector2i(0,0),"water",grid) and d.terrain.size()==90000,"V2 full-map bounded fill was not enabled")
 check(d.undo() and d.terrain.is_empty(),"Whole-map fill undo failed")
 check(Draft.parse_text(JSON.stringify(Draft.blank(1))).ok and Draft.parse_text(JSON.stringify(Draft.blank(2))).ok and not Draft.parse_text(JSON.stringify({"format":Draft.FORMAT,"version":1.5})).ok,"Integral version JSON validation incorrect")
func run():
 model_checks()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new()
 for child in [g.world,g.camera,g.hud,g.lens,g.ui,g.dash,g.chart]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600);g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"));g.page="home"
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 check(not e.model.v2() and e.version_button.text.begins_with("V1"),"V1 default changed without explicit action")
 validate(g,e)
 e.version_action(2);e.confirmation.confirmed.emit();e.confirmation.hide();await process_frame
 check(e.model.v2() and e.version_button.text.begins_with("V2"),"Explicit V2 upgrade not activated")
 validate(g,e);e.undo();check(not e.model.v2(),"Native V2 upgrade undo failed");e.redo();validate(g,e)
 # Native removal brush and Oil addition, all through actual map input.
 e.set_brush("remove");e.brush_size=1;await tile(e,Vector2i(70,70))
 check(e.model.removals.get(Vector2i(70,70))=="timber","Removal mask didn't author expected generated type")
 e.undo();check(e.model.removals.is_empty(),"Native removal history failed");e.redo();validate(g,e);check(e.model.removals.size()==1,"Removal redo lost authored row")
 e.set_brush("oil");e.stock=777;await tile(e,Vector2i(80,80));check(e.model.resources.get(Vector2i(80,80))==["oil",777],"Native oil row wrong")
 validate(g,e)
 # Native player start intent → canvas click, stable seat/color and actual
 # validated base; per-config undo/redo remains normal editor history.
 await button(e.tabs[1]);await process_frame
 var players=e.player_panel;check(players!=null and players.start_status.visible,"V2 start panel not active")
 if players==null:quit(1);return
 players.scroll.ensure_control_visible(players.place_start);await process_frame;await process_frame
 e.sidebar.ensure_control_visible(players.place_start);await process_frame;await process_frame
 await button(players.place_start);check(e.start_placing==[0,0],"Native Place on map intent not wired")
 await tile(e,Vector2i(50,50));check(e.model.config.seats[0].start==[50,50] and e.start_placing.is_empty(),"Native custom start not authored")
 validate(g,e);check("Validated base" in e.player_panel.start_status.text,"Actual base not shown")
 e.undo();check(e.model.config.seats[0].start==null,"Start undo not generated");e.redo();validate(g,e)
 # Native civilian assets and exact snapped placements (fixture actual x
 # differs from authored input); erasing the marker maps to input row.
 await button(e.tabs[0]);e.set_paint_mode(1);await process_frame
 e.asset_kind="home";e.asset_layer="site";e.asset_seat=0
 await tile(e,Vector2i(96,96));check(e.model.sites.get(Vector2i(96,96))==[0,"home"],"Native civilian site placement failed")
 validate(g,e);check(e.map_canvas.actual_point(Vector2i(96,96),[0,"home"],"site")==Vector2(97.5,96.5),"Backend snapped center not used")
 e.asset_layer="unit";e.asset_kind="worker";e.asset_seat=1;await tile(e,Vector2i(101,96));check(e.model.units.get(Vector2i(101,96))==[1,"worker"],"Native civilian unit wrong seat")
 validate(g,e);e.asset_layer="site";e.asset_erase=true;await tile(e,Vector2i(97,96));check(e.model.sites.is_empty() and e.model.units.size()==1,"Snap-aware site erase removed wrong/no row")
 e.undo();check(e.model.sites.size()==1,"Site history not undoable");validate(g,e)
 # Actual native V2 Map Setup receives current service fairness only.
 await button(e.map_button);await process_frame
 check(e.map_setup_panel!=null and e.map_setup_panel.context.current and e.map_setup_panel.context.fairness.rows.size()==2,"Current fairness panel not bound")
 # Safe trigger modal JSON route, parent maps request/response IDs and
 # commits nested document as one undoable config change only on Close.
 e.open_triggers();await process_frame;var t=e.trigger_panel
 check(t!=null and t.validator_available,"V2 trigger modal not connected")
 if t:
  t.toggle_json();var raw=FileAccess.get_file_as_string("res://tools/scenario_triggers_example.json");t.json_edit.text=raw
  var request=t.request_validation();var packet=g.sent.back();check(request>0 and packet.op=="scenario_triggers_validate" and packet.document==raw and packet.seatCount==2,"Trigger validation wire payload incorrect")
  var doc=JSON.parse_string(raw);var canonical=JSON.stringify(doc,"",false)
  g.receive({"scenario_result":true,"action":"triggers_validate","requestId":packet.requestId,"ok":true,"canonical":canonical,"hash":canonical.sha256_text(),"document":doc})
  check(t.get_validated_hash()==canonical.sha256_text(),"Actual canonical trigger response not forwarded")
  e.close_triggers();await process_frame
  check(e.model.config.triggers is Dictionary and e.model.config.triggers.objectives.size()==3 and not is_instance_valid(e.trigger_panel),"Nested authored trigger doc not committed")
  e.undo();check(e.model.config.triggers==null,"Trigger config change not undoable");e.redo();validate(g,e)
 for display in [Vector2(1024,600),Vector2(1920,1080)]:
  root.size=Vector2i(display);g.size=display;e.arrange();await process_frame
  for node in [e.header,e.version_button,e.name_box,e.validation_badge,e.side,e.map_canvas]+e.tabs+e.footer:check(Rect2(Vector2.ZERO,g.size).encloses(node.get_global_rect()),"V2 control outside viewport: "+str(node))
 # Imported V1 stays exact V1, not upgraded by the V2-capable editor.
 var original=Draft.blank(1);original.rules.era=2;original.rules.pop=750
 e.import_text(JSON.stringify(original));var imp=g.sent.back();g.receive(response(imp))
 check(not e.model.v2() and e.model.serialized()==original and e.model.sites.is_empty() and e.model.config.rules.era==2 and e.is_valid(),"V1 file silently upgraded or integer choices changed")
 e.new_draft(2);validate(g,e);e.select_workspace("map")
 if e.map_setup_panel:
  var picker=e.map_setup_panel.kind;picker.select(1);picker.item_selected.emit(1)
  var opening=e.map_setup_panel.opening;opening.select(1);opening.item_selected.emit(1)
 check(e.model.config.template.kind=="blank" and e.model.config.template.opening=="minimal","Native blank/minimal panel not propagated")
 check(g.sent.all(func(q):return str(q.op).begins_with("scenario_")),"Editor generated normal gameplay order")
 g.free()
 if fails:quit(1)
 else:print("Pass: explicit versioned V2 native upgrade/new/import, actual removal/oil/start/site/unit clicks and history, snapped erasure, full-map fill, fairness/metadata and declarative trigger bridge routing, V1 intact");quit()
func _init():run.call_deferred()
