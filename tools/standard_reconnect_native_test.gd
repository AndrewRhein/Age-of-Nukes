extends "res://tools/ready_context_native_test.gd"
# Actual native setup recovery and definitive loss, independently authenticated.
func hold_terminal(g):
 DirAccess.remove_absolute(port_path+".terminal");marker(".hold_terminal",g.profile.name)
 g.request("poll")
 return await until(func():return g.busy and FileAccess.file_exists(port_path+".terminal"),"actual terminal poll reply held")
func release_terminal():
 marker(".release_terminal")
func can_list(g):
 return not g.in_room() and not g.busy and g.lobby.has("rooms")
func leave_host(g):
 await activate(g);await button_click(named(g,"Leave"))
 if not await until(func():return can_list(g),"actual host Leave/browser"):return false
 g.request("list")
 return await until(func():return can_list(g) and g.lobby.rooms.is_empty(),"actual independent room absent")
func host_new(g):
 await activate(g);await button_click(named(g,"Host a Game"));await button_click(g.local_playtest_panel.apply_button)
 return await until(func():return g.in_room() and not g.busy,"actual new host")
func guest_join(g,code):
 await activate(g);g.request("list")
 if not await until(func():return can_list(g) and g.lobby.rooms.any(func(r):return r.code==code),"actual new room listed"):return false
 await button_click(named(g,"Join"))
 return await until(func():return g.in_room() and not g.busy and g.lobby.room.code==code,"actual new guest membership")
func reset_count(g):
 return g.sent.filter(func(p):return p.get("op","")=="reset").size()
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://ordinary-setup-reconnect-fixed-"+str(Time.get_ticks_usec())+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/standard_reconnect_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"relay port"):await clean_up();quit(1);return
 var port=int(FileAccess.get_file_as_string(port_path))
 var host=await setup_client(port,"Host ordinary reconnect QA")
 var guest=await setup_client(port,"Guest ordinary reconnect QA")
 if not host or not guest:await clean_up();quit(1);return
 host.profile.map=0
 if not await prepare_room(host,guest,0):await clean_up();quit(1);return
 var code=str(guest.lobby.room.code)
 marker(".offline",guest.profile.name);guest.request("poll")
 if not await until(func():return not guest.busy and guest.status=="Lobby unavailable","actual HTTP503 despite terminal body"):await clean_up();quit(1);return
 check(guest.in_room() and int(guest.lobby.room.options.map)==0,"transport preserves last accepted setup")
 if not await edit_map(host,14):await clean_up();quit(1);return
 guest.request("poll");check(await until(func():return not guest.busy and guest.status=="Lobby unavailable","still offline") and int(guest.lobby.room.options.map)==0,"no unreceived setup change")
 DirAccess.remove_absolute(port_path+".offline");marker(".unknown",guest.profile.name)
 guest.request("poll")
 check(await until(func():return not guest.busy and guest.status=="Please try again later.","actual unknown relay rejection") and guest.in_room() and int(guest.lobby.room.options.map)==0,"unknown JSON failure preserves accepted room")
 DirAccess.remove_absolute(port_path+".unknown")
 await activate(guest);guest.request("poll")
 if not await until(func():return not guest.busy and guest.in_room() and int(guest.lobby.room.options.map)==14 and guest.status=="","actual same-room recovery"):await clean_up();quit(1);return
 check(str(guest.lobby.room.code)==code and int(guest.lobby.seat)==1,"same code and authenticated seat")
 print("STANDARD RECOVERY transient HTTP and unknown JSON retain setup; reconnect accepts map14")
 marker(".offline",guest.profile.name);guest.request("poll")
 check(await until(func():return not guest.busy and guest.status=="Lobby unavailable","second transport failure"),"offline")
 if not await leave_host(host):await clean_up();quit(1);return
 check(guest.in_room() and int(guest.lobby.room.options.map)==14,"offline guest retained accepted setup")
 DirAccess.remove_absolute(port_path+".offline")
 await activate(guest)
 if not await hold_terminal(guest):await clean_up();quit(1);return
 var before=count_action(guest,"ready");var resets=reset_count(guest)
 await button_click(named(guest,"Ready Up"))
 check(guest.pending.any(func(q):return q[0]=="ready") and count_action(guest,"ready")==before,"old displayed Ready queued during real held terminal poll")
 release_terminal()
 if not await until(func():return can_list(guest) and guest.pending.is_empty() and guest.lobby.rooms.is_empty(),"terminal returns usable browser, clears queued consent"):await clean_up();quit(1);return
 check(count_action(guest,"ready")==before and reset_count(guest)==resets and "Room is no longer available" in guest.status and named(guest,"Ready Up")==null and named(guest,"Host a Game")!=null,"no stale Ready, no unnecessary leave/reset, truthful browser notice")
 await list_now_for_notice(guest)
 check("Room is no longer available" in guest.status,"notice remains after refresh")
 print("STANDARD RECOVERY definitive room loss returns browser and discards queued Ready without packet")
 if not await host_new(host):await clean_up();quit(1);return
 var second=str(host.lobby.room.code)
 if not await guest_join(guest,second):await clean_up();quit(1);return
 check(guest.status=="","new acknowledged membership clears old notice")
 # Old definitive response is already calculated and held by relay.
 if not await leave_host(host):await clean_up();quit(1);return
 await activate(guest)
 if not await hold_terminal(guest):await clean_up();quit(1);return
 # Explicit native Leave invalidates the old bridge generation before
 # another real current admission succeeds. The old callback cannot evict it.
 await button_click(named(guest,"Leave"))
 if not await until(func():return can_list(guest),"explicit Leave during old poll"):release_terminal();await clean_up();quit(1);return
 if not await host_new(host):release_terminal();await clean_up();quit(1);return
 var third=str(host.lobby.room.code)
 if not await guest_join(guest,third):release_terminal();await clean_up();quit(1);return
 check(third!=second and int(guest.lobby.seat)==1,"new authenticated current seat")
 var lost_before=guest.received.filter(func(p):return p.get("roomMembershipLost",false)).size()
 release_terminal();await create_timer(.3).timeout
 guest.request("poll")
 check(await until(func():return guest.in_room() and not guest.busy and guest.lobby.room.code==third,"old terminal callback ignored after new admission"),"current room intact")
 check(guest.received.filter(func(p):return p.get("roomMembershipLost",false)).size()==lost_before and guest.status=="","old response does not emit membership-loss event")
 print("STANDARD RECOVERY delayed old terminal ignored after valid new room ",third)
 await clean_up()
 quit(int(failures>0))
func list_now_for_notice(g):
 g.request("list")
 await until(func():return can_list(g),"refresh current browser")
