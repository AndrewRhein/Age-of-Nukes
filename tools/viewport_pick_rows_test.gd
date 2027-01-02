extends SceneTree
# Actual local ordinary civilian/neutral bridge fixture, ordered native
# Main.pick, camera and resource-grid sync. A pose/neutral anchor sink
# deliberately avoids unrelated mesh rendering. CPU timings only:
# CIVS=none AON_QA_DELTA_FIXTURE=1 node tools/minimap_resource_fixture.mjs /tmp/aon-pick
# AON_MINIMAP_FIXTURE_DIR=/tmp/aon-pick godot --headless --audio-driver Dummy --script tools/viewport_pick_rows_test.gd
const Main=preload("res://main.gd")
const Intake=preload("res://intake.gd")
const Grid=preload("res://resource_grid.gd")
class Pose:
 var position=Vector3.ZERO
class Art:
 var objs={}
 var outlines=null
 var detailed_nature=false
 var visibility=null
 var crowd=null
 var lengths={}
 var roster=[]
 func plant(n):objs[int(n[0])]=n
 func remove(id):objs.erase(id)
 func resource_height(_id,_ray,_dir):return -INF
 func model_for(_k,_civ,_seat):return null
 func lot(_model,_x,_y):return null
 func facing(u):return int(u[14])
 func actor(u):
  var pose=Pose.new()
  pose.position=Vector3(u[3],0.,u[4])
  objs[int(u[0])]={"root":pose,"body":Pose.new()}
class Game extends Main:
 func _ready():pass
 func _process(_dt):pass
class BeforeGame extends Game:
 func pick(p):
  var best=-1
  var score=INF
  # Screen X depends only on world X minus Z. Test that strip first
  # against the displayed rig, including interpolated ships and aircraft.
  # Leave a small margin for projection rounding at the map edges.
  var tile=at(p)
  var column=tile.x-tile.y
  var default_reach=maxf(PICK_MIN/zoom,PICK_WIDE)/20.+.001
  for id in units:
   var rig=vis.objs.get(id)
   if rig==null:continue
   var u=units[id]
   if u[1]=="fpv" and own(u):continue
   var d=db.types[u[1]]
   if not d.get("b",false):
    var reach=maxf(default_reach,pick_radius(u,d,rig)/20.+.001) if d.get("sea",false) or d.get("air",false) else default_reach
    # Crowd rigs only sync their root in band(). For those units test
    # the entire interpolated column range, including extrapolation.
    var moving=rig.get("place")
    if moving and moving.a!=null:
     var start=float(moving.a[3]-moving.a[4])
     var end=lerpf(start,float(moving.b[3]-moving.b[4]),1.4)
     if column<minf(start,end)-reach or column>maxf(start,end)+reach:continue
    else:
     var pos:Vector3=rig.root.position
     if absf(pos.x-pos.z-column)>reach:continue
   var f=hit(p,u,tile)
   if f<score:best=id;score=f
  if best==-1 and resource_grid:
   var depth=-INF
   var highest=-INF
   var ray_origin=Vector3(tile.x,0.,tile.y)+VIEW_OFFSET*6.
   for id in resource_grid.nearby((p-screen(Vector2.ZERO))/zoom,vis.detailed_nature):
    if not visible_resource(id):continue
    var n=nodes[id]
    # On this downward orthographic ray the highest intersection is
    # nearest. Keep the forgiving stem test for sprites and gaps in leaves.
    var surface=vis.resource_height(id,ray_origin,-VIEW_OFFSET)
    if surface>highest:
     highest=surface
     best=id
    if highest>-INF:continue
    var ground=Vector2(n[1],n[2])
    var base=screen(ground)
    var standing=n[5]==1 and (n.size()<7 or not n[6])
    var radius=zoom*(21 if standing else 14)
    if absf(p.x-base.x)>=radius:continue
    var height=.35 if n[5]!=1 else .16
    if standing:height=1.94 if n[3] in [4,5,6] else 1.52
    var top=screen(ground,height*n[4])
    var dist=p.distance_to(Vector2(base.x,clampf(p.y,top.y,base.y)))
    if dist>score or dist>=radius:continue
    # Two stems can overlap exactly. Prefer the nearer crown, independent
    # of which tree entered the camera first.
    if dist==score and base.y<=depth:continue
    score=dist
    depth=base.y
    best=id
  return best

