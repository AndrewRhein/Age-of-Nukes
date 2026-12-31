extends SceneTree
const Players=preload("res://scenario_players.gd")

var failures=0
var events=[]
var panel
var names=[]
var keys=[]
var colors=["Blue","Red","Green","Yellow","Purple","Cyan","Orange","Grey","Pink","Brown","Lime","Maroon"]

func check(ok,why):
 if not ok:failures+=1;printerr(why)

func choose(picker:OptionButton,i:int):
 picker.select(i)
 picker.item_selected.emit(i)

func make_seats(n:int)->Array:
 var result=[]
 for i in n:
  result.append({"civ":keys[i%keys.size()],"team":i%7,"color":i,"bot":i>1,"stock":null,"era":null})
 return result

func capture(value):
 events.append(value.duplicate(true))
 # Integrator may immediately reapply the emitted canonical draft.
 # Reapplying must not emit recursively or reset the selected seat.
 panel.setup(value,names,keys,colors)
 value[0].color=99

func frames():
 await process_frame
 await process_frame

func inspect(width:int,height:int):
 panel.size=Vector2(width,height)
 await frames()
 var bounds=panel.get_global_rect()
 check(bounds.size.x==width and bounds.size.y==height,"Panel forced beyond assigned size")
 for control in [panel.count_picker,panel.human_picker,panel.seat_picker,panel.role_label,panel.scroll]:
  check(bounds.encloses(control.get_global_rect()),"Fixed control outside %dx%d: %s"%( [width,height,control.get_global_rect()] ))
 var right=panel.scroll.get_global_rect().end.x
 for control in [panel.civ_picker,panel.team_picker,panel.color_picker,panel.era_picker,panel.stock_toggle]+panel.stock_fields:
  if control.is_visible_in_tree():
   check(control.get_global_rect().end.x<=right+.1,"Horizontal overflow at %dx%d: %s"%[width,height,control.get_global_rect()])
 check(panel.scroll.get_h_scroll_bar().max_value<=panel.scroll.get_h_scroll_bar().page+.1,"Horizontal scrollbar required")

