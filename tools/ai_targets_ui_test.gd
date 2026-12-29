extends SceneTree
const Targets=preload("res://seat_ai_targets.gd")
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
func choose_target(g,n):
 var i=Targets.OPTIONS.find(n)
 g.ai_target_picker.select(i)
 g.ai_target_picker.item_selected.emit(i)
func _init():run.call_deferred()

func run():
 check(Targets.normalized({"0":50,"1":500.0,"2":0,"3":"100","4":501,"5":75,"12":500,"01":500})=={"0":50,"1":500},"Strict canonical AI target normalization")
 check(Targets.automatic(12)==170 and Targets.automatic(2)==500 and Targets.effective(500,12,75)==75,"Automatic scaling and global cap")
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
 g.profile.pop=g.POPS.find(75)
 g.setup_ui()
 click(g,"Advanced")
 check(g.page=="handicaps" and g.handicap_picker.item_count==12 and g.ai_target_picker.disabled,"Human seat ignores AI target")
 choose_target(g,500)
 check(g.ai_target_draft.is_empty(),"Even a direct selection signal cannot set human AI target")
 select_player(g,1);choose_target(g,500)
 check(g.ai_target_draft=={"1":500} and g.profile.aiTargets.is_empty(),"AI edit stays in draft")
 check("75" in g.ai_target_feedback.text,"Low global match cap shown")
 select_player(g,11);choose_target(g,50)
 check(g.ai_target_draft=={"1":500,"11":50},"Independent twelfth player target")
 for c in g.ui.get_children():check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(c.position,c.size)),"AI editor outside 1024×600")
 click(g,"Cancel")
 check(g.profile.aiTargets.is_empty(),"Cancel discards draft")
 g.watching=true
 g.profile.pop=g.POPS.find(2000)
 g.setup_ui();click(g,"Advanced")
 check(not g.ai_target_picker.disabled,"Watch allows first AI seat")
 choose_target(g,500)
 for i in range(1,12):
  select_player(g,i);choose_target(g,500 if i%2==0 else 400)
 check("performance" in g.ai_target_summary.text,"Large target total warns about performance")
 click(g,"Save settings")
 check(g.profile.aiTargets.size()==12,"Twelve saved targets")
 var saved=g.profile.aiTargets.duplicate(true)
 var captured=Presets.capture(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(captured.aiTargets==saved,"Preset captures targets")
 captured.erase("aiTargets")
 check(Presets.restore(captured,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).settings.aiTargets=={},"Legacy preset uses Automatic")
 var code=Share.export_code(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 var decoded=Share.decode(code,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(decoded.ok and decoded.settings.aiTargets==saved,"Share code captures all AI targets and seed")
 for invalid in [{"0":75},{"1":"100"},{"2":600},{"3":100.5},{"12":500},{"01":50}]:
  var altered=JSON.parse_string(code);altered.setup.aiTargets=invalid
  check(not Share.decode(JSON.stringify(altered),g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).ok,"Reject invalid share AI target "+str(invalid))
 var legacy=JSON.parse_string(code);legacy.setup.erase("aiTargets")
 check(Share.decode(JSON.stringify(legacy),g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).settings.aiTargets=={},"Legacy share defaults all AI targets")
 g.set_color(11,0)
 check(g.profile.aiTargets["11"]==saved["0"] and g.profile.aiTargets["0"]==saved["11"],"Cosmetic color swap preserves player targets")
 var retained=g.profile.aiTargets.duplicate(true)
 g.close_seat(11);g.set_count(12)
 check(g.profile.aiTargets==retained and g.profile.seats[11].color==0,"Removing and reopening seat retains target")
 # Actual export/import controls restore exact targets, seed, and mode.
 g.setup_ui();click(g,"Presets & share");click(g,"Share setup…")
 g.set_share_text(code);click(g,"Validate code");click(g,"Apply setup")
 check(g.page=="setup" and g.viewer() and g.profile.aiTargets==saved and g.profile.map_seed=="0" and g.profile.name=="Local commander","Actual shared setup restores targets and seed, preserves identity")
 g.start_setup()
 check(g.sent.back().watch and g.sent.back().seed==0 and g.sent.back().aiTargets==Targets.ordered(saved,g.profile.seats,true),"Watch launch packet")
 g.watching=false;g.setup_ui();g.start_setup()
 check(not g.sent.back().has("watch") and g.sent.back().aiTargets[0]==0 and g.sent.back().aiTargets.slice(1)==Targets.ordered(saved,g.profile.seats,true).slice(1),"Solo excludes human, unchanged AI targets")
 for mode in [2,3,4,6]:
  g.profile.mode=mode;g.setup_ui()
  check(find(g,"Advanced")==null,"Fixed setup suppresses advanced target controls")
  g.start_setup()
  check(not g.sent.back().has("aiTargets"),"Fixed launch ignores saved target")
 g.profile.mode=0;g.setup_ui();click(g,"Advanced")
 click(g,"Reset all");click(g,"Save settings")
 check(g.profile.aiTargets.is_empty(),"Reset all restores automatic targets")
 g.start_setup()
 check(not g.sent.back().has("aiTargets"),"Automatic launch packet unchanged")
 g.page="lobby"
 check(not g.local_handicap_control(),"Multiplayer excludes local target editor")
 g.queue_free()
 await process_frame
 if not failures:print("Pass: per-AI target editor, capped feedback and performance warning, twelve seats, presets/share and seed, human/solo/watch/fixed isolation")
 quit(int(failures>0))
