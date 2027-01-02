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

class IndexedGame extends Game:
 var session={"seat":0,"civicReview":true,"players":[{"name":"Seat 0"}]}
 var state={"era":0}
 var mouse=Vector2(-1,-1)
 var index=preload("res://hud_owned_rows.gd").new()
 func own(u):return u[2]==session.seat
 func locator_owned_rows():return index.rows(units,session.seat)
 func unit_name(u):return str(u[0])

class PreviewDeck extends "res://command.gd":
 func icon(_k,_r,_civ=-1,_dim=false):pass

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

func indexed_navigation():
 var g=IndexedGame.new()
 g.hud.free()
 g.hud=preload("res://tools/initiatives_panel_test.gd").Ink.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var deck=PreviewDeck.new(g)
 var center=row(42,0,0,[["worker",5,0,10]])
 center[1]="townCenter"
 center[34]={"district":{"kind":"districtHousing","left":150,"total":300}}
 var annex=row(16,0,0,[],[])
 annex[1]="mine"
 annex[34]={"annex":{"kind":"annexFood","left":10,"total":20}}
 var legacy=row(80)
 legacy.resize(32)
 g.units={42:center,16:annex,80:legacy}
 for i in 300:g.units[100+i]=row(100+i,1,0,[["worker",0]])
 g.index.seed(g.units,0,[center,annex,legacy])
 check(g.index.valid and deck.production_sites("active")==[center,annex],"Indexed installation order or legacy row")
 g.session.civicReview=false
 check(deck.production_sites("active")==[center],"Disabled annex still active")
 g.session.civicReview=true
 # A removal, ownership loss and new waiting queue before the next redraw.
 var old=g.units
 var changed={42:row(42,1),8:row(8,0,0,[["worker",0,0,10]])}
 g.units=old.duplicate()
 g.units.merge(changed,true)
 g.units.erase(16)
 g.index.advance(old,g.units,changed,[16],0,false)
 deck.locate_production("waiting")
 check(g.selected==[8] and deck.production_sites("idle")==[legacy],"Navigation used stale summary")
 g.session.seat=1
 check(deck.production_sites("waiting").size()==300 and not g.index.valid,"Seat change leaked production")
 g.session.seat=0
 g.units=g.units.duplicate()
 g.units.erase(80);g.units.erase(8)
 g.index.seed(g.units,0,[])
 check(g.index.valid and deck.production_sites("active").is_empty(),"Empty owned set")
 g.units=g.units.duplicate()
 g.units[42]=center
 check(deck.production_sites("active")==[center] and not g.index.valid,"Rebased snapshot did not fall back")

 # Actual preview buttons retain queue priority, full blocked count and
 # both actions for a center that is training and installing concurrently.
 var blocked=row(7,0,0,[["worker",0,0,10]])
 var late=row(2,0,0,[["worker",0,0,10]])
 deck.production=[center,blocked,late]
 deck.installations=[center]
 deck.construction=[row(33,0,20)]
 var counts=deck.production_counts()
 check(counts==Vector2i(5,2) and deck.production_cards(0,counts.y)==[],"Zero-width preview")
 late[18].append(["worker",10,0,10])
 late[18][0][1]=1
 check(deck.production_counts()==Vector2i(6,1),"Same-site queue change missed or non-head order counted as waiting")
 late[18].pop_back()
 late[18][0][1]=0
 check(deck.production_cards(5,counts.y)==[blocked,late,center,deck.construction[0],center],"Preview order")
 deck.construction=[]
 for n in [1,4]:
  deck.x1=40+112+51*n
  deck.buttons.clear();g.hud.texts.clear()
  deck.overview()
  var jumps=deck.buttons.filter(func(b):return b[1][0]=="jump")
  check(jumps.map(func(b):return b[1][1])==[7,2,42,42].slice(0,n) and "2 waiting" in g.hud.texts,"Clipped preview or blocked count")
  if jumps.size()==4:check(jumps[2][2]!=jumps[3][2],"Installation reused the training tooltip")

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
 indexed_navigation()
 if not failures:print("Pass: production navigation cycles active, waiting and idle own facilities, wraps, and handles changing snapshots and independent town service installations")
 quit(int(failures>0))
