extends "res://tools/shared_rules_native_test.gd"
# Real native clients through independent bridges and an authenticated local relay.
func count_reset(g):
 return g.sent.filter(func(p):return p.get("op","")=="reset").size()
func mutation():
 return JSON.parse_string(FileAccess.get_file_as_string(port_path+".mutation"))
func esc(g,other):
 other.set_process_input(false);other.set_process_unhandled_input(false);other.set_process_unhandled_key_input(false)
 var e=InputEventKey.new();e.keycode=KEY_ESCAPE;e.pressed=true;root.push_input(e,true);await process_frame
 e=InputEventKey.new();e.keycode=KEY_ESCAPE;e.pressed=false;root.push_input(e,true);await process_frame
 other.set_process_input(true);other.set_process_unhandled_input(true);other.set_process_unhandled_key_input(true)
func host(g):
 await activate(g);await button_click(named(g,"Host a Game"))
 await button_click(g.local_playtest_panel.apply_button)
func join_code(g,code):
 await activate(g)
 for n in g.ui.get_children():
  if n is LineEdit and n.placeholder_text=="Room code":n.text=code
 await button_click(named(g,"Join by code"))
func list_now(g):
 await activate(g);g.request("list")
 return await until(func():return not g.busy and g.lobby.has("rooms"),"actual List reply")
func has_room(g,code):
 return g.lobby.get("rooms",[]).any(func(r):return r.code==code)
func poll_count(g,n):
 await activate(g);g.request("poll")
 return await until(func():return g.in_room() and not g.busy and g.lobby.room.players.size()==n,"actual host membership "+str(n))
func browser(g):
 await activate(g);g.open_lobby()
 return await until(func():return g.page=="lobby" and not g.in_room() and not g.busy and g.lobby.has("rooms"),"actual browser reopened")
func wait_mutation(g,op):
 if not await until(func():return FileAccess.file_exists(port_path+".mutation") and g.busy and not g.in_room(),"actual held relay "+op):return {}
 var m=mutation();check(m.op==op,"matching actual mutation");return m
