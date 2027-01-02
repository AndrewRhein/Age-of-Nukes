extends SceneTree
# Compare click preparation on real local civilian bridge rows. Timings
# exclude drawing, camera focus, observer updates and the selection itself.
const Needs=preload("res://economy_needs.gd")
const Intake=preload("res://intake.gd")
var prior=GDScript.new()
var failures=0

func original(units,key):
 var counts=prior.collect(units,0)
 var rows=[]
 if key=="capacity":
  rows=prior.matching(units,0,prior.HOUSING)
  if rows.is_empty():rows=prior.matching(units,0,prior.IDLE)
  if rows.is_empty():rows=prior.matching(units,0,prior.WORKER)
 else:
  var masks={"idle":prior.IDLE,"blocked":prior.BLOCKED,"exit":prior.EXIT,"supplies":prior.SUPPLIES,"field_supplies":prior.FIELD_SUPPLIES}
  rows=prior.matching(units,0,masks[key])
 return {"counts":counts,"rows":rows}

func verify(units,label):
 for key in Needs.KEYS:
  var expected=original(units,key)
  var actual=Needs.for_action(units,0,key)
  if actual!=expected:
   failures+=1
   printerr("Counts or ordered targets changed for ",label," ",key)
   continue
  for i in actual.rows.size():
   if not is_same(actual.rows[i],expected.rows[i]):
    failures+=1
    printerr("Copied target for ",label," ",key)
    break

func stats(a):
 a.sort()
 return [(a[23]+a[24])*.5,a[45]]

func profile(units,label,key):
 var times=[[],[]]
 var reps=4 if units.size()>200 else 24
 for i in 56:
  for j in ([0,1] if i%2==0 else [1,0]):
   var start=Time.get_ticks_usec()
   if key=="summary":
    if j==0:
     for k in reps:prior.collect(units,0)
    else:
     for k in reps:Needs.collect(units,0)
   elif j==0:
    for k in reps:original(units,key)
   else:
    for k in reps:Needs.for_action(units,0,key)
   if i>=8:times[j].append(float(Time.get_ticks_usec()-start)/reps)
 print(JSON.stringify({"fixture":label,"rows":units.size(),"key":key,"priorUsecP50P95":stats(times[0]),"currentUsecP50P95":stats(times[1])}))

func _initialize():
 var source=FileAccess.get_file_as_string(OS.get_environment("AON_NEEDS_BASELINE"))
 if source.sha256_text()!="8feeca81c364aa9e32171fd226f5feb76bab4888e046eee77dcb19af31b229c8":
  printerr("Set AON_NEEDS_BASELINE to economy_needs.gd from e23d05b")
  quit(1)
  return
 prior.source_code=source
 if prior.reload()!=OK:
  quit(1)
  return
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 for size in ["small","medium","colossal","score-privacy"]:
  var f=JSON.parse_string(FileAccess.get_file_as_string(dir.path_join(size+".json")))
  if not f is Dictionary or (size!="score-privacy" and f.deltas.size()!=8):
   printerr("Generate the civilian fixtures including deltas and score privacy")
   quit(1)
   return
  var units=Intake.new_rows(f.news)
  verify(units,size)
  if size!="score-privacy":profile(units,size,"capacity")
  if size=="colossal":
   profile(units,size,"idle")
   profile(units,size,"summary")
   var busy=units.duplicate(true)
   for u in busy.values():
    if u[1]=="worker":u[15]="gather";u[26]=1
   verify(busy,"busy")
   profile(busy,"colossal busy","capacity")
  for packet in f.deltas:
   if packet.get("full",true):units.clear()
   units.merge(Intake.new_rows(packet),true)
   for id in packet.get("gone",[]):units.erase(int(id))
   verify(units,size+" tick "+str(packet.tick))
 if not failures:print("Pass: exact live counts, ordered targets and row identity across all six Economy Needs actions")
 quit(int(failures>0))
