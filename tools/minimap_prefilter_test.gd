extends SceneTree
# Native texture/pixel and chart-draw-record proof. No gameplay or warning
# behavior is exercised: fixtures contain only civilian/static openings.
const Game=preload("res://main.gd")
const Deck=preload("res://command.gd")
const Terrain=preload("res://terrain.gd")
const Intake=preload("res://intake.gd")
class Clean:
 func clear():pass
class Art extends "res://visuals.gd":
 func _init(n):
  mapn=n
  scene=Node3D.new()
  fx=Clean.new()
  fog=ImageTexture.create_from_image(clear_sky())
class Ink:
 var geometry=[]
 var textures=[]
 func draw_polyline(p,c,w=-1.,aa=false):geometry.append(["polyline",p,c,w,aa])
 func draw_set_transform_matrix(t):geometry.append(["matrix",t])
 func draw_set_transform(p,r=0.,s=Vector2.ONE):geometry.append(["transform",p,r,s])
 func draw_texture(tex,p):textures.append(["source",tex.get_instance_id(),p])
 func draw_texture_rect(tex,r,tile):textures.append(["filtered",tex.get_instance_id(),r,tile])
 func draw_rect(r,c,fill=true,w=-1.):geometry.append(["rect",r,c,fill,w])
 func draw_multiline_colors(p,c,w):geometry.append(["multiline",p,c,w])
var failures=0
func check(ok,why):
 if not ok:
  failures+=1
  printerr("MINIMAP PREFILTER: "+why)
  quit(1)
  assert(ok,why)
func open(path):
 return JSON.parse_string(FileAccess.get_file_as_string(path))
func restore_sight(g,packet):
 var p=packet.duplicate(true)
 Intake.prepare(p)
 g.vis.show_fog(p.sight,p.light,p.veil)
 g.units=p.rows;g.state=p;g.deck.update_data()
 return p
func chart(g):
 var out=Ink.new();g.deck.h=out
 g.deck.tactical_map()
 return out
func legacy_chart(g):
 var clear=g.vis.minimap_all_visible
 g.vis.minimap_all_visible=false
 var result=chart(g)
 g.vis.minimap_all_visible=clear
 return result
func sample(image,x,y):
 var n=float(image.get_width())
 var p=Vector2((x/131.+y/69.)*.5,(-x/131.+y/69.)*.5)*n-Vector2.ONE*.5
 p=p.clamp(Vector2.ZERO,Vector2.ONE*(n-1.))
 var i=int(p.x);var j=int(p.y);var ii=mini(i+1,int(n)-1);var jj=mini(j+1,int(n)-1)
 var q=image.get_pixel(i,j).lerp(image.get_pixel(ii,j),p.x-i).lerp(image.get_pixel(i,jj).lerp(image.get_pixel(ii,jj),p.x-i),p.y-j)
 return Vector3(q.r,q.g,q.b)
func error(a,b):
 var q=(a-b).abs()
 return (q.x+q.y+q.z)*255./3.
func quality(source,filtered):
 # Exact map inverse projection at pixel centres. Stratified interior
 # pixel samples against a 4x4 area-integrated linear source reference.
 var old_error=0.;var new_error=0.;var samples=0
 for y in range(1,138,2):
  for x in range(-130,131,2):
   if absf(x+.5)/131.+absf(y+.5-69.)/69.+.5/131.+.5/69.>=1.:continue
   var reference=Vector3.ZERO
   for yy in 4:
    for xx in 4:reference+=sample(source,x+(xx+.5)/4.,y+(yy+.5)/4.)
   reference/=16.
   old_error+=error(reference,sample(source,x+.5,y+.5))
   new_error+=error(reference,sample(filtered,x+.5,y+.5))
   samples+=1
 return [old_error/samples,new_error/samples,samples]
