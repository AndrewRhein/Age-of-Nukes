extends SceneTree
# Real client input and CanvasItem drawing, with snapshot rows instead of
# a live multiplayer session. There must be no simulation orders.
class Art:
 var textures={}
 var objs={}
 var mapn=448
 func remove(id):objs.erase(id)

class Game extends "res://main.gd":
 var sent=[]
 var saves=0
 var squad_reads=0
 func squad_of(u)->int:
  squad_reads+=1
  return super(u)
 func _ready():pass
 func _process(_dt):pass
 func send(data):sent.append(data.duplicate(true))
 func save_profile():saves+=1
 func refresh():pass
 func center_at(pt):focus=pt
 func camera_target(u):return Vector2(u[3],u[4])

var failures=0
func check(ok,why):
 if not ok:
  printerr(why)
  failures+=1

func row(id,k,seat,sq=0,hp=50):
 var u=[id,k,seat,10.+float(id%30),20.+float(id%13),0.,0.,hp,100,0,0.,0,false,false,0,"idle",-1,[],[]]
 u.resize(37)
 u[36]=sq
 return u

func click(g,key,button=MOUSE_BUTTON_LEFT,ctrl=false,shift=false,double=false,alt=false):
 var item=g.group_strip_rects().filter(func(v):return v[1]==key)
 check(item.size()==1,"Missing group click region: "+str(key))
 if item.is_empty():return
 var event=InputEventMouseButton.new()
 event.position=item[0][0].get_center()
 event.pressed=true
 event.button_index=button
 event.ctrl_pressed=ctrl
 event.shift_pressed=shift
 event.double_click=double
 event.alt_pressed=alt
 g._unhandled_input(event)
 event.pressed=false
 g._unhandled_input(event)

func key(g,k,ctrl=false,shift=false):
 var e=InputEventKey.new()
 e.pressed=true
 e.keycode=k
 e.ctrl_pressed=ctrl
 e.shift_pressed=shift
 g._unhandled_input(e)

func draw(g,hover_key=-2):
 if hover_key!=-2:
  var item=g.group_strip_rects().filter(func(v):return v[1]==hover_key)
  if item:g.mouse=item[0][0].get_center()
 g.hud.queue_redraw()
 await process_frame
 await process_frame

func displayed(g,k):
 var items=g.deck.buttons.filter(func(b):return b[1]==["control_group",k])
 return items[0][2] if items else []

