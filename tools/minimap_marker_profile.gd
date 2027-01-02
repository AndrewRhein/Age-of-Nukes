extends SceneTree
# Use tools/minimap_resource_fixture.mjs with AON_QA_HUD_SUMMARY,
# AON_QA_DELTA_FIXTURE and AON_QA_SCORE_PRIVACY all set to 1.
# AON_MARKER_BASELINE is command.gd from d903de971303b03d8fcd690f4600df9f31675bad.
const Snapshot=preload("res://tools/snapshot_reconcile_performance.gd")
const SOURCE_HASH="25ceeab5dba844faac566993e2cdeaf2d8831ea14072c5aeff885cad1227b9c4"
var original=GDScript.new()
var failures=0

func check(ok,why):
 if not ok:
  failures+=1
  printerr(why)

func capture(deck,mode):
 deck.mode=mode
 deck.layout()
 deck.map_layout()
 deck.rebuild_unit_markers()
 var ink=Snapshot.ChartTest.Ink.new()
 var old=deck.h
 deck.h=ink
 deck.draw_unit_markers()
 deck.h=old
 return var_to_bytes(ink.ops)

func compare(before,after,label):
 for mode in 3:
  check(capture(before,mode)==capture(after,mode),label+" ordered positions, colors, widths and HQ outlines, mode "+str(mode))

func stats(samples):
 samples.sort()
 return [samples[23],samples[45]]

func measure(before,after,label):
 var decks=[before,after]
 var samples=[[],[]]
 for mode in 3:
  for deck in decks:deck.mode=mode
  for arm in samples:arm.clear()
  for i in 56:
   for arm in [i%2,1-i%2]:
    var deck=decks[arm]
    var start=Time.get_ticks_usec()
    deck.rebuild_unit_markers()
    var elapsed=Time.get_ticks_usec()-start
    if i>=8:samples[arm].append(elapsed)
  print(label," mode ",mode," usec p50/p95 ",stats(samples[0])," -> ",stats(samples[1]))

# Force a type switch on every row, including equal-width markers.
# Use copies after the real stream, preserving the source packets.
func alternating(g,before,after):
 var mixed={}
 var types=["worker","rifle","home","worker","fpv","sub"]
 for row in g.units.values():
  var u=row.duplicate()
  u[1]=types[mixed.size()%types.size()]
  if u.size()>34:u[34]=null
  mixed[u[0]]=u
 g.units=mixed
 compare(before,after,"alternating")
 measure(before,after,"alternating")
 g.size=Vector2(1024,600)
 g.vis.palette.reverse()
 g.session.seat=1
 compare(before,after,"resized, palette and seat changed")
 g.units={}
 compare(before,after,"empty after populated")

func sample(dir,label):
 var path=dir.path_join(label+".json")
 if not FileAccess.file_exists(path):
  check(false,"Missing bridge fixture "+path)
  return
 var f=JSON.parse_string(FileAccess.get_file_as_string(path))
 if not f is Dictionary or not f.has_all(["init","news","deltas"]) or f.news.units.is_empty():
  check(false,"Incomplete bridge fixture "+path)
  return
 if label=="colossal":check(f.init.n==448 and f.init.players.size()==12 and f.news.units.size()>=2000,"Expected full Colossal fixture")
 var g=Snapshot.SnapshotGame.new()
 root.add_child(g)
 g.setup_fixture(f.init,f.news)
 var before=original.new(g)
 var after=g.deck
 compare(before,after,label)
 measure(before,after,label)
 if label!="score-privacy":
  check(f.deltas.size()==8,label+" needs eight actual deltas")
  for delta in f.deltas:
   g.receive(delta.duplicate(true))
   compare(before,after,label+" delta "+str(delta.tick))
 if label=="colossal":alternating(g,before,after)
 g.dispose()

func _initialize():call_deferred("run")
func run():
 var path=OS.get_environment("AON_MARKER_BASELINE")
 if path.is_empty() or FileAccess.get_sha256(path)!=SOURCE_HASH:
  printerr("Set AON_MARKER_BASELINE to the pinned command.gd")
  quit(1)
  return
 original.source_code=FileAccess.get_file_as_string(path)
 if original.reload()!=OK:
  quit(1)
  return
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 for label in ["small","medium","score-privacy","colossal"]:
  sample(dir,label)
  await process_frame
 if not failures:print("Pass: exact ordered native minimap markers")
 quit(1 if failures else 0)
