extends SceneTree
const Players=preload("res://scenario_players.gd")
var failures=0
var panel
var events=[]
var places=[]
var cancels=0
var selections=[]
var keys=["builtin:france","builtin:united-states","custom:town"]
var names=["France","United States","Custom Town"]
var colors=["Blue","Red","Green","Yellow","Purple","Cyan","Orange","Grey","Pink","Brown","Lime","Maroon"]
var context={}

func check(ok,why):
 if not ok:failures+=1;printerr(why)

func make_seats(count:int,v2:bool)->Array:
 var rows=[]
 for i in count:
  var s={"civ":keys[i%keys.size()],"team":0,"color":i,"bot":i>0,"stock":null,"era":null}
  if v2:s.start=null
  rows.append(s)
 return rows

func choose(picker:OptionButton,i:int):
 picker.select(i)
 picker.item_selected.emit(i)

func frames():
 await process_frame
 await process_frame

func inspect(width:int,height:int):
 panel.size=Vector2(width,height)
 await frames()
 var bounds=panel.get_global_rect()
 check(bounds.size==Vector2(width,height),"Panel exceeded assigned size")
 var right=panel.scroll.get_global_rect().end.x
 for c in [panel.start_status,panel.start_rules,panel.start_notice,panel.place_start,panel.reset_start]+panel.stock_fields:
  if c.is_visible_in_tree():check(c.get_global_rect().end.x<=right+.1,"V2 horizontal overflow: "+str(c.get_global_rect()))
 check(panel.scroll.get_h_scroll_bar().max_value<=panel.scroll.get_h_scroll_bar().page+.1,"V2 needed horizontal scrollbar")

func change_context(value:Dictionary):
 context=value.duplicate(true)
 panel.setup(panel.seats,names,keys,colors,context)

func run():
 panel=Players.new()
 root.add_child(panel)
 panel.changed.connect(func(value):
  events.append(value.duplicate(true));panel.setup(value,names,keys,colors,context);value[0].color=99)
 panel.place_start_requested.connect(func(seat,color):places.append([seat,color]))
 panel.cancel_start_requested.connect(func():cancels+=1)
 panel.selection_changed.connect(func(seat,color):selections.append([seat,color]))
 var v1=make_seats(2,false)
 panel.setup(v1,names,keys,colors)
 await frames()
 check(not panel.start_box.visible and panel.generated_note.visible,"V2 controls leaked into V1")
 panel.place_start.pressed.emit();panel.reset_start.pressed.emit()
 check(places.is_empty() and events.is_empty(),"Hidden V1 controls emitted")
 choose(panel.count_picker,10)
 check(panel.seats.size()==12 and panel.seats.all(func(s):return not s.has("start")),"V1 growth gained V2 fields")
 var v2=make_seats(12,true)
 v2[11].start=[50,75]
 v2[11].stock=[1,2,3,4,5]
 var original=v2.duplicate(true)
 var bases=[]
 for i in 12:bases.append([float(i*3+18)+.5,32.5])
 context={"version":2,"edge":128,"bases":bases}
 panel.setup(v2,names,keys,colors,context)
 choose(panel.seat_picker,11)
 check(panel.start_box.visible and not panel.generated_note.visible and panel.start_status.text.begins_with("Authored tile: 50, 75") and "Validated base: 51.5, 32.5" in panel.start_status.text,"Authored vs actual preview base not distinct")
 check("18–109" in panel.start_rules.text and "32-tile" in panel.start_rules.text and "Dry ground" in panel.start_rules.text,"Actual geometric/validation constraints not shown")
 check(not panel.place_start.disabled and not panel.reset_start.disabled and selections.back()==[11,11],"Selected custom seat controls wrong")
 for layout in [[240,390],[270,390],[360,620]]:
  await inspect(layout[0],layout[1])
 panel.size=Vector2(240,390)
 await frames()
 panel.scroll.ensure_control_visible(panel.stock_fields[4])
 await frames()
 check(panel.scroll.scroll_vertical>0 and panel.scroll.get_global_rect().intersects(panel.stock_fields[4].get_global_rect()),"V2 stock field unreachable after new controls")
 var prior=events.size()
 panel.place_start.pressed.emit()
 check(places==[[11,11]] and events.size()==prior and panel.seats==original,"Place command guessed a coordinate or mutated draft")
 change_context({"version":2,"edge":128,"bases":bases,"placing":[11,11],"notice":"Required opening footprint is blocked; choose another tile."})
 check(panel.place_start.text=="Cancel placement" and "blocked" in panel.start_notice.text,"Authoritative placement feedback not displayed")
 panel.place_start.pressed.emit()
 check(cancels==1 and events.size()==prior,"Cancel mutated draft")
 change_context({"version":2,"edge":128,"placing":[11,11]})
 check("Click a tile" in panel.start_notice.text and not "Validated base" in panel.start_status.text,"Stale preview inferred a base")
 choose(panel.seat_picker,2)
 check(panel.place_start.text=="Place on map" and panel.reset_start.disabled and selections.back()==[2,2],"Another seat inherited active placement")
 panel.place_start.pressed.emit()
 check(places.back()==[2,2],"Placement request not current stable seat/color")
 choose(panel.seat_picker,11)
 panel.reset_start.pressed.emit()
 check(panel.seats[11].start==null and events.back()[11].start==null and cancels==2 and panel.seats[0].color!=99,"Generated reset/cancel/draft deep copy failed")
 check(v2==original,"Input V2 scenario mutated")
 change_context({"version":2,"edge":0,"notice":"Generate and validate a map first."})
 check(panel.place_start.disabled and "Validate" in panel.start_rules.text,"Unvalidated map exposed placement")
 var place_count=places.size()
 panel.place_start.pressed.emit()
 check(places.size()==place_count,"Disabled place action emitted")
 change_context({"version":2,"edge":128,"locked":true})
 check(panel.place_start.disabled and panel.reset_start.disabled,"Pending backend lock exposed start edit")
 panel.place_start.pressed.emit()
 check(places.size()==place_count,"Locked start edit emitted")
 change_context({"version":2,"edge":128})
 choose(panel.count_picker,0)
 choose(panel.count_picker,10)
 check(panel.seats.size()==12 and panel.seats.all(func(s):return s.has("start") and s.start==null),"V2 growth omitted start/null or invented positions")
 choose(panel.seat_picker,11)
 choose(panel.color_picker,0)
 check(panel.seats[11].color==0 and panel.seats[0].color==11,"Existing color swap behavior changed")
 panel.place_start.pressed.emit()
 check(places.back()==[11,0],"Placement request had stale color identity")
 context={}
 panel.setup(v1,names,keys,colors)
 choose(panel.count_picker,10)
 check(not panel.start_box.visible and panel.seats.all(func(s):return not s.has("start")),"V1 after V2 leaked schema or UI")
 panel.queue_free()
 await frames()
 if not failures:print("Pass: V2 player start controls, authored vs validated base, placement/cancel/color identity, generated reset, constraints, V1 shape exact, compact layout")
 quit(int(failures>0))

func _init():run.call_deferred()
