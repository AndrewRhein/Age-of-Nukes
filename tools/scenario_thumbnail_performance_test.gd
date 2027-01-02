extends SceneTree
# Actual native batch-result control timing, exact old changed-raster
# loop with the unchanged production palette/marker helpers.
const Preview=preload("res://scenario_preview_image.gd")
const Ground=preload("res://terrain.gd")
const BatchPanel=preload("res://scenario_batch.gd")
class Reference:
 static func render(raw:PackedByteArray,edge:int,packet:Dictionary,doc:Dictionary,palette:Array=[],prior:Dictionary={}):
  var appearance=Ground.surface_mask(packet,edge)
  var img=Preview.terrain(raw,edge,appearance)
  if img==null:return {}
  var compared=int(prior.get("edge",0))==edge and prior.get("raw") is PackedByteArray and prior.raw.size()==raw.size()
  var changed_tiles=0;var surface_changes=0;var delta={}
  if compared:
   var changed=PackedByteArray();changed.resize(Preview.EDGE*Preview.EDGE)
   var old_appearance=Ground.surface_mask(prior.get("packet",{}),edge)
   var has_surface=appearance.size()==raw.size();var had_surface=old_appearance.size()==raw.size()
   for i in raw.size():
    var terrain_changed=raw[i]!=prior.raw[i]
    var surface_changed=(appearance[i] if has_surface else 0)!=(old_appearance[i] if had_surface else 0)
    if terrain_changed:changed_tiles+=1
    if surface_changed:surface_changes+=1
    if terrain_changed or surface_changed:
     var p=Preview.project(i%edge+.5,i/edge+.5,edge);changed[p.x+p.y*Preview.EDGE]=1
   # Outline altered terrain, with a subtle sparse tint for large fills, so
   # the underlying real land/water classes remain legible.
   for y in Preview.EDGE:
    for x in Preview.EDGE:
     var j=x+y*Preview.EDGE
     if not changed[j]:continue
     var boundary=x==0 or y==0 or x==Preview.EDGE-1 or y==Preview.EDGE-1 or not changed[j-1] or not changed[j+1] or not changed[j-Preview.EDGE] or not changed[j+Preview.EDGE]
     if boundary or (x+y)%4==0:img.set_pixel(x,y,img.get_pixel(x,y).lerp(Preview.GOLD,.76 if boundary else .36))
   var old_doc=prior.get("document",{});var old_packet=prior.get("packet",{})
   var resource=Preview.changed_anchors(old_doc,doc,"resources",true)
   resource.merge(Preview.changed_anchors(old_doc,doc,"removals",true),true)
   var sites=Preview.changed_anchors(old_doc,doc,"sites");var units=Preview.changed_anchors(old_doc,doc,"units");var berths=Preview.changed_anchors(old_doc,doc,"berths")
   Preview.highlight_locations(old_packet,edge,resource,sites,units,berths,delta)
   Preview.highlight_locations(packet,edge,resource,sites,units,berths,delta)
   var old_bases=Preview.rows(old_packet,"bases",12);var new_bases=Preview.rows(packet,"bases",12)
   for i in maxi(old_bases.size(),new_bases.size()):
    var a=Preview.point(old_bases[i],0,edge) if i<old_bases.size() else Vector2i(-1,-1)
    var b=Preview.point(new_bases[i],0,edge) if i<new_bases.size() else Vector2i(-1,-1)
    if a!=b:
     if Preview.inside(a):delta[a]=8
     if Preview.inside(b):delta[b]=8
  var counts={"nodes":0,"oil":0,"sites":0,"units":0,"berths":0,"starts":0}
  # V5 named rectangles are direct canonical preview data, not guessed
  # object positions or private live dwell progress.
  if doc.get("version",0)>=5 and packet.get("authoredRegions") is Array:
   counts.regions=0
   for region in Preview.rows(packet,"authoredRegions",16):
    if not region is Dictionary or not Preview.numeric(region.get("x")) or not Preview.numeric(region.get("y")) or not Preview.numeric(region.get("width")) or not Preview.numeric(region.get("height")):continue
    var a=Preview.project(region.x,region.y,edge);var b=Preview.project(region.x+region.width-1,region.y+region.height-1,edge)
    if not Preview.inside(a) or not Preview.inside(b) or b.x<a.x or b.y<a.y:continue
    var color=Color("b5a1e8")
    for x in range(a.x,b.x+1):Preview.pixel(img,Vector2i(x,a.y),color);Preview.pixel(img,Vector2i(x,b.y),color)
    for y in range(a.y,b.y+1):Preview.pixel(img,Vector2i(a.x,y),color);Preview.pixel(img,Vector2i(b.x,y),color)
    counts.regions+=1
  for row in Preview.rows(packet,"nodes",Preview.MAX_NODES):
   if not row is Array or row.size()<3 or not Preview.numeric(row[2]) or int(row[2])<0 or int(row[2])>=Preview.RESOURCE_COLORS.size():continue
   var p=Preview.point(row,0,edge,.5)
   if Preview.inside(p):Preview.pixel(img,p,Preview.RESOURCE_COLORS[int(row[2])]);counts.nodes+=1
  for row in Preview.rows(packet,"oilFields",Preview.MAX_NODES):
   var p=Preview.point(row,0,edge,.5)
   if Preview.inside(p):Preview.diamond(img,p,2,Preview.RESOURCE_COLORS[3]);counts.oil+=1
  for row in Preview.rows(packet,"authoredSites",Preview.MAX_OBJECTS):
   var p=Preview.point(row,4,edge)
   if Preview.inside(p):Preview.square(img,p,2,Preview.INK);Preview.square(img,p,1,Preview.owner_color(row[0],doc,palette));counts.sites+=1
  for row in Preview.rows(packet,"authoredUnits",Preview.MAX_OBJECTS):
   var p=Preview.point(row,4,edge)
   if Preview.inside(p):Preview.disc(img,p,2,Preview.INK);Preview.disc(img,p,1,Preview.owner_color(row[0],doc,palette));counts.units+=1
  for row in Preview.rows(packet,"authoredBerths",Preview.MAX_OBJECTS):
   var p=Preview.point(row,5,edge)
   if Preview.inside(p):Preview.diamond(img,p,4,Preview.INK,true);Preview.diamond(img,p,3,Preview.READY,true);counts.berths+=1
  var bases=Preview.rows(packet,"bases",12)
  for i in bases.size():
   var p=Preview.point(bases[i],0,edge)
   if Preview.inside(p):Preview.start_mark(img,p,i+1,Preview.owner_color(i,doc,palette));counts.starts+=1
  for p in delta:Preview.ring(img,p,int(delta[p]),Preview.GOLD)
  var result={"image":img,"counts":counts,"compared":compared,"terrainChanges":changed_tiles,"markerChanges":delta.size()}
  if int(doc.get("version",1))>=6 or int(prior.get("document",{}).get("version",1))>=6:result.surfaceChanges=surface_changes
  return result
