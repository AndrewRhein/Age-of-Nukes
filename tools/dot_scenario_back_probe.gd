extends "res://tools/scenario_native_room_tcp_qa.gd"
# Read-only real native Back during acknowledged-but-not-delivered create
# and join. The relay and all three bridges are actual local processes.
func fresh_host(g,label):
 await activate(g)
 var e=g.scenario_editor
 await button_click(e.tabs[1]);e.player_panel.human_picker.select(1);e.player_panel.human_picker.item_selected.emit(1)
 e.name_box.text=label;e.name_box.text_changed.emit(label)
 await validate(g,e)
 check(e.is_dirty() and e.saved_hash=="","Actual unsaved host fixture")
 return e
func reset_count(g):return g.sent.filter(func(p):return p.get("op","")=="reset").size()
func refresh_codes(g):
 await activate(g)
 var e=g.scenario_editor
 if e.tab!=3:await button_click(e.tabs[3])
 if not await until(func():return not e.room_pending,"room list ready"):return false
 await refresh_room_list(g)
 e.room_poll=10000.
 return true
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://scenario-back-race-"+Crypto.new().generate_random_bytes(8).hex_encode()+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/scenario_native_room_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"loopback relay"):await cleanup();quit(1);return
 relay_port=int(FileAccess.get_file_as_string(port_path))
 var creator=await setup_client("Pending create QA")
 var observer=await setup_client("Observer QA")
 if not creator or not observer:await cleanup();quit(1);return
 var ed=await fresh_host(creator,"Pending create scenario")
 var create_id=creator.scenario_serial+1
 creator.hold_ids[create_id]=true
 await button_click(ed.host_button)
 if not await until(func():return creator.held.has(create_id),"real create acknowledgement held by native harness"):await cleanup();quit(1);return
 var actual=creator.held[create_id]
 check(actual.get("ok",false) and actual.has("lobby") and actual.lobby.has("room"),"Actual bridge created relay room")
 var code=str(actual.lobby.room.code)
 check(ed.room_pending==create_id and not ed.in_room() and not ed.back.disabled,"Native pending create still exposes Back")
 if not await refresh_codes(observer):await cleanup();quit(1);return
 check(code in observer.scenario_editor.room_codes,"Independent participant sees actual created room")
 await activate(creator)
 var before=reset_count(creator)
 await button_click(ed.back)
 check(ed.confirmation.visible and creator.page=="scenario","Actual Back shows ordinary unsaved draft confirmation, not room transition")
 ed.confirmation.hide();ed.confirmation.confirmed.emit();await process_frame;await process_frame
 check(creator.page=="home" and not is_instance_valid(creator.scenario_editor) and reset_count(creator)==before,"BUG: Back closes editor without leaving/canceling real created room")
 if not await refresh_codes(observer):await cleanup();quit(1);return
 check(code in observer.scenario_editor.room_codes,"BUG: orphan room still listed after host left editor")
 # Existing reset operation proves the cleanup path is already available.
 creator.send({"op":"reset"})
 await create_timer(.2).timeout
 if not await refresh_codes(observer):await cleanup();quit(1);return
 check(not code in observer.scenario_editor.room_codes,"Existing bridge reset removes orphan host room")
 var host2=await setup_client("Real host for join")
 var guest=await setup_client("Pending join QA")
 if not host2 or not guest:await cleanup();quit(1);return
 var details=await host(host2,"Pending join scenario")
 if details.is_empty():await cleanup();quit(1);return
 await activate(guest)
 var ge=guest.scenario_editor
 ge.import_text(host2.scenario_editor.validated.canonical,details.hash)
 if not await until(func():return not ge.import_pending and ge.is_valid() and ge.validated.hash==details.hash,"actual canonical matching import"):await cleanup();quit(1);return
 check(not ge.is_dirty(),"Imported exact file is clean")
 if not await refresh_codes(guest):await cleanup();quit(1);return
 await select_code(ge,details.code)
 check(not ge.room_join_button.disabled,"Actual enabled exact matching join")
 var join_id=guest.scenario_serial+2
 guest.hold_ids[join_id]=true
 await button_click(ge.room_join_button)
 if not await until(func():return guest.held.has(join_id),"real join acknowledgement held by native harness"):await cleanup();quit(1);return
 var joined=guest.held[join_id]
 check(joined.get("ok",false) and joined.lobby.room.code==details.code and int(joined.lobby.seat)==1,"Actual bridge joined designated seat")
 check(ge.room_pending==join_id and not ge.in_room() and not ge.back.disabled,"Native pending join still exposes Back")
 await activate(host2);var he=host2.scenario_editor;he.room_request("poll")
 if not await until(func():return not he.room_pending and he.lobby.room.players.size()==2,"host sees actual joined seat"):await cleanup();quit(1);return
 await activate(guest);before=reset_count(guest)
 await button_click(ge.back)
 check(guest.page=="home" and not is_instance_valid(guest.scenario_editor) and reset_count(guest)==before,"BUG: clean draft Back closes native editor without leaving actual joined seat")
 await activate(host2);he.room_request("poll")
 if not await until(func():return not he.room_pending,"host polls after guest Back"):await cleanup();quit(1);return
 check(he.lobby.room.players.size()==2,"BUG: host retains abandoned guest seat")
 guest.send({"op":"reset"});await create_timer(.2).timeout
 he.room_request("poll")
 if not await until(func():return not he.room_pending and he.lobby.room.players.size()==1,"existing reset releases orphan guest seat"):await cleanup();quit(1);return
 await button_click(named(he.room_content,"Leave"))
 await until(func():return not he.in_room(),"actual host leaves after cleanup")
 print(JSON.stringify({"hostBackOrphanListed":true,"guestBackOrphanSeat":true,"existingResetRemovedBoth":true,"heldActualCreate":actual.ok,"heldActualJoin":joined.ok}))
 await cleanup()
 if not failures:print("Pass: reproduced actual native Back orphaning delayed create and join; existing bridge reset cleans both")
 quit(int(failures>0))
