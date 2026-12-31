extends "res://tools/shared_rules_native_test.gd"
# Read-only actual baseline: enabled opening choice can be skipped by native
# Ready/Start with no explicit hero or Random draft on either healthy client.
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://hero-opening-skip-"+str(Time.get_ticks_usec())+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/scenario_native_room_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"loopback relay port"):await clean_up();quit(1);return
 var port=int(FileAccess.get_file_as_string(port_path))
 var host=await setup_client(port,"Host opening skip QA")
 var guest=await setup_client(port,"Guest opening skip QA")
 if not host or not guest:await clean_up();quit(1);return
 await activate(host);await button_click(named(host,"Host a Game"));var rules=host.local_playtest_panel
 await button_click(rules.checks.heroChoice);await button_click(rules.apply_button)
 if not await until(func():return host.in_room() and not host.busy,"actual hero-only ordinary host"):await clean_up();quit(1);return
 check(int(host.lobby.room.options.sharedRules)==8,"Opening identity enabled")
 await activate(guest);guest.request("list")
 if not await until(func():return not guest.busy and guest.lobby.rooms.size()==1,"actual guest list"):await clean_up();quit(1);return
 await button_click(named(guest,"Join"))
 if not await until(func():return guest.in_room() and not guest.busy,"actual guest joined hero room"):await clean_up();quit(1);return
 check(host.shared_hero_draft.is_empty() and guest.shared_hero_draft.is_empty(),"Neither seat confirmed hero or Random")
 check(named(guest,"Choose hero")!=null and not named(guest,"Choose hero").disabled,"Chooser was available but optional")
 await button_click(named(guest,"Ready Up"))
 if not await until(func():return not guest.busy and guest.lobby.room.players[1].ready,"actual guest ready without choice"):await clean_up();quit(1);return
 check(not is_instance_valid(guest.hero_choice_modal) and guest.shared_hero_draft.is_empty() and named(guest,"Choose hero").disabled,"Ready silently locks missing draft")
 await activate(host);host.request("poll")
 if not await until(func():return not host.busy and host.room_ready(),"actual host sees ready without choice"):await clean_up();quit(1);return
 await button_click(named(host,"Start Game"))
 check(not is_instance_valid(host.hero_choice_modal) and host.shared_hero_draft.is_empty(),"Host Start skips chooser with missing draft")
 await until(func():return host.received.any(func(p):return p.get("starting",false)),"actual start request with no draft")
 guest.request("poll")
 if not await until(func():return host.page=="game" and guest.page=="game","actual authenticated world entered with no chooser",40.):await clean_up();quit(1);return
 for g in [host,guest]:
  check(g.sent.all(func(p):return p.get("op","")!="shared_hero_choice"),"No explicit hero or Random packet")
  check(int(g.session.heroOpeningOutcome.requested)==-1 and g.session.heroOpeningOutcome.reason=="random","Absent draft indistinguishable from explicit Random")
  check(not g.hero_choice_active(),"Shared choice remains opening only")
 print(JSON.stringify({"actualWorld":true,"hostMissingDraft":host.shared_hero_draft.is_empty(),"guestMissingDraft":guest.shared_hero_draft.is_empty(),"hostOutcome":host.session.heroOpeningOutcome,"guestOutcome":guest.session.heroOpeningOutcome}))
 await clean_up()
 if not failures:print("PASS reproduced shared enabled native Ready/Start omitted both explicit hero and Random choices")
 quit(int(failures>0))
