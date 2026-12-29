extends SceneTree
const Share=preload("res://setup_share.gd")
const Presets=preload("res://match_presets.gd")

class Field extends "res://main.gd":
 var messages=[]
 func _ready():pass
 func _process(_dt):pass
 func send(data):messages.append(data.duplicate(true))
 func save_profile():pass

class Art:
 var base_palette=Array()
 func _init():
  for _i in 12:base_palette.append(Color.WHITE)

var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1
func find(g,text):
 for c in g.ui.get_children():
  if c is Button and c.text==text:return c
 return null
func press(g,text):
 var b=find(g,text)
 check(b!=null,"Button missing: "+text)
 if b!=null:b.pressed.emit()
func set_code(g,value):
 g.set_share_text(value)
func decode(g,c):
 return Share.decode(c,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
func bad(g,p,reason):
 var r=decode(g,JSON.stringify(p))
 check(not r.ok,reason)
func _init():run.call_deferred()

func run():
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600)
 g.db={"maps":["Coast","Heartland","Team Islands"],"nations":[["A"],["B"],["Custom C"]],"doctrines":[{"title":"A","text":[]},{"title":"B","text":[]},{"title":"C","text":[]}],"civ_keys":{2:"custom-c"}}
 g.vis=Art.new()
 g.profile.name="Private commander"
 g.high_contrast_health=true
 g.terrain_surface="snow"
 g.profile.count=12
 g.profile.mode=1
 g.profile.map=1
 g.profile.civ=2
 g.profile.god=true
 g.profile.size=4
 g.profile.level=2
 g.profile.era=3
 g.profile.resources=3
 g.profile.pop=8
 g.profile.victory=g.PROSPERITY
 g.profile.minutes=4
 g.profile.reveal=1
 g.profile.speed=1
 g.profile.map_seed="0"
 g.profile.seatResources={"0":25,"11":400}
 g.profile.aiTargets={"0":50,"11":500}
 g.ensure_seats()
 for i in 12:g.profile.seats[i].team=i%6+1
 g.profile.seats[3].civ=0
 g.profile.seats[4].civ=1
 var original=g.profile.duplicate(true)
 var code=Share.export_code(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check("Private commander" not in code and "snow" not in code and "high_contrast" not in code,"Personal identity or preferences exported")
 var valid=decode(g,code)
 check(valid.ok and valid.missing.is_empty(),"Valid code must decode")
 for k in Presets.KEYS+["god","seats","map_seed","seatResources","aiTargets"]:check(valid.settings[k]==original[k],"Roundtrip setting: "+k)
 check(not JSON.parse_string(code).setup.has("expandedPowerbook"),"Ordinary code includes optional expansion")
 g.profile.expandedPowerbook=true
 var expanded=Share.export_code(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(decode(g,expanded).settings.expandedPowerbook,"Expanded setup code roundtrip")
 var malformed=JSON.parse_string(expanded);malformed.setup.expandedPowerbook="true";bad(g,malformed,"Malformed expanded toggle accepted")
 check(not decode(g,code).settings.expandedPowerbook,"Old setup did not default expansion off")
 g.profile.expandedPowerbook=false
 var packet=JSON.parse_string(code)
 check(packet.version==1 and packet.setup.civ_name=="custom:custom-c" and packet.setup.seats[0].nation_name=="custom:custom-c","Stable custom identity and version")
 check(not decode(g,"{not json").ok and not decode(g,"").ok and not decode(g,"x".repeat(Share.MAX_CODE_LENGTH+1)).ok,"Malformed, blank and oversized codes rejected")
 var copy=packet.duplicate(true);copy.version=0;bad(g,copy,"Legacy version rejected")
 copy=packet.duplicate(true);copy.version=2;bad(g,copy,"Future version rejected")
 copy=packet.duplicate(true);copy.erase("format");bad(g,copy,"Legacy unversioned data rejected")
 copy=packet.duplicate(true);copy.setup.name="Someone";bad(g,copy,"Unexpected identity field rejected")
 copy=packet.duplicate(true);copy.setup.erase("map_seed");bad(g,copy,"Missing required seed field rejected")
 for value in ["-1","2147483647",42]:
  copy=packet.duplicate(true);copy.setup.map_seed=value;bad(g,copy,"Bad seed rejected")
 for value in [-1,999,1.5,"2"]:
  copy=packet.duplicate(true);copy.setup.count=value;bad(g,copy,"Bad player count rejected")
 for value in [-1,4,3.5,"3"]:
  copy=packet.duplicate(true);copy.setup.victory=value;bad(g,copy,"Bad victory selection rejected")
 for value in [-1,5,2.5,"2"]:
  copy=packet.duplicate(true);copy.setup.minutes=value;bad(g,copy,"Bad race goal index rejected")
 copy=packet.duplicate(true);copy.setup.seats[1].color=copy.setup.seats[0].color;bad(g,copy,"Duplicate seat colours rejected")
 copy=packet.duplicate(true);copy.setup.seats[2].team=7;bad(g,copy,"Invalid team rejected")
 copy=packet.duplicate(true);copy.setup.seats[2].bot=true;bad(g,copy,"Unexpected multiplayer seat rejected")
 copy=packet.duplicate(true);copy.setup.seats.pop_back();bad(g,copy,"Truncated roster rejected")
 copy=packet.duplicate(true);copy.setup.seats[0].nation_name="B";bad(g,copy,"Conflicting host nation rejected")
 copy=packet.duplicate(true);copy.setup.map_name="x".repeat(129);bad(g,copy,"Oversized map reference rejected")
 copy=packet.duplicate(true);copy.setup.seatResources={}
 check(decode(g,JSON.stringify(copy)).ok and decode(g,JSON.stringify(copy)).settings.seatResources=={},"Optional empty starting-resource settings accepted")
 copy=packet.duplicate(true);copy.setup.erase("seatResources")
 check(decode(g,JSON.stringify(copy)).ok and decode(g,JSON.stringify(copy)).settings.seatResources=={},"Older code without handicaps defaults to normal")
 copy=packet.duplicate(true);copy.setup.seatResources={"0":100,"11":400}
 check(decode(g,JSON.stringify(copy)).settings.seatResources=={"11":400},"Default 100 percent removed from canonical mapping")
 for invalid in [{"01":25},{"12":25},{"0":24},{"0":401},{"0":"50"},{"0":50.5},{"-1":50},{"0":true}]:
  copy=packet.duplicate(true);copy.setup.seatResources=invalid;bad(g,copy,"Invalid optional starting-resource settings rejected")
 copy=packet.duplicate(true);copy.setup.seatResources={"0":50}
 var handicap=decode(g,JSON.stringify(copy))
 if g.DEFAULTS.has("seatResources"):check(handicap.ok and handicap.settings.seatResources=={"0":50},"Optional handicap preserved")
 else:check(not handicap.ok,"Unsupported nonempty optional settings rejected")
 copy=packet.duplicate(true);copy.setup.map_seed=""
 var random_code=JSON.stringify(copy)
 check(decode(g,random_code).settings.map_seed=="","Blank seed remains random")
 copy=packet.duplicate(true);copy.setup.map_name="Uninstalled map";copy.setup.map=18
 copy.setup.civ_name="custom:gone";copy.setup.civ=25
 copy.setup.seats[0].nation_name="custom:gone";copy.setup.seats[0].civ=25
 var missing=decode(g,JSON.stringify(copy))
 check(missing.ok and "custom:gone" in missing.missing and "Uninstalled map" in missing.missing and missing.settings.map==g.DEFAULTS.map and missing.settings.civ==g.DEFAULTS.civ,"Missing installed content uses stable-name fallback")
 var reordered=Share.decode(code,g.DEFAULTS,g.preset_limits(),["custom:custom-c","B","A"],["Heartland","Coast","Team Islands"])
 check(reordered.ok and reordered.settings.map==0 and reordered.settings.civ==0 and reordered.settings.seats[3].civ==2,"Names survive reordered content")
 # Open actual setup controls, not standalone mock UI.
 g.setup_ui()
 press(g,"Presets & share")
 press(g,"Share setup…")
 check(g.page=="share_setup" and find(g,"Apply setup").disabled,"Share page requires validation")
 for c in g.ui.get_children():check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(c.position,c.size)),"Share control outside 1024×600")
 press(g,"Copy current")
 check(g.share_box.text==code and g.profile==original,"Copy current uses actual settings without mutation")
 # Editing text blocks prior validation and cannot inject commands.
 set_code(g,code)
 press(g,"Validate code")
 check(not find(g,"Apply setup").disabled and g.profile==original and "Prosperity" in g.share_notice and "80,000 points" in g.share_notice and "2 active resource handicaps" in g.share_notice,"Validation shows actual race goal without mutation")
 g.share_setup_ui()
 check(g.share_box.text==code and not find(g,"Apply setup").disabled,"Rebuilding the share page preserves validated text")
 set_code(g,"broken")
 check(find(g,"Apply setup").disabled,"Changing the code invalidates the validation")
 g.apply_setup_share()
 check(g.profile==original and g.page=="share_setup","Invalid direct apply cannot change profile")
 press(g,"Validate code")
 check(find(g,"Apply setup").disabled and g.share_notice.begins_with("Invalid"),"Clear error and disabled apply")
 var key=InputEventKey.new();key.keycode=KEY_F8;key.pressed=true
 var sent=g.messages.size()
 g._unhandled_input(key)
 check(g.messages.size()==sent and g.page=="share_setup","Gameplay shortcuts blocked during editing")
 # A valid import replaces only the setup, not identity/display or watch mode.
 g.profile.name="Other commander"
 g.profile.map=0;g.profile.civ=1;g.profile.count=2;g.profile.map_seed="42";g.profile.seatResources={"1":300};g.profile.aiTargets={"1":200}
 g.watching=true
 set_code(g,code)
 press(g,"Validate code")
 press(g,"Apply setup")
 check(g.page=="setup" and g.viewer() and g.profile.name=="Other commander" and g.high_contrast_health and g.terrain_surface=="snow","Import preserves identity, display and viewer mode")
 for k in Presets.KEYS+["god","seats","map_seed","seatResources","aiTargets"]:check(g.profile[k]==original[k],"Imported setup "+k)
 check(g.messages.back().op=="preview" and g.messages.back().seed==0 and g.messages.back().map==1 and g.messages.back().count==12,"Imported setup drives actual preview with seed zero")
 g.start_setup()
 var launch=g.messages.back()
 check(launch.op=="solo" and launch.watch and launch.seed==0 and launch.map==1 and launch.count==12 and launch.seats==original.seats and launch.victory=="prosperity" and launch.minutes==90 and not launch.god and launch.handicaps==[25,100,100,100,100,100,100,100,100,100,100,400] and launch.aiTargets==[50,0,0,0,0,0,0,0,0,0,0,500],"Imported setup drives actual watched race launch with goal and God restriction")
 g.setup_ui();press(g,"Presets & share");press(g,"Share setup…")
 set_code(g,random_code);press(g,"Validate code");press(g,"Apply setup")
 check(g.profile.map_seed=="" and g.messages.back().seed==g.local_map_seed(),"Random share draws actual fresh preview seed")
 var chosen=g.local_map_seed()
 g.start_setup()
 check(g.messages.back().seed==chosen,"Random share launch uses preview seed")
 # A special objective code keeps its hidden normal goal but cannot
 # accidentally present or launch as a Prosperity match.
 g.watching=false
 g.setup_ui();press(g,"Presets & share");press(g,"Share setup…")
 var special=packet.duplicate(true)
 special.setup.mode=g.REGICIDE
 set_code(g,JSON.stringify(special));press(g,"Validate code")
 check("Regicide" in g.share_notice and "80,000 points" not in g.share_notice,"Special scenario summary overrides normal goal")
 press(g,"Apply setup")
 check(g.profile.mode==g.REGICIDE and g.profile.victory==g.PROSPERITY and g.profile.minutes==4,"Special code preserves hidden normal settings")
 g.start_setup()
 check(g.messages.back().mode==g.REGICIDE and g.messages.back().god and g.messages.back().seed==0 and g.messages.back().handicaps[0]==25 and g.messages.back().handicaps[11]==400 and g.messages.back().aiTargets[0]==0 and g.messages.back().aiTargets[11]==500,"Imported special launch remains special, preserving allowed handicaps and prior God preference")
 g.setup_ui();press(g,"Presets & share");press(g,"Share setup…")
 special.setup.mode=g.DEATH_MATCH
 set_code(g,JSON.stringify(special));press(g,"Validate code")
 check("Handicaps ignored" in g.share_notice,"Fixed-stock mode explains retained but inactive handicaps")
 press(g,"Apply setup")
 g.start_setup()
 check(g.messages.back().mode==g.DEATH_MATCH and not g.messages.back().has("handicaps") and g.profile.seatResources==original.seatResources and not g.messages.back().has("aiTargets") and g.profile.aiTargets==original.aiTargets,"Fixed-stock launch suppresses handicaps without discarding saved values")
 g.setup_ui();press(g,"Presets & share");press(g,"Share setup…")
 var ordinary=packet.duplicate(true)
 ordinary.setup.victory=2;ordinary.setup.mode=0;ordinary.setup.erase("seatResources");ordinary.setup.erase("aiTargets")
 set_code(g,JSON.stringify(ordinary));press(g,"Validate code")
 check("90 minutes" in g.share_notice and "Prosperity" not in g.share_notice and "resource handicaps" not in g.share_notice,"Ordinary time code does not show race or inactive resource adjustments")
 press(g,"Apply setup")
 g.start_setup()
 check(g.messages.back().victory=="time" and g.messages.back().god and not g.messages.back().has("handicaps") and g.profile.seatResources.is_empty() and g.profile.aiTargets.is_empty() and not g.messages.back().has("aiTargets"),"Legacy share clears prior handicaps and restores ordinary victory")
 g.setup_ui();press(g,"Presets & share");press(g,"Share setup…")
 set_code(g,JSON.stringify(copy));press(g,"Validate code")
 check("Missing map/nation" in g.share_notice and not find(g,"Apply setup").disabled,"Missing content warning before explicit apply")
 key.keycode=KEY_ESCAPE;g._unhandled_input(key)
 check(g.page=="presets","Escape cancels share page")
 g.queue_free()
 await process_frame
 if not failures:print("Pass: versioned setup sharing, strict malformed/oversized validation, identity isolation, stable references, explicit apply, seeds and actual preview/launch")
 quit(int(failures>0))
