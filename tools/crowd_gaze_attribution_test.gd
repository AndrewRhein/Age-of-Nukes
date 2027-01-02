extends "res://tools/crowd_greet_noop_test.gd"
# Observation-only presentation predicate attribution. Actual Crowd is unmodified;
# separate in-memory observer counts the existing gaze-loop predicates. No
# coordinates, actor IDs, roles or chosen nearby object are recorded in the trace.
const Current=preload("res://crowd.gd")
const Harness=preload("res://tools/crowd_greet_noop_test.gd")
const PLACE_FIELDS=["kind","shade","spot","spots","turret","barrel","lean","armor","carry","raise","recoil","half","wide","clips","a","b","t0","t1","gun1","ground0","ground1","fired","knelt","speed","pitch0","pitch1","roll0","roll1","lift0","lift1","busy","frame","mark","deck_version","base_pose","pose_mode","surge_key","greet_from","greet_to","gaze","gazing","cheering","look0","look1","look_tick","scans","scan0","scan1","tracks","geometry_slot"]

func once(s:String,old:String,revised:String)->String:
 check(s.count(old)==1,"exact observer anchor "+old.substr(0,70))
 return s.replace(old,revised)

func observer():
 var s=FileAccess.get_file_as_string("res://crowd.gd")
 s=once(s,"var heroes={}\n# Seats","var heroes={}\nvar qa_greet_calls=0\nvar qa_materializations=0\nvar qa_iterations=0\nvar qa_eligible=0\nvar qa_filters=[]\n# Seats")
 s=once(s,"func greet(p:Place,a,b,id:int,t1:float,glance:bool=false)->bool:\n var c=p.clips","func greet(p:Place,a,b,id:int,t1:float,glance:bool=false)->bool:\n qa_greet_calls+=1\n var c=p.clips")
 s=once(s," if idle and not cheer:\n  var at=Vector2(b[3],b[4])\n  for h in heroes.values():\n   if h[1]!=int(b[2]) or t1-h[3]>14.:continue\n   var d=at.distance_squared_to(h[0])"," if idle and not cheer:\n  qa_materializations+=1\n  qa_filters.append([b[2],t1])\n  var at=Vector2(b[3],b[4])\n  for h in heroes.values():\n   qa_iterations+=1\n   if h[1]!=int(b[2]) or t1-h[3]>14.:continue\n   qa_eligible+=1\n   var d=at.distance_squared_to(h[0])")
 if failures:return null
 var script=GDScript.new()
 script.source_code=s
 check(script.reload()==OK,"observed exact source compiles")
 return script if not failures else null

func observed_make(ids,rows,script):
 # The native rig construction is identical to the existing frozen helper.
 var field=Harness.Field.new()
 var c=script.new(field)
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
  check(rig.has("place"),"actual ordinary observed worker adopted")
 return c

func batches(c):
 var out={"shadow":c.shadows,"mark":c.marks}
 for name in c.sheets:out["sheet:"+str(name)]=c.sheets[name]
 # These are civilian-only fixtures. Unexpected batch variants remain a
 # visible correctness failure, rather than being silently omitted.
 check(c.hulls.is_empty() and c.casters.is_empty() and c.geometry_batches.is_empty(),"ordinary civilian batch inventory")
 return out

func aliases(bs):
 var out={}
 for key in bs:out[bs[key].get_instance_id()]=key
 return out

func stride(custom:bool,colors:bool)->int:
 return 12+(4 if custom else 0)+(4 if colors else 0)

func expected_size(count:int,custom:bool,colors:bool)->int:
 return count*stride(custom,colors)

func valid_raw(v,label):
 var n=expected_size(int(v[0]),bool(v[2]),bool(v[3]))
 check(n>0 and v[4].size()==n,label+" nonempty exact count x stride")

func batch_raw(b):
 var v=[b.mesh.instance_count,b.mesh.visible_instance_count,b.mesh.use_custom_data,b.mesh.use_colors,b.mesh.buffer.duplicate()]
 valid_raw(v,"actual native batch")
 return v

