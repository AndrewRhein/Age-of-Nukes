extends SceneTree
const Snapshot=preload("res://tools/snapshot_reconcile_performance.gd")
var failures=0
func check(v,why):
 if not v:failures+=1;printerr(why)
func count_markers(game):
 game.deck.layout();game.deck.map_layout()
 game.deck.rebuild_unit_markers()
 var count=0
 for batch in game.deck.marker_batches:count+=batch.colors.size()
 return count
func _initialize():call_deferred("run")
func run():
 var path=OS.get_environment("AON_BLUEPRINT_FIXTURE")
 if path.is_empty() or not FileAccess.file_exists(path):
  printerr("Set AON_BLUEPRINT_FIXTURE to output of tools/blueprint_observation_tcp_test.mjs")
  quit(1);return
 var f=JSON.parse_string(FileAccess.get_file_as_string(path))
 var id=int(f.id)
 var g=Snapshot.SnapshotGame.new();root.add_child(g)
 g.setup_fixture(f.init,f.zero)
 check(not g.units.has(id) and not g.last_seen.has(id),"zero row absent in native registry/memory")
 g.selected=[id];check(g.visible_selection().is_empty(),"zero row not selectable")
 check(count_markers(g)==g.units.size(),"marker geometry matches visible rows only")
 # Legacy sender leaked the full remaining timer, but it must not become a ghost.
 var legacy=f.positive.duplicate(true)
 for row in legacy.units:
  if int(row[0])==id:row[9]=480
 g.receive(legacy)
 check(g.units.has(id) and not g.rememberable_enemy_building(g.units[id]),"legacy zero row recognized from exact owner time")
 g.receive(f.hidden.duplicate(true))
 check(not g.last_seen.has(id),"legacy zero row cannot leave fog ghost")
 g.receive(f.positive.duplicate(true))
 check(g.units.has(id) and not g.last_seen.has(id),"positive work enters visible registry")
 g.selected=[id];check(g.visible_selection()==[id],"positive row available to native selection validation")
 count_markers(g);check(g.deck.marker_source.has(id),"positive row participates in marker source")
 g.receive(f.hidden.duplicate(true))
 check(not g.units.has(id) and g.last_seen.has(id),"legitimate positive previous sighting retained under fog")
 check(g.visible_selection().is_empty(),"fog memory not selectable")
 count_markers(g);check(not g.deck.marker_source.has(id),"fog memory not in live minimap markers")
 g.receive(f.removed.duplicate(true))
 check(not g.units.has(id) and not g.last_seen.has(id),"center-visible removal invalidates legitimate ghost")
 g.dispose();await process_frame
 if not failures:print("Pass: actual TCP zero/positive/fog/rescout native registry, selection and marker source, legitimate ghost retained then removed")
 quit(int(failures>0))
