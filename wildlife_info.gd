extends RefCounted
# Read-only field information for neutral wildlife. The bridge already hides
# unseen rows; a fresh visibility check also rejects stale snapshots.
static func describe(kind:String)->Dictionary:
 match kind:
  "cave":return {"title":"Wolf cave","lines":["Neutral wildlife habitat","Can replenish wolves every 30 game seconds","Clearing reward: 175 Money"]}
  "wolf":return {"title":"Wild wolf","lines":["Neutral wildlife"]}
  "horse":return {"title":"Wild horse","lines":["Neutral wildlife"]}
  "cow":return {"title":"Wild cow","lines":["Neutral wildlife"]}
 return {}

static func nearest(rows:Array,pointer:Vector2,project:Callable,visibility:Image,zoom:float)->Dictionary:
 if visibility==null or visibility.is_empty():return {}
 var found={}
 var best=INF
 var bounds=visibility.get_size()
 for row in rows:
  if not row is Dictionary or not row.has("k") or not row.has("x") or not row.has("y"):continue
  if describe(str(row.k)).is_empty() or row.get("hp",1)<=0:continue
  var cell=Vector2i(floori(float(row.x)),floori(float(row.y)))
  if cell.x<0 or cell.y<0 or cell.x>=bounds.x or cell.y>=bounds.y:continue
  if visibility.get_pixelv(cell).r<.999:continue
  var d=pointer.distance_to(project.call(row))
  var radius=clampf((36. if row.k=="cave" else 18.)*zoom,12.,54.)
  if d<=radius and d<best:
   found=row
   best=d
 return found

# Anchor to the cursor but keep text off the command panel and screen edges.
static func layout(pointer:Vector2,viewport:Vector2,field_bottom:float,line_count:int)->Rect2:
 var w=minf(320.,viewport.x-24.)
 var h=37.+17.*line_count
 var bottom=minf(field_bottom,viewport.y)-8.
 if w<=0. or bottom-40.<h:return Rect2()
 var x=clampf(pointer.x+16.,12.,viewport.x-12.-w)
 var wanted=pointer.y+20.
 if wanted+h>bottom:wanted=pointer.y-16.-h
 var y=clampf(wanted,40.,bottom-h)
 return Rect2(x,y,w,h)
