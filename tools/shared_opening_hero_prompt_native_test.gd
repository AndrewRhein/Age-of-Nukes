extends "res://tools/shared_opening_hero_native_test.gd"
# Real healthy native clients: enabled opening choice is explicit before
# Ready/Start. Confirming the roster never submits either room action.
func action_count(g):
 return g.sent.filter(func(p):return p.get("op","")=="room" and p.get("action","") in ["ready","start"]).size()
func choice_count(g):
 return g.sent.filter(func(p):return p.get("op","")=="shared_hero_choice").size()
func prompt(g,button_name,viewport):
 await activate(g,viewport)
 var before=action_count(g);var choices=choice_count(g)
 var entry=named(g,button_name)
 check(is_instance_valid(entry) and not entry.disabled and "Random" in entry.tooltip_text,"Actual enabled action asks for explicit choice")
 if not is_instance_valid(entry):return null
 await button_click(entry)
 var modal=g.hero_choice_modal
 check(is_instance_valid(modal) and modal.picked==-1 and not modal.replacement,"Actual missing draft opens existing starting roster with offered Random")
 check(action_count(g)==before and choice_count(g)==choices,"Prompt emits no Ready/Start or draft before confirmation")
 if is_instance_valid(modal):hero_bounds(modal,viewport)
 return modal
func cancel_prompt(g,entry,viewport):
 var modal=await prompt(g,entry,viewport)
 if not is_instance_valid(modal):return false
 var before=action_count(g);var choices=choice_count(g)
 await button_click(modal.cancel_button)
 check(not is_instance_valid(g.hero_choice_modal) and not g.shared_hero_confirmed_draft(),"Cancel leaves unconfirmed opening")
 check(action_count(g)==before and choice_count(g)==choices,"Cancel emits no actions")
 check(root.gui_get_focus_owner()==named(g,"Choose hero"),"Existing choice entry focus restored")
 return true
