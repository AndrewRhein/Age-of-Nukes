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
   game.dash_age=1.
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
   game.dash_age=1.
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
 var fog=Marshalls.base64_to_raw(game.state.fog)
 var inspected=false
 for node in game.nodes.values():
  if node[5]!=2 or fog[floori(node[1])+int(game.vis.mapn)*floori(node[2])]!=255:continue
  var metal=Vector2(node[1],node[2])
  game.center_at(metal)
  await process_frame
  await process_frame
  var p=game.screen(metal,.35)
  if game.pick(p)!=node[0]:continue
  game.choose(p)
  while not game.state.inspection:await process_frame
  game.dash_age=1.
  await process_frame
  if game.state.inspection[0]!=node[0] or game.state.inspection[2]!=4400 or game.selected:
   quit(9)
   return
  inspected=true
  break
 if not inspected:
  quit(10)
  return
 game.selected=[worker]
 game.refresh()
 # Drag across the guaranteed clear area southeast of the starting barn,
 # placed from the headquarters so it holds on every map size.
 var hq=game.units.values().filter(func(u):return u[1]=="hq" and game.own(u))[0]
 var strip=Vector2(hq[3],hq[4])+Vector2(6.,5.)
 game.set_place("reinforced")
 game.center_at(strip)
 var drag=InputEventMouseButton.new()
 drag.button_index=MOUSE_BUTTON_LEFT
 drag.pressed=true
 drag.position=game.screen(strip)
 game._unhandled_input(drag)
 drag.pressed=false
 drag.position=game.screen(strip+Vector2(3,0))
 game._unhandled_input(drag)
 while game.state.stock==before:await process_frame
 if game.units.values().filter(func(u):return u[1]=="reinforced" and u[9]>0).size()!=4 or game.state.stock[1]!=before[1]-4*int(game.db.types.reinforced.cost[1]):
  quit(12)
  return
 print("Pass: steel inspection and wall drag through the paused game UI")
 # A lost building is frozen at its last observed pose. Do not leave
 # live targets or health bars when the building is outside vision.
 var light=Image.create_empty(208,208,false,Image.FORMAT_L8)
 var sample=plot.duplicate(true)
 sample[0]=78000
 sample[1]="home"
 sample[2]=1
 sample[3]=strip.x-3
 sample[4]=strip.y+2
 var infantry=sample.duplicate(true)
 infantry[0]=78001
 infantry[1]="rifle"
 var fresh=game.units.duplicate()
 game.units[78000]=sample
 game.units[78001]=infantry
 game.update_intel(fresh,light)
 game.units=fresh
 if game.last_seen.size()!=1 or not game.vis.objs.has(78000) or game.last_seen.has(78001):
  quit(13)
  return
 game.update_intel(fresh,light)
 if not game.last_seen.has(78000) or game.pick(game.screen(Vector2(sample[3],sample[4])))==78000:
  quit(14)
  return
 light.set_pixel(int(sample[3]),int(sample[4]),Color.WHITE)
 game.update_intel(fresh,light)
 if game.last_seen or game.vis.objs.has(78000):
  quit(15)
  return
 game.dash_age=1.
 await process_frame
 await process_frame
 for k in ["homebase","production","workers","army","idle","map"]:
  var matches=game.deck.buttons.filter(func(b):return b[1]==["do",k] and b[0].position.x>game.deck.x1 and b[0].position.y>=game.deck.top)
  if matches.size()!=1:
   quit(16)
   return
  var relative=matches[0][0].get_center()-game.deck.map_center
  if absf(relative.x)<90 or absf(relative.y)<48:
   quit(17)
   return
 print("Pass: scouting memory, hidden unit exclusion, re-scouting and minimap corner buttons")
 # Simulate losing HQ in the paused client without changing the match.
 if game.state.producers!=2 or game.deck.buttons.any(func(b):return b[1]==["do","hq"]):
  quit(18)
  return
 var base=game.units.values().filter(func(u):return u[1]=="hq" and game.own(u))[0]
 game.units.erase(int(base[0]))
 game.deck.update_data()
 game.headquarters()
 if not game.one() or game.one()[1]!="camp":
  quit(19)
  return
 game.selected=[worker]
 game.refresh()
 await process_frame
 await process_frame
 game.deck.page=1
 game.dash_age=1.
 await process_frame
 await process_frame
 if not game.deck.buttons.any(func(b):return b[1]==["do","hq"]):
  quit(20)
  return
 game.deck.activate("hq",false)
 if game.place!="hq":
  quit(21)
  return
 print("Pass: H selects surviving producer and HQ replacement appears only after loss")
 quit()
