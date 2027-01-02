extends SceneTree
# The no-op presentation guard must preserve every retained gaze state.
# The optional actual local bridge fixture measures CPU-side client work,
# not output frame rate or GPU performance.
const Crowd=preload("res://crowd.gd")
const Visuals=preload("res://visuals.gd")
const Intake=preload("res://intake.gd")
class BeforeCrowd extends Crowd:
 # Independent exact previous presentation predicate and state transitions.
 func greet(p:Place,a,b,id:int,t1:float,glance:bool=false)->bool:
  var c=p.clips
  # Gun crews stay on the tube. Workers look up but have no salute.
  var worker:bool=b[1]=="worker"
  if not c.has("salute") and not worker:return false
  var idle:bool=int(b[11])==0 and not (b.size()>28 and b[28]=="stand") and t1-p.fired>45. and b[16]==a[16]
  var cheer:bool=not worker and jubilant.has(int(b[2]))
  var before=[p.gazing,p.cheering,p.greet_from,p.greet_to,p.gaze]
  p.cheering=cheer
  if cheer:
   # Everyone faces out of the screen for the final picture.
   p.gazing=true
   p.gaze=PI*.25+(id%5-2)*.22
   return true
  var near=null
  var best=GREET_RANGE*GREET_RANGE
  if idle and not cheer:
   var at=Vector2(b[3],b[4])
   for h in heroes.values():
    if h[1]!=int(b[2]) or t1-h[3]>14.:continue
    var d=at.distance_squared_to(h[0])
    if d<best and d>.01:
     best=d
     near=h
  if near!=null:
   var want=atan2(near[0].y-float(b[4]),near[0].x-float(b[3]))
   if not p.gazing:p.gaze=b[5]
   # Heads and shoulders come round at a walking hero's pace.
   p.gaze+=clampf(angle_difference(p.gaze,want),-.55,.55)
   if near[2] and not worker:
    if p.greet_to<t1:p.greet_from=t1+float(id*7%5)
    p.greet_to=t1+9.
   p.gazing=true
  elif glance and idle and t1>=p.greet_to:
   if not p.gazing:p.gaze=b[5]
   var aside=float(b[5])+(.75 if (id+int(t1)/GLANCE_EVERY)%2 else -.75)
   p.gaze+=clampf(angle_difference(p.gaze,aside),-.16,.16)
   p.gazing=true
  elif p.gazing:
   # Finish the salute, then turn back to where he was looking.
   var home=angle_difference(p.gaze,float(b[5]))
   if not idle:
    p.gazing=false
    p.greet_to=-1.
   elif t1>=p.greet_to:
    p.gaze+=clampf(home,-.4,.4)
    p.gazing=absf(home)>.4
  return p.gazing or before!=[p.gazing,p.cheering,p.greet_from,p.greet_to,p.gaze]

# Existing native batch/pose code with tiny texture data only. This fixture
# mocks no presentation behavior; it does not measure rendering/GPU work.
class Field:
 var db:Dictionary
 var palette:Array=[]
 var shadow_plane=QuadMesh.new()
 var quad=QuadMesh.new()
 var fog:ImageTexture
 var texture:ImageTexture
 var deck_version=0
 var decks={}
 var objs={}
 var surge_reactions={}
 var unit_defs={}
 func _init():
  db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
  db.civ_keys={}
  unit_defs=db.types
  for i in 12:palette.append(Color(db.colors[i]))
  var image=Image.create_empty(8,8,false,Image.FORMAT_RGBA8)
  image.fill(Color.WHITE)
  texture=ImageTexture.create_from_image(image)
  fog=texture
 func deck_height(_x,_y):return 0.
 func picture(_name):return texture
 func worker_trade(c,u):return Visuals.worker_trade(c,u)
 func update(_u,_dt,_time):assert(false,"fixture builds ordinary worker rigs first")

var failures=0
func check(ok,why):
 if not ok:
  failures+=1
  printerr("GREET NOOP QA: "+why)

func row():
 var u=[100,"worker",0,20.,20.,.6,.6,100,100,0,0.,0,false,false,0,"idle",-100,[],[],[],0,0,-1,0,[],0,-1,10,"aggressive",0,[],"",-1,0,null]
 u.resize(38)
 return u

func place_state(p):
 return [p.gazing,p.cheering,p.greet_from,p.greet_to,p.gaze,p.fired]

