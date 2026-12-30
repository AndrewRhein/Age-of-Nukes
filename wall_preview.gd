extends RefCounted
# Draw only the client quote. Existing sections are intentionally absent from
# the priced route, so the preview never bridges a hole with invented cells.
static func applies(kind:String)->bool:
 return kind in ["wall","reinforced","gate"]

static func matches(quote:Dictionary,kind:String,site:Vector2,start:int)->bool:
 return applies(kind) and quote.get("check","")==kind and quote.get("start",0)==start and quote.has("x") and quote.has("y") and Vector2(quote.x,quote.y)==site

static func route_for(quote:Dictionary,kind:String,site:Vector2,start:int)->Array:
 return quote.get("route",[]) if matches(quote,kind,site,start) else []

static func geometry(route:Array,n:int,gate:bool)->Dictionary:
 var cells=PackedVector2Array()
 var segments=PackedVector2Array()
 var posts=PackedVector2Array()
 if n<=0:return {"cells":cells,"segments":segments,"posts":posts}
 var previous=Vector2i(-1,-1)
 var axis=Vector2i.ZERO
 var straight=gate and route.size()==6
 for raw in route:
  if not (raw is int or raw is float) or not is_finite(float(raw)) or float(raw)!=floorf(float(raw)) or raw<0 or raw>=n*n:
   previous=Vector2i(-1,-1)
   straight=false
   continue
  var tile=int(raw)
  var cell=Vector2i(tile%n,floori(tile/float(n)))
  var center=Vector2(cell)+Vector2.ONE*.5
  if previous.x>=0:
   var delta=cell-previous
   if delta!=Vector2i.ZERO and absi(delta.x)<=1 and absi(delta.y)<=1:
    segments.append(Vector2(previous)+Vector2.ONE*.5)
    segments.append(center)
    if axis==Vector2i.ZERO:axis=delta
    elif axis!=delta:straight=false
   else:straight=false
  cells.append(center)
  previous=cell
 if straight and cells.size()==6 and segments.size()==10:
  posts.append(cells[0])
  posts.append(cells[-1])
 return {"cells":cells,"segments":segments,"posts":posts}

static func draw(g,kind:String,route:Array,tint:Color):
 var shape=geometry(route,g.vis.mapn,kind=="gate")
 for cell in shape.cells:g.diamond(cell,Vector2.ONE,tint)
 # A single pair-list keeps even the longest legal drag cheap to draw.
 var points=PackedVector2Array()
 for p in shape.segments:points.append(g.screen(p))
 var width=clampf(g.zoom*2.1,1.8,3.6)
 var ink=Color("0c1b27b8")
 if not points.is_empty():
  g.hud.draw_multiline(points,ink,width+2.,true)
  g.hud.draw_multiline(points,tint,width,true)
 if shape.posts.size()==2:
  var heads=PackedVector2Array()
  for post in shape.posts:
   var foot=g.screen(post)
   var head=g.screen(post,1.35)
   heads.append(head)
   g.hud.draw_line(foot,head,ink,width+4.,true)
   g.hud.draw_line(foot,head,tint,width+1.,true)
   g.hud.draw_circle(head,width+1.,ink)
   g.hud.draw_circle(head,width,tint)
  # The elevated dashed span is an orientation cue, not another new cell.
  g.hud.draw_dashed_line(heads[0],heads[1],tint,width,6.)