# Tiny real native renderer roundtrip. This must never pass on empty dummy
# readback. Binary-fraction values round-trip exactly for all flag variants.
func renderer_roundtrip():
 var nodes=[]
 for custom in [false,true]:
  for colors in [false,true]:
   var m=MultiMesh.new()
   m.transform_format=MultiMesh.TRANSFORM_3D
   m.use_custom_data=custom;m.use_colors=colors
   m.mesh=QuadMesh.new();m.instance_count=16;m.visible_instance_count=16
   var n=MultiMeshInstance3D.new()
   n.multimesh=m;n.layers=0;root.add_child(n);nodes.append(n)
   for i in 16:
    var pose=Transform3D(Basis.IDENTITY,Vector3(i*.25,i*.5,-i*.125))
    m.set_instance_transform(i,pose)
    if custom:m.set_instance_custom_data(i,Color(.125,.25,.5,.75))
    if colors:m.set_instance_color(i,Color(.25,.5,.75,1.))
   var raw=m.buffer.duplicate()
   valid_raw([16,16,custom,colors,raw],"actual renderer preflight")
   if failures:return
   var pair=MultiMesh.new()
   pair.transform_format=MultiMesh.TRANSFORM_3D
   pair.use_custom_data=custom;pair.use_colors=colors
   pair.mesh=QuadMesh.new();pair.instance_count=16;pair.visible_instance_count=16
   var n2=MultiMeshInstance3D.new()
   n2.multimesh=pair;n2.layers=0;root.add_child(n2);nodes.append(n2)
   pair.buffer=raw
   check(pair.buffer.to_byte_array()==raw.to_byte_array(),"preflight duplicate native raw buffer")
   for i in 16:
    var pose=Transform3D(Basis.IDENTITY,Vector3(i*.25,i*.5,-i*.125))
    check(m.get_instance_transform(i)==pose and pair.get_instance_transform(i)==pose,"preflight exact native transform readback")
    if custom:check(m.get_instance_custom_data(i)==Color(.125,.25,.5,.75) and pair.get_instance_custom_data(i)==Color(.125,.25,.5,.75),"preflight exact native custom readback")
    if colors:check(m.get_instance_color(i)==Color(.25,.5,.75,1.) and pair.get_instance_color(i)==Color(.25,.5,.75,1.),"preflight exact native color readback")
   var grown=raw.duplicate();grown.resize(expected_size(32,custom,colors))
   pair.instance_count=32
   valid_raw([32,pair.visible_instance_count,custom,colors,pair.buffer],"preflight new capacity")
   pair.buffer=grown;pair.visible_instance_count=16
   check(pair.buffer.to_byte_array()==grown.to_byte_array(),"preflight grow and preserve exact native raw buffer")
   print("AON_CROWD_RENDERER_ROUNDTRIP custom="+str(custom)+" colors="+str(colors)+" start_floats="+str(raw.size())+" grown_floats="+str(grown.size()))
   if failures:return
 for node in nodes:node.queue_free()
 await process_frame
 if not failures:print("Pass: actual renderer exact nonempty MultiMesh roundtrip all four flag combinations")

func raw_all(c):
 var out={}
 for key in batches(c):out[key]=batch_raw(batches(c)[key])
 return out

func exact_state(c,ids):
 var bs=batches(c);var names=aliases(bs)
 var out=[snapshot(c,ids),c.picked.duplicate(),c.picked_ids.duplicate(),c.team_colors.duplicate()]
 var batch_values=[]
 for name in bs:
  var b=bs[name];var raw= batch_raw(b)
  batch_values.append([name,raw[0],raw[1],raw[2],raw[3],raw[4].to_byte_array(),b.used,b.free.duplicate(),b.slots.duplicate(),b.owners.duplicate(),b.transforms.duplicate(),b.customs.duplicate()])
 out.append(batch_values)
 var places=[]
 for id in ids:
  var rig=c.vis.objs[id];var p=rig.place;var values=[]
  for key in PLACE_FIELDS:values.append(p.get(key))
  var sheet="" if p.sheet==null else names.get(p.sheet.get_instance_id(),"unknown")
  var caster="" if p.caster==null else names.get(p.caster.get_instance_id(),"unknown")
  check(sheet!="unknown" and caster!="unknown" and p.slots.is_empty() and p.parts.is_empty(),"all actual civilian batch references accounted")
  places.append([id,values,sheet,caster,p.root.transform,p.body.transform,rig.get("trade",null),rig.get("shots",0)])
 out.append(places)
 return out

