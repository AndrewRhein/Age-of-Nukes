extends "res://tools/ready_context_native_test.gd"
# Actual native Standard setup and accepted relay settings, no gameplay.
func host_new(g):
 await activate(g);await button_click(named(g,"Host a Game"))
 await button_click(g.local_playtest_panel.apply_button)
 return await until(func():return g.in_room() and not g.busy,"actual host new room")
func leave_host(g):
 await activate(g);await button_click(named(g,"Leave"))
 if not await until(func():return not g.in_room() and not g.busy,"actual host Leave"):return false
 g.request("list")
 return await until(func():return not g.busy and g.lobby.get("rooms",[]).is_empty(),"actual absent former room")
func join_current(g,code):
 await activate(g);g.request("poll" if g.in_room() else "list")
 if not await until(func():return not g.in_room() and not g.busy and g.lobby.get("rooms",[]).any(func(r):return r.code==code),"actual guest browser refresh"):return false
 await button_click(named(g,"Join"))
 return await until(func():return g.in_room() and not g.busy and g.lobby.room.code==code,"actual guest joins new room")
func resource_picker(g):
 for n in g.ui.get_children():
  if n is OptionButton and n.item_count==g.PLENTY.size() and n.get_item_text(0)==g.PLENTY[0] and not n.is_queued_for_deletion():return n
 return null
func select_native(picker,target):
 if not is_instance_valid(picker) or picker.disabled:check(false,"Actual setting control missing");return false
 picker.select(target);picker.item_selected.emit(target)
 return true
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://host-setup-persistence-"+str(Time.get_ticks_usec())+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/standard_reconnect_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"relay port"):await clean_up();quit(1);return
 var port=int(FileAccess.get_file_as_string(port_path))
 var host=await setup_client(port,"Host persistence QA")
 var guest=await setup_client(port,"Guest persistence QA")
 if not host or not guest:await clean_up();quit(1);return
 host.profile.map=0;host.profile.resources=1;host.profile.size=0
 if not await prepare_room(host,guest,0):await clean_up();quit(1);return
 check(int(host.lobby.room.options.map)==0 and int(host.lobby.room.options.resources)==1,"accepted baseline settings")
 # The native host changes a setting when the actual relay is unavailable.
 await activate(host);marker(".offline",host.profile.name)
 var writes=host.profile_writes
 check(select_native(map_picker(host),14),"actual map picker")
 if not await until(func():return not host.busy and host.status=="Lobby unavailable","actual rejected host change"):await clean_up();quit(1);return
 check(int(host.table.map)==0 and int(host.lobby.room.options.map)==0 and int(host.profile.map)==14 and host.profile_writes>writes,"authoritative and displayed table reverted, optimistic host profile did not")
 DirAccess.remove_absolute(port_path+".offline");host.request("poll")
 check(await until(func():return not host.busy and host.status=="" and int(host.lobby.room.options.map)==0,"actual reconnect confirms old map") and int(host.profile.map)==14,"profile still carries rejected edit")
 if not await leave_host(host) or not await host_new(host):await clean_up();quit(1);return
 check(int(host.lobby.room.options.map)==14 and int(host.lobby.room.options.resources)==1,"next actual host room silently uses rejected map")
 print("HOST SETUP PERSISTENCE rejected map14 reverted to accepted map0 but next actual host creation starts map14")
 var code=str(host.lobby.room.code)
 if not await join_current(guest,code):await clean_up();quit(1);return
 # Shared settings are editable by both actual authenticated room members.
 await activate(guest)
 check(select_native(map_picker(guest),0),"actual guest map picker")
 if not await until(func():return not guest.busy and int(guest.lobby.room.options.map)==0,"guest accepted map0"):await clean_up();quit(1);return
 await activate(guest);check(select_native(resource_picker(guest),3),"actual guest resource picker")
 if not await until(func():return not guest.busy and int(guest.lobby.room.options.resources)==3,"guest accepted resources3"):await clean_up();quit(1);return
 await activate(host);host.request("poll")
 if not await until(func():return not host.busy and int(host.lobby.room.options.map)==0 and int(host.lobby.room.options.resources)==3,"host receives exact accepted shared map/resources"):await clean_up();quit(1);return
 check(int(host.table.map)==0 and int(host.table.resources)==3 and int(host.profile.map)==14 and int(host.profile.resources)==1,"accepted host table differs from host profile")
 if not await leave_host(host) or not await host_new(host):await clean_up();quit(1);return
 check(int(host.lobby.room.options.map)==14 and int(host.lobby.room.options.resources)==1,"next actual host room silently ignores last accepted map/resources")
 print("HOST SETUP PERSISTENCE accepted shared map0/resources3 visibly current, next actual host creation discards both")
 # Existing own acknowledged host change remains the positive control.
 await activate(host);check(select_native(resource_picker(host),2),"actual host resources2 picker")
 if not await until(func():return not host.busy and int(host.lobby.room.options.resources)==2,"host accepted resources2"):await clean_up();quit(1);return
 check(int(host.profile.resources)==2,"existing own accepted change saved")
 if not await leave_host(host) or not await host_new(host):await clean_up();quit(1);return
 check(int(host.lobby.room.options.resources)==2,"accepted own host choice retained on next actual create")
 print("HOST SETUP PERSISTENCE accepted own host resources2 remains positive control")
 await clean_up()
 quit(int(failures>0))
