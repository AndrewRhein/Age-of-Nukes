extends SceneTree
const P=preload("res://tools/control_group_strip_performance_test.gd")
const Intake=preload("res://intake.gd")
const Board=preload("res://worker_board.gd")
# Reference uses the former authoritative display scan.
class ReferenceDesk extends "res://field_desk.gd":
 func current_workers():
  if not is_same(worker_source,g.units) or worker_seat!=int(g.session.seat):
   worker_source=g.units
   worker_seat=int(g.session.seat)
   worker_groups=Board.collect(g.units,worker_seat)
  return worker_groups
const New=preload("res://field_desk.gd")
const Deck=preload("res://command.gd")
var g
var variants=[]
var frames=0
var times=[]
var cold=true
var failures=0
func _initialize():call_deferred("run")
func draw():
 for j in 2:
  var i=(j+frames)%2
  var d=variants[i];g.desk=d
  if cold:d.worker_source=null
  d.regions.clear()
  var t=Time.get_ticks_usec()
  d.worker_panel()
  times[i].append(Time.get_ticks_usec()-t)
 if variants[0].worker_groups!=variants[1].worker_groups or variants[0].regions!=variants[1].regions:
  failures+=1
 frames+=1
func stat(a):
 a.sort();return [a[a.size()/2],a[ceili(a.size()*.95)-1]]
func frame():
 var before=frames;g.hud.queue_redraw()
 while frames==before:await process_frame
func check(ok,why):
 if not ok:
  failures+=1
  printerr("WORKFORCE DISPLAY: "+why)
func run():
 var path=OS.get_environment("AON_WORKFORCE_FIXTURE_DIR")
 if path.is_empty():
  print("Supply AON_WORKFORCE_FIXTURE_DIR with local bridge civilian fixtures")
  quit(1)
  return
 var runs=100 if OS.get_environment("AON_WORKFORCE_PROFILE")=="1" else 3
 for name in ["small","medium","colossal"]:
  var f=JSON.parse_string(FileAccess.get_file_as_string(path.path_join(name+".json")))
  g=P.Game.new()
  for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart]:g.add_child(child)
  if is_instance_valid(g.civ_files):g.add_child(g.civ_files)
  root.add_child(g.hud)
  g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
  g.session=f.init;g.state=f.news;g.units=Intake.new_rows(f.news)
  g.vis=P.Art.new(f.init,g.db);g.page="game";g.size=Vector2(1600,900);g.mouse=Vector2(-100,-100)
  g.deck=Deck.new(g);g.deck.layout();g.deck.update_data()
  g.motion.push(f.news.tick,g.units)
  g.hud_owned_index.seed(g.units,g.session.seat,g.deck.own)
  variants=[ReferenceDesk.new(g),New.new(g)]
  for d in variants:d.page="workers"
  g.hud.draw.connect(draw)
  for mode in [true,false]:
   cold=mode;times=[[],[]]
   for i in runs:await frame()
   print(name," rows=",g.units.size()," index=",g.hud_owned_index.valid," cold=",cold," modal p50/p95 us ",stat(times[0])," -> ",stat(times[1]))
  # Actual accepted delta route: change one owned civilian job, remove
  # another, preserve insertion order and no read-only index budget reset.
  if g.hud_owned_index.valid:
   var own_rows=g.hud_owned_index.owned.values().filter(func(u):return u[1]=="worker")
   var previous=g.units;var fresh=previous.duplicate();var changed={};var gone=[int(own_rows[1][0])]
   var row=own_rows[0].duplicate(true);row[15]="return";row[26]=0
   changed[int(row[0])]=row;fresh.merge(changed,true);fresh.erase(gone[0])
   g.units=fresh;g.hud_owned_index.advance(previous,fresh,changed,gone,g.session.seat,false);g.motion.push(f.news.tick+1,g.units)
   var budget=[g.hud_owned_index.pending_work,g.hud_owned_index.pending_packets]
   cold=true;times=[[],[]];await frame()
   check(g.hud_owned_index.valid and budget==[g.hud_owned_index.pending_work,g.hud_owned_index.pending_packets],"index remains valid; budget untouched")
   for u in g.workforce_display_rows():check(is_same(u,g.units[int(u[0])]),"live owned row references")
  # Stale and direct fallback, new accepted source and ownership change.
  cold=true;times=[[],[]]
  g.units=g.units.duplicate();await frame()
  check(g.workforce_display_rows()==null,"detached dictionary fallback")
  g.motion.push(f.news.tick+1,g.units);g.hud_owned_index.invalidate();await frame()
  check(g.workforce_display_rows()==null,"invalid index fallback")
  var own=g.units.values().filter(func(u):return u[1]=="worker" and int(u[2])==0)
  var custom=own[0].duplicate(true)
  custom[7]=0;g.units[int(custom[0])]=custom
  var new_row=own[1].duplicate(true)
  new_row[0]=99990001;new_row[15]="idle";g.units[int(new_row[0])]=new_row
  await frame()
  check(variants[1].current_workers()[Board.ALL].any(func(u):return int(u[0])==99990001),"direct custom mutation fallback")
  check(not variants[1].current_workers()[Board.ALL].any(func(u):return int(u[0])==int(custom[0])),"dead custom row omitted")
  g.hud_owned_index.seed(g.units,g.session.seat,g.units.values().filter(func(u):return g.own(u)))
  g.session.seat=1
  check(g.workforce_display_rows()==null,"changed seat fallback")
  await frame();g.session.seat=0
  g.hud.free();g.free()
 print("failures=",failures);quit(int(failures>0))
