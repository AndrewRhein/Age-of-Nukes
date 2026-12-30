extends RefCounted

# The battlefield has a fixed isometric projection. Index immobile resource
# anchors once, in screen pixels at zoom 1, without camera translation.
const CELL=128.
const PAD=100.
var original={}
# Only non-tree resource anchors contribute minimap supply marks. The
# values share immutable original rows; drain stages are not marker data.
# Dictionary insertion order mirrors the visible nodes dictionary.
var supplies={}
var buckets={}
var active=Rect2()
var positions={}
var refresh=false

func _init(source):
 for node in source:
  var id=int(node[0])
  original[id]=node
  if node[5]!=1:supplies[id]=node
  var pos=Vector2((node[1]-node[2])*20.,(node[1]+node[2])*10.)
  positions[id]=pos
  var key=bucket(pos)
  if not buckets.has(key):buckets[key]=[]
  buckets[key].append(id)

func bucket(pos:Vector2)->Vector2i:
 return Vector2i((pos/CELL).floor())

func region(lo:Vector2,hi:Vector2)->Rect2i:
 var first=bucket(lo)
 return Rect2i(first,bucket(hi)-first+Vector2i.ONE)

# Query just the strips exposed by a camera move. Only a detail change
# or replay needs another pass over the retained part of the viewport.
func sync(vis,nodes,origin:Vector2,size:Vector2,zoom:float):
 var detail=vis.detailed_nature
 if zoom>=1.4:detail=true
 elif zoom<=1.1:detail=false
 if detail!=vis.detailed_nature:refresh=true
 vis.detailed_nature=detail
 # Tile centers project to integer pixels. Round both bounds up to
 # preserve the inclusive left/top and exclusive right/bottom edges.
 var lo=(-origin/zoom-Vector2.ONE*PAD).ceil()
 var hi=((size-origin)/zoom+Vector2.ONE*PAD).ceil()
 var next=Rect2(lo,hi-lo)
 if active==next and not refresh:return
 var common=active.intersection(next)
 difference(active,common,vis,nodes,false)
 difference(next,Rect2() if refresh else common,vis,nodes,true)
 active=next
 refresh=false

func difference(area:Rect2,common:Rect2,vis,nodes,entering:bool):
 if not common.has_area():
  visit(area,vis,nodes,entering)
  return
 # Full-height left/right strips and the top/bottom between them.
 visit(Rect2(area.position.x,area.position.y,common.position.x-area.position.x,area.size.y),vis,nodes,entering)
 visit(Rect2(common.end.x,area.position.y,area.end.x-common.end.x,area.size.y),vis,nodes,entering)
 visit(Rect2(common.position.x,area.position.y,common.size.x,common.position.y-area.position.y),vis,nodes,entering)
 visit(Rect2(common.position.x,common.end.y,common.size.x,area.end.y-common.end.y),vis,nodes,entering)

func visit(area:Rect2,vis,nodes,entering:bool):
 if not area.has_area():return
 var rect=region(area.position,area.end)
 for y in range(rect.position.y,rect.end.y):
  for x in range(rect.position.x,rect.end.x):
   var key=Vector2i(x,y)
   if not buckets.has(key):continue
   for id in buckets[key]:
    if not area.has_point(positions[id]) or not nodes.has(id):continue
    if entering:vis.plant(nodes[id])
    else:vis.remove(id)

# Standing crowns and long felled stems use different bounds. Retain the
# narrow candidate strip for live trees, but scan an extra fringe when a
# fallen resource can now reach well beyond its original root. This does not
# alter the position index, visibility, stage or resource accounting.
func nearby(point:Vector2,detailed:bool,live=null)->Array:
 var narrow=Rect2(point-Vector2(68,25),Vector2(136,PAD+25))
 var bounds=narrow.grow_individual(26,20,26,0) if detailed else Rect2(point-Vector2(54,42),Vector2(152,PAD+42))
 var rect=region(bounds.position,bounds.end)
 var candidates=[]
 for y in range(rect.position.y,rect.end.y):
  for x in range(rect.position.x,rect.end.x):
   var key=Vector2i(x,y)
   if not buckets.has(key):continue
   for id in buckets[key]:
    var at:Vector2=positions[id]
    if not bounds.has_point(at):continue
    if detailed and live!=null and not narrow.has_point(at):
     var node=live.get(id)
     if not node or node[5]!=1 or node.size()<7 or not node[6]:continue
    candidates.append(id)
 return candidates
