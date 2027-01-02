extends SceneTree

# Exercise real field, control group, order and panel paths with snapshot rows.
class Art:
 var mapn=208
 var objs={}
 var palette=[Color.RED]
 var textures={"flags":preload("res://art/flags.webp"),"icons":preload("res://art/icons.webp")}
 var crowd={"clock":.5}
 func model_for(_k,_civ,_seat=-1):return null

class Field extends "res://main.gd":
 var sent
 var drawn_routes=[]
 func draw_waypoints(anchor,turns):
  drawn_routes.append([anchor,turns])
  super(anchor,turns)
 var outline_builds=0
 func squad_outline(hull,feet,radius):
  outline_builds+=1
  return super(hull,feet,radius)
 func send(data):sent=data.duplicate(true)
 func refresh():pass
 var ground=false
 func pick(p):return -1 if ground else int(p.x)
 func band(u):return [Vector2(u[3],u[4]),0.]
 func center_at(pt):focus=pt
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

# Compare the drawn outline to the extremities of all the projected feet.
# Include mixed heights so a single offset for the whole squad cannot pass.
func check_outline(g,feet):
 var edges=g.squad_rings()
 if edges.size()!=1 or edges[0].size()<4:
  check(false,"Expected one nonempty contour")
  return
 var edge=edges[0]
 check(edge[0]==edge[-1],"Open squad contour")
 for i in 32:
  var axis=Vector2.from_angle(i*TAU/32.)
  var expected=-INF
  for foot in feet:
   for j in 16:
    var pos=Vector2(foot.x,foot.z)+Vector2.from_angle(j*TAU/16.)*.38
    expected=maxf(expected,axis.dot(g.screen(pos,foot.y)))
  var actual=-INF
  for point in edge:actual=maxf(actual,axis.dot(point))
  if absf(expected-actual)>.01:
   check(false,"Perimeter misses a foot at zoom "+str(g.zoom)+" by "+str(absf(expected-actual))+" pixels")
   return

# Compare exposed angles against the actual union of all weapon circles.
# Sample between arc endpoints to avoid tangent-point ambiguity.
func check_arcs(g,points:PackedVector2Array,radius:float):
 var arcs=g.squad_range_arcs(points,radius)
 for i in points.size():
  var p=points[i]
  for j in 96:
   var angle=(j+.37)*TAU/96.
   var sample=p+Vector2.from_angle(angle)*radius
   var exposed=true
   for other in points:
    if sample.distance_to(other)<radius-.00001:exposed=false
   var strokes=0
   for arc in arcs:
    if Vector2(arc.x,arc.y)==p and angle>arc.z and angle<arc.w:strokes+=1
   if strokes!=int(exposed):
    check(false,"Incorrect squad range boundary at "+str(sample))
    return

func right(pt,pressed,shift=false):
 var e=InputEventMouseButton.new()
 e.button_index=MOUSE_BUTTON_RIGHT
 e.position=pt
 e.pressed=pressed
 e.shift_pressed=shift
 return e

