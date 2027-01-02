extends RefCounted
# A bounded, declarative authoring model. Only the match service validates
# whether a draft is playable; the editor never executes content from a file.
const Shapes=preload("res://scenario_shapes.gd")
const FORMAT="age-of-nukes-scenario"
const VERSION=1
const VERSION2=2
const VERSION3=3
const VERSION4=4
const VERSION5=5
const VERSION6=6
const VERSION7=7
const MAX_BYTES=524288
const MAX_CELLS=65536
const MAX_RUNS=16384
const MAX_RESOURCES=2048
const MAX_REMOVALS=4096
const MAX_SITES=1024
const MAX_UNITS=4096
const MAX_BERTHS=1024
const HISTORY_LIMIT=32
const HISTORY_POINTS=131072
const TERRAIN=["land","water","deep-water"]
const SURFACES=["grass","dead_grass","desert","snow"]
const SURFACE_BRUSHES=["surface-grass","surface-dead_grass","surface-desert","surface-snow","erase-surface"]
const RESOURCES=["food","timber","steel"]
const V2_RESOURCES=["food","timber","steel","oil"]
const CIVILIAN_SITES=["home","flats","office","farm","field","lumber","mine","market","townCenter","university","oil","refinery","hospital","road","bridge","port"]
const CIVILIAN_UNITS=["worker","trade","fishing","cargo"]
const MAP_KEYS=["sapphire-coast","pine-inlet","sunset-basin","great-desert","desert-oasis","dune-sea","islands","team-islands","four-lakes","ring-basin","crossroads","heartland","river-valley","alpine-pass"]
const SIZE_KEYS=["small","medium","large","huge","vast","colossal"]
const BUILTINS=["france","united-states","germany","united-kingdom","russia","israel","iran","china","japan"]
const POPS=[75,100,150,200,250,300,400,500,750,1000,1500,2000]
const MINUTES=[15,30,45,60,90]
const VICTORIES=["conquest","hq","time","prosperity"]
var config={}
var terrain={}
var surfaces={}
var resources={}
var removals={}
var sites={}
var units={}
var berths={}
var n=0
var revision=0
var past=[]
var future=[]
var stroke={}
var painting=false
var dirty_points={}
var edit_mask=PackedByteArray()
var resource_mask=PackedByteArray()
var removal_mask=PackedByteArray()
var blocked_points={}
var error=""

static func default_seat(i,version=VERSION):
 var seat={"civ":"builtin:france" if i%2==0 else "builtin:united-states","team":0,"color":i,"bot":i>0,"stock":null,"era":null}
 if version>=VERSION2:seat.start=null
 return seat
static func blank(version=VERSION):
 var result={"format":FORMAT,"version":version,"name":"New scenario","template":{"map":MAP_KEYS[0],"size":SIZE_KEYS[0],"seed":0},"rules":{"level":1,"resources":1,"era":0,"pop":200,"victory":"conquest","minutes":30,"reveal":0,"speed":1},"seats":[default_seat(0,version),default_seat(1,version)],"terrain":[],"resources":[]}
 if version>=VERSION2:
  result.description="";result.tags=[];result.removals=[];result.sites=[];result.units=[];result.triggers=null
  result.template.kind="generated";result.template.opening="standard";result.template.fairStarts=false
 if version>=VERSION4:result.berths=[]
 if version>=VERSION6:result.surfaces=[]
 return result
func v2():return int(config.get("version",VERSION))>=VERSION2
func v3():return int(config.get("version",VERSION))>=VERSION3
func v4():return int(config.get("version",VERSION))>=VERSION4
func v5():return int(config.get("version",VERSION))>=VERSION5
func v6():return int(config.get("version",VERSION))>=VERSION6
func v7():return int(config.get("version",VERSION))>=VERSION7
func surface_brush(brush):return v6() and brush in SURFACE_BRUSHES
func terrain_limit():return n*n if v2() else MAX_CELLS
func upgrade(version=VERSION2):
 if not int(version) in [VERSION2,VERSION3,VERSION4,VERSION5,VERSION6,VERSION7] or version<=int(config.version):return false
 var c=config.duplicate(true)
 c.version=version
 if not v2():
  c.description="";c.tags=[];c.triggers=null
  c.template.kind="generated";c.template.opening="standard";c.template.fairStarts=false
  for seat in c.seats:seat.start=null
 return config_change(c)
