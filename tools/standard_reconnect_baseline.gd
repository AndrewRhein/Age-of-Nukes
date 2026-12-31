extends "res://tools/ready_context_native_test.gd"
# Actual ordinary native lobby transport interruption, recovery and terminal membership loss.
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://ordinary-setup-reconnect-"+str(Time.get_ticks_usec())+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/standard_reconnect_baseline_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"relay port"):await clean_up();quit(1);return
 var port=int(FileAccess.get_file_as_string(port_path))
 var host=await setup_client(port,"Host ordinary reconnect QA")
 var guest=await setup_client(port,"Guest ordinary reconnect QA")
 if not host or not guest:await clean_up();quit(1);return
 host.profile.map=0
 if not await prepare_room(host,guest,0):await clean_up();quit(1);return
 var code=str(guest.lobby.room.code)
 check(int(guest.lobby.room.options.map)==0,"accepted initial ordinary setup")
 marker(".offline",guest.profile.name)
 guest.request("poll")
 if not await until(func():return not guest.busy and guest.status=="Lobby unavailable","actual HTTP disconnect"):await clean_up();quit(1);return
 check(guest.in_room() and int(guest.lobby.room.options.map)==0,"transient failure preserves accepted setup")
 if not await edit_map(host,14):await clean_up();quit(1);return
 guest.request("poll")
 check(await until(func():return not guest.busy and guest.status=="Lobby unavailable","guest still disconnected") and int(guest.lobby.room.options.map)==0,"unreceived edit not silently displayed")
 DirAccess.remove_absolute(port_path+".offline")
 await activate(guest);guest.request("poll")
 if not await until(func():return not guest.busy and guest.in_room() and int(guest.lobby.room.options.map)==14 and guest.status=="","actual same-room recovery receives new accepted setup"):await clean_up();quit(1);return
 check(str(guest.lobby.room.code)==code and int(guest.lobby.seat)==1,"current exact room and authenticated seat unchanged")
 print("STANDARD RECOVERY transient disconnect preserved old setup; actual reconnect accepted map14 on same code ",code)
 # Host explicitly leaves while guest is temporarily offline. Browser list
 # confirms deletion before the guest receives a terminal authenticated result.
 marker(".offline",guest.profile.name)
 guest.request("poll")
 check(await until(func():return not guest.busy and guest.status=="Lobby unavailable","second actual disconnect"),"transient offline")
 await activate(host);await button_click(named(host,"Leave"))
 if not await until(func():return not host.in_room() and not host.busy and host.lobby.has("rooms"),"actual owner Leave and room list"):await clean_up();quit(1);return
 host.request("list")
 if not await until(func():return not host.busy and host.lobby.rooms.is_empty(),"actual independent browser confirms room absent"):await clean_up();quit(1);return
 check(guest.in_room() and int(guest.lobby.room.options.map)==14,"offline guest retains accepted last setup")
 DirAccess.remove_absolute(port_path+".offline")
 await activate(guest);guest.request("poll")
 if not await until(func():return not guest.busy and guest.status=="Room unavailable.","authenticated terminal room unavailable"):await clean_up();quit(1);return
 check(guest.in_room() and str(guest.lobby.room.code)==code and named(guest,"Ready Up")!=null and not named(guest,"Ready Up").disabled,"stale deleted room still displayed with enabled Ready")
 var before=count_action(guest,"ready")
 await button_click(named(guest,"Ready Up"))
 check(await until(func():return not guest.busy and guest.status=="Room unavailable.","actual server rejects stale Ready") and count_action(guest,"ready")==before+1 and guest.in_room(),"stale room repeatedly emits impossible positive Ready")
 print("STANDARD STALE terminal room absent ",code," still native in_room; actual stale Ready emitted once and rejected")
 await button_click(named(guest,"Leave"))
 check(await until(func():return not guest.in_room() and not guest.busy and guest.lobby.rooms.is_empty(),"explicit Leave recovers browser"),"manual existing escape")
 await clean_up()
 quit(int(failures>0))
