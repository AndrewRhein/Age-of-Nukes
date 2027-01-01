extends SceneTree
# Exact current civilian resource geometry event cache. Independent original
# full-resource reference and optional frozen pre-change Deck source. No GPU,
# rendering or game rule changes; timings descriptive, never assertions.
const SnapshotTest=preload("res://tools/snapshot_reconcile_performance.gd")
const Deck=preload("res://command.gd")
const Intake=preload("res://intake.gd")
class CountingDeck extends Deck:
 var projections=0
 func map_point(p):
  projections+=1
  return super.map_point(p)

class Ink:
 var lines=PackedVector2Array()
 var colors=PackedColorArray()
 var width=0.
 func draw_multiline_colors(p,c,w):
  lines=p;colors=c;width=w
class LegacyGame extends RefCounted:
 var hud=Ink.new()
 var db={"types":{}}
 var vis={"mapn":184,"textures":{},"visibility":null}
 var nodes={}
 var units={}
 func own(_u):return false
var failures=0
var old_script
func check(x,why):
 if not x:
  failures+=1
  printerr("SUPPLY GEOMETRY QA: "+why)
  quit(1)
  assert(x,why)
func stats(values):
 var a=values.duplicate()
 a.sort()
 var n=a.size()
 check(n>0,"nonempty descriptive samples")
 return {"p50":(float(a[(n-1)/2])+float(a[n/2]))/2.0,"p95":a[ceili(float(n)*.95)-1],"max":a[-1]}
func ink_hash(ink):
 return var_to_bytes([ink.lines,ink.colors,ink.width]).hex_encode().sha256_text()
func candidates_hash(g):
 return var_to_bytes([g.minimap_resources(),g.vis.visibility.get_data()]).hex_encode().sha256_text()
func reference(deck,g,ink,why):
 # Exact pre-existing full-node geometry rule; always recompute
 # independently. Do not consult the candidate cache/revision.
 var points=PackedVector2Array()
 var colors=PackedColorArray()
 var width=1.8*deck.marker_scale()
 var half_line=Vector2(width*.5,0.)
 var sight=g.vis.visibility
 for n in g.nodes.values():
  if n[5]==1 or sight and sight.get_pixel(int(n[1]),int(n[2])).r==0:continue
  var pt=deck.map_point(Vector2(n[1],n[2]))
  points.append(pt-half_line);points.append(pt+half_line)
  colors.append(Color("f6a557") if n[5]==0 else Color("c6d2e0"))
 check(ink.lines==points and ink.colors==colors and (ink.width==width or points.is_empty()),why+" original ordered geometry")
func setup_ink(deck,ink):
 deck.h=ink
 deck.x1=1000;deck.top=550;deck.map_layout()
 deck.mode=2
func due(g,deck,legacy=false):
 var basic=deck.supply_center!=deck.map_center or deck.supply_edge!=g.vis.mapn
 if legacy:return basic
 var sight=g.vis.visibility
 return basic or deck.supply_revision!=g.minimap_supply_revision() or deck.supply_sight_id!=(sight.get_instance_id() if sight else 0)
func draw(g,deck,ink,legacy=false):
 # Rebind capture arrays rather than clearing aliases into the actual
 # retained source geometry. Production native drawing does not mutate.
 ink.lines=PackedVector2Array();ink.colors=PackedColorArray();ink.width=0.
 var rebuild=due(g,deck,legacy)
 var t=Time.get_ticks_usec()
 deck.draw_supplies()
 var usec=Time.get_ticks_usec()-t
 return [rebuild,usec,ink_hash(ink)]
func checked(g,deck,ink,want,why):
 var v=draw(g,deck,ink)
 check(v[0]==want,why+" expected cache invalidation")
 reference(deck,g,ink,why)
 return v[2]
func prep(g,info,news,ink):
 g.prepare_repeat(info,news)
 setup_ink(g.deck,ink)
 g.deck.update_data()
 var v=draw(g,g.deck,ink)
 check(v[0] and ink.lines.size()>0,"initial actual resource geometry rebuild")
 reference(g.deck,g,ink,"actual initial")
 g.chart_dirty=false
 return v[2]
