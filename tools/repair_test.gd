extends SceneTree

func _init():
 call_deferred("run")

func run():
 var game=load("res://main.tscn").instantiate()
 root.add_child(game)
 while not game.ready_net:await process_frame
 game.play(false,false,false,false)
 while not game.state or not game.deck.idle:await process_frame
 game.speed(1,true)
 while not game.state.pause:await process_frame
 # Show a stale preview on a paused client. The authoritative simulation
 # has no damage here, so even a valid click must cost nothing.
 var worker=int(game.deck.idle[0][0])
 game.selected=[worker]
 var j=51+208*62
 game.state.breaks=JSON.parse_string(str([[j,j+1],[j+9]]))
 var pt=game.pipe_point(j)
 game.center_at(pt)
 for width in [1280,1920]:
  root.size=Vector2i(width,750)
  for i in 4:
   game.mouse=game.screen(pt)
   game.hud.queue_redraw()
   await process_frame
  if game.pipe_gap(game.at(game.screen(pt))).size()!=2 or game.pipe_gap(pt+Vector2.DOWN):
   quit(2)
   return
  game.attack=true
  if game.pipe_gap(pt):
   quit(3)
   return
  game.attack=false
  var buttons=game.deck.buttons.filter(func(b):return b[1]==["resource",3])
  if buttons.size()!=1:
   quit(4)
   return
  var e=InputEventMouseButton.new()
  e.button_index=MOUSE_BUTTON_LEFT
  e.position=buttons[0][0].get_center()
  e.shift_pressed=true
  e.pressed=true
  game.deck.press(e)
  var first=game.focus
  game.deck.press(e)
  if game.selected!=[worker] or not is_equal_approx(game.focus.x-first.x,9.):
   quit(5)
   return
  for r in 3:
   var supply=game.deck.buttons.filter(func(b):return b[1]==["resource",r])
   game.mouse=supply[0][0].get_center()
   game.hud.queue_redraw()
   await process_frame
   await process_frame
   if not game.deck.hover or game.deck.hover[2]!=["crew",r]:
    quit(7)
    return
 var before=game.state.stock.duplicate()
 game.field_order(pt,-1)
 while not game.state.note.contains("damage changed"):await process_frame
 if game.state.stock!=before or game.units[worker][15]!="idle":
  quit(6)
  return
 var plot=game.units.values().filter(func(u):return u[1]=="field" and game.own(u))[0]
 var center=Vector2(plot[3],plot[4])
 game.center_at(center)
 var click=InputEventMouseButton.new()
 click.button_index=MOUSE_BUTTON_RIGHT
 click.ctrl_pressed=true
 click.pressed=true
 click.position=game.screen(center)
 game._unhandled_input(click)
 while game.units[worker][15]=="idle":await process_frame
 if game.units[worker][15]!="gather" or game.units[worker][25]!=plot[0]:
  quit(8)
  return
 print("Pass: resource panels and Ctrl-right-click from battlefield to worker order")
 print("Pass: gap preview, Oil navigation, selection, attack override and stale repair rejection")
 quit()