func record_trace(f,seats,script):
 var prep=prepare(f,seats);var times=prep[0];var ids=prep[1];var frames=prep[2]
 var base=make(ids,times[0][1],false)
 var observed=observed_make(ids,times[0][1],script)
 for c in [base,observed]:actual_step(c,ids,times[0],times[0],frames[0])
 check(exact_state(base,ids)==exact_state(observed,ids),"initial exact unobserved/observed native state")
 if failures:return []
 var traces=[]
 for i in range(1,times.size()):
  observed.qa_greet_calls=0;observed.qa_materializations=0;observed.qa_iterations=0;observed.qa_eligible=0;observed.qa_filters.clear()
  # Alternate order. Observer timing is not used.
  for c in ([base,observed] if i%2==0 else [observed,base]):actual_step(c,ids,times[i-1],times[i],frames[i])
  check(exact_state(base,ids)==exact_state(observed,ids),"exact observed/no-observer full pose and native buffers "+str(i))
  if failures:return []
  # Sanitize the replay to only the two ordinary presentation predicate
  # values. Ordinal keys retain the original iteration order. Neither
  # row IDs, positions, role values nor chosen nearby objects are recorded.
  var heroes={}
  for h in observed.heroes.values():heroes[heroes.size()]=[null,h[1],null,h[3]]
  var actors=observed.qa_filters.duplicate(true)
  check(actors.size()==observed.qa_materializations and observed.qa_iterations==actors.size()*heroes.size(),"actual complete per-branch iteration count")
  check(observed.qa_greet_calls>=observed.qa_materializations and observed.qa_eligible<=observed.qa_iterations,"actual aggregate filter counts")
  if failures:return []
  traces.append({"actors":actors,"heroes":heroes,"values":heroes.values(),"calls":observed.qa_greet_calls,"materializations":observed.qa_materializations,"iterations":observed.qa_iterations,"eligible":observed.qa_eligible})
 observed.qa_filters.clear()
 for c in [base,observed]:c.queue_free()
 await process_frame
 return [ids.size(),traces]

# Full unmodified plot timing: same frozen real rows, no trace or state reads
# inside the measured interval. One warmup, four independent measured passes.
func plot_times(f,seats):
 var prep=prepare(f,seats);var times=prep[0];var ids=prep[1];var frames=prep[2]
 var out=[]
 for r in 5:
  var c=make(ids,times[0][1],false)
  actual_step(c,ids,times[0],times[0],frames[0])
  for i in range(1,times.size()):
   var t=Time.get_ticks_usec()
   actual_step(c,ids,times[i-1],times[i],frames[i])
   var elapsed=Time.get_ticks_usec()-t
   if r>0:out.append(elapsed)
  c.queue_free()
  await process_frame
 return out

# Same predicate and iteration order with sanitized actual seat/age metadata.
# mode 0 repeats actual Dictionary.values materialization per idle branch;
# mode 1 scans precisely the same already-materialized ordered values (only
# a measurement control, not an alternative production gaze path); mode 2
# performs actor-loop dispatch only. None chooses a nearby object or pose.
func replay_filter(trace,mode):
 var calls=0;var iterations=0;var eligible=0
 var heroes=trace.heroes
 var prebuilt=trace.values
 for actor in trace.actors:
  var seat=actor[0];var tick:float=actor[1]
  calls+=1
  if mode==2:continue
  var values=heroes.values() if mode==0 else prebuilt
  iterations+=values.size()
  for h in values:
   if h[1]!=int(seat) or tick-h[3]>14.:continue
   eligible+=1
 return [calls,iterations,eligible]

func replay_times(traces):
 var totals=[[],[],[]];var allocation=[];var filtering=[];var combined=[]
 var orders=[[0,1,2],[1,2,0],[2,0,1],[0,2,1],[2,1,0],[1,0,2]]
 # One warmup, four matched measured repetitions per real packet.
 for r in 5:
  for i in traces.size():
   var trace=traces[i];var elapsed=[0,0,0]
   for mode in orders[(r+i)%orders.size()]:
    var start=Time.get_ticks_usec()
    var result=replay_filter(trace,mode)
    elapsed[mode]=Time.get_ticks_usec()-start
    if mode==2:
     check(result==[trace.materializations,0,0],"dispatch control visits exact real actor calls")
    else:
     check(result==[trace.materializations,trace.iterations,trace.eligible],"exact actual filter iteration and eligible counts")
    if failures:return []
   if r>0:
    for mode in 3:totals[mode].append(elapsed[mode])
    allocation.append(elapsed[0]-elapsed[1])
    filtering.append(elapsed[1]-elapsed[2])
    combined.append(elapsed[0]-elapsed[2])
 return [totals[0],totals[1],totals[2],allocation,filtering,combined]

