extends RefCounted
# Local-only read-only UI presentation of the actual typed plan reply.
# Never infer actor identity from selection order, art aliases or position.
const FONT=preload("res://ui/OpenSans-Semibold.ttf")
const MIN_SIDE=7.
const MAX_SIDE=30.
const CELL_SAMPLES=8

static func number(v)->bool:return v is int or v is float

static func fallback_base(kind:String)->String:
 # Prefer the catalogue leaf rather than a shared custom-pack namespace.
 var s=kind.get_slice(":",kind.get_slice_count(":")-1)
 s=s.get_slice("/",s.get_slice_count("/")-1).to_upper()
 for c in ["_",":","-",".","/"," "]:s=s.replace(c,"")
 return s if not s.is_empty() else "UNIT"

# Cache procedural role geometry and distinct fallback labels at receipt.
# The old second argument stays API-compatible but is never used as art.
static func prepare(entities:Array,_illustrations:Dictionary={})->Array:
 var prepared=[]
 var seen={}
 var bare={}
 var cache={}
 for item in entities:
  if not item is Dictionary:continue
  var value=item.get("token",0)
  var kind=item.get("kind","")
  var point=item.get("point",[])
  if not number(value) or not is_finite(float(value)) or float(value)!=floorf(float(value)) or not kind is String:continue
  var token=int(value)
  if token==0 or seen.has(token) or kind.is_empty():continue
  var at=Vector2.ZERO
  if point is Vector2:at=point
  elif point is Array and point.size()==2 and number(point[0]) and number(point[1]):at=Vector2(float(point[0]),float(point[1]))
  else:continue
  if not is_finite(at.x) or not is_finite(at.y):continue
  seen[token]=true
  var count=item.get("count",1)
  if not number(count) or not is_finite(float(count)):count=1
  if not cache.has(kind):cache[kind]=glyph(kind)
  var shapes=cache[kind]
  var e={"token":token,"kind":kind,"point":at,"count":maxi(1,int(count)),"glyph":shapes,"tag":""}
  if shapes.is_empty():bare[kind]=true
  prepared.append(e)
 var keys=bare.keys()
 keys.sort()
 var tags={}
 var occupied={}
 for kind in keys:
  var base=fallback_base(kind)
  var tag=base.left(4)
  var serial=1
  while occupied.has(tag):
   serial+=1
   var number=str(serial)
   tag=base.left(maxi(1,4-number.length()))+number
  occupied[tag]=true
  tags[kind]=tag
 for e in prepared:
  if e.glyph.is_empty():e.tag=tags[e.kind]
 return prepared

# Original abstract UI pictograms on a 24-unit design grid. These are flat
# game-role silhouettes, not depictions of real designs or technical diagrams.
# Each returned polygon is filled pure white; gaps are actual transparency.
static func poly(values:Array)->PackedVector2Array:
 var p=PackedVector2Array()
 for i in range(0,values.size(),2):p.append(Vector2(values[i],values[i+1]))
 return p
static func box(x:float,y:float,w:float,h:float)->PackedVector2Array:
 return poly([x,y,x+w,y,x+w,y+h,x,y+h])
static func disk(x:float,y:float,r:float)->PackedVector2Array:
 var p=PackedVector2Array()
 for j in 12:p.append(Vector2(x,y)+Vector2.from_angle(j*TAU/12.)*r)
 return p
static func bar(x1:float,y1:float,x2:float,y2:float,width:float)->PackedVector2Array:
 var a=Vector2(x1,y1)
 var b=Vector2(x2,y2)
 var n=(b-a).normalized().orthogonal()*width*.5
 return PackedVector2Array([a+n,b+n,b-n,a-n])
static func plus(x:float,y:float,s:float)->Array:
 var k=s/6.
 return [box(x-3*k,y-k,6*k,2*k),box(x-k,y-3*k,2*k,6*k)]
static func person(x=12.,scale=1.)->Array:
 # Round head, broad shoulders, split lower silhouette.
 var a=[disk(x,4.6*scale+2.,3.*scale),poly([x-3.8*scale,8*scale+2,x+3.8*scale,8*scale+2,x+5.2*scale,13*scale+2,x-5.2*scale,13*scale+2]),box(x-4.1*scale,13*scale+2,3.2*scale,6.5*scale),box(x+.9*scale,13*scale+2,3.2*scale,6.5*scale)]
 return a
static func spark(x:float,y:float,s:float)->PackedVector2Array:
 return poly([x,y-s,x+s*.27,y-s*.27,x+s,y,x+s*.27,y+s*.27,x,y+s,x-s*.27,y+s*.27,x-s,y,x-s*.27,y-s*.27])
