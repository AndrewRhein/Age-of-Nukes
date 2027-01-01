extends "res://tools/command_card_test.gd"
# Native real action-card draw/input and existing hero modal for each
# civic provider. Engine authoritative paid rows are separately tested
# by civic_recruitment_bridge_test, not fabricated as successful receipts.
class RecruitArt:
 var textures={}
 var presidents=[]
 var roster=[]
 func _init(db,old_textures,players):
  textures=old_textures
  presidents=db.catalog.president.skins
  roster=players
 func model_for(k,_civ,_seat=-1):return seat_hero(0) if k=="president" else null
 func seat_hero(seat=-1):
  var id=int(roster[maxi(0,seat)].heroModel)
  for model in presidents:
   if int(model.heroModel)==id:return model
  return presidents[0]

func native_click(pt):
 var m=InputEventMouseMotion.new();m.position=pt;m.global_position=pt;root.push_input(m,true)
 for pressed in [true,false]:
  var e=InputEventMouseButton.new();e.position=pt;e.global_position=pt;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=pressed;root.push_input(e,true)

func settle():
 for i in 4:await process_frame

func select_site(g,site):
 select_(g,site)
 g.mouse=Vector2(-1,-1)

func select_identity(g,id):
 var modal=g.hero_choice_modal
 check(is_instance_valid(modal),"No actual existing replacement chooser")
 if not is_instance_valid(modal):return false
 check(modal.replacement and modal.rows.size()==95,"Replacement chooser changed original roster")
 check(Rect2(Vector2.ZERO,g.size).encloses(modal.panel.get_global_rect()),"Replacement panel clipped")
 modal.search.text=str(g.hero_choice_model(id).name);modal.search.text_changed.emit(modal.search.text)
 await settle()
 var index=modal.rows.find(id)
 check(index>=0 and not modal.list.is_item_disabled(index),"Available existing identity missing")
 if index<0:return false
 native_click(modal.list.get_global_position()+modal.list.get_item_rect(index).get_center())
 await settle()
 check(modal.picked==id and not modal.apply_button.disabled,"Real modal click failed to choose portrait")
 return true

func run():
 var g=make_game()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 g.ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);g.ui.mouse_filter=Control.MOUSE_FILTER_IGNORE
 var players=[{"civ":0,"heroModel":189},{"civ":1,"heroModel":190}]
 g.session={"init":true,"seat":0,"online":false,"watch":false,"invoker":true,"heroChoice":true,"localPlaytestRules":{"version":1,"heroChoice":true},"players":players,"stress":false,"popLimit":500}
 g.vis=RecruitArt.new(g.db,g.vis.textures,players)
 var draw=func():
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.actions()
  if g.deck.hover:g.deck.tooltip(g.deck.hover[2])
 g.hud.draw.connect(draw)
 for size_ in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(size_);g.size=size_
  for kind in ["hq","townCenter"]:
   var site=row(kind,10 if kind=="hq" else 20)
   site[17]=["worker","president","prophet"]
   select_site(g,site);g.state.locks={};g.sent.clear();await draw_(g)
   check(not action(g,"prophet").is_empty() and not action(g,"president").is_empty(),"Real native civic card lacks recruit: "+kind)
   if action(g,"prophet").is_empty() or action(g,"president").is_empty():continue
   await tooltip_check(g,"prophet")
   check("Cost:" in text_(g) and "Population:" in text_(g),"Prophet paid production quote missing")
   click(g,action(g,"prophet"));click(g,action(g,"prophet"))
   check(g.sent.size()==2 and g.sent.all(func(p):return p.data.kind=="train" and p.data.what=="prophet" and p.data.ids==[site[0]]),"Prophet native card did not route both explicit orders to "+kind)
   g.sent.clear();g.mouse=Vector2(-1,-1);await draw_(g)
   click(g,action(g,"president"));await settle()
   if not await select_identity(g,225):continue
   var modal=g.hero_choice_modal
   native_click(modal.cancel_button.get_global_rect().get_center());await settle()
   check(not is_instance_valid(g.hero_choice_modal) and g.sent.is_empty(),"Canceled civic chooser sent a paid order")
   click(g,action(g,"president"));await settle()
   if not await select_identity(g,225):continue
   modal=g.hero_choice_modal
   native_click(modal.apply_button.get_global_rect().get_center());await settle()
   check(g.sent.size()==1 and g.sent[0].data.kind=="train" and g.sent[0].data.what=="president" and g.sent[0].data.heroModel==225 and g.sent[0].data.ids==[site[0]],"Paid identity confirmation targeted wrong civic provider")
   check(g.hero_choice_current()==189,"UI choice replaced identity before authoritative receipt")
   g.sent.clear()
   # The stale selected card must not send after the provider disappears,
   # changes owner, becomes incomplete, or loses its offered action.
   for invalid in ["dead","foreign","incomplete","unoffered"]:
    var stale=site.duplicate(true)
    select_site(g,site);await draw_(g)
    click(g,action(g,"president"));await settle()
    if not await select_identity(g,225):continue
    if invalid=="dead":stale[7]=0
    elif invalid=="foreign":stale[2]=1
    elif invalid=="incomplete":stale[9]=10
    elif invalid=="unoffered":stale[17]=["worker"]
    g.units[site[0]]=stale
    modal=g.hero_choice_modal;native_click(modal.apply_button.get_global_rect().get_center());await settle()
    check(g.sent.is_empty(),"Stale "+invalid+" hero confirmation transmitted")
    g.deck.train("prophet",1)
    check(g.sent.is_empty(),"Stale "+invalid+" Prophet card transmitted")
   select_site(g,site);g.state.locks={"president":"You already have a hero or one in training."};await draw_(g)
   g.deck.train("president",1)
   check(g.sent.is_empty() and not is_instance_valid(g.hero_choice_modal),"Already-queued hero opened another chooser")
   g.state.locks={}
   g.state.hero={"status":"training","focus":site[0],"remaining":0}
   check(g.deck.focus_hero(false) and g.selected==[site[0]],"Replacement portrait did not locate exact civic queue")
  # Ordinary/old room only has the roster HQ hero; a stale local option
  # cannot create a new alternative provider without confirmed flags.
  g.session.heroChoice=false;g.session.localPlaytestRules={};g.session.invoker=false
  var old=row("townCenter",21);old[17]=["worker"]
  select_site(g,old);await draw_(g)
  check(action(g,"president").is_empty() and action(g,"prophet").is_empty(),"Legacy TC inferred a missing authoritative order")
  g.session.heroChoice=true;g.session.localPlaytestRules={"version":1,"heroChoice":true};g.session.invoker=true
  g.state.hero={"status":"lost","focus":20}
 g.hud.draw.disconnect(draw);g.queue_free();await process_frame
 if not failures:print("Pass: real native HQ and Town center production cards and paid choice packets at three viewport sizes, multiple Prophet clicks, existing replacement roster/cancel, stale live producer and queued hero guards, portrait locator and legacy offer isolation")
 quit(int(failures>0))

