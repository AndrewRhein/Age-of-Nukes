extends SceneTree
# Real native room controls and font metrics. Service-shaped private test
# roster only; no lobby service connection or profile writes.
class Game extends "res://main.gd":
 var requests=[]
 func _ready():set_process(false)
 func request_preview():pass
 func save_profile():pass
 func request(action,args={},_scope:Dictionary={}):requests.append([action,args.duplicate(true)])
func check(ok,why):
 if not ok:
  printerr("ROOM LABELS: "+why)
  quit(1)
  assert(ok,why)
func find_label(g,text,row:int,first_col=true):
 var col=g.seat_columns()[0 if first_col else 1]
 var y=g.seat_panel().position.y+g.SEAT_HEAD+row*g.row_height()
 for n in g.ui.get_children():
  if n is Label and n.text==text and absf(n.position.y-y)<1. and n.position.x>=col[0] and n.position.x<col[0]+col[1]:return n
 return null
func width_of(n):
 return n.get_theme_font("font").get_string_size(n.text,HORIZONTAL_ALIGNMENT_LEFT,-1,n.get_theme_font_size("font_size")).x
func click(p):
 var motion=InputEventMouseMotion.new();motion.position=p;motion.global_position=p;root.push_input(motion,true)
 var e=InputEventMouseButton.new();e.position=p;e.global_position=p;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=true;root.push_input(e,true)
 e.pressed=false;root.push_input(e,true)
func report_rect(n):
 return [n.position.x,n.position.y,n.size.x,n.size.y]
