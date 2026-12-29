extends SceneTree
const Presets=preload("res://match_presets.gd")
const Handicap=preload("res://seat_resources.gd")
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
func select_player(g,i):
 g.handicap_picker.select(i)
 g.handicap_picker.item_selected.emit(i)
func type_value(g,value):
 g.handicap_edit.text=value
 g.handicap_edit.text_changed.emit(value)
func _init():run.call_deferred()
func run():
 check(Handicap.parse("25")==25 and Handicap.parse("400")==400 and Handicap.parse("100")==100,"Exact percentage boundaries")
 for invalid in ["24","401","1.5","+100","1000","abc",""]:
  check(Handicap.parse(invalid)==-1,"Invalid setting "+invalid)
 check(Handicap.normalized({"0":25,"1":100,"2":400.0,"3":24,"12":400,"01":50,"4":"50","5":125.5})=={"0":25,"2":400},"Normalize valid canonical keys and legacy")
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600)
 g.db={"maps":["Coast","Heartland","Team Islands"],"nations":[["A"],["B"],["Custom C"]],"doctrines":[{"title":"A","text":[]},{"title":"B","text":[]},{"title":"C","text":[]}]}
 g.vis=Art.new()
 g.profile=g.DEFAULTS.duplicate(true)
 g.profile.count=12
 g.profile.map_seed="42"
 g.setup_ui()
 var launch=find(g,"Advanced")
 check(launch!=null,"Advanced handicap control")
 if launch==null:quit(1);return
 # Reserve space for the map heading and leave its subtitle unblocked.
 var side=g.side_panel()
 check(launch.position.x>=side.position.x and launch.position.x+launch.size.x<side.end.x and launch.position.y+launch.size.y<=side.position.y+34,"Handicap button fits the map header")
 for c in g.ui.get_children():
  if c is Label and c.position.x>=side.position.x and absf(c.position.y-side.position.y-5)<1:
   check(c.position.x+c.size.x<=launch.position.x,"Map title is not obscured")
 launch.pressed.emit()
 check(g.page=="handicaps" and g.handicap_picker.item_count==12,"Twelve selectable players")
 for c in g.ui.get_children():
  check(c.position.x>=0 and c.position.y>=0 and c.position.x+c.size.x<=1024 and c.position.y+c.size.y<=600,"Editor fits 1024×600")
 type_value(g,"25")
 check(g.profile.seatResources.is_empty() and g.handicap_draft=={"0":25},"Edits are drafts")
 type_value(g,"401")
 check(g.handicap_save.disabled and "25 to 400" in g.handicap_feedback.text,"Explicit invalid feedback")
 select_player(g,11)
 check(g.handicap_seat==0,"Cannot silently discard invalid edit")
 type_value(g,"25")
 select_player(g,11)
 type_value(g,"400")
 check(g.handicap_draft=={"0":25,"11":400},"Independent first and last players")
 find(g,"Save settings").pressed.emit()
 check(g.page=="setup" and g.profile.seatResources=={"0":25,"11":400},"Saved profile")
 var captured=Presets.capture(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(captured.seatResources==g.profile.seatResources,"Preset captures adjustments")
 captured.erase("seatResources")
 check(Presets.restore(captured,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).settings.seatResources=={},"Legacy preset inherits normal")
 g.set_color(11,0)
 check(g.profile.seatResources=={"11":25,"0":400},"Changing visual color keeps the player adjustment")
 var hidden=g.profile.seatResources.duplicate(true)
 g.close_seat(11)
 g.set_count(12)
 check(g.profile.seatResources==hidden and g.profile.seats[11].color==0,"Removed player retains handicap when reopened")
 g.start_setup()
 check(g.sent.back().handicaps[0]==25 and g.sent.back().handicaps[11]==400 and g.sent.back().handicaps.size()==12,"Actual Solo packet preserves seat order")
 g.setup_ui()
 g.watching=true
 g.setup_ui()
 g.start_setup()
 check(g.sent.back().watch and g.sent.back().handicaps[11]==400,"Watch launch sends the same adjustments")
 g.setup_ui()
 find(g,"Advanced").pressed.emit()
 find(g,"Reset all").pressed.emit()
 find(g,"Cancel").pressed.emit()
 check(g.profile.seatResources.size()==2,"Cancel retains all saved values")
 find(g,"Advanced").pressed.emit()
 find(g,"Reset player").pressed.emit()
 find(g,"Save settings").pressed.emit()
 check(g.profile.seatResources=={"0":400},"Reset selected player only")
 find(g,"Advanced").pressed.emit()
 find(g,"Reset all").pressed.emit()
 find(g,"Save settings").pressed.emit()
 check(g.profile.seatResources.is_empty(),"Reset all restores default")
 g.start_setup()
 check(not g.sent.back().has("handicaps"),"Default launch packet unchanged")
 g.watching=false
 for mode in [2,3,4,6]:
  g.profile.mode=mode
  g.profile.seatResources={"0":25}
  g.setup_ui()
  check(find(g,"Advanced")==null,"No control in fixed mode "+str(mode))
  g.start_setup()
  check(not g.sent.back().has("handicaps"),"No modified stock in fixed mode: "+str(mode))
 g.profile.mode=0
 g.page="lobby"
 check(not g.local_handicap_control(),"No multiplayer editor")
 g.queue_free()
 await process_frame
 if not failures:print("Pass: local handicap editor, 12 seats, narrow layout, invalid input, color swaps, profile/preset, solo/watch packets and fixed modes")
 quit(int(failures>0))
