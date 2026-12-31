extends "res://tools/shared_opening_hero_native_test.gd"
# Real authenticated native clients with a relay read held before reply.
func count_action(g,action,ready=true):
 return g.sent.filter(func(p):return p.get("op","")=="room" and p.get("action","")==action and (action!="ready" or p.args.get("ready",false)==ready)).size()
func map_picker(g):
 for n in g.ui.get_children():
  if n is OptionButton and n.item_count==g.db.maps.size() and n.get_item_text(14)=="Willow Marsh":return n
 return null
func notice(g,word):
 for n in g.ui.get_children():
  if n is Label and word in n.text:return n
 return null
func marker(suffix,value="go"):
 var f=FileAccess.open(port_path+suffix,FileAccess.WRITE)
 f.store_string(value);f.close()
func hold_poll(g):
 DirAccess.remove_absolute(port_path+".waiting")
 marker(".hold",str(g.profile.name))
 g.request("poll")
 return await until(func():return FileAccess.file_exists(port_path+".waiting") and g.busy,"actual held poll "+str(g.profile.name))
func release_poll():
 marker(".release")
func edit_map(g,target):
 await activate(g)
 var picker=map_picker(g)
 check(is_instance_valid(picker) and not picker.disabled,"actual native map picker")
 if not is_instance_valid(picker):return false
 picker.select(target);picker.item_selected.emit(target)
 return await until(func():return not g.busy and int(g.lobby.room.options.map)==target,"actual accepted map edit")
func edit_team(g):
 await activate(g)
 var before=str(g.lobby.room.setup)
 for b in g.ui.get_children():
  if b is Button and not b.disabled and "Click for the next team" in b.tooltip_text:
   await button_click(b)
   return await until(func():return not g.busy and str(g.lobby.room.setup)!=before,"actual accepted slot/team edit")
 check(false,"native team control missing")
 return false
func edit_rule(g):
 await activate(g)
 var before=str(g.lobby.room.setup)
 for b in g.ui.get_children():
  if b is OptionButton and not b.disabled and b.item_count==g.PLENTY.size() and b.get_item_text(0)==g.PLENTY[0]:
   var next=(b.selected+1)%b.item_count
   b.select(next);b.item_selected.emit(next)
   return await until(func():return not g.busy and str(g.lobby.room.setup)!=before,"actual accepted resource-rule edit")
 check(false,"native resource rule selector missing")
 return false
func prepare_room(host,guest,mask):
 await activate(host);await button_click(named(host,"Host a Game"));var rules=host.local_playtest_panel
 if mask==7:
  await button_click(rules.enable_button);await button_click(rules.checks.heroChoice)
 elif mask==8:await button_click(rules.checks.heroChoice)
 await button_click(rules.apply_button)
 if not await until(func():return host.in_room() and not host.busy,"actual host room"):return false
 check(int(host.lobby.room.options.get("sharedRules",0))==mask,"requested immutable rules")
 await activate(guest);guest.request("list")
 if not await until(func():return not guest.busy and guest.lobby.rooms.size()==1,"actual guest room listing"):return false
 await button_click(named(guest,"Join"))
 return await until(func():return guest.in_room() and not guest.busy,"actual authenticated guest join")
func leave_both(host,guest):
 for g in [guest,host]:
  await activate(g);await button_click(named(g,"Leave"))
  if not await until(func():return not g.in_room() and not g.busy,"actual leave"):return false
 return true
func ready_fresh(guest):
 await activate(guest);await button_click(named(guest,"Ready Up"))
 return await until(func():return not guest.busy and guest.lobby.room.players[1].ready,"explicit current Ready")
func cancel_fresh(guest):
 await activate(guest);await button_click(named(guest,"Cancel Ready"))
 return await until(func():return not guest.busy and not guest.lobby.room.players[1].ready,"explicit current cancel")
func queued_ready(guest):
 await activate(guest)
 var before=count_action(guest,"ready")
 if not await hold_poll(guest):return false
 await button_click(named(guest,"Ready Up"))
 check(guest.pending.any(func(p):return p[0]=="ready" and p[1].get("ready",false)) and count_action(guest,"ready")==before,"actual positive Ready queued without packet")
 return true
