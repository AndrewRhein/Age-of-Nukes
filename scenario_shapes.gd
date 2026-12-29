extends RefCounted
## Exact bounded tile geometry shared by live editor guides and commit. Each
## span is [row, first inclusive column, last inclusive column], disjoint.
## Shapes operate on tile data only; they never inspect or change the World.
const MODES=["freehand","line","rectangle","outline"]
const WIDTHS=[1,3,5,7,9,11]
const MAX_EDGE=448
static func inside(p:Vector2i,n:int)->bool:return p.x>=0 and p.y>=0 and p.x<n and p.y<n
static func geometry(mode:String,a:Vector2i,b:Vector2i,width:int,n:int)->Dictionary:
 if mode not in MODES.slice(1) or width not in WIDTHS or n<1 or n>MAX_EDGE or not inside(a,n) or not inside(b,n):return {}
 var lo=Vector2i(mini(a.x,b.x),mini(a.y,b.y));var hi=Vector2i(maxi(a.x,b.x),maxi(a.y,b.y))
 var spans=[]
 if mode=="line":
  # Normalize endpoint order: reverse dragging produces identical tiles.
  if a.x>b.x or a.x==b.x and a.y>b.y:
   var temp=a;a=b;b=temp
  var mins=PackedInt32Array();mins.resize(n);mins.fill(n)
  var maxs=PackedInt32Array();maxs.resize(n);maxs.fill(-1)
  var p=a;var dx=absi(b.x-a.x);var dy=-absi(b.y-a.y)
  var sx=1 if a.x<b.x else -1;var sy=1 if a.y<b.y else -1;var err=dx+dy
  var radius=width/2
  while true:
   for y in range(maxi(0,p.y-radius),mini(n-1,p.y+radius)+1):
    mins[y]=mini(mins[y],maxi(0,p.x-radius));maxs[y]=maxi(maxs[y],mini(n-1,p.x+radius))
   if p==b:break
   var f=2*err
   if f>=dy:err+=dy;p.x+=sx
   if f<=dx:err+=dx;p.y+=sy
  for y in n:
   if maxs[y]>=mins[y]:spans.append(Vector3i(y,mins[y],maxs[y]))
 else:
  var all=mode=="rectangle" or hi.x-lo.x+1<=2*width or hi.y-lo.y+1<=2*width
  for y in range(lo.y,hi.y+1):
   if all or y-lo.y<width or hi.y-y<width:spans.append(Vector3i(y,lo.x,hi.x))
   else:
    spans.append(Vector3i(y,lo.x,lo.x+width-1));spans.append(Vector3i(y,hi.x-width+1,hi.x))
 var count=0;var min_x=n;var max_x=-1
 for s in spans:
  count+=s.z-s.y+1;min_x=mini(min_x,s.y);max_x=maxi(max_x,s.z)
 if spans.is_empty():return {}
 return {"spans":spans,"count":count,"bounds":Rect2i(min_x,spans[0].x,max_x-min_x+1,spans.back().x-spans[0].x+1)}
