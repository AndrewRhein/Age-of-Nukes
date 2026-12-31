extends SceneTree
# Exercise the same snapshot fields and input path as the command panel.
var units={}
var selected=[]
var focus=0
var hud=null
var db={"types":{"trade":{"category":"Civil"},"tank":{"category":"Vehicles"}}}
var vis={"textures":{}}
var nodes={}
var motion={"cursor":80.}

# A hidden launcher must draw only its public impact outline.
class MapInk:
 var outline=PackedVector2Array()
 var view=Rect2()
 var lines=PackedVector2Array()
 var colors=PackedColorArray()
 func draw_rect(r,_color,_fill,_width):view=r
 func draw_polyline(points,_color,_width,_smooth):outline=points
 func draw_multiline_colors(points,tints,_width):
  lines=points
  colors=tints

class MapGame extends "res://main.gd":
 var destinations=[]
 func save_profile():pass # Native input fixture must not modify a real profile.
 func move_camera():update_scene=true
 func order(pt,_id):destinations.append(pt)
 func click_map(pt,button=MOUSE_BUTTON_LEFT,down=true):
  var e=InputEventMouseButton.new()
  e.position=pt
  e.pressed=down
  e.button_index=button
  _unhandled_input(e)

func own(u):return u[2]==0
func set_place(_k):pass
func refresh():pass
func center_on(u):focus=u[0]

func add_unit(id,k,state,notice="",seat=0):
 var u=[]
 u.resize(35)
 u[0]=id
 u[1]=k
 u[2]=seat
 u[7]=100
 u[9]=0
 u[15]=state
 u[18]=[]
 u[21]=0
 u[22]=-1
 u[26]=-1
 u[30]=[]
 u[31]=notice
 units[id]=u

func _init():
 add_unit(1,"worker","idle")
 add_unit(2,"worker","blocked")
 add_unit(3,"trade","trade","Route blocked")
 add_unit(4,"worker","idle","Guard")
 add_unit(5,"worker","blocked","",1)
 add_unit(6,"worker","idle")
 units[6][30]=[[90,90]]
 add_unit(7,"tank","attack","Route blocked")
 var deck=preload("res://command.gd").new(self)
 if not check_routes(deck):
  printerr("Strike route visibility or timing failed")
  quit(42)
  return
 print("Pass: minimap liftoff, descent, hidden sources and interrupted launches")
 if not check_map(deck):
  printerr("Incorrect minimap warning or resource markers")
  quit(43)
  return
 print("Pass: projected impact boundaries, explored resources, depletion, restoration and resize")
 var saved=units
 units={}
 if not check_markers(deck):
  printerr("Incorrect minimap unit visibility, stacking or refresh")
  quit(45)
  return
 units=saved
 deck.h=hud
 deck.reset()
 print("Pass: batched minimap units, mode changes, fog, seat switches, resize and replay")
 var game=MapGame.new()
 for node in [game.camera,game.world,game.hud,game.chart,game.dash,game.lens,game.ui]:game.add_child(node)
 if game.civ_files:game.add_child(game.civ_files)
 var navigated=check_navigation(game)
 var scoreboard=navigated and check_scores(game)
 game.free()
 if navigated and not scoreboard:
  printerr("Scoreboard rows, toggle or input isolation failed")
  quit(46)
  return
 if not navigated:
  printerr("Minimap click, drag or order landed outside the intended area")
  quit(44)
  return
 print("Pass: minimap camera centering, edge drags, orders and post-match navigation")
 units[3][34]={"phase":"back","load":31,"value":31}
 if deck.job(units[3])!="Route blocked":
  quit(20)
  return
 units[3][31]=""
 if deck.job(units[3])!="Returning":
  quit(21)
  return
 units[3][31]="Route blocked"
 # Invalid or dead snapshot HP must never become a current locator, and
 # reading those legacy/malformed rows must not emit a script error.
 var invalid_ids=[]
 for hp in [null,"not health",0,-1,false,INF,NAN]:
  for status in ["idle","blocked"]:
   var id=8+invalid_ids.size()
   add_unit(id,"worker",status)
   units[id][7]=hp
   invalid_ids.append(id)
 deck.update_data()
 if deck.idle.any(func(u):return u[0] in invalid_ids) or deck.stalled.any(func(u):return u[0] in invalid_ids):
  printerr("Malformed or dead row became a locator");quit(47);return
 var key=InputEventKey.new()
 key.keycode=KEY_I
 key.pressed=true
 key.shift_pressed=true
 if not deck.hotkey(key) or selected!=[1]:
  quit(1)
  return
 key.ctrl_pressed=true
 if not deck.hotkey(key) or selected!=[2,3]:
  quit(2)
  return
 key.shift_pressed=false
 for id in [2,3,2]:
  if not deck.hotkey(key) or selected!=[id] or focus!=id:
   quit(3)
   return
 for id in invalid_ids:units.erase(id)
 units[2][15]="return"
 units[2][26]=1
 units[3][31]=""
 deck.update_data()
 if deck.stalled or deck.totals[1]!=1:
  quit(4)
  return
 units[2][21]=17.5
 units[2][22]=2
 units[4][15]="blocked"
 units[4][26]=2
 units[5][26]=2
 deck.update_data()
 if deck.totals!=[0,0,1,0] or deck.hauling!=[0,0,17.5] or deck.held[2]!=[units[4]]:
  quit(5)
  return
 var e=InputEventMouseButton.new()
 e.button_index=MOUSE_BUTTON_LEFT
 e.position=Vector2(10,10)
 deck.buttons=[[Rect2(0,0,50,50),["resource",2],[],true]]
 deck.press(e)
 if selected!=[2]:
  quit(6)
  return
 e.shift_pressed=true
 deck.press(e)
 if focus!=4 or selected!=[4]:
  quit(7)
  return
 print("Pass: resource selection, in-transit cargo and locating a blocked hauler")
 print("Pass: idle and blocked crew selection, cycling and resumed delivery")
 quit()