func apply(g,delta):
 var p=delta.duplicate(true)
 p.rows=Intake.new_rows(p)
 g.receive(p)
func refresh_deferred(g):
 # Exact existing no-news frame branch; SnapshotGame disables _process
 # so no real rendering. Existing unchanged_chart_test uses this path.
 if g.deck_due:
  g.deck_due=false
  g.deck_frame=Engine.get_process_frames()
  g.refresh_deck_data()
func old_deck(g,ink):
 # Frozen pre-change source enters optional exact hosted differential.
 # Normal desktop gate uses unchanged current geometry algorithm with
 # forced original update invalidation + independent full-node reference.
 var d=old_script.new(g) if old_script!=null else Deck.new(g)
 setup_ink(d,ink)
 return d
func old_draw(g,d,ink):
 d.update_data()
 if old_script==null:d.supply_center=null
 return draw(g,d,ink,true)

func legacy_fallback():
 var g=LegacyGame.new()
 g.nodes={1:[1,12.,15.,0,1.,0],2:[2,25.,16.,0,1.,2]}
 var d=Deck.new(g)
 var ink=Ink.new();setup_ink(d,ink)
 d.update_data()
 var a=draw(g,d,ink,true)
 reference(d,g,ink,"legacy initial")
 d.update_data()
 var b=draw(g,d,ink,true)
 check(a[0] and b[0] and a[2]==b[2],"legacy caller without revision retains update invalidation")
 reference(d,g,ink,"legacy repeated")
 print("Pass: actual non-Game legacy fallback retains old invalidation")

