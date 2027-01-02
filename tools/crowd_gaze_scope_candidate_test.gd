extends "res://tools/crowd_greet_noop_test.gd"
# Exact prior/candidate presentation regression. Actual native renderer,
# both full synchronous and existing amortized slices; no cadence change.
const Current=preload("res://crowd.gd")
const Harness=preload("res://tools/crowd_greet_noop_test.gd")
const PLACE_FIELDS=["kind","shade","spot","spots","turret","barrel","lean","armor","carry","raise","recoil","half","wide","clips","a","b","t0","t1","gun1","ground0","ground1","fired","knelt","speed","pitch0","pitch1","roll0","roll1","lift0","lift1","busy","frame","mark","deck_version","base_pose","pose_mode","surge_key","greet_from","greet_to","gaze","gazing","cheering","look0","look1","look_tick","scans","scan0","scan1","tracks","geometry_slot"]

func once(s:String,old:String,revised:String)->String:
 check(s.count(old)==1,"exact observer anchor "+old.substr(0,70))
 return s.replace(old,revised)

func baseline_script():
 var script=GDScript.new()
 script.source_code=FileAccess.get_file_as_string("res://tools/fixtures/gaze-original-crowd.gd.txt")
 check(script.reload()==OK,"exact independent prior crowd source compiles")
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

func leader_row(id:int,seat:int,x:float,y:float):
 var u=row()
 u[0]=id;u[1]="president";u[2]=seat;u[3]=x;u[4]=y;u[11]=1
 return u

func watch_pair(games,rows,tick:float):
 var following={}
 for u in rows:following[int(u[0])]=u
 for c in games:c.watch_heroes(rows,following,tick)

func compare_greet(games,seat:int,tick:float,label:String,glance:bool=false):
 var results=[]
 for c in games:
  var p=c.vis.objs[100].place
  p.gazing=false;p.cheering=false;p.greet_from=-1.;p.greet_to=-1.;p.gaze=.4;p.fired=-9999.
  var a=row();var b=row()
  a[2]=seat;b[2]=seat
  var changed=c.greet(p,a,b,100,tick,glance)
  results.append([changed,place_state(p)])
 check(results[0]==results[1],"exact direct/scoped gaze: "+label)
 return results[0]

func scope_controls(old):
 var worker=row();var rows={100:worker}
 var games=[observed_make([100],rows,old),make([100],rows,false)]
 var c=games[1]
 var one=leader_row(200,0,21.,20.)
 var two=leader_row(201,0,19.,20.)
 var foreign=leader_row(300,1,20.25,20.)
 watch_pair(games,[foreign,one,two],20.)
 check(c.heroes.is_read_only() and c.heroes.values().all(func(h):return h.is_read_only()),"watch-owned dictionary and every metadata row immutable")
 c.begin_gaze_slice()
 check(c.gaze_slice_active and is_same(c.gaze_slice_source,c.heroes),"actual immutable source scoped")
 check(c.gaze_slice_by_seat[0]==[c.heroes[200],c.heroes[201]],"ordered same-seat tie metadata")
 var first=compare_greet(games,0,20.,"same-seat tie with foreign visible entry")
 check(first[0],"actual gaze tie returns a change")
 compare_greet(games,1,20.,"seat switch within same scope")
 compare_greet(games,0,40.,"age expired inside same scope")
 c.end_gaze_slice()
 check(not c.gaze_slice_active and c.gaze_slice_source.is_empty() and c.gaze_slice_by_seat.is_empty(),"end clears all invocation context")
 watch_pair(games,[foreign,two,one],20.)
 c.begin_gaze_slice()
 var reversed=compare_greet(games,0,20.,"reversed equal-distance tie")
 check(first!=reversed,"tie control actually distinguishes iteration order")
 # Replace the actual immutable watch source inside an active scope.
 watch_pair(games,[foreign,one],22.)
 check(c.gaze_slice_active and not is_same(c.gaze_slice_source,c.heroes),"replacement identity observed")
 compare_greet(games,0,22.,"fresh watch source while old scope still open")
 c.end_gaze_slice()
 compare_greet(games,0,22.,"ordinary direct after end")
 # External mutable source and same-dictionary edit must not build a group.
 for g in games:g.heroes={1:[Vector2(19.,20.),0,false,25.],2:[Vector2(21.,20.),1,false,25.]}
 c.begin_gaze_slice()
 check(not c.gaze_slice_active,"direct mutable dictionary fallback")
 for g in games:g.heroes[3]=[Vector2(20.,20.3),0,false,26.]
 compare_greet(games,0,26.,"same mutable dictionary insertion")
 c.end_gaze_slice()
 # Even a frozen dictionary with mutable children is not the owned source.
 for g in games:
  g.heroes={1:[Vector2(19.,20.),0,false,30.],2:[Vector2(21.,20.),1,false,30.]}
  g.heroes.make_read_only()
 c.begin_gaze_slice()
 check(not c.gaze_slice_active,"read-only dictionary with mutable nested rows fallback")
 for g in games:
  g.heroes[1][1]=1;g.heroes[2][1]=0;g.heroes[2][3]=33.
 compare_greet(games,0,33.,"same nested mutable row owner/age change")
 c.end_gaze_slice()
 # Replacing a previously immutable source with direct mutable input also
 # falls back before the explicit end, then single/empty sources stay old.
 watch_pair(games,[foreign,one,two],34.)
 c.begin_gaze_slice()
 check(c.gaze_slice_active,"watch source restored")
 for g in games:g.heroes={99:[Vector2(20.,21.),0,false,35.]}
 compare_greet(games,0,35.,"direct replacement during scope")
 c.end_gaze_slice()
 watch_pair(games,[one],36.)
 c.begin_gaze_slice()
 check(not c.gaze_slice_active,"single source exact original lookup")
 compare_greet(games,0,36.,"single source")
 c.end_gaze_slice()
 watch_pair(games,[],37.)
 c.begin_gaze_slice()
 check(not c.gaze_slice_active,"empty source exact original lookup")
 compare_greet(games,0,37.,"empty source",true)
 c.end_gaze_slice()
 for g in games:g.queue_free()
 await process_frame
 if not failures:print("Pass: actual scoped source/ties, owner and age, direct mutable and nested mutable, replaced source and cleared scope")

