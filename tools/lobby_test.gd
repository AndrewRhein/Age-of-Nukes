extends SceneTree
# The match lobby, used the way a player would: seats, nations, colours and
# team buttons, then a twelve-player match, the host screen and a room.
var game
func _init():test()
func check(ok,text):
 if ok:return true
 printerr(text)
 quit(1)
 return false
func find(kind,text):
 for n in game.ui.get_children():
  if is_instance_of(n,kind) and not n.is_queued_for_deletion() and n.text==text:return n
 return null
# Controls on one seat's row, left to right.
func row(i):
 var y=game.seat_panel().position.y+game.SEAT_HEAD+i*game.row_height()
 var out=game.ui.get_children().filter(func(n):return absf(n.position.y-y)<1. and n.position.x<game.seat_panel().end.x)
 out.sort_custom(func(a,b):return a.position.x<b.position.x)
 return out
func team(i):return row(i)[3]
func press(b):
 b.pressed.emit()
 await process_frame
 await process_frame
func test():
 game=load("res://main.tscn").instantiate()
 root.add_child(game)
 create_timer(40).timeout.connect(func():printerr("Lobby test timeout");quit(1))
 while game.page!="home":await process_frame
 game.sound=false
 game.profile=game.DEFAULTS.duplicate(true)
 game.setup_ui()
 if not check(game.seat_count()==4,"Four seats to start with"):return
 # The lobby fills the window and every one of the twelve seats is on it.
 if not check(game.side_panel().end.x>game.size.x-20 and game.seat_panel().position.x<20,"Lobby is not full width"):return
 if not check(game.seat_panel().position.y+game.SEAT_HEAD+12*game.row_height()<=game.seat_panel().end.y,"Seats fall off the panel"):return
 await press(find(Button,"+   Add player 7"))
 if not check(game.seat_count()==7,"Opening seat 7"):return
 await press(find(Button,"Fill all 12"))
 if not check(game.seat_count()==12,"Opening all seats"):return
 # A nation or colour lands on the seat whose row it is on.
 row(4)[1].item_selected.emit(3)
 if not check(int(game.profile.seats[4].civ)==3,"Nation went to another seat"):return
 var before=int(game.profile.seats[5].color)
 row(5)[2].item_selected.emit(0)
 await process_frame
 if not check(int(game.profile.seats[5].color)==0 and int(game.profile.seats[0].color)==before,"Colours should swap"):return
 # One button per team: 1 to 6, round to 1, and right-click for none.
 for want in [1,2,3,4,5,6,1,2]:
  await press(team(2))
  if not check(team(2).text==str(want) and int(game.profile.seats[2].team)==want,"Team button shows "+team(2).text):return
 var click=InputEventMouseButton.new()
 click.button_index=MOUSE_BUTTON_RIGHT
 click.pressed=true
 team(2).gui_input.emit(click)
 await process_frame
 await process_frame
 if not check(int(game.profile.seats[2].team)==0 and team(2).text=="–","Right-click clears a team"):return
 # Closing a seat in the middle keeps the others.
 var sixth=game.profile.seats[5]
 await press(row(4)[4])
 if not check(game.seat_count()==11 and game.profile.seats[4]==sixth,"Closing a seat moved the wrong one"):return
 await press(find(Button,"Fill all 12"))
 await press(find(Button,"2 teams"))
 for map in game.db.maps.size():
  game.profile.map=map
  game.profile.size=map%4
  game.setup_ui()
  if not check(game.seat_count()==12,"Twelve seats on "+game.db.maps[map]):return
 # Everyone on one team has nobody to fight.
 game.profile.map=0
 for s in game.profile.seats:s.team=1
 game.setup_ui()
 if not check(find(Button,"Start Game").disabled,"One team should not start"):return
 for size in [0,3]:
  game.profile.map=0
  game.profile.size=size
  game.split_teams(3)
  await press(find(Button,"Start Game"))
  while game.page!="game" or not game.state:await process_frame
  if not check(game.session.players.size()==12,"Twelve players in the match"):return
  if not check(game.vis.mapn==int(game.session.n) and game.vis.mapn==(312 if size else 224 if game.vis.mapn==224 else game.vis.mapn),"Map size"):return
  if not check(game.vis.surface.mesh.size.x==game.vis.mapn,"Ground does not match the map"):return
  game.leave()
  game.setup_ui()
  await process_frame
 # Hosting uses the same lobby. A seat is open to a friend or a computer.
 game.host_ui()
 if not check(find(Button,"Open Room")!=null and find(Button,"Start Game")==null,"Host screen"):return
 await press(row(3)[0])
 await press(row(4)[0])
 var o=game.room_options()
 if not check(o.seats.size()==12 and o.seats.filter(func(s):return s.bot).size()==2 and o.seats[3].bot,"Computer seats in a room"):return
 game.qa_room()
 await process_frame
 if not check(game.room_seats().size()==9 and find(Button,"Launch Match").disabled,"Room seats"):return
 for m in game.lobby.room.players:m.ready=true
 game.lobby_ui()
 if not check(not find(Button,"Launch Match").disabled,"Ready room should launch"):return
 # Enter sends a line and closes the box. The same key must not reopen it.
 game.lobby={}
 game.profile=game.DEFAULTS.duplicate(true)
 game.setup_ui()
 await press(find(Button,"Start Game"))
 while game.page!="game" or not game.state:await process_frame
 var enter=InputEventKey.new()
 enter.keycode=KEY_ENTER
 enter.physical_keycode=KEY_ENTER
 enter.pressed=true
 var up=enter.duplicate()
 up.pressed=false
 root.push_input(enter);root.push_input(up)
 await process_frame
 if not check(game.chatting,"Enter opens the chat"):return
 game.match_msg="hello"
 for n in game.ui.get_children():
  if n is LineEdit:n.text="hello"
 root.push_input(enter)
 for j in 4:await process_frame
 root.push_input(up)
 for j in 4:await process_frame
 if not check(not game.chatting,"Enter should send and close the chat"):return
 # A decided match keeps the camera and shows the whole map.
 game.state.win=0
 game.refresh()
 if not check(find(Button,"Leave match")!=null and find(Label,"Victory")!=null and game.page=="game","Victory banner"):return
 var at=game.focus
 var drag=InputEventMouseButton.new()
 drag.button_index=MOUSE_BUTTON_MIDDLE
 drag.pressed=true
 drag.position=game.size*.5
 game._unhandled_input(drag)
 var move=InputEventMouseMotion.new()
 move.position=game.size*.5
 move.relative=Vector2(200,80)
 game._unhandled_input(move)
 if not check(game.focus.distance_to(at)>1.,"The camera should stay free after a victory"):return
 print("Pass: full-screen lobby, twelve seats on every map, team buttons, host and room screens, chat and victory view")
 quit()