func behavior(g,info,news,deltas,ink,initial):
 var d=g.deck
 var full=g.vis.visibility
 var rows=info.nodes.filter(func(n):return n[5]!=1)
 var a=int(rows[0][0]);var b=int(rows[1][0])
 var tree=int(info.nodes.filter(func(n):return n[5]==1)[0][0])
 var revision=g.minimap_supply_revision()
 # Explicit visibility identity fallback even without a direct revision.
 var partial=Image.create_empty(info.n,info.n,false,Image.FORMAT_L8)
 g.vis.visibility=partial
 var hidden=checked(g,d,ink,true,"replacement all hidden")
 check(ink.lines.is_empty() and g.minimap_supply_revision()==revision,"no hidden supply markers; identity alone invalidated")
 checked(g,d,ink,false,"same hidden visibility hit")
 partial.set_pixelv(Vector2i(int(rows[0][1]),int(rows[0][2])),Color8(108,108,108))
 g.invalidate_minimap_supplies()
 checked(g,d,ink,true,"explicit in-place explored change")
 check(ink.colors.size()>=1,"known remembered supply")
 checked(g,d,ink,false,"same in-place input cached")
 g.vis.visibility=null
 checked(g,d,ink,true,"missing sight identical old initial geometry")
 g.vis.visibility=full
 check(checked(g,d,ink,true,"replacement fully revealed")==initial,"full original geometry restored")
 # Actual receive raw nonempty fog, then prepared nonempty fog, both
 # same tick allowed; do not imply visibility changes via worker rows.
 var packet=deltas[0].duplicate(true)
 packet.fog=Marshalls.raw_to_base64(partial.get_data())
 packet.shade=news.shade
 revision=g.minimap_supply_revision()
 g.receive(packet);refresh_deferred(g)
 check(g.minimap_supply_revision()>revision,"actual incoming nonempty raw fog revision")
 checked(g,d,ink,true,"actual raw nonempty partial fog")
 var prepared=deltas[0].duplicate(true)
 prepared.fog=news.fog;prepared.shade=news.shade
 Intake.prepare(prepared)
 revision=g.minimap_supply_revision()
 g.receive(prepared);refresh_deferred(g)
 check(g.minimap_supply_revision()>revision,"actual worker-prepared nonempty full fog revision")
 check(checked(g,d,ink,true,"actual prepared reveal")==initial,"exact full geometry after reveal")
 # Nonempty identical fog still requires validation, not projection.
 var same=deltas[0].duplicate(true);same.fog=news.fog;same.shade=news.shade
 revision=g.minimap_supply_revision();g.receive(same);refresh_deferred(g)
 check(g.minimap_supply_revision()>revision,"identical nonempty fog still invalidates")
 check(checked(g,d,ink,true,"same nonempty fog")==initial,"identical fog same output")
 check(g.minimap_supply_source_revision()<=revision,"fog alone retains the source index")
 var rgb=partial.duplicate()
 rgb.convert(Image.FORMAT_RGB8)
 g.vis.visibility=rgb
 checked(g,d,ink,true,"non-L8 fallback")
 check(d.supply_tiles.is_empty() and d.supply_known.is_empty(),"fallback discards packed index")
 g.vis.visibility=full
 check(checked(g,d,ink,true,"L8 after fallback")==initial,"rebuild all explored flags")
 # True resource membership changes. Same-count swaps must not compare
 # only size, and restored insertion order must match nodes.
 revision=g.minimap_supply_revision()
 g.forget_resource(a)
 check(g.minimap_supply_revision()>revision,"non-tree removal revision")
 var missing=checked(g,d,ink,true,"forgotten supply")
 check(missing!=initial,"visible known supply actually removed")
 var count=g.minimap_resources().size()
 revision=g.minimap_supply_revision()
 g.forget_resource(b);g.restore_resource(a)
 check(g.minimap_resources().size()==count and g.minimap_supply_revision()>revision,"same-count different known resource revision")
 # More than one visibility update may coalesce with a source swap.
 # All tiles stay explored here, so a visibility-only key would be stale.
 g.receive(same.duplicate(true));g.receive(same.duplicate(true));refresh_deferred(g)
 check(g.minimap_supply_source_revision()>d.supply_revision,"pending source change survives fog packets")
 check(checked(g,d,ink,true,"same-count swap")!=missing,"different actual marker set/order")
 revision=g.minimap_supply_revision()
 g.restore_resource(a)
 check(g.minimap_supply_revision()==revision,"restore same existing supply does not invalidate")
 checked(g,d,ink,false,"existing restore cache hit")
 # Actual correction restores original ID; no source order normalization.
 g.reconcile_replay({"restored":[b]})
 check(g.nodes.has(b),"actual replay restored resource")
 checked(g,d,ink,true,"actual replay resource restoration")
 revision=g.minimap_supply_revision()
 g.forget_resource(tree);g.restore_resource(tree)
 g.forget_resource(-123);g.restore_resource(-123)
 check(g.minimap_supply_revision()==revision,"tree and missing IDs preserve supply membership")
 checked(g,d,ink,false,"tree/missing cache hit")
 # Display-only drain changes only row[6], immutable original supply row.
 var changed=g.nodes[a].duplicate();changed.resize(7);changed[6]=2;g.nodes[a]=changed
 d.update_data()
 checked(g,d,ink,false,"stage-only cache hit")
 # A new resource index (same map, changed membership) and true reset.
 var without=info.nodes.filter(func(n):return int(n[0])!=a)
 g.index_resources(without)
 checked(g,d,ink,true,"new resource index missing one supply")
 g.index_resources(info.nodes)
 check(checked(g,d,ink,true,"new index restored actual original order")==initial,"full ordered original geometry")
 d.x1+=73;d.top+=29;d.map_layout()
 checked(g,d,ink,true,"map layout/resize")
 d.x1-=73;d.top-=29;d.map_layout()
 check(checked(g,d,ink,true,"return original layout")==initial,"same original geometry")
 d.reset()
 check(d.supply_tiles.is_empty() and d.supply_known.is_empty(),"reset releases explored index")
 setup_ink(d,ink);d.update_data()
 check(checked(g,d,ink,true,"deck reset")==initial,"exact reset original geometry")
 # Actual match/rejoin init invokes reset + index + fog.
 g.receive(info.duplicate(true));g.receive(news.duplicate(true))
 setup_ink(d,ink)
 check(checked(g,d,ink,true,"actual new/rejoin initialization")==initial,"exact actual init geometry")
 checked(g,d,ink,false,"post-init cache hit")
 print("Pass: actual hidden/reveal/in-place/replacement/fog, new/forgotten/same-count/replay/stage/tree/resize/reset original geometry")