# Uninstrumented whole greeting subphase, same existing direct-fixture
# setup and current implementation. No observer, no per-call timers.
func greet_times(f,seats):
 var prep=prepare(f,seats);var times=prep[0];var ids=prep[1];var frames=prep[2]
 var out=[]
 for r in 5:
  var c=Current.new(Harness.Field.new());root.add_child(c)
  var places={}
  for id in ids:
   var p=Current.Place.new();p.clips=c.vis.db.catalog.worker.clips
   places[id]=p
  for i in range(1,times.size()):
   var old=times[i-1][1];var now=times[i][1];var t1:float=times[i][0]
   c.watch_heroes(frames[i],now,t1)
   var start=Time.get_ticks_usec()
   for id in ids:
    if not now.has(id):continue
    var a=old.get(id,now[id]);var b=now[id];var p=places[id]
    var glance:bool=(int(t1)+int(id)*53)%Current.GLANCE_EVERY<Current.GLANCE_LASTS
    if not (glance or p.gazing or p.cheering or not c.heroes.is_empty() or not c.jubilant.is_empty()):continue
    c.greet(p,a,b,id,t1,glance)
    if b[16]!=a[16]:p.fired=t1
   var elapsed=Time.get_ticks_usec()-start
   if r>0:out.append(elapsed)
  c.queue_free()
  await process_frame
 return out

func run():
 await renderer_roundtrip()
 if failures:quit(1);return
 if OS.get_environment("AON_CROWD_RENDERER_PREFLIGHT")=="1":
  quit(0);return
 var filename=OS.get_environment("AON_CROWD_LEADER_FIXTURE")
 check(not filename.is_empty() and FileAccess.file_exists(filename),"actual fixture required")
 if failures:quit(1);return
 var f=JSON.parse_string(FileAccess.get_file_as_string(filename))
 check(f is Dictionary and f.init.n==448 and f.init.players.size()==12 and f.deltas.size()==32,"actual frozen Colossal fixture")
 if failures:quit(1);return
 var script=observer()
 if failures or script==null:quit(1);return
 for seats in [1,4,12]:
  var result=await record_trace(f,seats,script)
  if failures:quit(1);return
  var traces=result[1]
  var plot=await plot_times(f,seats)
  var greet=await greet_times(f,seats)
  var replayed=replay_times(traces)
  if failures:quit(1);return
  var calls=0;var materializations=0;var iterations=0;var eligible=0;var packets=[]
  for i in traces.size():
   var t=traces[i]
   calls+=t.calls;materializations+=t.materializations;iterations+=t.iterations;eligible+=t.eligible
   packets.append({"packet":i+1,"calls":t.calls,"materializations":t.materializations,"iterations":t.iterations,"eligible":t.eligible,"visible_metadata_count":t.heroes.size()})
  check(plot.size()==128 and greet.size()==128 and replayed.size()==6,"complete matched actual observations")
  for values in replayed:check(values.size()==128,"all measured pairs retained")
  print("AON_CROWD_GAZE_RESULT "+JSON.stringify({"seats":seats,"actual_workers":result[0],"packets":traces.size(),"greet_calls":calls,"materializations":materializations,"iterations":iterations,"eligible":eligible,"skipped_entries":iterations-eligible,"plot_us_p50_p95":pct(plot),"greet_us_p50_p95":pct(greet),"actual_filter_replay_us_p50_p95":pct(replayed[0]),"prebuilt_array_control_us_p50_p95":pct(replayed[1]),"dispatch_only_us_p50_p95":pct(replayed[2]),"paired_materialization_delta_us_p50_p95":pct(replayed[3]),"paired_filter_iteration_delta_us_p50_p95":pct(replayed[4]),"paired_combined_delta_us_p50_p95":pct(replayed[5]),"sample_count":plot.size(),"packet_counts":packets,"all_exact":failures==0}))
 if not failures:print("Pass: actual civilian greeting predicate attribution, exact observer state and native buffers, aggregate matched warm replay")
 quit(int(failures>0))
