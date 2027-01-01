extends SceneTree
# Native interface and actual existing catalogue/portrait crops. The bridge
# identity test independently exercises real local protocol and paid queue.
const Deck=preload("res://command.gd")
class Art:
 var base_palette=[]
 var textures={}
 var presidents=[]
 var roster=[]
 func _init(db):
  for color in db.colors:base_palette.append(Color(color))
  presidents=db.catalog.president.skins
class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func save_profile():pass
 func request_preview():pass
 func send(p):sent.append(p.duplicate(true))
 func refresh():pass
var failures=0
var layouts=[]
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func settle():
 for i in 4:await process_frame
func click(pt):
 var m=InputEventMouseMotion.new();m.position=pt;m.global_position=pt;root.push_input(m,true)
 for pressed in [true,false]:
  var e=InputEventMouseButton.new();e.position=pt;e.global_position=pt;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=pressed;root.push_input(e,true)
func key(code):
 for pressed in [true,false]:
  var e=InputEventKey.new();e.keycode=code;e.physical_keycode=code;e.pressed=pressed;root.push_input(e,true)
func button(g,caption):
 for n in g.ui.get_children():
  if n is Button and n.text==caption:return n
 return null
func pick(m,id):
 var name=str(m.g.hero_choice_model(id).name)
 m.search.text=name;m.search.text_changed.emit(name)
 await settle()
 var index=m.rows.find(id)
 check(index>=0 and not m.list.is_item_disabled(index),"Expected available source row")
 if index<0:return
 var local=m.list.get_item_rect(index).get_center()
 check(m.list.get_item_at_position(local,true)==index,"Native geometry does not identify selected row")
 click(m.list.get_global_position()+local)
 m.list.grab_focus()
 await settle()
 check(m.picked==id and not m.apply_button.disabled,"Actual selection has no enabled confirmation")
 check(m.portrait.texture is AtlasTexture and m.portrait.texture.region.size==Vector2(96,96),"Existing portrait crop not loaded")
func bounds(m,viewport):
 var r=Rect2(Vector2.ZERO,viewport)
 check(r.encloses(m.panel.get_global_rect()),"Modal clipped at "+str(viewport))
 for n in [m.search,m.list,m.portrait,m.identity,m.availability,m.apply_button,m.cancel_button]:
  check(m.panel.get_global_rect().encloses(n.get_global_rect()),"Clipped control "+str(n)+" at "+str(viewport))
 check(m.list.get_global_rect().end.x<=m.portrait.get_global_rect().position.x,"List/detail overlap")
func rect(n):
 var r=n.get_global_rect()
 return [r.position.x,r.position.y,r.size.x,r.size.y]
func measure(m,kind):
 var rows=[]
 for i in m.rows.size():
  var r=m.list.get_item_rect(i)
  var position=m.list.get_global_position()+r.position
  rows.append({"id":m.rows[i],"text":m.list.get_item_text(i),"rect":[position.x,position.y,r.size.x,r.size.y],"disabled":m.list.is_item_disabled(i),"selected":m.list.is_selected(i)})
 layouts.append({"kind":kind,"panel":rect(m.panel),"search":rect(m.search),"list":rect(m.list),"portrait":rect(m.portrait),"identity_rect":rect(m.identity),"availability_rect":rect(m.availability),"identity":m.identity.text,"availability":m.availability.text,"apply":rect(m.apply_button),"apply_text":m.apply_button.text,"cancel":rect(m.cancel_button),"picked":m.picked,"rows":rows})
func rules_button(g):
 for n in g.ui.get_children():
  if n is Button and n.text.begins_with("Playtest rules"):return n
 return null
func open_rules(g):
 var entry=rules_button(g)
 check(is_instance_valid(entry),"Standard Solo playtest rules entry missing")
 if not entry:return null
 click(entry.get_global_rect().get_center());await settle()
 check(is_instance_valid(g.local_playtest_panel),"Click did not open actual local rules panel")
 return g.local_playtest_panel
func rules_bounds(panel,viewport):
 check(Rect2(Vector2.ZERO,viewport).encloses(panel.panel.get_global_rect()),"Local rules panel clipped at "+str(viewport)+" rect "+str(panel.panel.get_global_rect())+" min "+str(panel.panel.get_combined_minimum_size())+" actual "+str(panel.get_viewport().get_visible_rect()))
 for n in panel.checks.values()+panel.match_checks.values()+[panel.enable_button,panel.reset_button,panel.cancel_button,panel.apply_button]:
  check(panel.panel.get_global_rect().encloses(n.get_global_rect()),"Local rules control clipped at "+str(viewport))
