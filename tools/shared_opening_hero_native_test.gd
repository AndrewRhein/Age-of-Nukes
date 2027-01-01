extends "res://tools/shared_rules_native_test.gd"
# Real native host and guest, separate TCP bridges. Shared opening identity
# selection only; never expose or use the local HQ replacement controls.
func hero_bounds(modal,viewport):
 check(Rect2(Vector2.ZERO,viewport).encloses(modal.panel.get_global_rect()),"Opening chooser clipped at "+str(viewport))
 for n in [modal.search,modal.list,modal.portrait,modal.identity,modal.availability,modal.apply_button,modal.cancel_button]:
  check(modal.panel.get_global_rect().encloses(n.get_global_rect()),"Opening chooser control clipped at "+str(viewport))
func choose(g,id):
 await button_click(named(g,"Choose hero"));var modal=g.hero_choice_modal
 if not is_instance_valid(modal):check(false,"No actual shared opening chooser");return false
 var model=g.hero_choice_model(id);check(not model.is_empty(),"Existing stable hero model missing")
 modal.search.text=str(model.name);modal.search.text_changed.emit(modal.search.text);await process_frame
 var index=modal.rows.find(id);check(index>=0,"Existing roster search did not find identity")
 if index<0:return false
 await click(modal.list.get_global_position()+modal.list.get_item_rect(index).get_center())
 check(modal.picked==id and not modal.apply_button.disabled,"Actual portrait selection")
 await button_click(modal.apply_button)
 if not await until(func():return not g.shared_hero_pending and g.shared_hero_current_draft()==id,"authoritative local draft acknowledgement"):return false
 check(g.sent.any(func(p):return p.get("op","")=="shared_hero_choice" and int(p.heroModel)==id and p.roomCode==g.lobby.room.code and int(p.seat)==int(g.lobby.seat)),"Actual seat scoped choice packet")
 return true
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://shared-hero-relay-"+str(Time.get_ticks_usec())+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/scenario_native_room_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"loopback relay port"):await clean_up();quit(1);return
 var port=int(FileAccess.get_file_as_string(port_path))
 var host=await setup_client(port,"Host hero QA")
 var guest=await setup_client(port,"Guest hero QA")
 if not host or not guest:await clean_up();quit(1);return
 await activate(host);await button_click(named(host,"Host a Game"));var rules=host.local_playtest_panel
 check(rules.checks.size()==4 and rules.checks.values().all(func(n):return not n.button_pressed),"Shared four options begin off")
 await button_click(rules.checks.heroChoice);await button_click(rules.apply_button)
 if not await until(func():return host.in_room() and not host.busy,"actual hero-only ordinary host"):await clean_up();quit(1);return
 check(int(host.lobby.room.options.sharedRules)==8 and int(host.lobby.room.sharedRulesVersion)==2,"Opening-only shared rule")
 await activate(guest);guest.request("list");await until(func():return not guest.busy and guest.lobby.rooms.size()==1,"actual guest list")
 await button_click(named(guest,"Join"))
 if not await until(func():return guest.in_room() and not guest.busy,"actual guest joined opening rule room"):await clean_up();quit(1);return
 for g in [host,guest]:
  for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
   await activate(g,viewport)
   var before=g.sent.size();var entry=named(g,"Choose hero")
   check(is_instance_valid(entry) and not entry.disabled,"Opening identity accessible before Ready at "+str(viewport))
   if not is_instance_valid(entry):continue
   await button_click(entry);var modal=g.hero_choice_modal
   if not is_instance_valid(modal):check(false,"Actual modal did not open");continue
   hero_bounds(modal,viewport);check(modal.rows.size()==96 and modal.rows[0]==-1,"Random, 37 modelled heroes, 48 portrait leaders and 10 invented heroes")
   check(modal.picked==-1 and modal.search.has_focus(),"Random default and keyboard focus")
   await button_click(modal.cancel_button)
   check(g.sent.size()==before and g.shared_hero_current_draft()==-1,"Cancel changed no match preference or packet")
 var chosen=189
 await activate(host);check(await choose(host,chosen),"Host shared draft")
 await activate(guest);check(await choose(guest,chosen),"Guest shared draft")
 check(not host.lobby.room.has("openingHeroChoices") and not guest.lobby.room.has("openingHeroChoices"),"No private draft vector in room metadata")
 await button_click(named(guest,"Ready Up"))
 if not await until(func():return not guest.busy and guest.lobby.room.players[1].ready,"actual guest ready locks choice"):await clean_up();quit(1);return
 check(named(guest,"Choose hero").disabled and not guest.shared_hero_setup_allowed(),"Ready guest cannot change opening request")
 guest.open_hero_choice();check(not is_instance_valid(guest.hero_choice_modal),"Ready bypass did not open modal")
 await activate(host);host.request("poll")
 if not await until(func():return not host.busy and host.room_ready(),"host confirmed guest ready"):await clean_up();quit(1);return
 check(not named(host,"Choose hero").disabled,"Host may edit own request before Start")
 await button_click(named(host,"Start Game"));await until(func():return host.received.any(func(p):return p.get("starting",false)),"actual host confirmation")
 guest.request("poll");await until(func():return guest.received.any(func(p):return p.get("starting",false)),"actual guest confirmation")
 check(host.page=="lobby" and guest.page=="lobby" and not host.shared_hero_setup_allowed() and not guest.shared_hero_setup_allowed(),"Committed choices locked while agreement pending")
 if not await until(func():return host.page=="game" and guest.page=="game","actual authenticated opening gameplay",40.):await clean_up();quit(1);return
 check(int(host.session.players[0].heroModel)==chosen and int(guest.session.players[0].heroModel)==chosen,"Lower authenticated seat receives exact requested identity")
 check(int(host.session.players[1].heroModel)!=chosen and int(guest.session.players[1].heroModel)==int(host.session.players[1].heroModel),"Duplicate fallback is unique and same on both native clients")
 check(host.session.heroOpeningOutcome.reason=="chosen" and guest.session.heroOpeningOutcome.reason=="duplicate" and int(host.session.heroOpeningOutcome.requested)==chosen and int(guest.session.heroOpeningOutcome.requested)==chosen,"Own confirmed requested/assigned outcome only")
 check(guest.shared_hero_notice.contains("duplicate request resolved") and host.shared_hero_notice.contains("your choice confirmed"),"Own native identity outcome note")
 check(not host.session.has("openingHeroChoices") and not guest.session.has("openingHeroChoices") and not host.hero_choice_active() and not guest.hero_choice_active(),"No private vector or online replacement activation")
 await clean_up()
 if not failures:print("Pass: actual native shared opening host/guest, three viewport sizes, 95 identities, exact draft acknowledgement, Ready lock, duplicate seat resolution and private own confirmed outcome")
 quit(int(failures>0))
