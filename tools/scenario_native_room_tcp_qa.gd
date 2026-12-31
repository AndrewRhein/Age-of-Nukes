extends "res://tools/scenario_native_tcp_qa.gd"
# Actual native editor controls and three independent TCP bridge processes.
# A local relay double forces room-order changes and never accepts file data.
var games=[]
var relay_pid=0
var port_path=""
var relay_port=0
func named(root_node,label):
 for child in root_node.get_children():
  if child is Button and child.text==label:return child
  var found=named(child,label)
  if found:return found
 return null
func activate(g):
 for client in games:
  client.visible=client==g
  for canvas in [client.hud,client.lens,client.chart,client.dash,client.ui]:canvas.visible=client==g
 await process_frame
func setup_client(label):
 var g=Game.new();root.add_child(g);games.append(g);g.initialize(relay_port,label);await activate(g)
 if not await until(func():return g.ready_net and g.page=="home","real bridge handshake "+label):return null
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 if not is_instance_valid(e):check(false,"No actual native editor");return null
 await validate(g,e);return g
func host(g,label,version=1):
 await activate(g);var e=g.scenario_editor
 if version>=6:
  await button_click(e.version_button);e.version_menu.id_pressed.emit(14 if version==7 else 12);await process_frame
  if e.confirmation.visible:e.confirmation.confirmed.emit();e.confirmation.hide()
  var preview=await validate(g,e)
  check(int(e.model.config.version)==version,"Native Host fixture did not select exact version")
  var stroke=run_for(preview,2)
  if stroke.is_empty():check(false,"No actual legal surface stroke");return {}
  e.set_brush("surface-grass");e.brush_size=1
  await drag(e.map_canvas,stroke.a,stroke.b)
  preview=await validate(g,e)
  check(not e.model.surfaces.is_empty() and not str(preview.get("surfaceMask","")).is_empty(),"Native V6/V7 host authored no appearance")
 await button_click(e.tabs[1]);e.player_panel.human_picker.select(1);e.player_panel.human_picker.item_selected.emit(1)
 e.name_box.text=label;e.name_box.text_changed.emit(label);await validate(g,e)
 check(e.is_dirty() and e.saved_hash=="","Host fixture must remain unsaved")
 var hash=e.validated.hash;var model=e.model.serialized().duplicate(true)
 await button_click(e.host_button)
 if not await until(func():return e.in_room() and not e.room_pending,"actual native host room"):return {}
 e.room_poll=10000.
 check(e.lobby.room.hash==hash and int(e.lobby.room.get("scenarioVersion",1))==version and e.draft_locked() and not e.can_paint() and e.export_button.disabled,"Original footer edit/export must stay locked, exact room version")
 var config=e.model.config.duplicate(true);config.name="Forbidden mutation";e.change_config(config,false)
 check(e.model.serialized()==model,"Hosting lock permitted draft change")
 return {"code":str(e.lobby.room.code),"hash":hash,"model":model}
func host_export(g,details,path):
 await activate(g);var e=g.scenario_editor
 var button=named(e.room_content,"Export matching JSON")
 check(is_instance_valid(button),"Locked room missing actual export control (old baseline requires leaving)")
 if not is_instance_valid(button):return false
 var sha=named(e.room_content,"Copy full SHA256")
 check(is_instance_valid(sha) and sha.tooltip_text==details.hash and not sha.disabled,"Missing exact full SHA copy")
 check(e.room_content.get_global_rect().end.y<=e.status_box.position.y and button.get_global_rect().end.x<=e.room_content.get_global_rect().end.x+1,"Room sharing controls overflow narrow HUD")
 await button_click(button)
 check(e.file_dialog.visible and e.file_dialog.file_mode==FileDialog.FILE_MODE_SAVE_FILE and e.dialog_export_hash==details.hash,"Matching export did not open exact locked dialog")
 e.file_dialog.file_selected.emit(path);e.file_dialog.hide();await process_frame
 check(FileAccess.file_exists(path) and FileAccess.get_sha256(path)==details.hash,"Host exported wrong locked bytes")
 check(e.in_room() and e.lobby.room.code==details.code and e.model.serialized()==details.model and e.draft_locked(),"Locked export altered room/draft or unlocked edits")
 return true
func select_code(e,code):
 var idx=e.room_codes.find(code);check(idx>=0,"Room code not listed: "+code)
 if idx>=0:e.room_list.select(idx);e.room_list.item_selected.emit(idx)
 await process_frame
func refresh_room_list(g):
 var e=g.scenario_editor;var before=g.sent.size();await button_click(named(e.room_content,"Refresh"))
 check(await until(func():return g.sent.size()>before and not e.room_pending,"actual room refresh"),"Room refresh never completed")
 await process_frame