func _init():run.call_deferred()
func run():
 var g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart]:g.add_child(child)
 if is_instance_valid(g.civ_files):g.add_child(g.civ_files)
 root.add_child(g.hud)
 g.vis=Art.new()
 g.page="game"
 g.size=Vector2(1024,600)
 g.state={"win":-1,"dead":false,"tick":30,"playerScores":[]}
 var players=[]
 for seat in 12:
  players.append({"civ":0,"name":"Commander "+str(seat)})
  g.state.playerScores.append([0,0])
 g.session={"seat":0,"players":players,"online":true}
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.deck=preload("res://command.gd").new(g)
 g.deck.layout()
 g.hud.draw.connect(func():
  g.deck.buttons.clear();g.deck.hover=[]
  g.deck.draw_group_strip()
  if g.deck.hover:g.deck.tooltip(g.deck.hover[2]))
 for id in [1,2]:g.units[id]=row(id,"rifle",0,7)
 g.units[3]=row(3,"worker",0)
 g.units[4]=row(4,"rifle",1,7)
 g.units[5]=row(5,"worker",0,0,0)
 g.selected=[1,2]
 click(g,KEY_1,MOUSE_BUTTON_LEFT,true)
 check(g.group_members(KEY_1)==[1,2],"Ctrl-click did not store whole squad")
 g.selected=[3]
 click(g,KEY_1,MOUSE_BUTTON_LEFT,true,true)
 check(g.group_members(KEY_1)==[1,2,3],"Ctrl-Shift-click failed to add selection")
 await draw(g,KEY_1)
 var shown=displayed(g,KEY_1)
 check(shown.size()==3 and "2 deployed" in shown[1] and "Rifle squad" in shown[2] and "Worker" in shown[2],"Count and composition must count a squad once")
 var bounds=Rect2(0,0,g.size.x,g.size.y)
 var layout=g.group_strip_rects()
 check(layout.size()==11,"Ten groups and collapse button required")
 for i in layout.size():
  var r=layout[i][0]
  check(bounds.encloses(r) and r.end.x<=298 and r.end.y<g.size.y-g.panel_y,"Control strip escaped compact action column")
  for j in range(i):check(not r.intersects(layout[j][0]),"Control slots overlap")
 g.selected=[4]
 click(g,KEY_1,MOUSE_BUTTON_LEFT,true)
 check(g.group_members(KEY_1)==[1,2,3],"Inspected enemy was saved or wiped group")
 click(g,KEY_1,MOUSE_BUTTON_LEFT,false,true)
 check(g.selected==[1,2,3],"Shift recall kept an inspected enemy")
 click(g,KEY_1,MOUSE_BUTTON_LEFT,false,false,true)
 check(g.focus.is_equal_approx((g.camera_target(g.units[1])+g.camera_target(g.units[2])+g.camera_target(g.units[3]))/3.),"Double-click failed to center")
 click(g,KEY_1,MOUSE_BUTTON_RIGHT,false,false,false,true)
 check(g.groups.has(KEY_1),"Alt ping gesture cleared group")
 click(g,KEY_1,MOUSE_BUTTON_RIGHT)
 check(not g.groups.has(KEY_1) and not g.group_squads.has(KEY_1) and g.selected==[1,2,3],"Right-click did not clear group without changing selection")
 # Preserve anchors for boarding or death; only deployed, living rows count.
 g.selected=[1,2,5,4]
 click(g,KEY_2,MOUSE_BUTTON_LEFT,true)
 check(g.group_members(KEY_2)==[1,2],"Dead or foreign unit stored")
 g.units.erase(1)
 g.units.erase(2)
 check(g.group_members(KEY_2).is_empty() and g.group_squads.has(KEY_2),"Boarded group lost its anchor")
 await draw(g,KEY_2)
 check("0 deployed" in displayed(g,KEY_2)[1],"Boarded group falsely displayed visible units")
 g.units[8]=row(8,"rifle",0,7)
 g.units[9]=row(9,"rifle",0,7,0)
 await draw(g,KEY_2)
 check("1 deployed" in displayed(g,KEY_2)[1],"Returned squad was missing or duplicated on the strip")
 click(g,KEY_2)
 check(g.selected==[8],"Returned group included stale/dead or rival rows")
 # Rewind invalidates an anchor/id beyond the stable point. Reused IDs
 # should not select a new squad after correction.
 g.units[500]=row(500,"worker",0,0)
 g.units[501]=row(501,"rifle",0,31)
 g.selected=[500,501]
 click(g,KEY_3,MOUSE_BUTTON_LEFT,true)
 g.reconcile_replay({"restored":[],"stable":499})
 g.units[500]=row(500,"worker",0)
 g.units[501]=row(501,"rifle",0,31)
 check(g.group_members(KEY_3).is_empty(),"Group retained unstable ID through replay")
 # Ten squad slots should not each scan an unrelated army on redraw.
 g.units.clear();g.groups.clear();g.group_squads.clear()
 for i in 2000:g.units[1000+i]=row(1000+i,"rifle",0,1+floori(i/15.))
 for j in 10:
  g.selected=range(1000+j*15,1015+j*15)
  key(g,KEY_0+j,true)
 g.squad_reads=0
 await draw(g,KEY_0)
 check(g.squad_reads<2000,"Control strip rescanned the army for deployed squads")
 for j in 10:check("1 deployed" in displayed(g,KEY_0+j)[1],"Squad count changed on a large field")
 # Populate every slot with 2,000 owned and 11 rival seats. Large slots
 # still use the same own-only selection helper, not player-score rows.
 g.units.clear();g.groups.clear();g.group_squads.clear()
 for j in 2000:g.units[1000+j]=row(1000+j,"worker",0)
 for seat in range(1,12):
  for j in 20:g.units[10000+seat*20+j]=row(10000+seat*20+j,"worker",seat)
 g.selected=range(1000,3000)
 for j in 10:key(g,KEY_0+j,true)
 await draw(g,KEY_0)
 check("2000 deployed" in displayed(g,KEY_0)[1],"2,000-unit count was truncated or inflated")
 check(g.deck.buttons.filter(func(b):return b[1][0]=="control_group").size()==10,"Ten large groups not drawn")
 g.selected=[10020]
 click(g,KEY_0,MOUSE_BUTTON_LEFT,false,true)
 check(g.selected==range(1000,3000),"Large group recall mixed other seats or lost IDs")
 click(g,-1)
 check(not g.group_strip_open and g.saves==1 and g.group_strip_rects().size()==1,"Collapse preference not saved")
 await draw(g)
 check(g.deck.buttons.size()==1 and g.deck.buttons[0][1]==["group_toggle"],"Hidden group slots retained hit targets")
 g.selected=[10020]
 key(g,KEY_0)
 check(g.selected==range(1000,3000),"Keyboard recall stopped when collapsed")
 click(g,-1)
 check(g.group_strip_open and g.saves==2,"Expand preference not saved")
 # The strip is a private local active-player feature; modal and finished
 # states have no draw or hit region.
 g.session.watch=true
 check(g.group_strip_rects().is_empty(),"Spectator exposed groups")
 await draw(g)
 check(g.deck.buttons.is_empty(),"Spectator drew private group buttons")
 g.session.watch=false
 g.state.dead=true
 check(g.group_strip_rects().is_empty(),"Eliminated player still exposed strip")
 g.state.dead=false
 g.desk.page="workers"
 check(g.group_strip_rects().is_empty(),"Workforce modal overlapped group inputs")
 g.desk.page=""
 g.deck.tree_open=true
 check(g.group_strip_rects().is_empty(),"Technology tree overlapped strip")
 g.deck.tree_open=false
 g.showing_menu=true
 check(g.group_strip_rects().is_empty(),"Menu did not suppress group controls")
 g.showing_menu=false
 check(g.sent.is_empty(),"Group controls emitted network orders")
 g.hud.free();g.free()
 if not failures:print("Pass: real control-group strip, local click and key paths, own-only composition, casualties, boarding, replay, 2,000 units, 12 seats, compact layout and modal isolation")
 quit(int(failures>0))