func actual_scoped_step(c,ids,old,now,rows,scoped:bool,sliced:bool):
 c.watch_heroes(rows,now[1],now[0])
 var a=old[1];var b=now[1]
 # Same existing bounded synchronous slice count; no frame/cadence change.
 var share=maxi(300,ceili(ids.size()/3.)) if sliced else ids.size()
 for at in range(0,ids.size(),share):
  if scoped:c.begin_gaze_slice()
  for i in range(at,mini(ids.size(),at+share)):
   var id=ids[i]
   if not b.has(id):continue
   if not c.plot(b[id],a.get(id),b[id],old[0],now[0],now[0]*.1):
    failures+=1;printerr("Actual worker should plot")
  if scoped:c.end_gaze_slice()
 if scoped:check(not c.gaze_slice_active and c.gaze_slice_source.is_empty() and c.gaze_slice_by_seat.is_empty(),"scope ended before any other presentation action")

func matched(f,seats,old,sliced:bool):
 var prep=prepare(f,seats);var times=prep[0];var ids=prep[1];var frames=prep[2]
 var measured=[[],[]];var delta=[]
 for r in 5:
  var games=[observed_make(ids,times[0][1],old),make(ids,times[0][1],false)]
  for k in 2:actual_scoped_step(games[k],ids,times[0],times[0],frames[0],k==1,sliced)
  check(exact_state(games[0],ids)==exact_state(games[1],ids),"initial exact prior/current native state and raw buffers")
  if failures:return
  for i in range(1,times.size()):
   var elapsed=[0,0]
   for k in ([0,1] if (i+r)%2==0 else [1,0]):
    var start=Time.get_ticks_usec()
    actual_scoped_step(games[k],ids,times[i-1],times[i],frames[i],k==1,sliced)
    elapsed[k]=Time.get_ticks_usec()-start
   check(exact_state(games[0],ids)==exact_state(games[1],ids),"every packet exact scoped pose and raw native buffers "+str(i))
   if failures:return
   # Exercise existing ordinary selection after scope ends, outside the
   # timed interval; identical live selection/mark changes for both.
   var picked=[]
   if i%4!=0:
    for j in mini(10,ids.size()):picked.append(ids[(j+i*7)%ids.size()])
   for c in games:c.choose(picked,0)
   check(exact_state(games[0],ids)==exact_state(games[1],ids),"exact post-scope selection and raw mark buffers "+str(i))
   if failures:return
   if r>0:
    for k in 2:measured[k].append(elapsed[k])
    delta.append(elapsed[1]-elapsed[0])
  for c in games:c.queue_free()
  await process_frame
 check(measured[0].size()==128 and measured[1].size()==128 and delta.size()==128,"all paired samples retained")
 print("AON_CROWD_GAZE_CANDIDATE_RESULT "+JSON.stringify({"seats":seats,"actual_workers":ids.size(),"mode":"ordinary_three_slices" if sliced else "whole_step","packets":times.size()-1,"prior_us_p50_p95":pct(measured[0]),"candidate_us_p50_p95":pct(measured[1]),"paired_delta_us_p50_p95":pct(delta),"sample_count":measured[0].size(),"all_exact":failures==0}))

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
 var old=baseline_script()
 if failures or old==null:quit(1);return
 await scope_controls(old)
 if failures:quit(1);return
 for seats in [1,4,12]:
  for sliced in [false,true]:
   await matched(f,seats,old,sliced)
   if failures:quit(1);return
 if not failures:print("Pass: actual civilian scoped greeting, mutable/replacement fallback, exact every-packet pose and native buffers, matched inclusive CPU")
 quit(int(failures>0))