func import_selected(g,path,expected):
 var e=g.scenario_editor;var button=named(e.room_content,"Import exact selected file")
 check(is_instance_valid(button) and not button.disabled,"Missing exact selected-file import action")
 if not is_instance_valid(button) or button.disabled:return false
 await button_click(button)
 if e.confirmation.visible:e.confirmation.hide();e.confirmation.confirmed.emit();await process_frame;await process_frame
 check(e.file_dialog.visible and e.dialog_import_hash==expected,"Selected room import lost immutable full digest")
 var before=g.sent.size();e.file_dialog.file_selected.emit(path);e.file_dialog.hide()
 check(await until(func():return g.sent.size()>before and not e.import_pending,"actual imported file validation"),"Selected-file import did not reach actual backend")
 await process_frame
 return true
func cleanup():
 for g in games:
  if is_instance_valid(g):g.queue_free()
 await process_frame;await process_frame
 games.clear()
 if relay_pid>0:OS.kill(relay_pid);relay_pid=0
 if not port_path.is_empty():DirAccess.remove_absolute(port_path);port_path=""
func run_case(version):
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://room-qa-port-"+Crypto.new().generate_random_bytes(8).hex_encode()+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/scenario_native_room_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"private local relay port"):await cleanup();return false
 relay_port=int(FileAccess.get_file_as_string(port_path));if relay_port<=0:check(false,"Relay failed to select loopback port");await cleanup();return false
 var first=await setup_client("Host A")
 if not is_instance_valid(first):await cleanup();return false
 var a=await host(first,"Native room A",version)
 if a.is_empty():await cleanup();return false
 var file_a=ProjectSettings.globalize_path("user://native-room-a-"+a.hash.left(16)+".json")
 if not await host_export(first,a,file_a):await cleanup();return false
 var second=await setup_client("Host B")
 if not is_instance_valid(second):await cleanup();return false
 var b=await host(second,"Native room B",version)
 if b.is_empty():await cleanup();return false
 var file_b=ProjectSettings.globalize_path("user://native-room-b-"+b.hash.left(16)+".json")
 if not await host_export(second,b,file_b):await cleanup();return false
 var guest=await setup_client("Guest")
 if not is_instance_valid(guest):await cleanup();return false
 var e=guest.scenario_editor;e.name_box.text="Guest unsaved draft";e.name_box.text_changed.emit(e.name_box.text);await validate(guest,e)
 var original=e.model.serialized().duplicate(true);var past=e.model.past.duplicate(true);var original_hash=e.validated.hash
 await button_click(e.tabs[3]);check(await until(func():return e.room_codes.size()==2 and not e.room_pending,"two actual created room listings"),"Missing actual rooms")
 if e.room_codes.size()!=2:await cleanup();return false
 await select_code(e,a.code);var order=e.room_codes.duplicate()
 await refresh_room_list(guest)
 check(e.room_codes!=order and e.room_code.text==a.code and e.room_list.is_selected(e.room_codes.find(a.code)),"List reorder changed selected room identity")
 e.room_code.text="CUSTOM-CODE";e.room_code.text_changed.emit(e.room_code.text)
 await refresh_room_list(guest)
 check(e.room_code.text=="CUSTOM-CODE" and e.room_list.get_selected_items().is_empty(),"Room refresh overwrote manually typed code")
 await select_code(e,a.code)
 check(e.room_details.text.contains(a.hash) and e.room_join_button.disabled and not e.room_import_button.disabled,"Missing-file guidance does not show exact SHA and disabled mismatched join")
 check(await import_selected(guest,file_b,a.hash),"Wrong-file test failed to open actual import")
 check(e.model.serialized()==original and e.model.past==past and e.validated.hash==original_hash and "digest mismatch" in e.notice,"Wrong room file replaced current draft")
 check(not e.in_room() and not guest.sent.any(func(q):return q.op=="scenario_room" and q.action=="join"),"Wrong file auto-joined a room")
 # Exact canonical identity also accepts equivalent formatting: the backend
 # validates raw JSON and compares the canonical full digest, not a filename.
 var equivalent=ProjectSettings.globalize_path("user://native-room-a-pretty-"+a.hash.left(16)+".json")
 var f=FileAccess.open(equivalent,FileAccess.WRITE);f.store_string(JSON.stringify(JSON.parse_string(FileAccess.get_file_as_string(file_a)),"  "));f.close()
 check(FileAccess.get_sha256(equivalent)!=a.hash,"Pretty JSON fixture must differ in raw bytes")
 check(await import_selected(guest,equivalent,a.hash),"Matching-file test failed to open actual import")
 check(e.validated.hash==a.hash and e.room_code.text==a.code and not e.room_join_button.disabled and e.room_import_button.disabled and not e.in_room(),"Canonical matching file not adopted or selected code lost")
 check(not guest.sent.any(func(q):return q.op=="scenario_room" and q.action=="join"),"Exact import auto-joined a room")
 await button_click(e.room_join_button)
 if not await until(func():return e.in_room() and not e.room_pending,"explicit actual guest join"):await cleanup();return false
 e.room_poll=10000.;await process_frame;await process_frame
 check(e.lobby.room.hash==a.hash and e.lobby.room.code==a.code and int(e.lobby.room.get("scenarioVersion",1))==version and e.draft_locked(),"Actual guest joined wrong room")
 if version>=6:
  var held_hash=e.validated.hash
  await button_click(named(e.room_content,"Leave"))
  if not await until(func():return not e.in_room() and not e.room_pending,"actual V6/V7 leave before Ready"):await cleanup();return false
  check(e.validated.hash==held_hash and not e.draft_locked(),"V6/V7 leave lost exact imported file")
  await refresh_room_list(guest);await select_code(e,a.code)
  check(not e.room_join_button.disabled,"V6/V7 exact matching file cannot rejoin")
  await button_click(e.room_join_button)
  if not await until(func():return e.in_room() and not e.room_pending,"actual V6/V7 same-file rejoin"):await cleanup();return false
  check(e.lobby.room.hash==held_hash and e.lobby.room.code==a.code,"V6/V7 rejoin changed room identity")
 await button_click(named(e.room_content,"Ready"));await until(func():return not e.room_pending and e.lobby.room.players[1].ready,"actual guest ready")
 await activate(first);var he=first.scenario_editor;he.room_request("poll");await until(func():return not he.room_pending and he.lobby.room.players.size()==2 and he.lobby.room.players[1].ready,"host sees guest ready")
 he.room_poll=10000.;await process_frame;await process_frame
 var start_button=named(he.room_content,"Start scenario")
 check(is_instance_valid(start_button) and start_button.get_global_rect().end.y<=he.status_box.position.y and start_button.size.x>=110,"Native Start button overflowed narrow HUD")
 var start_sent=first.sent.size();var start_received=first.received.size();var start_rect=start_button.get_global_rect()
 await button_click(start_button)
 check(first.sent.slice(start_sent).any(func(q):return q.op=="scenario_room" and q.get("action","")=="start"),"Actual native Start mouse click did not send request")
 if not await until(func():return first.received.slice(start_received).any(func(v):return v.get("scenario_result",false) and v.action=="room_start"),"actual host scenario start",4.):
  print("Start diagnostics: rect=",start_rect," sent=",first.sent.slice(start_sent).map(func(q):return [q.op,q.get("action","")])," results=",first.received.slice(start_received).filter(func(v):return v.get("scenario_result",false)).map(func(v):return [v.action,v.get("ok"),v.get("error","")]));await cleanup();return false
 var start_result=first.received.slice(start_received).filter(func(v):return v.get("scenario_result",false) and v.action=="room_start").back()
 if not start_result.get("ok",false):check(false,"Actual host rejected start: "+str(start_result));await cleanup();return false
 e.room_request("poll")
 if not await until(func():return first.page=="game" and guest.page=="game","actual two native clients synchronized start"):
  print("Host/guest start diagnostics: ",first.received.slice(start_received).filter(func(v):return v.has("error"))," / ",guest.received.filter(func(v):return v.has("error")));await cleanup();return false
 check(first.session.get("scenarioHash","")==a.hash and guest.session.get("scenarioHash","")==a.hash and first.session.online and guest.session.online,"Actual native online match identity mismatch")
 check(first.session.terrain==guest.session.terrain,"Actual native peers got unequal canonical terrain")
 if version>=6:
  check(first.session.get("scenarioVersion",0)==version and guest.session.get("scenarioVersion",0)==version and not str(first.session.get("surfaceMask","")).is_empty() and first.session.get("surfaceMask","")==guest.session.get("surfaceMask",""),"Actual native V6/V7 peers got different authored appearance")
 await activate(second);var se=second.scenario_editor
 if is_instance_valid(se):await button_click(named(se.room_content,"Leave"));await until(func():return not se.in_room(),"leave independent test room")
 await cleanup()
 if not failures:print("Pass: three actual native TCP clients; unsaved host exact export while locked, full SHA status, stable room selection/typed code, wrong canonical import rejected without replacement, matching semantic file explicit join/ready/start; V%d"%version)
 return failures==0

func run():
 if not await run_case(1):quit(1);return
 if not await run_case(6):quit(1);return
 if not await run_case(7):quit(1);return
 quit(int(failures>0))