func sample(fixture):
 var info=fixture.init;var news=fixture.news;var deltas=fixture.deltas
 check(deltas.size()==8 and deltas.all(func(p):return not p.full and p.gone.is_empty() and p.fog.is_empty() and p.fx.is_empty() and p.lost.is_empty() and p.get("drain",[]).is_empty() and not p.has("correction")),"actual resource/fog unchanged civilian deltas")
 var g=SnapshotTest.SnapshotGame.new()
 root.add_child(g);g.setup_fixture(info,news)
 var ink=Ink.new();var old_ink=Ink.new()
 var initial=prep(g,info,news,ink)
 var old=old_deck(g,old_ink)
 var original=old_draw(g,old,old_ink)
 check(original[0] and original[2]==initial,"unchanged exact original Deck geometry")
 var inputs=candidates_hash(g)
 var separated=[];var actual_new=0;var actual_old=0
 for delta in deltas:
  await process_frame
  apply(g,delta)
  await process_frame
  refresh_deferred(g)
  check(g.chart_dirty,"worker-only packet still invalidates chart")
  check(candidates_hash(g)==inputs,"actual resource and sight inputs unchanged")
  check(g.deck.marker_center==null,"ordinary unit marker invalidation unchanged")
  var new_v=draw(g,g.deck,ink)
  var old_v=old_draw(g,old,old_ink)
  check(new_v[2]==initial and new_v[2]==old_v[2],"actual separated exact original ordered geometry")
  reference(g.deck,g,ink,"actual separated worker-only")
  actual_new+=int(new_v[0]);actual_old+=int(old_v[0])
  separated.append({"tick":delta.tick,"changedRows":delta.units.size(),"oldRebuilt":old_v[0],"newRebuilt":new_v[0],"oldUsec":old_v[1],"newUsec":new_v[1]})
  g.chart_dirty=false
 check(actual_old==8 and actual_new==0,"eight exact original redundant rebuilds removed, chart still dirty")
 check(prep(g,info,news,ink)==initial,"actual reset exact")
 for delta in deltas:apply(g,delta)
 await process_frame
 refresh_deferred(g)
 check(g.chart_dirty and candidates_hash(g)==inputs,"coalesced unchanged inputs")
 var new_batch=draw(g,g.deck,ink);var old_batch=old_draw(g,old,old_ink)
 check(not new_batch[0] and old_batch[0] and new_batch[2]==old_batch[2] and new_batch[2]==initial,"coalesced actual zero redundant rebuilds and exact original")
 print(JSON.stringify({"fixture":"actual civilian resource geometry worker-only exact original/current","map":info.n,"seats":info.players.size(),"workers":news.units.filter(func(u):return u[1]=="worker").size(),"supplyCandidates":g.minimap_resources().size(),"actualDeltaTicks":deltas.map(func(p):return p.tick),"oldSource":"frozen original Deck" if old_script!=null else "forced original invalidation with independent ordered reference","separated":separated,"oldSeparatedRebuilds":actual_old,"newSeparatedRebuilds":actual_new,"oldCoalescedRebuilds":int(old_batch[0]),"newCoalescedRebuilds":int(new_batch[0]),"exactOrderedGeometryHash":initial,"sameResourceSightHash":inputs}))
 # Same-host paired original versus candidate operation time on retained
 # actual data. Both summary updates run outside timed geometry calls.
 var old_ms=[];var current_ms=[];var ratios=[]
 var before_mem=Performance.get_monitor(Performance.MEMORY_STATIC)
 for j in range(8+48):
  var pair=[0.,0.]
  for k in ([0,1] if j%2==0 else [1,0]):
   var v
   if k==0:v=old_draw(g,old,old_ink)
   else:g.deck.update_data();v=draw(g,g.deck,ink)
   check(v[0]==(k==0) and v[2]==initial,"exact old rebuild/current hit paired geometry")
   if j>=8:
    pair[k]=float(v[1])
    if k==0:old_ms.append(v[1])
    else:current_ms.append(v[1])
  if j>=8:ratios.append(pair[1]/maxf(pair[0],1.))
 reference(g.deck,g,ink,"after all pairs")
 var after_mem=Performance.get_monitor(Performance.MEMORY_STATIC)
 var encoded=var_to_bytes([ink.lines,ink.colors,ink.width]).size()
 var old_encoded=var_to_bytes([old_ink.lines,old_ink.colors,old_ink.width]).size()
 check(encoded==old_encoded and ink.lines.size()==old_ink.lines.size() and ink.colors.size()==old_ink.colors.size(),"same retained geometry sizes")
 print(JSON.stringify({"fixture":"actual paired isolated native civilian resource geometry old/current","map":info.n,"seats":info.players.size(),"supplyCandidates":g.minimap_resources().size(),"warmup":8,"samples":48,"oldRebuildUsec":stats(old_ms),"currentHitUsec":stats(current_ms),"pairedRatio":stats(ratios),"lineVertices":ink.lines.size(),"colors":ink.colors.size(),"oldGeometryEncodedBytes":old_encoded,"currentGeometryEncodedBytes":encoded,"approxGlobalStaticMemoryBeforeBytes":before_mem,"approxGlobalStaticMemoryAfterBytes":after_mem,"packedSupplyIndexBytes":g.deck.supply_tiles.size()*4+g.deck.supply_known.size(),"exactOrderedGeometryHash":initial,"warning":"isolated native geometry elapsed; global memory is engine-wide/noisy, no FPS or rendering claim"}))
 behavior(g,info,news,deltas,ink,initial)
 g.dispose()

