extends SceneTree
# Measure real native resource minimap geometry, not GPU frame rate.
const Game=preload("res://main.gd")
const Deck=preload("res://command.gd")
const Intake=preload("res://intake.gd")
class MapInk:
 var lines=PackedVector2Array()
 var colors=PackedColorArray()
 var width=0.
 func draw_multiline_colors(points,tints,w):
  lines=points;colors=tints;width=w
func check(value,why):
 if not value:
  push_error(why);quit(1);assert(value,why)
func hash_ink(ink):
 return var_to_bytes([ink.lines,ink.colors,ink.width]).hex_encode().sha256_text()
func reference(deck,g):
 var points=PackedVector2Array();var colors=PackedColorArray()
 var width=1.8*deck.marker_scale();var half_line=Vector2(width*.5,0.)
 var sight=g.vis.visibility
 for n in g.nodes.values():
  if n[5]==1 or sight and sight.get_pixel(int(n[1]),int(n[2])).r==0:continue
  var pt=deck.map_point(Vector2(n[1],n[2]))
  points.append(pt-half_line);points.append(pt+half_line)
  colors.append(Color("f6a557") if n[5]==0 else Color("c6d2e0"))
 return [points,colors,width]
# The prior draw_supplies body, with identical cache/draw work, used only
# as an in-process paired reference to control host CPU throttling.
func old_draw(deck,g,ink):
 var width=1.8*deck.marker_scale()
 if deck.supply_center!=deck.map_center or deck.supply_edge!=g.vis.mapn:
  deck.supply_edge=g.vis.mapn
  var half_line=Vector2(width*.5,0.)
  deck.supply_center=deck.map_center
  deck.supply_lines.clear()
  deck.supply_colors.clear()
  var sight=g.vis.visibility
  for n in g.nodes.values():
   if n[5]==1 or sight and sight.get_pixel(int(n[1]),int(n[2])).r==0:continue
   var pt=deck.map_point(Vector2(n[1],n[2]))
   deck.supply_lines.append(pt-half_line)
   deck.supply_lines.append(pt+half_line)
   deck.supply_colors.append(Color("f6a557") if n[5]==0 else Color("c6d2e0"))
 if not deck.supply_lines.is_empty():ink.draw_multiline_colors(deck.supply_lines,deck.supply_colors,width)

func equal(deck,g,ink,why):
 deck.update_data();ink.lines=PackedVector2Array();ink.colors=PackedColorArray();ink.width=0.;deck.draw_supplies()
 var old=reference(deck,g)
 check(ink.lines==old[0] and ink.colors==old[1] and (ink.width==old[2] or ink.lines.is_empty()),why)
 return hash_ink(ink)
