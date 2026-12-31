extends SceneTree
# Actual native editor, main packet/return path, intake and TCP backend.
# This source-only fixture omits unbaked 3D art and the game command deck;
# every validation, preview and game response comes from the real bridge.
const Draft=preload("res://scenario_draft.gd")
class Forest:
 func update(_p):pass
class Art:
 var textures={}
 var mapn=0
 var outlines=null
 var objs={}
 var visibility:Image
 var forest=Forest.new()
 var resets=0
 func reset():resets+=1;objs.clear()
 func battlefield(packet,_surface,_atmosphere):
  mapn=int(packet.n)
  visibility=Image.create(mapn,mapn,false,Image.FORMAT_R8);visibility.fill(Color.WHITE)
 func set_fog(raw,_shade):
  var bytes=Marshalls.base64_to_raw(raw)
  if bytes.size()==mapn*mapn:visibility=Image.create_from_data(mapn,mapn,false,Image.FORMAT_R8,bytes)
 func show_fog(sight,_light,_veil):visibility=sight
 func update_wells(_deposits,_god):pass
 func remove(id):objs.erase(id)
 func retire(_f):pass
 func plant(_n):pass
class DeckStub:
 var launches={}
 var tree_open=false
 func reset():launches.clear()
 func track_launches(_strikes,_units,_tick):pass
 func update_data():pass
class Game extends "res://main.gd":
 var sent=[]
 var received=[]
 var held={}
 var hold_ids={}
 var profile_writes=0
 func _ready():pass
 func _process(_dt):network()
 func initialize(relay_port=0,name_for_qa="Native QA"):
  for node in [world,camera,hud,lens,ui,dash,chart]:add_child(node)
  size=Vector2(1024,600)
  db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
  vis=Art.new();deck=DeckStub.new()
  profile=DEFAULTS.duplicate(true);profile.name=name_for_qa
  test="scenario-native-tcp"
  if server.listen(0,"127.0.0.1")!=OK:printerr("Loopback listen failed");return
  token=Crypto.new().generate_random_bytes(24).hex_encode()
  var node=OS.get_environment("AON_QA_NODE")
  if node.is_empty():node="node"
  # Local QA can never contact a public relay.
  var deny="globalThis.fetch=async()=>{throw Error('Remote fetch disabled by local scenario QA')}"
  var keep=ProjectSettings.globalize_path("user://scenario-native-tcp-home")
  if relay_port>0 and relay_port<65536:
   deny="const localFetch=globalThis.fetch; globalThis.fetch=async(_url,options)=>localFetch('http://127.0.0.1:%d/',{...options,redirect:'error'})"%relay_port
   keep+="-"+token
  pid=OS.create_process(node,["--import","data:text/javascript,"+deny.uri_encode(),ProjectSettings.globalize_path("res://engine/bridge.mjs"),str(server.get_local_port()),token,keep],false)
 func send(packet):
  sent.append(packet.duplicate(true));super.send(packet)
 func receive(p):
  received.append(p.duplicate(true))
  if p.get("scenario_result",false) and hold_ids.has(int(p.get("requestId",-1))):
   held[int(p.requestId)]=p;return
  super.receive(p)
 func release(id):
  hold_ids.erase(id)
  if held.has(id):
   var p=held[id];held.erase(id);super.receive(p)
 func move_camera():pass
 func save_profile():profile_writes+=1
 func home():page="home";clear()
 func refresh():
  if showing_menu:super.refresh()

var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr("NATIVE SCENARIO QA: "+why)
func until(condition,why,seconds=15.):
 var deadline=Time.get_ticks_msec()+int(seconds*1000)
 while not condition.call() and Time.get_ticks_msec()<deadline:await process_frame
 if not condition.call():check(false,"Timeout: "+why);return false
 return true
func packet(g,id):
 var condition=func():return g.received.any(func(p):return p.get("scenario_result",false) and int(p.get("requestId",-1))==id)
 if not await until(condition,"actual bridge result "+str(id)):return {}
 for p in g.received:
  if p.get("scenario_result",false) and int(p.get("requestId",-1))==id:return p
 return {}
