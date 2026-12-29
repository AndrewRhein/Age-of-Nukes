extends SceneTree
const Pace=preload("res://gather_pace.gd")
const Presets=preload("res://match_presets.gd")
const Share=preload("res://setup_share.gd")

class Field extends "res://main.gd":
 var sent=[]
 var saved_profile=ConfigFile.new()
 var saved_presets=ConfigFile.new()
 func _ready():pass
 func _process(_dt):pass
 func save_profile():
  for k in profile:saved_profile.set_value("setup",k,profile[k])
 func save_match_presets():
  Presets.write(saved_presets,match_presets)
  return OK
 func send(packet):sent.append(packet.duplicate(true))
class Art:
 var base_palette=[]
 func _init():
  for _i in 12:base_palette.append(Color.WHITE)

var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1
func find(g,txt):
 for c in g.ui.get_children():
  if c is Button and (c.text==txt or txt=="Advanced" and c.text.begins_with("Advanced")):return c
 return null
func click(g,txt):
 var b=find(g,txt)
 check(b!=null,"Missing control "+txt)
 if b!=null:b.pressed.emit()
func choose(g,rate):
 var i=Pace.OPTIONS.find(rate)
 g.gather_pace_picker.select(i)
 g.gather_pace_picker.item_selected.emit(i)
func expansion_picker(g):
 for c in g.ui.get_children():
  if c is OptionButton and c.item_count==2 and c.get_item_text(1)=="Expanded (all seats)":return c
 return null
func expand(g,on):
 var control=expansion_picker(g)
 check(control!=null,"Missing expanded Powerbook picker")
 if control!=null:
  control.select(1 if on else 0)
  control.item_selected.emit(1 if on else 0)
func select_player(g,i):
 click(g,"Player settings")
 g.handicap_picker.select(i)
 g.handicap_picker.item_selected.emit(i)
 click(g,"Match-wide settings")
func _init():run.call_deferred()

