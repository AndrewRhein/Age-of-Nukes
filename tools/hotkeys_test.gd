extends SceneTree
const Keys=preload("res://hotkeys.gd")
const Deck=preload("res://command.gd")

class Art:
 var textures={}
 var objs={}
 var mapn=208

class Game extends "res://main.gd":
 var sent=[]
 var saves=0
 var saved_config=ConfigFile.new()
 func _ready():pass
 func _process(_dt):pass
 func send(data):sent.append(data.duplicate(true))
 func save_profile():
  saves+=1
  Keys.write(saved_config,key_bindings)
  return OK
 func refresh():pass
 func center_at(pt):focus=pt
 func camera_target(u):return Vector2(u[3],u[4])

var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1

func event(code,mod=0,physical=0):
 var e=InputEventKey.new()
 e.keycode=code;e.physical_keycode=physical;e.pressed=true
 e.ctrl_pressed=bool(mod&Keys.CTRL);e.shift_pressed=bool(mod&Keys.SHIFT)
 e.alt_pressed=bool(mod&Keys.ALT);e.meta_pressed=bool(mod&Keys.META)
 return e

func press(g,code,mod=0,physical=0):
 g._unhandled_input(event(code,mod,physical))

func capture(g,code,mod=0,physical=0):
 g._input(event(code,mod,physical))

func click(g,text):
 for c in g.ui.get_children():
  if c is Button and c.text==text:c.pressed.emit();return
 check(false,"Missing button "+text)

func row(id,k,seat=0,job="idle",left=0,queue=[],options=[]):
 var u=[id,k,seat,10.+id,20.+id,0.,0.,100,100,left,0.,0,false,false,0,job,-1,options,queue]
 u.resize(37);u[36]=0;u[21]=0;u[26]=-1;u[30]=[];u[31]=""
 return u

func _init():run.call_deferred()

