extends SceneTree
const Snapshot=preload("res://tools/snapshot_reconcile_performance.gd")
const Board=preload("res://worker_board.gd")
const Assignment=preload("res://idle_assignment.gd")
class Game extends Snapshot.SnapshotGame:
 var writes=[]
 func send(data):writes.append(data)
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func key(g,shift=false,ctrl=false):
 var e=InputEventKey.new()
 e.keycode=KEY_I;e.pressed=true;e.shift_pressed=shift;e.ctrl_pressed=ctrl
 g._unhandled_input(e)
func idle_ids(g):
 return Board.collect(g.units,int(g.session.seat))[7].map(func(u):return int(u[0]))
func _initialize():call_deferred("run")
func run():
 var path=OS.get_environment("AON_WORKER_LOCATOR_FIXTURE")
 var v=JSON.parse_string(FileAccess.get_file_as_string(path if path else "res://worker-shortcut-live.json"))
 var g=Game.new();root.add_child(g);g.setup_fixture(v.init,v.initial);g.writes.clear()
 var a=int(v.a);var b=int(v.b);var c=int(v.c)
 check(g.deck.idle.any(func(u):return int(u[0])==a),"actual native initial receive didn't cache idle worker")
 # The production receiver coalesces its next deck rebuild. Both
 # packets below are genuine bridge output, injected through receive().
 g.receive(v.latest.duplicate(true))
 check(g.deck_due and g.state.tick==v.latest.tick,"actual new packet wasn't accepted/coalesced")
 check(not Assignment.eligible(g.units[a],0) and g.units[a][15]=="gather" and not g.units[a][30].is_empty(),"actual latest raw worker not busy/queued")
 check(not Board.collect(g.units,0)[7].any(func(u):return int(u[0])==a),"current Workforce still classifies queued worker as idle")
 check(g.deck.idle.any(func(u):return int(u[0])==a),"production native cache unexpectedly rebuilt in same frame")
 var expected=idle_ids(g)
 key(g);check(g.selected==[expected.min()] and not g.selected.has(a),"I selected obsolete queued row")
 g.selected=[];key(g,true)
 check(g.selected==expected and not g.selected.has(a) and g.selected.has(b),"Shift-I must use exact current ordered idle")
 # Actual loaded Stop becomes newly selectable although the prior cache
 # had no a. Manual location is intentionally not Assign Idle.
 g.refresh_deck_data();g.deck_due=false;g.deck_frame=Engine.get_process_frames()
 check(not g.deck.idle.any(func(u):return int(u[0])==a),"fresh cache should omit queued worker")
 g.receive(v.beforeDelete.duplicate(true))
 check(g.deck_due and g.units[a][15]=="idle" and g.units[a][21]>0 and not Assignment.eligible(g.units[a],0),"actual stopped loaded row not accepted / cargo protected")
 check(not g.deck.idle.any(func(u):return int(u[0])==a),"old cache unexpectedly contains new idle worker")
 g.deck.last_idle=0;key(g)
 check(g.selected==[a],"newly idle stopped loaded worker not found from current rows")
 g.selected=[];key(g,true)
 check(g.selected==idle_ids(g) and g.selected.has(a),"manual loaded Stop selection changed")
 g.refresh_deck_data();g.deck_due=false;g.deck_frame=Engine.get_process_frames()
 g.receive(v.deleted.duplicate(true))
 check(g.deck_due and not g.units.has(b),"actual removal not accepted before coalesced panel rebuild")
 g.selected=[];key(g,true)
 check(g.selected==idle_ids(g) and not g.selected.has(b) and g.selected.has(c),"removed stale ID or missing live candidate")
 # Same-frame native accepted row ownership/health controls, not a
 # gameplay ownership mutation. Current authoritative row always wins.
 g.refresh_deck_data();g.deck_due=false;g.deck_frame=Engine.get_process_frames()
 var altered=v.deleted.duplicate(true)
 for row in altered.units:
  if int(row[0])==c:row[2]=1
  elif int(row[0])==a:row[7]=0
 g.receive(altered)
 check(g.deck_due and g.units[c][2]==1 and (not g.units.has(a) or g.units[a][7]<=0),"native current owner/dead control not accepted")
 g.selected=[];g.deck.last_idle=0;key(g,true)
 check(g.selected==idle_ids(g) and not g.selected.has(a) and not g.selected.has(c),"foreign/dead stale candidates selected")
 g.session.seat=1;g.selected=[];g.deck.activate("idle",true)
 check(g.selected==idle_ids(g) and g.selected.all(func(id):return int(g.units[id][2])==1),"current seat order/ownership changed")
 check(g.writes.is_empty(),"selection shortcut sent gameplay packets")
 print("Pass: actual main.receive coalesced I/Shift-I exact live ordered candidates, paid queued/removed/owner/dead rejected, newly idle loaded Stop retained with stricter Assign Idle, no packets")
 g.dispose();await process_frame
 quit(1 if failures else 0)