func _initialize():call_deferred("run")
func setup(f,variant):
 var g=Game.new() if variant else BeforeGame.new()
 for child in [g.world,g.camera,g.hud,g.lens,g.dash,g.chart,g.ui]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.vis=Art.new();g.vis.roster=f.init.players
 g.session=f.init;g.page="game";g.state=f.news
 g.units=Intake.new_rows(f.news);g.motion.push(f.news.tick,g.units)
 g.resource_grid=Grid.new(f.init.nodes)
 for row in f.init.nodes:g.nodes[int(row[0])]=row
 return g
func pct(v):
 v.sort()
 return [v[v.size()/2],v[ceili(v.size()*.95)-1],v.reduce(func(a,b):return a+b,0)]
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr("VIEWPORT PICK: "+why)
func controls(f):
 var games=[setup(f,false),setup(f,true)]
 var first=f.news.units.filter(func(u):return u[1]=="worker")[0]
 for g in games:
  g.focus=Vector2(first[3],first[4]);g.zoom=1.65;g.size=Vector2(1600,900)
  g.move_camera();g.resource_grid.sync(g.vis,g.nodes,g.screen(Vector2.ZERO),g.size,g.zoom)
  g.update_units_in_view()
  for u in g.units_in_view:g.vis.actor(u)
 var b=games[1]
 var pt=b.screen(Vector2(first[3],first[4]))-Vector2(0,7.)

 check(games[0].pick(pt)==b.pick(pt) and is_same(b.pick_row_ids(),b.viewport_index.members),"current accepted seed eligible")
 # Explicit current-source mismatch and ready pending before cull.
 for g in games:g.units=g.units.duplicate()

 check(games[0].pick(pt)==b.pick(pt) and is_same(b.pick_row_ids(),b.units),"detached source falls back")
 for g in games:g.motion.push(f.news.tick,g.units);g.update_units_in_view()
 # A previously unindexed but currently present rig must force old loop.
 var hidden
 for u in b.units.values():
  if not b.viewport_index.members.has(int(u[0])) and u[1]=="worker":hidden=u;break
 check(hidden!=null,"unindexed civilian free of prior viewport exists")
 for g in games:
  g.vis.actor(hidden)
  g.vis.objs[int(hidden[0])].root.position=Vector3(first[3]+.4,0.,first[4]+.4)

 check(games[0].pick(pt)==b.pick(pt) and is_same(b.pick_row_ids(),b.units),"unindexed presented rig falls back")
 for g in games:g.vis.remove(int(hidden[0]))
 # Tie two visible worker rigs; previous accepted row must win.
 var other
 for u in b.units_in_view:
  if u[1]=="worker" and int(u[0])!=int(first[0]):other=u;break
 check(other!=null,"second displayed civilian exists")
 for g in games:g.vis.objs[int(other[0])].root.position=Vector3(first[3],0.,first[4])

 check(games[0].pick(pt)==b.pick(pt) and is_same(b.pick_row_ids(),b.viewport_index.members),"coincident accepted tie order")
 # A stale present member after accidental row deletion must not cause
 # lookup beyond the current accepted rows, even before normal invalidation.
 for g in games:g.units.erase(int(other[0]))
 check(games[0].pick(pt)==b.pick(pt) and is_same(b.pick_row_ids(),b.units),"stale deleted row falls back")
 for g in games:g.units[int(other[0])]=other;g.move_camera();g.update_units_in_view()
 # Dirty camera and changed viewport force previous path even before cull.
 for g in games:g.view_dirty=true

 check(games[0].pick(pt)==b.pick(pt) and is_same(b.pick_row_ids(),b.units),"dirty viewport falls back")
 for g in games:g.update_units_in_view()
 # Real delta accepted-order merge; pending viewport source has not yet
 # updated, then actual original cull/try_update restores safe parity.
 for delta in f.deltas:
  for g in games:
   var prior=g.units
   var changed=Intake.new_rows(delta)
   var fresh=prior.duplicate();fresh.merge(changed,true)
   for id in delta.gone:fresh.erase(int(id))
   g.viewport_index.advance(prior,fresh,changed,delta.gone,false)
   g.units=fresh;g.motion.push(g.motion.frames.back()[0] if delta==f.deltas[3] else delta.tick,fresh);g.view_dirty=true

  check(games[0].pick(pt)==b.pick(pt) and is_same(b.pick_row_ids(),b.units),"pending or same-tick source falls back")
  for g in games:
   g.update_units_in_view()
   for u in g.units_in_view:g.vis.actor(u)
  check(games[0].pick(pt)==b.pick(pt),"accepted delta parity")
 for g in games:g.free()
 print("stale/dirty/unindexed/tie/accepted delta controls PASS")