static func wrench()->Array:
 return [bar(6,20,17,8,4),poly([14,3,17,2,17,6,20,8,22,5,22,9,19,12,15,11,13,7])]
static func worker()->Array:
 return person(8.,.9)+[bar(17,11,17,21,2.4),box(13,7,8,4)]
static func tracked(left=2.,right=22.,top=14.)->Array:
 return [poly([left+2,top,right-2,top,right,top+2,right-1.5,top+5,left+1.5,top+5,left,top+2]),poly([left+2,top+6,right-2,top+6,right-4,top+8,left+4,top+8])]
static func wheels(x0:float=5.,x1:float=19.,three=false)->Array:
 var a=[disk(x0,19.5,2.6),disk(x1,19.5,2.6)]
 if three:a.append(disk((x0+x1)*.5,19.5,2.6))
 return a
static func vehicle(kind:String)->Array:
 match kind:
  "trade":return [box(2,6,13,11),poly([16,10,20,10,23,14,23,17,16,17])]+wheels()
  "humvee":return [poly([2,12,7,12,9,8,15,8,18,12,22,12,22,17,2,17])]+wheels()
  "lav":return [poly([1,11,6,8,18,8,23,12,22,17,2,17]),box(9,5,6,3)]+wheels(4.,20.,true)
  "apc":return tracked(2,22,14)+[poly([4,8,17,8,21,12,21,14,3,14])]
  "recovery":return [box(2,9,12,8),poly([15,11,20,11,23,14,23,17,15,17]),bar(6,9,13,3,2.8),box(12,3,3,5)]+wheels()
  "radar":return [box(2,12,20,5),bar(12,5,12,12,2.6),poly([5,3,19,3,16,8,8,8])]+wheels()
  "aa":return [box(2,12,20,5),poly([7,8,12,3,17,8,15,10,12,7,9,10])]+wheels()
  "sam":return [box(2,12,20,5),poly([8,9,12,2,16,9]),box(11,9,2,3)]+wheels()
  "mlrs":return [box(2,12,20,5),poly([5,7,16,3,19,8,8,12])]+wheels()
 return []
static func tank(kind:String)->Array:
 # Simplified track/hull and recognizable flat side profile.
 match kind:
  "lightTank":return tracked(3,21,13)+[poly([7,9,10,6,15,6,17,9,17,13,7,13]),box(15,8,7,2.4)]
  "heavyTank":return tracked(1,23,13)+[poly([5,8,8,4,17,4,21,8,20,13,5,13]),box(18,7,5,3)]
  "destroyer":return tracked(2,22,14)+[poly([3,10,8,7,19,7,21,10,21,14,3,14]),box(17,8.5,6,2.3)]
  "flameTank":return tracked(2,22,14)+[poly([5,10,8,7,16,7,18,10,18,14,5,14]),box(16,9,5,3),spark(20,5,2.4)]
  "superTank":return tracked(1,23,13)+[poly([4,7,7,4,19,4,22,7,21,13,4,13]),box(10,2,7,2),box(19,7,4,3)]
  "arty":return tracked(3,21,14)+[box(8,11,8,4),bar(12,12,20,3,3.6)]
  "superArty":return tracked(1,23,14)+[box(6,10,10,5),bar(11,11,22,2,4.2)]
  _:return tracked(2,22,13)+[poly([7,8,10,5,16,5,19,8,18,13,7,13]),box(17,7,6,2.8)]
static func air_icon(kind:String)->Array:
 # Top-view flight symbols: stylized broad/narrow silhouettes, not models.
 match kind:
  "apache":return [poly([4,10,14,8,19,11,18,15,8,16,4,14]),box(18,11,5,2),box(11,5,2,5),box(3,4,18,2),box(7,17,12,2)]
  "lift":return [poly([3,10,17,8,21,11,20,16,4,16]),box(11,5,2,5),box(2,4,20,2),box(4,17,15,2)]
  "drone":return [disk(12,12,3),bar(5,5,19,19,2.5),bar(19,5,5,19,2.5),disk(4,4,3),disk(20,4,3),disk(4,20,3),disk(20,20,3)]
  "fpv":return [poly([12,4,20,14,12,21,4,14]),box(2,12,20,2)]
  "strikeDrone":return [poly([12,3,22,14,14,13,12,21,10,13,2,14]),box(10,8,4,8)]
  "shahed":return [poly([12,3,23,19,12,15,1,19]),box(11,15,2,7)]
  "kamikaze":return [poly([12,2,16,9,23,14,14,15,12,22,10,15,1,14,8,9])]
  "fighter":return [poly([12,1,15,8,22,15,15,14,15,20,12,23,9,20,9,14,2,15,9,8])]
  "jet":return [poly([12,1,15,8,23,16,15,14,17,21,12,19,7,21,9,14,1,16,9,8])]
  "cas":return [poly([12,2,15,9,22,10,22,14,15,14,15,21,12,23,9,21,9,14,2,14,2,10,9,9])]
  "bomber":return [poly([12,2,16,8,23,16,16,14,14,21,12,23,10,21,8,14,1,16,8,8])]
  "heavyBomber":return [poly([12,1,16,7,23,17,17,15,14,21,12,23,10,21,7,15,1,17,8,7])]
  "airlift":return [box(9,3,6,18),poly([12,6,22,11,22,14,12,13,2,14,2,11]),box(7,19,10,3)]
  "awacs":return [box(10,2,4,20),poly([12,6,23,12,23,15,12,14,1,15,1,12]),box(7,19,10,2),disk(12,10,5)]
 return []
