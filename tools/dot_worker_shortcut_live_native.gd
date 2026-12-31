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
func _initialize():call_deferred("run")
func run():
 var v=JSON.parse_string(FileAccess.get_file_as_string("res://worker-shortcut-live.json"))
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
 key(g);check(g.selected==[a],"expected stale native Next idle shortcut did not select queued worker")
 g.selected=[];key(g,true)
 check(g.selected.has(a) and g.selected.has(b),"expected stale Shift idle shortcut did not include queued worker")
 # Loaded Stop is intentionally idle and holds real cargo; explicit
 # automatic assignment eligibility remains correctly stricter.
 g.receive(v.beforeDelete.duplicate(true));g.refresh_deck_data();g.deck_due=false;g.deck_frame=Engine.get_process_frames()
 check(g.units[a][15]=="idle" and g.units[a][21]>0 and not Assignment.eligible(g.units[a],0),"actual stopped loaded row did not preserve cargo")
 check(g.deck.idle.any(func(u):return int(u[0])==a),"current idle selection intentionally includes stopped loaded row")
 g.receive(v.deleted.duplicate(true))
 check(g.deck_due and not g.units.has(b),"actual removal not accepted before coalesced panel rebuild")
 g.selected=[];key(g,true)
 check(g.selected.has(b) and not g.units.has(b),"expected stale Shift idle shortcut did not contain actually removed worker")
 check(g.writes.is_empty(),"selection shortcut sent gameplay packets")
 print("Pass: actual main.receive coalescing accepts real queued and removed worker rows while native I/Shift-I select stale IDs; actual loaded Stop preserves cargo, no packets")
 g.dispose();await process_frame
 quit(1 if failures else 0)
