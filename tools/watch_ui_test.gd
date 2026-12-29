extends SceneTree

# Exercise the real watcher keyboard/mouse path and canvas state without a
# baked battlefield, network match or graphics driver.
class Game extends "res://main.gd":
 var writes=[]
 var damage=[]
 var fx_calls=0
 var camera_moves=0
 func send(data):writes.append(data)
 func refresh():pass
 func move_camera():camera_moves+=1
 func show_fx():fx_calls+=1
 func building_damage(u,_rig,_tiles:float):damage.append(u[0])

class Field:
 var mapn=208
 var objs={}
 var outlines=null
 var palette=[]

class Deck:
 const TITLE=null
 var tree_open=false
 var mode=0 # actual static chart filter examined by refresh_canvases
 var presses=0
 var buttons=[]
 var flashes=[]
 func flash(message):flashes.append(message)
 func press(_event):presses+=1
 func hotkey(_event):return false
 func box(_rect,_color):pass
 func border(_rect,_color):pass
 func txt(_text,_x,_y,_size,_color,_width,_font=null):pass
 func center(_text,_x,_y,_width,_size,_color):pass
 func right(_text,_x,_y,_width,_size,_color):pass
 func pressable(rect,cmd,_tip):
  buttons.append([rect,cmd,_tip])
  return false

var game=Game.new()

func key(code,shift=false,physical=0,ctrl=false,alt=false):
 var e=InputEventKey.new()
 e.pressed=true
 e.keycode=code
 e.physical_keycode=physical
 e.shift_pressed=shift
 e.ctrl_pressed=ctrl
 e.alt_pressed=alt
 game._unhandled_input(e)

func mouse(button,down,point):
 var e=InputEventMouseButton.new()
 e.pressed=down
 e.position=point
 e.button_index=button
 game._unhandled_input(e)

func unit(id,k,seat,hp=100):
 return [id,k,seat,10.+seat,20.+seat,0.,0.,hp,100,0]

