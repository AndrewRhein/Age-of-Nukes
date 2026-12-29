extends SceneTree
const Workers=preload("res://seat_workers.gd")
const Presets=preload("res://match_presets.gd")
const Share=preload("res://setup_share.gd")

class Field extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func save_profile():pass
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
 check(b!=null,"Missing button: "+txt)
 if b!=null:b.pressed.emit()
func select_player(g,i):
 g.handicap_picker.select(i)
 g.handicap_picker.item_selected.emit(i)
func choose_workers(g,n):
 var i=Workers.OPTIONS.find(n)
 g.seat_workers_picker.select(i)
 g.seat_workers_picker.item_selected.emit(i)
func _init():run.call_deferred()

func run():
 check(Workers.normalized({"0":3,"1":20.0,"2":0,"3":"12","4":21,"5":8,"12":20,"01":20})=={"0":3,"1":20},"Strict canonical workforce normalization")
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
 g.setup_ui();click(g,"Advanced")
 check(g.page=="handicaps" and g.handicap_picker.item_count==12 and not g.seat_workers_picker.disabled,"Solo human seat can customize workers")
 choose_workers(g,20)
 check(g.seat_workers_draft=={"0":20} and g.profile.seatWorkers.is_empty(),"Workforce edit stays in draft")
 for c in g.ui.get_children():check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(c.position,c.size)),"Workforce editor outside 1024×600")
 click(g,"Cancel")
 check(g.profile.seatWorkers.is_empty(),"Cancel discards workforce draft")
 g.watching=true;g.setup_ui();click(g,"Advanced")
 choose_workers(g,3)
 g.handicap_edit.text="25";g.handicap_edit.text_changed.emit("25")
 g.ai_target_picker.select(1);g.ai_target_picker.item_selected.emit(1)
 for i in range(1,12):
  select_player(g,i);choose_workers(g,20 if i%2==0 else 5)
 check("workers" in g.handicap_picker.get_item_text(11),"Roster shows selected player override")
 click(g,"Save settings")
 check(g.profile.seatWorkers.size()==12 and g.profile.seatResources=={"0":25} and g.profile.aiTargets=={"0":50},"Twelve workers choices plus independent resource and AI options")
 var saved=g.profile.seatWorkers.duplicate(true)
 var captured=Presets.capture(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(captured.seatWorkers==saved,"Preset captures workforce")
 captured.erase("seatWorkers")
 check(Presets.restore(captured,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).settings.seatWorkers=={},"Legacy preset keeps Automatic")
 var code=Share.export_code(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 var decoded=Share.decode(code,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(decoded.ok and decoded.settings.seatWorkers==saved and decoded.settings.seatResources=={"0":25} and decoded.settings.aiTargets=={"0":50},"Share code captures workforce, resources and AI options")
 for invalid in [{"0":8},{"1":"5"},{"2":21},{"3":3.5},{"12":20},{"01":3}]:
  var altered=JSON.parse_string(code);altered.setup.seatWorkers=invalid
  check(not Share.decode(JSON.stringify(altered),g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).ok,"Reject invalid share worker count "+str(invalid))
 var legacy=JSON.parse_string(code);legacy.setup.erase("seatWorkers")
 check(Share.decode(JSON.stringify(legacy),g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).settings.seatWorkers=={},"Legacy share defaults workforce")
 g.set_color(11,0)
 check(g.profile.seatWorkers["11"]==saved["0"] and g.profile.seatWorkers["0"]==saved["11"],"Color swap preserves player workforce")
 var retained=g.profile.seatWorkers.duplicate(true)
 g.close_seat(11);g.set_count(12)
 check(g.profile.seatWorkers==retained and g.profile.seats[11].color==0,"Removing and reopening seat retains workforce")
 g.setup_ui();click(g,"Presets & share");click(g,"Share setup…")
 g.set_share_text(code);click(g,"Validate code");click(g,"Apply setup")
 check(g.page=="setup" and g.viewer() and g.profile.seatWorkers==saved and g.profile.map_seed=="0" and g.profile.name=="Local commander","Actual shared setup restores workforce and seed")
 g.start_setup()
 check(g.sent.back().watch and g.sent.back().seed==0 and g.sent.back().seatWorkers==Workers.ordered(saved,g.profile.seats),"Watch launch packet")
 g.watching=false;g.setup_ui();g.start_setup()
 check(not g.sent.back().has("watch") and g.sent.back().seatWorkers==Workers.ordered(saved,g.profile.seats),"Solo launch includes human workforce")
 for mode in [2,3,4,6]:
  g.profile.mode=mode;g.setup_ui()
  check(find(g,"Advanced")==null,"Fixed setup suppresses workforce editor")
  g.start_setup()
  check(not g.sent.back().has("seatWorkers"),"Fixed setup ignores saved workforce")
 g.profile.mode=0;g.setup_ui();click(g,"Advanced")
 click(g,"Reset player")
 check(not g.seat_workers_draft.has("0") and g.seat_workers_draft.size()==11,"Reset player clears only selected override")
 click(g,"Reset all");click(g,"Save settings")
 check(g.profile.seatWorkers.is_empty(),"Reset all restores Automatic workforce")
 g.start_setup()
 check(not g.sent.back().has("seatWorkers"),"Automatic launch packet unchanged")
 g.page="lobby"
 check(not g.local_handicap_control(),"Multiplayer excludes local workforce editor")
 g.queue_free()
 await process_frame
 if not failures:print("Pass: per-seat civilian workforce editor, twelve seats at 1024×600, independent resources/AI, presets/share/seed, solo/watch/fixed isolation")
 quit(int(failures>0))