func erase_marker():
 DirAccess.remove_absolute(port_path+".mutation")
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://standard-membership-fixed-"+str(Time.get_ticks_usec())+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/standard_membership_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"relay port"):await clean_up();quit(1);return
 var port=int(FileAccess.get_file_as_string(port_path))
 var canceled=await setup_client(port,"Timeout ordinary QA")
 var witness=await setup_client(port,"Witness ordinary QA")
 if not canceled or not witness:await clean_up();quit(1);return
 await host(canceled);var created=await wait_mutation(canceled,"create")
 if created.is_empty():await clean_up();quit(1);return
 check(int(created.seat)==0 and await list_now(witness) and has_room(witness,created.code),"independent browser sees actual held create")
 await activate(canceled);var resets=count_reset(canceled);await button_click(named(canceled,"Back"))
 check(canceled.page=="home" and count_reset(canceled)==resets+1,"native Back sends exactly one reset")
 check(await browser(canceled),"List remains available during cancellation")
 await host(canceled)
 check(await until(func():return not canceled.busy and "still finishing" in canceled.status,"native duplicate Host safely blocked"),"new admission lock")
 await create_timer(5.5).timeout
 check(await list_now(witness) and not has_room(witness,created.code),"canceled exact create gone from independent list")
 print("STANDARD CLEAN create ",created.code," no orphan, duplicate Host blocked")
 await host(witness)
 if not await until(func():return witness.in_room() and not witness.busy,"independent current host"):await clean_up();quit(1);return
 var code=str(witness.lobby.room.code)
 erase_marker();await join_code(canceled,code);var joined=await wait_mutation(canceled,"join")
 if joined.is_empty():await clean_up();quit(1);return
 check(joined.code==code and int(joined.seat)==1 and await poll_count(witness,2),"genuine held guest seat")
 await activate(canceled);resets=count_reset(canceled);await esc(canceled,witness)
 check(canceled.page=="home" and count_reset(canceled)==resets+1,"native Esc sends exactly one reset")
 check(await browser(canceled),"ordinary List while stale join held")
 await join_code(canceled,code)
 check(await until(func():return not canceled.busy and "still finishing" in canceled.status,"same-code early retry safely rejected"),"exact admission locked")
 await create_timer(5.5).timeout
 check(await poll_count(witness,1),"independent current host retains only own seat after canceled join")
 print("STANDARD CLEAN join ",code," no leaked guest; early retry blocked")
 erase_marker();await join_code(canceled,code)
 if not await until(func():return canceled.in_room() and not canceled.busy,"same-key same-code explicit retry after cleanup",15.):await clean_up();quit(1);return
 check(canceled.lobby.room.code==code and int(canceled.lobby.seat)==1 and await poll_count(witness,2),"same key rejoined exact code only after cleanup")
 await activate(canceled);await button_click(named(canceled,"Leave"))
 check(await until(func():return not canceled.in_room() and not canceled.busy,"normal accepted Leave") and await poll_count(witness,1),"normal completed membership Leave preserves current host")
 # Canceled before actual mutation: a delayed public peek is never a join.
 canceled.profile.name="Peek ordinary QA";erase_marker();DirAccess.remove_absolute(port_path+".peek")
 await join_code(canceled,code)
 check(await until(func():return FileAccess.file_exists(port_path+".peek"),"actual held prejoin peek"),"real delayed peek")
 await button_click(named(canceled,"Back"));await create_timer(4.).timeout
 check(canceled.page=="home" and not FileAccess.file_exists(port_path+".mutation") and await poll_count(witness,1),"stale peek cannot create guest membership")
 # Known requested code survives real transport timeout; exact authenticated
 # poll and leave compensate the delayed mutation without touching host.
 canceled.profile.name="Slow ordinary QA";check(await browser(canceled),"slow guest browser")
 erase_marker();await join_code(canceled,code);joined=await wait_mutation(canceled,"join")
 if joined.is_empty():await clean_up();quit(1);return
 check(joined.code==code and await poll_count(witness,2),"real slow join mutated before timeout")
 await activate(canceled);await button_click(named(canceled,"Back"));await create_timer(9.).timeout
 check(await poll_count(witness,1),"known-code canceled timed-out join compensated")
 print("STANDARD CLEAN timed-out known join ",code," exact authenticated seat gone")
 # Unknown create response is genuinely lost beyond timeout. No guessing
 # from list; the next browser explicitly warns and allows manual recovery.
 check(await browser(canceled),"slow host browser")
 erase_marker();await host(canceled);created=await wait_mutation(canceled,"create")
 if created.is_empty():await clean_up();quit(1);return
 await button_click(named(canceled,"Back"));await create_timer(9.).timeout
 check(await browser(canceled),"browser after lost unknown create")
 check("timed out before returning its room code" in canceled.status and has_room(canceled,created.code),"truthful unknown create warning, no unsafe guessing")
 check(await poll_count(witness,1),"unrelated accepted current host untouched")
 canceled.profile.name="Recovery ordinary QA"
 await join_code(canceled,created.code)
 if not await until(func():return canceled.in_room() and not canceled.busy,"explicit owner recovery into known room"):await clean_up();quit(1);return
 check(int(canceled.lobby.seat)==0 and canceled.lobby.room.code==created.code,"explicit recovery authenticated owner")
 await activate(canceled);await button_click(named(canceled,"Leave"))
 check(await until(func():return not canceled.in_room() and not canceled.busy,"explicit recovery Leave"),"actual cleanup after user action")
 await activate(witness);await button_click(named(witness,"Leave"))
 check(await until(func():return not witness.in_room() and not witness.busy,"ordinary host Leave") and await list_now(witness) and witness.lobby.rooms.is_empty(),"all rooms gone through explicit recovery")
 print("STANDARD CLEAN unknown create truthful notice and subsequent explicit owner recovery; unrelated room untouched")
 await clean_up()
 quit(int(failures>0))