func _init():
 load_canonical(blank(),0)

# Called only after a valid match-service response, or for the known blank
# template above. Coordinate keys don't depend on a template's raster size.
func load_canonical(data,edge,reset_history=true):
 config=data.duplicate(true)
 # Godot JSON numbers are floats. The service has already strictly
 # validated these schema integer fields; normalize them only for exact
 # native dropdown lookups and stable seat/start indices.
 config.version=int(config.version)
 config.template.seed=int(config.template.seed)
 for key in ["level","resources","era","pop","minutes","reveal","speed"]:config.rules[key]=int(config.rules[key])
 for seat in config.seats:
  seat.team=int(seat.team);seat.color=int(seat.color)
  if seat.era!=null:seat.era=int(seat.era)
  if seat.stock!=null:seat.stock=seat.stock.map(func(v):return int(v))
  if seat.get("start")!=null:seat.start=seat.start.map(func(v):return int(v))
 var runs=config.get("terrain",[])
 var surface_runs=config.get("surfaces",[])
 var adds=config.get("resources",[])
 var removed=config.get("removals",[]);var buildings=config.get("sites",[]);var people=config.get("units",[]);var ready=config.get("berths",[])
 for key in ["terrain","resources","removals","sites","units","berths","surfaces"]:config.erase(key)
 terrain.clear();surfaces.clear();resources.clear();removals.clear();sites.clear();units.clear();berths.clear();dirty_points.clear();edit_mask.clear();resource_mask.clear();removal_mask.clear();blocked_points.clear()
 for row in runs:
  var columns=range(int(row[0]),int(row[0])+int(row[2]))
  if columns.is_empty():continue
  var y=int(row[1]);var brush=str(row[3])
  for x in columns:terrain[Vector2i(x,y)]=brush
 for row in surface_runs:
  var columns=range(int(row[0]),int(row[0])+int(row[2]))
  if columns.is_empty():continue
  var y=int(row[1]);var brush=str(row[3])
  for x in columns:surfaces[Vector2i(x,y)]=brush
 for row in adds:resources[Vector2i(int(row[0]),int(row[1]))]=[str(row[2]),int(row[3])]
 for row in removed:removals[Vector2i(int(row[0]),int(row[1]))]=str(row[2])
 for row in buildings:
  var value=[int(row[0]),str(row[1])]
  if v4() and row.size()==5 and int(row[4])!=0:value.append(int(row[4]))
  sites[Vector2i(int(row[2]),int(row[3]))]=value
 for row in people:
  var value=[int(row[0]),str(row[1])]
  if v3() and row.size()>=5 and row[4]!=null:value.append(int(row[4]))
  if int(config.version)==VERSION7 and row.size()==6 and row[1]=="worker":value.append(null);value.append(int(row[5]))
  units[Vector2i(int(row[2]),int(row[3]))]=value
 for row in ready:
  var at=Vector2i(int(row[2]),int(row[3]));var entries=berths.get(at,[])
  entries.append([int(row[0]),str(row[1])]);berths[at]=entries
 n=int(edge)
 if reset_history:past.clear();future.clear()
 stroke.clear()
 painting=false;error="";revision+=1
func in_bounds(p):return p.x>=0 and p.y>=0 and p.x<n and p.y<n
func set_masks(terrain_mask,neutral_mask,removed=PackedByteArray()):
 edit_mask=terrain_mask.duplicate();resource_mask=neutral_mask.duplicate();removal_mask=removed.duplicate()
func paint_allowed(p,brush):
 if not in_bounds(p):return false
 if brush in SURFACE_BRUSHES:return v6()
 if brush=="erase" or v2() and str(brush).begins_with("erase-"):return true
 var j=p.x+p.y*n
 if brush=="remove":return v2() and config.template.kind=="generated" and (removals.has(p) or removal_mask.size()==n*n and int(removal_mask[j]) in [1,2,3,4])
 if brush in TERRAIN:return not resources.has(p) and not sites.has(p) and not units.has(p) and (edit_mask.size()!=n*n or bool(edit_mask[j]))
 if brush in (V2_RESOURCES if v2() else RESOURCES):
  if terrain.has(p) and terrain[p]!="land" or sites.has(p) or units.has(p):return false
  return resources.has(p) or resource_mask.size()!=n*n or bool(resource_mask[j])
 return false
