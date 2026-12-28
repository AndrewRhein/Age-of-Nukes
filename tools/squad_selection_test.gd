extends SceneTree

# Exercise real field, control group, order and panel paths with snapshot rows.
class Art:
 var objs={}
 var palette=[Color.RED]
 var textures={"flags":preload("res://art/flags.webp"),"icons":preload("res://art/icons.webp")}
 var crowd={"clock":.5}
 func model_for(_k,_civ):return null

class Field extends "res://main.gd":
 var sent
 func send(data):sent=data.duplicate(true)
 func refresh():pass
 func pick(p):return int(p.x)
 func band(u):return [Vector2(u[3],u[4]),0.]
 func center_at(pt):focus=pt
 func center_on(u):focus=Vector2(u[3],u[4])
 func soldier(id,sq,x,seat=0):
  var u=[id,"rifle",seat,x,10.,0.,0.,80,86,0,0.,0,false,false,0,"idle",-1,[],[]]
  u.resize(37)
  u[23]=0
  u[27]=12
  u[28]="aggressive"
  u[30]=[]
  u[32]=-1
  u[33]=0
  u[35]="line"
  u[36]=sq
  units[id]=u
  return u
 func portrait(id,shift=false,ctrl=false):
  deck.buttons=[[Rect2(0,0,30,30),["select",id],[],true]]
  var e=InputEventMouseButton.new()
  e.button_index=MOUSE_BUTTON_LEFT
  e.position=Vector2(10,10)
  e.shift_pressed=shift
  e.ctrl_pressed=ctrl
  deck.press(e)

var failures=0
func check(ok,reason):
 if not ok:
  printerr(reason)
  failures+=1

func _init():
 run.call_deferred()

