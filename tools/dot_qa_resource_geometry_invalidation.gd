extends SceneTree
# QA only: actual current resource geometry invalidation and native cache
# hit/rebuild timings on real local civilian delta packet data. No rendering.
const SnapshotTest=preload("res://tools/snapshot_reconcile_performance.gd")
const Intake=preload("res://intake.gd")
class Ink:
 var lines=PackedVector2Array()
 var colors=PackedColorArray()
 var width=0.
 func draw_multiline_colors(p,c,w):
  lines=p;colors=c;width=w
var failures=0
func check(x,why):
 if not x:
  failures+=1
  printerr("SUPPLY CACHE QA: "+why)
  quit(1)
  assert(x,why)
func stats(values):
 var a=values.duplicate()
 a.sort()
 var n=a.size()
 check(n>0,"nonempty timing samples")
 return {"p50":(float(a[(n-1)/2])+float(a[n/2]))/2.0,"p95":a[ceili(float(n)*.95)-1],"max":a[-1]}
func ink_hash(ink):
 return var_to_bytes([ink.lines,ink.colors,ink.width]).hex_encode().sha256_text()
func candidates_hash(g):
 return var_to_bytes([g.minimap_resources(),g.vis.visibility.get_data()]).hex_encode().sha256_text()
func draw(g,ink):
 ink.lines=PackedVector2Array();ink.colors=PackedColorArray();ink.width=0.
 var rebuild=g.deck.supply_center!=g.deck.map_center or g.deck.supply_edge!=g.vis.mapn
 var t=Time.get_ticks_usec()
 g.deck.draw_supplies()
 var usec=Time.get_ticks_usec()-t
 return [rebuild,usec,ink_hash(ink)]
func prep(g,info,news,ink):
 g.prepare_repeat(info,news)
 g.deck.h=ink
 g.deck.x1=1000;g.deck.top=550;g.deck.map_layout()
 g.deck.mode=2
 g.deck.update_data()
 var v=draw(g,ink)
 check(v[0] and ink.lines.size()>0,"actual initial geometry rebuilt")
 g.chart_dirty=false
 return v[2]
func apply(g,delta):
 var p=delta.duplicate(true)
 p.rows=Intake.new_rows(p)
 g.receive(p)
func refresh_deferred(g):
 # Exact existing no-news frame branch in main._process. SnapshotGame
 # disables _process to avoid real rendering; only the existing coalesced
 # data refresh is called, as in repository unchanged_chart_test.
 if g.deck_due:
  g.deck_due=false
  g.deck_frame=Engine.get_process_frames()
  g.refresh_deck_data()
func sample(fixture):
 var info=fixture.init;var news=fixture.news;var deltas=fixture.deltas
 check(deltas.size()==8 and deltas.all(func(p):return not p.full and p.gone.is_empty() and p.fog.is_empty() and p.fx.is_empty() and p.lost.is_empty() and p.get("drain",[]).is_empty() and not p.has("correction")),"actual eight resource/fog unchanged civilian deltas")
 var g=SnapshotTest.SnapshotGame.new()
 g.scan_all=false
 root.add_child(g);g.setup_fixture(info,news)
 var ink=Ink.new()
 var initial=prep(g,info,news,ink)
 var reference=candidates_hash(g)
 var separated=[];var repeated=0
 for d in deltas:
  # In a quiet one-snapshot-per-interval case, an ordinary no-news
  # frame consumes the existing deferred data refresh before chart draw.
  await process_frame
  apply(g,d)
  await process_frame
  refresh_deferred(g)
  check(g.chart_dirty,"actual worker delta leaves chart dirty")
  check(candidates_hash(g)==reference,"identical known non-tree resource anchors and visibility bytes")
  var v=draw(g,ink)
  check(v[2]==initial,"exact same ordered resource geometry after worker delta")
  if v[0]:repeated+=1
  separated.append({"tick":d.tick,"changedRows":d.units.size(),"rebuilt":v[0],"nativeUsec":v[1]})
  g.chart_dirty=false
 # All eight in one processing frame, then one no-news/coalesced chart.
 check(prep(g,info,news,ink)==initial,"actual reset parity")
 for d in deltas:apply(g,d)
 await process_frame
 refresh_deferred(g)
 check(g.chart_dirty and candidates_hash(g)==reference,"coalesced inputs exact unchanged")
 var batch=draw(g,ink)
 check(batch[2]==initial,"coalesced geometry exact")
 print(JSON.stringify({"fixture":"actual civilian worker-only delta resource geometry, current invalidation","map":info.n,"seats":info.players.size(),"workerRows":news.units.filter(func(u):return u[1]=="worker").size(),"resourceRows":info.nodes.size(),"supplyCandidates":g.minimap_resources().size(),"actualDeltaTicks":deltas.map(func(p):return p.tick),"separatedOneChartPerSnapshot":separated,"separatedRedundantRebuilds":repeated,"coalescedEightThenOneChartRebuilds":int(batch[0]),"coalescedDrawUsec":batch[1],"orderedGeometryHash":initial,"sameResourceVisibilityHash":reference,"note":"existing chart cadence caps redraws at 10Hz; these are separated vs coalesced actual packet scheduling cases, not live frame-rate claims"}))
 # Same source and the same exact geometry: existing data-refresh
 # invalidation path vs the existing cached draw path. No candidate edit.
 var rebuild=[];var hit=[];var ratios=[]
 for j in range(8+48):
  var pair=[0.,0.]
  for k in ([0,1] if j%2==0 else [1,0]):
   if k==0:g.deck.update_data()
   else:
    # Cache hit state: ensure the existing cache is populated first.
    if g.deck.supply_center!=g.deck.map_center or g.deck.supply_edge!=g.vis.mapn:draw(g,ink)
   var v=draw(g,ink)
   check(v[0]==(k==0),"actual cache condition and existing rebuild/hit")
   check(v[2]==initial,"same ordered geometry every paired sample")
   if j>=8:
    if k==0:rebuild.append(v[1])
    else:hit.append(v[1])
    pair[k]=float(v[1])
  if j>=8:ratios.append(pair[1]/maxf(pair[0],1.))
 print(JSON.stringify({"fixture":"actual existing resource geometry rebuild vs existing cache hit, same data","map":info.n,"seats":info.players.size(),"resourceRows":info.nodes.size(),"supplyCandidates":g.minimap_resources().size(),"markers":ink.colors.size(),"warmup":8,"samples":48,"rebuildUsec":stats(rebuild),"cacheHitUsec":stats(hit),"pairedHitRatio":stats(ratios),"exactOrderedGeometryHash":initial,"note":"native isolated geometry elapsed only; no rendering/GPU/FPS or product modification"}))
 g.dispose()
func _initialize():call_deferred("run")
func run():
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 for name in ["small","colossal"]:
  var fixture=JSON.parse_string(FileAccess.get_file_as_string(dir.path_join(name+".json")))
  await sample(fixture)
  await process_frame
 if failures:quit(1)
 else:
  print("PASS exact current resource geometry invalidation and same-source cache-path timings; no product change")
  quit()