func ordered(a,b):return a.y<b.y or a.y==b.y and a.x<b.x
# Native integer sort avoids a GDScript comparison callback for every
# pair of tile keys. Signed y occupies the high word; offset signed x
# into the unsigned low word. This preserves y-major order across the
# entire Vector2i range, including local malformed/out-of-bounds tiles.
func ordered_tiles(layer):
 if layer.size()<64:
  var keys=layer.keys()
  keys.sort_custom(ordered)
  return keys
 var packed=PackedInt64Array()
 packed.resize(layer.size())
 var i=0
 for p in layer:
  # Defensive fallback for a malformed direct caller: do not coerce
  # fractional Vector2 keys, which the prior serializer preserved.
  if not p is Vector2i:
   var keys=layer.keys();keys.sort_custom(ordered);return keys
  packed[i]=(int(p.y)<<32)|(int(p.x)+2147483648)
  i+=1
 packed.sort()
 var keys:Array[Vector2i]=[]
 keys.resize(packed.size())
 for j in packed.size():
  var value=packed[j]
  keys[j]=Vector2i((value&0xffffffff)-2147483648,value>>32)
 return keys

func serialized():
 var result=config.duplicate(true)
 var keys=ordered_tiles(terrain)
 var runs=[]
 for p in keys:
  var brush=terrain[p]
  if not runs.is_empty() and int(runs.back()[1])==p.y and int(runs.back()[0])+int(runs.back()[2])==p.x and runs.back()[3]==brush:runs.back()[2]+=1
  else:runs.append([p.x,p.y,1,brush])
 var nodes=[]
 keys=ordered_tiles(resources)
 for p in keys:nodes.append([p.x,p.y,resources[p][0],resources[p][1]])
 result.terrain=runs
 if v6():
  var surface_runs=[]
  keys=ordered_tiles(surfaces)
  for at in keys:
   var appearance=surfaces[at]
   if not surface_runs.is_empty() and int(surface_runs.back()[1])==at.y and int(surface_runs.back()[0])+int(surface_runs.back()[2])==at.x and surface_runs.back()[3]==appearance:surface_runs.back()[2]+=1
   else:surface_runs.append([at.x,at.y,1,appearance])
  result.surfaces=surface_runs
 result.resources=nodes
 if v2():
  var removed=[];keys=ordered_tiles(removals)
  for p in keys:removed.append([p.x,p.y,removals[p]])
  result.removals=removed
  result.sites=placement_rows(sites,false,v4());result.units=placement_rows(units,v3())
  if v4():
   var ready=[]
   for p in berths:
    for value in berths[p]:ready.append([value[0],value[1],p.x,p.y])
   ready.sort_custom(func(a,b):return a[0]<b[0] or a[0]==b[0] and (a[3]<b[3] or a[3]==b[3] and (a[2]<b[2] or a[2]==b[2] and a[1]<b[1])))
   result.berths=ready
 return result
func placement_rows(layer,groups=false,rotation=false):
 var result=[]
 for p in layer:
  var row=[int(layer[p][0]),str(layer[p][1]),p.x,p.y]
  if groups:
   row.append(layer[p][2] if layer[p].size()>2 else null)
   if int(config.version)==VERSION7 and layer[p].size()==4 and layer[p][1]=="worker":row.append(int(layer[p][3]))
  if rotation:row.append(layer[p][2] if layer[p].size()>2 else 0)
  result.append(row)
 result.sort_custom(func(a,b):return a[0]<b[0] or a[0]==b[0] and (a[3]<b[3] or a[3]==b[3] and a[2]<b[2]))
 return result
func config_change(new_config):
 if painting:finish_stroke()
 if new_config==config:return false
 var before=config.duplicate(true)
 config=new_config.duplicate(true)
 add_history({"kind":"config","before":before,"after":config.duplicate(true),"weight":1})
 return true