func controls():
 var games=[BeforeCrowd.new(Field.new()),Crowd.new(Field.new())]
 for c in games:root.add_child(c)
 # active -> idle, moving, prior gaze/cheer, cheer starts/stops, same/foreign
 # leader and tie, missing salute/short row, changed pose marker, stance.
 var cases=[
  {"moving":true}, {"moving":true,"gazing":true}, {"moving":true,"cheering":true},
  {"hero":true}, {"gazing":true}, {"gazing":true,"future":true},
  {"glance":true}, {"moving":true,"glance":true},
  {"nonworker":true,"cheer":true}, {"nonworker":true,"moving":true,"cheer":true},
  {"nonworker":true,"moving":true,"cheering":true},
  {"nonworker":true,"missing":true,"gazing":true,"cheering":true},
  {"short":true,"hero":true}, {"marker":true}, {"stance":true}, {"recent":true},
  {"hero":true,"foreign":true}, {"hero":true,"expired":true}]
 for cfg in cases:
  var outcomes=[]
  for c in games:
   var p=Crowd.Place.new()
   p.clips={} if cfg.get("missing",false) else {"salute":0.}
   p.gazing=cfg.get("gazing",false);p.cheering=cfg.get("cheering",false)
   p.greet_from=32.;p.greet_to=53. if cfg.get("future",false) else 43.;p.gaze=.4
   if cfg.get("recent",false):p.fired=43.
   var a=row();var b=row()
   if cfg.get("short",false):a.resize(17);b.resize(17)
   b[11]=1 if cfg.get("moving",false) else 0
   if cfg.get("nonworker",false):a[1]="medic";b[1]="medic"
   if cfg.get("marker",false):b[16]=a[16]+1
   if cfg.get("stance",false):b[28]="stand"
   c.jubilant={int(b[2]):true} if cfg.get("cheer",false) else {}
   c.heroes={}
   if cfg.get("hero",false):
    var owner=1 if cfg.get("foreign",false) else int(b[2])
    var age=0. if cfg.get("expired",false) else 40.
    c.heroes[1]=[Vector2(b[3]+1,b[4]),owner,false,age]
    c.heroes[2]=[Vector2(b[3]-1,b[4]),owner,false,age]
   var prior=place_state(p)
   var changed=c.greet(p,a,b,int(b[0]),44.,cfg.get("glance",false))
   outcomes.append([changed,prior,place_state(p)])
  check(outcomes[0]==outcomes[1],"exact presentation transition "+str(cfg))
  if cfg=={"moving":true}:
   check(not outcomes[1][0] and outcomes[1][1]==outcomes[1][2],"moving inactive presentation stays untouched")
 for c in games:c.queue_free()
 await process_frame

func timeline(f):
 var source=Intake.new_rows(f.news)
 var out=[[float(f.news.tick),source]]
 for p in f.deltas:
  var changed=Intake.new_rows(p)
  if not changed.is_empty() or not p.gone.is_empty():
   source=source.duplicate();source.merge(changed,true)
   for id in p.gone:source.erase(int(id))
  out.append([float(p.tick),source])
 return out

func prepare(f,seats):
 var times=timeline(f)
 var ids=[]
 var visible=[]
 for id in times[0][1]:
  var u=times[0][1][id]
  if int(u[2])>=seats:continue
  if u[1]=="worker":ids.append(id)
  if u[1] in ["worker","president"]:visible.append(id)
 var frames=[]
 for frame in times:
  var rows=[]
  for id in visible:
   if frame[1].has(id):rows.append(frame[1][id])
  frames.append(rows)
 return [times,ids,frames]

func make(ids,rows,old):
 var field=Field.new()
 var c=BeforeCrowd.new(field) if old else Crowd.new(field)
 root.add_child(c)
 for id in ids:
  var u=rows[id]
  var node=Node3D.new()
  var body=Node3D.new()
  var sprite=MeshInstance3D.new()
  sprite.mesh=field.quad
  c.add_child(node);node.add_child(body);body.add_child(sprite)
  var rig={"look":id,"civ":int(u[2]),"root":node,"body":body,"sprite":sprite,"parts":[],"model":field.db.catalog.worker}
  field.objs[id]=rig
  c.adopt(rig,u,field.unit_defs.worker)
  check(rig.has("place"),"actual ordinary worker adopted")
 return c

func actual_step(c,ids,old,now,rows):
 c.watch_heroes(rows,now[1],now[0])
 var a=old[1];var b=now[1]
 for id in ids:
  if not b.has(id):continue
  if not c.plot(b[id],a.get(id),b[id],old[0],now[0],now[0]*.1):
   failures+=1;printerr("Actual worker should plot")

func snapshot(c,ids):
 var out=[]
 var batches=[]
 for name in c.sheets:
  var b=c.sheets[name]
  batches.append([name,b.used,b.mesh.instance_count,b.mesh.visible_instance_count,b.slots.duplicate(),b.owners.duplicate(),b.transforms.duplicate(),b.customs.duplicate()])
 for id in ids:
  var p=c.vis.objs[id].place
  out.append([place_state(p),p.look0,p.look1,p.look_tick,p.base_pose,p.pose_mode,p.frame,p.a,p.b])
 return [c.heroes,batches,out]

