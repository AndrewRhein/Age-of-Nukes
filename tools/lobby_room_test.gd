extends SceneTree
# The online lobby as a player uses it while the lobby service keeps
# answering: typing a name or room code, opening the list of nations, picking
# a nation in the room and sending messages with one press of Enter.
var game
func _init():test()
func check(ok,text):
 if ok:return true
 printerr(text)
 quit(1)
 return false
func live(kind):
 return game.ui.get_children().filter(func(n):return is_instance_of(n,kind) and not n.is_queued_for_deletion())
func frames(n=2):
 for i in n:await process_frame
func test():
 game=load("res://main.tscn").instantiate()
 root.add_child(game)
 create_timer(40).timeout.connect(func():printerr("Lobby room test timeout");quit(1))
 while game.page!="home":await process_frame
 game.sound=false
 game.profile=game.DEFAULTS.duplicate(true)
 game.page="lobby"
 game.lobby={"rooms":[]}
 game.busy=false
 game.lobby_ui()
 await frames()
 # Typing a name and a room code survives a new room list arriving.
 var boxes=live(LineEdit)
 if not check(boxes.size()==2,"Name and room code boxes"):return
 var name_box=boxes[0]
 var code_box=boxes[1]
 name_box.text="Matthias"
 name_box.text_changed.emit("Matthias")
 code_box.text="K7Q"
 code_box.grab_focus()
 code_box.caret_column=3
 game.busy=true
 game.receive({"lobby":{"rooms":[{"name":"Marta","code":"AB12CD","map":0,"size":2,"humans":2,"conquest":false,"victory":"conquest","players":[{"name":"Marta","civ":0}],"seats":[]}]}})
 await frames()
 boxes=live(LineEdit)
 if not check(boxes[0].text=="Matthias" and game.profile.name=="Matthias","The name was lost when the room list changed"):return
 if not check(boxes[1].text=="K7Q" and boxes[1].has_focus() and boxes[1].caret_column==3,"The room code being typed was lost when the room list changed"):return
 # An open list of nations stays open while new answers arrive.
 var nation=live(OptionButton)[0]
 nation.show_popup()
 await frames()
 game.receive({"lobby":{"rooms":[]}})
 await frames()
 if not check(not nation.is_queued_for_deletion() and nation.get_popup().visible and game.lobby_stale,"The list of nations closed when the room list changed"):return
 nation.get_popup().hide()
 await frames(3)
 if not check(not game.lobby_stale and live(OptionButton)[0]!=nation,"The lobby did not refresh once the list closed"):return
 # In a room each person picks their own nation; the others see the pick.
 game.qa_room()
 game.lobby.seat=1
 game.lobby.room.players[1].name="Matthias"
 game.busy=false
 game.lobby_ui()
 await frames()
 var picks=live(OptionButton)
 if not check(picks.all(func(b):return not b.is_queued_for_deletion()),"Live lists"):return
 # Row two: its own nation first, then the colour.
 var y=game.seat_panel().position.y+game.SEAT_HEAD+game.row_height()
 picks=picks.filter(func(b):return absf(b.position.y-y)<1. and b.item_count==game.db.nations.size())
 if not check(picks.size()==1,"One nation list on your own row"):return
 game.busy=true
 picks[0].item_selected.emit(4)
 if not check(int(game.profile.civ)==4 and game.pending.size()==1 and game.pending[0][1].msg=="picks Russia","Picking a nation must announce it"):return
 # A message sent while a request is on its way waits for the answer.
 var line=live(LineEdit)[0]
 line.text="gl hf"
 line.text_submitted.emit("gl hf")
 if not check(game.pending.size()==2 and line.text=="","One Enter must queue the message"):return
 var room=game.lobby.room.duplicate(true)
 room.chat.append("Iron Badger: picks Japan")
 game.receive({"lobby":{"seat":1,"room":room}})
 await frames()
 if not check(game.pending.size()==1,"A queued request goes out once the answer arrives"):return
 var shown=live(Label).filter(func(n):return n.text=="Japan")
 if not check(shown.size()==1,"Another player's announced nation shows on their row"):return
 print("Pass: lobby typing and nation lists survive refreshes, each person picks a nation in the room, one Enter sends")
 quit(0)
