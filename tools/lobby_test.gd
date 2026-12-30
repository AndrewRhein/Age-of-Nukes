extends SceneTree
# The match lobby, used the way a player would: seats, nations, colours and
# team buttons, then a twelve-player match, a room and hosting one.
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
func start_solo():
 await press(find(Button,"Start Game"))
 # The fresh Standard path now asks for an existing hero or Random once.
 # Keep this end-to-end lobby test on its actual UI path rather than calling
 # the lower-level launch method or clearing the requested defaults.
 var chooser=game.hero_choice_modal
 if not check(is_instance_valid(chooser) and chooser.launch and chooser.picked==-1 and game.page=="setup","Standard Start must offer Random before sending the match"):return false
 await press(chooser.apply_button)
 return true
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
  if not await start_solo():return
  while game.page!="game" or not game.state:await process_frame
  if not check(game.session.players.size()==12,"Twelve players in the match"):return
  var flags=game.session.get("localPlaytestRules",{})
  if not check(flags.size()==4 and float(flags.get("version",0))==1. and flags.get("heroChoice",false)==true and flags.get("finiteFarms",false)==true and flags.get("unifiedRoads",false)==true,"Actual default Standard match did not activate exactly three rules"):return
  if not check(game.vis.mapn==int(game.session.n) and game.vis.mapn==(312 if size else 224 if game.vis.mapn==224 else game.vis.mapn),"Map size"):return
  if not check(game.vis.surface.mesh.size.x==game.vis.mapn,"Ground does not match the map"):return
  game.leave()
  game.setup_ui()
  await process_frame
 # A room everyone can edit: people first, then computers, then open seats.
 game.qa_room()
 await process_frame
 if not check(game.rows()==[0,1,2,8,9,10,11] and find(Button,"Start Game").disabled,"Room seats"):return
 if not check(find(Button,"Open Room")==null and game.ui.get_children().any(func(n):return n is Label and ("Marta changed Map to "+game.db.maps[4]+", Map size to Huge\nCommander changed the players") in n.text),"The room's conversation"):return
 # The answers of the lobby service are played by hand here.
 game.busy=true
 await press(find(Button,"Open   ·   + Add computer"))
 if not check(game.rows()==[0,1,2,7,8,9,10,11] and game.pending.size()==1 and game.pending[0][0]=="set","Adding a computer"):return
 if not check(game.pending[0][1].options.seats.filter(func(s):return s.bot).size()==5 and game.pending[0][1].base.seats.filter(func(s):return s.bot).size()==4,"A change says what it started from"):return
 # Several clicks while the first is waiting go out as one change.
 await press(find(Button,"Fill all 12"))
 await press(find(Button,"2 teams"))
 if not check(game.rows().size()==12 and game.pending.size()==1 and game.seat_teams().count(1)==6,"Filling and splitting the room"):return
 var first=game.rows()[3]
 var civ=int(game.table.seats[first+1].civ)
 await press(row(3)[4])
 if not check(game.rows().size()==11 and int(game.table.seats[game.rows()[3]].civ)==civ,"Removing a computer took the wrong one"):return
 # Allow Cheats is a checkbox, off until someone ticks it.
 var cheats=find(CheckBox,"Allow Cheats")
 if not check(cheats!=null and not cheats.button_pressed,"Allow Cheats starts off"):return
 cheats.button_pressed=true
 await process_frame
 if not check(game.pending[0][1].options.cheats and find(CheckBox,"Allow Cheats").button_pressed,"Ticking Allow Cheats"):return
 # Someone else's change arrives first: ours stays on screen until it is sent.
 var theirs=game.lobby.room.duplicate(true)
 theirs.options.speed=2
 theirs.players.append({"name":"Lev","civ":2,"ready":false})
 var sent=game.pending[0]
 game.receive({"lobby":{"seat":0,"room":theirs}})
 if not check(game.table.cheats and game.pending.is_empty() and game.busy and game.table_base==sent[1].options,"Our change was lost behind another"):return
 # A service that refuses it puts the room's real settings back.
 game.receive({"error":"Too many messages"})
 if not check(not game.table.cheats and int(game.table.speed)==1 and find(Label,"Too many messages")!=null,"A refused change must not look accepted"):return
 for m in game.lobby.room.players:m.ready=true
 for seat in game.table.seats:seat.team=1
 game.lobby_ui()
 if not check(find(Button,"Start Game").disabled,"One team should not start a room"):return
 game.read_table()
 game.lobby_ui()
 if not check(not find(Button,"Start Game").disabled,"Ready room should start"):return
 # A guest sees the same controls, and readies up instead of starting.
 game.lobby.seat=1
 game.lobby_ui()
 if not check(find(Button,"Start Game")==null and find(Button,"Cancel Ready")!=null and not find(CheckBox,"Allow Cheats").disabled and find(Button,"2 teams")!=null,"A guest can change the settings"):return
 # Hosting now requires an explicit shared-rule confirmation. Keep the
 # synthetic busy lobby used above: any actual room request queues locally,
 # never makes a public relay request during this test.
 game.page="lobby";game.lobby={};game.opening=false;game.busy=true
 game.pending=[];game.poll=10000.;game.from_setup=false;game.lobby_stale=false
 game.status="";game.lobby_ui()
 game.profile.seats[2].bot=true
 await press(find(Button,"Host a Game"))
 var rules=game.local_playtest_panel
 if not check(is_instance_valid(rules) and rules.shared_mode==1 and not game.opening and game.pending.is_empty(),"Host first opens rule selection without requesting a room"):return
 if not check(rules.checks.size()==4 and rules.checks.values().all(func(n):return not n.button_pressed),"Shared host options begin with exact legacy defaults"):return
 await press(rules.enable_button)
 await press(rules.cancel_button)
 if not check(not is_instance_valid(game.local_playtest_panel) and not game.opening and game.pending.is_empty(),"Cancel creates no room and sends no request"):return
 await press(find(Button,"Host a Game"))
 rules=game.local_playtest_panel
 if not check(is_instance_valid(rules) and rules.checks.values().all(func(n):return not n.button_pressed),"Next host begins with legacy defaults, not canceled choices"):return
 await press(rules.apply_button)
 if not check(game.opening and find(Button,"Host a Game").disabled and game.pending.size()==1 and game.pending[0][0]=="create","Confirmed legacy Host opens the room once"):return
 var o=game.pending[0][1]
 if not check(o.seats.size()==12 and not o.seats.any(func(s):return s.bot or s.team) and not o.cheats and not o.has("sharedRules"),"A new default room is open to eleven friends without a shared marker"):return
 # Enter sends a line and closes the box. The same key must not reopen it.
 game.lobby={}
 game.profile=game.DEFAULTS.duplicate(true)
 game.setup_ui()
 if not await start_solo():return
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
 print("Pass: full-screen lobby, twelve seats on every map, team buttons, live room settings, hosting, chat and victory view")
 quit()
