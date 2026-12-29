extends SceneTree
const Economy=preload("res://seat_ai_economy.gd")
const Presets=preload("res://match_presets.gd")
const Share=preload("res://setup_share.gd")
class Field extends "res://main.gd":
 var sent=[]
 var persisted=ConfigFile.new()
 func _ready():pass
 func _process(_dt):pass
 func save_profile():
  for k in profile:persisted.set_value("setup",k,profile[k])
 func send(packet):sent.append(packet.duplicate(true))
class Art:
 var base_palette=[]
 func _init():
  for _i in 12:base_palette.append(Color.WHITE)
var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1
func find(g,text):
 for c in g.ui.get_children():
  if c is Button and (c.text==text or text=="Advanced" and c.text.begins_with("Advanced")):return c
 return null
func click(g,text):
 var b=find(g,text)
 check(b!=null,"Missing button "+text)
 if b!=null:b.pressed.emit()
func player(g,i):
 g.handicap_picker.select(i)
 g.handicap_picker.item_selected.emit(i)
func select_(g,i):
 g.ai_economy_picker.select(i)
 g.ai_economy_picker.item_selected.emit(i)
func decode(g,code):
 return Share.decode(code,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
func _init():run.call_deferred()
func run():
 check(Economy.normalized({"0":1,"1":2.0,"2":3,"3":"1","4":1.5,"5":4,"12":3,"01":2})=={"0":1,"1":2,"2":3},"Invalid enum normalization")
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.db={"maps":["Coast","Heartland","Team Islands"],"nations":[["A"],["B"],["Custom C"]],"doctrines":[{"title":"A","text":[]},{"title":"B","text":[]},{"title":"C","text":[]}]}
 g.vis=Art.new();g.profile=g.DEFAULTS.duplicate(true);g.profile.count=12;g.profile.map_seed="0"
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 for size_ in [Vector2(1024,600),Vector2(1920,1080)]:
  root.size=Vector2i(size_);g.size=size_
  g.setup_ui();click(g,"Advanced");click(g,"AI economy")
  check(g.handicap_tab==2 and g.handicap_picker.item_count==12 and g.ai_economy_picker.disabled,"Solo human cannot select personality")
  select_(g,1);check(g.ai_economy_draft.is_empty(),"Human selection signal mutated draft")
  player(g,1);select_(g,1)
  player(g,2);select_(g,2)
  player(g,11);select_(g,3)
  check(g.ai_economy_draft=={"1":1,"2":2,"11":3} and g.profile.aiEconomy.is_empty(),"Independent seat choices, draft only")
  for c in g.ui.get_children():
   check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(c.position,c.size)),"Editor control outside viewport")
   if c is Label and c.text in Economy.NAMES:
    var f=c.get_theme_font("font");check(f.get_string_size(c.text,HORIZONTAL_ALIGNMENT_LEFT,-1,c.get_theme_font_size("font_size")).x<=c.size.x,"Style label clipped")
   if c is Label and c.text in Economy.DESCRIPTIONS:
    check(c.get_minimum_size().y<=32.,"Style description exceeds allotted row")
  click(g,"Match-wide settings");click(g,"AI economy")
  check(g.ai_economy_picker.selected==3,"Tab switch erased preference")
  click(g,"Cancel");check(g.profile.aiEconomy.is_empty(),"Cancel retained draft")
 # Watch supports all seats and preserves previous per-color settings.
 g.watching=true;g.size=Vector2(1024,600);g.setup_ui();click(g,"Advanced");click(g,"AI economy")
 check(not g.ai_economy_picker.disabled,"Watch cannot configure first bot")
 for i in 12:player(g,i);select_(g,i%3+1)
 click(g,"Save settings")
 var saved=g.profile.aiEconomy.duplicate(true)
 check(saved.size()==12 and g.persisted.get_value("setup","aiEconomy")==saved,"All twelve choices saved")
 var code=Share.export_code(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 var test=decode(g,code)
 check(test.ok and test.settings.aiEconomy==saved,"Versioned share roundtrip")
 for bad in [{"0":"1"},{"0":true},{"0":1.5},{"0":4},{"12":2},{"01":2},[],true]:
  var raw=JSON.parse_string(code);raw.setup.aiEconomy=bad
  check(not decode(g,JSON.stringify(raw)).ok,"Malformed AI economy accepted: "+str(bad))
 var legacy=JSON.parse_string(code);legacy.setup.erase("aiEconomy")
 check(decode(g,JSON.stringify(legacy)).settings.aiEconomy.is_empty(),"Legacy code didn't default Automatic")
 var captured=Presets.capture(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(captured.aiEconomy==saved,"Preset loses styles")
 captured.erase("aiEconomy");check(Presets.restore(captured,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).settings.aiEconomy.is_empty(),"Legacy preset didn't default")
 g.set_color(11,0)
 check(g.profile.aiEconomy["11"]==saved["0"] and g.profile.aiEconomy["0"]==saved["11"],"Color swap didn't preserve seat style")
 var retained=g.profile.aiEconomy.duplicate(true)
 g.close_seat(11);g.set_count(12)
 check(g.profile.aiEconomy==retained,"Inactive seat lost style")
 # Actual share apply restores code and correct native launch.
 g.setup_ui();click(g,"Presets & share");click(g,"Share setup…")
 g.set_share_text(code);click(g,"Validate code");click(g,"Apply setup")
 check(g.profile.aiEconomy==saved and g.page=="setup","Actual share apply lost preferences")
 g.start_setup()
 check(g.sent.back().watch and g.sent.back().aiEconomy==Economy.ordered(saved,g.profile.seats,true),"Watch launch loses profile")
 g.watching=false;g.setup_ui();g.start_setup()
 check(not g.sent.back().has("watch") and g.sent.back().aiEconomy[0]==0 and g.sent.back().aiEconomy.slice(1)==Economy.ordered(saved,g.profile.seats,true).slice(1),"Solo launch leaks human profile or loses AI values")
 for mode in [1,2,3,4,6]:
  g.profile.mode=mode;g.setup_ui();g.start_setup()
  check(not g.sent.back().has("aiEconomy"),"Nonstandard launch emitted optional profile")
 var online=g.profile.duplicate(true);online.cheats=false
 check(not g.room_options(online).has("aiEconomy"),"Network room options leaked local AI preference")
 g.profile.mode=0;g.setup_ui();click(g,"Advanced");click(g,"AI economy");player(g,1);click(g,"Reset style")
 check(not g.ai_economy_draft.has("1") and g.profile.aiEconomy.has("1"),"Reset style changed saved state")
 click(g,"Reset all");click(g,"Save settings")
 check(g.profile.aiEconomy.is_empty(),"Reset all did not remove AI preferences")
 g.start_setup();check(not g.sent.back().has("aiEconomy"),"Automatic optional field emitted")
 g.queue_free();await process_frame
 if failures:quit(1)
 else:print("Pass: three native Advanced tabs, 1024x600/1920x1080, twelve local AI styles, strict enum share/preset, color/seat retention, draft/reset/actual launch, Solo human and fixed/online omission");quit()