func run():
 keys=["builtin:france","builtin:united-states","builtin:germany","builtin:united-kingdom","builtin:russia","builtin:israel","builtin:iran","builtin:china","builtin:japan"]
 names=["France","United States","Germany","United Kingdom","Russia","Israel","Iran","China","Japan"]
 for i in 22:
  keys.append("custom:nation-%d"%i)
  names.append("Custom Civilization with a very long name %d"%i)
 panel=Players.new()
 root.add_child(panel)
 panel.changed.connect(capture)
 var initial=make_seats(12)
 initial[11].civ=keys[30]
 initial[11].stock=[100000,123,0,38,99999]
 initial[11].era=3
 var original=initial.duplicate(true)
 panel.setup(initial,names,keys,colors)
 await frames()
 check(panel.seats==initial and events.is_empty(),"Setup mutated or emitted imported draft")
 choose(panel.seat_picker,11)
 check(panel.selected_seat==11 and events.is_empty(),"Seat browsing emitted a change")
 check(panel.civ_picker.selected==30 and panel.era_picker.selected==4 and panel.stock_toggle.button_pressed,"Stable custom civilization, era or stock lost")
 check(panel.stock_fields[0].value==100000 and panel.stock_fields[4].value==99999,"Exact stock display wrong")
 await inspect(240,390)
 await inspect(270,390)
 await inspect(360,620)
 panel.size=Vector2(240,390)
 await frames()
 check(panel.scroll.get_v_scroll_bar().max_value>panel.scroll.get_v_scroll_bar().page,"Narrow stock editor should scroll")
 panel.scroll.ensure_control_visible(panel.stock_fields[4])
 await frames()
 check(panel.scroll.scroll_vertical>0 and panel.scroll.get_global_rect().intersects(panel.stock_fields[4].get_global_rect()),"Final stock field not reachable on small screen")
 choose(panel.color_picker,0)
 check(panel.seats[11].color==0 and panel.seats[0].color==11 and events.size()==1,"Color swap failed")
 check(panel.selected_seat==11 and panel.seats[0].color!=99,"Emission alias or selection reset")
 choose(panel.civ_picker,29)
 choose(panel.team_picker,6)
 choose(panel.era_picker,0)
 panel.stock_fields[2].value=321.
 check(panel.seats[11].civ==keys[29] and panel.seats[11].team==6 and panel.seats[11].era==null and panel.seats[11].stock[2]==321,"Independent player edits incorrect")
 check(initial==original,"Panel mutated editor-owned input")
 var before=events.size()
 panel.stock_toggle.button_pressed=false
 check(panel.seats[11].stock==null and not panel.stock_box.visible and events.size()==before+1,"Stock inherit did not clear override")
 panel.stock_toggle.button_pressed=true
 check(panel.seats[11].stock==[0,0,0,0,0] and panel.stock_box.visible,"Explicit zeroed stock override not visible")
 panel.stock_fields[0].value=100001.
 panel.stock_fields[1].value=-1.
 check(panel.seats[11].stock[0]==100000 and panel.seats[11].stock[1]==0,"Stock bounds failed")
 choose(panel.human_picker,5)
 check(panel.human_count()==6 and panel.seats[5].bot==false and panel.seats[6].bot==true,"Human slots not contiguous")
 choose(panel.count_picker,0)
 check(panel.seats.size()==2 and panel.selected_seat==1 and panel.human_count()==2,"Shrink did not preserve valid prefix")
 choose(panel.count_picker,10)
 check(panel.seats.size()==12 and panel.human_count()==2 and panel.seats[2].bot and panel.seats[11].era==null and panel.seats[11].stock==null,"Growth invented human slots or overrides")
 var used=[]
 for seat in panel.seats:
  check(not seat.color in used,"Duplicate color after count expansion")
  used.append(seat.color)
 choose(panel.human_picker,0)
 check(panel.human_count()==1 and not panel.seats[0].bot and panel.seats[1].bot,"Minimum human count invalid")
 # Undo/redo or imported valid scenario preserves exact stable civilization,
 # explicit zero/null semantics and selected slot when still available.
 choose(panel.seat_picker,9)
 var prior=events.size()
 panel.setup(original,names,keys,colors)
 check(panel.selected_seat==9 and panel.seats==original and events.size()==prior,"Refreshing canonical data emitted/reset")
 var reorder_keys=keys.duplicate();reorder_keys.reverse()
 var reorder_names=names.duplicate();reorder_names.reverse()
 panel.setup(original,reorder_names,reorder_keys,colors)
 choose(panel.seat_picker,11)
 check(panel.civ_picker.selected==0 and panel.seats[11].civ==keys[30],"Reordered nation registry changed key")
 # Do not silently coerce an unavailable imported key, even if an upstream
 # editor accidentally displays a draft before canonical validation.
 var unavailable=original.duplicate(true)
 unavailable[11].civ="custom:removed"
 panel.setup(unavailable,names,keys,colors)
 check(panel.seats[11].civ=="custom:removed" and panel.civ_picker.is_item_disabled(panel.civ_picker.selected) and events.size()==prior,"Unknown key silently remapped")
 panel.setup([],names,keys,colors)
 check(panel.count_picker.disabled and not panel.details.visible and events.size()==prior,"Empty prevalidation draft remained actionable")
 panel.setup(original,names,keys,colors,{"map":"team-islands"})
 choose(panel.seat_picker,11)
 check(panel.team_picker.disabled and panel.team_picker.selected==original[11].team and panel.team_note.visible and "Team 2" in panel.team_note.text,"Team Islands accurate stored and effective Players state")
 choose(panel.team_picker,6)
 check(panel.seats==original and events.size()==prior,"Disabled fixed map team edit did not change original")
 panel.setup(original,names,keys,colors,{"map":"heartland"})
 check(not panel.team_picker.disabled and not panel.team_note.visible and panel.team_picker.selected==original[11].team,"Other map restores stored player choice")
 panel.queue_free()
 await frames()
 if not failures:print("Pass: native scenario player panel, 2–12 seats, stable custom keys, human prefix, color swap, exact stock/era nulls and bounds, canonical draft isolation, reachable scrolling at 240×390")
 quit(int(failures>0))

func _init():run.call_deferred()