# Exercise edits at both ends and in the middle, including mixed insertions
# and removals with the same visible count and a full-redraw fallback.
func sparse_changes(g,rows):
 var deck=CountingDeck.new(g)
 var ink=Ink.new();setup_ink(deck,ink)
 var full=Image.create_empty(g.vis.mapn,g.vis.mapn,false,Image.FORMAT_L8)
 full.fill(Color.WHITE)
 var middle=rows.size()/2
 var first=full.duplicate()
 for i in [0,1,middle,rows.size()-1]:
  first.set_pixelv(Vector2i(rows[i][1],rows[i][2]),Color.BLACK)
 var second=full.duplicate()
 for i in [2,middle-1,middle+1,rows.size()-2]:
  second.set_pixelv(Vector2i(rows[i][1],rows[i][2]),Color.BLACK)
 var many=full.duplicate()
 for i in range(9):
  many.set_pixelv(Vector2i(rows[i][1],rows[i][2]),Color.BLACK)
 for pair in [[full,rows.size()],[first,0],[second,4],[first,4],[full,4],[many,rows.size()-9],[full,rows.size()]]:
  g.vis.visibility=pair[0]
  deck.projections=0
  draw(g,deck,ink)
  check(deck.projections==pair[1],"sparse edits project only additions and large edits rebuild")
  reference(deck,g,ink,"mixed exploration edits")
 # The last marker disappearing must not leave stale lines in the cache.
 var dark=Image.create_empty(g.vis.mapn,g.vis.mapn,false,Image.FORMAT_L8)
 g.vis.visibility=dark
 for color in [Color.BLACK,Color.WHITE,Color.BLACK]:
  dark.set_pixelv(Vector2i(rows[middle][1],rows[middle][2]),color)
  g.invalidate_minimap_supplies(true)
  checked(g,deck,ink,true,"single in-place marker")
  check(deck.supply_lines.size()==2*int(color==Color.WHITE),"empty geometry after losing last marker")