func run():
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 if dir.is_empty() or not FileAccess.file_exists(dir.path_join("colossal.json")) or not FileAccess.file_exists(dir.path_join("small.json")):
  printerr("VIEWPORT PICK: actual bridge fixture directory is required");quit(1);return
 var large=JSON.parse_string(FileAccess.get_file_as_string(dir.path_join("colossal.json")))
 if not large or large.news.units.size()<2000 or large.deltas.size()<8:
  printerr("VIEWPORT PICK: missing large actual civilian rows and deltas");quit(1);return
 controls(large)
 for label in ["small","colossal"]:
  var f=JSON.parse_string(FileAccess.get_file_as_string(dir.path_join(label+".json")))
  var games=[setup(f,false),setup(f,true)]
  for mode in ["pan","pointer","dense"]:
   var times=[[],[]];var combined=[[],[]];var eligible=0;var picks=0;var same=0
   var vis_count=0;var known_count=0
   var fast_calls=0
   for r in 4:
    for i in 120:
     var angle=TAU*float(i)/120.
     var pos=Vector2.ONE*float(f.init.n)*.5+Vector2(cos(angle),sin(angle))*float(f.init.n)*.43
     if mode=="pointer":
      var u=f.news.units[int(i/10)*f.news.units.size()/12]
      pos=Vector2(u[3],u[4])
     var z=.7 if mode=="dense" else 1.65
     var whole=[0,0]
     for k in ([0,1] if (r+i)%2==0 else [1,0]):
      var g=games[k];var start=Time.get_ticks_usec()
      g.focus=pos;g.zoom=z;g.size=Vector2(1600,900)
      g.move_camera()
      g.resource_grid.sync(g.vis,g.nodes,g.screen(Vector2.ZERO),g.size,g.zoom)
      g.update_units_in_view()
      for u in g.units_in_view:g.vis.actor(u)
      whole[k]=Time.get_ticks_usec()-start
     if is_same(games[1].pick_row_ids(),games[1].viewport_index.members):fast_calls+=12
     if r>0:vis_count+=games[0].units_in_view.size();known_count+=games[0].vis.objs.size()
     for j in 12:
      var pt=Vector2(20.+fmod(i*313.7+j*47.1,1560.),40.+fmod(i*231.4+j*73.3,660.))
      if j%3==0 and not games[0].units_in_view.is_empty():
       var u=games[0].units_in_view[(j+i)%games[0].units_in_view.size()]
       pt=games[0].screen(Vector2(u[3],u[4]))-Vector2(0,7.)
      var result=[null,null]
      for k in ([0,1] if (r+i+j)%2==0 else [1,0]):
       var t=Time.get_ticks_usec()
       result[k]=games[k].pick(pt)
       var elapsed=Time.get_ticks_usec()-t
       if j==0 and r>0:combined[k].append(whole[k]+elapsed)
       if r>0:times[k].append(elapsed)
      if result[0]!=result[1]:printerr("mismatch ",label,mode,r,i,j,result);quit(1);return
      if r>0:picks+=1
   print(JSON.stringify({"case":label,"mode":mode,"picks":picks,"all_fast_calls":fast_calls,"avg_visible":float(vis_count)/360.,"avg_known":float(known_count)/360.,"previous":pct(times[0]),"candidate":pct(times[1]),"combined_previous":pct(combined[0]),"combined_candidate":pct(combined[1])}))
  for g in games:g.free()
 if not failures:print("Pass: exact ordered generic selection, viewport cache fallback and native CPU pointer/camera parity")
 quit(int(failures>0))