func pct(v):
 v.sort()
 return [v[v.size()/2],v[mini(v.size()-1,ceili(v.size()*.95)-1)]]

func sum(v):
 var n=0
 for x in v:n+=x
 return n

func direct(f,seats):
 var prep=prepare(f,seats);var times=prep[0];var ids=prep[1];var frames=prep[2]
 var measured=[[],[]]
 var calls=0;var eligible=0
 for r in 6:
  var games=[BeforeCrowd.new(Field.new()),Crowd.new(Field.new())]
  var places=[{},{}]
  for k in 2:
   root.add_child(games[k])
   for id in ids:
    var p=Crowd.Place.new();p.clips=games[k].vis.db.catalog.worker.clips
    places[k][id]=p
  for i in range(1,times.size()):
   var outputs=[[],[]]
   for k in ([0,1] if (i+r)%2==0 else [1,0]):
    var c=games[k];var old=times[i-1][1];var now=times[i][1];var t1:float=times[i][0]
    c.watch_heroes(frames[i],now,t1)
    var start=Time.get_ticks_usec()
    for id in ids:
     var a=old.get(id,now[id]);var b=now[id];var p=places[k][id]
     var glance:bool=(int(t1)+int(id)*53)%Crowd.GLANCE_EVERY<Crowd.GLANCE_LASTS
     if not (glance or p.gazing or p.cheering or not c.heroes.is_empty() or not c.jubilant.is_empty()):
      outputs[k].append(false)
      continue
     if r==0 and k==0:
      calls+=1
      var idle:bool=int(b[11])==0 and not (b.size()>28 and b[28]=="stand") and t1-p.fired>45. and b[16]==a[16]
      if not idle and not p.gazing and not p.cheering:eligible+=1
     outputs[k].append(c.greet(p,a,b,id,t1,glance))
     if b[16]!=a[16]:p.fired=t1
    if r>=1:measured[k].append(Time.get_ticks_usec()-start)
   check(outputs[0]==outputs[1],"exact actual greeting return parity")
   if r==0:
    for id in ids:check(place_state(places[0][id])==place_state(places[1][id]),"exact actual greeting state parity")
  for c in games:c.queue_free()
  await process_frame
 print(JSON.stringify({"case":"actual civilian greeting CPU","seats":seats,"workers":ids.size(),"calls":calls,"exactNoopEligible":eligible,"previousP50P95":pct(measured[0]),"currentP50P95":pct(measured[1]),"pairedTotalsUsec":[sum(measured[0]),sum(measured[1])]}))

func paired(f,seats):
 var prep=prepare(f,seats);var times=prep[0];var ids=prep[1];var frames=prep[2]
 var measured=[[],[]]
 for r in 5:
  var games=[make(ids,times[0][1],true),make(ids,times[0][1],false)]
  for g in games:actual_step(g,ids,times[0],times[0],frames[0])
  check(snapshot(games[0],ids)==snapshot(games[1],ids),"initial actual worker pose/step mirror")
  for i in range(1,times.size()):
   for k in ([0,1] if (i+r)%2==0 else [1,0]):
    var start=Time.get_ticks_usec()
    actual_step(games[k],ids,times[i-1],times[i],frames[i])
    var elapsed=Time.get_ticks_usec()-start
    if r>=1:measured[k].append(elapsed)
   if r==0:check(snapshot(games[0],ids)==snapshot(games[1],ids),"exact actual worker leader-gaze, pose and batch mirror")
  for g in games:g.queue_free()
  await process_frame
 print(JSON.stringify({"case":"actual civilian Crowd.plot step CPU","seats":seats,"workers":ids.size(),"samples":measured[0].size(),"previousP50P95":pct(measured[0]),"currentP50P95":pct(measured[1]),"pairedTotalsUsec":[sum(measured[0]),sum(measured[1])]}))

func _initialize():call_deferred("run")
func run():
 await controls()
 var path=OS.get_environment("AON_CROWD_LEADER_FIXTURE")
 if not path.is_empty():
  var f=JSON.parse_string(FileAccess.get_file_as_string(path))
  check(f.deltas.size()>=32 and f.news.units.filter(func(u):return u[1]=="president").size()==12,"actual standard opening leader/civilian fixture")
  for seats in [1,4,12]:await direct(f,seats)
  for seats in [1,4,12]:await paired(f,seats)
 if not failures:print("Pass: native civilian greeting no-op exact transitions and optional real snapshot pose parity")
 quit(int(failures>0))
