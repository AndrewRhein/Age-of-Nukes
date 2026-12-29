extends SceneTree
const Deck=preload("res://command.gd")

class Art:
 var textures={}

class Game:
 var hud=Node2D.new()
 var vis=Art.new()
 var db={"types":{}}
 var units={}
 var selected=[]
 var focus=0
 var place="home"
 var refreshed=0
 func own(u):return u[2]==0
 func center_on(u):focus=int(u[0])
 func set_place(k):place=k
 func refresh():refreshed+=1

func row(id,seat=0,left=0,queue=[],options=["worker"]):
 var u=[]
 u.resize(37)
 u[0]=id
 u[2]=seat
 u[9]=left
 u[17]=options
 u[18]=queue
 return u

var failures=0
func check(ok,why):
 if not ok:
  printerr(why)
  failures+=1

func _init():run.call_deferred()

func run():
 var g=Game.new()
 root.add_child(g.hud)
 var deck=Deck.new(g)
 # Deliberately unsorted IDs, interleaved projects and rival facilities.
 g.units={90:row(90,0,0,[["worker",0]]),15:row(15,0,40),5:row(5,1,10),30:row(30,0,0,[["worker",12]]),8:row(8,0,0,[["worker",0]]),99:row(99,0,0,[]),12:row(12,0,0,[]),2:row(2,1,0,[]),10:row(10,0,0,[],[])}
 var e=InputEventKey.new()
 e.keycode=KEY_F8
 e.pressed=true
 for id in [8,15,30,90,8]:
  check(deck.hotkey(e) and g.selected==[id] and g.focus==id and g.place=="","F8 lost ordered project "+str(id))
 # Actual button dispatch, including Shift-click for jammed queues.
 var click=InputEventMouseButton.new()
 click.button_index=MOUSE_BUTTON_LEFT
 click.pressed=true
 click.position=Vector2(10,10)
 click.shift_pressed=true
 deck.buttons=[[Rect2(0,0,20,20),["do","production"],[],true]]
 deck.press(click)
 check(g.selected==[8],"Shift-click did not find waiting producer")
 e.shift_pressed=true
 check(deck.hotkey(e) and g.selected==[90],"Shift+F8 did not cycle waiting queue")
 check(deck.hotkey(e) and g.selected==[8],"Waiting cycle failed to wrap")
 e.shift_pressed=false
 e.ctrl_pressed=true
 check(deck.hotkey(e) and g.selected==[12],"Ctrl+F8 selected rival or busy site")
 check(deck.hotkey(e) and g.selected==[99],"Ctrl+F8 skipped idle facility")
 g.units.erase(99)
 check(deck.hotkey(e) and g.selected==[12],"Removed facility did not wrap to survivor")
 # Classification is live, not a cached HUD redraw. A completed queue and
 # construction site now change navigation categories.
 g.units[12][18]=[["worker",25]]
 g.units[15][9]=0
 check(deck.hotkey(e) and g.selected==[15],"Newly completed facility was missed")
 g.units[15][17]=[]
 check(deck.hotkey(e) and g.selected==[15] and "No idle" in deck.local_notice,"Empty list changed selection")
 # A separate service installation is an active project, even when the
 # center can still train workers through its independent queue.
 var wing=row(24)
 wing[1]="townCenter"
 wing[34]={"district":{"kind":"districtHousing","left":150,"total":300}}
 var rival=wing.duplicate(true)
 rival[0]=3;rival[2]=1
 g.units={24:wing,3:rival}
 e.ctrl_pressed=false
 check(deck.hotkey(e) and g.selected==[24],"F8 missed the only active service installation")
 e.shift_pressed=true
 check(deck.hotkey(e) and "No queues waiting" in deck.local_notice,"An installing service was classified as a blocked queue")
 e.shift_pressed=false
 e.ctrl_pressed=true
 check(deck.hotkey(e) and g.selected==[24],"The independent worker queue should remain available during installation")
 e.ctrl_pressed=false
 wing[18]=[["worker",0],["worker",12]]
 g.units[25]=row(25,0,10)
 check(deck.hotkey(e) and g.selected==[25] and deck.hotkey(e) and g.selected==[24],"Concurrent queue and installation repeated the same center or missed another project")
 e.shift_pressed=true
 check(deck.hotkey(e) and g.selected==[24],"Actual blocked queue at installing center missed")
 e.shift_pressed=false
 wing[18]=[]
 wing[34].district.left=0
 check(deck.production_sites("active")==[g.units[25]],"Completed wing remained active")
 wing[34].district.left=100
 check(deck.production_sites("active").size()==2,"New installation not added")
 wing[34].district={"kind":"","left":0,"total":0}
 check(deck.production_sites("active")==[g.units[25]],"Cancelled wing remained active")
 deck.reset()
 check(deck.last_prod==0 and deck.last_idle_prod==0 and deck.last_waiting_prod==0,"Match reset did not reset navigation")
 g.hud.free()
 if not failures:print("Pass: production navigation cycles active, waiting and idle own facilities, wraps, and handles changing snapshots and independent town service installations")
 quit(int(failures>0))