func run():
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart]:g.add_child(child)
 if is_instance_valid(g.civ_files):g.add_child(g.civ_files)
 root.add_child(g.hud)
 g.vis=Art.new()
 g.state={"tech":{}}
 g.session={"seat":0,"players":[{"civ":0,"name":"Blue"}]}
 g.sound=false
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.deck=preload("res://command.gd").new(g)
 g.focus=Vector2(10,10)
 g.zoom=1.
 g.deck.x1=680.
 g.hud.draw.connect(func():
  g.deck.buttons.clear()
  if g.deck.group.size()==1:g.deck.single(g.deck.unit)
  elif g.deck.group:g.deck.formation())
 var first=g.soldier(1,7,10.)
 g.soldier(2,7,12.)
 g.soldier(3,8,14.)
 g.soldier(4,8,100.) # Off screen
 g.soldier(5,0,15.)
 g.soldier(6,7,11.,1)
 g.soldier(7,0,9.)[1]="tank"
 g.choose(Vector2(2,0))
 check(g.selected==[2,1],"Click should preserve the first pick and expand only friendly members")
 g.deck.selection_rows()
 g.hud.queue_redraw()
 await process_frame
 await process_frame
 check(g.deck.buttons.size()==1 and g.deck.buttons[0][2][1]=="Rifle squad","Single squad card missing")
 g.order(Vector2(21,20),0)
 check(g.sent.data.ids==[2,1] and g.sent.data.kind=="go","Incomplete move order")
 g.select_box(Rect2(10,10,1,1),false)
 check(g.selected==[1,2],"Box clipped the squad")
 g.control_group(KEY_1,true,false)
 g.select_box(Rect2(14,10,2,1),true)
 g.select_box(Rect2(14,10,2,1),true)
 check(g.selected==[1,2,3,5,4] and g.selection_count(g.selected)==3,"Shift-box duplicated a soldier or lost an off-screen member")
 g.deck.selection_rows()
 check(g.deck.group.size()==3 and g.deck.squad_totals[7]=={"count":2,"hp":160.,"max":172.} and first[7]==80,"Roster did not collapse squads or changed snapshot health")
 g.hud.queue_redraw()
 await process_frame
 await process_frame
 check(g.deck.buttons.map(func(b):return b[1])==[["select",1],["select",3],["select",5]],"Wrong squad portrait targets")
 var edges=g.squad_rings(true)
 check(edges.size()==2 and edges[0][0].is_equal_approx(edges[0][-1]),"Expected one closed perimeter per squad")
 var rings=g.squad_rings()
 check(rings.size()==2 and is_equal_approx(rings[0].x,11.) and rings[0].z>1.3,"Expected two enclosing rings")
 var moved=first.duplicate()
 moved[3]=8.
 g.vis.objs[1]={"place":{"a":first,"b":moved,"t0":0.,"t1":1.}}
 check(is_equal_approx(g.squad_rings()[0].x,10.5),"Ring ignored the displayed march step")
 g.vis.objs.clear()
 g.portrait(1,true)
 check(g.selected==[3,5,4],"Shift-click left part of a squad selected")
 g.portrait(3)
 check(g.selected==[3,4],"Portrait selected a lone soldier")
 g.deck.focus_id(1)
 check(g.selected==[1,2],"Centering broke the squad")
 g.choose(Vector2(1,0),true)
 check(g.selected==[1,2,3,5,4],"Double-click left an off-screen soldier behind")
 g.selected.append(7)
 g.portrait(1,false,true)
 check(g.selected==[1,2,3,5,4],"Ctrl-click failed to isolate riflemen")
 g.units.erase(1)
 g.soldier(8,7,12.5)
 g.control_group(KEY_1,false,false)
 check(g.selected==[2,8],"Recall lost replacements or retained a casualty")
 var late=g.soldier(9,7,13.)
 g.whole_squads({9:late})
 check(g.selected==[2,8,9],"A late arrival missed the selection")
 # A double tap centers on everyone deployed, including late arrivals.
 g.last_group_key=KEY_1
 g.last_group_at=Time.get_ticks_msec()
 g.control_group(KEY_1,false,false)
 check(g.focus.is_equal_approx(Vector2(12.5,10.)),"Camera ignored late squad members")
 g.selected=[7]
 g.control_group(KEY_1,true,true)
 g.units.erase(2)
 g.control_group(KEY_1,false,false)
 check(g.selected==[7,8,9],"Ctrl+Shift lost a squad after its original members fell")
 g.order(Vector2(21,20),0)
 check(g.sent.data.ids==[7,8,9],"Group order omitted surviving soldiers")
 g.selected=[7,8]
 g.control_group(KEY_1,false,true)
 check(g.selected==[7,8,9],"Shift recall duplicated a late soldier")
 g.selected=[7]
 g.control_group(KEY_1,true,false)
 g.control_group(KEY_1,false,false)
 check(g.selected==[7],"Overwriting a control group retained a squad")
 g.selected=[8,9]
 g.control_group(KEY_2,true,false)
 g.selected=[]
 g.control_group(KEY_2,true,false)
 g.control_group(KEY_2,false,false)
 check(g.selected.is_empty(),"Clearing a group retained its squad")
 g.soldier(2,7,12.)
 g.units.erase(8)
 g.units.erase(9)
 g.selected=[2]
 g.deck.selection_rows()
 check(g.deck.group.size()==1 and g.deck.squad_totals[7].count==1,"Last survivor lost its card")
 g.choose(Vector2(6,0))
 g.deck.selection_rows()
 check(g.selected==[6] and not g.squad_rings() and not g.deck.squad_totals,"Enemy inspection should stay individual")
 var hero=g.soldier(29,0,10.)
 hero[1]="president"
 g.selected=[29]
 g.deck.activate("airstrike",false)
 check(g.intent=="airstrike","Strike did not arm")
 g.order(Vector2(50.,20.),0)
 check(g.intent=="airstrike","Out-of-range click lost targeting")
 g.order(Vector2(12.,10.),0)
 check(g.sent.data.what=="airstrike" and g.sent.data.x==1200 and not g.intent,"No strike order")
 hero[23]=445
 g.deck.activate("airstrike",false)
 check(not g.intent,"Hero power rearmed while cooling down")
 g.hud.free()
 g.free()
 if not failures:print("Pass: squad clicks, box, orders, roster, rings, groups, casualties and arrivals")
 quit(int(failures>0))