static func ship_icon(kind:String)->Array:
 # Generic civilian/game vessel outlines. Keep the silhouette uncluttered.
 var hull=[poly([1,14,23,14,20,19,5,19]),box(6,20,12,1.4)]
 match kind:
  "fishing":return hull+[box(9,9,6,5),bar(12,3,12,9,2),poly([12,3,19,9,12,9])]
  "cargo":return hull+[box(4,9,5,5),box(10,9,5,5),box(16,6,5,8)]
  "boat":return [poly([2,13,22,13,18,18,6,18]),box(9,9,6,4)]
  "landing":return hull+[box(3,8,18,6)]
  "corvette":return hull+[poly([7,10,17,10,20,14,5,14]),box(11,6,2,4)]
  "frigate":return hull+[box(5,11,15,3),box(9,7,7,4),box(12,4,2,3)]
  "ship":return hull+[box(4,11,16,3),box(7,7,5,4),box(15,8,4,3),box(9,4,2,3)]
  "cruiser":return hull+[box(3,10,18,4),box(7,6,5,4),box(14,7,5,3),box(9,3,2,3)]
  "battleship":return hull+[box(3,10,18,4),box(5,7,6,3),box(13,6,7,4),box(15,3,3,3)]
  "sub":return [poly([1,14,4,9,20,9,23,14,20,18,4,18]),box(10,6,5,3)]
  "missileSub":return [poly([1,14,4,9,20,9,23,14,20,18,4,18]),box(9,5,7,4)]
  "carrier":return [poly([1,13,23,13,21,19,4,19]),box(2,9,20,4),box(17,5,4,4)]
  "tender":return hull+[box(5,9,5,5),box(15,9,5,5)]+plus(12,7,6)
 return []
static func glyph(kind:String)->Array:
 # Explicit current game catalogue keys; unknown custom classes retain
 # unique neutral white text, not an inferred icon or model portrait.
 match kind:
  "worker":return worker()
  "rifle":return person()
  "mg":return [box(3,7,14,4),box(17,8,5,2.5),bar(12,11,6,21,2.8),bar(12,11,18,21,2.8),box(10,11,4,4)]
  "mortar":return [bar(7,17,17,4,4),box(4,19,16,2.8),bar(10,14,17,19,2.8)]
  "rocket":return person(8.,.85)+[poly([14,11,21,7,21,15]),box(14,10,5,2)]
  "manpad":return person(8.,.85)+[poly([15,8,19,2,23,8]),box(17.5,8,3,6)]
  "sniper":return person(8.,.9)+[poly([18,4,23,9,18,14,13,9])]
  "medic":return plus(12,12,20)
  "engineer":return wrench()
  "scout":return [disk(6.8,12,5),disk(17.2,12,5),box(7,9,10,4),box(4.5,5,4,3),box(15.5,5,4,3)]
  "dog":return [poly([3,10,10,8,15,10,19,8,22,10,19,13,15,13,14,19,11,19,11,14,7,14,7,19,4,19]),bar(4,11,1.5,7,2)]
  "operator":return [poly([4,6,20,6,23,16,19,20,15,16,9,16,5,20,1,16]),box(8,3,8,3)]
  "special":return person(8.,.9)+[spark(18,7,5)]
  "flamer":return [poly([12,1,17,7,20,13,18,19,12,23,6,20,3,15,5,8,8,12,9,5])]
  "invoker":return [spark(12,12,10),spark(20,4,2.5)]
  "prophet":return [poly([2,5,11,7,11,20,2,17]),poly([13,7,22,5,22,17,13,20])]
  "president":return [poly([2,6,7,11,12,4,17,11,22,6,20,18,4,18]),box(4,19,16,2)]
  "trade","humvee","lav","apc","recovery","radar","aa","sam","mlrs":return vehicle(kind)
  "lightTank","tank","heavyTank","destroyer","flameTank","superTank","arty","superArty":return tank(kind)
  "apache","lift","drone","fpv","strikeDrone","shahed","kamikaze","fighter","jet","cas","bomber","heavyBomber","airlift","awacs":return air_icon(kind)
  "fishing","cargo","boat","landing","corvette","frigate","ship","cruiser","battleship","sub","missileSub","carrier","tender":return ship_icon(kind)
  "seaMine":return [spark(12,12,8),disk(12,12,4)]
 return []

