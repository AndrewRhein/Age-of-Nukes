extends "res://tools/scenario_native_tcp_qa.gd"
const Share=preload("res://setup_share.gd")
const Presets=preload("res://match_presets.gd")
class LocalArt:
 var base_palette=[]
 func _init(db):
  for c in db.colors:base_palette.append(Color(c))
class LocalField extends "res://main.gd":
 var messages=[]
 func _ready():pass
 func _process(_dt):pass
 func send(packet):messages.append(packet.duplicate(true))
 func save_profile():return OK
func named(g,caption):
 for n in g.ui.get_children():
  if n is Button and n.text==caption and not n.is_queued_for_deletion():return n
 return null
func click_named(g,caption):
 await button_click(named(g,caption))
func native_code(g,code):
 g.share_box.text=code;g.share_box.text_changed.emit();await process_frame
 await click_named(g,"Validate code")
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var data_root=OS.get_environment("XDG_DATA_HOME");var path=ProjectSettings.globalize_path("user://match_presets.cfg")
 if not data_root.begins_with("/tmp/check-") or not path.begins_with(data_root+"/") or FileAccess.file_exists(path):check(false,"isolated hosted preset fixture required");quit(1);return
 var g=LocalField.new()
 for n in [g.world,g.camera,g.hud,g.lens,g.ui,g.dash,g.chart]:g.add_child(n)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"));g.vis=LocalArt.new(g.db)
 g.size=Vector2(1024,600);g.profile.name="Private local setup"
 g.profile.mode=0;g.profile.map=0;g.profile.count=4;g.profile.size=1;g.profile.map_seed="111";g.profile.god=false
 g.profile.seatResources={"0":150};g.profile.seatWorkers={"0":5};g.profile.gatherPace=50;g.profile.depositAbundance=150;g.profile.aiEconomy={"1":1}
 g.ensure_seats()
 g.local_playtest_rules={"finiteFarms":true,"unifiedRoads":true};g.local_playtest_draft_initialized=true
 g.setup_ui();await process_frame
 var current=g.profile.duplicate(true);var current_rules=g.local_playtest_rules.duplicate(true)
 var incoming=current.duplicate(true)
 incoming.map=14;incoming.count=6;incoming.size=3;incoming.map_seed="222";incoming.seatResources={"0":200,"1":50};incoming.seatWorkers={"0":12,"1":16};incoming.gatherPace=150;incoming.depositAbundance=200;incoming.aiEconomy={"1":3}
 var code=Share.export_code(incoming,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 await click_named(g,"Presets & share");await click_named(g,"Share setup…")
 await native_code(g,code)
 check(g.share_validated.get("ok",false) and g.profile==current and g.local_playtest_rules==current_rules,"actual validated import safe before Apply")
 var imported=g.share_validated.settings.duplicate(true)
 check(imported.map==14 and imported.count==6 and imported.map_seed=="222" and imported.seatResources==incoming.seatResources and imported.seatWorkers==incoming.seatWorkers and imported.gatherPace==150 and imported.depositAbundance==200 and imported.aiEconomy==incoming.aiEconomy,"all imported neutral economy choices validated")
 var buttons=g.ui.get_children().filter(func(n):return n is Button and not n.is_queued_for_deletion()).map(func(n):return n.text)
 check(buttons==["Copy current","Paste code","Validate code","Apply setup","Back"] and not g.share_apply.disabled,"actual share browser has no save-as-preset action")
 await click_named(g,"Back")
 check(g.page=="presets" and g.profile==current and g.local_playtest_rules==current_rules and g.match_presets.all(func(v):return v==null),"Back preserves current but imported setup cannot be kept in a slot")
 await click_named(g,"Share setup…");await native_code(g,code)
 await click_named(g,"Apply setup")
 check(g.page=="setup" and int(g.profile.map)==14 and g.profile.map_seed=="222" and g.profile.seatResources==incoming.seatResources and g.profile.seatWorkers==incoming.seatWorkers and g.local_playtest_rules.is_empty(),"explicit Apply required before imported setup can be saved; prior unsaved draft replaced")
 await click_named(g,"Presets & share")
 var name_boxes=g.ui.get_children().filter(func(n):return n is LineEdit and not n.is_queued_for_deletion())
 name_boxes[0].text="Shared economy setup"
 await click_named(g,"Save new")
 var cfg=ConfigFile.new()
 check(cfg.load(path)==OK,"actual persistent preset file")
 var slots=Presets.read(cfg)
 var stored=Presets.restore(slots[0].setup,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(slots[0].name=="Shared economy setup" and slots.slice(1).all(func(v):return v==null) and stored.settings==imported,"only imported setup saved after replacing current A")
 check(g.profile!=current and g.local_playtest_rules!=current_rules,"original current A and one-match draft have no storage or undo path")
 # Existing saved named preset itself is correct and reusable.
 await click_named(g,"Load")
 check(g.page=="setup" and g.profile.map_seed=="222" and g.profile.gatherPace==150 and g.profile.depositAbundance==200,"actual native named preset loads exact neutral values")
 g.start_setup()
 var launch=g.messages.back()
 check(launch.op=="solo" and int(launch.map)==14 and int(launch.count)==6 and int(launch.seed)==222 and launch.handicaps[0]==200 and launch.handicaps[1]==50 and launch.seatWorkers[0]==12 and launch.seatWorkers[1]==16 and int(launch.gatherPace)==150 and int(launch.depositAbundance)==200 and int(launch.aiEconomy[1])==3,"actual native launch envelope preserves imported economy setup")
 print("PRESET WORKFLOW actual validated import cannot be archived directly; Apply replaces unsaved A (seed111/4 seats/5 workers/50 pace) and clears its one-match draft before named B (seed222/6 seats/12+16 workers/150 pace) can be saved; existing B file/load/launch exact")
 g.queue_free();await process_frame
 quit(int(failures>0))