func run():
 var legacy=ConfigFile.new()
 check(Keys.read(legacy)==Keys.DEFAULTS,"Legacy config lost exact native defaults")
 var invalid=Keys.normalized({"hq":[KEY_F2,0],"idle":[KEY_F12,0],"hero":[KEY_F12,0],"production":[KEY_F13,Keys.CTRL],"workforce":[KEY_Q,Keys.CTRL]})
 check(invalid.hq==Keys.DEFAULTS.hq and invalid.idle==[KEY_F12,0] and invalid.hero==Keys.DEFAULTS.hero and invalid.production==Keys.DEFAULTS.production and invalid.workforce==[KEY_Q,Keys.CTRL],"Conflicting or corrupt profile wasn't normalized")
 check(Keys.normalized({"hq":["F12",0],"idle":[12.5,0],"hero":[KEY_1,0],"production":[KEY_F11,0],"workforce":[KEY_X,Keys.ALT]})==Keys.DEFAULTS,"Invalid profile input not rejected")
 check(not Keys.valid("hero",[KEY_F,Keys.CTRL]) and not Keys.valid("workforce",[KEY_T,Keys.CTRL]),"Fixed finder/freight chords must not be rebound")
 var g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600)
 g.vis=Art.new()
 g.db={"types":{"worker":{},"hq":{"b":true,"producer":true},"president":{},"camp":{"b":true,"producer":true},"rifle":{}}}
 g.deck=Deck.new(g)
 g.sound=false
 var untouched=g.profile.duplicate(true)
 # Native matcher preserves all old modifier combinations exactly, including
 # legacy F7 any modifiers, F8 excluding Alt and Ctrl+B excluding Shift/Alt.
 for mod in 16:
  check(Keys.matches(g,"hq",event(KEY_H,mod)),"Native HQ modifier lost")
  check(Keys.matches(g,"idle",event(KEY_I,mod)),"Native idle modifier lost")
  check(Keys.matches(g,"hero",event(KEY_F7,mod)),"Native hero modifier lost")
  check(Keys.matches(g,"production",event(KEY_F8,mod))==not bool(mod&Keys.ALT),"Native production modifier changed")
  check(Keys.matches(g,"workforce",event(KEY_B,mod))==(bool(mod&Keys.CTRL) and not bool(mod&(Keys.ALT|Keys.SHIFT))),"Native dashboard modifier changed")
 g.options_ui()
 check(g.ui.get_children().any(func(c):return c is Label and c.text=="Field atmosphere"),"Combined Options lost atmosphere")
 for c in g.ui.get_children():check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(c.position,c.size)),"Combined Options control outside narrow window")
 click(g,"Edit hotkeys…")
 check(g.page=="hotkeys" and g.hotkey_draft==Keys.DEFAULTS,"Editor did not open with native defaults")
 for c in g.ui.get_children():check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(c.position,c.size)),"Hotkey editor outside narrow window")
 click(g,"H")
 capture(g,KEY_ALT)
 check(g.hotkey_capture=="hq" and g.hotkey_draft==Keys.DEFAULTS,"Modifier key alone bound a shortcut")
 capture(g,KEY_F11)
 check(g.hotkey_capture=="hq" and g.hotkey_draft==Keys.DEFAULTS and "Reserved" in g.hotkey_feedback.text,"Reserved fullscreen key was accepted")
 capture(g,KEY_1,Keys.ALT,KEY_1)
 check(g.hotkey_capture=="hq" and "reserved" in g.hotkey_feedback.text,"Physical number group key was accepted")
 capture(g,KEY_Q)
 check(g.hotkey_capture=="hq" and "Reserved" in g.hotkey_feedback.text,"Unmodified command-grid letter stolen")
 capture(g,KEY_ESCAPE)
 check(g.hotkey_capture=="" and g.page=="hotkeys","Escape did not only cancel capture")
 click(g,"H");capture(g,KEY_F12)
 check(g.hotkey_draft.hq==[KEY_F12,0] and g.key_bindings==Keys.DEFAULTS,"Draft changed live bindings")
 click(g,"I");capture(g,KEY_F12)
 check(g.hotkey_capture=="idle" and "Already used" in g.hotkey_feedback.text,"Conflicting family key was accepted")
 capture(g,KEY_V,Keys.ALT)
 click(g,"F7");capture(g,KEY_F13)
 click(g,"F8");capture(g,KEY_J,Keys.ALT)
 click(g,"Ctrl+B");capture(g,KEY_K,Keys.CTRL)
 var legacy_expected=Keys.defaults()
 legacy_expected.merge({"hq":[KEY_F12,0],"idle":[KEY_V,Keys.ALT],"hero":[KEY_F13,0],"production":[KEY_J,Keys.ALT],"workforce":[KEY_K,Keys.CTRL]},true)
 check(g.hotkey_draft==legacy_expected,"Valid chords not captured")
 var expected=g.hotkey_draft.duplicate(true)
 click(g,"Save hotkeys")
 check(g.page=="options" and g.key_bindings==expected and g.saves==1 and g.profile==untouched,"Save changed setup or failed to persist")
 var roundtrip=ConfigFile.new()
 check(roundtrip.parse(g.saved_config.encode_to_text())==OK and Keys.read(roundtrip)==expected,"Saved config did not round-trip")
 click(g,"Edit hotkeys…");click(g,"Default")
 check(g.hotkey_draft.hq==Keys.DEFAULTS.hq and g.hotkey_draft.idle==expected.idle and g.key_bindings==expected,"Reset row changed another family or live config")
 click(g,"Reset all")
 check(g.hotkey_draft==Keys.DEFAULTS and g.key_bindings==expected,"Reset all must remain in draft")
 click(g,"Cancel")
 check(g.key_bindings==expected and g.saves==1,"Cancel failed to discard reset")
 # Exercise actual game, command deck, dashboard and control-group handlers.
 g.page="game"
 g.session={"seat":0,"watch":false,"online":true,"stress":false,"players":[{"civ":0,"name":"Commander"},{"civ":0,"name":"Rival"}]}
 g.state={"win":-1,"dead":false,"tick":20,"hero":{"status":"field","focus":7,"hp":100,"max":100,"cd":0}}
 g.units={1:row(1,"hq",0,"idle",0,[],["worker"]),2:row(2,"worker"),3:row(3,"worker"),4:row(4,"worker",0,"blocked"),5:row(5,"camp",0,"idle",0,[["worker",0]],["worker"]),6:row(6,"camp",0,"idle",10,[],["worker"]),7:row(7,"president"),8:row(8,"camp",1,"idle",10,[],["worker"]),9:row(9,"worker",1)}
 g.deck.idle=[g.units[2],g.units[3]]
 g.deck.stalled=[g.units[4]]
 press(g,KEY_F12)
 check(g.selected==[1],"Rebound HQ shortcut not routed")
 g.state.hill={"x":40.,"y":50.}
 press(g,KEY_F12,Keys.CTRL)
 check(g.focus==Vector2(40,50),"Ctrl variant no longer finds objective")
 g.state.erase("hill")
 g.selected=[7]
 press(g,KEY_H)
 check(g.selected==[7],"Original HQ key still active")
 press(g,KEY_V,Keys.ALT)
 check(g.selected==[2],"Rebound idle shortcut not routed")
 press(g,KEY_V,Keys.ALT)
 check(g.selected==[3],"Rebound idle shortcut did not cycle")
 press(g,KEY_V,Keys.ALT|Keys.SHIFT)
 check(g.selected==[2,3],"Shift variant lost all idle workers")
 press(g,KEY_V,Keys.ALT|Keys.CTRL)
 check(g.selected==[4],"Ctrl variant lost blocked worker")
 press(g,KEY_V,Keys.ALT|Keys.CTRL|Keys.SHIFT)
 check(g.selected==[4],"Combined variant lost blocked selection")
 press(g,KEY_I)
 check(g.selected==[4],"Original idle key still active")
 press(g,KEY_F13)
 check(g.selected==[7],"Rebound hero shortcut not routed")
 # The new large portrait must also be handled by the real mouse pathway,
 # before the battlefield interprets a left click, order or Alt-ping.
 var cards=g.deck.hero_strip_rects()
 check(cards.size()==1 and cards[0][0].position.x>=g.group_strip_rects().back()[0].end.x,"Leader portrait overlaps control-group keys")
 if cards:
  var mouse_event=InputEventMouseButton.new()
  mouse_event.position=cards[0][0].get_center()
  mouse_event.button_index=MOUSE_BUTTON_LEFT;mouse_event.pressed=true
  g.selected=[4]
  g._unhandled_input(mouse_event)
  check(g.selected==[7] and g.focus==Vector2(17,27),"Real hero portrait click didn't select and center")
  g.selected=[4]
  mouse_event.button_index=MOUSE_BUTTON_RIGHT
  g._unhandled_input(mouse_event)
  check(g.selected==[4] and g.sent.is_empty(),"Right-click on leader portrait leaked a field order")
  mouse_event.button_index=MOUSE_BUTTON_LEFT;mouse_event.alt_pressed=true
  g._unhandled_input(mouse_event)
  check(g.selected==[4] and g.sent.is_empty(),"Alt-click on leader portrait leaked a ping")
  # The separate battlefield spellbook must not consume a portrait click
  # as a ground target while a power is armed.
  mouse_event.alt_pressed=false
  g.state.battleBook={"ready":{"heal":0},"points":0,"powers":{}}
  g.state.reconnecting=false
  g.battle_book.armed="heal"
  check(g.battle_book.input(g,mouse_event) and g.battle_book.armed=="heal" and g.sent.is_empty(),"Armed power cast through leader portrait")
  g.battle_book.cancel()
  g.state.erase("battleBook")
  g.state.erase("reconnecting")

  g.group_strip_open=false
  check(g.deck.hero_strip_rects()==cards,"Collapsing groups must not hide or move leader portrait")
  g.group_strip_open=true
  g.city_views_open=true
  check(g.deck.hero_strip_rects()==cards,"Camera bookmarks must not hide or move leader portrait")
  g.city_views_open=false

 g.selected=[4]
 press(g,KEY_F7)
 check(g.selected==[4],"Original hero shortcut still active")
 press(g,KEY_J,Keys.ALT)
 check(g.selected==[5],"Rebound active production shortcut failed")
 press(g,KEY_J,Keys.ALT)
 check(g.selected==[6],"Rebound active production didn't cycle")
 press(g,KEY_J,Keys.ALT|Keys.SHIFT)
 check(g.selected==[5],"Rebound Shift waiting production failed")
 press(g,KEY_J,Keys.ALT|Keys.CTRL)
 check(g.selected==[1],"Rebound Ctrl idle producer failed")
 g.session.victory="regicide"
 check("Ctrl+F12" in g.mode_info(g.REGICIDE) and "Ctrl+F12" in g.desk.objective(),"Objective hint did not follow HQ family")
 g.session.erase("victory")
 check("Alt+V" in g.desk.finding_help() and "Ctrl+Alt+J" in g.desk.production_help(),"F1 help did not reflect configured key families")
 for line in [g.desk.finding_help(),g.desk.production_help()]:
  check(g.desk.FACE.get_string_size(line,HORIZONTAL_ALIGNMENT_LEFT,-1,14).x<=752,"Configured F1 help text clips in compact layout")
 check("Alt+J" in g.deck.navigation_hint("production") and "Shift+Alt+J" in g.deck.navigation_hint("production") and "Ctrl+Alt+V" in g.deck.navigation_hint("idle"),"Tooltips don't reflect rebound variants")
 press(g,KEY_K,Keys.CTRL)
 check(g.desk.page=="workers","Rebound workforce dashboard failed")
 press(g,KEY_F12)
 check(g.desk.page=="workers" and g.selected==[1],"Modal intercepted HQ key incorrectly")
 press(g,KEY_K,Keys.CTRL)
 check(g.desk.page=="","Rebound dashboard key failed to close")
 g.selected=[2,3]
 press(g,KEY_1,Keys.CTRL)
 check(g.group_members(KEY_1)==[2,3],"Ctrl+digit group save changed")
 g.selected=[7]
 press(g,KEY_1)
 check(g.selected==[2,3],"Digit group recall changed")
 g.selected=[7]
 press(g,KEY_V,Keys.ALT,KEY_1)
 check(g.selected==[2,3],"Physical digit was intercepted by custom shortcut")
 g.selected=[7];g.chatting=true
 press(g,KEY_F12);press(g,KEY_J,Keys.ALT);press(g,KEY_K,Keys.CTRL)
 check(g.selected==[7] and g.desk.page=="","Chat typing intercepted by configured shortcuts")
 g.chatting=false
 g.session.watch=true
 g.watch.cinematic=true
 press(g,KEY_F13);press(g,KEY_K,Keys.CTRL)
 check(g.selected==[7] and g.desk.page=="","Clean spectator view exposed private management shortcut")
 g.watch.cinematic=false
 press(g,KEY_K,Keys.CTRL);press(g,KEY_F13)
 check(g.selected==[7] and g.desk.page=="","Spectator exposed private hero/dashboard shortcut")
 g.session.watch=false
 g.open_hotkeys()
 click(g,"Reset all");click(g,"Save hotkeys")
 check(g.key_bindings==Keys.DEFAULTS and g.saves==2,"Reset did not restore native keys")
 g.page="game"
 press(g,KEY_H)
 check(g.selected==[1],"Native HQ not restored")
 press(g,KEY_F7)
 check(g.selected==[7],"Native hero not restored")
 press(g,KEY_B,Keys.CTRL)
 check(g.desk.page=="workers","Native workforce not restored")
 check(g.sent.is_empty(),"Local hotkeys sent match/network orders")
 g.queue_free()
 await process_frame
 if not failures:print("Pass: five editable hotkey families, native modifiers, actual capture and gameplay input, conflict/reset/save, dynamic hints, group and modal/spectator isolation")
 quit(int(failures>0))