# Keep centers at the actual world destinations. Dense neighboring cells
# shrink their badges instead of shifting planned positions or inventing
# extra units. Limit samples per bucket so a dense 3000-unit preview is
# linear in count; everything visible retains an emblem at its center.
static func layout(prepared:Array,project:Callable,bounds:Rect2,zoom:float)->Array:
 if not bounds.has_area():return []
 var max_side=clampf(roundf(18.*zoom),10.,MAX_SIDE)
 var grid={}
 var placed=[]
 for e in prepared:
  var at=project.call(e.point)
  if not at is Vector2 or not is_finite(at.x) or not is_finite(at.y) or not bounds.has_point(at):continue
  var edge=minf(minf(at.x-bounds.position.x,bounds.end.x-at.x),minf(at.y-bounds.position.y,bounds.end.y-at.y))*2.
  if edge<MIN_SIDE:continue
  var p={"entry":e,"center":at,"side":minf(max_side,edge)}
  var cell=Vector2i(floori(at.x/max_side),floori(at.y/max_side))
  for dy in range(-1,2):
   for dx in range(-1,2):
    for j in grid.get(cell+Vector2i(dx,dy),[]):
     var q=placed[j]
     var delta=(at-q.center).abs()
     var fit=clampf(floorf(maxf(delta.x,delta.y))-1.,MIN_SIDE,max_side)
     p.side=minf(p.side,fit)
     q.side=minf(q.side,fit)
  var index=placed.size()
  placed.append(p)
  if not grid.has(cell):grid[cell]=[]
  if grid[cell].size()<CELL_SAMPLES:grid[cell].append(index)
 return placed

static func square(tint:Color,alpha:float)->StyleBoxFlat:
 var style=StyleBoxFlat.new()
 # The slot outline is only context; no colored badge or dark image frame.
 style.bg_color=Color(0,0,0,0)
 style.border_color=Color(tint.r,tint.g,tint.b,alpha*.40)
 style.set_border_width_all(1)
 style.set_corner_radius_all(3)
 style.anti_aliasing=true
 style.anti_aliasing_size=.7
 return style

# White, screen-aligned filled polygons; never an image or model sprite.
# Count stays in the actual metadata, but the squad symbol is not covered by
# a number chip. The occupied slot and existing squad footprint remain.
static func draw(canvas:CanvasItem,prepared:Array,project:Callable,bounds:Rect2,zoom:float,tint:Color,alpha:float=1.)->int:
 if prepared.is_empty() or alpha<=0.:return 0
 alpha=clampf(alpha,0.,1.)
 var placed=layout(prepared,project,bounds,zoom)
 if placed.is_empty():return 0
 var style=square(tint,alpha)
 var white=Color(1.,1.,1.,alpha)
 for p in placed:
  var side=p.side
  canvas.draw_style_box(style,Rect2(p.center-Vector2.ONE*side*.5,Vector2.ONE*side))
 for p in placed:
  var e=p.entry
  if e.glyph.is_empty():continue
  var side=maxf(3.,p.side-3.)
  canvas.draw_set_transform(p.center-Vector2.ONE*side*.5,0.,Vector2.ONE*(side/24.))
  for shape in e.glyph:canvas.draw_colored_polygon(shape,white)
 canvas.draw_set_transform(Vector2.ZERO)
 # Unknown catalogue entries use distinct neutral white labels only.
 for p in placed:
  var e=p.entry
  if not e.glyph.is_empty():continue
  var side=p.side
  var label=str(e.tag)
  var font_size=clampi(floori((side-2.)/maxf(1.,label.length()*.66)),5,11)
  canvas.draw_string(FONT,Vector2(p.center.x-side*.5,p.center.y+font_size*.34),label,HORIZONTAL_ALIGNMENT_CENTER,side,font_size,white)
 return placed.size()
