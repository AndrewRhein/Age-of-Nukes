extends "res://tools/crowd_greet_noop_test.gd"
# Observation-only attribution. The actual Crowd class is unmodified; a separate
# in-memory GDScript copy adds a native setter trace, no timing probes. Observe
# exact output parity first and replay that real operation stream separately.
const Current=preload("res://crowd.gd")
const Harness=preload("res://tools/crowd_greet_noop_test.gd")
const PLACE_FIELDS=["kind","shade","spot","spots","turret","barrel","lean","armor","carry","raise","recoil","half","wide","clips","a","b","t0","t1","gun1","ground0","ground1","fired","knelt","speed","pitch0","pitch1","roll0","roll1","lift0","lift1","busy","frame","mark","deck_version","base_pose","pose_mode","surge_key","greet_from","greet_to","gaze","gazing","cheering","look0","look1","look_tick","scans","scan0","scan1","tracks","geometry_slot"]

func once(s:String,old:String,revised:String)->String:
 check(s.count(old)==1,"exact observer anchor "+old.substr(0,70))
 return s.replace(old,revised)

func observer():
 var s=FileAccess.get_file_as_string("res://crowd.gd")
 s=once(s,"class Batch:\n var mesh:=MultiMesh.new()","class Batch:\n var qa_owner\n var qa_initial=[]\n var mesh:=MultiMesh.new()")
 s=once(s,"  parent.add_child(node)\n func size_mirrors():","  parent.add_child(node)\n  qa_owner=parent\n  qa_initial=[mesh.instance_count,mesh.visible_instance_count,mesh.use_custom_data,mesh.use_colors,mesh.buffer.duplicate()]\n func qa_note(op,index,value,reason):\n  qa_owner.qa_writes.append([self,op,index,value,reason])\n func size_mirrors():")
 s=once(s,"   mesh.instance_count=used*2\n   old.resize","   mesh.instance_count=used*2\n   qa_note(\"resize\",used*2,null,\"take\")\n   old.resize")
 s=once(s,"   mesh.buffer=old\n   size_mirrors()","   mesh.buffer=old\n   qa_note(\"buffer\",0,old.duplicate(),\"take\")\n   size_mirrors()")
 s=once(s,"  mesh.set_instance_transform(used,hide)","  mesh.set_instance_transform(used,hide)\n  qa_note(\"transform\",used,hide,\"take\")")
 s=once(s,"   mesh.set_instance_custom_data(used,clear)","   mesh.set_instance_custom_data(used,clear)\n   qa_note(\"custom\",used,clear,\"take\")")
 s=once(s,"  if mesh.use_colors:mesh.set_instance_color(used,Color.WHITE)","  if mesh.use_colors:\n   mesh.set_instance_color(used,Color.WHITE)\n   qa_note(\"color\",used,Color.WHITE,\"take\")")
 s=once(s,"  used+=1\n  mesh.visible_instance_count=used","  used+=1\n  mesh.visible_instance_count=used\n  qa_note(\"visible\",used,null,\"take\")")
 s=once(s,"  mesh.set_instance_transform(i,pose)","  mesh.set_instance_transform(i,pose)\n  qa_note(\"transform\",i,pose,\"update\")")
 s=once(s,"  mesh.set_instance_custom_data(i,data)","  mesh.set_instance_custom_data(i,data)\n  qa_note(\"custom\",i,data,\"update\")")
 s=once(s,"   mesh.set_instance_transform(i,transforms[i])","   mesh.set_instance_transform(i,transforms[i])\n   qa_note(\"transform\",i,transforms[i],\"give\")")
 s=once(s,"    mesh.set_instance_custom_data(i,customs[i])","    mesh.set_instance_custom_data(i,customs[i])\n    qa_note(\"custom\",i,customs[i],\"give\")")
 s=once(s,"  used=last\n  mesh.visible_instance_count=used","  used=last\n  mesh.visible_instance_count=used\n  qa_note(\"visible\",used,null,\"give\")")
 s=once(s,"\nconst Pictures=preload(\"res://pictures.gd\")","\nvar qa_writes=[]\nconst Pictures=preload(\"res://pictures.gd\")")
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
  var start=raw_all(observed)
  observed.qa_writes.clear()
  # Alternate call order but never time observer work.
  for c in ([base,observed] if i%2==0 else [observed,base]):actual_step(c,ids,times[i-1],times[i],frames[i])
  check(exact_state(base,ids)==exact_state(observed,ids),"exact observed/no-observer pose and full native buffer "+str(i))
  var bs=batches(observed);var names=aliases(bs);var finish=raw_all(observed)
  if failures:return []
  var ops=[];var touched={};var op_counts={};var reasons={}
  for row in observed.qa_writes:
   var key=names.get(row[0].get_instance_id(),"")
   check(not key.is_empty(),"all recorded native writes accounted")
   if key.is_empty():continue
   if not start.has(key):
    start[key]=row[0].qa_initial
    valid_raw(start[key],"new observed batch initial native buffer")
   var op=str(row[1]);var at=int(row[2]);var value=row[3];var reason=str(row[4])
   ops.append([key,op,at,value])
   op_counts[op]=int(op_counts.get(op,0))+1
   reasons[reason]=int(reasons.get(reason,0))+1
   if op in ["transform","custom","color"]:
    if not touched.has(key):touched[key]={}
    touched[key][at]=true
  check(start.keys()==finish.keys(),"tracked all existing/new batch buffers")
  if failures:return []
  var touched_total=0;var dense=0;var sizes=[]
  for key in touched:
   var count=touched[key].size();touched_total+=count
   var active=maxi(start[key][1],finish[key][1])
   if active>0 and float(count)/float(active)>=.7:dense+=1
   sizes.append([key,count,active])
  traces.append({"initial":start,"final":finish,"ops":ops,"counts":op_counts,"reasons":reasons,"rows":touched_total,"dense":dense,"touched":touched.size(),"sizes":sizes})
 observed.qa_writes.clear()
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