func check_facing(g):
 var start=g.size*.5
 var old_page=g.page
 var old_state=g.state
 g.state={"win":-1,"dead":false,"breaks":[]}
 g.page="game"
 g.ground=true
 g.sent=null
 g._unhandled_input(right(start,true,true))
 check(g.sent==null and not g.squad_drag.is_empty(),"Press sent a premature move")
 if not g.squad_drag.is_empty():
  # Screen down-left is south in world space. Moving the camera while
  # holding the button must not move the original destination.
  var anchor=g.focus
  g.focus+=Vector2(1,0)
  g.mouse=g.screen(anchor+Vector2(0,3))
  g.update_facing()
  check(g.sent and g.sent.op=="squadPreview" and g.sent.data.what=="unit@90" and g.sent.data.ids==[-7],"Wrong world facing or squad token")
  var query=g.sent
  g.receive({"squadPreview":query.request+1,"squads":[[[10,10],[10,11]]]})
  check(g.squad_drag.hull.is_empty(),"Accepted stale preview")
  g.mouse=g.screen(anchor+Vector2(3,0))
  g.update_facing()
  check(g.squad_drag.heading==0 and g.sent==query,"Multiple outstanding previews")
  g.receive({"squadPreview":query.request,"squads":[[[10,10],[10,11]]]})
  check(g.squad_drag.hull.size()>3,"No preview outline")
  g.hud.queue_redraw()
  await process_frame
  await process_frame
  g.mouse=g.screen(anchor+Vector2(0,3))
  g.facing_input(right(g.mouse,false))
  check(g.sent.op=="command" and g.sent.data.what=="unit@90" and g.sent.data.queue and g.sent.data.ids==[-7] and g.sent.data.x==1000 and g.sent.data.y==1000,"Release lost heading, anchor or queue")
  g.focus=anchor
  g._unhandled_input(right(start,true))
  g.facing_input(right(start+Vector2(4,1),false))
  check(g.sent.data.what=="unit " and not g.sent.data.queue,"Short click changed normal orders")
  for cancel in ["escape","focus","panel","selection","menu"]:
   g.sent=null
   g._unhandled_input(right(start,true))
   if cancel=="escape":
    var key=InputEventKey.new()
    key.keycode=KEY_ESCAPE
    key.pressed=true
    check(g.facing_input(key),"Escape should consume the gesture")
   elif cancel=="focus":g._notification(Node.NOTIFICATION_WM_WINDOW_FOCUS_OUT)
   elif cancel=="selection":g.selected=[3,4]
   elif cancel=="menu":g.showing_menu=true
   if g.squad_drag:g.facing_input(right(Vector2(50,700) if cancel=="panel" else start,false))
   check(g.sent==null and not g.squad_drag,"Stale facing order after "+cancel)
   g.selected=[2,1]
   g.showing_menu=false
  g.selected=[1,7]
  g.sent=null
  g._unhandled_input(right(start,true))
  check(g.squad_drag and g.sent==null,"Mixed selection should permit a held game formation gesture")
  g.facing_input(right(start+Vector2(4,1),false))
  check(g.sent and g.sent.data.ids==[-7,7] and g.sent.data.what=="unit ","Mixed quick click must retain the ordinary movement command")
  g.selected=[2,1]
  g.ground=false
  g._unhandled_input(right(Vector2(6,300),true))
  check(not g.squad_drag and g.sent.data.target==6,"Targeted order was intercepted")
 g.ground=false
 g.order_marks.clear()
 g.sent=null
 g.state=old_state
 g.page=old_page

func check_reach(g):
 var overlay=g.squad_range_overlay()
 check(overlay.sight==12 and overlay.reach==g.deck.spec("rifle",0).range,"Squad ignored snapshot sight or weapon range")
 check(overlay.white and overlay.gold,"Missing squad sight or range arcs")
 var original=g.focus
 g.focus+=Vector2(.5,-1.)
 g.zoom=2.
 check(is_same(overlay,g.squad_range_overlay()),"Camera change rebuilt world arcs")
 g.zoom=1.
 g.focus=original
 g.deck.activate("vision",false)
 check(g.squad_range_overlay().is_empty(),"Sight toggle left squad ranges visible")
 g.deck.activate("vision",false)
 for id in g.selected:g.units[id][27]=14
 var upgraded=g.squad_range_overlay()
 check(upgraded.sight==14 and upgraded.white!=overlay.white and upgraded.gold==overlay.gold,"Sight update did not preserve weapon reach")
 for id in g.selected:g.units[id][27]=12
 var saved=g.selected
 for ids in [[1],[1,3],[1,6],[1,7]]:
  g.selected=ids
  check(g.squad_range_overlay().is_empty(),"Squad overlay shown for individual, mixed or rival selection")
 g.selected=saved
 var line=PackedVector2Array([Vector2.ZERO,Vector2(2,0),Vector2(14,0)])
 check_arcs(g,line,4.3)
 line.append(Vector2.ZERO)
 check(g.squad_range_arcs(line,4.3)==g.squad_range_arcs(line.slice(0,3),4.3),"Coincident riflemen doubled the overlay")
 var block=PackedVector2Array()
 for i in 15:block.append(Vector2(i%5,floori(i/5.))*.76)
 check_arcs(g,block,4.3)
 check_arcs(g,block,12.)

