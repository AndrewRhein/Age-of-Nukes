extends SceneTree
const Presets=preload("res://match_presets.gd")
class Field extends "res://main.gd":
 var written=ConfigFile.new()
 var write_error=OK
 var messages=[]
 func _ready():pass
 func _process(_dt):pass
 func save_match_presets():
  if write_error!=OK:return write_error
  Presets.write(written,match_presets)
  return OK
 func send(data):messages.append(data)
 func save_profile():pass
class Art:
 var base_palette=Array()
 func _init():
  for _i in 12:base_palette.append(Color.WHITE)

var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1
func find(g,text,occurrence=0):
 for c in g.ui.get_children():
  if c is Button and c.text==text:
   if occurrence==0:return c
   occurrence-=1
 return null
func pick(g,first):
 for c in g.ui.get_children():
  if c is OptionButton and c.item_count and c.get_item_text(0)==first:return c
 return null
func inputs(g):
 return g.ui.get_children().filter(func(c):return c is LineEdit)
func _init():run.call_deferred()

func run():
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600)
 g.db={"maps":["Coast","Heartland","Team Islands"],"nations":[["A"],["B"],["Custom C"]],"doctrines":[{"title":"A","text":[]},{"title":"B","text":[]},{"title":"C","text":[]}]}
 g.vis=Art.new()
 var defaults=g.DEFAULTS.duplicate(true)
 var limits=g.preset_limits()
 var malformed={"count":99,"mode":-6,"pop":"wrong","map":-1,"civ":99,"god":"true","map_seed":"wrong","seats":[null,{"color":0,"team":99},{"color":0,"civ":-8},42]}
 var clean=Presets.normalize(malformed,defaults,limits)
 check(clean.count==12 and clean.mode==0 and clean.pop==defaults.pop and clean.map==0 and clean.civ==2 and clean.god==false and clean.map_seed=="","Legacy/malformed rule normalization")
 check(clean.seats.size()==12 and clean.seats[1].team==6 and clean.seats[2].civ==0 and clean.seats[0].civ==2,"Legacy/malformed seat normalization")
 check(clean.seats.map(func(s):return s.color).size()==12 and clean.seats.map(func(s):return s.color).all(func(n):return clean.seats.filter(func(s):return s.color==n).size()==1),"Unique repaired colours")
 var cfg=ConfigFile.new()
 check(Presets.read(cfg)==[null,null,null,null,null,null],"Legacy profile should have empty slots")
 cfg.set_value("presets","slots",[false,{"name":" ","setup":{}},{"name":"Valid","setup":{}},{"name":"bad","setup":4}])
 var repaired=Presets.read(cfg)
 check(repaired[0]==null and repaired[1]==null and repaired[2].name=="Valid" and repaired[3]==null and repaired.size()==6,"Malformed stored slots")
 g.profile.name="Commander Test"
 g.profile.count=12
 g.profile.mode=1
 g.profile.map=1
 g.profile.civ=2
 g.profile.god=true
 g.profile.size=5
 g.profile.level=2
 g.profile.era=3
 g.profile.resources=3
 g.profile.pop=10
 g.profile.victory=2
 g.profile.minutes=4
 g.profile.reveal=1
 g.profile.speed=1
 g.profile.map_seed="0"
 g.ensure_seats()
 for i in 12:g.profile.seats[i].team=i%6+1
 g.profile.seats[3].civ=0
 g.profile.seats[4].civ=1
 g.setup_ui()
 var saved=g.profile.duplicate(true)
 g.map_seed_edit.text="0000000000"
 find(g,"Presets & share").pressed.emit()
 check(g.page=="presets" and inputs(g).size()==6,"Real setup opens six named slots")
 for c in g.ui.get_children():check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(c.position,c.size)),"Preset UI outside 1024x600: "+str(c.position))
 inputs(g)[2].text="  City night  "
 find(g,"Save new",2).pressed.emit()
 check(g.match_presets[2].name=="City night" and g.profile==saved,"Saving the slot must not alter current setup")
 check(not g.match_presets[2].setup.has("name"),"Personal identity saved into preset")
 var roundtrip=ConfigFile.new()
 check(roundtrip.parse(g.written.encode_to_text())==OK and Presets.read(roundtrip)==g.match_presets,"ConfigFile roundtrip")
 # Edits must remain independent, and loading restores selections.
 g.profile.count=2;g.profile.map=0;g.profile.civ=1;g.profile.name="Another Name";g.profile.map_seed="42"
 g.profile.seats[3].team=0;g.terrain_surface="snow";g.high_contrast_health=true
 find(g,"Load",2).pressed.emit()
 check(g.page=="setup" and g.profile.name=="Another Name" and g.terrain_surface=="snow" and g.high_contrast_health,"Loading leaves identity/personal preferences")
 for k in Presets.KEYS+["god","seats","map_seed"]:check(g.profile[k]==saved[k],"Load restores "+k)
 check(g.messages.back().op=="preview" and g.messages.back().map==1 and g.messages.back().count==12 and g.messages.back().seed==0,"Loading refreshes actual match preview with explicit zero seed")
 g.start_setup()
 var packet=g.messages.back()
 check(packet.op=="solo" and packet.map==saved.map and packet.count==12 and packet.seats==saved.seats and packet.pop==g.POPS[10] and packet.god and packet.name=="Another Name" and packet.seed==0,"Restored launch options reach actual engine packet")
 g.setup_ui()
 # Rename does not replace the stored setup; replacement is explicit.
 find(g,"Presets & share").pressed.emit()
 var untouched=g.match_presets[2].setup.duplicate(true)
 inputs(g)[2].text="A new name"
 find(g,"Rename",2).pressed.emit()
 check(g.match_presets[2].name=="A new name" and g.match_presets[2].setup==untouched,"Rename changed saved rules")
 g.profile.map=0
 g.profile.map_seed=""
 inputs(g)[2].text="Replaced"
 find(g,"Replace").pressed.emit()
 check(g.match_presets[2].name=="Replaced" and g.match_presets[2].setup.map==0 and g.match_presets[2].setup.map_seed=="","Explicit replacement and random seed retention")
 g.write_error=ERR_CANT_CREATE
 var old=g.match_presets.duplicate(true)
 find(g,"Delete",2).pressed.emit()
 check(g.match_presets==old and "Could not save" in g.presets_notice,"Storage failure must roll back")
 g.write_error=OK
 # Force a known old random seed. Loading a legacy record without a seed
 # must restore blank/random, not the explicit seed from the current profile.
 g.profile.map_seed="42"
 var legacy=g.match_presets[2].setup.duplicate(true)
 legacy.erase("map_seed")
 g.match_presets[2].setup=legacy
 find(g,"Load",2).pressed.emit()
 check(g.profile.map_seed=="" and g.messages.back().seed==g.local_map_seed(),"Legacy preset restores random seed and preview")
 g.start_setup()
 check(g.messages.back().seed==g.random_map_seed and g.messages.back().seed>=0,"Random preset launch uses same chosen seed")
 g.setup_ui()
 find(g,"Presets & share").pressed.emit()
 find(g,"Delete",2).pressed.emit()
 check(g.match_presets[2]==null,"Explicit deletion")
 # Name references survive nations and maps moving, and absent custom nations
 # fall back with a warning rather than accidentally selecting another one.
 var names=["B","Custom C","A"]
 var maps=["Heartland","Coast","Team Islands"]
 var restored=Presets.restore(untouched,defaults,limits,names,maps)
 check(restored.settings.civ==1 and restored.settings.map==0 and restored.settings.seats[3].civ==2 and restored.missing.is_empty(),"Stable name reference after reordering")
 var missing=Presets.restore(untouched,defaults,limits,["A","B","Other"],maps)
 check(missing.settings.civ==1 and "Custom C" in missing.missing,"Missing custom nation fallback")
 g.db.civ_keys={2:"custom-c"}
 check(g.preset_nations()==["A","B","custom:custom-c"],"Custom nation keys should remain stable even if the display name changes")
 g.db.erase("civ_keys")
 find(g,"Back to setup").pressed.emit()
 g.watching=true;g.setup_ui()
 check(find(g,"Presets & share")!=null and g.viewer(),"Presets available for local spectator setup")
 find(g,"Presets & share").pressed.emit()
 find(g,"Save new").pressed.emit()
 check(g.match_presets[0]!=null and g.watching,"Saving in watch preserves mode")
 var esc=InputEventKey.new();esc.keycode=KEY_ESCAPE;esc.pressed=true
 g._unhandled_input(esc)
 check(g.page=="setup" and g.viewer(),"Escape returns to spectator setup")
 # The goal and Time limit intentionally share the same existing option
 # index; the preset must preserve both the chosen rule and the seed.
 g.watching=false
 g.profile.mode=0;g.profile.victory=g.PROSPERITY;g.profile.minutes=3;g.profile.map_seed="314159";g.profile.god=true
 g.setup_ui()
 check(pick(g,"5,000 points").selected==3 and pick(g,"Off").disabled and pick(g,"Off").selected==0,"Prosperity goal and cheat control")
 find(g,"Presets & share").pressed.emit()
 inputs(g)[1].text="Economic race"
 find(g,"Save new").pressed.emit()
 check(g.match_presets[1].setup.victory==3 and g.match_presets[1].setup.minutes==3 and g.match_presets[1].setup.map_seed=="314159","Saved race goal/seed")
 check("40,000 points" in find(g,"Load",1).tooltip_text,"Race goal visible in preset")
 g.profile.victory=2;g.profile.minutes=0;g.profile.map_seed="0"
 find(g,"Load",1).pressed.emit()
 check(g.profile.victory==g.PROSPERITY and g.profile.minutes==3 and g.profile.map_seed=="314159","Load race goal/seed after different rule")
 check(pick(g,"5,000 points").selected==3 and pick(g,"Off").disabled and pick(g,"Off").selected==0,"Loaded goal displayed and God prevented")
 check(g.messages.back().op=="preview" and g.messages.back().seed==314159,"Loaded race preview seed")
 g.start_setup()
 var race_packet=g.messages.back()
 check(race_packet.op=="solo" and race_packet.victory=="prosperity" and race_packet.minutes==60 and not race_packet.god and race_packet.seed==314159,"Actual solo race packet")
 g.setup_ui()
 pick(g,"Conquest").item_selected.emit(2)
 check(pick(g,"15 minutes").selected==3 and not pick(g,"Off").disabled and pick(g,"Off").selected==1,"Time goal and God setting restored after race")
 g.start_setup()
 check(g.messages.back().victory=="time" and g.messages.back().minutes==60 and g.messages.back().god and g.messages.back().seed==314159,"Actual time match packet")
 g.profile.mode=g.REGICIDE;g.profile.victory=g.PROSPERITY
 g.setup_ui()
 check(pick(g,"Regicide").disabled and pick(g,"15 minutes").disabled,"Special mode overrides race")
 find(g,"Presets & share").pressed.emit()
 inputs(g)[2].text="Special mode"
 find(g,"Save new").pressed.emit()
 g.profile.mode=0;g.profile.victory=0;g.profile.minutes=0
 find(g,"Load",2).pressed.emit()
 check(g.profile.mode==g.REGICIDE and g.profile.victory==g.PROSPERITY and g.profile.minutes==3 and pick(g,"Regicide").disabled and pick(g,"15 minutes").disabled,"Special preset keeps hidden goal but overrides victory")
 g.start_setup()
 check(g.messages.back().mode==g.REGICIDE and g.messages.back().god and g.messages.back().seed==314159,"Special mode launch retains allowed God and local seed")
 var invalid=Presets.normalize({"victory":-4,"minutes":999},defaults,limits)
 check(invalid.victory==0 and invalid.minutes==4,"Invalid victory/goal sanitize")
 var legacy_goal=Presets.normalize({},defaults,limits)
 check(legacy_goal.victory==defaults.victory and legacy_goal.minutes==defaults.minutes,"Legacy default victory/time unchanged")
 g.queue_free()
 await process_frame
 if not failures:print("Pass: reusable local match presets, safe profile and storage, stable names, corrupt data, six slots and 1024x600 controls")
 quit(int(failures>0))
