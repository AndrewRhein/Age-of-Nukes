extends "res://tools/scenario_native_room_tcp_qa.gd"
# Real native editor membership cancellation. Held ack and truly delayed
# local relay mutations exercise existing generation cleanup without a new
# network operation or automatic editor exit.
func fresh_host(g,label,version=1):
 await activate(g)
 var e=g.scenario_editor
 if version>=6:
  await button_click(e.version_button);e.version_menu.id_pressed.emit(14 if version==7 else 12);await process_frame
  if e.confirmation.visible:e.confirmation.confirmed.emit();e.confirmation.hide()
  var preview=await validate(g,e)
  check(int(e.model.config.version)==version,"Native cancellation fixture did not select exact version")
  var stroke=run_for(preview,2)
  if not stroke.is_empty():
   e.set_brush("surface-grass");e.brush_size=1
   await drag(e.map_canvas,stroke.a,stroke.b)
   preview=await validate(g,e)
  check(not e.model.surfaces.is_empty() and not str(preview.get("surfaceMask","")).is_empty(),"Native V6/V7 cancellation fixture authored appearance")
 await button_click(e.tabs[1]);e.player_panel.human_picker.select(1);e.player_panel.human_picker.item_selected.emit(1)
 e.name_box.text=label;e.name_box.text_changed.emit(label)
 await validate(g,e)
 check(e.is_dirty() and e.saved_hash=="","Actual unsaved host fixture")
 return e
func reset_count(g):return g.sent.filter(func(p):return p.get("op","")=="reset").size()
func draft(e):return [e.model.serialized().duplicate(true),e.model.past.duplicate(true),e.model.future.duplicate(true),e.model.revision,e.validated.hash,e.saved_hash,e.saved_canonical]
func refresh_codes(g):
 await activate(g)
 var e=g.scenario_editor
 if e.tab!=3:await button_click(e.tabs[3])
 if not await until(func():return not e.room_pending,"room list ready"):return false
 await refresh_room_list(g);e.room_poll=10000.
 return true
func wait_cleanup(g,e,label):
 if not await until(func():return not e.room_canceling and not e.room_pending,label+" actual bridge handler drained"):return false
 check(g.page=="scenario" and g.scenario_editor==e and not e.in_room() and "canceled" in e.notice.to_lower(),label+" remains in editor after cleanup")
 return true
func confirm_cancel(g,e,id,use_escape=false,cache_only=false):
 var original=draft(e);var before=reset_count(g)
 await activate(g)
 if use_escape:
  var key=InputEventKey.new();key.pressed=true;key.keycode=KEY_ESCAPE;e.key(key)
 else:await button_click(e.back)
 check(e.confirmation.visible and "Cancel the pending scenario room request" in e.confirmation.dialog_text,"Actual Back/Esc exposes reachable explicit cancellation")
 # Declining cancellation leaves the actual request intact.
 e.confirmation.hide();e.confirmation.canceled.emit();await process_frame
 check(e.room_pending==id and reset_count(g)==before and draft(e)==original,"Decline leaves pending request/draft")
 await button_click(e.back)
 check(e.confirmation.visible,"Second Back offers same cancellation")
 e.confirmation.hide();e.confirmation.confirmed.emit()
 check(g.page=="scenario" and g.scenario_editor==e and draft(e)==original,"Confirmed cancellation keeps exact draft/history")
 check(reset_count(g)==before+(0 if cache_only else 1),"Only real membership cancellation resets exactly once")
 if cache_only:
  check(not e.room_pending and not e.room_canceling,"Cache-only canceled without membership reset")
  return true
 check(e.room_canceling,"Membership cleanup state blocks premature Back")
 e.request_back()
 check(g.page=="scenario" and reset_count(g)==before+1,"Repeated Back while canceling cannot exit or send second reset")
 if not await wait_cleanup(g,e,"explicit cancel"):return false
 check(draft(e)==original,"Draft still exact after cleanup")
 return true
func import_join(g,details,canonical):
 await activate(g)
 var e=g.scenario_editor
 e.import_text(canonical,details.hash)
 if not await until(func():return not e.import_pending and e.is_valid() and e.validated.hash==details.hash,"actual matching canonical import"):return null
 check(not e.is_dirty(),"Imported clean exact file")
 if not await refresh_codes(g):return null
 await select_code(e,details.code)
 check(not e.room_join_button.disabled,"Actual enabled exact matching join")
 return e
func held_actual(g,id,label):
 if not await until(func():return g.held.has(id),label+" genuine bridge acknowledgement held"):return {}
 var p=g.held[id]
 check(p.get("ok",false),label+" actual request succeeded")
 return p
func host_poll(g,count):
 await activate(g)
 var e=g.scenario_editor
 e.room_request("poll")
 if not await until(func():return not e.room_pending and e.in_room(), "actual host poll"):return false
 return e.lobby.room.players.size()==count
