extends RefCounted
# A bounded, declarative authoring model. Only the match service validates
# whether a draft is playable; the editor never executes content from a file.
const FORMAT="age-of-nukes-scenario"
const VERSION=1
const MAX_BYTES=524288
const MAX_CELLS=65536
const MAX_RUNS=16384
const MAX_RESOURCES=2048
const HISTORY_LIMIT=32
const HISTORY_POINTS=131072
const TERRAIN=["land","water","deep-water"]
const RESOURCES=["food","timber","steel"]
const MAP_KEYS=["sapphire-coast","pine-inlet","sunset-basin","great-desert","desert-oasis","dune-sea","islands","team-islands","four-lakes","ring-basin","crossroads","heartland","river-valley","alpine-pass"]
const SIZE_KEYS=["small","medium","large","huge","vast","colossal"]
const BUILTINS=["france","united-states","germany","united-kingdom","russia","israel","iran","china","japan"]
const POPS=[75,100,150,200,250,300,400,500,750,1000,1500,2000]
const MINUTES=[15,30,45,60,90]
const VICTORIES=["conquest","hq","time","prosperity"]
var config={}
var terrain={}
var resources={}
var n=0
var revision=0
var past=[]
var future=[]
var stroke={}
var painting=false
var dirty_points={}
var edit_mask=PackedByteArray()
var resource_mask=PackedByteArray()
var blocked_points={}
var error=""

static func default_seat(i):
 return {"civ":"builtin:france" if i%2==0 else "builtin:united-states","team":0,"color":i,"bot":i>0,"stock":null,"era":null}
static func blank():
 return {"format":FORMAT,"version":VERSION,"name":"New scenario","template":{"map":MAP_KEYS[0],"size":SIZE_KEYS[0],"seed":0},"rules":{"level":1,"resources":1,"era":0,"pop":200,"victory":"conquest","minutes":30,"reveal":0,"speed":1},"seats":[default_seat(0),default_seat(1)],"terrain":[],"resources":[]}
func _init():
 load_canonical(blank(),0)

# Called only after a valid match-service response, or for the known blank
# template above. Coordinate keys don't depend on a template's raster size.
func load_canonical(data,edge):
 config=data.duplicate(true)
 var runs=config.get("terrain",[])
 var adds=config.get("resources",[])
 config.erase("terrain")
 config.erase("resources")
 terrain.clear();resources.clear();dirty_points.clear();edit_mask.clear();resource_mask.clear();blocked_points.clear()
 for row in runs:
  for x in range(int(row[0]),int(row[0])+int(row[2])):terrain[Vector2i(x,int(row[1]))]=str(row[3])
 for row in adds:resources[Vector2i(int(row[0]),int(row[1]))]=[str(row[2]),int(row[3])]
 n=int(edge)
 past.clear();future.clear();stroke.clear()
 painting=false;error="";revision+=1
func in_bounds(p):return p.x>=0 and p.y>=0 and p.x<n and p.y<n
func set_masks(terrain_mask,neutral_mask):
 edit_mask=terrain_mask.duplicate();resource_mask=neutral_mask.duplicate()
func paint_allowed(p,brush):
 if not in_bounds(p):return false
 if brush=="erase":return true
 var j=p.x+p.y*n
 if brush in TERRAIN:return not resources.has(p) and (edit_mask.size()!=n*n or bool(edit_mask[j]))
 if brush in RESOURCES:
  if terrain.has(p) and terrain[p]!="land":return false
  return resources.has(p) or resource_mask.size()!=n*n or bool(resource_mask[j])
 return false
func ordered(a,b):return a.y<b.y or a.y==b.y and a.x<b.x
func serialized():
 var result=config.duplicate(true)
 var keys=terrain.keys()
 keys.sort_custom(ordered)
 var runs=[]
 for p in keys:
  var brush=terrain[p]
  if not runs.is_empty() and int(runs.back()[1])==p.y and int(runs.back()[0])+int(runs.back()[2])==p.x and runs.back()[3]==brush:runs.back()[2]+=1
  else:runs.append([p.x,p.y,1,brush])
 var nodes=[]
 keys=resources.keys();keys.sort_custom(ordered)
 for p in keys:nodes.append([p.x,p.y,resources[p][0],resources[p][1]])
 result.terrain=runs
 result.resources=nodes
 return result
func config_change(new_config):
 if painting:finish_stroke()
 if new_config==config:return false
 var before=config.duplicate(true)
 config=new_config.duplicate(true)
 add_history({"kind":"config","before":before,"after":config.duplicate(true),"weight":1})
 return true
func add_history(record):
 past.append(record);future.clear();revision+=1
 var points=0
 for r in past:points+=int(r.weight)
 while past.size()>HISTORY_LIMIT or points>HISTORY_POINTS and past.size()>1:points-=int(past.pop_front().weight)