func _initialize():call_deferred("run")
func run():
 var baseline=OS.get_environment("AON_LOBBY_BASELINE")=="1"
 var g=Game.new();g.add_child(g.ui);g.add_child(g.hud);root.add_child(g)
 g.ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 g.ui.mouse_filter=Control.MOUSE_FILTER_IGNORE
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.vis={"base_palette":g.db.colors.map(func(c):return Color(c))}
 var names=["CommanderLongName","MatthiasLongName","Iron Badger","Bob","Marta","WestWind","North Star","Alexandra","William","East Watch","Rhein","Long Player Name"]
 g.size=Vector2(1024,600)
 g.qa_room()
 g.lobby.room.players.clear()
 for i in 12:
  check(names[i].length()<=18,"valid room username length")
  g.lobby.room.players.append({"name":names[i],"civ":i%g.db.nations.size(),"ready":i==0 or i%3==1})
  g.lobby.room.options.seats[i].bot=false
  g.lobby.room.options.seats[i].civ=i%g.db.nations.size()
 g.read_table()
 var records=[]
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(viewport);root.content_scale_size=Vector2i(viewport)
  g.size=viewport
  for seat in [0,1]:
   g.lobby.seat=seat
   g.lobby_ui()
   await process_frame
   check(g.rows().size()==12,"full room roster")
   var stable_table=g.table.duplicate(true)
   var stable_lobby=g.lobby.duplicate(true)
   var visible=0;var row_data=[]
   for i in 12:
    var n=find_label(g,names[i],i)
    check(n!=null,"native member label missing for seat "+str(i))
    var ready="Host" if i==0 else "Ready" if g.lobby.room.players[i].ready else "Not ready"
    var status=find_label(g,ready,i)
    if status==null:status=find_label(g,"Wait",i)
    check(status!=null,"native readiness status missing")
    check(not n.get_rect().intersects(status.get_rect()),"name/readiness overlap")
    check(width_of(status)<=status.size.x+.1,"readiness string clipped")
    check(n.get_rect().end.x<=g.seat_columns()[1][0],"name overlaps nation")
    if width_of(n)<=n.size.x+.1:visible+=1
    if not baseline:
     check(n.tooltip_text==names[i]+"  ·  "+ready and status.tooltip_text==n.tooltip_text,"full name/readiness tooltip")
     check(n.mouse_filter==Control.MOUSE_FILTER_PASS and status.mouse_filter==Control.MOUSE_FILTER_PASS,"read-only tooltip must pass input")
     if status.text=="Wait":check(ready=="Not ready" and viewport.x==1024,"abbreviation only for genuinely compact status")
     if names[i]=="Iron Badger":check(width_of(n)<=n.size.x+.1,"ordinary name still clipped")
     if i!=seat:
      var nn=find_label(g,g.db.nations[i%g.db.nations.size()][0],i,false)
      check(nn!=null and nn.tooltip_text==g.bonuses(i%g.db.nations.size()),"remote public nation tooltip")
    row_data.append({"name":n.text,"nameWidth":n.size.x,"textWidth":width_of(n),"nameFont":n.get_theme_font_size("font_size"),"nameRect":report_rect(n),"status":status.text,"statusRect":report_rect(status),"statusFont":status.get_theme_font_size("font_size"),"tip":n.tooltip_text})
   # Native hover + click on the read-only labels should not mutate room
   # settings or queue any message/application action.
   var read_only=[find_label(g,names[0],0),find_label(g,"Host",0)]
   if not baseline:
    var waiting=find_label(g,"Not ready",2)
    if waiting==null:waiting=find_label(g,"Wait",2)
    read_only.append(waiting)
    read_only.append(find_label(g,g.db.nations[2][0],2,false))
   for n in read_only:
    click(n.get_global_rect().get_center())
    await process_frame
    if not baseline:check(root.gui_get_hovered_control()==n,"native hover did not reach the public tooltip label")
   # Nearby nation chooser remains its own native GUI target.
   var nation_choice=null
   var cols=g.seat_columns()
   var row_y=g.seat_panel().position.y+g.SEAT_HEAD+seat*g.row_height()
   for child in g.ui.get_children():
    if child is OptionButton and absf(child.position.y-row_y)<1. and absf(child.position.x-cols[1][0])<1.:nation_choice=child
   check(nation_choice!=null,"own nation selector missing")
   var move=InputEventMouseMotion.new();move.position=nation_choice.get_global_rect().get_center();move.global_position=move.position;root.push_input(move,true)
   await process_frame
   check(root.gui_get_hovered_control()==nation_choice,"name/status label captured the adjacent nation control")
   check(g.table==stable_table and g.lobby==stable_lobby and g.requests.is_empty(),"room label intercepted gameplay/lobby state")
   records.append({"viewport":[viewport.x,viewport.y],"seat":seat,"fullyVisibleNames":visible,"rows":row_data})
   print(JSON.stringify({"viewport":str(viewport),"seat":seat,"fullyVisibleNames":visible,"firstThree":row_data.slice(0,3)}))
 if not baseline:
  # Service-shaped live update follows the real receive/refresh path.
  # Full readiness and nation tooltips must not become stale.
  var room=g.lobby.room.duplicate(true)
  room.players[2].ready=true
  room.chat.append("Iron Badger: picks Japan")
  g.receive({"lobby":{"seat":1,"room":room}})
  await process_frame
  var changed=find_label(g,"Ready",2)
  var nation=find_label(g,"Japan",2,false)
  check(changed!=null and changed.tooltip_text=="Iron Badger  ·  Ready","readiness tooltip stale after lobby update")
  check(nation!=null and nation.tooltip_text==g.bonuses(g.db.nations.map(func(v):return v[0]).find("Japan")),"nation tooltip stale after announced choice")
  check(g.requests.is_empty(),"read-only refresh queued an unexpected lobby command")
 var dir=OS.get_environment("AON_LOBBY_RECORD")
 if not dir.is_empty():
  var f=FileAccess.open(dir,FileAccess.WRITE);f.store_string(JSON.stringify(records))
 for n in [g.camera,g.world,g.chart,g.dash,g.lens]:n.free()
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.free()
 print("Pass: 12-seat host and guest native labels, full readiness and untouched room")
 quit()
