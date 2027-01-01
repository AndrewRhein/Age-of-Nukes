extends RefCounted
# Read-only field information for neutral wildlife. The bridge already hides
# unseen rows; a fresh visibility check also rejects stale snapshots.
static func describe(kind:String)->Dictionary:
 match kind:
  "cave":return {"title":"Wolf cave","lines":["Neutral wildlife habitat","Read-only · current sight only"]}
  "bearDen":return {"title":"Bear den","lines":["Neutral wildlife habitat","Read-only · current sight only"]}
  "boarDen":return {"title":"Boar wallow","lines":["Neutral wildlife habitat","Read-only · current sight only"]}
  "wolf":return {"title":"Wild wolf","lines":["Neutral wildlife"]}
  "bear":return {"title":"Wild bear","lines":["Neutral wildlife"]}
  "boar":return {"title":"Wild boar","lines":["Neutral wildlife"]}
  "horse":return {"title":"Wild horse","lines":["Neutral wildlife"]}
  "cow":return {"title":"Wild cow","lines":["Neutral wildlife","Grazes near its pasture"]}
  "sheep":return {"title":"Sheep","lines":["Neutral wildlife","Grazes near its pasture"]}
 return {}

# Bears and boars wear the wolf's art, larger or smaller, and their dens the
# cave's, until they have pictures of their own.
static func is_den(kind)->bool:
 return kind in ["cave","bearDen","boarDen"]

static func art_kind(kind)->String:
 return "cave" if is_den(kind) else "wolf" if kind in ["bear","boar"] else str(kind)

static func art_scale(kind)->float:
 return {"bear":1.7,"boar":1.15,"bearDen":1.25,"boarDen":.85}.get(kind,1.)

static func visible_cell(point:Vector2,visibility:Image)->bool:
 if visibility==null or visibility.is_empty() or not point.is_finite():return false
 var cell=Vector2i(floori(point.x),floori(point.y))
 var bounds=visibility.get_size()
 return cell.x>=0 and cell.y>=0 and cell.x<bounds.x and cell.y<bounds.y and visibility.get_pixelv(cell).r>=.999

static func visible(row,visibility:Image)->bool:
 if not row is Dictionary or not row.has("k") or not (row.get("x") is int or row.get("x") is float) or not (row.get("y") is int or row.get("y") is float):return false
 var hp=row.get("hp")
 if describe(str(row.k)).is_empty() or not (hp is int or hp is float) or not is_finite(float(hp)) or hp<=0 or float(row.get("food",0))>0:return false
 return visible_cell(Vector2(float(row.x),float(row.y)),visibility)

# Wildlife IDs are local to this separate roster. They can have the same
# number as an ordinary unit ID and must never enter the command selection.
static func identity(row)->int:
 if not row is Dictionary:return 0
 var value=row.get("id",0)
 if not (value is int or value is float) or not is_finite(float(value)) or float(value)!=float(int(value)):return 0
 return maxi(0,int(value))

static func selected_row(rows:Array,selection:Dictionary,visibility:Image)->Dictionary:
 if selection.is_empty():return {}
 for row in rows:
  if identity(row)>0 and identity(row)==selection.id and str(row.get("k",""))==selection.kind and visible(row,visibility):return row
 return {}

static func nearest(rows:Array,pointer:Vector2,project:Callable,visibility:Image,zoom:float,require_identity=false)->Dictionary:
 if visibility==null or visibility.is_empty():return {}
 var found={}
 var best=INF
 for row in rows:
  if not visible(row,visibility) or require_identity and identity(row)==0:continue
  var d=pointer.distance_to(project.call(row))
  var radius=clampf((36. if is_den(row.k) else 18.)*zoom,12.,54.)
  if d<=radius and d<best:
   found=row
   best=d
 return found

# Only use health that the current visible row actually supplied.
static func health(row:Dictionary)->Dictionary:
 var hp=row.get("hp")
 var maximum=row.get("max")
 if not (hp is int or hp is float) or not (maximum is int or maximum is float):return {}
 if not is_finite(float(hp)) or not is_finite(float(maximum)) or hp<=0 or maximum<=0 or hp>maximum:return {}
 return {"current":hp,"maximum":maximum,"share":float(hp)/float(maximum)}

static func health_label(hp:Dictionary)->String:
 var current=str(int(hp.current)) if float(hp.current)==floorf(float(hp.current)) else str(hp.current)
 var maximum=str(int(hp.maximum)) if float(hp.maximum)==floorf(float(hp.maximum)) else str(hp.maximum)
 return "%s / %s health"%[current,maximum]

static func panel_layout(x0:float,x1:float,top:float)->Dictionary:
 var x=x0+24.
 var width=minf(410.,x1-x-18.)
 if width<180.:return {}
 return {"bounds":Rect2(x,top+14.,width,140.),"title":Vector2(x,top+36.),"owner":Vector2(x,top+57.),
  "health":Vector2(x,top+80.),"bar":Rect2(x,top+89.,width,8.),"line1":Vector2(x,top+117.),"line2":Vector2(x,top+138.)}