# Authoritative whole-document edit (e.g. a validated AI batch or explicitly
# chosen template). Preserve the existing undo/redo timeline and exact formats.
func replace_document(data,edge):
 if painting:finish_stroke()
 var before=serialized()
 if before==data and n==int(edge):return false
 var old_edge=n
 load_canonical(data,edge,false)
 var after=serialized()
 var weight=1
 for key in ["terrain","resources","removals","sites","units","berths","surfaces"]:
  weight+=before.get(key,[]).size()+after.get(key,[]).size()
 add_history({"kind":"document","before":before,"after":after,"old_edge":old_edge,"new_edge":n,"weight":weight})
 return true
func add_history(record):
 past.append(record);future.clear();revision+=1
 var points=0
 for r in past:points+=int(r.weight)
 while past.size()>HISTORY_LIMIT or points>HISTORY_POINTS and past.size()>1:points-=int(past.pop_front().weight)
func point_values(p):
 var values=[terrain.get(p),resources.get(p),removals.get(p),sites.get(p),units.get(p),berths.get(p)]
 if v6():values.append(surfaces.get(p))
 return values
func mark_point(p):
 if not stroke.has(p):stroke[p]=point_values(p)
 dirty_points[p]=true
func begin_stroke():
 if painting:finish_stroke()
 stroke.clear();blocked_points.clear();error="";painting=true
func stamp(p,brush,diameter=1,stock=1000,previous=null):
 if not painting or not error.is_empty():return
 var radius=clampi(int(diameter)/2,0,5)
 for y in range(p.y-radius,p.y+radius+1):
  var lo=p.x-radius;var hi=p.x+radius+1
  # The prior completed center of this same straight brush segment has
  # already processed every tile in the overlap, in the same order.
  if previous!=null and y>=previous.y-radius and y<=previous.y+radius:
   if previous.x<p.x:lo=previous.x+radius+1
   elif previous.x>p.x:hi=previous.x-radius
   else:continue
  for x in range(lo,hi):
   var at=Vector2i(x,y)
   if not in_bounds(at):continue
   if not paint_allowed(at,brush):blocked_points[at]=true;continue
   if surface_brush(brush):
    var appearance=brush.trim_prefix("surface-")
    if brush=="erase-surface":
     if surfaces.has(at):mark_point(at);surfaces.erase(at)
    elif surfaces.get(at)!=appearance:mark_point(at);surfaces[at]=appearance
   elif brush=="erase" or str(brush).begins_with("erase-"):
    var layers=[terrain,resources,removals,sites,units,berths,surfaces]
    var which=["erase-terrain","erase-resource","erase-removal","erase-site","erase-unit","erase-berth","erase-surface"].find(brush)
    if which==3 and berths.has(at):blocked_points[at]=true;continue
    for i in layers.size():
     if (which<0 or i==which) and layers[i].has(at):mark_point(at);layers[i].erase(at)
   elif brush in TERRAIN:
    if terrain.get(at)==brush:continue
    if not terrain.has(at) and terrain.size()>=terrain_limit():error="Terrain edit limit: %d cells. Stroke canceled."%terrain_limit();return
    mark_point(at);terrain[at]=brush
   elif brush in (V2_RESOURCES if v2() else RESOURCES):
    var value=[brush,clampi(int(stock),1,20000)]
    if resources.get(at)==value:continue
    if not resources.has(at) and resources.size()>=MAX_RESOURCES:error="Resource limit: 2,048 additions. Stroke canceled.";return
    mark_point(at);resources[at]=value
   elif brush=="remove" and v2():
    if removals.has(at):continue
    if removals.size()>=MAX_REMOVALS:error="Generated-resource removal limit: 4,096. Stroke canceled.";return
    var index=int(removal_mask[at.x+at.y*n])-1
    if index<0 or index>=V2_RESOURCES.size():continue
    mark_point(at);removals[at]=V2_RESOURCES[index]
# V2 civilian assets use actual backend placement constraints. The editor
# validates the schema and avoids duplicate authored coordinates, but never
# guesses a legal shoreline, footprint, prerequisite or population cap.
func place_asset(p,kind,seat,layer):
 error="";blocked_points.clear()
 if not v2() or not in_bounds(p) or p.x<1 or p.y<1 or p.x>=n-1 or p.y>=n-1 or seat<0 or seat>=config.seats.size():error="Choose a legal interior tile and scenario seat.";return false
 var site=layer=="site"
 var target=sites if site else units
 if not kind in (CIVILIAN_SITES if site else CIVILIAN_UNITS):error="Unsupported civilian placement.";return false
 if resources.has(p) or (units.has(p) if site else sites.has(p)):error="Erase the authored item at this tile first.";return false
 if not target.has(p) and target.size()>=(MAX_SITES if site else MAX_UNITS):error="Authored placement limit reached.";return false
 begin_stroke();mark_point(p);target[p]=[int(seat),str(kind)];return finish_stroke()
