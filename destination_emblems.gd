extends RefCounted
# Local-only read-only UI presentation of the actual typed plan reply.
# Never infer actor identity from selection order, art aliases or position.
const FONT=preload("res://ui/OpenSans-Semibold.ttf")
const MIN_SIDE=7.
const MAX_SIDE=24.
const CELL_SAMPLES=8

static func number(v)->bool:return v is int or v is float

static func fallback_base(kind:String)->String:
 # Prefer the catalogue leaf rather than a shared custom-pack namespace.
 var s=kind.get_slice(":",kind.get_slice_count(":")-1)
 s=s.get_slice("/",s.get_slice_count("/")-1).to_upper()
 for c in ["_",":","-",".","/"," "]:s=s.replace(c,"")
 return s if not s.is_empty() else "UNIT"

# Atlas lookup and distinct fallback abbreviations happen once at receipt,
# not each frame. Unknown catalogue keys must not all use a generic glyph.
static func prepare(entities:Array,illustrations:Dictionary)->Array:
 var prepared=[]
 var seen={}
 var bare={}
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
  var e={"token":token,"kind":kind,"point":at,"count":maxi(1,int(count)),"texture":null,"region":Rect2(),"tag":""}
  var art=illustrations.get(kind,[])
  if art is Array and art.size()>=2 and art[0] is Texture2D and art[1] is Rect2 and art[1].has_area():
   e.texture=art[0]
   e.region=art[1]
  else:bare[kind]=true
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
  if e.texture==null:e.tag=tags[e.kind]
 return prepared

# Keep centers at the actual world destinations. Dense neighboring cells
# shrink their badges instead of shifting planned positions or inventing
# extra units. Limit samples per bucket so a dense 3000-unit preview is
# linear in count; everything visible retains an emblem at its center.
static func layout(prepared:Array,project:Callable,bounds:Rect2,zoom:float)->Array:
 if not bounds.has_area():return []
 var max_side=clampf(roundf(16.*zoom),10.,MAX_SIDE)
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
 style.bg_color=Color("10191d",alpha*.92)
 style.border_color=Color(tint.r,tint.g,tint.b,alpha)
 style.set_border_width_all(1)
 style.set_corner_radius_all(3)
 style.anti_aliasing=true
 style.anti_aliasing_size=.7
 return style

# Upright rounded-square badges intentionally use the command atlas, not
# new art. Call with canvas identity transform and the existing world
# projection (or the held preview's corrected rotation projection).
static func draw(canvas:CanvasItem,prepared:Array,project:Callable,bounds:Rect2,zoom:float,tint:Color,alpha:float=1.)->int:
 if prepared.is_empty() or alpha<=0.:return 0
 alpha=clampf(alpha,0.,1.)
 var placed=layout(prepared,project,bounds,zoom)
 if placed.is_empty():return 0
 var style=square(tint,alpha)
 # Separate backing and atlas passes: keep existing texture draws contiguous
 # rather than switching between a style box and texture for every actor.
 for p in placed:
  var side=p.side
  canvas.draw_style_box(style,Rect2(p.center-Vector2.ONE*side*.5,Vector2.ONE*side))
 for p in placed:
  var e=p.entry
  if not e.texture:continue
  var side=p.side
  var rect=Rect2(p.center-Vector2.ONE*side*.5,Vector2.ONE*side)
  var inset=clampf(side*.1,1.,2.)
  canvas.draw_texture_rect_region(e.texture,rect.grow(-inset),e.region,Color(1.,1.,1.,alpha))
 for p in placed:
  var e=p.entry
  var side=p.side
  var rect=Rect2(p.center-Vector2.ONE*side*.5,Vector2.ONE*side)
  if not e.texture:
   var label=str(e.tag)
   var font_size=clampi(floori((side-2.)/maxf(1.,label.length()*.66)),5,11)
   canvas.draw_string(FONT,Vector2(rect.position.x,p.center.y+font_size*.34),label,HORIZONTAL_ALIGNMENT_CENTER,side,font_size,Color("f4ecda",alpha))
  # A squad has one destination emblem. At readable sizes its member count
  # is simply a compact existing-font badge, never additional unit markers.
  if e.count>1 and side>=18.:
   var label=str(e.count)
   var width=maxf(7.,label.length()*5.+2.)
   var chip=Rect2(rect.end-Vector2(width,9.),Vector2(width,9.))
   canvas.draw_rect(chip,Color("10191d",alpha*.95))
   canvas.draw_string(FONT,chip.position+Vector2(0,7.),label,HORIZONTAL_ALIGNMENT_CENTER,width,8,Color("f4ecda",alpha))
 return placed.size()
