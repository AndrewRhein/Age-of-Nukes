extends "res://tools/hotkeys_test.gd"
# Actual native Options controls and game key dispatch for the existing
# read-only dashboards, including old profiles with Alt+F/T.
func native_button(g,text,index=0):
 var matches=[]
 for c in g.ui.get_children():
  if c is Button and c.text==text and not c.is_queued_for_deletion():matches.append(c)
 if index<0 or index>=matches.size():check(false,"Missing native button "+text);return null
 return matches[index]
func native_click(g,text,index=0):
 var button=native_button(g,text,index)
 if button==null:return
 check(not button.disabled,"Native button disabled: "+text)
 var at=button.get_global_rect().get_center()
 var motion=InputEventMouseMotion.new();motion.position=at;motion.global_position=at;root.push_input(motion,true);await process_frame
 for down in [true,false]:
  var e=InputEventMouseButton.new();e.button_index=MOUSE_BUTTON_LEFT;e.position=at;e.global_position=at;e.pressed=down;root.push_input(e,true);await process_frame
func native_capture(g,code,mod=0):
 var e=event(code,mod)
 root.push_input(e,true);await process_frame
 e=event(code,mod);e.pressed=false;root.push_input(e,true);await process_frame
func check_bounds(g):
 for dims in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=dims;g.size=Vector2(dims);g.hotkeys_ui();await process_frame
  for n in g.ui.get_children():
   check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(n.position,n.size)),"native control outside "+str(dims)+": "+str(n))
   if n is Label:
    var text_width=n.get_theme_font("font").get_string_size(n.text,HORIZONTAL_ALIGNMENT_LEFT,-1,n.get_theme_font_size("font_size")).x
    check(text_width<=n.size.x+1,"clipped native label: "+n.text)
   if n is Button:
    var text_width=n.get_theme_font("font").get_string_size(n.text,HORIZONTAL_ALIGNMENT_LEFT,-1,n.get_theme_font_size("font_size")).x
    check(text_width+16<=n.size.x+1,"clipped native button: "+n.text)
 root.size=Vector2i(1024,600);g.size=Vector2(1024,600);g.hotkeys_ui();await process_frame
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600);g.vis=Art.new();g.sound=false
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"));g.deck=Deck.new(g)
 var old=ConfigFile.new()
 var old_bindings={"hq":[KEY_F,Keys.ALT],"idle":[KEY_T,Keys.ALT],"hero":[KEY_F7,0],"production":[KEY_F8,0],"workforce":[KEY_B,Keys.CTRL]}
 old.set_value("options","hotkeys",old_bindings)
 g.key_bindings=Keys.read(old)
 var legacy=g.key_bindings.duplicate(true)
 for action in old_bindings:check(legacy[action]==old_bindings[action],"old valid Alt+F/T profile lost "+action)
 check(legacy.finder==[KEY_F,Keys.CTRL] and legacy.freight==[KEY_T,Keys.CTRL] and legacy.needs==[0,0],"old config missing new exact defaults")
 for mod in 16:
  check(Keys.matches(g,"finder",event(KEY_F,mod))==(bool(mod&(Keys.CTRL|Keys.META)) and not bool(mod&(Keys.ALT|Keys.SHIFT))),"default Ctrl/Meta+F behavior changed")
  check(Keys.matches(g,"freight",event(KEY_T,mod))==(bool(mod&Keys.CTRL) and not bool(mod&(Keys.ALT|Keys.SHIFT))),"default Ctrl+T behavior changed")
  check(not Keys.matches(g,"needs",event(KEY_F12,mod)),"unbound Needs captured an event")
  check(not (Keys.matches(g,"hq",event(KEY_F,mod)) and Keys.matches(g,"finder",event(KEY_F,mod))),"old Alt+F overlapped finder")
  check(not (Keys.matches(g,"idle",event(KEY_T,mod)) and Keys.matches(g,"freight",event(KEY_T,mod))),"old Alt+T overlapped freight")
 check(Keys.conflict(legacy,"finder",[KEY_F,Keys.ALT])!="","actual old Alt+F overlap accepted")
 check(Keys.conflict(legacy,"needs",[KEY_T,Keys.ALT])!="","actual old Alt+T overlap accepted")
 var invalid=legacy.duplicate(true);invalid.finder=[KEY_F,Keys.ALT]
 var recovered=Keys.normalized(invalid)
 check(recovered.hq==legacy.hq and recovered.finder==Keys.DEFAULTS.finder,"conflicting new config invalidated valid legacy key")
 var profile=g.profile.duplicate(true)
 g.options_ui();await process_frame;await native_click(g,"Edit hotkeys…")
 check(g.page=="hotkeys" and g.hotkey_tab==0,"native editor did not open management tab")
 await check_bounds(g);await native_click(g,"Dashboards")
 check(g.hotkey_tab==1,"native dashboard tab not opened")
 await check_bounds(g)
 await native_click(g,"Ctrl+F");await native_capture(g,KEY_J,Keys.CTRL)
 check(g.hotkey_draft.finder==[KEY_J,Keys.CTRL] and g.key_bindings==legacy,"finder draft changed live state")
 await native_click(g,"Ctrl+T");await native_capture(g,KEY_J,Keys.CTRL)
 check(g.hotkey_capture=="freight" and "Already used" in g.hotkey_feedback.text,"same-chord conflict not detected")
 await native_capture(g,KEY_J,Keys.ALT)
 check(g.hotkey_draft.freight==[KEY_J,Keys.ALT],"different disjoint modifiers over same key rejected")
 await native_click(g,"Unbound");await native_capture(g,KEY_F12)
 check(g.hotkey_draft.needs==[KEY_F12,0] and g.key_bindings==legacy,"optional Needs capture failed")
 var expected=g.hotkey_draft.duplicate(true)
 await native_click(g,"Management");await native_click(g,"Dashboards")
 check(g.hotkey_draft==expected,"tab switch lost uncommitted dashboard mapping")
 await native_click(g,"Save hotkeys")
 check(g.page=="options" and g.key_bindings==expected and g.saves==1 and g.profile==profile,"explicit save did not persist only bindings")
 var conf=ConfigFile.new();check(conf.parse(g.saved_config.encode_to_text())==OK and Keys.read(conf)==expected,"new profile roundtrip failed")
 await native_click(g,"Edit hotkeys…");await native_click(g,"Dashboards");await native_click(g,"Reset all")
 check(g.hotkey_draft==Keys.DEFAULTS and g.key_bindings==expected,"reset all changed live state")
 await native_click(g,"Cancel")
 check(g.key_bindings==expected and g.saves==1,"cancel committed reset")
 # Actual native game input: dashboard openings/closures are local only.
 g.page="game";g.clear()
 g.session={"seat":0,"watch":false,"online":true,"stress":false,"popLimit":200,"players":[{"civ":0,"name":"Commander"},{"civ":0,"name":"Rival"}]}
 g.state={"win":-1,"dead":false,"tick":20,"era":1,"stock":[500,500,500,500,500],"used":3,"cap":20,"researchPrices":{},"god":false,"locks":{}}
 g.units={1:row(1,"hq",0,"idle",0,[],["worker"]),2:row(2,"worker"),3:row(3,"worker",1)}
 g.deck=Deck.new(g);g.selected=[2]
 press(g,KEY_F,Keys.CTRL);check(g.desk.page=="","old finder default still active after remap")
 press(g,KEY_J,Keys.CTRL);check(g.desk.page=="build" and is_instance_valid(g.desk.finder_entry),"rebound construction finder did not open")
 press(g,KEY_J,Keys.CTRL);check(g.desk.page=="" and not is_instance_valid(g.desk.finder_entry),"rebound finder did not close")
 press(g,KEY_T,Keys.CTRL);check(g.desk.page=="","old freight default still active after remap")
 press(g,KEY_J,Keys.ALT);check(g.desk.page=="freight","disjoint Alt+J freight not routed")
 press(g,KEY_J,Keys.ALT);check(g.desk.page=="","rebound freight did not close")
 press(g,KEY_F12);check(g.desk.page=="needs","optional Needs shortcut did not open")
 press(g,KEY_F12);check(g.desk.page=="","optional Needs shortcut did not close")
 check("Ctrl+J" in g.desk.finding_help() and "Alt+J" in str(g.desk.manual_sections()) and "F12" in str(g.desk.manual_sections()),"dynamic help lost custom dashboard binding")
 g.selected=[2];press(g,KEY_F,Keys.ALT);check(g.selected==[1] and g.desk.page=="","valid old Alt+F family no longer routed")
 g.deck.idle=[g.units[2]];press(g,KEY_T,Keys.ALT);check(g.selected==[2] and g.desk.page=="","valid old Alt+T family no longer routed")
 g.selected=[2];g.chatting=true
 press(g,KEY_J,Keys.CTRL);press(g,KEY_J,Keys.ALT);press(g,KEY_F12)
 check(g.desk.page=="","chat allowed dashboard shortcut")
 g.chatting=false;g.session.watch=true
 press(g,KEY_J,Keys.CTRL);press(g,KEY_J,Keys.ALT);press(g,KEY_F12)
 check(g.desk.page=="","Watch private dashboards opened")
 g.session.watch=false;g.state.dead=true
 press(g,KEY_J,Keys.CTRL);press(g,KEY_J,Keys.ALT);press(g,KEY_F12)
 check(g.desk.page=="","eliminated player dashboard opened")
 g.state.dead=false
 # Explicit unbind leaves the existing clickable entry, and reset restores
 # the original default Ctrl/Meta and exact old profile behavior.
 g.options_ui();await process_frame;await native_click(g,"Edit hotkeys…");await native_click(g,"Dashboards")
 await native_click(g,"Unbind",0)
 check(g.hotkey_draft.finder==[0,0] and g.key_bindings==expected,"unbind not draft-only")
 await native_click(g,"Save hotkeys")
 check(g.key_bindings.finder==[0,0] and Keys.read(g.saved_config).finder==[0,0],"explicit unbind did not persist")
 g.page="game";g.clear();g.selected=[2]
 press(g,KEY_J,Keys.CTRL);press(g,KEY_F,Keys.CTRL)
 check(g.desk.page=="" and not Keys.bound(g,"finder"),"unbound finder still opened")
 check(g.desk.open_finder() and g.desk.page=="build","clickable finder entry lost after unbind")
 press(g,KEY_ESCAPE)
 g.options_ui();await process_frame;await native_click(g,"Edit hotkeys…");await native_click(g,"Dashboards")
 await native_click(g,"Default",0);await native_click(g,"Default",2)
 check(g.hotkey_draft.finder==Keys.DEFAULTS.finder and g.hotkey_draft.needs==Keys.DEFAULTS.needs,"individual dashboard restore")
 await native_click(g,"Save hotkeys")
 check(g.key_bindings.finder==Keys.DEFAULTS.finder and g.key_bindings.needs==[0,0] and g.key_bindings.freight==expected.freight and g.key_bindings.hq==legacy.hq,"timely default restore changed unrelated mapping")
 g.page="game";g.clear();g.selected=[2]
 press(g,KEY_F,Keys.META);check(g.desk.page=="build","restored Meta+F default lost")
 press(g,KEY_F,Keys.CTRL);check(g.desk.page=="","restored Ctrl+F default lost")
 check(g.sent.is_empty() and g.profile==profile,"dashboard shortcut UI emitted game orders or modified match profile")
 g.queue_free();await process_frame
 if failures==0:print("Pass: native tabbed Dashboard Hotkeys, old Alt+F/T compatibility, exact default modifiers, modifier-overlap conflicts, save/cancel/restore/unbind, actual management routing and three viewports without game packets")
 quit(1 if failures else 0)