func setup(g):
 g.page="setup";g.watching=false;g.lobby={};g.profile.mode=0;g.profile.map_seed="724";g.setup_ui()
func fixture(g,own_id,other_id):
 g.close_hero_choice();g.page="game";g.clear()
 g.session={"init":true,"heroChoice":true,"localPlaytestRules":{"version":1,"heroChoice":true},"online":false,"watch":false,"seat":0,"players":[{"civ":0,"heroModel":own_id},{"civ":1,"heroModel":other_id}],"popLimit":200}
 g.vis.roster=g.session.players
 g.state={"stock":[10000,10000,10000,10000,10000],"used":10,"pending":0,"cap":50,"locks":{},"era":0,"dead":false,"win":-1,"tick":7}
 var hq=[2,"hq",0,20.,20.,0.,0.,500,500,0,0.,0,false,false,0,"idle",-1,["president"],[]]
 g.units={2:hq};g.selected=[2]
 g.deck.producers=[hq]
 g.sent.clear()
func _init():run.call_deferred()
func run():
 var g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g);g.ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);g.ui.mouse_filter=Control.MOUSE_FILTER_IGNORE
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.vis=Art.new(g.db)
 g.profile=g.DEFAULTS.duplicate(true);g.profile.count=12;g.sound=false
 g.deck=Deck.new(g)
 check(g.vis.presidents.size()==37,"Existing gallery must contain exactly 37")
 var stable={}
 for m in g.vis.presidents:
  stable[int(m.heroModel)]=m.name
 check(stable.size()==37,"Model IDs are unique across gallery")
 var own_id=189;var other_id=190;var chosen_id=225
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(viewport);root.content_scale_size=Vector2i(viewport);g.size=viewport
  g.reset_local_playtest_rules();setup(g);await settle()
  var defaults={"heroChoice":true,"finiteFarms":true,"unifiedRoads":true}
  check(g.local_playtest_rules==defaults and button(g,"Choose hero")!=null and not g.starting_hero_confirmed,"Fresh Standard Solo did not select exactly the three requested rules")
  var default_profile=g.profile.duplicate(true)
  var default_panel=await open_rules(g)
  if not is_instance_valid(default_panel):continue
  rules_bounds(default_panel,viewport)
  for k in default_panel.checks:check(default_panel.checks[k].button_pressed==defaults.has(k),"Incorrect default checkbox "+k)
  check(default_panel.match_checks.size()==3 and default_panel.match_checks.values().all(func(n):return not n.button_pressed),"Magic and wildlife should be enabled, and mud off, by default")
  click(default_panel.match_checks.disableMagic.get_global_rect().get_center());await settle()
  click(default_panel.match_checks.disableWildlife.get_global_rect().get_center());await settle()
  click(default_panel.reset_button.get_global_rect().get_center());await settle()
  click(default_panel.cancel_button.get_global_rect().get_center());await settle()
  check(g.local_playtest_rules==defaults and g.local_match_options.is_empty() and g.sent.is_empty(),"Cancel committed a temporary Legacy draft")
  default_panel=await open_rules(g)
  if not default_panel:continue
  click(default_panel.reset_button.get_global_rect().get_center());await settle()
  click(default_panel.apply_button.get_global_rect().get_center());await settle()
  g.setup_ui();await settle()
  check(g.local_playtest_rules.is_empty() and button(g,"Choose hero")==null,"Explicit Legacy choice was reseeded on redraw")
  click(button(g,"Start Game").get_global_rect().get_center());await settle()
  check(g.sent.size()==1 and not g.sent[0].has("localPlaytestRules") and not is_instance_valid(g.hero_choice_modal),"Legacy Start was intercepted or transmitted default flags")
  g.sent.clear();setup(g);await settle()
  check(g.local_playtest_rules==defaults,"Fresh setup after a Legacy launch did not reset to Standard defaults")
  # Real Start offers a hero, rather than silently starting with Random.
  click(button(g,"Start Game").get_global_rect().get_center());await settle()
  var start_modal=g.hero_choice_modal
  check(is_instance_valid(start_modal) and g.sent.is_empty(),"Start skipped the chooser or launched prematurely")
  if not is_instance_valid(start_modal):continue
  bounds(start_modal,viewport)
  check(start_modal.launch and start_modal.picked==-1 and start_modal.apply_button.text=="Start with this hero","Start chooser did not offer Random and direct start")
  click(start_modal.cancel_button.get_global_rect().get_center());await settle()
  check(g.page=="setup" and not is_instance_valid(g.hero_choice_modal) and not g.starting_hero_confirmed and g.local_playtest_rules==defaults and g.sent.is_empty(),"Cancel Start did not preserve the setup")
  click(button(g,"Start Game").get_global_rect().get_center());await settle()
  start_modal=g.hero_choice_modal
  await pick(start_modal,chosen_id)
  click(start_modal.apply_button.get_global_rect().get_center());await settle()
  var actual=g.sent[0] if g.sent.size()==1 else {}
  check(actual.get("localPlaytestRules",{})=={"version":1,"heroChoice":true,"startingHero":chosen_id,"finiteFarms":true,"unifiedRoads":true} and g.page=="loading" and not is_instance_valid(g.hero_choice_modal),"Default Start confirmation did not launch the exact chosen three-rule packet")
  check(g.profile==default_profile and g.local_playtest_rules.is_empty() and not g.starting_hero_confirmed,"Start persisted temporary rules or the chosen identity")
  var packet_path=OS.get_environment("AON_LOCAL_DEFAULT_PACKET")
  if viewport.x==1024 and not packet_path.is_empty() and not actual.is_empty():
   var f=FileAccess.open(packet_path,FileAccess.WRITE)
   if f:f.store_string(JSON.stringify(actual));f.close()
  g.sent.clear();setup(g);await settle()
  click(button(g,"Start Game").get_global_rect().get_center());await settle()
  start_modal=g.hero_choice_modal
  check(is_instance_valid(start_modal) and start_modal.picked==-1,"New match inherited prior identity")
  if not is_instance_valid(start_modal):continue
  click(start_modal.apply_button.get_global_rect().get_center());await settle()
  check(g.sent.size()==1 and g.sent[0].get("localPlaytestRules",{})=={"version":1,"heroChoice":true,"finiteFarms":true,"unifiedRoads":true},"Random did not launch the exact default packet")
  g.sent.clear()
  # Actual native setup launch with both opt-outs; the existing hero chooser
  # stays present, and the opt-outs are temporary, not profile options.
  setup(g);await settle()
  var match_panel=await open_rules(g)
  if not is_instance_valid(match_panel):continue
  click(match_panel.match_checks.disableMagic.get_global_rect().get_center());await settle()
  click(match_panel.match_checks.disableWildlife.get_global_rect().get_center());await settle()
  click(match_panel.apply_button.get_global_rect().get_center());await settle()
  check(g.local_match_options=={"disableMagic":true,"disableWildlife":true} and g.sent.is_empty(),"Match options did not apply locally")
  click(button(g,"Start Game").get_global_rect().get_center());await settle()
  check(is_instance_valid(g.hero_choice_modal),"Magic off removed hero selection")
  if not is_instance_valid(g.hero_choice_modal):continue
  click(g.hero_choice_modal.apply_button.get_global_rect().get_center());await settle()
  check(g.sent.size()==1 and g.sent[0].get("matchOptions",{})=={"version":1,"disableMagic":true,"disableWildlife":true} and g.sent[0].localPlaytestRules.heroChoice,"Exact native opt-out launch packet missing hero or rules")
  check(g.local_match_options.is_empty(),"New options leaked into the next setup")
  g.sent.clear()
  # Retain the existing all-five, isolated single-rule, and cancellation tests.
  g.reset_local_playtest_rules(true);setup(g);await settle()
  check(button(g,"Choose hero")==null and g.local_playtest_rules.is_empty(),"Legacy setup exposed hero chooser without explicit choice")
  var original_profile=g.profile.duplicate(true)
  var rules=await open_rules(g)
  if rules==null:continue
  rules_bounds(rules,viewport)
  check(rules.checks.size()==5 and rules.checks.has("governmentCenters") and rules.checks.values().all(func(n):return not n.button_pressed),"Legacy rules did not begin unchecked")
  click(rules.enable_button.get_global_rect().get_center());await settle()
  check(rules.checks.values().all(func(n):return n.button_pressed),"Enable new rules did not select all five")
  click(rules.cancel_button.get_global_rect().get_center());await settle()
  check(g.local_playtest_rules.is_empty() and g.sent.is_empty(),"Cancel changed the current match rules or sent a command")
  rules=await open_rules(g)
  if not rules:continue
  click(rules.enable_button.get_global_rect().get_center());await settle()
  click(rules.apply_button.get_global_rect().get_center());await settle()
  check(g.local_playtest_rules.size()==5 and g.profile==original_profile and g.sent.is_empty(),"Apply leaked into profile or sent a premature packet")
  var entry=button(g,"Choose hero")
  check(is_instance_valid(entry),"Actual Standard Solo entry is not visible")
  if not entry:continue
  click(entry.get_global_rect().get_center());await settle()
  var modal=g.hero_choice_modal
  check(is_instance_valid(modal),"Click did not open native chooser")
  if not is_instance_valid(modal):continue
  bounds(modal,viewport)
  check(modal.rows.size()==96 and modal.rows[0]==-1 and modal.picked==-1,"Random, 37 modelled heroes, 48 portrait leaders and 10 invented heroes")
  for at in range(1,modal.rows.size()):
   check(modal.list.get_item_icon(at) is AtlasTexture,"Gallery row missing actual portrait")
  if viewport.x==1024:
   var at=modal.rows.find(own_id)
   modal.list.select(at);modal.list.item_selected.emit(at);await settle()
   measure(modal,"Starting hero")
  modal.search.grab_focus();key(KEY_TAB);await settle()
  check(root.gui_get_focus_owner()==modal.list,"Native Tab did not reach the roster")
  await pick(modal,chosen_id)
  key(KEY_ESCAPE);await settle()
  check(not is_instance_valid(g.hero_choice_modal) and g.starting_hero_choice==-1 and g.sent.is_empty(),"Escape changed selection or sent data")
  check(root.gui_get_focus_owner()==button(g,"Choose hero"),"Cancel did not restore native entry focus")
  entry=button(g,"Choose hero");click(entry.get_global_rect().get_center());await settle()
  modal=g.hero_choice_modal;await pick(modal,chosen_id)
  click(modal.apply_button.get_global_rect().get_center());await settle()
  check(g.starting_hero_choice==chosen_id and g.starting_hero_confirmed and g.sent.is_empty(),"Selection committed prematurely to engine")
  click(button(g,"Start Game").get_global_rect().get_center());await settle()
  check(not is_instance_valid(g.hero_choice_modal),"Start unnecessarily asked for an already confirmed hero")
  var wire=g.sent[0].get("localPlaytestRules",{}) if g.sent.size()==1 else {}
  check(wire=={"version":1,"heroChoice":true,"startingHero":chosen_id,"finiteFarms":true,"unifiedRoads":true,"civilianPlanner":true,"governmentCenters":true},"Actual local start did not carry all five selected rules and exact identity")
  check(not g.sent[0].has("heroChoice") and not g.sent[0].has("unifiedRoads") and not g.sent[0].has("governmentCenters") and g.local_playtest_rules.is_empty(),"Raw flags leaked or next setup inherited draft")
  g.sent.clear()
  # The new local-only progression choice is independently selectable;
  # it must not infer the older planner or hero settings.
  setup(g);await settle()
  rules=await open_rules(g)
  if rules:
   click(rules.reset_button.get_global_rect().get_center());await settle()
   click(rules.checks.governmentCenters.get_global_rect().get_center());await settle()
   click(rules.apply_button.get_global_rect().get_center());await settle()
  g.play(false,false)
  check(g.sent.size()==1 and g.sent[0].get("localPlaytestRules",{})=={"version":1,"governmentCenters":true},"Era-center choice leaked another rule or raw flag")
  g.sent.clear()
  g.starting_hero_choice=-1;setup(g);await settle()
  rules=await open_rules(g)
  if rules:
   click(rules.reset_button.get_global_rect().get_center());await settle()
   click(rules.checks.heroChoice.get_global_rect().get_center());await settle()
   click(rules.apply_button.get_global_rect().get_center());await settle()
  g.play(false,false)
  check(g.sent.size()==1 and g.sent[0].get("localPlaytestRules",{})=={"version":1,"heroChoice":true},"Random must omit identity and unrelated rules")
  fixture(g,own_id,other_id)
  g.deck.train("president",1);await settle();modal=g.hero_choice_modal
  check(is_instance_valid(modal),"Existing recruit action did not open same chooser")
  if not is_instance_valid(modal):continue
  bounds(modal,viewport)
  check(modal.rows.size()==95 and modal.picked==own_id,"Replacement initially shows existing identity")
  var unavailable=modal.rows.find(other_id)
  check(unavailable>=0 and modal.list.is_item_disabled(unavailable),"Another player's assigned identity was selectable")
  if viewport.x==1024:measure(modal,"Replacement hero")
  click(modal.cancel_button.get_global_rect().get_center());await settle()
  check(g.sent.is_empty(),"Cancel transmitted a recruitment command")
  g.deck.train("president",1);await settle();modal=g.hero_choice_modal;await pick(modal,chosen_id)
  click(modal.apply_button.get_global_rect().get_center());await settle()
  check(g.sent.size()==1 and g.sent[0].data.kind=="train" and g.sent[0].data.what=="president" and g.sent[0].data.heroModel==chosen_id and g.sent[0].data.ids==[2],"Existing actual HQ recruit packet did not carry selected identity")
  check(g.hero_choice_current()==own_id,"Unconfirmed replacement changed public portrait")
  g.update_hero_choice({"heroChoiceModel":other_id})
  check(g.hero_choice_current()==own_id,"Assigned other identity accepted from malformed packet")
  g.update_hero_choice({"heroChoiceModel":chosen_id})
  check(g.hero_choice_current()==chosen_id and g.vis.roster[0].heroModel==chosen_id,"Confirmed own replacement identity not reflected")
  fixture(g,own_id,other_id)
  g.deck.train("president",1);await settle();modal=g.hero_choice_modal;await pick(modal,chosen_id)
  g.selected=[]
  click(modal.apply_button.get_global_rect().get_center());await settle()
  check(g.sent.is_empty(),"Stale HQ selection transmitted a recruit packet")
  fixture(g,own_id,other_id);g.session.online=true
  g.open_hero_choice(true);check(not is_instance_valid(g.hero_choice_modal),"Online host/guest must not expose prototype")
  g.session.online=false;g.session.watch=true
  g.open_hero_choice(true);check(not is_instance_valid(g.hero_choice_modal),"Watch must not expose prototype")
  g.session.watch=false;g.session.scenarioHash="fixture"
  g.open_hero_choice(true);check(not is_instance_valid(g.hero_choice_modal),"Scenario identity must not expose prototype")
  g.session.erase("scenarioHash");g.session.erase("localPlaytestRules")
  g.open_hero_choice(true);check(not is_instance_valid(g.hero_choice_modal),"Raw old hero flag must not expose choice")
  g.session.localPlaytestRules={"version":2,"heroChoice":true}
  g.open_hero_choice(true);check(not is_instance_valid(g.hero_choice_modal),"Wrong local rules version exposed choice")
  g.session.localPlaytestRules={"version":1,"heroChoice":"yes"}
  g.open_hero_choice(true);check(not is_instance_valid(g.hero_choice_modal),"Malformed local rules flag exposed choice")
  g.session.erase("heroChoice");g.session.erase("localPlaytestRules")
  g.open_hero_choice(true);check(not is_instance_valid(g.hero_choice_modal),"Legacy save must not expose choice")
  setup(g);g.watching=true;g.setup_ui();await settle()
  check(button(g,"Choose hero")==null and rules_button(g)==null,"Watch setup unexpectedly shows local rules")
  setup(g);g.profile.mode=1;g.setup_ui();await settle()
  check(button(g,"Choose hero")==null and rules_button(g)==null and g.local_playtest_packet().is_empty(),"Nonstandard setup unexpectedly shows local rules")
  g.profile.mode=0;g.setup_ui();await settle()
  check(g.local_playtest_rules==defaults and not g.starting_hero_confirmed,"Returning to eligible Standard did not start a fresh default draft")
  g.sent.clear()
 # Obsolete process flags cannot activate user rules. Loading an old preset
 # must likewise discard a prior explicit setup draft, not inherit it.
 OS.set_environment("AON_HERO_CHOICE_PROTOTYPE","1")
 OS.set_environment("AON_QA_FINITE_FARMS","wait")
 OS.set_environment("AON_UNIFIED_ROADS_QA","1")
 setup(g);await settle()
 var legacy_setup=g.MatchPresets.capture(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 g.match_presets[0]={"name":"Legacy fixture","setup":legacy_setup}
 g.apply_local_playtest_rules({"heroChoice":true,"finiteFarms":true,"unifiedRoads":true,"civilianPlanner":true})
 g.preset_load(0);await settle()
 check(button(g,"Choose hero")==null and g.local_playtest_rules.is_empty(),"Old preset inherited explicit local rules")
 g.play(false,false)
 check(g.sent.size()==1 and not g.sent[0].has("localPlaytestRules") and not g.sent[0].has("heroChoice"),"Legacy default or obsolete QA flag transmitted new fields")
 var layout_path=OS.get_environment("AON_HERO_LAYOUT_FILE")
 if layout_path!="":
  var file=FileAccess.open(layout_path,FileAccess.WRITE);file.store_string(JSON.stringify(layouts))
 g.free()
 if not failures:print("Pass: actual native three-rule Standard defaults, Start/Cancel/Random/Legacy and five-rule local setup, Enable/Apply/Cancel, individual choice, legacy preset/reset isolation, shared 95-identity chooser, exact start and paid replacement, three viewports and default/Watch/online/scenario isolation")
 quit(1 if failures else 0)