func check_waypoints(g):
 var turns=[[14,12],[16,14]]
 g.state.squadRoutes={"7":{"via":[12,11],"turns":turns}}
 var original=g.selected
 g.deck.selection_rows()
 g.one()[30]=[[9,10],[14,12],[16,14]]
 check(g.deck.waypoint_count(g.one())==2,"Squad card counted the first soldier's regroup order")
 check(g.squad_route(g.units[6])==null,"Shared squad number exposed our route on a rival")
 for ids in [original,[1,3],[1,6],original]:
  g.selected=ids
  g.hud.queue_redraw()
  await process_frame
  await process_frame
  var expected=[[g.screen(Vector2(12,11)),turns]] if ids==original else []
  check(g.drawn_routes==expected,"Expected one shared route only for a single friendly squad")
 g.state.squadRoutes["7"].via=null
 g.hud.queue_redraw()
 await process_frame
 await process_frame
 check(g.drawn_routes==[[null,turns]],"Drew an invented active leg while regrouping")
 g.deck.activate("vision",false)
 g.hud.queue_redraw()
 await process_frame
 await process_frame
 check(not g.drawn_routes,"Sight toggle left waypoints visible")
 g.deck.activate("vision",false)
 g.state.erase("squadRoutes")
 check(g.deck.waypoint_count(g.one())==0,"Missing shared route fell back to individual orders")
 g.selected=[1]
 check(g.deck.waypoint_count(g.one())==3,"Single soldier lost individual orders")
 g.one()[30]=[]
 g.selected=original
 g.hud.queue_redraw()
 await process_frame
 await process_frame
 check(not g.drawn_routes,"Clearing orders left stale waypoints")

func check_crossing(g):
 var saved=g.selected
 var original=g.units[1]
 var moved=original.duplicate()
 moved[3]=8.
 g.selected=[1]
 g.vis.objs[1]={"place":{"a":original,"b":moved,"t0":0.,"t1":1.,"ground1":.72}}
 check_outline(g,[Vector3(9,.72,10)])
 g.vis.crowd.clock=2.
 g.vis.objs[2]={"root":{"position":Vector3(12,.25,10)}}
 g.selected=[1,2]
 for z in [.45,3.,1.]:
  g.zoom=z
  check_outline(g,[Vector3(7.2,.72,10),Vector3(12,.25,10)])
 g.vis.objs.clear()
 g.vis.crowd.clock=.5
 g.selected=[1,2,3]
 g.units[3][36]=7
 g.units[3][4]=12.
 check_outline(g,[Vector3(10,0,10),Vector3(12,0,10),Vector3(14,0,12)])
 g.units[3][36]=8
 g.units[3][4]=10.
 g.selected=[4]
 check(g.squad_rings().is_empty(),"Offscreen squad generated a contour")
 # A sliver of a ring still crosses the right edge with its center outside.
 var pos=g.at(Vector2(g.size.x+5.,g.size.y*.5))
 g.units[4][3]=pos.x
 g.units[4][4]=pos.y
 check(g.squad_rings().size()==1,"Clipped a partially visible ring")
 g.units[4][3]=100.
 g.units[4][4]=10.
 # A full 5 by 3 block has one exterior stroke. Its center has no ring.
 var feet=[]
 g.selected=[]
 for i in 15:
  var foot=Vector3(10+(i%5-2)*.76,0.,10+(floori(i/5.)-1)*.76)
  feet.append(foot)
  var unit=g.soldier(300+i,30,foot.x)
  unit[4]=foot.z
  g.selected.append(300+i)
 check_outline(g,feet)
 var center=g.screen(Vector2(10,10))
 for v in g.squad_rings()[0]:
  check(((v-center)*Vector2(1,2)).length()>24.,"Interior circle crossed the center file")
 # Reuse the actual contour across redraws, pans and a rigid advance.
 # The extremities must still follow the displayed positions each time.
 var builds=g.outline_builds
 var focus=g.focus
 check_outline(g,feet)
 g.focus+=Vector2(.43,-.18)
 check_outline(g,feet)
 for i in 15:
  feet[i].x+=.25
  g.units[300+i][3]+=.25
 check_outline(g,feet)
 check(g.outline_builds==builds,"Rebuilt an unchanged formation perimeter")
 g.focus=focus
 # One foot moving relative to the rest, a casualty and a zoom change
 # each require a fresh perimeter even with the same owner and squad.
 feet[0].x-=.4
 g.units[300][3]-=.4
 check_outline(g,feet)
 g.units.erase(300)
 feet.pop_front()
 check_outline(g,feet)
 g.zoom=.45
 check_outline(g,feet)
 check(g.outline_builds==builds+3,"Reused a stale formation perimeter")
 g.zoom=1.
 g.selected=[]
 check(g.squad_rings().is_empty() and g.squad_edges.is_empty(),"Kept a deselected perimeter")
 for i in 15:g.units.erase(300+i)
 g.selected=saved

