extends "res://tools/shared_rules_native_test.gd"
# Actual Standard lobby membership requests delayed after real relay mutation.
func count_reset(g):
 return g.sent.filter(func(p):return p.get("op","")=="reset").size()
func mutation():
 return JSON.parse_string(FileAccess.get_file_as_string(port_path+".mutation"))
func esc():
 var e=InputEventKey.new();e.keycode=KEY_ESCAPE;e.pressed=true;root.push_input(e,true);await process_frame
 e=InputEventKey.new();e.keycode=KEY_ESCAPE;e.pressed=false;root.push_input(e,true);await process_frame
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://standard-pending-"+str(Time.get_ticks_usec())+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/ready_context_relay.mjs"),port_path,"delay-editor-membership"],false)
 if not await until(func():return FileAccess.file_exists(port_path),"relay port"):await clean_up();quit(1);return
 var port=int(FileAccess.get_file_as_string(port_path))
 var abandoned=await setup_client(port,"Timeout ordinary QA")
 var witness=await setup_client(port,"Witness ordinary QA")
 if not abandoned or not witness:await clean_up();quit(1);return
 await activate(abandoned)
 await button_click(named(abandoned,"Host a Game"))
 await button_click(abandoned.local_playtest_panel.apply_button)
 if not await until(func():return FileAccess.file_exists(port_path+".mutation") and abandoned.busy and not abandoned.in_room(),"relay has actually created room while acknowledgment held"):await clean_up();quit(1);return
 var created=mutation()
 check(created.op=="create" and int(created.seat)==0 and str(created.code)!="","real created ordinary room")
 var resets=count_reset(abandoned)
 await button_click(named(abandoned,"Back"))
 check(abandoned.page=="home" and count_reset(abandoned)==resets+1,"actual native Back calls reset once while create ack pending")
 await create_timer(5.5).timeout
 await activate(witness)
 witness.request("list")
 if not await until(func():return not witness.busy and witness.lobby.rooms.any(func(r):return r.code==created.code),"independent witness sees orphan after stale create ack"):await clean_up();quit(1);return
 check(abandoned.page=="home","late ack did not navigate back")
 print("STANDARD ORPHAN create code=",created.code," witness rooms=",witness.lobby.rooms.size()," abandoned page=",abandoned.page," reset count=",count_reset(abandoned)-resets)
 # Host an independent ordinary room and cancel a separate genuine delayed join.
 await button_click(named(witness,"Host a Game"))
 await button_click(witness.local_playtest_panel.apply_button)
 if not await until(func():return witness.in_room() and not witness.busy,"witness own room"):await clean_up();quit(1);return
 var code=str(witness.lobby.room.code)
 await activate(abandoned)
 abandoned.open_lobby()
 if not await until(func():return not abandoned.busy and abandoned.lobby.rooms.any(func(r):return r.code==code),"abandoned client can see new room"):await clean_up();quit(1);return
 DirAccess.remove_absolute(port_path+".mutation")
 for n in abandoned.ui.get_children():
  if n is LineEdit and n.placeholder_text=="Room code":n.text=code
 resets=count_reset(abandoned)
 await button_click(named(abandoned,"Join by code"))
 if not await until(func():return FileAccess.file_exists(port_path+".mutation") and abandoned.busy and not abandoned.in_room(),"relay has actually joined while acknowledgment held"):await clean_up();quit(1);return
 var joined=mutation()
 check(joined.op=="join" and joined.code==code and int(joined.seat)==1,"real joined ordinary room seat1")
 # Native fixture hosts two controls in one SceneTree; emulate two real PC windows.
 witness.set_process_input(false);witness.set_process_unhandled_input(false);witness.set_process_unhandled_key_input(false)
 await esc()
 witness.set_process_input(true);witness.set_process_unhandled_input(true);witness.set_process_unhandled_key_input(true)
 check(abandoned.page=="home" and count_reset(abandoned)==resets+1,"actual native Esc calls reset once while join ack pending")
 await create_timer(5.5).timeout
 await activate(witness)
 witness.request("poll")
 if not await until(func():return witness.in_room() and not witness.busy and witness.lobby.room.players.size()==2,"independent host still sees leaked guest seat after stale join ack"):await clean_up();quit(1);return
 check(abandoned.page=="home","late join ack did not navigate")
 print("STANDARD ORPHAN join code=",code," witness members=",witness.lobby.room.players.size()," abandoned page=",abandoned.page," reset count=",count_reset(abandoned)-resets)
 await clean_up()
 quit(1 if failures else 0)
