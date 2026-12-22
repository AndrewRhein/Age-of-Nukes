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
 var before=game.state.stock.duplicate()
 game.field_order(pt,-1)
 while not game.state.note.contains("damage changed"):await process_frame
 if game.state.stock!=before or game.units[worker][15]!="idle":
  quit(6)
  return
 print("Pass: gap preview, Oil navigation, selection, attack override and stale repair rejection")
 quit()