# A single edit atomically adds an ordinary roster item or a generic grouped
# set from the current validated catalog. The service verifies all map rules.
func group_tiles(origin,count,spacing):
 var side=ceili(sqrt(float(count)))
 var out=[]
 for i in count:
  out.append(origin+Vector2i(i%side-(side-1)/2,i/side-(ceili(float(count)/side)-1)/2)*spacing)
 return out
func place_catalog(p,entry,seat,count,turn=0):
 error="";blocked_points.clear()
 if not v3() or seat<0 or seat>=config.seats.size() or not entry.get("available",false) or not entry.get("layer") in ["site","unit"]:error="Choose a current available roster entry.";return false
 var is_site=entry.layer=="site"
 if turn<0 or turn>3 or turn!=0 and (not v4() or not is_site or not entry.get("turnAllowed",false)):error="Choose a supported site orientation.";return false
 var grouped=not is_site and entry.get("requiresGroup",false)
 if count<1 or count>(int(entry.squadSize) if grouped else 1):error="Choose a supported member count.";return false
 var target=sites if is_site else units
 if target.size()+count>(MAX_SITES if is_site else MAX_UNITS):error="Authored placement limit reached.";return false
 var tiles=group_tiles(p,count,clampi(int(entry.get("spacing",1)),1,4))
 for at in tiles:
  if not in_bounds(at) or at.x<1 or at.y<1 or at.x>=n-1 or at.y>=n-1 or sites.has(at) or units.has(at) or resources.has(at):error="Placement overlaps an authored item or the map edge. Nothing changed.";return false
 var group=0
 if grouped:
  var used={}
  for value in units.values():
   if value[0]==seat and value.size()>2 and value[2]!=null:used[int(value[2])]=true
  for id in range(1,4097):
   if not used.has(id):group=id;break
  if not group:error="No unused group identifier.";return false
 begin_stroke()
 for at in tiles:
  mark_point(at)
  target[at]=[seat,str(entry.id),group] if grouped else [seat,str(entry.id),turn] if is_site and v4() and turn else [seat,str(entry.id)]
 return finish_stroke()
func erase_catalog(p,layer,seat):
 error="";blocked_points.clear()
 var target=sites if layer=="site" else units
 if not target.has(p) or target[p][0]!=seat:error="Choose an authored item of the selected owner.";return false
 if layer=="site" and berths.has(p):error="Erase the facility berths before erasing the site.";return false
 begin_stroke();mark_point(p);target.erase(p);return finish_stroke()
func berth_count():
 var count=0
 for entries in berths.values():count+=entries.size()
 return count
func place_berth(p,entry,seat):
 error="";blocked_points.clear()
 if not v4() or not entry.get("available",false) or entry.get("layer")!="berth" or not sites.has(p) or sites[p][0]!=seat or sites[p][1]!=entry.get("facility"):error="Choose a completed authored facility belonging to the selected owner.";return false
 var current=berths.get(p,[])
 if current.size()>=int(entry.get("capacity",0)) or berth_count()>=MAX_BERTHS:error="Facility or authored berth limit reached.";return false
 begin_stroke();mark_point(p)
 var updated=current.duplicate(true);updated.append([seat,str(entry.id)]);berths[p]=updated
 return finish_stroke()
func erase_berth(p,seat):
 error="";blocked_points.clear()
 if not v4() or not berths.has(p) or not sites.has(p) or sites[p][0]!=seat:error="Choose an authored owner facility containing a berth.";return false
 begin_stroke();mark_point(p)
 var updated=berths[p].duplicate(true);updated.pop_back()
 if updated.is_empty():berths.erase(p)
 else:berths[p]=updated
 return finish_stroke()
