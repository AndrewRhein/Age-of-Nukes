extends SceneTree
const Share=preload("res://setup_share.gd")
class Field extends "res://main.gd":
 var sent=[]
 var saves=0
 func _ready():pass
 func _process(_dt):pass
 func save_profile():saves+=1
 func send(packet):sent.append(packet.duplicate(true))
class Art:
 var base_palette=Array()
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
 check(b!=null and not b.disabled,"Missing enabled "+txt)
 if b!=null and not b.disabled:b.pressed.emit()
func choose(p,i):
 check(is_instance_valid(p) and not p.disabled,"Missing enabled selector")
 if is_instance_valid(p) and not p.disabled:p.select(i);p.item_selected.emit(i)
func bounds(g):
 var rects=[]
 for c in g.ui.get_children():
  var r=Rect2(c.position,c.size)
  check(Rect2(Vector2.ZERO,g.size).encloses(r),"Control outside "+str(g.size)+": "+str(r))
  for old in rects:check(not r.intersects(old),"Overlapping Advanced controls: "+str(r)+" / "+str(old))
  rects.append(r)
  if c is Button or c is Label:
   check(c.get_theme_font("font").get_string_size(c.text,HORIZONTAL_ALIGNMENT_LEFT,-1,c.get_theme_font_size("font_size")).x+ (8 if c is Button else 0)<=c.size.x,"Clipped label "+c.text)
func _init():run.call_deferred()
func run():
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.vis=Art.new()
 g.db={"maps":["Coast","Alpine Pass"],"nations":[["A"],["B"],["C"]],"doctrines":[{"title":"A","text":[]},{"title":"B","text":[]},{"title":"C","text":[]}]}
 g.profile=g.DEFAULTS.duplicate(true)
 g.profile.count=12;g.profile.map=1;g.profile.map_seed="731";g.profile.victory=g.PROSPERITY;g.profile.minutes=4;g.profile.secondaryDeadline=30
 g.profile.seatResources={"11":400};g.profile.seatWorkers={"11":20};g.profile.aiTargets={"11":500};g.profile.seatEras={"11":3}
 g.profile.gatherPace=150;g.profile.depositAbundance=200
 g.ensure_seats()
 var original=g.profile.duplicate(true)
 for viewport in [Vector2(1024,600),Vector2(1920,1080)]:
  g.size=viewport;g.setup_ui()
  check(find(g,"Advanced").text=="Advanced +6","Active override count was not visible")
  click(g,"Advanced")
  var packets=g.sent.size()
  bounds(g)
  check(g.handicap_tab==0 and g.handicap_picker.item_count==12 and not is_instance_valid(g.gather_pace_picker),"Open defaults to Player tab")
  choose(g.handicap_picker,11)
  check(g.seat_workers_picker.selected==5 and g.seat_era_picker.selected==4,"Seat controls do not show retained choices")
  g.handicap_edit.text="oops";g.handicap_changed("oops")
  check(find(g,"Save settings").disabled,"Invalid player input did not disable Save")
  click(g,"Match-wide settings")
  bounds(g)
  check(not is_instance_valid(g.handicap_picker) and g.gather_pace_picker.selected==2 and g.deposit_abundance_picker.selected==3,"Both global choices visible independently")
  choose(g.gather_pace_picker,0);choose(g.deposit_abundance_picker,0)
  check(find(g,"Save settings").disabled and "Fix the player" in g.handicap_warning.text,"Invalid draft was silently lost when switching tabs")
  click(g,"Player settings")
  check(g.handicap_picker.selected==11 and g.handicap_edit.text=="oops","Tab switch lost selected player or invalid draft")
  g.handicap_edit.text="350";g.handicap_changed("350")
  check(not find(g,"Save settings").disabled,"Corrected input could not save")
  click(g,"Reset player")
  check(g.gather_pace_draft==50 and g.deposit_abundance_draft==50 and g.seat_era_draft.is_empty() and g.seat_workers_draft.is_empty(),"Reset player changed global draft or retained selected override")
  click(g,"Match-wide settings")
  click(g,"Reset all")
  check(g.gather_pace_draft==100 and g.deposit_abundance_draft==100,"Reset all did not restore match-wide defaults")
  check(g.profile==original and g.sent.size()==packets,"Draft tab editing changed actual setup or sent commands")
  click(g,"Cancel")
  check(g.profile==original,"Cancel retained cross-tab changes")
 g.size=Vector2(1024,600);g.setup_ui();click(g,"Advanced");click(g,"Match-wide settings")
 choose(g.gather_pace_picker,3);choose(g.deposit_abundance_picker,2)
 click(g,"Player settings");choose(g.handicap_picker,11);choose(g.seat_era_picker,1)
 click(g,"Save settings")
 check(g.profile.gatherPace==200 and g.profile.depositAbundance==150 and g.profile.seatEras=={"11":0},"Explicit save lost independent choices or epoch zero")
 var code=Share.export_code(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 var decoded=Share.decode(code,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(decoded.ok and decoded.settings.gatherPace==200 and decoded.settings.depositAbundance==150 and decoded.settings.seatEras=={"11":0} and decoded.settings.seatWorkers=={"11":20} and decoded.settings.secondaryDeadline==30 and decoded.settings.map_seed=="731","Share lost combined options")
 g.start_setup()
 var launch=g.sent.back()
 check(launch.op=="solo" and launch.seatEras[11]==0 and launch.gatherPace==200 and launch.depositAbundance==150 and launch.secondaryDeadline==30 and launch.seed==731,"Actual launch lost independent options")
 g.queue_free();await process_frame
 if not failures:print("Pass: visible advanced count, distinct player and match-wide tabs, 12 seats, 1024x600 and wide bounds, draft/reset/cancel/save, all shared options, no orders")
 quit(int(failures>0))
