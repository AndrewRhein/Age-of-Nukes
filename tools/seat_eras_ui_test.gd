extends SceneTree
const E=preload("res://seat_eras.gd")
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
func choose(g,era):
 var idx=E.OPTIONS.find(era)
 g.seat_era_picker.select(idx)
 g.seat_era_picker.item_selected.emit(idx)
func select_player(g,i):
 g.handicap_picker.select(i)
 g.handicap_picker.item_selected.emit(i)
func _init():run.call_deferred()

func run():
 for value in [null,-2,4,1.5,"0",true,{}]:
  check(E.era(value)==E.INHERIT,"Invalid choice did not inherit")
 check(E.normalized({"0":0,"1":3,"2":-1,"11":2.0,"12":3,"01":1})=={"0":0,"1":3,"11":2},"Color-key normalization lost valid zero or accepted invalid key")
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
 g.profile.era=2
 g.profile.victory=2
 g.profile.minutes=3
 g.profile.map_seed="0"
 g.profile.seatResources={"0":25,"11":400}
 g.profile.aiTargets={"1":100,"11":500}
 g.profile.gatherPace=150
 # Integration may add independent color-key workforce settings.
 var workforce=g.DEFAULTS.has("seatWorkers")
 if workforce:g.profile.seatWorkers={"0":3,"11":12}
 g.setup_ui();click(g,"Advanced")
 check(g.page=="handicaps" and g.handicap_picker.item_count==12,"Actual twelve-seat local settings missing")
 check(g.seat_era_picker.item_count==5 and g.seat_era_picker.selected==0 and not g.seat_era_picker.disabled,"Initial starting epoch not Inherit")
 check("Inherits Modern Day" in g.seat_era_feedback.text and "no extra starting resources" in g.seat_era_picker.tooltip_text,"Current inheritance or scope hidden")
 for c in g.ui.get_children():
  check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(c.position,c.size)),"Advanced setting outside 1024x600: "+str(c))
  if c is Label and (c.text=="Starting epoch" or c==g.seat_era_feedback):
   var font=c.get_theme_font("font")
   check(font.get_string_size(c.text,HORIZONTAL_ALIGNMENT_LEFT,-1,c.get_theme_font_size("font_size")).x<=c.size.x,"Epoch label clipped")
 choose(g,0)
 check(g.seat_era_draft=={"0":0} and g.profile.seatEras.is_empty(),"Explicit 1970s must remain draft")
 check("Starts in 1970s" in g.seat_era_feedback.text,"Explicit early era not displayed")
 select_player(g,11);choose(g,3)
 check(g.seat_era_draft=={"0":0,"11":3},"Last seat did not retain independent choice")
 select_player(g,0)
 check(g.seat_era_picker.selected==1,"Returning to first seat lost explicit zero")
 click(g,"Cancel")
 check(g.profile.seatEras.is_empty(),"Cancel persisted epoch")
 g.setup_ui();click(g,"Advanced");choose(g,0)
 select_player(g,11);choose(g,3)
 click(g,"Save settings")
 check(g.profile.seatEras=={"0":0,"11":3} and g.saved_profile.get_value("setup","seatEras")==g.profile.seatEras,"Explicit Save did not persist choices")
 check(g.profile.seatResources=={"0":25,"11":400} and g.profile.aiTargets=={"1":100,"11":500} and g.profile.gatherPace==150,"Era edits changed independent settings")
 if workforce:check(g.profile.seatWorkers=={"0":3,"11":12},"Era edits lost workforce settings")
 # Swap the first/last seat colors, not their player-specific choices.
 g.set_color(11,0)
 check(g.profile.seatEras=={"11":0,"0":3} and E.ordered(g.profile.seatEras,g.profile.seats)==[0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3],"Color swap lost per-seat identity")
 g.set_color(0,0)
 g.profile.era=1
 var captured=Presets.capture(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(captured.seatEras==g.profile.seatEras and captured.era==1 and captured.minutes==3 and captured.map_seed=="0","Preset neglected epoch choices or global rules")
 if workforce:check(captured.seatWorkers==g.profile.seatWorkers,"Epoch preset lost workforce")
 var legacy_preset=captured.duplicate(true);legacy_preset.erase("seatEras")
 check(Presets.restore(legacy_preset,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).settings.seatEras.is_empty(),"Legacy preset must inherit")
 g.preset_save(0,"Asymmetric scenario")
 check(g.saved_presets.get_value("presets","slots")[0].setup.seatEras=={"0":0,"11":3},"Actual saved preset lacks seat epochs")
 g.profile.seatEras={"1":2}
 g.preset_load(0)
 check(g.profile.seatEras=={"0":0,"11":3} and g.profile.era==1,"Actual preset load failed")
 var code=Share.export_code(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 var decoded=Share.decode(code,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(decoded.ok and decoded.settings.seatEras==g.profile.seatEras and decoded.settings.era==1 and decoded.settings.minutes==3 and decoded.settings.gatherPace==150 and decoded.settings.seatResources==g.profile.seatResources and decoded.settings.aiTargets==g.profile.aiTargets,"Strict share lost independent settings")
 if workforce:check(decoded.settings.seatWorkers==g.profile.seatWorkers,"Epoch share lost workforce")
 for invalid in [null,[],true,{"0":4},{"0":-2},{"0":1.5},{"0":"2"},{"01":1},{"12":1},{"-1":0}]:
  var altered=JSON.parse_string(code);altered.setup.seatEras=invalid
  check(not Share.decode(JSON.stringify(altered),g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).ok,"Rejected invalid epoch share "+str(invalid))
 var older_defaults=g.DEFAULTS.duplicate(true);older_defaults.erase("seatEras")
 check(not Share.decode(code,older_defaults,g.preset_limits(),g.preset_nations(),g.db.maps).ok,"Unsupported client silently lost asymmetric settings")
 var legacy=JSON.parse_string(code);legacy.setup.erase("seatEras")
 check(Share.decode(JSON.stringify(legacy),g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).settings.seatEras.is_empty(),"Legacy share does not inherit global")
 var plain=g.profile.duplicate(true);plain.seatEras={}
 var plain_code=Share.export_code(plain,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(not JSON.parse_string(plain_code).setup.has("seatEras"),"Normal share did not omit optional extension")
 # A valid explicit inherit may be normalized out, but zero is distinct.
 legacy.setup.seatEras={"0":-1,"11":0}
 check(Share.decode(JSON.stringify(legacy),g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).settings.seatEras=={"11":0},"Share inheritance and explicit zero confused")
 g.profile.seatEras={"5":2}
 g.watching=true;g.setup_ui();click(g,"Presets & share");click(g,"Share setup…")
 g.set_share_text(code);click(g,"Validate code")
 check("2 era overrides" in g.share_notice and g.profile.seatEras=={"5":2},"Validation did not preview without mutation")
 click(g,"Apply setup")
 check(g.profile.seatEras=={"0":0,"11":3} and g.profile.name=="Local commander","Actual Apply lost epochs or changed identity")
 g.start_setup()
 var packet=g.sent.back()
 check(packet.watch and packet.seatEras==[0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3] and packet.era==1 and packet.seed==0 and packet.minutes==60 and packet.handicaps[11]==400 and packet.aiTargets[11]==500 and packet.gatherPace==150,"Watch launch lost era or combined rules")
 if workforce:check(packet.seatWorkers[0]==3 and packet.seatWorkers[11]==12,"Watch launch lost workforce")
 g.watching=false;g.setup_ui();g.start_setup()
 check(not g.sent.back().has("watch") and g.sent.back().seatEras==packet.seatEras,"Solo launch lost era")
 # Inactive saved seats are not included in a match but survive the preset.
 g.profile.count=2;g.profile.seatEras={"11":3};g.setup_ui();g.start_setup()
 check(not g.sent.back().has("seatEras") and g.profile.seatEras=={"11":3},"Inactive seat leaked into match or was erased")
 g.profile.count=12;g.profile.seatEras={"0":0,"11":3}
 var online=g.profile.duplicate(true);online.cheats=false
 check(not g.room_options(online).has("seatEras"),"Local epochs leaked into online room options")
 for mode in [1,2,3,4,5,6,7,8,9]:
  g.profile.mode=mode;g.setup_ui()
  var b=find(g,"Advanced")
  if b:
   b.pressed.emit()
   check(g.seat_era_picker.disabled and "only to Standard" in g.seat_era_feedback.text,"Special/fixed editor not disabled for mode "+str(mode))
   g.seat_era_changed(2)
   check(g.seat_era_draft==g.profile.seatEras,"Disabled choice mutated draft")
   click(g,"Cancel")
  g.start_setup()
  check(not g.sent.back().has("seatEras") and g.profile.seatEras=={"0":0,"11":3},"Special/fixed mode applied or erased saved choices")
 # Watch's saved City/Benchmark mode is genuinely a Standard opening.
 g.watching=true;g.profile.mode=2;g.setup_ui();click(g,"Advanced")
 check(not g.seat_era_picker.disabled,"Effective Standard Watch fallback disabled epoch")
 click(g,"Cancel");g.start_setup()
 check(g.sent.back().watch and g.sent.back().seatEras[11]==3 and not g.sent.back().city,"Watch fallback omitted valid Standard choices")
 g.watching=false;g.profile.mode=0;g.setup_ui();click(g,"Advanced")
 click(g,"Reset player")
 check(g.seat_era_draft=={"11":3} and g.profile.seatEras=={"0":0,"11":3} and g.gather_pace_draft==150,"Reset player cleared wrong saved/static value")
 click(g,"Reset all")
 check(g.seat_era_draft.is_empty() and not g.profile.seatEras.is_empty(),"Reset all did not only clear draft")
 click(g,"Save settings");g.start_setup()
 check(g.profile.seatEras.is_empty() and not g.sent.back().has("seatEras"),"Reset did not restore inherited launch")
 g.page="lobby"
 check(not g.local_era_control(),"Lobby exposes local era editor")
 g.queue_free();await process_frame
 if not failures:print("Pass: actual 12-seat 1024x600 starting epochs, explicit draft/save/reset, color swaps, inactive seats, legacy/preset/share/combined rules, Standard Solo/Watch and special/online isolation")
 quit(int(failures>0))