func test():
 game.page="game"
 game.session={"watch":true,"seat":0,"players":[],"allies":[],"online":false}
 game.state={"win":-1,"dead":false,"speed":1,"pause":true,"board":[]}
 game.db={"types":{"hq":{"b":true,"size":5},"field":{"b":true,"surface":true,"size":2},"tank":{"size":1}},"ages":["1970s","2000s","Modern Day"]}
 game.vis=Field.new()
 game.deck=Deck.new()
 game.glass=SubViewport.new()
 game.pane=TextureRect.new()
 game.monitor=Label.new()
 for i in 12:
  game.session.players.append({"name":"Commander %d"%(i+1),"civ":0,"team":0})
  game.session.allies.append(i)
  game.state.board.append([i,false,0,5,16,3,1,1,0,100,20])
  game.vis.palette.append(Color.WHITE)
  game.units[i+1]=unit(i+1,"hq",i,50 if i==0 else 100)
 game.units[20]=unit(20,"field",0,10)
 game.units[21]=unit(21,"tank",0,10)
 game.vis.objs={1:{},20:{},21:{}}
 assert(game.watch.action and not game.watch.clean())
 assert(game.watch.offset().length()>0)

 # The clean-view button is present even with the table collapsed.
 game.watch.press(["watch","fold"])
 game.watch.draw()
 assert(game.deck.buttons.any(func(b):return b[1]==["watch","cinematic"]))
 assert(game.deck.buttons.all(func(b):return game.watch.area().encloses(b[0])))
 for slot in 4:
  assert(game.deck.buttons.any(func(b):return b[1]==["watch","view",slot]))
  assert(game.deck.buttons.any(func(b):return b[1]==["watch","save_view",slot]))
 game.watch.press(["watch","fold"])
 game.deck.buttons.clear()
 game.session.aiEconomy=[0,1,2,3,0,1,2,3,0,1,2,3]
 game.watch.draw()
 assert(game.deck.buttons.all(func(b):return game.watch.area().encloses(b[0])))
 assert(game.deck.buttons.filter(func(b):return b[1][0]=="watch" and b[1][1]=="player").size()==12)
 for i in 4:
  var entry=game.deck.buttons.filter(func(b):return b[1]==["watch","player",i])[0]
  assert(("AI economy: "+["Automatic","Builder","Scholar","Merchant"][i] in entry[2][2])==(i>0))
 assert(game.deck.buttons.any(func(b):return b[1]==["watch","action"]))
 game.selected=[1]
 game.survey=4
 game.hover=2
 key(KEY_F10)
 assert(game.watch.clean() and game.watch.action)
 assert(game.watch.area()==Rect2() and game.watch.offset()==Vector2.ZERO)
 assert(game.selected.is_empty() and game.survey==0 and game.hover==-1)
 game.refresh_canvases(.1)
 assert(not game.pane.visible and not game.lens.visible and not game.monitor.visible)
 assert(game.dash_age==1. and game.chart_age==1.)
 # Actual field paint is routed to the cinematic branch; only visible
 # damaged buildings and world FX are retained, not resource overlays.
 game.paint()
 assert(game.damage==[1] and game.fx_calls==1)

 # Hidden deck controls cannot be clicked or triggered with their keys.
 mouse(MOUSE_BUTTON_LEFT,true,Vector2(20,10))
 assert(game.pan)
 mouse(MOUSE_BUTTON_LEFT,false,Vector2(20,10))
 assert(not game.pan and game.selected.is_empty() and game.deck.presses==0)
 mouse(MOUSE_BUTTON_LEFT,true,Vector2(25,700))
 assert(game.pan)
 mouse(MOUSE_BUTTON_LEFT,false,Vector2(25,700))
 assert(not game.pan and game.deck.presses==0)
 mouse(MOUSE_BUTTON_MIDDLE,true,Vector2(400,700))
 assert(game.pan)
 mouse(MOUSE_BUTTON_MIDDLE,false,Vector2(400,700))
 assert(not game.pan)
 key(KEY_F1)
 assert(game.desk.page=="")
 key(KEY_F2)
 assert(not game.deck.tree_open)
 # Save in clean view via real input, recall in clean view, with no engine
 # writes or seat change. An empty slot leaves the director untouched.
 var writes_before=game.writes.size()
 var saved_seat=game.session.seat
 var clean_focus=Vector2(60,75)
 game.focus=clean_focus
 game.zoom=2.5
 key(KEY_4,false,0,false,true)
 assert(game.watch.action and game.focus==clean_focus)
 key(KEY_1,false,0,true)
 game.focus=Vector2(8,9)
 game.zoom=1.
 key(KEY_1,false,0,false,true)
 assert(game.focus==clean_focus and game.zoom==2.5 and not game.watch.action)
 assert(game.session.seat==saved_seat and game.writes.size()==writes_before)
 # A HUD toggle changes the visible centre; a saved scene uses its old
 # centre with the new offset, not the old window-centre coordinate.
 key(KEY_F10)
 game.watch.press(["watch","view",0])
 assert(game.focus.distance_to(clean_focus+game.watch.offset())<.001)
 var hud_anchor=Vector2(105,95)
 game.zoom=1.75
 game.focus=hud_anchor+game.watch.offset()
 game.watch.press(["watch","save_view",1])
 key(KEY_F10)
 game.focus=Vector2(30,40)
 key(KEY_2,false,0,false,true)
 assert(game.focus==hud_anchor and is_equal_approx(game.zoom,1.75))
 # Overwrite a saved slot, using a physical numpad digit if necessary.
 key(KEY_NONE,false,KEY_KP_1,true)
 game.focus=clean_focus
 key(KEY_1,false,0,false,true)
 assert(game.focus==hud_anchor)
 assert(game.watch.views.size()==2 and game.session.seat==saved_seat and game.writes.size()==writes_before)
 for slot in [2,3]:
  game.focus=Vector2(4+slot,15+slot)
  game.zoom=1.+slot*.5
  game.watch.save_view(slot)
 for slot in [2,3]:
  game.watch.recall_view(slot)
  assert(game.focus==Vector2(4+slot,15+slot) and game.zoom==1.+slot*.5)
 assert(game.watch.views.size()==4 and game.writes.size()==writes_before)
 game.watch.toggle_action()
 game.zoom=game.FIELD_ZOOM
 # The camera and playback shortcuts still work over the full viewport.
 game.focus=Vector2(80,80)
 var at=Vector2(50,700)
 var before=game.at(at)
 mouse(MOUSE_BUTTON_WHEEL_UP,true,at)
 assert(game.zoom>game.FIELD_ZOOM and game.at(at).distance_to(before)<.01)
 key(KEY_C)
 assert(not game.watch.action)
 key(KEY_C)
 assert(game.watch.action)
 key(KEY_BRACKETRIGHT)
 key(KEY_BRACKETRIGHT)
 key(KEY_BRACKETRIGHT)
 key(KEY_BRACKETRIGHT)
 assert(game.state.speed==8 and game.state.pause)
 key(KEY_BRACKETLEFT)
 assert(game.state.speed==4 and game.state.pause)
 key(KEY_SPACE)
 assert(game.writes[-1]=={"op":"speed","speed":4,"pause":false})
 # Number-row physical keys support Shift on international layouts. All
 # twelve seats can be visited without bringing the interface back.
 key(KEY_1,true)
 assert(game.session.seat==10 and game.focus==Vector2(20,30))
 key(KEY_EXCLAM,true,KEY_2)
 assert(game.session.seat==11 and game.focus==Vector2(21,31))
 key(KEY_0)
 assert(game.session.seat==9)
 key(KEY_1)
 assert(game.session.seat==0)
 assert(game.watch.clean())

 # Esc first restores the interface without opening the menu or pausing.
 key(KEY_ESCAPE)
 game.refresh_canvases(.1)
 assert(not game.watch.clean() and not game.showing_menu)
 assert(game.pane.visible and game.lens.visible and game.monitor.visible)
 assert(game.watch.offset().length()>0)
 key(KEY_F10)
 assert(game.watch.clean())
 key(KEY_F10)
 assert(not game.watch.clean())
 game.watch.press(["watch","cinematic"])
 assert(game.watch.clean())
 game.state.win=0
 game.watch.advance(.1)
 game.refresh_canvases(.1)
 assert(not game.watch.cinematic and game.pane.visible and game.lens.visible)
 # A normal match never gets the spectator-only toggle.
 game.session.watch=false
 game.state.win=-1
 game.watch.reset()
 game.watch.toggle_cinematic()
 assert(not game.watch.clean() and not game.watch.cinematic and game.watch.views.is_empty())
 game.watch.save_view(0)
 assert(game.watch.views.is_empty())

 for node in [game.camera,game.world,game.hud,game.chart,game.dash,game.lens,game.ui,game.glass,game.pane,game.monitor]:node.free()
 game.free()
 print("Pass: spectator clean view, hidden HUD and inputs, preserved field effects, camera/playback shortcuts, twelve seats, match-local camera bookmarks and automatic restoration")
 quit()

func _init():
 test.call_deferred()
