extends "res://tools/scenario_native_tcp_qa.gd"
# Native exact scenario editor/real localhost bridge; no gameplay commands,
# no public relay, no asset bake. The lobby seat designation is authored
# data, not a restriction on local playtest identity.
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize(0,"Local AI-seat test")
 if not await until(func():return g.ready_net and g.page=="home","real TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 check(is_instance_valid(e) and g.page=="scenario","Actual editor did not open")
 if not is_instance_valid(e):g.queue_free();quit(1);return
 await validate(g,e)
 await button_click(e.tabs[1]);await process_frame
 var players=e.player_panel
 players.count_picker.select(1);players.count_picker.item_selected.emit(1)
 players.human_picker.select(0);players.human_picker.item_selected.emit(0)
 e.set_rule(0,"level")
 var p=await validate(g,e)
 check(e.model.config.seats.size()==3 and e.human_count()==1 and e.model.config.seats[2].bot,"Actual scenario requires one human and two AI seats")
 check(e.host_button.disabled and not e.play_button.disabled and not e.watch_button.disabled,"Local vs multiplayer host eligibility mismatch")
 var saved="user://scenario-ai-seat-help-"+Crypto.new().generate_random_bytes(8).hex_encode()+".json"
 check(e.write_file(saved) and FileAccess.get_sha256(saved)==p.hash,"Exact real canonical export failed")
 var digest=e.validated.hash;var model=e.model;var exact=model.serialized().duplicate(true);var past=model.past.duplicate(true);var future=model.future.duplicate(true);var revision=model.revision
 for viewport in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=viewport;g.size=Vector2(viewport);e.arrange();await process_frame;await process_frame
  e.sidebar.ensure_control_visible(e.play_seat_picker);await process_frame
  var pick=e.play_seat_picker
  check(pick.item_count==3 and pick.get_item_text(2)=="Seat 3 (AI)","Actual native playtest selector omitted AI seat")
  check(Rect2(Vector2.ZERO,g.size).encloses(e.play_button.get_global_rect()) and Rect2(Vector2.ZERO,g.size).encloses(pick.get_global_rect()),"Playtest control outside viewport")
  var font=e.play_button.get_theme_font("font")
  check(font.get_string_size(e.play_button.text,HORIZONTAL_ALIGNMENT_LEFT,-1,e.play_button.get_theme_font_size("font_size")).x+12<=e.play_button.size.x,"Playtest button clipped")
  var n=g.sent.size()
  pick.select(2);pick.item_selected.emit(2)
  check(e.play_seat==2 and e.model.revision==revision and e.validated.hash==digest and g.sent.size()==n,"Selecting an AI local seat mutated draft or sent packet")
  check(e.play_button.tooltip_text=="Play the exact validated scenario locally as any selected seat, including one designated AI. Multiplayer seat roles stay unchanged.","Actual playtest tooltip still excludes AI or changes role meaning")
  check(pick.tooltip_text=="Local testing can use any seat; AI/Human settings designate online roles. Watch runs every seat as AI.","Local seat choice help missing")
  check("all seats as computer players" in e.watch_button.tooltip_text and "At least two human seats are required" in e.host_button.tooltip_text,"Watch or Host eligibility hint changed")
  var picker_font=pick.get_theme_font("font")
  check(picker_font.get_string_size(pick.get_item_text(pick.selected),HORIZONTAL_ALIGNMENT_LEFT,-1,pick.get_theme_font_size("font_size")).x+24<=pick.size.x,"Playtest seat picker text clipped")
  print("Actual native ",viewport," selected ",pick.get_item_text(pick.selected)," Playtest tooltip '",e.play_button.tooltip_text,"', host disabled ",e.host_button.disabled)
  for watching in [false,true]:
   var start=g.sent.size()
   await button_click(e.watch_button if watching else e.play_button)
   check(await until(func():return g.page=="game" and g.can_return_to_scenario_editor(),"actual selected AI local play/watch init"),"Actual local test didn't park editor")
   check(await until(func():return not g.state.is_empty(),"actual real game snapshot"),"No actual snapshot")
   var commands=g.sent.slice(start).filter(func(q):return q.op=="scenario_play")
   check(commands.size()==1 and commands[0].seat==2 and commands[0].watch==watching and commands[0].scenario.sha256_text()==digest,"Actual play/watch packet differs from exact selected seat/digest")
   check(g.session.get("scenarioHash","")==digest and bool(g.session.get("watch",false))==watching and not g.session.get("online",true),"Actual test identity/watch mismatch")
   if not watching:check(int(g.session.seat)==2 and g.session.players[2].name=="Local AI-seat test","Actual AI-designated seat not playable as local human")
   else:check(g.session.players.all(func(p):return p.name!="Local AI-seat test"),"Watch unexpectedly controls authored human seat")
   print("Actual native ",viewport," local test watch=",watching," initialized seat ",g.session.seat," selected authored AI seat ",e.play_seat," exact digest ",digest)
   g.menu();await process_frame
   var back
   for child in g.ui.get_children():
    if child is Button and child.text=="Return to editor":back=child
   check(is_instance_valid(back),"Return-to-editor control missing")
   if is_instance_valid(back):await button_click(back)
   else:g.end_match()
   check(await until(func():return g.page=="scenario" and g.scenario_editor==e,"actual native return"),"Return lost original editor")
   check(e.model==model and model.serialized()==exact and model.revision==revision and model.past==past and model.future==future and e.validated.hash==digest and e.play_seat==2,"Local seat role changed draft/history/digest on return")
   check(e.model.config.seats[2].bot and e.human_count()==1 and e.host_button.disabled,"Local playtest altered multiplayer human designation")
  check(FileAccess.get_sha256(saved)==digest,"Local test changed saved scenario")
 # Authored human eligibility remains separately controlled, not by the
 # local test seat. Keep the exact prior file before changing this draft.
 var config=e.model.config.duplicate(true);config.seats[1].bot=false;e.change_config(config,true)
 var updated=await validate(g,e)
 check(updated.get("ok",false) and e.human_count()==2 and not e.host_button.disabled and e.model.config.seats[2].bot,"Two designated humans no longer enable multiplayer hosting")
 check(FileAccess.get_sha256(saved)==digest,"Authoring role change overwrote prior file")
 check(g.sent.all(func(q):return str(q.op).begins_with("scenario_") or q.op in ["changes","reuse-fog","speed","reset"]),"Unexpected gameplay/network command from editor")
 DirAccess.remove_absolute(saved)
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: native three-width local AI-seat playtest help accurately includes AI seats, actual local watch/return and exact saved hash, independent multiplayer designation")
 quit(int(failures>0))
