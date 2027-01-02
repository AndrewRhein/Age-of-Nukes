extends SceneTree
# Real local bridge civilian snapshots and neutral resource anchors through
# Main.move_camera and update_units_in_view. The sink records native client
# presentation removals instead of drawing 3D rigs. CPU-side elapsed only;
# timings are descriptive, not flaky pass/fail thresholds.
const Main=preload("res://main.gd")
const Intake=preload("res://intake.gd")
const Visuals=preload("res://visuals.gd")
const ResourceGrid=preload("res://resource_grid.gd")

class Art:
 var outlines=null
 var detailed_nature=false
 var objs={}
 var removed=[]
 func remove(id):
  removed.append(id)
  objs.erase(id)
 func plant(n):objs[int(n[0])]=n

class Game extends Main:
 var sends=0
 func _ready():set_process(false)
 func _process(_dt):pass
 func send(_p):sends+=1
 func refresh():pass

# Independent previous ordered cull. Preserve the original snapshot cache
# path, camera invalidation, removal order and seed cadence in this arm.
class BeforeGame extends Game:
 func update_units_in_view():
  if viewport_index.valid and viewport_index.try_update(units,units_in_view,vis.objs,focus,size,zoom,session.get("seat",-1)):
   view_dirty=false
   return
  units_in_view.clear()
  var wide:float=(size.x*.5+170*zoom)/(20.*zoom)
  var tall:float=(size.y*.5+170*zoom)/(10.*zoom)
  var across:float=focus.x-focus.y
  var down:float=focus.x+focus.y
  var known=vis.objs
  for id in units:
   var u=units[id]
   var x:float=u[3]
   var y:float=u[4]
   var vertical=x+y-down
   var in_height=absf(vertical)<=tall or (vertical>tall and vertical<=tall+5. and u[1] in Visuals.FIXED_WINGS and not u[13])
   if not in_height and vertical>tall and vertical<=tall+20. and Visuals.Arrivals.active(u):in_height=true
   if absf(x-y-across)<=wide and in_height:units_in_view.append(u)
   elif known.has(id):vis.remove(id)
  if units.size()>=ViewportRows.MIN_ROWS:viewport_index.seed(units,units_in_view,known,focus,size,zoom,session.get("seat",-1))
  elif viewport_index.valid:viewport_index.invalidate()
  view_dirty=false

var failures=0
func check(ok,why):
 if not ok:
  failures+=1
  printerr("CAMERA CULL QA: "+why)

func setup(f,old):
 var g=BeforeGame.new() if old else Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.session=f.init
 g.vis=Art.new()
 g.units=Intake.new_rows(f.news)
 g.steps=g.units_in_view
 g.resource_grid=ResourceGrid.new(f.init.nodes)
 for row in f.init.nodes:g.nodes[int(row[0])]=row
 g.selected=g.units.keys().slice(0,8)
 return g

func path(n,large):
 var points=[]
 # Real continuous camera movement plus zoom/viewport size and edge jumps.
 var view_sizes=[Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)] if large else [Vector2(1280,720)]
 for s in view_sizes:
  for z in [.7,1.,1.5,2.1]:
   for j in 24:
    var theta=float(j)/24.*TAU
    var pt=Vector2.ONE*n*.5+Vector2(cos(theta),sin(theta))*n*.43
    points.append([pt,s,z])
   for pt in [Vector2.ZERO,Vector2(n,0),Vector2.ONE*n,Vector2(0,n),Vector2.ONE*n*.5]:
    points.append([pt,s,z])
 return points

func sources(f):
 var out=[]
 var units=Intake.new_rows(f.news)
 out.append(units)
 for d in f.deltas:
  var changed=Intake.new_rows(d)
  if changed.is_empty() and d.gone.is_empty():out.append(units)
  else:
   units=units.duplicate()
   units.merge(changed,true)
   for id in d.gone:units.erase(int(id))
   out.append(units)
 return out

func percentiles(v):
 v.sort()
 return [v[v.size()/2],v[mini(v.size()-1,ceili(v.size()*.95)-1)]]