func rejected(guest,before,setup):
 release_poll()
 if not await until(func():return not guest.busy and guest.pending.is_empty() and str(guest.lobby.room.setup)==setup and not guest.lobby.room.players[1].ready,"accepted changed setup discards old Ready"):return false
 check(count_action(guest,"ready")==before,"stale Ready emitted packet")
 await activate(guest)
 check(named(guest,"Ready Up")!=null and notice(guest,"Ready again")!=null,"clear actionable native Ready again notice")
 return true
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://pending-ready-live-"+str(Time.get_ticks_usec())+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/ready_context_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"relay port"):await clean_up();quit(1);return
 var port=int(FileAccess.get_file_as_string(port_path))
 var host=await setup_client(port,"Host Pending QA")
 var guest=await setup_client(port,"Guest Pending QA")
 if not host or not guest:await clean_up();quit(1);return
 host.profile.map=0
 if not await prepare_room(host,guest,7):await clean_up();quit(1);return
 # Actual originally demonstrated map race.
 var before=count_action(guest,"ready")
 if not await queued_ready(guest) or not await edit_map(host,14):release_poll();await clean_up();quit(1);return
 check(int(guest.lobby.room.options.map)==0 and not guest.lobby.room.players[1].ready,"held guest still sees old map")
 if not await rejected(guest,before,str(host.lobby.room.setup)):await clean_up();quit(1);return
 await activate(host);host.request("poll")
 if not await until(func():return not host.busy and not host.room_ready(),"host cannot start unconfirmed new map"):await clean_up();quit(1);return
 check(named(host,"Start Game").disabled,"host Start remains disabled")
 # Real retained old button while a native dropdown keeps the page from
 # rebuilding despite a newly accepted setup. The bound displayed
 # context, not the current state at callback time, must win.
 await activate(guest)
 var retained=named(guest,"Ready Up")
 var popup=map_picker(guest).get_popup();popup.popup();await process_frame
 var old_picker=map_picker(host);old_picker.select(0);old_picker.item_selected.emit(0)
 if not await until(func():return not host.busy and int(host.lobby.room.options.map)==0,"actual second host map edit"):await clean_up();quit(1);return
 guest.request("poll")
 if not await until(func():return not guest.busy and int(guest.lobby.room.options.map)==0,"current new map received while popup holds old controls"):await clean_up();quit(1);return
 check(guest.lobby_stale and is_instance_valid(retained) and retained==named(guest,"Ready Up"),"actual rendered old Ready control retained")
 before=count_action(guest,"ready")
 popup.hide();retained.pressed.emit()
 check(count_action(guest,"ready")==before and not guest.lobby.room.players[1].ready and notice(guest,"Ready again")!=null,"old displayed Ready callback without queue rejected")
 # Same-context delayed action remains ordinary and succeeds.
 before=count_action(guest,"ready")
 if not await queued_ready(guest):await clean_up();quit(1);return
 release_poll()
 if not await until(func():return not guest.busy and guest.lobby.room.players[1].ready,"same-context queued Ready"):await clean_up();quit(1);return
 check(count_action(guest,"ready")==before+1,"same-context Ready dispatched exactly once")
 # Real guest cancels Ready; another actual accepted slot/team edit
 # between old Ready click and relay response must not be blessed.
 if not await cancel_fresh(guest):await clean_up();quit(1);return
 before=count_action(guest,"ready")
 if not await queued_ready(guest) or not await edit_team(host):release_poll();await clean_up();quit(1);return
 if not await rejected(guest,before,str(host.lobby.room.setup)):await clean_up();quit(1);return
 before=count_action(guest,"ready")
 if not await queued_ready(guest) or not await edit_rule(host):release_poll();await clean_up();quit(1);return
 if not await rejected(guest,before,str(host.lobby.room.setup)):await clean_up();quit(1);return
 # Own nation selection updates the visible local choice while old Ready
 # waits; no positive action may use the newer choice automatically.
 before=count_action(guest,"ready")
 if not await queued_ready(guest):await clean_up();quit(1);return
 var old_civ=int(guest.profile.civ)
 var picked=false
 for b in guest.ui.get_children():
  if b is OptionButton and not b.disabled and b.item_count==guest.db.nations.size() and b.selected==old_civ:
   var target=(old_civ+1)%b.item_count;b.select(target);b.item_selected.emit(target);picked=true;break
 check(picked and int(guest.profile.civ)!=old_civ,"actual own nation selector changed")
 release_poll()
 if not await until(func():return not guest.busy and guest.pending.is_empty() and not guest.lobby.room.players[1].ready,"own nation edit processed without old Ready"):await clean_up();quit(1);return
 check(count_action(guest,"ready")==before and notice(guest,"Ready again")!=null,"old own-nation Ready discarded")
 # A real host Start queued for the accepted current setup must not be
 # sent after another accepted canonical edit.
 if not await ready_fresh(guest):await clean_up();quit(1);return
 await activate(host);host.request("poll")
 if not await until(func():return not host.busy and host.room_ready(),"host sees explicit guest Ready"):await clean_up();quit(1);return
 var starts=count_action(host,"start")
 if not await hold_poll(host):await clean_up();quit(1);return
 await button_click(named(host,"Start Game"))
 check(host.pending.any(func(p):return p[0]=="start") and count_action(host,"start")==starts,"actual displayed Start queued")
 var new_host_map=14 if int(host.lobby.room.options.map)==0 else 0
 if not await edit_map(guest,new_host_map):release_poll();await clean_up();quit(1);return
 release_poll()
 if not await until(func():return not host.busy and host.pending.is_empty() and int(host.lobby.room.options.map)==new_host_map,"accepted changed host setup"):await clean_up();quit(1);return
 check(count_action(host,"start")==starts and host.page=="lobby" and notice(host,"Start again")!=null,"stale Start canceled and actionable notice")
 # Actual leave/rejoin same code/seat clears queued old positive scope.
 await activate(guest)
 if guest.lobby.room.players[1].ready and not await cancel_fresh(guest):await clean_up();quit(1);return
 before=count_action(guest,"ready")
 if not await queued_ready(guest):await clean_up();quit(1);return
 var code=str(guest.lobby.room.code);var epoch=guest.shared_hero_epoch
 await button_click(named(guest,"Leave"));release_poll()
 if not await until(func():return not guest.in_room() and not guest.busy,"actual leave while poll held"):await clean_up();quit(1);return
 check(guest.pending.is_empty() and guest.shared_hero_epoch!=epoch and count_action(guest,"ready")==before,"leaving drops queued consent")
 guest.request("list");await until(func():return not guest.busy and guest.lobby.rooms.size()==1,"same-room listing")
 await button_click(named(guest,"Join"))
 if not await until(func():return guest.in_room() and not guest.busy,"actual same-room rejoin"):await clean_up();quit(1);return
 check(str(guest.lobby.room.code)==code and not guest.lobby.room.players[1].ready and count_action(guest,"ready")==before,"same code new membership no auto Ready")
 if not await leave_both(host,guest):await clean_up();quit(1);return
 # Ordinary all-zero legacy room: explicit Cancel stays meaningful across
 # a setup edit because the relay still marks the same member Ready.
 host.profile.map=0
 if not await prepare_room(host,guest,0) or not await ready_fresh(guest):await clean_up();quit(1);return
 var cancels=count_action(guest,"ready",false)
 if not await hold_poll(guest):await clean_up();quit(1);return
 await button_click(named(guest,"Cancel Ready"))
 if not await edit_map(host,14):release_poll();await clean_up();quit(1);return
 release_poll()
 if not await until(func():return not guest.busy and not guest.lobby.room.players[1].ready and int(guest.lobby.room.options.map)==14,"legacy explicit cancel current recipient"):await clean_up();quit(1);return
 check(count_action(guest,"ready",false)==cancels+1,"same-room Cancel Ready preserved across setup edit")
 if not await leave_both(host,guest):await clean_up();quit(1);return
 # Hero draft is a separate acknowledged private local choice. Changing
 # it while an old positive Ready waits must never auto-consent to new.
 host.profile.map=0
 if not await prepare_room(host,guest,8):await clean_up();quit(1);return
 await activate(guest)
 if not await choose(guest,189):await clean_up();quit(1);return
 before=count_action(guest,"ready")
 if not await queued_ready(guest):await clean_up();quit(1);return
 if not await choose(guest,190):release_poll();await clean_up();quit(1);return
 release_poll()
 if not await until(func():return not guest.busy and guest.pending.is_empty() and not guest.lobby.room.players[1].ready,"changed hero acknowledgement never auto Ready"):await clean_up();quit(1);return
 check(count_action(guest,"ready")==before and guest.shared_hero_current_draft()==190 and notice(guest,"Ready again")!=null,"old hero Ready discarded; explicit ack still valid")
 check(not guest.lobby.room.has("openingHeroChoices") and not host.lobby.room.has("openingHeroChoices"),"private hero vector absent")
 if not await ready_fresh(guest):await clean_up();quit(1);return
 check(count_action(guest,"ready")==before+1,"explicit current hero Ready sends once")
 # Hero-enabled host retained Start button is also bound to old displayed
 # setup; current missing readiness must not silently swallow the reason.
 await activate(host)
 if not await choose(host,189):await clean_up();quit(1);return
 host.request("poll")
 if not await until(func():return not host.busy and host.room_ready(),"hero host sees explicit guest Ready"):await clean_up();quit(1);return
 var old_start=named(host,"Start Game")
 var host_popup=map_picker(host).get_popup();host_popup.popup();await process_frame
 var guest_picker=map_picker(guest);var hero_map=14 if int(guest.lobby.room.options.map)==0 else 0
 guest_picker.select(hero_map);guest_picker.item_selected.emit(hero_map)
 if not await until(func():return not guest.busy and int(guest.lobby.room.options.map)==hero_map,"actual guest map edit after hero Ready"):await clean_up();quit(1);return
 host.request("poll")
 if not await until(func():return not host.busy and int(host.lobby.room.options.map)==hero_map,"hero host accepted new map before redraw"):await clean_up();quit(1);return
 check(host.lobby_stale and is_instance_valid(old_start) and old_start==named(host,"Start Game"),"actual old hero Start retained")
 starts=count_action(host,"start");host_popup.hide();old_start.pressed.emit()
 check(count_action(host,"start")==starts and host.page=="lobby" and notice(host,"Start again")!=null,"old displayed hero Start callback rejected with re-prompt")
 print("Pass: actual two independent native clients queued displayed map/slot/rules/nation/hero Ready invalidation, host queued Start, valid same-context delay, legacy same-room cancel, leave/rejoin and private hero ack, no automatic positive action")
 for suffix in [".waiting",".hold",".release"]:DirAccess.remove_absolute(port_path+suffix)
 await clean_up();quit(1 if failures else 0)