class ReferenceBatch extends BatchPanel:
 func show_result(local_revision:int,hash_value:String,result:Dictionary,raw:PackedByteArray,edge:int,count:int,packet:Dictionary={},palette:Array=[]):
  if local_revision!=revision or pending!=revision:return false
  if edge<1 or edge>512 or raw.size()!=edge*edge or hash_value.length()!=64:return false
  pending=-1;accepted=revision
  preview_data=Reference.render(raw,edge,packet,result,palette,base_preview)
  if preview_data.is_empty():return false
  image_view.texture=ImageTexture.create_from_image(preview_data.image)
  legend.text="Rings: starts · dots: resources · squares: sites · circles: units · diamonds: ready berths"+("\nGold: %d changed terrain tiles, %d changed/removed marker locations."%[preview_data.terrainChanges,preview_data.markerChanges] if preview_data.compared else "\nNo comparable base raster; current result only.")
  if preview_data.has("surfaceChanges"):legend.text+="\n%d appearance tiles changed (visual only)."%int(preview_data.surfaceChanges)
  result_summary.text="%s • %d × %d tiles\n%d players · %d terrain runs · %d resource additions\n%d sites · %d units · %d berths\nNew SHA: %s"%[str(result.name).left(72),edge,edge,result.seats.size(),result.terrain.size(),result.resources.size(),result.get("sites",[]).size(),result.get("units",[]).size(),result.get("berths",[]).size(),hash_value.left(16)]
  preview_button.disabled=false;apply_button.disabled=false
  set_notice("%d operations validated against the actual world. Apply to replace the draft as one undoable step."%count,GOOD)
  return true
func _initialize():call_deferred("run")
func summary(t:Array):
 t.sort();return "%.3f/%.3f"%[t[t.size()/2]/1000.,t[int(t.size()*.95)]/1000.]
func same(a,b):
 if a.image.get_data()!=b.image.get_data():return false
 var x=a.duplicate();var y=b.duplicate();x.erase("image");y.erase("image");return x==y