func confirm_random(g,modal):
 var before=action_count(g);var choices=choice_count(g)
 check(modal.picked==-1 and not modal.apply_button.disabled,"Explicit Random available")
 # Native button signal, before yielding to network, tests pending same-frame
 # guard independently of how fast the loopback acknowledgement arrives.
 modal.apply_button.pressed.emit()
 check(g.shared_hero_pending and not g.shared_hero_confirmed_draft(),"Native confirmation pending exact bridge acknowledgement")
 g.shared_hero_room_action("ready",{"ready":true},str(g.lobby.room.code),int(g.lobby.seat),g.shared_hero_epoch)
 check(action_count(g)==before and choice_count(g)==choices+1,"Pending draft cannot submit Ready")
 if not await until(func():return not g.shared_hero_pending and g.shared_hero_confirmed_draft(),"actual explicit Random acknowledgement"):return false
 check(g.shared_hero_current_draft()==-1 and int(g.shared_hero_draft.heroModel)==-1 and action_count(g)==before,"Random confirmed distinctly from missing; no auto Ready")
 check("confirmed locally: Random" in named(g,"Choose hero").tooltip_text,"Truthful confirmed Random hover")
 return true
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://hero-prompt-"+str(Time.get_ticks_usec())+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/scenario_native_room_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"loopback relay port"):await clean_up();quit(1);return
 var port=int(FileAccess.get_file_as_string(port_path))
 var host=await setup_client(port,"Host explicit hero QA")
 var guest=await setup_client(port,"Guest explicit hero QA")
 if not host or not guest:await clean_up();quit(1);return
 await activate(host);await button_click(named(host,"Host a Game"));var rules=host.local_playtest_panel
 await button_click(rules.checks.heroChoice);await button_click(rules.apply_button)
 if not await until(func():return host.in_room() and not host.busy,"actual hero-only host"):await clean_up();quit(1);return
 check(int(host.lobby.room.options.sharedRules)==8,"Opening identity enabled")
 await activate(guest);guest.request("list")
 if not await until(func():return not guest.busy and guest.lobby.rooms.size()==1,"actual guest list"):await clean_up();quit(1);return
 await button_click(named(guest,"Join"))
 if not await until(func():return guest.in_room() and not guest.busy,"actual guest join"):await clean_up();quit(1);return
 check(not guest.shared_hero_confirmed_draft() and "not chosen" in named(guest,"Choose hero").tooltip_text,"Missing draft never called confirmed Random")
 for size in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  if not await cancel_prompt(guest,"Ready Up",size):await clean_up();quit(1);return
 var modal=await prompt(guest,"Ready Up",Vector2(1600,900))
 if not is_instance_valid(modal) or not await confirm_random(guest,modal):await clean_up();quit(1);return
 var prior_code=str(guest.lobby.room.code);var prior_seat=int(guest.lobby.seat);var prior_epoch=guest.shared_hero_epoch
 # Actual leave/rejoin while a previously acknowledged choice exists.
 await button_click(named(guest,"Leave"))
 if not await until(func():return not guest.in_room() and not guest.busy,"actual guest leave"):await clean_up();quit(1);return
 check(not guest.shared_hero_confirmed_draft() and guest.shared_hero_draft.is_empty() and guest.shared_hero_epoch!=prior_epoch,"Leave clears existing acknowledgement")
 guest.request("list")
 if not await until(func():return not guest.busy and guest.lobby.rooms.size()==1,"actual guest rejoin listing"):await clean_up();quit(1);return
 await button_click(named(guest,"Join"))
 if not await until(func():return guest.in_room() and not guest.busy,"actual same room rejoin"):await clean_up();quit(1);return
 check(str(guest.lobby.room.code)==prior_code and int(guest.lobby.seat)==prior_seat and not guest.shared_hero_confirmed_draft(),"Same room/seat new epoch requires explicit choice")
 var before=action_count(guest);var choices=choice_count(guest)
 guest.shared_hero_room_action("ready",{"ready":true},prior_code,prior_seat,prior_epoch)
 guest.shared_hero_room_action("ready",{"ready":true},"wrong room",prior_seat,guest.shared_hero_epoch)
 guest.shared_hero_room_action("ready",{"ready":true},prior_code,0,guest.shared_hero_epoch)
 check(not is_instance_valid(guest.hero_choice_modal) and action_count(guest)==before and choice_count(guest)==choices,"Stale epoch/room/seat cannot open modal or emit actions")
 guest.receive({"sharedHeroDraft":true,"ok":true,"roomCode":prior_code,"seat":prior_seat,"heroModel":-1})
 check(not guest.shared_hero_confirmed_draft(),"Unsolicited old acknowledgement rejected")
 modal=await prompt(guest,"Ready Up",Vector2(1024,600))
 if not is_instance_valid(modal) or not await confirm_random(guest,modal):await clean_up();quit(1);return
 before=action_count(guest)
 await button_click(named(guest,"Ready Up"))
 if not await until(func():return not guest.busy and guest.lobby.room.players[1].ready,"actual guest Ready after acknowledgement"):await clean_up();quit(1);return
 check(action_count(guest)==before+1 and not is_instance_valid(guest.hero_choice_modal) and named(guest,"Choose hero").disabled,"Exactly one explicit Ready; no reopened chooser")
 await button_click(named(guest,"Cancel Ready"))
 if not await until(func():return not guest.busy and not guest.lobby.room.players[1].ready,"actual guest Cancel Ready"):await clean_up();quit(1);return
 check(guest.shared_hero_confirmed_draft() and not is_instance_valid(guest.hero_choice_modal),"Cancel Ready preserves confirmed Random")
 await button_click(named(guest,"Ready Up"))
 if not await until(func():return not guest.busy and guest.lobby.room.players[1].ready,"actual guest renewed Ready"):await clean_up();quit(1);return
 await activate(host);host.request("poll")
 if not await until(func():return not host.busy and host.room_ready(),"actual host sees confirmed guest Ready"):await clean_up();quit(1);return
 for size in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  if not await cancel_prompt(host,"Start Game",size):await clean_up();quit(1);return
 modal=await prompt(host,"Start Game",Vector2(1920,1080))
 if not is_instance_valid(modal):await clean_up();quit(1);return
 var chosen=189
 modal.search.text=str(host.hero_choice_model(chosen).name);modal.search.text_changed.emit(modal.search.text);await process_frame
 var index=modal.rows.find(chosen);check(index>=0,"Existing roster identity")
 if index<0:await clean_up();quit(1);return
 await click(modal.list.get_global_position()+modal.list.get_item_rect(index).get_center())
 check(modal.picked==chosen and not modal.apply_button.disabled,"Actual host portrait selection")
 before=action_count(host);choices=choice_count(host)
 modal.apply_button.pressed.emit()
 check(host.shared_hero_pending,"Host waits for authoritative choice acknowledgement")
 host.shared_hero_room_action("start",{},str(host.lobby.room.code),int(host.lobby.seat),host.shared_hero_epoch)
 check(action_count(host)==before and choice_count(host)==choices+1,"Pending host draft emits no Start")
 if not await until(func():return not host.shared_hero_pending and host.shared_hero_confirmed_draft(),"actual host selected hero acknowledgement"):await clean_up();quit(1);return
 check(host.shared_hero_current_draft()==chosen and action_count(host)==before,"Chosen identity confirmed without automatic Start")
 await button_click(named(host,"Start Game"))
 check(action_count(host)==before+1 and not is_instance_valid(host.hero_choice_modal),"Exactly one explicit Start")
 await until(func():return host.received.any(func(p):return p.get("starting",false)),"actual host agreement")
 guest.request("poll")
 if not await until(func():return host.page=="game" and guest.page=="game","actual authenticated game after explicit choice",40.):await clean_up();quit(1);return
 check(int(host.session.heroOpeningOutcome.requested)==chosen and host.session.heroOpeningOutcome.reason=="chosen","Host explicit identity enters same canonical world")
 check(int(guest.session.heroOpeningOutcome.requested)==-1 and guest.session.heroOpeningOutcome.reason=="random","Guest explicit Random enters ordinary seeded result")
 check(not host.hero_choice_active() and not guest.hero_choice_active() and not host.session.has("openingHeroChoices") and not guest.session.has("openingHeroChoices"),"No replacement or private vector changes")
 await clean_up()
 if not failures:print("Pass: actual shared native Ready/Start require explicit acknowledged hero or Random, cancel and focus, stale room/seat/epoch, actual leave/rejoin, no auto action and unchanged authenticated start")
 quit(int(failures>0))
