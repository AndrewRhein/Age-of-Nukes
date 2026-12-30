extends SceneTree
# UI-only local bridge opening. Real native projection/picking/selection
# and panel grouping; no orders, targeting, shared reach, movement or combat.
const Game=preload("res://main.gd")
const Deck=preload("res://command.gd")
const Intake=preload("res://intake.gd")
class Field extends Game:
 var packets=[]
 func _ready():set_process(false)
 func send(data):packets.append(data)
 func refresh():pass
class PoseClock:
 var clock=.5
 func sync(_rig):pass
class Ink:
 var strokes=[]
 func draw_polyline(edge,color,width,aa):strokes.append([edge.duplicate(),color,width,aa])
func check(ok,why):
 if not ok:
  printerr("SQUAD OUTLINE UI: "+why)
  quit(1)
  assert(ok,why)
func foot(g,id):return g.vis.objs[id].root.position
func centroid(g,ids):
 var center=Vector2.ZERO
 for id in ids:center+=Vector2(g.units[id][3],g.units[id][4])
 return center/float(ids.size())
func member_point(g,id):
 var b=g.band(g.units[id])
 return b[0]-Vector2(0,b[1]*.4)
func check_outline(g,edge,ids):
 check(edge.size()>3 and edge[0]==edge[-1],"exactly one closed perimeter")
 # Independent support extrema of the actual displayed 16-point foot
 # ellipses. Insets must retain the outermost member extents.
 for i in 32:
  var axis=Vector2.from_angle(i*TAU/32.)
  var expected=-INF;var actual=-INF
  for id in ids:
   var p=foot(g,id)
   for j in 16:
    var xy=Vector2(p.x,p.z)+Vector2.from_angle(j*TAU/16.)*.38
    expected=maxf(expected,axis.dot(g.screen(xy,p.y)))
  for p in edge:actual=maxf(actual,axis.dot(p))
  check(absf(actual-expected)<.011,"perimeter lost a ground/bridge foot at "+str([g.size,i,actual,expected]))
func sample(g,ids_list,baseline):
 var edges=g.squad_rings()
 check(edges.size()==ids_list.size(),"one contour per current displayed group")
 var styles=[]
 if baseline:
  # Exact pre-change draw_squad_floor strokes (all groups shared them).
  var source=FileAccess.get_file_as_string("res://main.gd")
  check(source.contains('squad_floor.draw_polyline(edge,Color("15241d99"),3.5,true)') and source.contains('squad_floor.draw_polyline(edge,Color("fffff3ed"),1.6,true)'),"baseline source changed")
  for edge in edges:styles.append([[edge,Color("15241d99"),3.5,true],[edge,Color("fffff3ed"),1.6,true]])
 else:
  var visual=g.squad_rings(true)
  check(visual.size()==edges.size(),"role projection changed contour count")
  for i in edges.size():
   var role=visual[i]
   check(role.edge==edges[i],"geometry changed between plain and styled paths")
   var expected=ids_list[i].any(func(id):return id in g.selected)
   check(role.selected==expected,"selected and hover-only contour role mismatch")
   var ink=Ink.new()
   g.draw_squad_edge(ink,role.edge,role.selected)
   check(ink.strokes.size()==2 and ink.strokes[0][0]==edges[i] and ink.strokes[1][0]==edges[i] and ink.strokes[0][3] and ink.strokes[1][3],"one identical antialiased boundary with backing")
   if expected:
    check(ink.strokes[0][1]==Color("15241d99") and ink.strokes[0][2]==3.5 and ink.strokes[1][1]==Color("fffff3ed") and ink.strokes[1][2]==1.6,"existing white selected contour changed")
   else:
    check(ink.strokes[0][2]<3.5 and ink.strokes[1][2]<1.6 and ink.strokes[1][1].a<Color("fffff3ed").a,"hover looks equally selected")
   styles.append(ink.strokes)
 for i in edges.size():check_outline(g,edges[i],ids_list[i])
 return styles
