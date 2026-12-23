extends SceneTree
# Exercise the same snapshot fields and input path as the command panel.
var units={}
var selected=[]
var focus=0
var hud=null
var db={"types":{"trade":{"category":"Civil"},"tank":{"category":"Vehicles"}}}
var vis={"textures":{}}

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
 units[3][34]={"phase":"back","load":31,"value":31}
 if deck.job(units[3])!="Route blocked":
  quit(20)
  return
 units[3][31]=""
 if deck.job(units[3])!="Returning":
  quit(21)
  return
 units[3][31]="Route blocked"
 deck.update_data()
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
 units[2][15]="return"
 units[2][26]=1
 units[3][31]=""
 deck.update_data()
 if deck.stalled or deck.totals[1]!=1:
  quit(4)
  return
 units[2][21]=12
 units[2][22]=2
 units[4][15]="blocked"
 units[4][26]=2
 units[5][26]=2
 deck.update_data()
 if deck.totals!=[0,0,1,0] or deck.hauling!=[0,0,12] or deck.held[2]!=[units[4]]:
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