# Inspection must not put another player's ID first in a command group.
# Such a group looks selected, but order() ignores it.
func check_inspection(g):
 var box=Rect2(10,10,1,1)
 g.choose(Vector2(6,0))
 g.select_box(Rect2(60,60,1,1),true)
 g.control_group(KEY_9,false,true)
 check(g.selected==[6],"An empty Shift selection cleared inspection")
 g.select_box(box,true)
 check(g.selected==[1,2],"Shift-drag kept the inspected enemy")
 g.sent=null
 g.order(Vector2(21,20),0)
 check(g.sent and g.sent.data.ids==[-7],"Shift-drag did not send a friendly squad order")
 g.choose(Vector2(6,0))
 g.control_group(KEY_1,false,true)
 check(g.selected==[1,2],"Shift recall kept the inspected enemy")
 g.sent=null
 g.order(Vector2(21,20),0)
 check(g.sent and g.sent.data.ids==[-7],"Shift recall did not send a friendly squad order")
 g.choose(Vector2(6,0))
 var shift=InputEventKey.new()
 shift.keycode=KEY_SHIFT
 shift.pressed=true
 Input.parse_input_event(shift)
 Input.flush_buffered_events()
 check(Input.is_key_pressed(KEY_SHIFT),"Shift key was not pressed")
 g.choose(Vector2(1,0),true)
 shift=shift.duplicate()
 shift.pressed=false
 Input.parse_input_event(shift)
 Input.flush_buffered_events()
 check(g.selected==[1,2,3,5,4],"Shift double-click mixed owners or lost a squad member")
 g.select_box(box,false)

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
  g.drawn_routes.clear()
  if g.squad_drag:g.draw_facing()
  g.draw_squad_ranges()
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
 g.hover=2
 check_outline(g,[Vector3(10,0,10),Vector3(12,0,10)])
 check(not g.selected,"Hover changed selection")
 # A draw already queued before leaving a match can run after session
 # is cleared. No stale selection/hover may read ownership or draw.
 var active_session=g.session
 g.session={}
 g.selected=[1,7,6]
 g.hover=2
 check(g.squad_rings().is_empty(),"Squad outline survived leaving the match")
 g.session=active_session
 g.selected=[]
 g.hover=-1
 g.choose(Vector2(2,0))
 check(g.selected==[2,1],"Click should preserve the first pick and expand only friendly members")
 check(g.command_ids([2,1,3,4,5,6])==[-7,-8,5],"Mixed selection did not use one stable token per owned squad")
 check(g.squad_ground_pick(Vector2(11,10)) in [1,2],"Ground gap inside a squad was not selectable")
 await check_facing(g)
 var footprint=g.squad_destination_hull([[5.,5.],[5.76,5.],[5.76,5.76]])
 check(footprint.size()>4 and footprint[0]==footprint[-1],"Squad destination does not have one closed perimeter")
 for pt in [Vector2(5,5),Vector2(5.76,5),Vector2(5.76,5.76)]:
  check(Geometry2D.is_point_in_polygon(pt,footprint),"Squad destination perimeter misses a member's slot")

 g.deck.selection_rows()
 g.hud.queue_redraw()
 await process_frame
 await process_frame
 check(g.deck.buttons.size()==1 and g.deck.buttons[0][2][1]=="Rifle squad","Single squad card missing")
 g.order(Vector2(21,20),0)
 check(g.sent.data.ids==[-7] and g.sent.data.kind=="go","Incomplete move order")
 g.select_box(Rect2(10,10,1,1),false)
 check(g.selected==[1,2],"Box clipped the squad")
 g.control_group(KEY_1,true,false)
 check_inspection(g)
 g.select_box(Rect2(14,10,2,1),true)
 g.select_box(Rect2(14,10,2,1),true)
 check(g.selected==[1,2,3,5,4] and g.selection_count(g.selected)==3,"Shift-box duplicated a soldier or lost an off-screen member")
 g.deck.selection_rows()
 g.units[1][35]="box"
 g.units[2][35]="box"
 g.units[3][35]="line"
 g.units[4][35]="line"
 g.units[5][35]="line"
 check(g.deck.common_shape([g.units[1],g.units[2],g.units[5]])=="line","Formation vote counted squad members instead of entities")
 var saved=g.selected
 g.selected=[1,2,5]
 g.deck.selection_rows()
 check(g.deck.shape=="line" and g.deck.formation_title()=="Task force","Tie or mixed squad and individual title")
 g.selected=[1,2,3,4]
 g.deck.selection_rows()
 check(g.deck.shape=="line" and g.deck.formation_title()==g.deck.squad_title("rifle"),"Two squads should vote once each")
 g.units[3][35]="flank"
 g.units[4][35]="line"
 g.deck.selection_rows()
 check(g.deck.shape=="box","First soldier should represent the squad, then break ties by button order")
 g.selected=[1,2,6,99999999]
 g.deck.selection_rows()
 check(g.deck.shape=="box" and g.deck.group.size()==2 and g.deck.squad_totals[7].count==2,"Rival or stale ID changed votes or health")
 g.units[1][35]="unknown"
 g.deck.selection_rows()
 check(g.deck.shape=="line","Unknown formation did not fall back to Line")
 g.units[1][35]="line"
 g.units[2][35]="line"
 g.units[3][35]="line"
 g.selected=saved
 g.deck.selection_rows()
 check(g.deck.group.size()==3 and g.deck.squad_totals[7]=={"count":2,"hp":160.,"max":172.} and first[7]==80,"Roster did not collapse squads or changed snapshot health")
 g.hud.queue_redraw()
 await process_frame
 await process_frame
 check(g.deck.buttons.map(func(b):return b[1])==[["select",1],["select",3],["select",5]],"Wrong squad portrait targets")
 var edges=g.squad_rings()
 check(edges.size()==2 and edges[0][0].is_equal_approx(edges[0][-1]),"Expected one closed perimeter per squad")
 check_crossing(g)
 g.portrait(1,true)
 check(g.selected==[3,5,4],"Shift-click left part of a squad selected")
 g.portrait(3)
 check(g.selected==[3,4],"Portrait selected a lone soldier")
 g.deck.focus_id(1)
 check(g.selected==[1,2],"Centering broke the squad")
 check(g.focus.is_equal_approx(Vector2(11,10)),"Squad portrait centered an individual soldier")
 check_reach(g)
 await check_waypoints(g)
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
 check(g.squad_range_overlay().points==PackedVector2Array([Vector2(12,10),Vector2(12.5,10),Vector2(13,10)]),"Range retained a casualty or missed a replacement")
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
 check(g.sent.data.ids==[7,-7],"Group order omitted surviving soldiers")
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
 g.soldier(10,7,11.76,1)
 check(g.selected==[6] and not g.deck.squad_totals,"Enemy inspection should stay individual")
 check_outline(g,[Vector3(11,0,10),Vector3(11.76,0,10)])
 g.units.erase(10)
 check_outline(g,[Vector3(11,0,10)])
 g.hover=2
 check(g.squad_rings().size()==2,"Hover combined two owners or drew one circle per man")
 g.hover=-1
 var hero=g.soldier(29,0,10.)
 hero[1]="president"
 g.selected=[29]
 g.deck.activate("airstrike",false)
 check(g.intent=="airstrike","Strike did not arm")
 g.order(Vector2(50.,20.),0)
 check(not g.intent and g.sent.data.what=="airstrike" and g.sent.data.x==5000,"Out-of-range strike did not send approach")
 var tracking_target=g.soldier(30,0,43.,1)
 g.deck.activate("airstrike",false)
 g.order(Vector2(41.,12.),30)
 check(not g.intent and g.sent.data.target==30 and g.sent.data.x==4300 and g.sent.data.y==1000,"Native visible actor target did not retain ID and actual map point")
 g.units.erase(30)
 g.deck.activate("airstrike",false)
 g.order(Vector2(12.,10.),0)
 check(g.sent.data.what=="airstrike" and g.sent.data.x==1200 and not g.intent,"No strike order")
 hero[23]=445
 g.deck.activate("airstrike",false)
 check(not g.intent,"Hero power rearmed while cooling down")
 g.state.god=true
 g.deck.activate("airstrike",false)
 check(g.intent=="airstrike","God hero strike did not bypass recharge")
 g.state.hero={"strikeBlocked":"Support limit reached."}
 g.order(Vector2(12.,10.),0)
 check(not g.intent and g.deck.local_notice=="Support limit reached.","God effect cap ignored")
 g.state.hero={}
 g.deck.activate("airstrike",false)
 g.order(Vector2(12.,10.),0)
 check(g.sent.data.what=="airstrike" and not g.intent,"God hero strike order missing")
 g.state.god=false
 g.deck.activate("airstrike",false)
 check(not g.intent,"Hero strike retained God recharge after exit")
 # Specialist squads use the same actual selection, contour, command and
 # right-drag footprint paths, but their cards must never claim "Rifle squad".
 var a=g.soldier(40,90,20.);a[1]="flamer"
 var b=g.soldier(41,90,21.);b[1]="flamer"
 g.choose(Vector2(40,0));g.deck.selection_rows()
 check(g.selected==[40,41] and g.deck.group.size()==1 and g.deck.squad_totals[90].count==2,"Specialist squad click/card")
 g.hud.queue_redraw()
 await process_frame
 await process_frame
 var title=g.deck.squad_title("flamer")
 check(int(g.db.types.flamer.squad)==6 and int(g.db.types.flamer.pop)==6,"Baked source roster must describe the actual six-person squad, not stale metadata")
 check("squad of 6" in g.deck.card_gesture("flamer",""),"Production gesture does not explain squad size")
 check(title!="Rifle squad" and title.ends_with(" squad") and g.deck.buttons[0][2][1]==title,"Specialist portrait has incorrect title")
 g.order(Vector2(22.,20.),0)
 check(g.sent.data.ids==[-90],"Specialist squad sent multiple actor orders")
 g.state.squadRoutes={"90":{"via":null,"turns":[[22,20],[23,20]]}}
 check(g.deck.waypoint_count(a)==2,"Specialist queued route count")
 check(g.deck.queue_share(["flamer",30,1,60,1])==.5 and g.deck.queue_title(["flamer",30,1,60,1])==g.deck.name_for("flamer"),"Legacy single specialist queue progress/title")
 check(g.deck.queue_title(["flamer",30,1,120,6])==title,"New specialist queue title")
 g.state.erase("squadRoutes")

 # Optional actual TCP snapshot from squad_replenishment_bridge_test.mjs.
 var fixture=OS.get_environment("AON_SQUAD_REPLENISH_FIXTURE")
 if not fixture.is_empty():
  var data=JSON.parse_string(FileAccess.get_file_as_string(fixture))
  check(data is Dictionary,"Missing real Second Wind snapshot")
  if data is Dictionary:
   g.units.clear()
   g.selected=[]
   for row in data.before:
    g.units[int(row[0])]=row
    g.selected.append(int(row[0]))
   g.deck.selection_rows()
   check(g.deck.group.size()==1 and g.deck.squad_totals[int(data.sq)].count==2,"Actual pre-cast squad card")
   var fresh={}
   for row in data.after:
    g.units[int(row[0])]=row
    if int(row[0])==int(data.fresh):fresh[int(row[0])]=row
   g.whole_squads(fresh)
   g.deck.selection_rows()
   check(g.selected.size()==3 and int(data.fresh) in g.selected and g.deck.squad_totals[int(data.sq)].count==3,"Actual restored member joins existing selection/card")
   check(g.command_ids(g.selected)==[-int(data.sq)],"Actual restored group still sends one entity")
   g.focus=Vector2(data.after[0][3],data.after[0][4])
   check(g.squad_rings().size()==1,"Actual restored group still draws one outline")
   print("Verified native selection with real TCP Second Wind unit rows")
 g.hud.free()
 g.free()
 if not failures:print("Pass: squad clicks, drag facing, box, orders, roster, squad ranges, waypoints and camera, bridge contours, groups, casualties and arrivals")
 quit(int(failures>0))