# Independent former loop also covers direct render fallback behavior.
func controls(f):
 var d=f.scenario;var p=f.preview;var n=int(p.n);var raw=Marshalls.base64_to_raw(p.preview)
 var palette=["ee8800",[.77,.12,.96],[],null]
 var failures=0
 var zero=PackedByteArray();zero.resize(n*n)
 var snow=zero.duplicate();snow[0]=4;snow[n*n-1]=1
 var invalid=zero.duplicate();invalid[0]=255
 var packets=[p.duplicate(true),p.duplicate(true),p.duplicate(true),p.duplicate(true),p.duplicate(true)]
 packets[0].erase("surfaceMask");packets[1].surfaceMask=Marshalls.raw_to_base64(zero);packets[2].surfaceMask=Marshalls.raw_to_base64(snow);packets[3].surfaceMask=Marshalls.raw_to_base64(invalid);packets[4].surfaceMask=12
 var different=raw.duplicate();different[0]=0 if raw[0]!=0 else 255;different[n*n-1]=0 if raw[n*n-1]!=0 else 255
 for i in packets.size():
  for j in packets.size():
   for prior_raw in [raw.duplicate(),different,PackedByteArray()]:
    var prior={"edge":n,"raw":prior_raw,"packet":packets[j],"document":d}
    var old=Reference.render(raw,n,packets[i],d,palette,prior)
    if not same(old,Preview.render(raw,n,packets[i],d,palette,prior)):
     failures+=1;printerr("Raster fallback mismatch "+str([i,j,prior_raw.size()]))
 for prior in [{},{"edge":n+1,"raw":raw,"packet":p,"document":d},{"edge":n,"raw":[],"packet":p,"document":d}]:
  if not same(Reference.render(raw,n,p,d,palette,prior),Preview.render(raw,n,p,d,palette,prior)):
   failures+=1;printerr("Incompatible prior mismatch")
 for bad_raw in [PackedByteArray(),PackedByteArray([128])]:
  if not Reference.render(bad_raw,n,p,d).is_empty() or not Preview.render(bad_raw,n,p,d).is_empty():
   failures+=1;printerr("Invalid current raster accepted")
 return failures
func run():
 var cases=JSON.parse_string(FileAccess.get_file_as_string(OS.get_environment("AON_SCENARIO_THUMBNAIL_FIXTURE")))
 if not cases is Dictionary or not cases.has("largeMeta") or not cases.has("largeDense"):
  printerr("Generate a real fixture with node tools/scenario_thumbnail_fixture.mjs");quit(1);return
 var failures=controls(cases.smallMeta.before)
 var bench=OS.get_environment("AON_SCENARIO_THUMBNAIL_BENCH")=="1"
 for name in cases:
  var f=cases[name].after;var before=cases[name].before;var p=f.preview;var d=f.scenario;var n=int(p.n);var raw=Marshalls.base64_to_raw(p.preview)
  var colors=["ff9900","0088ff","ffd700","32cd32","f08080","ffffff","00ff99","778899","ff00ff","dadada","42e3bb","ccbbee"]
  var prior={"edge":int(before.preview.n),"raw":Marshalls.base64_to_raw(before.preview.preview),"packet":before.preview,"document":before.scenario}
  var panels=[];var times=[[],[]]
  for script in [ReferenceBatch,BatchPanel]:
   var panel=script.new();root.add_child(panel);panel.setup(f.hash,int(d.version),prior);panels.append(panel)
  var original_doc=JSON.stringify(d);var original_packet=JSON.stringify(p);var original_prior=JSON.stringify(prior)
  for panel in panels:
   if panel.show_result(panel.revision-1,f.hash,d,raw,n,1,p,colors):failures+=1
  for i in (21 if bench else 2):
   for j in 2:
    var id=(i+j)%2
    var panel=panels[id];panel.pending=panel.revision
    var start=Time.get_ticks_usec();var ok=panel.show_result(panel.revision,f.hash,d,raw,n,1,p,colors);var dt=Time.get_ticks_usec()-start
    if not ok:failures+=1
    if i>0:times[id].append(dt)
   for id in [1]:
    if not same(panels[0].preview_data,panels[id].preview_data) or panels[0].legend.text!=panels[id].legend.text or panels[0].result_summary.text!=panels[id].result_summary.text:failures+=1;printerr("mismatch "+name)
  if bench:print(name," changes=",panels[0].preview_data.terrainChanges,"/",panels[0].preview_data.get("surfaceChanges",0),"/",panels[0].preview_data.markerChanges," old ",summary(times[0])," exact candidate ",summary(times[1]),"ms p50/p95")
  if JSON.stringify(d)!=original_doc or JSON.stringify(p)!=original_packet or JSON.stringify(prior)!=original_prior:
   failures+=1;printerr("Preview mutated input "+name)
  for panel in panels:panel.free()
 if not failures:print("Pass: actual native batch thumbnail exact old raster delta loop, byte-identical markers/labels, current/prior surface masks, stale result and raster fallback, immutable inputs")
 quit(int(failures>0))