func run():
 for value in [null,0,49,75,201,150.5,"200",{},true]:
  check(Pace.normalized(value)==100,"Invalid pace did not default")
 check(Pace.normalized(150.0)==150 and Pace.normalized(200)==200,"Whole shared JSON and native values accepted")
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600)
 g.db={"maps":["Coast","Heartland","Team Islands"],"nations":[["A"],["B"],["Custom C"]],"doctrines":[{"title":"A","text":[]},{"title":"B","text":[]},{"title":"C","text":[]}]}
 g.vis=Art.new()
 g.profile=g.DEFAULTS.duplicate(true)
 g.profile.name="Local commander"
 g.profile.count=12
 g.profile.map_seed="0"
 g.profile.seatResources={"0":25,"11":400}
 g.profile.aiTargets={"1":100,"11":500}
 # A combined candidate may also include the independent starting
 # workforce extension; neither setting should erase that schema.
 var has_workforce=g.DEFAULTS.has("seatWorkers")
 if has_workforce:g.profile.seatWorkers={"0":3,"11":12}
 g.setup_ui();click(g,"Advanced")
 check(g.page=="handicaps" and g.handicap_picker.item_count==12,"Player tab opens with twelve seats")
 click(g,"Match-wide settings")
 check(g.gather_pace_picker.selected==1,"Default worker gathering matches old labor")
 for c in g.ui.get_children():
  check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(c.position,c.size)),"Advanced setting outside narrow window")
  if c is Label and c.text in ["Worker gathering pace","All seats"]:
   var f=c.get_theme_font("font")
   check(f.get_string_size(c.text,HORIZONTAL_ALIGNMENT_LEFT,-1,c.get_theme_font_size("font_size")).x<=c.size.x,"Pace label clipped")
 check(g.gather_pace_picker.item_count==4 and "Food, Timber and Steel" in g.gather_pace_picker.tooltip_text,"Pace choices or labor-only explanation missing")
 expand(g,true)
 check(g.expanded_powerbook_draft and not g.profile.expandedPowerbook,"Expansion edit must stay draft")
 choose(g,200)
 check(g.gather_pace_draft==200 and g.profile.gatherPace==100,"Pace edit must stay a draft")
 select_player(g,11)
 check(g.gather_pace_picker.selected==3 and g.gather_pace_draft==200,"Match-wide pace must survive seat change")
 click(g,"Cancel")
 check(g.profile.gatherPace==100 and not g.profile.expandedPowerbook,"Cancel retained unsaved match options")
 g.setup_ui();click(g,"Advanced");click(g,"Match-wide settings")
 choose(g,150)
 expand(g,true)
 click(g,"Save settings")
 check(g.profile.expandedPowerbook and g.saved_profile.get_value("setup","expandedPowerbook"),"Save did not persist expansion")
 check(g.profile.gatherPace==150 and g.saved_profile.get_value("setup","gatherPace")==150,"Explicit Save persisted pace")
 check(g.profile.seatResources=={"0":25,"11":400} and g.profile.aiTargets=={"1":100,"11":500},"Pace modified independent seat settings")
 var captured=Presets.capture(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(captured.gatherPace==150 and captured.expandedPowerbook,"Preset did not capture match options")
 if has_workforce:check(captured.seatWorkers=={"0":3,"11":12},"Pace preset lost workforce extension")
 captured.erase("gatherPace")
 check(Presets.restore(captured,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).settings.gatherPace==100,"Legacy preset didn't inherit Normal")
 g.preset_save(0,"Fast city")
 check(g.saved_presets.get_value("presets","slots")[0].setup.gatherPace==150,"Actual saved preset lacks pace")
 g.profile.gatherPace=50
 g.preset_load(0)
 check(g.profile.gatherPace==150 and g.profile.map_seed=="0","Actual load didn't restore pace/seed")
 var code=Share.export_code(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 var decoded=Share.decode(code,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(decoded.ok and decoded.settings.gatherPace==150 and decoded.settings.seatResources==g.profile.seatResources and decoded.settings.aiTargets==g.profile.aiTargets,"Share did not preserve pace, resources and AI targets")
 if has_workforce:check(decoded.settings.seatWorkers=={"0":3,"11":12},"Pace share lost workforce extension")
 for invalid in [49,75,201,150.5,"200",true,null,{}]:
  var altered=JSON.parse_string(code);altered.setup.gatherPace=invalid
  check(not Share.decode(JSON.stringify(altered),g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).ok,"Reject invalid share pace "+str(invalid))
 var legacy=JSON.parse_string(code);legacy.setup.erase("gatherPace")
 check(Share.decode(JSON.stringify(legacy),g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).settings.gatherPace==100,"Legacy share uses Normal")
 var standard=g.profile.duplicate(true);standard.gatherPace=100
 var standard_code=Share.export_code(standard,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(not JSON.parse_string(standard_code).setup.has("gatherPace"),"Ordinary share must omit optional pace field")
 g.profile.gatherPace=50
 g.watching=true;g.setup_ui();click(g,"Presets & share");click(g,"Share setup…")
 g.set_share_text(code);click(g,"Validate code")
 check("Worker gathering 150%" in g.share_notice and g.profile.gatherPace==50,"Validation did not preview rate without mutation")
 click(g,"Apply setup")
 check(g.profile.gatherPace==150 and g.profile.map_seed=="0" and g.profile.name=="Local commander","Actual share apply didn't restore local rules or preserve identity")
 g.start_setup()
 check(g.sent.back().expandedPowerbook and g.sent.back().watch and g.sent.back().gatherPace==150 and g.sent.back().seed==0 and g.sent.back().handicaps[11]==400 and g.sent.back().aiTargets[11]==500,"Watch packet lost pace, seed or seat settings")
 if has_workforce:check(g.sent.back().seatWorkers[0]==3 and g.sent.back().seatWorkers[11]==12,"Pace launch lost workforce extension")
 g.watching=false;g.setup_ui();g.start_setup()
 check(g.sent.back().expandedPowerbook and not g.sent.back().has("watch") and g.sent.back().gatherPace==150 and g.sent.back().handicaps[0]==25,"Solo packet lost pace")
 var online=g.profile.duplicate(true);online.cheats=false
 check(not g.room_options(online).has("gatherPace") and not g.room_options(online).has("expandedPowerbook"),"Local options leaked into network room")
 for mode in [2,3,4,6]:
  g.profile.mode=mode;g.setup_ui()
  check(find(g,"Advanced")==null,"Fixed mode exposed pace editor")
  g.start_setup()
  check(not g.sent.back().has("gatherPace") and not g.sent.back().has("expandedPowerbook"),"Fixed launch included modified match options")
 g.profile.mode=0;g.setup_ui();click(g,"Advanced")
 click(g,"Reset player")
 check(g.gather_pace_draft==150,"Reset player must not reset shared pace")
 click(g,"Reset all")
 check(not g.expanded_powerbook_draft and g.profile.expandedPowerbook,"Reset all must restore expansion only in draft")
 check(g.gather_pace_draft==100 and g.profile.gatherPace==150,"Reset all must restore pace only in draft")
 click(g,"Save settings")
 g.start_setup()
 check(not g.sent.back().has("gatherPace") and not g.sent.back().has("expandedPowerbook"),"Normal launch packet must omit optional field")
 g.page="lobby"
 check(not g.local_handicap_control(),"Multiplayer exposes local pace editor")
 g.queue_free()
 await process_frame
 if not failures:print("Pass: global worker gathering pace, 12-seat 1024×600 draft, explicit save, validated legacy/preset/share, seed/handicap/AI compatibility, fixed/online isolation")
 quit(int(failures>0))