func check_routes(deck):
 var warning={"from":7,"lift":50,"end":150,"x":42,"y":91}
 var source={7:[7,"silo",0,22.,18.]}
 deck.track_launches([warning],{},40)
 if deck.launches:return false
 deck.track_launches([warning],source,50)
 deck.track_launches([warning],{},80)
 if deck.launches.get(7)!=[150,Vector2(22.,18.)]:return false
 if deck.route_progress(warning,67.)!=0. or deck.route_progress(warning,126.)!=1.:return false
 if absf(deck.route_progress(warning,96.5)-.5)>.0001:return false
 deck.track_launches([],{},150)
 deck.track_launches([warning],source,90)
 if deck.launches:return false
 deck.track_launches([warning],source,39)
 deck.track_launches([],{},40)
 return deck.launches.is_empty()

func check_map(deck):
 var ink=MapInk.new()
 deck.h=ink
 var target=Vector2(52.5,89.25)
 # Include a non-preset edge for crowded starts. Invert the HUD's actual
 # drawing commands so a fixed pixel radius cannot pass on any one map.
 for edge in [184,224,264,312,248]:
  vis.mapn=edge
  deck.map_layout()
  for radius in [16.,9.]:
   deck.draw_launch({"from":7,"x":target.x,"y":target.y,"lift":50,"end":150,"radius":radius})
   if ink.outline.size()<25 or ink.outline[0]!=ink.outline[-1]:return false
   for pt in ink.outline:
    if absf(deck.mini_click(pt).distance_to(target)-radius)>.001:return false
 vis.visibility=Image.create_empty(vis.mapn,vis.mapn,false,Image.FORMAT_L8)
 nodes={1:[1,5.5,6.5,10,1.,0],2:[2,7.5,8.5,8,1.,2],3:[3,9.5,8.5,1,1.,1]}
 vis.visibility.set_pixel(5,6,Color8(108,108,108))
 vis.visibility.set_pixel(9,8,Color.WHITE)
 deck.draw_supplies()
 var berry=deck.map_point(Vector2(5.5,6.5))
 var half_line=Vector2(.9*184./248.,0.)
 if ink.lines!=PackedVector2Array([berry-half_line,berry+half_line]):return false
 if ink.colors!=PackedColorArray([Color("f6a557")]):return false
 # Godot clears the previous draw commands on every HUD redraw.
 ink.lines=PackedVector2Array()
 deck.draw_supplies()
 if ink.lines.size()!=2:return false
 vis.visibility.set_pixel(7,8,Color.WHITE)
 deck.update_data()
 deck.draw_supplies()
 if ink.colors!=PackedColorArray([Color("f6a557"),Color("c6d2e0")]):return false
 # Losing a node and restoring it can happen with the same fog and tick.
 var bush=nodes[1]
 nodes.erase(1)
 deck.update_data()
 deck.draw_supplies()
 if ink.colors!=PackedColorArray([Color("c6d2e0")]):return false
 nodes[1]=bush
 deck.update_data()
 deck.draw_supplies()
 if ink.colors!=PackedColorArray([Color("c6d2e0"),Color("f6a557")]):return false
 vis.visibility.set_pixel(7,8,Color.BLACK)
 deck.update_data()
 deck.draw_supplies()
 if ink.colors!=PackedColorArray([Color("f6a557")]):return false
 deck.x1+=120.
 deck.top+=40.
 deck.map_layout()
 deck.draw_supplies()
 if not ink.lines[0].is_equal_approx(berry+Vector2(120,40)-half_line):return false
 deck.reset()
 deck.h=hud
 return deck.supply_lines.is_empty() and deck.supply_colors.is_empty()