func run_cancel_case(version):
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://scenario-back-cancel-"+Crypto.new().generate_random_bytes(8).hex_encode()+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/scenario_native_room_relay.mjs"),port_path,"delay-editor-membership"],false)
 if not await until(func():return FileAccess.file_exists(port_path),"loopback relay"):await cleanup();return false
 relay_port=int(FileAccess.get_file_as_string(port_path))
 var creator=await setup_client("Held create QA");var observer=await setup_client("Observer QA")
 if not creator or not observer:await cleanup();return false
 var ed=await fresh_host(creator,"Held create scenario",version)
 var create_id=creator.scenario_serial+1;creator.hold_ids[create_id]=true
 await button_click(ed.host_button)
 var actual=await held_actual(creator,create_id,"create")
 if actual.is_empty():await cleanup();return false
 var code=str(actual.lobby.room.code)
 if not await refresh_codes(observer):await cleanup();return false
 check(code in observer.scenario_editor.room_codes,"Independent client sees actual held-ack created room")
 if not await confirm_cancel(creator,ed,create_id):await cleanup();return false
 creator.release(create_id);await process_frame
 check(not ed.in_room(),"Late genuine create ack ignored")
 if not await refresh_codes(observer):await cleanup();return false
 check(not code in observer.scenario_editor.room_codes,"Existing reset cleaned held-ack created room")
 # Race: genuine ack arrives while cancellation confirmation is visible.
 await activate(creator)
 create_id=creator.scenario_serial+1;creator.hold_ids[create_id]=true
 await button_click(ed.host_button)
 actual=await held_actual(creator,create_id,"create race")
 if actual.is_empty():await cleanup();return false
 var before=reset_count(creator)
 await button_click(ed.back);check(ed.confirmation.visible,"Race cancellation confirm visible")
 creator.release(create_id);await process_frame
 check(ed.in_room(),"Actual acknowledged room became known before confirm")
 ed.confirmation.hide();ed.confirmation.confirmed.emit();await process_frame
 check(ed.in_room() and reset_count(creator)==before and "Use Leave" in ed.notice,"Late confirm cannot reset a known active room")
 await button_click(ed.back);check(ed.in_room() and not ed.confirmation.visible and reset_count(creator)==before,"Active room Back still requires explicit Leave")
 await button_click(named(ed.room_content,"Leave"))
 if not await until(func():return not ed.in_room() and not ed.room_pending,"actual explicit Leave after race"):await cleanup();return false
 await button_click(ed.back)
 check(ed.confirmation.visible and "without saving" in ed.confirmation.dialog_text,"Ordinary unsaved Back preserved after cleanup")
 ed.confirmation.hide();ed.confirmation.confirmed.emit();await process_frame
 check(creator.page=="home" and reset_count(creator)==before,"Ordinary Back closes without unrelated reset")
 var host2=await setup_client("Actual join host");var guest=await setup_client("Held join QA")
 if not host2 or not guest:await cleanup();return false
 var details=await host(host2,"Held join scenario",version)
 if details.is_empty():await cleanup();return false
 var canonical=host2.scenario_editor.validated.canonical
 var ge=await import_join(guest,details,canonical)
 if not ge:await cleanup();return false
 # Cache-only preparation is not a membership mutation.
 var cache_id=guest.scenario_serial+1;guest.hold_ids[cache_id]=true
 await button_click(ge.room_join_button)
 var cached=await held_actual(guest,cache_id,"cache join")
 if cached.is_empty():await cleanup();return false
 if not await confirm_cancel(guest,ge,cache_id,true,true):await cleanup();return false
 guest.release(cache_id);await process_frame
 check(await host_poll(host2,1),"Canceled cache preparation never joined")
 await activate(guest);ge.room_poll=10000.
 var join_id=guest.scenario_serial+2;guest.hold_ids[join_id]=true
 await button_click(ge.room_join_button)
 var joined=await held_actual(guest,join_id,"join")
 if joined.is_empty():await cleanup();return false
 check(await host_poll(host2,2),"Host sees actual held-ack guest")
 if not await confirm_cancel(guest,ge,join_id,true):await cleanup();return false
 guest.release(join_id);await process_frame
 check(not ge.in_room(),"Late genuine join acknowledgement ignored")
 check(await host_poll(host2,1),"Existing reset releases actual guest seat")
 await activate(guest);before=reset_count(guest);await button_click(ge.back)
 check(guest.page=="home" and reset_count(guest)==before,"Ordinary clean Back after verified cancel closes without reset")
 # True relay mutation before reply: expire the actual local request clock
 # while bridge is still awaiting its deliberately delayed relay response.
 var timeout_host=await setup_client("Timeout create QA")
 if not timeout_host:await cleanup();return false
 var te=await fresh_host(timeout_host,"Timeout create scenario",version)
 var original=draft(te);before=reset_count(timeout_host)
 var mutation_path=port_path+".mutation"
 if FileAccess.file_exists(mutation_path):DirAccess.remove_absolute(mutation_path)
 await button_click(te.host_button);var timeout_id=te.room_pending
 if not await until(func():return FileAccess.file_exists(mutation_path),"relay actual create mutation marker before response"):await cleanup();return false
 var mutation=JSON.parse_string(FileAccess.get_file_as_string(mutation_path))
 var delayed_code=str(mutation.get("code",""))
 check(mutation.get("op")=="create" and not delayed_code.is_empty() and int(mutation.get("seat",-1))==0,"Relay records actual created room before delayed reply")
 if delayed_code.is_empty() or not await refresh_codes(observer):await cleanup();return false
 # Host2's room plus the pending digest announcement room are visible.
 var oe=observer.scenario_editor
 check(delayed_code in oe.room_codes and te.room_pending==timeout_id and not te.in_room(),"Actual relay mutated create before delayed reply")
 te.pending[timeout_id].at=Time.get_ticks_msec()-20001
 te._process(0.)
 check(te.room_canceling and reset_count(timeout_host)==before+1 and draft(te)==original,"Actual membership timeout invokes reset once, keeps draft")
 if not await wait_cleanup(timeout_host,te,"delayed create timeout"):await cleanup();return false
 check(draft(te)==original and reset_count(timeout_host)==before+1,"Timeout cleanup exact draft, no repeat reset")
 if not await refresh_codes(observer):await cleanup();return false
 check(not delayed_code in observer.scenario_editor.room_codes,"Stale generation removes delayed actual created room")
 var timeout_guest=await setup_client("Timeout join QA")
 if not timeout_guest:await cleanup();return false
 var tg=await import_join(timeout_guest,details,canonical)
 if not tg:await cleanup();return false
 original=draft(tg);before=reset_count(timeout_guest)
 if FileAccess.file_exists(mutation_path):DirAccess.remove_absolute(mutation_path)
 await button_click(tg.room_join_button)
 if not await until(func():return tg.room_pending>0 and tg.pending.get(tg.room_pending,{}).get("room_action","")=="join","actual join request pending"):await cleanup();return false
 timeout_id=tg.room_pending
 if not await until(func():return FileAccess.file_exists(mutation_path),"relay actual join mutation marker before response"):await cleanup();return false
 mutation=JSON.parse_string(FileAccess.get_file_as_string(mutation_path))
 check(mutation.get("op")=="join" and mutation.get("code")==details.code and int(mutation.get("seat",-1))==1,"Relay records actual joined designated seat before delayed reply")
 check(await host_poll(host2,2),"Actual relay mutated join before delayed reply")
 check(tg.room_pending==timeout_id and not tg.in_room(),"Native delayed join still pending")
 tg.pending[timeout_id].at=Time.get_ticks_msec()-20001;tg._process(0.)
 check(tg.room_canceling and reset_count(timeout_guest)==before+1 and draft(tg)==original,"Actual delayed join timeout resets once and keeps exact draft")
 if not await wait_cleanup(timeout_guest,tg,"delayed join timeout"):await cleanup();return false
 var released=await host_poll(host2,1)
 check(draft(tg)==original and reset_count(timeout_guest)==before+1 and released,"Stale generation releases actual delayed guest seat")
 await activate(host2);await button_click(named(host2.scenario_editor.room_content,"Leave"))
 await until(func():return not host2.scenario_editor.in_room(),"Actual host explicit Leave")
 # Ordinary nonmembership list pending still allows ordinary Back.
 await activate(observer);oe=observer.scenario_editor;oe.room_poll=10000.
 var list_id=observer.scenario_serial+1;observer.hold_ids[list_id]=true
 oe.room_request("list");await held_actual(observer,list_id,"list")
 before=reset_count(observer);await button_click(oe.back)
 if is_instance_valid(oe) and oe.confirmation.visible:oe.confirmation.hide();oe.confirmation.confirmed.emit()
 await process_frame
 check(observer.page=="home" and reset_count(observer)==before,"Nonmembership list Back behavior unchanged")
 if FileAccess.file_exists(mutation_path):DirAccess.remove_absolute(mutation_path)
 await cleanup()
 if not failures:print("Pass: actual native explicit cancel and timeout of held/delayed create/join, exact draft/history, pending Back/Esc, active Leave and stale epoch, no orphan or occupied seat, ordinary nonmembership Back; V%d"%version)
 return failures==0

func run():
 if not await run_cancel_case(1):quit(1);return
 if not await run_cancel_case(6):quit(1);return
 if not await run_cancel_case(7):quit(1);return
 quit(int(failures>0))