func replica(start):
 var meshes={};var nodes=[]
 for key in start:
  var v=start[key]
  var m=MultiMesh.new()
  m.transform_format=MultiMesh.TRANSFORM_3D
  m.use_custom_data=v[2];m.use_colors=v[3]
  m.mesh=QuadMesh.new()
  m.instance_count=v[0]
  valid_raw(v,"recorded replay start")
  valid_raw([m.instance_count,m.visible_instance_count,m.use_custom_data,m.use_colors,m.buffer],"actual replay allocated capacity")
  if failures:return [meshes,nodes]
  m.buffer=v[4]
  m.visible_instance_count=v[1]
  check(m.buffer.to_byte_array()==v[4].to_byte_array(),"replay exact starting native buffer")
  var n=MultiMeshInstance3D.new()
  n.multimesh=m;n.layers=0
  root.add_child(n);nodes.append(n);meshes[key]=m
 return [meshes,nodes]

# Native replay and dispatch-only sink use exactly the same recorded sequence,
# row indices, branch decode and scalar checksum. The sink is a measurement
# control only, never a proposed product behavior. No frame/GPU inference.
func replay(ops,meshes,native):
 var sink=0
 for row in ops:
  var m=meshes[row[0]];var op=row[1];var at:int=row[2];var v=row[3]
  sink+=at+1
  match op:
   "transform":
    if native:m.set_instance_transform(at,v)
   "custom":
    if native:m.set_instance_custom_data(at,v)
   "color":
    if native:m.set_instance_color(at,v)
   "resize":
    if native:m.instance_count=at
   "buffer":
    if native:m.buffer=v
   "visible":
    if native:m.visible_instance_count=at
   _:
    check(false,"unexpected operation")
 return sink

func exact_replay(meshes,finish):
 check(meshes.keys()==finish.keys(),"replay batch membership")
 for key in finish:
  var m=meshes[key];var v=finish[key]
  var actual=m.buffer
  valid_raw(v,"observed final")
  valid_raw([m.instance_count,m.visible_instance_count,m.use_custom_data,m.use_colors,actual],"native replay final")
  check(m.instance_count==v[0] and m.visible_instance_count==v[1] and m.use_custom_data==v[2] and m.use_colors==v[3] and actual.to_byte_array()==v[4].to_byte_array(),"replayed exact final native buffer "+key)