func check_navigation(game):
 game.page="game"
 game.vis={"textures":{},"mapn":144}
 game.state={"dead":false,"win":-1}
 var deck=preload("res://command.gd").new(game)
 game.deck=deck
 var ink=MapInk.new()
 deck.h=ink
 for observer in [false,true]:
  game.session={"watch":observer}
  game.watch.action=true
  game.zoom=.5 if observer else game.FIELD_ZOOM
  game.size=Vector2(1920,1080) if observer else Vector2(1280,720)
  game.vis.mapn=248 if observer else 144
  deck.top=game.size.y-game.panel_y
  deck.x1=game.size.x-338.
  deck.map_layout()
  var middle=Vector2(game.size.x*.5,(32.+deck.top)*.5)
  var target=Vector2.ONE*game.vis.mapn*.5+Vector2(-12.5,4.5)
  game.click_map(deck.map_point(target))
  if not game.minimoving or game.watch.action or game.screen(target).distance_to(middle)>.01:return false
  deck.draw_camera_view()
  if ink.view.get_center().distance_to(deck.map_point(target))>.01:return false
  var drag=InputEventMouseMotion.new()
  drag.position=deck.map_point(target+Vector2(9,-8))
  game._unhandled_input(drag)
  if game.at(middle).distance_to(target+Vector2(9,-8))>.001:return false
  drag.position=deck.map_center+Vector2(0,-100)
  game._unhandled_input(drag)
  game.click_map(drag.position,MOUSE_BUTTON_LEFT,false)
  if game.minimoving or game.at(middle).length()>.001:return false
  # At a corner, the view must end along the two sloping map edges.
  ink.outline=PackedVector2Array()
  deck.draw_camera_view()
  if ink.outline.size()<4 or ink.outline[0]!=ink.outline[-1]:return false
  if not ink.outline.has(deck.map_point(Vector2.ZERO)):return false
  for pt in ink.outline:
   if deck.map_point(deck.mini_click(pt)).distance_to(pt)>.01:return false
 game.session.watch=false
 var corner=deck.map_center+Vector2(-90,55)
 game.click_map(corner)
 game.click_map(corner,MOUSE_BUTTON_RIGHT)
 if game.minimoving or game.destinations:return false
 var rally=Vector2(132.5,110.5)
 game.click_map(deck.map_point(rally),MOUSE_BUTTON_RIGHT)
 game.attack=true
 game.click_map(deck.map_point(rally))
 if game.destinations.size()!=2 or game.minimoving:return false
 for pt in game.destinations:
  if pt.distance_to(rally)>.001:return false
 # A pending attack must not consume a camera click after victory.
 game.state.win=0
 game.click_map(deck.map_center)
 return game.minimoving and game.destinations.size()==2

class ScoreInk:
 var labels=[]
 var baselines=[]
 func draw_rect(_r,_color,_filled=true,_width=-1.):pass
 func draw_string(_font,pt,s,_align,_w,_fs,_c):
  labels.append(s)
  baselines.append(pt.y)

func check_scores(game):
 game.minimoving=false
 game.state={"win":-1,"dead":false,"playerScores":[],"statusRows":[]}
 game.vis.palette=[]
 game.session={"seat":1,"watch":false,"players":[]}
 game.size=Vector2(1280,720)
 for i in 12:
  game.session.players.append({"name":"Seat "+str(i)})
  game.state.playerScores.append([123+i,567+i])
  game.state.statusRows.append([i==2])
  game.vis.palette.append(Color.BLUE)
 var deck=game.deck
 var ink=ScoreInk.new()
 deck.h=ink
 deck.draw_scores()
 if ink.labels.size()!=39 or ink.labels.slice(-3)!=["Seat 11","134","578"]:return false
 var r=deck.score_area()
 if r.end.y>=game.size.y-game.panel_y:return false
 game.click_map(r.get_center(),MOUSE_BUTTON_RIGHT)
 game.click_map(r.position+Vector2(10,10))
 if deck.scores_open or game.destinations.size()!=2:return false
 ink.labels.clear()
 deck.draw_scores()
 if ink.labels.size()!=1 or deck.score_area().size.y!=deck.SCORE_HEADER:return false
 var key=InputEventKey.new()
 key.keycode=KEY_F6
 key.pressed=true
 game._unhandled_input(key)
 if not deck.scores_open:return false
 # Four dispatch buttons must still work on the smallest display.
 game.size=Vector2(1024,600)
 var fourth=Rect2(game.size.x-299,79+3*31,287,28)
 var compact=deck.score_area()
 if compact.intersects(fourth):return false
 ink.baselines.clear()
 deck.draw_scores()
 if ink.baselines.size()!=39 or ink.baselines[-1]>=compact.end.y:return false
 if ink.baselines[6]-ink.baselines[3]<16:return false
 game.click_map(compact.position+Vector2(10,10))
 if deck.scores_open:return false
 game.click_map(deck.score_area().get_center())
 if not deck.scores_open or deck.score_area()!=compact:return false
 game.session.watch=true
 game.state.board=game.state.playerScores
 if deck.score_area().intersects(game.watch.area()):return false
 game.size=Vector2(1920,1080)
 if deck.score_area().end.x!=1915:return false
 print("Pass: all 12 score rows, collapse, F6, order isolation and spectator layout")
 return true

