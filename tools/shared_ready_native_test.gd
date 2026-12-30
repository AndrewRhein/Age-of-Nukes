extends "res://tools/shared_rules_native_test.gd"
# Actual host and guest native lobbies through separately authenticated TCP
# bridges. Changing confirmed shared rules' setup must clear Ready, not start
# a different map from the one the guest explicitly approved.
func map_picker(g):
 for n in g.ui.get_children():
  if n is OptionButton and n.item_count==g.db.maps.size() and n.get_item_text(14)=="Willow Marsh":return n
 return null
func ready_notice(g):
 for n in g.ui.get_children():
  if n is Label and "Ready again" in n.text:return n
 return null
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://shared-ready-relay-"+str(Time.get_ticks_usec())+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/scenario_native_room_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"loopback relay port"):await clean_up();quit(1);return
 var port=int(FileAccess.get_file_as_string(port_path))
 var host=await setup_client(port,"Host Ready QA")
 var guest=await setup_client(port,"Guest Ready QA")
 if not host or not guest:await clean_up();quit(1);return
 host.profile.map=0
 await activate(host);await button_click(named(host,"Host a Game"));var rules=host.local_playtest_panel
 await button_click(rules.enable_button);await button_click(rules.checks.heroChoice);await button_click(rules.apply_button)
 if not await until(func():return host.in_room() and not host.busy,"actual shared host"):await clean_up();quit(1);return
 check(int(host.lobby.room.options.sharedRules)==7 and int(host.lobby.room.options.map)==0,"Actual starting shared room map")
 await activate(guest);guest.request("list")
 if not await until(func():return not guest.busy and guest.lobby.rooms.size()==1,"actual guest list"):await clean_up();quit(1);return
 await button_click(named(guest,"Join"))
 if not await until(func():return guest.in_room() and not guest.busy,"actual shared guest join"):await clean_up();quit(1);return
 var new_map=14
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  await activate(guest,viewport)
  await button_click(named(guest,"Ready Up"))
  if not await until(func():return not guest.busy and guest.lobby.room.players[1].ready,"actual guest Ready"):await clean_up();quit(1);return
  check(named(guest,"Cancel Ready")!=null,"Guest confirms the displayed exact setup")
  await activate(host,viewport);host.request("poll")
  if not await until(func():return not host.busy and host.room_ready(),"host sees Ready"):await clean_up();quit(1);return
  var picker=map_picker(host);check(is_instance_valid(picker) and not picker.disabled,"Actual shared map selector at "+str(viewport))
  if not is_instance_valid(picker):await clean_up();quit(1);return
  picker.select(new_map);picker.item_selected.emit(new_map)
  if not await until(func():return not host.busy and int(host.lobby.room.options.map)==new_map,"actual shared map edit"):await clean_up();quit(1);return
  await activate(guest,viewport);var from=guest.received.size();guest.request("poll")
  if not await until(func():return not guest.busy and int(guest.lobby.room.options.map)==new_map and not guest.lobby.room.players[1].ready,"actual authenticated automatic unready"):await clean_up();quit(1);return
  check(guest.received.slice(from).any(func(p):return p.has("readyInvalidated")),"Actual bridge notice received")
  check(named(guest,"Ready Up")!=null and ready_notice(guest)!=null,"Actionable re-ready UI at "+str(viewport))
  var note=ready_notice(guest)
  check(Rect2(Vector2.ZERO,viewport).encloses(note.get_global_rect()) and note.get_theme_font("font").get_string_size(note.text,HORIZONTAL_ALIGNMENT_LEFT,-1,note.get_theme_font_size("font_size")).x<=note.size.x,"Re-ready notice fits viewport and text")
  guest.request("poll");await until(func():return not guest.busy,"same setup poll")
  check(ready_notice(guest)!=null,"Re-ready notice persists until guest confirms, not just one poll")
  await activate(host,viewport);host.request("poll")
  if not await until(func():return not host.busy and not host.room_ready(),"host sees automatic unready"):await clean_up();quit(1);return
  check(named(host,"Start Game").disabled,"Host cannot start observed unready guest")
  new_map=0 if new_map==14 else 14
 await activate(guest);await button_click(named(guest,"Ready Up"))
 if not await until(func():return not guest.busy and guest.lobby.room.players[1].ready,"actual renewed Ready"):await clean_up();quit(1);return
 check(ready_notice(guest)==null,"Re-ready clears old notice after explicit confirmation")
 await activate(host);host.request("poll")
 if not await until(func():return not host.busy and host.room_ready(),"host sees renewed Ready"):await clean_up();quit(1);return
 await button_click(named(host,"Start Game"));await until(func():return host.received.any(func(p):return p.get("starting",false)),"actual host final agreement")
 guest.request("poll");await until(func():return guest.received.any(func(p):return p.get("starting",false)),"actual guest final agreement")
 if not await until(func():return host.page=="game" and guest.page=="game","actual agreed game after explicit re-ready",40.):await clean_up();quit(1);return
 check(int(host.session.map)==14 and int(guest.session.map)==14 and host.session.terrain==guest.session.terrain,"Both native peers start exactly the renewed Willow setup")
 check(not host.session.has("readySetup") and not guest.session.has("readySetup"),"Internal authenticated Ready proof not exposed in native init")
 await clean_up()
 if not failures:print("Pass: actual native shared Ready binds setup at all three viewports, map edits auto-unready through real TCP, persistent actionable notice and renewed Ready start, no proof leaked")
 quit(int(failures>0))