func place_start(p,seat,color):
 error="";blocked_points.clear()
 if not v2() or seat<0 or seat>=config.seats.size() or int(config.seats[seat].color)!=int(color):error="That player slot changed. Choose the seat again.";return false
 if p.x<18 or p.y<18 or p.x>=n-18 or p.y>=n-18:error="Starting tile must be at least 18 tiles from every map edge.";return false
 for i in config.seats.size():
  var other=config.seats[i].start
  if i!=seat and other!=null and Vector2(p).distance_to(Vector2(other[0],other[1]))<32.:error="Authored starts must be at least 32 tiles apart.";return false
 var c=config.duplicate(true);c.seats[seat].start=[p.x,p.y]
 return config_change(c)
# Integer Bresenham interpolation keeps a fast drag continuous.
func line(a,b,brush,diameter=1,stock=1000):
 var p=a
 var previous=null
 var overlap=clampi(int(diameter)/2,0,5)>=2
 var dx=absi(b.x-a.x);var dy=-absi(b.y-a.y)
 var sx=1 if a.x<b.x else -1;var sy=1 if a.y<b.y else -1
 var e=dx+dy
 while true:
  stamp(p,brush,diameter,stock,previous)
  if p==b or not error.is_empty():break
  if overlap:previous=p
  var f=2*e
  if f>=dy:e+=dy;p.x+=sx
  if f<=dx:e+=dx;p.y+=sy
func put_pair(p,pair):
 dirty_points[p]=true
 var layers=[terrain,resources,removals,sites,units,berths,surfaces]
 for i in layers.size():
  if i>=pair.size() or pair[i]==null:layers[i].erase(p)
  else:layers[i][p]=pair[i]
func abort_stroke():
 for p in stroke:put_pair(p,stroke[p])
 painting=false;stroke.clear()
func finish_stroke():
 if not painting:return false
 if error.is_empty():
  var doc=serialized()
  if doc.terrain.size()>MAX_RUNS:error="Terrain run limit: 16,384. Stroke canceled."
  elif v6() and doc.surfaces.size()>MAX_RUNS:error="Surface run limit: 16,384. Stroke canceled."
  elif v6() and JSON.stringify(doc).to_utf8_buffer().size()>MAX_BYTES:error="Scenario file limit: 512 KiB. Stroke canceled."
 if not error.is_empty():abort_stroke();return false
 var changes={}
 for p in stroke:
  var old=stroke[p]
  var now=point_values(p)
  if old!=now:changes[p]=[old,now]
 painting=false;stroke.clear()
 if changes.is_empty():return false
 add_history({"kind":"tiles","changes":changes,"weight":changes.size()})
 return true
func apply_record(record,redo):
 if record.kind=="config":config=record.after.duplicate(true) if redo else record.before.duplicate(true)
 elif record.kind=="document":load_canonical(record.after if redo else record.before,record.new_edge if redo else record.old_edge,false)
 else:
  for p in record.changes:put_pair(p,record.changes[p][1 if redo else 0])
 revision+=1;error=""
func undo():
 if painting:abort_stroke()
 if past.is_empty():return false
 var record=past.pop_back();apply_record(record,false);future.append(record);return true
func redo():
 if painting:abort_stroke()
 if future.is_empty():return false
 var record=future.pop_back();apply_record(record,true);past.append(record);return true
func clear_edits():
 begin_stroke()
 for layer in [terrain,resources,removals,sites,units,berths,surfaces]:
  for p in layer.keys():mark_point(p);layer.erase(p)
 return finish_stroke()
func effective(p,raw):
 if terrain.has(p):return terrain[p]
 if raw.size()!=n*n:return ""
 var byte=int(raw[p.x+p.y*n])
 return "land" if byte>=128 else "deep-water" if byte<=98 else "water"
