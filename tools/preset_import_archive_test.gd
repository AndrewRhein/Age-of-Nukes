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
func names(g):
 return g.ui.get_children().filter(func(n):return n is LineEdit and not n.is_queued_for_deletion())
func nth(g,caption,at):
 var choices=g.ui.get_children().filter(func(n):return n is Button and n.text==caption and not n.is_queued_for_deletion())
 return choices[at] if at>=0 and at<choices.size() else null
func archive_name(g,value):
 var boxes=names(g)
 check(boxes.size()==1,"actual archive name input")
 if boxes.size()!=1:return
 boxes[0].text=value;boxes[0].text_changed.emit(value);await process_frame
func archive_open(g,code):
 await click_named(g,"Share setup…")
 await native_code(g,code)
 await click_named(g,"Save as preset…")
 return g.page=="share_archive"
func assert_current(g,current,rules):
 return g.profile==current and g.local_playtest_rules==rules and not g.messages.any(func(p):return p.get("op","")=="solo")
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
 g.ensure_seats();g.local_playtest_rules={"finiteFarms":true,"unifiedRoads":true};g.local_playtest_draft_initialized=true
 g.setup_ui();await process_frame
 var current=g.profile.duplicate(true);var rules=g.local_playtest_rules.duplicate(true)
 await click_named(g,"Presets & share")
 names(g)[0].text="Local economy A";await click_named(g,"Save new")
 check(FileAccess.file_exists(path) and g.match_presets[0].name=="Local economy A" and assert_current(g,current,rules),"actual existing named A saved without changing current")
 var prior_bytes=FileAccess.get_file_as_bytes(path);var prior_slots=g.match_presets.duplicate(true)
 var incoming=current.duplicate(true)
 incoming.map=14;incoming.count=6;incoming.size=3;incoming.map_seed="222";incoming.seatResources={"0":200,"1":50};incoming.seatWorkers={"0":12,"1":16};incoming.gatherPace=150;incoming.depositAbundance=200;incoming.aiEconomy={"1":3}
 var code=Share.export_code(incoming,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 await click_named(g,"Share setup…");await native_code(g,code)
 check(g.share_validated.get("ok",false) and assert_current(g,current,rules),"actual validated import leaves A unchanged")
 var imported=g.share_validated.settings.duplicate(true)
 # Edited share text disables both actions and direct stale invocation.
 g.share_box.text=code+"x";g.share_box.text_changed.emit();await process_frame
 check(named(g,"Save as preset…").disabled and g.share_apply.disabled,"edited text invalidates prior archive permission")
 g.open_share_archive();check(g.page=="share_setup" and FileAccess.get_file_as_bytes(path)==prior_bytes,"direct stale open rejected")
 await native_code(g,code);await click_named(g,"Save as preset…")
 check(g.page=="share_archive" and g.share_archive_slot==1 and named(g,"Save preset").disabled,"first empty slot selected, explicit nonempty name required")
 await archive_name(g,"Canceled import")
 var escape=InputEventKey.new();escape.keycode=KEY_ESCAPE;escape.pressed=true;root.push_input(escape,true);await process_frame
 escape=InputEventKey.new();escape.keycode=KEY_ESCAPE;escape.pressed=false;root.push_input(escape,true);await process_frame
 check(g.page=="share_setup" and g.share_checked_text==code and g.share_box.text==code and FileAccess.get_file_as_bytes(path)==prior_bytes and assert_current(g,current,rules),"actual Cancel keeps code and current A unchanged")
 await click_named(g,"Save as preset…");await archive_name(g,"Stale import")
 g.share_text=code+"x";await click_named(g,"Save preset")
 check(g.page=="share_archive" and "Code changed" in g.share_archive_notice and g.match_presets==prior_slots and FileAccess.get_file_as_bytes(path)==prior_bytes,"stale exact validation rejected at Save")
 await click_named(g,"Cancel")
 check(g.page=="share_setup" and g.share_apply.disabled and named(g,"Save as preset…").disabled,"stale Cancel returns to unvalidated code")
 await native_code(g,code);await click_named(g,"Save as preset…");await archive_name(g,"Shared economy B")
 # Actual native archive page retains selected slot/name/controls at three sizes.
 for dims in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=dims;g.size=Vector2(dims);g.share_archive_ui();await process_frame
  check(g.share_archive_slot==1 and names(g)[0].text=="Shared economy B" and not named(g,"Save preset").disabled,"archive draft retained at "+str(dims))
  for node in g.ui.get_children():
   if node is Control and not node.is_queued_for_deletion():check(Rect2(Vector2.ZERO,Vector2(dims)).encloses(node.get_global_rect()),"archive control fits "+str(dims))
 # Real atomic writer failure, not a mocked return. Prior file bytes remain exact.
 var parent=path.get_base_dir()
 check(OS.execute("chmod",["a-w",parent,path])==0,"controlled read-only preset directory")
 await click_named(g,"Save preset")
 check(g.page=="share_archive" and g.share_archive_name=="Shared economy B" and g.share_archive_slot==1 and "Could not save preset" in g.share_archive_notice,"actual failure retains retryable draft")
 check(g.match_presets==prior_slots and FileAccess.get_file_as_bytes(path)==prior_bytes and assert_current(g,current,rules),"actual error leaves exact prior file, slots and current A")
 check(OS.execute("chmod",["u+w",parent,path])==0,"restore writable preset directory")
 await click_named(g,"Save preset")
 check(g.page=="presets" and g.match_presets[1].name=="Shared economy B" and "Current setup unchanged" in g.presets_notice and assert_current(g,current,rules),"actual successful retry archives B without Apply")
 var cfg=ConfigFile.new();check(cfg.load(path)==OK,"actual file loaded")
 var saved=Presets.read(cfg)
 check(saved[0]==prior_slots[0] and Presets.restore(saved[1].setup,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).settings==imported,"actual file keeps A and exact imported B")
 # Missing portable stable names must remain archived rather than being
 # silently replaced with the currently installed fallback names.
 var missing=JSON.parse_string(code)
 missing.setup.map_name="QA Missing Map"
 missing.setup.civ_name="custom:qa-missing"
 missing.setup.seats[0].nation_name="custom:qa-missing"
 var missing_code=JSON.stringify(missing)
 check(await archive_open(g,missing_code),"actual missing content archive page")
 check("QA Missing Map" in g.share_validated.missing and "custom:qa-missing" in g.share_validated.missing,"existing missing content warnings")
 var picker=null
 for node in g.ui.get_children():
  if node is OptionButton and not node.is_queued_for_deletion():picker=node;break
 check(is_instance_valid(picker) and picker.item_count==4 and picker.get_item_text(2)=="Slot 5 — empty","actual empty-slot selector excludes occupied slots")
 picker.select(2);picker.item_selected.emit(2);await process_frame
 check(g.share_archive_slot==4,"actual alternate empty slot selected")
 await archive_name(g,"Missing refs");await click_named(g,"Save preset")
 check(g.page=="presets" and g.match_presets[2]==null and g.match_presets[4].setup.map_name=="QA Missing Map" and g.match_presets[4].setup.civ_name=="custom:qa-missing" and g.match_presets[4].setup.seats[0].nation_name=="custom:qa-missing","original portable refs archived exactly in chosen alternate slot")
 var aug_maps=g.db.maps.duplicate();aug_maps.append("QA Missing Map")
 var aug_nations=g.preset_nations();aug_nations.append("custom:qa-missing")
 var lim=g.preset_limits();lim.map=aug_maps.size();lim.civ=aug_nations.size()
 var restored=Presets.restore(g.match_presets[4].setup,g.DEFAULTS,lim,aug_nations,aug_maps)
 check(restored.missing.is_empty() and int(restored.settings.map)==aug_maps.size()-1 and int(restored.settings.civ)==aug_nations.size()-1,"stable refs resolve when content becomes available")
 # Fill remaining empty slots via existing explicit named Save new controls.
 for i in [2,3,5]:
  names(g)[i].text="Existing "+str(i)
  await click_named(g,"Save new")
 var full_bytes=FileAccess.get_file_as_bytes(path);var full_slots=g.match_presets.duplicate(true)
 check(await archive_open(g,code),"full slots archive page accessible")
 check(g.share_archive_slot==-1 and named(g,"Save preset").disabled and g.ui.get_children().any(func(node):return node is Label and "All six preset slots" in node.text),"full slots explicitly explained, no overwrite")
 g.save_share_archive()
 check(g.match_presets==full_slots and FileAccess.get_file_as_bytes(path)==full_bytes and assert_current(g,current,rules),"full/direct Save cannot overwrite current file or A")
 await click_named(g,"Cancel");await click_named(g,"Back")
 # Rapid explicit switching is still possible, and the stored imported
 # setup carries all exact neutral launch settings.
 await button_click(nth(g,"Load",1))
 check(g.page=="setup" and g.profile.map_seed=="222" and g.profile.gatherPace==150 and g.profile.depositAbundance==200,"explicit named B load")
 g.start_setup();var launch=g.messages.back()
 check(launch.op=="solo" and int(launch.map)==14 and int(launch.count)==6 and int(launch.seed)==222 and launch.handicaps[0]==200 and launch.handicaps[1]==50 and launch.seatWorkers[0]==12 and launch.seatWorkers[1]==16 and int(launch.gatherPace)==150 and int(launch.depositAbundance)==200 and int(launch.aiEconomy[1])==3,"actual B launch envelope exact neutral rules")
 g.setup_ui();await click_named(g,"Presets & share");await button_click(nth(g,"Load",0))
 g.start_setup();launch=g.messages.back()
 check(launch.op=="solo" and int(launch.map)==0 and int(launch.count)==4 and int(launch.seed)==111 and launch.handicaps[0]==150 and launch.seatWorkers[0]==5 and int(launch.gatherPace)==50 and int(launch.depositAbundance)==150 and int(launch.aiEconomy[1])==1,"actual A launch envelope exact after switching")
 print("Pass: native validated Save as preset without Apply, exact current A/draft, actual file fail/retry, stale/cancel/full slots, three sizes, original missing refs, rapid A/B exact neutral launch")
 g.queue_free();await process_frame
 quit(int(failures>0))
