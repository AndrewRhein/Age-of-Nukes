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

# Dynamic neutral remains are not part of the generated map inventory.
# Accept only a well-formed row that is in this seat's actual current sight.
static func is_animal_food(node)->bool:
 if not node is Array or node.size()!=8 or not node[7] is Dictionary:return false
 if node[5]!=0 or node[7].get("animal","") not in ["horse","cow","wolf"]:return false
 var source=node[7].get("origin",0)
 var angle=node[7].get("angle",null)
 if not (source is int or source is float) or not is_finite(float(source)) or source<=0 or int(source)!=source:return false
 if not (angle is int or angle is float) or not is_finite(float(angle)):return false
 if not (node[0] is int or node[0] is float) or not is_finite(float(node[0])) or node[0]<=0 or int(node[0])!=node[0]:return false
 for i in [1,2,4,6]:
  if not (node[i] is int or node[i] is float) or not is_finite(float(node[i])):return false
 return node[4]>0 and node[6]>=0 and node[6]<=2 and int(node[6])==node[6]

func add_animal_food(node,sight)->Array:
 if not is_animal_food(node) or not sight is Image:return []
 var x=int(floor(node[1]))
 var y=int(floor(node[2]))
 if x<0 or y<0 or x>=sight.get_width() or y>=sight.get_height() or sight.get_pixel(x,y).r<.9:return []
 var id=int(node[0])
 if original.has(id):return []
 var anchor=node.duplicate(true)
 # Restored nodes start at full visual state, matching ordinary resources.
 # The actual discovery row below retains its observed depletion stage.
 anchor[6]=0
 original[id]=anchor
 supplies[id]=anchor
 var pos=Vector2((node[1]-node[2])*20.,(node[1]+node[2])*10.)
 positions[id]=pos
 var key=bucket(pos)
 if not buckets.has(key):buckets[key]=[]
 buckets[key].append(id)
 refresh=true
 return node.duplicate(true)

func remove_animal_food(id:int)->bool:
 if not is_animal_food(original.get(id)):return false
 var key=bucket(positions[id])
 buckets[key].erase(id)
 if buckets[key].is_empty():buckets.erase(key)
 positions.erase(id)
 original.erase(id)
 supplies.erase(id)
 refresh=true
 return true

func animal_food_after(stable:int)->Array:
 var ids=[]
 for id in original:
  if int(id)>stable and is_animal_food(original[id]):ids.append(int(id))
 return ids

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

# At maximum scale, rotated oak branches and palm fronds can project
# 51 pixels sideways. Include the full crown and the ground tolerance.
func nearby(point:Vector2,detailed:bool)->Array:
 var bounds=Rect2(point-Vector2(54,22),Vector2(108,PAD+22))
 # On the distant sheet a felled trunk extends up to 89 pixels left
 # and 26 below its anchor. Look farther right and up for that anchor.
 if not detailed:bounds=bounds.grow_individual(0,6,38,0)
 var rect=region(bounds.position,bounds.end)
 var candidates=[]
 for y in range(rect.position.y,rect.end.y):
  for x in range(rect.position.x,rect.end.x):
   var key=Vector2i(x,y)
   if not buckets.has(key):continue
   for id in buckets[key]:
    if bounds.has_point(positions[id]):candidates.append(id)
 return candidates