# Keep the actual generated map and resource order. Alternate L8 sight
# frames where a supply is remembered, visible or no longer explored.
func fog_sample(fixture,prior):
 var g=SnapshotTest.SnapshotGame.new()
 root.add_child(g);g.setup_fixture(fixture.init,fixture.news)
 var ink=Ink.new();setup_ink(g.deck,ink)
 var decks=[g.deck];var inks=[ink]
 if prior:
  var old=prior.new(g);var before=Ink.new()
  setup_ink(old,before);decks.append(old);inks.append(before)
 var rows=g.minimap_resources()
 # Changing the first marker forces a shift of every remaining vertex.
 var anchor=Vector2i(rows[0][1],rows[0][2])
 var visible=g.vis.visibility.duplicate()
 visible.set_pixelv(anchor,Color.WHITE)
 var remembered=visible.duplicate()
 remembered.set_pixelv(anchor,Color8(108,108,108))
 var hidden=visible.duplicate()
 hidden.set_pixelv(anchor,Color.BLACK)
 # Assert reuse directly, independently of the elapsed time measurements.
 var probe=CountingDeck.new(g)
 var capture=Ink.new();setup_ink(probe,capture)
 for pair in [[visible,-1],[remembered,0],[hidden,0],[visible,1]]:
  var frame=pair[0]
  g.vis.visibility=frame
  probe.projections=0
  draw(g,probe,capture)
  var projected=capture.colors.size() if pair[1]<0 else pair[1]
  check(probe.projections==projected,"project only newly explored markers")
  reference(probe,g,capture,"counted projection")
 sparse_changes(g,rows)
 for changed in [false,true]:
  var frames=[visible,hidden if changed else remembered]
  var expected=[]
  for frame in frames:
   g.vis.visibility=frame
   expected.append(draw(g,g.deck,ink)[2])
   check(g.deck.supply_known.size()==rows.size() and g.deck.supply_tiles.size()==rows.size(),"one visibility entry per supply")
   reference(g.deck,g,ink,"independent fog transition")
  check((expected[0]!=expected[1])==changed,"only exploration changes supply marks")
  var times=[[],[]]
  for r in range(56):
   g.vis.visibility=frames[r%2]
   # Swap order every pair so each deck runs first for both images.
   for k in ([0] if not prior else ([0,1] if r%4<2 else [1,0])):
    var result=draw(g,decks[k],inks[k])
    check(result[2]==expected[r%2],"exact ordered fog output")
    if r>=8:times[k].append(result[1])
  print(JSON.stringify({"fixture":"supply fog revalidation","seats":fixture.init.players.size(),"edge":g.vis.mapn,"anchors":rows.size(),"explorationChanged":changed,"currentUsec":stats(times[0]),"priorUsec":stats(times[1]) if prior else null}))
 g.dispose()

func _initialize():call_deferred("run")
func run():
 var old_path=OS.get_environment("AON_SUPPLY_BASELINE_COMMAND")
 if not old_path.is_empty():
  var source=FileAccess.get_file_as_string(old_path)
  check(source.contains("func draw_supplies():") and not source.contains("minimap_supply_revision"),"exact supplied pre-change source")
  old_script=GDScript.new();old_script.source_code=source
  check(old_script.reload()==OK,"frozen original Deck source loads")
 legacy_fallback()
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 for name in ["small","colossal"]:
  var fixture=JSON.parse_string(FileAccess.get_file_as_string(dir.path_join(name+".json")))
  await sample(fixture)
  await process_frame
 var prior
 var fog_path=OS.get_environment("AON_SUPPLY_FOG_BASELINE")
 if not fog_path.is_empty():
  prior=GDScript.new()
  prior.source_code=FileAccess.get_file_as_string(fog_path)
  check(prior.source_code.contains("func draw_supplies():") and prior.reload()==OK,"load baseline Deck for paired fog samples")
 for name in ["small","medium","colossal","score-privacy"]:
  var path=dir.path_join(name+".json")
  if not FileAccess.file_exists(path):continue
  fog_sample(JSON.parse_string(FileAccess.get_file_as_string(path)),prior)
  await process_frame
 if failures:quit(1)
 else:
  print("Pass: exact actual civilian resource geometry event invalidation, original ordered geometry and cache parity")
  quit()