func click(pt):
 var motion=InputEventMouseMotion.new();motion.position=pt;motion.global_position=pt;root.push_input(motion,true);await process_frame
 for down in [true,false]:
  var event=InputEventMouseButton.new();event.button_index=MOUSE_BUTTON_LEFT;event.position=pt;event.global_position=pt;event.pressed=down;root.push_input(event,true)
  await process_frame
func button_click(b):
 check(is_instance_valid(b) and not b.disabled,"Native button unavailable: "+str(b))
 if is_instance_valid(b) and not b.disabled:await click(b.get_global_rect().get_center())
func drag(canvas,a,b):
 var from=canvas.global_position+canvas.point_at(a);var to=canvas.global_position+canvas.point_at(b)
 var start=InputEventMouseButton.new();start.button_index=MOUSE_BUTTON_LEFT;start.pressed=true;start.position=from;start.global_position=from;root.push_input(start,true);await process_frame
 var motion=InputEventMouseMotion.new();motion.position=to;motion.global_position=to;motion.relative=to-from;motion.button_mask=MOUSE_BUTTON_MASK_LEFT;root.push_input(motion,true);await process_frame
 var end=InputEventMouseButton.new();end.button_index=MOUSE_BUTTON_LEFT;end.pressed=false;end.position=to;end.global_position=to;root.push_input(end,true);await process_frame
func validate(g,e):
 e.preview_due=-1.;e.validate_now()
 var p=await packet(g,e.latest_preview)
 check(p.get("ok",false),"Actual preview rejected: "+str(p.get("error","")))
 if p.get("ok",false):
  check(await until(func():return e.is_valid(),"native exact validation"),"No native validation")
  check(e.validated.get("hash","")==p.hash and p.canonical.sha256_text()==p.hash and e.validated.get("canonical","")==p.canonical,"Canonical digest mismatch")
 return p
func point_for(mask,edge,exclude={}):
 for j in mask.size():
  var p=Vector2i(j%edge,j/edge)
  if mask[j] and not exclude.has(p):return p
 return Vector2i(-1,-1)
func run_for(p,length,avoid={}):
 var n=int(p.n);var mask=Marshalls.base64_to_raw(p.editMask);var raw=Marshalls.base64_to_raw(p.preview)
 for y in range(1,n-1):
  for x in range(1,n-length):
   var clear=true;var land=raw[x+y*n]>=128
   for k in length:
    if not mask[x+k+y*n] or (raw[x+k+y*n]>=128)!=land or avoid.has(Vector2i(x+k,y)):clear=false;break
   if clear:return {"a":Vector2i(x,y),"b":Vector2i(x+length-1,y),"brush":"water" if land else "land"}
 return {}
func save_preview(path,before,after):
 if path.is_empty():return
 var f=FileAccess.open(path,FileAccess.WRITE)
 if f:
  f.store_string(JSON.stringify({"source":"Actual backend terrain preview; not a rendered gameplay screenshot","before":before,"after":after}))
  f.close()