class MarkerInk:
 var calls=[]
 func draw_multiline_colors(points,tints,width):
  calls.append([points,tints,width])
 func draw_rect(r,color,_fill,_width):
  calls.append([r,color])

func check_markers(deck):
 var ink=MarkerInk.new()
 deck.h=ink
 db.types.merge({"hq":{"b":true},"worker":{},"fpv":{},"sub":{"sub":true},"mine":{"b":true}})
 vis.palette=[Color.RED,Color.BLUE]
 var own_color=Color.RED.lightened(.11)
 var enemy_color=Color.BLUE.lightened(.11)
 for k in ["tank","worker","hq","mine","sub","fpv","fpv","tank"]:
  var id=units.size()+1
  add_unit(id,k,"idle","",0 if id in [1,6] else 1)
  units[id][3]=12.
  units[id][4]=20.
 units[5][34]={"track":false}
 deck.map_layout()
 deck.update_data()
 deck.draw_unit_markers()
 # SceneTree direct deck has no match session: still draw, but never
 # authorize accepted-snapshot marker reuse from an unknown seat.
 if deck.marker_source_matches():return false
 var pt=deck.map_point(Vector2(12,20)).round()
 # Stacked dots keep their order, including the border between batches.
 if ink.calls.size()!=5 or ink.calls[0][1]!=PackedColorArray([own_color,enemy_color]):return false
 var scale=184./248.
 var outline=Vector2.ONE*(5.*scale+2.)
 if not is_equal_approx(ink.calls[1][2],5.*scale) or ink.calls[2][1]!=deck.GOLD:return false
 if not ink.calls[2][0].is_equal_approx(Rect2(pt-outline*.5,outline)):return false
 if not is_equal_approx(ink.calls[3][2],2.9*scale):return false
 if ink.calls[4][1]!=PackedColorArray([own_color,enemy_color]):return false
 if ink.calls[4][0].size()!=4 or not ink.calls[4][0][0].is_equal_approx(pt-Vector2.RIGHT*(.9*scale)):return false
 var first=deck.marker_batches[0]
 ink.calls.clear()
 deck.draw_unit_markers()
 if ink.calls.size()!=5 or deck.marker_batches[0]!=first:return false
 deck.mode=1
 ink.calls.clear()
 deck.draw_unit_markers()
 if ink.calls.size()!=4 or ink.calls[0][1].size()!=1:return false
 deck.mode=2
 ink.calls.clear()
 deck.draw_unit_markers()
 if ink.calls.size()!=4 or ink.calls[0][1]!=PackedColorArray([enemy_color]) or not is_equal_approx(ink.calls[3][2],2.9*scale):return false
 deck.mode=0
 deck.x1+=100
 deck.map_layout()
 ink.calls.clear()
 deck.draw_unit_markers()
 if not ink.calls[0][0][0].is_equal_approx(pt+Vector2(100.-.9*scale,0)):return false
 # Another snapshot can change sonar or ownership without advancing time.
 units[5][34].track=true
 units[6][2]=1
 units.erase(8)
 deck.update_data()
 ink.calls.clear()
 deck.draw_unit_markers()
 if ink.calls.size()!=5 or ink.calls[4][1]!=PackedColorArray([enemy_color]):return false
 units[5][34].track=false
 deck.update_data()
 ink.calls.clear()
 deck.draw_unit_markers()
 if ink.calls.size()!=4:return false
 var prior=2.
 for edge in [184,224,264,312]:
  vis.mapn=edge
  deck.map_layout()
  ink.calls.clear()
  deck.draw_unit_markers()
  var width=ink.calls[0][2]
  if width<1. or width>=prior or ink.calls[1][2]<=ink.calls[3][2] or ink.calls[3][2]<=width:return false
  prior=width
 deck.reset()
 return deck.marker_batches.is_empty()