func check_texture_transition(g,_p):
 check(not g.vis.minimap_all_visible and g.vis.minimap_prefilter()==null,"partial/unknown used filtered texture")
 for mode in [0,1,2]:
  g.deck.mode=mode
  var out=chart(g);var old=legacy_chart(g)
  check(out.geometry==old.geometry and out.textures==old.textures,"fogged chart changed from legacy")
  check(out.textures.size()==2 and out.textures[0][0]=="source" and out.textures[0][1]==g.vis.mini.get_instance_id() and out.textures[1][1]==g.vis.shade.get_instance_id(),"fogged chart did not use exact original two textures")
func run_case(full,partial,label,dense=false):
 var g=Game.new();g.page="game";g.session=full.init
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var n=int(full.init.n);g.vis=Art.new(n)
 for p in full.init.players:g.vis.palette.append(Color(g.db.colors[int(p.color)]))
 var raw=Marshalls.base64_to_raw(full.init.terrain);var relief=PackedByteArray();g.vis.hills(raw,relief)
 var base=Terrain.minimap(raw,n,Terrain.style(full.init),relief)
 Terrain.cliff_marks(base,full.init.cliffs)
 g.vis.install_minimap(base,full.init.nodes,full.init.biome=="desert");g.index_resources(full.init.nodes)
 g.deck=Deck.new(g);g.deck.x1=1000.;g.deck.top=550.;g.deck.map_layout()
 check(g.vis.minimap_prefilter()==null,"no current fog packet should fail closed")
 var full_p=restore_sight(g,full.news)
 check(g.vis.minimap_all_visible,"actual full sight and veil not recognized")
 var t=Time.get_ticks_usec()
 var filtered=g.vis.minimap_prefilter()
 var build_usec=Time.get_ticks_usec()-t
 check(filtered!=null and filtered.get_width()==mini(184,roundi(n*.87)),"native filtered texture size")
 g.vis.set_fog("","")
 check(g.vis.minimap_prefilter()==filtered,"omitted unchanged full fog lost its cache")
 var source=g.vis.forest.image
 var minified=Art.Forest.minified_image(source)
 check(filtered.get_image()!=null and filtered.get_image().get_data()==minified.get_data(),"native texture pixel upload differs from source filter")
 var q=quality(source,minified)
 check(q[1]<q[0],"native sampled area fidelity did not improve")
 var t0=Time.get_ticks_usec()
 for i in 1000:
  check(g.vis.minimap_prefilter()==filtered and not g.vis.forest.filter_dirty,"unchanged full chart rebuilt image")
 var cached_usec=float(Time.get_ticks_usec()-t0)/1000.
 var source_bytes=source.get_data()
 var old_filtered_bytes=minified.get_data()
 # All three existing map modes, exact marker/fog-independent geometry.
 # Dense fixture also tests all three supported HUD viewports.
 for size in ([Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)] if dense else [Vector2(1600,900)]):
  g.size=size;g.deck.layout()
  for mode in [0,1,2]:
   g.deck.mode=mode
   var old=legacy_chart(g);var out=chart(g)
   check(old.geometry==out.geometry,"marker/filter or diamond geometry changed")
   check(old.textures.size()==2 and out.textures.size()==1 and out.textures[0]==["filtered",filtered.get_instance_id(),Rect2(Vector2.ZERO,Vector2.ONE*n),false],"filtered chart bounds changed")
   check(g.deck.mini_click(g.deck.map_point(Vector2.ONE*n*.5)).distance_to(Vector2.ONE*n*.5)<.001,"camera/navigation projection changed")
 var distinct_centers=0;var total_markers=0
 var chart_old_median=0.;var chart_new_median=0.
 g.deck.mode=0;chart(g)
 if dense:
  # Descriptive paired native CPU draw-record timing, not GPU/FPS.
  # Both paths reuse identical cached 2,247 marker rows.
  var old_times=PackedFloat64Array();var new_times=PackedFloat64Array()
  for i in 60:
   for style in ([0,1] if i%2==0 else [1,0]):
    var tick=Time.get_ticks_usec()
    if style==0:
     legacy_chart(g);old_times.append(Time.get_ticks_usec()-tick)
    else:
     chart(g);new_times.append(Time.get_ticks_usec()-tick)
  old_times.sort();new_times.sort()
  chart_old_median=old_times[30];chart_new_median=new_times[30]
 var centers={}
 for batch in g.deck.marker_batches:
  for i in range(0,batch.lines.size(),2):
   centers[(batch.lines[i]+batch.lines[i+1])*.5]=true
   total_markers+=1
 distinct_centers=centers.size()
 check(total_markers==g.units.size(),"ordinary civilian marker count changed")
 # Actual observed tree change/restoration; source renderer remains intact,
 # filtered image lazily rebuilt only on the next eligible request.
 var changed_trees=full.init.nodes.filter(func(r):return r[5]==1).slice(0,12).map(func(r):return r[0])
 g.vis.forest.update({"lost":changed_trees})
 check(g.vis.forest.filter_dirty and g.vis.forest.image.get_data()!=source_bytes,"observed tree change not invalidated")
 var rebuilt=g.vis.minimap_prefilter()
 check(rebuilt!=filtered and not g.vis.forest.filter_dirty,"dirty cache did not publish a replacement")
 filtered=rebuilt
 check(filtered.get_image().get_data()!=old_filtered_bytes and filtered.get_image().get_data()==Art.Forest.minified_image(g.vis.forest.image).get_data(),"filtered change not reflected")
 g.vis.forest.update({"lost":changed_trees})
 check(not g.vis.forest.filter_dirty,"unchanged forest update unnecessarily invalidated cache")
 g.vis.forest.update({"lost":[],"correction":{"restored":changed_trees}})
 check(g.vis.forest.filter_dirty and g.vis.forest.image.get_data()==source_bytes,"actual replay restoration changed original terrain")
 var restored=g.vis.minimap_prefilter()
 check(restored!=filtered and restored.get_image().get_data()==old_filtered_bytes,"restored cache differs")
 filtered=restored
 # Paired genuine initial partial snapshot, same map bytes. Dense fixture
 # additionally uses a controlled partial veil to verify 2,247 marker
 # rows without claiming an actual differently authored normal match.
 var partial_p
 if partial:
  partial_p=restore_sight(g,partial.news)
 else:
  var sight=Image.create_empty(n,n,false,Image.FORMAT_L8);sight.fill(Color.WHITE)
  sight.set_pixel(0,0,Color.BLACK)
  var veil=Image.create_empty(n,n,false,Image.FORMAT_LA8);veil.set_pixel(0,0,Color(0,0,0,222./255.))
  var light=sight.duplicate();light.generate_mipmaps()
  g.vis.show_fog(sight,light,veil);g.deck.update_data()
 check_texture_transition(g,partial_p)
 # While fogged, observed source changes invalidate the optional cache but
 # never rebuild or draw it. A later full reveal may rebuild from the
 # same received source state; no hidden texels are sampled by this path.
 g.vis.forest.update({"lost":changed_trees})
 check(g.vis.forest.filter_dirty and g.vis.minimap_prefilter()==null and g.vis.forest.filtered==filtered,"fogged source change rebuilt optional cache")
 check_texture_transition(g,partial_p)
 g.vis.set_fog("","")
 check(g.vis.minimap_prefilter()==null,"unchanged omitted fog should not reveal")
 g.vis.set_fog(full.news.fog,full.news.shade)
 var after_fog=g.vis.minimap_prefilter()
 check(after_fog!=null and after_fog!=filtered and after_fog.get_image().get_data()==Art.Forest.minified_image(g.vis.forest.image).get_data(),"later full reveal failed to refresh changed source")
 g.vis.forest.update({"lost":[],"correction":{"restored":changed_trees}})
 filtered=g.vis.minimap_prefilter()
 check(filtered.get_image().get_data()==old_filtered_bytes,"later observed replay restoration differs")
 # Any inconsistent format/dimension or single non-visible/opaque cell
 # fails closed, even when four corners and center otherwise look clear.
 var almost=full_p.sight.duplicate();almost.set_pixel(n/3,n/3,Color8(254,254,254))
 g.vis.classify_minimap_visibility(almost,full_p.veil)
 check(not g.vis.minimap_all_visible,"one unknown sight cell leaked")
 var veil=full_p.veil.duplicate();veil.set_pixel(n/3,n/3,Color(0,0,0,1./255.))
 g.vis.classify_minimap_visibility(full_p.sight,veil)
 check(not g.vis.minimap_all_visible,"one non-transparent alpha leaked")
 g.vis.classify_minimap_visibility(null,full_p.veil)
 check(not g.vis.minimap_all_visible,"missing sight leaked")
 g.vis.classify_minimap_visibility(full_p.sight,Image.create_empty(n,n,false,Image.FORMAT_RGBA8))
 check(not g.vis.minimap_all_visible,"unknown veil format leaked")
 # Older set_fog path and a later fully revealed frame reuse the cache;
 # resize/reset immediately revoke eligibility even for the same edge.
 g.vis.set_fog(full.news.fog,full.news.shade)
 check(g.vis.minimap_all_visible and g.vis.minimap_prefilter()==filtered,"legacy full-fog path failed")
 if partial:
  g.vis.set_fog(partial.news.fog,partial.news.shade)
  check_texture_transition(g,partial_p)
 var actual_marker_scale=g.deck.marker_scale()
 g.vis.set_fog(full.news.fog,full.news.shade)
 g.vis.reset();check(g.vis.minimap_prefilter()==null,"same-size reset reused revealed chart")
 g.vis.set_fog(full.news.fog,full.news.shade)
 check(g.vis.minimap_prefilter()==null,"late full packet after reset reused old forest")
 var next=Terrain.minimap(raw,n,Terrain.style(full.init),relief)
 Terrain.cliff_marks(next,full.init.cliffs)
 g.vis.install_minimap(next,full.init.nodes,full.init.biome=="desert")
 check(g.vis.minimap_prefilter()==null,"installed new forest revealed before its packet")
 g.vis.set_fog(full.news.fog,full.news.shade)
 check(g.vis.minimap_prefilter()!=null and g.vis.minimap_prefilter()!=filtered,"same-size new map did not get its own cache")
 g.vis.resize_map(n+8);check(g.vis.minimap_prefilter()==null,"resize retained revealed chart")
 var out=OS.get_environment("AON_MINIMAP_PREFILTER_RECORD")
 if not out.is_empty():
  source.save_png(out.path_join(label+"-source.png"))
  minified.save_png(out.path_join(label+"-filtered.png"))
 print(JSON.stringify({"case":label,"edge":n,"seats":full.init.players.size(),"unitRows":full.news.units.size(),"nodes":full.init.nodes.size(),"samples":q[2],"oldAreaMAE":q[0],"filteredAreaMAE":q[1],"buildUsec":build_usec,"cachedLookupUsec":cached_usec,"filterEdge":minified.get_width(),"markerScale":actual_marker_scale,"totalMarkers":total_markers,"distinctMarkerCenters":distinct_centers,"oldChartMedianUsec":chart_old_median,"newChartMedianUsec":chart_new_median}))
 g.vis.scene.free()
 for node in [g.camera,g.world,g.hud,g.chart,g.dash,g.lens,g.ui]:node.free()
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.free()
func _initialize():call_deferred("run")
func run():
 var dir=OS.get_environment("AON_MINIMAP_PAIRED_DIR")
 for size in ["small","medium","large","huge","vast","colossal"]:
  var pair=open(dir.path_join(size+".json"))
  run_case(pair.full,pair.partial,size)
 var dense=open(OS.get_environment("AON_MINIMAP_DENSE_FILE"))
 check(dense.news.units.filter(func(u):return u[1]=="worker").size()==2000,"dense actual worker fixture")
 run_case(dense,null,"dense",true)
 if not failures:print("Pass: six actual map sizes + dense 12-seat native area sampling, fully revealed only, exact legacy fog fallback, unchanged chart markers/navigation, observed forest/replay and cache lifecycle")
 quit(int(failures>0))