func sample(file):
 var fixture=JSON.parse_string(FileAccess.get_file_as_string(file))
 var info=fixture.init;var news=fixture.news
 var g=Game.new()
 g.session=info
 g.vis={"mapn":int(info.n),"textures":{},"visibility":Image.create_from_data(int(info.n),int(info.n),false,Image.FORMAT_L8,Marshalls.base64_to_raw(news.fog))}
 g.db={"types":{"hq":{"b":true,"category":"Civil"},"home":{"b":true,"category":"Civil"},"worker":{"category":"Civil"}}}
 g.units=Intake.new_rows(news)
 g.page="game";g.state=news
 var deck=Deck.new(g)
 var ink=MapInk.new();deck.h=ink;deck.x1=1000;deck.top=550;deck.map_layout()
 var t=Time.get_ticks_usec()
 g.index_resources(info.nodes)
 var initial_us=Time.get_ticks_usec()-t
 var index_count=g.minimap_resources().size() if g.has_method("minimap_resources") else g.nodes.size()
 var expected_count=info.nodes.filter(func(n):return n[5]!=1).size()
 var expected_units=news.units.filter(func(u):return u[1]=="worker").size()
 check(expected_count>0 and expected_units>0,"actual fixture rows")
 var full=equal(deck,g,ink,"actual full explored map")
 var full_image=g.vis.visibility
 # Partial explored tile mask and exact in-place changed visibility mimic
 # existing native unit tests, including same-tick restoration/resize.
 var partial=Image.create_empty(info.n,info.n,false,Image.FORMAT_L8)
 partial.fill_rect(Rect2i(0,0,int(info.n)/2,int(info.n)/2),Color8(108,108,108))
 g.vis.visibility=partial
 var partial_hash=equal(deck,g,ink,"partial explored parity")
 g.vis.visibility=Image.create_empty(info.n,info.n,false,Image.FORMAT_L8)
 equal(deck,g,ink,"all hidden no marks")
 g.vis.visibility=null
 equal(deck,g,ink,"missing sight preserves old initial geometry")
 g.vis.visibility=partial
 var target=info.nodes.filter(func(n):return n[5]!=1)[0]
 var first=int(target[0]);var pt=Vector2i(int(target[1]),int(target[2]))
 partial.set_pixelv(pt,Color.WHITE)
 # Direct QA mutation uses the same explicit source invalidation contract
 # as an observed fog update; the reference still recomputes independently.
 g.invalidate_minimap_supplies()
 equal(deck,g,ink,"in-place explored change")
 var removed=g.nodes[first]
 if g.has_method("forget_resource"):g.forget_resource(first)
 else:g.nodes.erase(first)
 equal(deck,g,ink,"removed resource ordered parity")
 if g.has_method("restore_resource"):
  g.reconcile_replay({"restored":[first]})
  check(g.resource_grid.refresh,"actual replay restoration invalidates scenery")
 else:g.nodes[first]=removed
 equal(deck,g,ink,"restored resource ordered parity")
 # Deleting/reinserting trees does not perturb the ordered supply subset.
 var tree=info.nodes.filter(func(n):return n[5]==1)[0];var tree_id=int(tree[0])
 g.forget_resource(tree_id);equal(deck,g,ink,"tree removal")
 g.reconcile_replay({"restored":[tree_id]});equal(deck,g,ink,"tree restoration")
 g.restore_resource(first);equal(deck,g,ink,"restoration of existing marker does not reorder")
 g.forget_resource(-123);g.restore_resource(-123);equal(deck,g,ink,"unknown resource correction ignored")
 check(g.minimap_resources().map(func(n):return n[0])==g.nodes.values().filter(func(n):return n[5]!=1).map(func(n):return n[0]),"ordered candidate subset")
 # Resource stage changes replace rows, but position and class stay the same.
 var changed=g.nodes[first].duplicate();changed.resize(7);changed[6]=2
 g.nodes[first]=changed
 equal(deck,g,ink,"drain stage parity")
 deck.x1+=72;deck.top+=31;deck.map_layout()
 equal(deck,g,ink,"layout change")
 g.vis.visibility=full_image
 g.index_resources(info.nodes)
 deck.x1-=72;deck.top-=31;deck.map_layout()
 check(equal(deck,g,ink,"match/reset new index")==full,"same opening output")
 # Timings alternate exact real native update_data and draw_supplies.
 var reps=72 if info.n>200 else 120
 var updates=[PackedFloat64Array(),PackedFloat64Array()]
 var draws=[PackedFloat64Array(),PackedFloat64Array()]
 var combined=[PackedFloat64Array(),PackedFloat64Array()]
 var ratios=PackedFloat64Array()
 for r in range(10+reps):
  var pair=[0.,0.]
  for kind in ([0,1] if r%2==0 else [1,0]):
   var begin=Time.get_ticks_usec()
   deck.update_data()
   # This historical pair measures prefilter rebuild geometry, not the
   # event cache. Force both native paths to rebuild on identical data.
   deck.supply_center=null
   var mid=Time.get_ticks_usec()
   if kind==0:old_draw(deck,g,ink)
   else:deck.draw_supplies()
   var end=Time.get_ticks_usec()
   if r>=10:
    updates[kind].append(mid-begin);draws[kind].append(end-mid);combined[kind].append(end-begin)
    pair[kind]=float(end-begin)
   check(hash_ink(ink)==full,"paired timed parity")
  if r>=10:ratios.append(pair[1]/maxf(1.,pair[0]))
 # Packed arrays have value semantics. Explicitly put sorted arrays back.
 for i in 2:
  var u=updates[i];u.sort();updates[i]=u
  var d=draws[i];d.sort();draws[i]=d
  var c=combined[i];c.sort();combined[i]=c
 ratios.sort()
 print(JSON.stringify({"map":info.n,"seats":info.players.size(),"workers":expected_units,"unitRows":g.units.size(),"nodes":info.nodes.size(),"candidates":index_count,"markers":expected_count,"indexUsec":initial_us,"oldUpdateMedianUsec":updates[0][reps/2],"newUpdateMedianUsec":updates[1][reps/2],"oldDrawMedianUsec":draws[0][reps/2],"newDrawMedianUsec":draws[1][reps/2],"oldCombinedMedianUsec":combined[0][reps/2],"newCombinedMedianUsec":combined[1][reps/2],"combinedMedianPairedRatio":ratios[reps/2],"fullHash":full,"partialHash":partial_hash}))
 for node in [g.camera,g.world,g.hud,g.chart,g.dash,g.lens,g.ui]:node.free()
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.free()
func _initialize():
 call_deferred("run")
func run():
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 check(not dir.is_empty(),"Set AON_MINIMAP_FIXTURE_DIR to fixture directory")
 sample(dir.path_join("small.json"))
 sample(dir.path_join("colossal.json"))
 print("Pass: actual civilian minimap geometry and snapshot update parity")
 quit()