# Untimed validation of every actual recorded trace, including native capacity
# changes. Timing later uses the identical validated native operation stream.
func validate_trace(trace):
 var pair=replica(trace.initial)
 if failures:return
 for row in trace.ops:
  var m=pair[0][row[0]];var op=row[1];var at:int=row[2];var v=row[3]
  if op in ["transform","custom","color"]:
   check(at>=0 and at<m.instance_count,"recorded physical row in exact native capacity")
   if op=="custom":check(m.use_custom_data,"recorded custom format")
   if op=="color":check(m.use_colors,"recorded color format")
  elif op=="buffer":
   valid_raw([m.instance_count,m.visible_instance_count,m.use_custom_data,m.use_colors,v],"recorded resize preserve data")
  elif op=="visible":
   check(at>=0 and at<=m.instance_count,"recorded visible count")
  elif op=="resize":check(at>0,"recorded capacity")
  else:check(false,"unexpected operation in exact trace")
  if failures:return
  replay([row],pair[0],true)
  if op=="resize":
   valid_raw([m.instance_count,m.visible_instance_count,m.use_custom_data,m.use_colors,m.buffer],"actual native replay resized buffer")
  elif op=="buffer":
   var actual=m.buffer
   valid_raw([m.instance_count,m.visible_instance_count,m.use_custom_data,m.use_colors,actual],"actual replay preserved resize buffer")
   check(actual.to_byte_array()==v.to_byte_array(),"exact intermediate raw resize copy")
  if failures:return
 exact_replay(pair[0],trace.final)
 for node in pair[1]:node.queue_free()
 await process_frame

func replay_times(traces):
 var totals=[[],[]];var delta=[]
 # One warmup, four alternating measured pairs per real packet.
 for r in 5:
  for i in traces.size():
   var trace=traces[i]
   var sums=[0,0];var elapsed=[0,0]
   for k in ([0,1] if (r+i)%2==0 else [1,0]):
    var pair=replica(trace.initial)
    if failures:return [[],[],[]]
    var t=Time.get_ticks_usec()
    sums[k]=replay(trace.ops,pair[0],k==1)
    elapsed[k]=Time.get_ticks_usec()-t
    if k==1:exact_replay(pair[0],trace.final)
    for node in pair[1]:node.queue_free()
    if failures:return [[],[],[]]
    await process_frame
   check(sums[0]==sums[1],"matched recorded dispatch count checksum")
   if failures:return [[],[],[]]
   if r>0:
    totals[0].append(elapsed[0]);totals[1].append(elapsed[1]);delta.append(elapsed[1]-elapsed[0])
 return [totals[0],totals[1],delta]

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
  for trace in traces:
   await validate_trace(trace)
   if failures:quit(1);return
  var plot=await plot_times(f,seats);var replayed=await replay_times(traces)
  if failures:quit(1);return
  var counts={};var reasons={};var rows=[];var dense=[];var touched=[];var total_ops=[];var packets=[]
  for i in traces.size():
   var t=traces[i]
   for key in t.counts:counts[key]=int(counts.get(key,0))+t.counts[key]
   for key in t.reasons:reasons[key]=int(reasons.get(key,0))+t.reasons[key]
   rows.append(t.rows);dense.append(t.dense);touched.append(t.touched);total_ops.append(t.ops.size())
   packets.append({"packet":i+1,"operations":t.counts,"reasons":t.reasons,"touched_rows":t.rows,"dense_batches":t.dense,"touched_batches":t.touched,"batch_coverage":t.sizes})
  check(plot.size()==128 and replayed[0].size()==128 and replayed[1].size()==128 and replayed[2].size()==128,"all matched observations retained")
  print("AON_CROWD_SETTER_RESULT "+JSON.stringify({"seats":seats,"actual_workers":result[0],"packets":traces.size(),"operation_totals":counts,"reason_totals":reasons,"ops_p50_p95":pct(total_ops),"rows_p50_p95":pct(rows),"batches_p50_p95":pct(touched),"dense_batches_p50_p95":pct(dense),"plot_us_p50_p95":pct(plot),"dispatch_only_us_p50_p95":pct(replayed[0]),"native_replay_us_p50_p95":pct(replayed[1]),"paired_delta_us_p50_p95":pct(replayed[2]),"sample_count":plot.size(),"packet_counts":packets,"all_exact":failures==0}))
 if not failures:print("Pass: actual civilian crowd setter trace, exact observer and replay buffers, warm alternating CPU attribution")
 quit(int(failures>0))