func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","real TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var old_profile=g.profile.duplicate(true)
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 check(is_instance_valid(e) and g.page=="scenario","Actual main failed to mount editor")
 if not is_instance_valid(e):g.queue_free();quit(1);return
 var p=await validate(g,e);check(int(p.get("n",0))==e.model.n and e.map_canvas.base_texture!=null,"Actual raster not applied")
 await button_click(e.tabs[1]);await process_frame
 var players=e.player_panel
 if players:
  players.count_picker.select(1);players.count_picker.item_selected.emit(1)
  players.human_picker.select(1);players.human_picker.item_selected.emit(1)
 check(e.model.config.seats.size()==3 and e.human_count()==2,"Native two humans and one AI not configured")
 e.set_rule(0,"level")
 e.name_box.text="Native bridge authored valley";e.name_box.text_changed.emit(e.name_box.text)
 e.select_tab(0);p=await validate(g,e);var capture_before=p.duplicate(true)
 var one=run_for(p,5);check(not one.is_empty(),"No legal real terrain run")
 if one.is_empty():g.queue_free();quit(1);return
 e.set_brush(one.brush);e.brush_size=1
 var rev=e.model.revision
 await drag(e.map_canvas,one.a,one.b)
 check(e.model.revision==rev+1 and e.model.terrain.size()==5,"Real native drag not one continuous brush gesture")
 check(not e.is_valid() and e.play_button.disabled,"Unvalidated terrain playable")
 # Actual old backend reply delayed only at native delivery.
 e.preview_due=-1.;e.request_preview()
 var first_id=e.latest_preview;g.hold_ids[first_id]=true
 check(await until(func():return g.held.has(first_id),"held real preview"),"No held backend reply")
 var avoid={}
 for t in e.model.terrain:avoid[t]=true
 var two=run_for(p,3,avoid)
 check(not two.is_empty(),"No second legal real terrain run")
 if two.is_empty():g.release(first_id);g.queue_free();quit(1);return
 e.set_brush(two.brush);await drag(e.map_canvas,two.a,two.b)
 check(e.model.terrain.size()==8,"Second continuous brush not recorded")
 var latest=await validate(g,e);var latest_hash=e.validated.hash;var latest_rev=e.model.revision
 g.release(first_id);await process_frame
 check(e.is_valid() and e.validated.hash==latest_hash and e.model.revision==latest_rev and e.map_canvas.raw==Marshalls.base64_to_raw(latest.preview),"Stale real preview replaced latest authored raster/digest")
 # Protected generated start: actual backend mask must prevent an edit.
 var base=Vector2i(int(latest.bases[0][0]),int(latest.bases[0][1]))
 var mask=Marshalls.base64_to_raw(latest.editMask)
 check(mask[base.x+base.y*e.model.n]==0,"Expected protected starting cell")
 var before_protected=e.model.serialized().duplicate(true)
 e.set_brush("water");await drag(e.map_canvas,base,base)
 check(e.model.serialized()==before_protected,"Protected generated start accepted an authored brush edit instead of mask guard")
 if e.model.serialized()!=before_protected:
  # Do not let an expected baseline failure contaminate subsequent tests.
  e.undo();latest=await validate(g,e)
 var resource=point_for(Marshalls.base64_to_raw(latest.resourceMask),e.model.n,e.model.terrain)
 check(resource.x>=0,"No legal authored resource tile")
 if resource.x<0:g.queue_free();quit(1);return
 e.set_brush("steel");e.stock=1234;await drag(e.map_canvas,resource,resource)
 check(e.model.resources.get(resource)==["steel",1234],"Native resource brush failed")
 p=await validate(g,e)
 var before=e.model.serialized().duplicate(true);var hist=e.model.past.duplicate(true);var original_hash=e.validated.hash
 # Godot preliminary parsing must not discard ambiguous repeated raw
 # fields before Node's authoritative strict parser sees them.
 var duplicate=p.canonical.replace('"version":1','"version":1,"version":1')
 e.import_text(duplicate)
 var import_id=e.import_pending
 var rejected=await packet(g,import_id) if import_id else {}
 check(not rejected.get("ok",false),"Duplicate raw scenario JSON bypassed backend validation")
 check(e.model.serialized()==before and e.model.past==hist and e.validated.get("hash","")==original_hash,"Rejected import changed draft/history")
 p=await validate(g,e)
 var out=OS.get_environment("AON_QA_EXPORT")
 if out.is_empty():out=ProjectSettings.globalize_path("user://native-authored-scenario.json")
 check(e.write_file(out) and FileAccess.get_file_as_string(out)==e.validated.canonical and FileAccess.get_sha256(out)==e.validated.hash,"Native exact canonical export failed")
 print("Actual authored file: ",out," SHA256 ",e.validated.hash)
 save_preview(OS.get_environment("AON_QA_CAPTURE_JSON"),capture_before,p)
 # Import reply genuinely held at client while a native edit is attempted.
 var alternate=e.model.serialized().duplicate(true);alternate.name="Stale import candidate"
 e.import_text(JSON.stringify(alternate))
 var delayed=e.import_pending;g.hold_ids[delayed]=true
 check(await until(func():return g.held.has(delayed),"held real import"),"No held import")
 var changed=e.model.config.duplicate(true);changed.name="Forbidden during import"
 var original=e.model.config.name;e.change_config(changed,false)
 check(e.model.config.name==original and not e.can_paint(),"Pending actual import did not lock edits")
 e.close();await process_frame
 g.open_scenario_editor();await process_frame;await process_frame
 e=g.scenario_editor
 g.release(delayed);await process_frame
 check(e.model.config.name!="Stale import candidate","Old editor's actual delayed result adopted in new editor")
 e.import_path(out)
 var reopened=await packet(g,e.import_pending)
 check(reopened.get("ok",false) and e.is_valid() and e.validated.hash==FileAccess.get_sha256(out),"Reimport of exact real exported file failed")
 # Unsaved configuration plus history on both sides.
 var config=e.model.config.duplicate(true);config.name="Unsaved continuation"
 e.change_config(config,false)
 config=e.model.config.duplicate(true);config.name="Temporary future edit";e.change_config(config,false);e.undo()
 p=await validate(g,e)
 var model=e.model;var exact=model.serialized().duplicate(true);var past=model.past.duplicate(true);var future=model.future.duplicate(true)
 var digest=e.validated.hash;var saved=e.saved_hash;var revision=model.revision
 e.map_canvas.zoom_by(1.5,e.map_canvas.size*.5);e.map_canvas.pan=Vector2(5.,-3.);e.select_tab(1)
 var zoom=e.map_canvas.zoom;var pan=e.map_canvas.pan
 check(e.is_dirty() and not past.is_empty() and not future.is_empty(),"Unsaved history fixture incomplete")
 for watching in [false,true]:
  var start_from=g.received.size()
  await button_click(e.watch_button if watching else e.play_button)
  check(await until(func():return g.page=="game" and g.can_return_to_scenario_editor(),"actual local scenario init"),"Actual init did not park exact editor")
  check(await until(func():return not g.state.is_empty(),"actual game snapshot"),"Missing real game tick")
  check(g.session.get("scenarioHash","")==digest and g.session.get("watch",false)==watching and not g.session.get("online",true),"Actual local match identity/watch mismatch")
  check(not e.visible and not e.can_process(),"Parked exact editor remained active")
  var init={}
  for i in range(start_from,g.received.size()):
   if g.received[i].has("init"):init=g.received[i];break
  check(init.get("terrain","")==p.preview and init.get("scenarioName","")==exact.name,"Actual field disagreed with validated canonical preview")
  check(init.get("nodes",[]).any(func(n):return int(n[1])==resource.x and int(n[2])==resource.y and int(n[5])==2),"Actually authored resource missing from playtest")
  g.menu();await process_frame
  var return_button
  for child in g.ui.get_children():
   if child is Button and child.text=="Return to editor":return_button=child
  check(is_instance_valid(return_button),"Actual native command menu lacks Return to editor")
  if is_instance_valid(return_button):await button_click(return_button)
  else:g.end_match()
  check(await until(func():return g.page=="scenario" and g.scenario_editor==e,"actual return to native editor"),"Local return lost original editor")
  if not is_instance_valid(e):break
  check(e.model==model and model.serialized()==exact and model.revision==revision and model.past==past and model.future==future,"Actual return lost unsaved draft/history")
  check(e.validated.hash==digest and e.saved_hash==saved and e.is_dirty() and e.tab==1 and e.map_canvas.zoom==zoom and e.map_canvas.pan==pan,"Return lost preview/saved digest, tab or viewport")
  check(e.visible and e.can_process() and not e.draft_locked(),"Restored editor remained parked")
 check(g.profile==old_profile and g.profile_writes==0,"Scenario workflow overwrote normal setup profile")
 check(g.sent.all(func(q):return str(q.op).begins_with("scenario_") or q.op in ["changes","reuse-fog","speed","reset"]),"Editor/return sent unintended game/lobby command")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual native editor through TCP bridge, real rapid brush/stale preview, protected mask, strict raw import, exact authored export, actual local play/watch and preserved unsaved return")
 quit(int(failures>0))
func _init():run.call_deferred()
