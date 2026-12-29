extends SceneTree
const Abundance=preload("res://deposit_abundance.gd")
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
 var i=Abundance.OPTIONS.find(rate)
 g.deposit_abundance_picker.select(i)
 g.deposit_abundance_picker.item_selected.emit(i)
func select_player(g,i):
 click(g,"Player settings")
 g.handicap_picker.select(i)
 g.handicap_picker.item_selected.emit(i)
 click(g,"Match-wide settings")
func _init():run.call_deferred()

func run():
 for value in [null,0,49,75,201,150.5,"200",{},true]:check(Abundance.normalized(value)==100,"Invalid capacity did not default")
 check(Abundance.normalized(150.0)==150 and Abundance.normalized(200)==200,"Whole shared JSON and native values accepted")
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600)
 g.db={"maps":["Coast","Heartland","Team Islands"],"nations":[["A"],["B"],["Custom C"]],"doctrines":[{"title":"A","text":[]},{"title":"B","text":[]},{"title":"C","text":[]}]}
 g.vis=Art.new()
 g.profile=g.DEFAULTS.duplicate(true)
 g.profile.name="Local commander";g.profile.count=12;g.profile.map_seed="0"
 g.profile.seatResources={"0":25,"11":400}
 g.profile.aiTargets={"1":100,"11":500}
 g.profile.seatWorkers={"0":3,"11":12}
 g.profile.gatherPace=150;g.profile.secondaryDeadline=30
 g.setup_ui();click(g,"Advanced")
 check(g.page=="handicaps" and g.handicap_picker.item_count==12,"Player tab opens with twelve seats")
 click(g,"Match-wide settings")
 check(g.deposit_abundance_picker.selected==1 and not g.deposit_abundance_picker.disabled,"Standard opens with default deposit capacity")
 var bounds=Rect2(Vector2.ZERO,g.size)
 var global_controls=[]
 for c in g.ui.get_children():
  check(bounds.encloses(Rect2(c.position,c.size)),"Advanced setting outside narrow window")
  if c.position.y<210:global_controls.append(Rect2(c.position,c.size))
  if c is Label and c.text in ["Worker gathering pace","Natural deposit capacity"]:
   var f=c.get_theme_font("font")
   check(f.get_string_size(c.text,HORIZONTAL_ALIGNMENT_LEFT,-1,c.get_theme_font_size("font_size")).x<=c.size.x,"Global option label clipped")

 for i in global_controls.size():
  for j in range(i):check(not global_controls[i].intersects(global_controls[j]),"Global controls overlap "+str(global_controls[i])+" / "+str(global_controls[j]))
 check(g.deposit_abundance_picker.item_count==4 and "Standard Solo/Watch only" in g.deposit_abundance_picker.tooltip_text and "Oil reserves" in g.deposit_abundance_picker.tooltip_text,"Capacity explanation incomplete")
 choose(g,200);select_player(g,11)
 check(g.deposit_abundance_picker.selected==3 and g.deposit_abundance_draft==200 and g.gather_pace_draft==150,"Global option changed across player selection")
 check(g.profile.depositAbundance==100,"Unsaved draft changed real setup")
 click(g,"Cancel")
 check(g.profile.depositAbundance==100,"Cancel retained unsaved capacity")
 g.setup_ui();click(g,"Advanced");click(g,"Match-wide settings");choose(g,150);click(g,"Save settings")
 check(g.profile.depositAbundance==150 and g.saved_profile.get_value("setup","depositAbundance")==150,"Explicit Save did not persist capacity")
 check(g.profile.gatherPace==150 and g.profile.secondaryDeadline==30 and g.profile.seatWorkers=={"0":3,"11":12} and g.profile.seatResources=={"0":25,"11":400} and g.profile.aiTargets=={"1":100,"11":500},"Capacity modified other scenario settings")
 var captured=Presets.capture(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(captured.depositAbundance==150,"Preset lost capacity")
 captured.erase("depositAbundance")
 check(Presets.restore(captured,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).settings.depositAbundance==100,"Legacy preset didn't inherit Normal")
 g.preset_save(0,"Rich Standard")
 check(g.saved_presets.get_value("presets","slots")[0].setup.depositAbundance==150,"Actual saved preset lacks capacity")
 g.profile.depositAbundance=50;g.preset_load(0)
 check(g.profile.depositAbundance==150 and g.profile.map_seed=="0","Actual load didn't restore deposit capacity/seed")
 var code=Share.export_code(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 var decoded=Share.decode(code,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(decoded.ok and decoded.settings.depositAbundance==150 and decoded.settings.gatherPace==150 and decoded.settings.seatWorkers==g.profile.seatWorkers and decoded.settings.seatResources==g.profile.seatResources and decoded.settings.aiTargets==g.profile.aiTargets and decoded.settings.secondaryDeadline==30,"Share lost independent setup settings")
 for invalid in [49,75,201,150.5,"200",true,null,{}]:
  var altered=JSON.parse_string(code);altered.setup.depositAbundance=invalid
  check(not Share.decode(JSON.stringify(altered),g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).ok,"Reject invalid share capacity "+str(invalid))
 var legacy=JSON.parse_string(code);legacy.setup.erase("depositAbundance")
 check(Share.decode(JSON.stringify(legacy),g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).settings.depositAbundance==100,"Legacy share uses Normal")
 var standard=g.profile.duplicate(true);standard.depositAbundance=100
 check(not JSON.parse_string(Share.export_code(standard,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)).setup.has("depositAbundance"),"Normal share should not add optional field")
 g.profile.depositAbundance=50
 g.watching=true;g.setup_ui();click(g,"Presets & share");click(g,"Share setup…")
 g.set_share_text(code);click(g,"Validate code")
 check("Deposit capacity 150%" in g.share_notice and g.profile.depositAbundance==50,"Validation didn't preview capacity without mutation")
 click(g,"Apply setup")
 check(g.profile.depositAbundance==150 and g.profile.map_seed=="0" and g.profile.name=="Local commander","Actual share apply didn't restore rules or preserve identity")
 g.start_setup()
 check(g.sent.back().watch and g.sent.back().depositAbundance==150 and g.sent.back().gatherPace==150 and g.sent.back().secondaryDeadline==30 and g.sent.back().seatWorkers[11]==12 and g.sent.back().handicaps[11]==400 and g.sent.back().aiTargets[11]==500,"Watch packet lost independent settings")
 g.watching=false;g.setup_ui();g.start_setup()
 check(not g.sent.back().has("watch") and g.sent.back().depositAbundance==150,"Standard Solo packet lacked capacity")
 var online=g.profile.duplicate(true);online.cheats=false
 check(not g.room_options(online).has("depositAbundance"),"Capacity leaked into online room options")
 # Conquest and special objectives may retain local handicaps but not natural
 # capacity. Direct item-selected signals must not override disabled controls.
 for mode in [1,5,7,8,9]:
  g.profile.mode=mode;g.setup_ui();click(g,"Advanced");click(g,"Match-wide settings")
  check(g.deposit_abundance_picker.disabled and not g.gather_pace_picker.disabled,"Nonstandard mode exposed capacity control")
  g.deposit_abundance_picker.item_selected.emit(3)
  check(g.deposit_abundance_draft==150,"Disabled capacity control altered retained setting")
  click(g,"Save settings")
  g.start_setup()
  check(not g.sent.back().has("depositAbundance") and g.profile.depositAbundance==150 and g.sent.back().has("gatherPace"),"Nonstandard launch included capacity or erased saved settings")
 for mode in [2,3,4,6]:
  g.profile.mode=mode;g.setup_ui()
  check(find(g,"Advanced")==null,"Fixed mode exposed advanced capacity control")
  g.start_setup()
  check(not g.sent.back().has("depositAbundance"),"Fixed launch included modified capacity")
 # Watch coerces a retained City or Benchmark profile into actual Standard;
 # the modal must follow the effective mode, rather than the saved raw index.
 g.watching=true;g.profile.mode=2;g.setup_ui();click(g,"Advanced");click(g,"Match-wide settings")
 check(not g.deposit_abundance_picker.disabled,"Watch Standard fallback disabled capacity")
 click(g,"Save settings");g.start_setup()
 check(g.sent.back().watch and g.sent.back().depositAbundance==150 and not g.sent.back().city,"Watch Standard fallback didn't apply capacity")
 g.watching=false;g.profile.mode=0;g.setup_ui();click(g,"Advanced")
 click(g,"Reset player")
 check(g.deposit_abundance_draft==150 and g.gather_pace_draft==150,"Reset player reset shared capacity or pace")
 click(g,"Reset all")
 check(g.deposit_abundance_draft==100 and g.profile.depositAbundance==150,"Reset all not a draft Normal")
 click(g,"Save settings");g.start_setup()
 check(not g.sent.back().has("depositAbundance"),"Normal launch packet must omit optional field")
 g.page="lobby"
 check(not g.local_handicap_control(),"Online exposes capacity editor")
 g.queue_free()
 await process_frame
 if not failures:print("Pass: 12-seat compact natural deposit capacity, Standard-only draft/reset/persistence, all independent preset/share/seed rules, Watch fallback and online/fixed isolation")
 quit(int(failures>0))