# Fill only one connected terrain class, atomically, bounded even on a
# very large homogeneous map. Use a validated current preview for fill.
# An exact shape is one bounded, undoable terrain-only stroke. Geometry is
# recomputed here, never trusted from a pointer overlay. Erase does not touch
# neutral resources, placements, removal rows or any other authored layer.
func apply_shape(mode,a,b,brush,width):
 if painting:return false
 error="";blocked_points.clear()
 var shape=Shapes.geometry(mode,a,b,width,n)
 if shape.is_empty() or (brush not in TERRAIN and brush!="erase-terrain" and not surface_brush(brush)):
  error="Choose a bounded terrain shape. Nothing changed.";return false
 if not surface_brush(brush) and edit_mask.size()!=n*n:
  error="Validate the current map before drawing a shape.";return false
 begin_stroke()
 for span in shape.spans:
  for x in range(span.y,span.z+1):
   var p=Vector2i(x,span.x)
   if brush=="erase-terrain":
    if terrain.has(p):mark_point(p);terrain.erase(p)
   else:stamp(p,brush,1)
   if not error.is_empty():break
  if not error.is_empty():break
 if error.is_empty() and JSON.stringify(serialized()).to_utf8_buffer().size()>MAX_BYTES:error="Scenario file limit: 512 KiB. Shape canceled."
 return finish_stroke()
func fill(start,brush,raw):
 error="";blocked_points.clear()
 if not in_bounds(start) or (not brush in TERRAIN and not surface_brush(brush)) or raw.size()!=n*n:return false
 if surface_brush(brush):return fill_surface(start,brush)
 if not paint_allowed(start,brush):error="This terrain tile is protected by the generated map. Nothing changed.";return false
 var old=effective(start,raw)
 if old==brush:return false
 var seen=PackedByteArray();seen.resize(n*n)
 var q=PackedInt32Array([start.x+start.y*n]);seen[q[0]]=1
 var head=0;var additions=0
 while head<q.size():
  var j=int(q[head]);head+=1
  var p=Vector2i(j%n,j/n)
  if not terrain.has(p):additions+=1
  if terrain.size()+additions>terrain_limit() or q.size()>terrain_limit():
   error="Fill exceeds the %d-cell edit limit. Nothing changed; choose a smaller area."%terrain_limit();return false
  for delta in [Vector2i.LEFT,Vector2i.RIGHT,Vector2i.UP,Vector2i.DOWN]:
   var at=p+delta
   if not in_bounds(at):continue
   var i=at.x+at.y*n
   if seen[i]:continue
   seen[i]=1
   if paint_allowed(at,brush) and effective(at,raw)==old:q.append(i)
 begin_stroke()
 for j in q:stamp(Vector2i(j%n,j/n),brush)
 return finish_stroke()
# Filled connected authored appearance is independent of land/water.
# Default cells are one class, even across a shoreline; water hides latent
# appearance. The operation remains bounded and one undoable stroke.
func fill_surface(start,brush):
 var old=surfaces.get(start,"")
 var replacement="" if brush=="erase-surface" else brush.trim_prefix("surface-")
 if old==replacement:return false
 var seen=PackedByteArray();seen.resize(n*n)
 var q=PackedInt32Array([start.x+start.y*n]);seen[q[0]]=1
 var head=0
 while head<q.size():
  var j=int(q[head]);head+=1
  var point=Vector2i(j%n,j/n)
  for delta in [Vector2i.LEFT,Vector2i.RIGHT,Vector2i.UP,Vector2i.DOWN]:
   var at=point+delta
   if not in_bounds(at):continue
   var i=at.x+at.y*n
   if seen[i]:continue
   seen[i]=1
   if surfaces.get(at,"")==old:q.append(i)
 begin_stroke()
 for j in q:stamp(Vector2i(j%n,j/n),brush)
 return finish_stroke()
# File preflight is only syntactic and size-bounded. Never adopt unvalidated
# data: pass the parsed dictionary to the match service for canonicalization.
static func parse_text(raw):
 if not raw is String or raw.to_utf8_buffer().size()>MAX_BYTES:return {"ok":false,"error":"Scenario file exceeds the 512 KiB limit."}
 var json=JSON.new()
 if json.parse(raw)!=OK or not json.data is Dictionary:return {"ok":false,"error":"Invalid scenario JSON."}
 var version=json.data.get("version")
 if json.data.get("format")!=FORMAT or not (version is int or version is float) or not is_finite(version) or version!=floor(version) or not int(version) in [VERSION,VERSION2,VERSION3,VERSION4,VERSION5,VERSION6,VERSION7]:return {"ok":false,"error":"Not a supported Age of Nukes scenario v1, v2, v3, v4, v5, v6 or v7."}
 return {"ok":true,"scenario":json.data}
