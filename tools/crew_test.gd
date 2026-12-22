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
 print("Pass: idle and blocked crew selection, cycling and resumed delivery")
 quit()
