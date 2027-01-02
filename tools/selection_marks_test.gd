extends SceneTree
# Run through minimap_resource_gate.mjs with real civilian bridge rows.
const Crowd=preload("res://crowd.gd")
const Field=preload("res://tools/crowd_slots_test.gd").Field

class Game extends "res://main.gd":
 func _ready():
  for node in [world,camera,hud,lens,ui,dash,chart,civ_files]:add_child(node)
  set_process(false)

var failures=0
func check(ok,why):
 if not ok:
  printerr("Selection marks: ",why)
  failures+=1

func transitions(g,c,ids):
 var a=ids[0];var b=ids[1];var d=ids[2]
 var first=c.vis.objs[a].place
 var second=c.vis.objs[b].place
 g.selected=[a,b]
 c.choose(g.selected,0)
 var handle=first.mark
 check(handle>=0 and second.mark>=0 and c.marks.used==2,"two visible marks")
 g.selected[1]=a
 c.choose(g.selected,0)
 check(c.picked=={a:true} and first.mark==handle and second.mark<0 and c.marks.used==1,"duplicate replaces a selected ID in place")
 check(g.selected==[a,a],"preserve selection order and duplicates")
 g.selected=[a,d]
 c.choose(g.selected,0)
 var saved=c.picked
 g.selected.reverse()
 c.choose(g.selected,0)
 check(is_same(c.picked,saved) and first.mark==handle,"reorder preserves live handles")
 var before=c.marks.customs[c.marks.slot(handle)]
 c.choose(g.selected,1)
 var after=c.marks.customs[c.marks.slot(handle)]
 check(absf(after.g-before.g)==4. and first.mark==handle,"seat switch repaints ownership without losing handle")
 g.selected=ids.slice(0,20)
 c.choose(g.selected,0)
 check(is_same(g.field_selection_marks(),c.picked),"draw borrows current membership")
 g.selected[1]=ids[20]
 var live=g.field_selection_marks()
 check(live.has(ids[20]) and not live.has(b) and c.picked.has(b),"input between update and paint uses live IDs without mutating the batch")
 c.choose(g.selected,0)
 check(is_same(g.field_selection_marks(),c.picked) and second.mark<0,"same-size swap reconciled")
 g.vis.crowd=null
 var fallback=g.field_selection_marks()
 check(fallback==c.picked and not is_same(fallback,c.picked),"draw without a crowd")
 g.vis.crowd=c
 g.selected.clear()
 c.choose(g.selected,0)
 check(c.marks.used==0 and c.picked.is_empty(),"clear releases all marks")

# The original intact-selection path ran a callback per ID and built
# another dictionary in paint. Include both costs but no drawing or GPU.
class SampleCrowd extends Crowd:
 func prior_choose(ids,seat):
  if seat==home_seat and ids.size()==picked.size() and ids.all(func(id):return picked.has(id)):return
  push_error("Expected unchanged selection")

func sample(g,c,ids,seats):
 c.choose(ids,0)
 var snapshot=c.picked_ids
 var membership=c.picked
 check(ids==snapshot and not is_same(ids,snapshot) and membership==g.id_set(ids),"detached exact selection")
 var times=[[],[]]
 var repeats=clampi(16000/ids.size(),8,200)
 for r in 40:
  g.selected=ids.duplicate()
  for k in ([0,1] if r%2==0 else [1,0]):
   var marks
   var start=Time.get_ticks_usec()
   if k==0:
    for j in repeats:
     c.prior_choose(g.selected,0)
     marks=g.id_set(g.selected) if g.selected.size()>16 and g.vis.objs.size()>16 else g.selected
   else:
    for j in repeats:
     c.choose(g.selected,0)
     marks=g.field_selection_marks()
   var elapsed=Time.get_ticks_usec()-start
   if r>=8:times[k].append(float(elapsed)/repeats)
   check(marks==(g.id_set(ids) if ids.size()>16 else ids),"exact selected IDs")
   if k==1:check(is_same(marks,c.picked if ids.size()>16 else g.selected),"no repeated membership allocation")
 check(is_same(snapshot,c.picked_ids) and is_same(membership,c.picked),"unchanged input reuses both containers")
 var stats=[]
 for series in times:
  series.sort()
  stats.append([(series[15]+series[16])*.5,series[30]])
 print(JSON.stringify({"case":"unchanged selection and field marks","seats":seats,"ids":ids.size(),"priorUsecP50P95":stats[0],"currentUsecP50P95":stats[1]}))

func _init():run.call_deferred()

func run():
 var g=Game.new()
 root.add_child(g)
 var field=Field.new()
 field.unit_defs.worker={}
 var c=SampleCrowd.new(field)
 root.add_child(c)
 g.vis={"crowd":c,"objs":field.objs}
 for size in ["small","medium","colossal"]:
  var path=OS.get_environment("AON_MINIMAP_FIXTURE_DIR").path_join(size+".json")
  var f=JSON.parse_string(FileAccess.get_file_as_string(path))
  var rows=f.news.units.filter(func(u):return u[1]=="worker")
  var ids=rows.map(func(u):return int(u[0]))
  var local=rows.filter(func(u):return u[2]==0).map(func(u):return int(u[0]))
  for u in rows.slice(0,24):
   var p=Crowd.Place.new()
   p.kind=Crowd.SOLDIER
   p.b=u
   field.objs[int(u[0])]={"place":p}
  transitions(g,c,ids)
  sample(g,c,local,f.init.players.size())
  sample(g,c,ids,f.init.players.size())
  c.choose([],0)
  field.objs.clear()
  check(is_same(g.field_selection_marks(),g.selected),"empty viewport uses the live array")
 c.free()
 g.free()
 if not failures:print("Pass: selection membership, duplicate IDs, same-size edits, stale draw fallback, owner and live mark handles")
 quit(int(failures>0))