func _initialize():call_deferred("run")
func run():
 var fixture=JSON.parse_string(FileAccess.get_file_as_string(OS.get_environment("AON_SQUAD_FIXTURE")))
 check(fixture is Dictionary and fixture.has("init"),"actual local bridge opening missing")
 var baseline=OS.get_environment("AON_SQUAD_BASELINE")=="1"
 var g=Field.new();g.add_child(g.hud);root.add_child(g);g.page="game";g.session=fixture.init;g.state=fixture.news
 g.sound=false;g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.vis={"objs":{},"textures":{},"crowd":PoseClock.new(),"lengths":{},"palette":[]}
 for p in g.session.players:g.vis.palette.append(Color(g.db.colors[int(p.color)]))
 g.units=Intake.new_rows(g.state);g.deck=Deck.new(g)
 var original=g.units.duplicate(true)
 var own_groups=[];var enemy_groups=[]
 for key in g.displayed_squads():
  if key.x==0:own_groups.append(g.displayed_squads()[key])
  else:enemy_groups.append(g.displayed_squads()[key])
 check(own_groups.size()==2 and enemy_groups.size()==1 and own_groups.all(func(a):return a.size()==15) and enemy_groups[0].size()==15,"actual bridge group rows")
 var a=own_groups[0];var b=own_groups[1];var enemy=enemy_groups[0]
 for ids in [a,b,enemy]:
  for id in ids:
   var u=g.units[id]
   g.vis.objs[id]={"root":{"position":Vector3(u[3],0.,u[4])},"body":{"position":Vector3.ZERO}}
 # Actual native CanvasItem callback executes the selection floor method.
 var callbacks=[0]
 g.squad_floor=Node2D.new();g.add_child(g.squad_floor)
 g.squad_floor.draw.connect(g.draw_squad_floor)
 g.squad_floor.draw.connect(func():callbacks[0]+=1)
 var report={}
 for size in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=size;g.zoom=Game.FIELD_ZOOM;g.focus=(centroid(g,a)+centroid(g,b))*.5
  var first=a[0];var other=b[0];var inspect=enemy[0]
  check(g.pick(member_point(g,first))==first,"actual pointer pick")
  g.selected=[];g.hover=-1;g.choose(member_point(g,first))
  check(g.selected.size()==15 and g.selected.all(func(id):return id in a),"actual click did not select only the whole friendly group")
  g.deck.selection_rows()
  check(g.deck.group.size()==1 and g.deck.squad_totals[g.squad_of(g.units[first])].count==15,"actual selected squad panel")
  var pp=g.band(g.units[first])[0]
  g.select_box(Rect2(pp-Vector2.ONE,Vector2.ONE*2.),false)
  check(g.selected.size()==15 and g.selected.all(func(id):return id in a),"actual native box selection")
  g.hover=g.pick(member_point(g,other))
  check(g.hover==other,"actual other group's pointer hover")
  var styles=sample(g,[a,b],baseline)
  g.squad_floor.queue_redraw()
  var before=callbacks[0]
  await process_frame
  await process_frame
  check(callbacks[0]>before,"native CanvasItem floor draw did not run")
  # Swap selection and hover while geometry is cached; role must be
  # recomputed, not latched to the cached edge or the previous loop order.
  g.choose(member_point(g,other));g.hover=first
  var swapped=sample(g,[b,a],baseline)
  check(swapped[0][0][0]==styles[1][0][0] and swapped[1][0][0]==styles[0][0][0],"role transition rebuilt different geometry")
  g.choose(member_point(g,first));g.hover=first;sample(g,[a],baseline)
  # Mixed rendered terrain/bridge heights, original packet unchanged.
  for i in a.size():
   var rig=g.vis.objs[a[i]]
   var height=.72 if i%3==0 else .25 if i%3==1 else 0.
   var u=g.units[a[i]]
   rig.root.position=Vector3(u[3],height,u[4])
   if i%2==0:rig.place={"a":u,"b":u,"t0":0.,"t1":1.,"ground1":height}
  g.hover=other
  var mixed=sample(g,[a,b],baseline)
  if size==Vector2(1600,900):
   var strokes=[]
   for pair in mixed:
    var entry=[]
    for stroke in pair:entry.append({"points":Array(stroke[0]).map(func(p):return [p.x,p.y]),"color":stroke[1].to_html(),"width":stroke[2]})
    strokes.append(entry)
   report={"viewport":[size.x,size.y],"groups":strokes,"feet":[a.map(func(id):var p=foot(g,id);var q=g.screen(Vector2(p.x,p.z),p.y);return [q.x,q.y,p.y]),b.map(func(id):var p=foot(g,id);var q=g.screen(Vector2(p.x,p.z),p.y);return [q.x,q.y,p.y])],"radius":.38*20.*sqrt(2.)*g.zoom}
  for id in a:
   var rig=g.vis.objs[id];rig.erase("place");rig.root.position.y=0.
  # Rival inspection remains one visible individual in the roster.
  g.focus=centroid(g,enemy);g.hover=-1
  g.choose(member_point(g,inspect));g.deck.selection_rows()
  check(g.selected==[inspect] and g.deck.group.size()==1 and g.deck.squad_totals.is_empty(),"enemy inspection exposed group totals or changed selection")
  sample(g,[enemy],baseline)
  var hidden=enemy[-1]
  g.units.erase(hidden);g.visible_squads=null
  sample(g,[enemy.slice(0,-1)],baseline)
  g.units[hidden]=original[hidden].duplicate(true);g.visible_squads=null
  # A same-number rival must not borrow the local selected/hover group
  # geometry. This presentation-only adversarial copy is never sent.
  for id in enemy:g.units[id][36]=g.squad_of(g.units[first])
  g.visible_squads=null;g.hover=first
  sample(g,[enemy],baseline)
  for id in enemy:g.units[id]=original[id].duplicate(true)
  g.visible_squads=null;g.selected=[];g.hover=inspect;sample(g,[enemy],baseline)
  check(g.selected.is_empty(),"hover became a selection")
  g.hover=-1;check(g.squad_rings().is_empty(),"cleared hover/selection left a contour")
 check(g.units==original and g.packets.is_empty(),"UI test changed received rows or sent any packet")
 var out=OS.get_environment("AON_SQUAD_RECORD")
 if not out.is_empty():
  var file=FileAccess.open(out,FileAccess.WRITE);file.store_string(JSON.stringify(report))
 print("Pass: actual bridge opening, normal zoom/three viewports, native click+box+panel, visible enemy inspection, owner isolation, cached role transitions, mixed bridge heights and selected/hover perimeter geometry")
 for child in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui]:child.free()
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.free()
 quit()