func boundary(f):
 var games=[setup(f,true),setup(f,false)]
 var sample=f.news.units.filter(func(u):return u[1]=="worker")[0]
 var source={}
 var id=10000000
 var wide=40.5;var tall=53.
 # Presentation-only controls, not game simulation input. Exact edges,
 # generic transport elevation, and numeric arrival tail vs site boolean.
 var values=[
  [0.,0.,"worker",false,null,0],
  [wide,0.,"worker",false,null,0],[wide+.00001,0.,"worker",false,null,0],
  [-wide,0.,"worker",false,null,-1],[-wide-.00001,0.,"worker",false,null,-1],
  [0.,tall,"home",false,true,0],[0.,tall+.00001,"home",false,true,0],
  [0.,-tall,"worker",false,null,0],[0.,-tall-.00001,"worker",false,null,0],
  [0.,tall+5.,"airlift",false,null,0],[0.,tall+5.00001,"airlift",false,null,0],
  [0.,tall+4.,"airlift",true,null,0],[wide+.01,tall+4.,"airlift",false,null,0],
  [0.,tall+20.,"worker",false,25.,0],[0.,tall+20.00001,"worker",false,25.,0],
  [0.,tall+2.,"worker",false,true,0],[wide+.01,tall+19.,"worker",false,25.,0]]
 for v in values:
  var u=sample.duplicate(true)
  u.resize(38)
  u[0]=id;u[1]=v[2];u[2]=v[5]
  u[3]=100.+(v[0]+v[1])*.5;u[4]=100.+(v[1]-v[0])*.5
  u[13]=v[3];u[37]=v[4]
  source[id]=u;id+=1
 var expected=[10000000,10000001,10000003,10000005,10000007,10000009,10000013]
 for g in games:
  g.units=source
  g.focus=Vector2(100,100);g.zoom=1.;g.size=Vector2(1280,720)
  g.selected=[10000000,10000003]
  g.vis.objs.clear()
  for key in source:g.vis.objs[key]=source[key]
  # Neutral resource anchor is not an accepted actor row.
  g.vis.objs[9999999]=true
  g.move_camera()
  g.update_units_in_view()
  check(g.units_in_view.map(func(u):return int(u[0]))==expected,"mixed exact horizontal/vertical transport and arrival boundaries")
  check(g.vis.removed==source.keys().filter(func(key):return not expected.has(key)),"boundary original removal order")
  check(g.vis.objs.has(9999999) and g.selected==[10000000,10000003] and g.sends==0 and not g.view_dirty,"neutral/selection/local camera invariant")
  check(is_same(g.steps,g.units_in_view) and is_same(g.units,source),"step and source identity")
  for u in g.units_in_view:check(is_same(u,source[int(u[0])]),"live boundary row identity")
 check(games[0].units_in_view==games[1].units_in_view and games[0].vis.removed==games[1].vis.removed,"boundary exact previous/current")
 for g in games:g.queue_free()
 await process_frame

func paired(f,name,interval):
 var games=[setup(f,true),setup(f,false)]
 var p=path(int(f.init.n),name=="colossal")
 var tables=sources(f)
 var times=[[],[]]
 var selected=games[0].selected.duplicate()
 for r in 4:
  for i in p.size():
   var step=p[i]
   var current=tables[0 if interval==0 else int(i/interval)%tables.size()]
   var result=[[],[]]
   for k in ([0,1] if (i+r)%2==0 else [1,0]):
    var g=games[k]
    g.units=current;g.focus=step[0];g.size=step[1];g.zoom=step[2]
    g.move_camera()
    g.resource_grid.sync(g.vis,g.nodes,g.screen(Vector2.ZERO),g.size,g.zoom)
    g.vis.removed.clear()
    var start=Time.get_ticks_usec()
    g.update_units_in_view()
    var elapsed=Time.get_ticks_usec()-start
    if r>=1:times[k].append(elapsed)
    check(g.focus==step[0] and g.zoom==step[2] and g.size==step[1] and g.selected==selected and g.sends==0,"camera/selection invariant")
    check(not g.view_dirty and is_same(g.steps,g.units_in_view) and is_same(g.units,current),"dirty/source/step identity")
    for u in g.units_in_view:check(is_same(u,current[int(u[0])]),"live row identity")
    result[k]=[g.units_in_view.map(func(u):return int(u[0])),g.vis.removed.duplicate(),g.vis.objs.keys()]
    for u in g.units_in_view:g.vis.objs[int(u[0])]=u
   check(result[0]==result[1],"paired per-frame exact row, rig removal, and retained neutral anchor order")
  await process_frame
 print(JSON.stringify({"case":name,"snapshotEveryCameraFrames":interval,"frames":times[0].size(),"rows":f.news.units.size(),"neutralAnchors":f.init.nodes.size(),"previousUsecP50P95":percentiles(times[0]),"currentUsecP50P95":percentiles(times[1])}))
 for g in games:g.queue_free()
 await process_frame

func _initialize():call_deferred("run")
func run():
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 check(not dir.is_empty(),"actual local bridge fixture directory")
 if dir.is_empty():quit(1);return
 var f=JSON.parse_string(FileAccess.get_file_as_string(dir.path_join("small.json")))
 await boundary(f)
 await paired(f,"small",1)
 f=JSON.parse_string(FileAccess.get_file_as_string(dir.path_join("colossal.json")))
 check(f.news.units.size()>=2000 and f.deltas.size()>=8,"large real accepted snapshot and incremental packets")
 for interval in [0,6,1]:await paired(f,"colossal",interval)
 if not failures:print("Pass: native camera pan/zoom, exact mixed boundary and ordered live row/removal parity across actual civilian snapshot churn")
 quit(int(failures>0))
