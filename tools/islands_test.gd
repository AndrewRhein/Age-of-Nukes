extends SceneTree

# Exercise the real home menu, local bridge and fogged match snapshots.
var game=preload("res://main.gd").new()

func _init():
 call_deferred("test")

func check(ok,message):
 if not ok:
  printerr(message)
  quit(1)
 return ok

func test():
 game.sound=false
 root.add_child(game)
 create_timer(30).timeout.connect(func():printerr("Island test timeout");quit(1))
 while game.page!="home":await process_frame
 for name in ["Team Islands","Islands"]:
  await process_frame
  var index=game.db.maps.find(name)
  if not check(index>=0,"Missing map "+name):return
  var team=name=="Team Islands"
  # Use the setup screen the way a player would.
  game.profile.mode=2
  # Team Islands no longer forces four seats; play its 2v2 here.
  game.profile.count=4 if team else 2
  game.setup_ui()
  await process_frame
  var maps=picker(game.db.maps[0])
  if not check(maps!=null,"Missing map control"):return
  maps.select(index)
  maps.item_selected.emit(index)
  await process_frame
  if not check(game.seat_count()==(4 if team else 2),"Army count"):return
  if not check(picker("Small").disabled,"Island size should be fixed"):return
  if not check(slots()==(4 if team else 2),"Seats shown"):return
  game.play(true,false)
  while game.page!="game" or not game.state:await process_frame
  if not check(game.session.teams==team and game.session.players.size()==game.seat_count(),"Seat count"):return
  var bases=[]
  var subs=[]
  for u in game.units.values():
   if u[1]=="hq":bases.append(int(u[2]))
   if u[1] in ["missileSub","sub"] and game.own(u):subs.append(u[1])
  bases.sort()
  if not check(bases==([0,2] if team else [0]) and subs.size()==2,"Shared vision or naval start"):return
  if team:
   game.state.dead=true
   game.refresh()
   if not check(has_label("Army eliminated"),"Premature defeat"):return
   game.state.win=2
   game.refresh()
   if not check(has_label("Victory"),"Missing teammate victory"):return
  game.leave()
 print("Pass: island menus, bridge, City start, fog and team results")
 quit()

func has_label(value):
 for child in game.ui.get_children():
  if child is Label and not child.is_queued_for_deletion() and child.text==value:return true
 return false

func picker(first):
 for option in game.ui.get_children():
  if option is OptionButton and not option.is_queued_for_deletion() and option.get_item_text(0)==first:return option
 return null

# The human plus every computer slot that is open.
func slots():
 var n=1
 for option in game.ui.get_children():
  if option is OptionButton and not option.is_queued_for_deletion() and option.get_item_text(0)=="Computer" and option.selected==0:n+=1
 return n
