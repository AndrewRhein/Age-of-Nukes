extends SceneTree
# Exercise the actual room list and editable multiplayer setup with decoded
# metadata, no generated battlefield assets and no relay/network requests.
class Game extends "res://main.gd":
 var messages=[]
 func _ready():pass
 func _process(_dt):pass
 func send(data):messages.append(data.duplicate(true))
 func save_profile():pass

class Art:
 var base_palette=[]
 func _init():
  for i in 12:base_palette.append(Color.from_hsv(float(i)/12.,.8,.75))

var failures=0
func check(ok,why):
 if not ok:
  failures+=1
  printerr(why)

func label(g,text):
 for n in g.ui.get_children():
  if n is Label and n.text==text:return n
 return null

func _init():run.call_deferred()
func run():
 var g=Game.new()
 root.size=Vector2i(1024,600)
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600)
 g.page="lobby"
 g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 for i in range(g.db.nations.size(),34):
  g.db.nations.append(["Custom nation %d"%i])
  g.db.doctrines.append({"title":"Custom","text":[]})
 g.profile=g.DEFAULTS.duplicate(true)
 g.profile.count=12
 g.ensure_seats()
 var seats=[]
 for i in 12:seats.append({"civ":9+i if i<11 else 33,"team":i%7,"color":11-i,"bot":i>2})
 var opts={"map":g.db.maps.size()-1,"size":g.SIZES.size()-1,"mode":0,"level":2,"resources":3,"era":3,"pop":2000,"victory":"prosperity","minutes":90,"reveal":2,"speed":2,"cheats":false,"seats":seats}
 var described={"name":"都市🚀","code":"AB12CD","cap":12,"options":opts,"players":[{"name":"Host","civ":9,"ready":true},{"name":"Ally","civ":10,"ready":true},{"name":"Guest","civ":11,"ready":true}],"chat":[]}
 g.lobby={"rooms":[described]}
 g.lobby_ui()
 await process_frame
 var host=label(g,"都市🚀")
 check(host!=null,"Decoded Unicode room name missing from multiplayer list")
 if host:
  check(host.get_theme_font("font").get_string_size(host.text,HORIZONTAL_ALIGNMENT_LEFT,-1,host.get_theme_font_size("font_size")).x<=host.size.x,"Compact room title clips at 1024x600")
 check(label(g,"AB12CD")!=null and label(g,"3 of 12")!=null,"Room code/member count changed")
 check(not g.ui.get_children().any(func(n):return n is Label and "AoNx" in n.text),"Wire token exposed to a player")
 g.lobby={"seat":0,"room":described}
 g.read_table()
 g.lobby_ui()
 await process_frame
 check(label(g,"都市🚀's game")!=null and label(g,"Room   AB12CD")!=null,"Decoded in-room label changed")
 check(g.rows().size()==12 and g.table.seats.size()==12,"Large civilization inventory lost seats")
 check(g.room_options(g.table)==opts,"Editable room lost decoded option semantics")
 check(g.seat_panel().position.y+g.SEAT_HEAD+12*g.row_height()<=g.seat_panel().end.y,"Twelve seats do not fit at minimum viewport")
 check(g.table.seats[11].civ==33,"High custom nation index missing")
 var custom_picker=g.ui.get_children().filter(func(n):return n is OptionButton and n.item_count==34 and n.selected==33)
 check(custom_picker.size()==1,"Highest custom nation missing from actual seat picker")
 if custom_picker:
  check(custom_picker[0].get_item_text(33)=="Custom nation 33","Custom nation label incorrect")
 check(not g.messages.any(func(m):return m.get("op","")=="room"),"Viewing room attempted a relay action")
 g.room_options(g.table)
 if not failures:print("Pass: actual Godot room list and editable 12-seat compact setup, Unicode display title, 34 nations including high custom indices, decoded options, no relay action")
 g.queue_free()
 await process_frame
 quit(int(failures>0))
