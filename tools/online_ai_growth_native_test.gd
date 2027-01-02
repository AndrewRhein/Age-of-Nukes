extends SceneTree
class Field extends "res://main.gd":
 var requests=[]
 func _ready():pass
 func _process(_dt):pass
 func save_profile():pass
 func send(_packet):pass
 func lobby_ui():pass
 func request(action,args={},scope:Dictionary={}):requests.append({"action":action,"args":args.duplicate(true),"scope":scope.duplicate(true)})
var failures=0
func check(ok,why):
 if not ok:
  printerr(why)
  failures+=1
func _init():run.call_deferred()
func use_size(g,size_value):
 root.size=Vector2i(size_value);root.content_scale_size=Vector2i(size_value)
 g.size=size_value
 await process_frame;await process_frame;await process_frame
func panel_bounds(p):
 var screen=Rect2(Vector2.ZERO,p.get_viewport().get_visible_rect().size)
 var bounds=p.panel.get_global_rect()
 if not screen.encloses(bounds):return false
 for n in p.checks.values()+p.match_checks.values()+[p.growth_picker,p.growth_note,p.enable_button,p.reset_button,p.cancel_button,p.apply_button]:
  if is_instance_valid(n) and n.is_visible_in_tree() and not bounds.encloses(n.get_global_rect()):return false
 return true
func check_all_sizes(g,p,state):
 for size_value in [Vector2(1024,600),Vector2(1280,720),Vector2(1600,900),Vector2(1920,1080)]:
  await use_size(g,size_value)
  check(panel_bounds(p),state+" settled actual bounds at "+str(size_value))
 await use_size(g,Vector2(1024,600))
 check(panel_bounds(p),state+" settled actual bounds after resize back to 1024x600")
func physical_click(button):
 check(is_instance_valid(button) and button.is_visible_in_tree() and not button.disabled,"Native physical button unavailable")
 if not is_instance_valid(button) or button.disabled:return
 var pt=button.get_global_rect().get_center()
 var motion=InputEventMouseMotion.new();motion.position=pt;motion.global_position=pt;root.push_input(motion,true);await process_frame
 for down in [true,false]:
  var event=InputEventMouseButton.new();event.button_index=MOUSE_BUTTON_LEFT;event.position=pt;event.global_position=pt;event.pressed=down;root.push_input(event,true)
  await process_frame
 await process_frame
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.db={"maps":["Coast"],"nations":[["A"],["B"]]}
 g.profile=g.DEFAULTS.duplicate(true)
 g.profile.mode=0;g.profile.level=1
 g.profile.seats=[]
 for i in 12:g.profile.seats.append({"civ":i%2,"team":0,"color":i,"bot":false})
 var original=g.profile.duplicate(true)
 g.page="lobby";g.lobby={};g.opening=false
 await use_size(g,Vector2(1024,600))
 g.open_shared_rules(false)
 await process_frame
 var panel=g.local_playtest_panel
 check(is_instance_valid(panel) and panel.selected_growth()==0,"Host default Automatic")
 await check_all_sizes(g,panel,"Automatic")
 check(panel_bounds(panel),"Host panel fits 1024x600")
 panel.growth_picker.select(1);panel.growth_picker.item_selected.emit(1)
 check(panel.selected_growth()==300 and not panel.apply_button.disabled,"Explicit 300 opt-in")
 await check_all_sizes(g,panel,"300 opt-in")
 panel.checks["finiteFarms"].button_pressed=true
 panel.update_growth_scope()
 check(panel.apply_button.disabled,"Incompatible Standard-only rules block Host")
 await check_all_sizes(g,panel,"300 conflict")
 panel.confirm()
 check(g.requests.is_empty(),"Conflicting host panel sends nothing")
 panel.reset_defaults()
 check(panel.selected_growth()==0 and not panel.apply_button.disabled,"Reset returns Automatic")
 panel.growth_picker.select(1);panel.growth_picker.item_selected.emit(1)
 await use_size(g,Vector2(1280,720))
 check(panel_bounds(panel),"Host panel fits 1280x720")
 await physical_click(panel.apply_button)
 check(g.requests.size()==1 and g.requests[0].action=="create","Actual host create option")
 if g.requests.size()!=1:quit(1);return
 var opts=g.requests[0].args
 check(opts.get("aiGrowthTarget",0)==300 and opts.mode==1 and opts.level==2,"Explicit target hosts Hardest Conquest")
 check(g.profile==original,"No profile/local player-setting persistence")
 await process_frame
 g.opening=false;g.lobby={}
 g.open_shared_rules(false)
 await process_frame
 panel=g.local_playtest_panel
 check(panel.selected_growth()==0,"New host draft resets Automatic")
 panel.growth_picker.select(1);panel.growth_picker.item_selected.emit(1)
 await physical_click(panel.cancel_button)
 await process_frame
 check(g.requests.size()==1,"Cancel target sends nothing")
 g.open_shared_rules(false)
 await process_frame
 panel=g.local_playtest_panel
 check(panel.selected_growth()==0,"After Cancel new host remains Automatic")
 await check_all_sizes(g,panel,"Automatic reopened")
 await physical_click(panel.apply_button)
 check(g.requests.size()==2 and not g.requests[1].args.has("aiGrowthTarget") and g.requests[1].args.mode==0 and g.requests[1].args.level==1,"Automatic retains existing host setup")
 check(g.profile==original,"Automatic and opted host never mutate local profile")
 await process_frame
 g.opening=false
 var room_opts=opts.duplicate(true)
 for i in room_opts.seats.size():room_opts.seats[i].bot=i>=2
 g.lobby={"seat":1,"room":{"options":room_opts,"players":[{"name":"Host"},{"name":"Guest"}]}}
 g.table=g.table_from_options(room_opts)
 check(g.room_options(g.table).get("aiGrowthTarget",0)==300,"Exact native table/options roundtrip")
 g.open_shared_rules(true)
 await process_frame
 panel=g.local_playtest_panel
 check(panel.selected_growth()==300 and panel.growth_picker.disabled and not panel.apply_button.visible,"Guest target is read-only")
 await check_all_sizes(g,panel,"Guest read-only 300")
 check(panel_bounds(panel),"Guest read-only panel fits")
 await physical_click(panel.cancel_button)
 await process_frame
 g.set_rule("mode",0);g.set_rule("level",1)
 check(g.table.mode==1 and g.table.level==2,"Locked target mode and difficulty")
 check(g.setup_problem().contains("at most 8"),"12 actual participants explicit Start refusal")
 for i in range(8,12):g.table.seats[i].bot=false
 check(g.setup_problem()=="","8 actual participants allowed; configured slots retained")
 for i in range(8,10):g.table.seats[i].bot=true
 check(g.setup_problem().contains("at most 8"),"10 actual participants explicit refusal")
 g.table.erase("aiGrowthTarget")
 check(g.setup_problem()=="","Automatic retains ordinary room range")
 g.queue_free()
 await process_frame
 if failures:quit(1)
 else:
  print("Pass: native host Automatic/300 draft, exact Hardest Conquest option, Standard conflict, reset/Cancel/profile isolation, read-only guest, four settled viewport bounds with real physical Host/Cancel and 8/10/12 actual participant guard.")
  quit(0)