func mark_point(p):
 if not stroke.has(p):stroke[p]=[terrain.get(p),resources.get(p)]
 dirty_points[p]=true
func begin_stroke():
 if painting:finish_stroke()
 stroke.clear();blocked_points.clear();error="";painting=true
func stamp(p,brush,diameter=1,stock=1000):
 if not painting or not error.is_empty():return
 var radius=clampi(int(diameter)/2,0,5)
 for y in range(p.y-radius,p.y+radius+1):
  for x in range(p.x-radius,p.x+radius+1):
   var at=Vector2i(x,y)
   if not in_bounds(at):continue
   if not paint_allowed(at,brush):blocked_points[at]=true;continue
   if brush=="erase":
    if not terrain.has(at) and not resources.has(at):continue
    mark_point(at);terrain.erase(at);resources.erase(at)
   elif brush in TERRAIN:
    if terrain.get(at)==brush:continue
    if not terrain.has(at) and terrain.size()>=MAX_CELLS:error="Terrain edit limit: 65,536 cells. Stroke canceled.";return
    mark_point(at);terrain[at]=brush
   elif brush in RESOURCES:
    var value=[brush,clampi(int(stock),1,20000)]
    if resources.get(at)==value:continue
    if not resources.has(at) and resources.size()>=MAX_RESOURCES:error="Resource limit: 2,048 additions. Stroke canceled.";return
    mark_point(at);resources[at]=value
# Integer Bresenham interpolation keeps a fast drag continuous.
func line(a,b,brush,diameter=1,stock=1000):
 var p=a
 var dx=absi(b.x-a.x);var dy=-absi(b.y-a.y)
 var sx=1 if a.x<b.x else -1;var sy=1 if a.y<b.y else -1
 var e=dx+dy
 while true:
  stamp(p,brush,diameter,stock)
  if p==b or not error.is_empty():break
  var f=2*e
  if f>=dy:e+=dy;p.x+=sx
  if f<=dx:e+=dx;p.y+=sy
func put_pair(p,pair):
 dirty_points[p]=true
 if pair[0]==null:terrain.erase(p)
 else:terrain[p]=pair[0]
 if pair[1]==null:resources.erase(p)
 else:resources[p]=pair[1]
func abort_stroke():
 for p in stroke:put_pair(p,stroke[p])
 painting=false;stroke.clear()
func finish_stroke():
 if not painting:return false
 if error.is_empty() and serialized().terrain.size()>MAX_RUNS:error="Terrain run limit: 16,384. Stroke canceled."
 if not error.is_empty():abort_stroke();return false
 var changes={}
 for p in stroke:
  var old=stroke[p]
  var now=[terrain.get(p),resources.get(p)]
  if old!=now:changes[p]=[old,now]
 painting=false;stroke.clear()
 if changes.is_empty():return false
 add_history({"kind":"tiles","changes":changes,"weight":changes.size()})
 return true
func apply_record(record,redo):
 if record.kind=="config":config=record.after.duplicate(true) if redo else record.before.duplicate(true)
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
 for p in terrain.keys():mark_point(p);terrain.erase(p)
 for p in resources.keys():mark_point(p);resources.erase(p)
 return finish_stroke()
func effective(p,raw):
 if terrain.has(p):return terrain[p]
 if raw.size()!=n*n:return ""
 var byte=int(raw[p.x+p.y*n])
 return "land" if byte>=128 else "deep-water" if byte<=98 else "water"
# Fill only one connected terrain class, atomically, bounded even on a
# very large homogeneous map. Use a validated current preview for fill.
func fill(start,brush,raw):
 error="";blocked_points.clear()
 if not in_bounds(start) or not brush in TERRAIN or raw.size()!=n*n:return false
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
  if terrain.size()+additions>MAX_CELLS or q.size()>MAX_CELLS:
   error="Fill exceeds the 65,536-cell edit limit. Nothing changed; choose a smaller area.";return false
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
# File preflight is only syntactic and size-bounded. Never adopt unvalidated
# data: pass the parsed dictionary to the match service for canonicalization.
static func parse_text(raw):
 if not raw is String or raw.to_utf8_buffer().size()>MAX_BYTES:return {"ok":false,"error":"Scenario file exceeds the 512 KiB limit."}
 var json=JSON.new()
 if json.parse(raw)!=OK or not json.data is Dictionary:return {"ok":false,"error":"Invalid scenario JSON."}
 if json.data.get("format")!=FORMAT or json.data.get("version")!=VERSION:return {"ok":false,"error":"Not a supported Age of Nukes scenario v1."}
 return {"ok":true,"scenario":json.data}
