extends "res://tools/shared_rules_native_test.gd"
func map_picker(g):
 for n in g.ui.get_children():
  if n is OptionButton and n.item_count==g.db.maps.size() and n.get_item_text(14)=="Willow Marsh":return n
 return null
func ready_count(g):
 return g.sent.filter(func(p):return p.get("op","")=="room" and p.get("action","")=="ready" and p.args.get("ready",false)).size()
func marker(suffix):
 var f=FileAccess.open(port_path+suffix,FileAccess.WRITE)
 f.store_string("go");f.close()
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://pending-ready-relay-"+str(Time.get_ticks_usec())+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/dot_ready_pending_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"relay port"):await clean_up();quit(1);return
 var port=int(FileAccess.get_file_as_string(port_path))
 var host=await setup_client(port,"Host Pending QA")
 var guest=await setup_client(port,"Guest Pending QA")
 if not host or not guest:await clean_up();quit(1);return
 host.profile.map=0
 await activate(host);await button_click(named(host,"Host a Game"));var rules=host.local_playtest_panel
 await button_click(rules.enable_button);await button_click(rules.checks.heroChoice);await button_click(rules.apply_button)
 if not await until(func():return host.in_room() and not host.busy,"actual shared host"):await clean_up();quit(1);return
 check(int(host.lobby.room.options.sharedRules)==7 and int(host.lobby.room.options.map)==0,"actual old shared map")
 await activate(guest);guest.request("list")
 if not await until(func():return not guest.busy and guest.lobby.rooms.size()==1,"guest list"):await clean_up();quit(1);return
 await button_click(named(guest,"Join"))
 if not await until(func():return guest.in_room() and not guest.busy,"guest join"):await clean_up();quit(1);return
 check(int(guest.lobby.room.options.map)==0 and not guest.lobby.room.players[1].ready and ready_count(guest)==0,"old map visible and no Ready")
 marker(".hold");guest.request("poll")
 if not await until(func():return FileAccess.file_exists(port_path+".waiting") and guest.busy,"actual held guest poll"):await clean_up();quit(1);return
 var ready=named(guest,"Ready Up")
 check(is_instance_valid(ready) and not ready.disabled,"old displayed Ready button still exposed during real poll")
 await button_click(ready)
 check(guest.pending.any(func(p):return p[0]=="ready" and p[1].get("ready",false)) and ready_count(guest)==0,"native old-map Ready queued, no authenticated attempt yet")
 await activate(host)
 var picker=map_picker(host);check(is_instance_valid(picker) and not picker.disabled,"native host map control")
 if not is_instance_valid(picker):marker(".release");await clean_up();quit(1);return
 picker.select(14);picker.item_selected.emit(14)
 if not await until(func():return not host.busy and int(host.lobby.room.options.map)==14,"actual host new map"):marker(".release");await clean_up();quit(1);return
 check(int(guest.lobby.room.options.map)==0 and not guest.lobby.room.players[1].ready,"guest still only saw old map while held")
 marker(".release")
 if not await until(func():return not guest.busy and int(guest.lobby.room.options.map)==14 and guest.lobby.room.players[1].ready,"baseline native queued old Ready authenticated new map"):await clean_up();quit(1);return
 check(ready_count(guest)==1 and guest.pending.is_empty(),"one old-map click automatically sent Ready after changed map")
 await activate(guest);check(named(guest,"Cancel Ready")!=null,"native shows new map already Ready without new user click")
 await activate(host);host.request("poll")
 if not await until(func():return not host.busy and host.room_ready(),"host sees automatically Ready guest on new map"):await clean_up();quit(1);return
 check(not named(host,"Start Game").disabled,"actual host can start new map already Ready")
 # No actual Start is necessary to demonstrate incorrect eligibility.
 print("Pass: actual native old map 0 Ready click queued during authenticated held poll; actual host changed map14, guest only then received it, queue auto-sent one Ready for map14, host Start enabled without new guest click")
 for suffix in [".waiting",".hold",".release"]:DirAccess.remove_absolute(port_path+suffix)
 await clean_up();quit(1 if failures else 0)
