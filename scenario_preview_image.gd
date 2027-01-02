extends RefCounted
# Local editor thumbnails only. Draw existing authoritative tile raster and
# existing preview markers; never guess a footprint, unit position or rule.
const Ground=preload("res://terrain.gd")
const EDGE=288
const LAND=Color("587c46")
const WATER=Color("22628a")
const DEEP=Color("133950")
const INK=Color("0b1720")
const LIGHT=Color("f4ead4")
const GOLD=Color("edc889")
const READY=Color("81ddcf")
const RESOURCE_COLORS=[Color("d8b64f"),Color("a66a3b"),Color("c8d5ed"),Color("c89c65")]
const NUMBERS=["111101101101111","010110010010111","111001111100111","111001111001111","101101111001001","111100111001111","111100111101111","111001001001001","111101111101111","111101111001111"]
const MAX_NODES=262144
const MAX_OBJECTS=8192
static var terrain_rgb_lookup=PackedByteArray()
static func numeric(value):return (value is int or value is float) and is_finite(float(value))
static func terrain_color(value):return DEEP if value<=98 else WATER if value<128 else LAND.darkened(.15) if value<=150 else LAND
static func project(x,y,edge):
 if edge<1 or not numeric(x) or not numeric(y) or x<0 or y<0 or x>=edge or y>=edge:return Vector2i(-1,-1)
 return Vector2i(clampi(floori(float(x)*EDGE/edge),0,EDGE-1),clampi(floori(float(y)*EDGE/edge),0,EDGE-1))
static func point(row,offset,edge,center=0.):
 if not row is Array or row.size()<offset+2 or not numeric(row[offset]) or not numeric(row[offset+1]):return Vector2i(-1,-1)
 return project(float(row[offset])+center,float(row[offset+1])+center,edge)
static func inside(p):return p.x>=0 and p.y>=0 and p.x<EDGE and p.y<EDGE
static func pixel(img,p,c):
 if inside(p):img.set_pixelv(p,c)
static func disc(img,p,r,c):
 if not inside(p):return
 for dy in range(-r,r+1):
  for dx in range(-r,r+1):
   if dx*dx+dy*dy<=r*r:pixel(img,p+Vector2i(dx,dy),c)
static func ring(img,p,r,c,thickness=1):
 if not inside(p):return
 var inner=maxi(0,r-thickness)
 for dy in range(-r,r+1):
  for dx in range(-r,r+1):
   var d=dx*dx+dy*dy
   if d<=r*r and d>inner*inner:pixel(img,p+Vector2i(dx,dy),c)
static func square(img,p,r,c):
 if not inside(p):return
 for dy in range(-r,r+1):
  for dx in range(-r,r+1):pixel(img,p+Vector2i(dx,dy),c)
static func diamond(img,p,r,c,outline=false):
 if not inside(p):return
 for dy in range(-r,r+1):
  for dx in range(-r,r+1):
   var d=absi(dx)+absi(dy)
   if d==r or not outline and d<r:pixel(img,p+Vector2i(dx,dy),c)
static func start_mark(img,p,number,color):
 if not inside(p):return
 disc(img,p,7,INK);ring(img,p,6,color,2)
 var text=str(number);var x0=p.x-int((text.length()*4-1)/2.)
 for j in text.length():
  var digits=NUMBERS[int(text[j])]
  for k in 15:
   if digits[k]=="1":pixel(img,Vector2i(x0+j*4+k%3,p.y-2+k/3),LIGHT)
static func owner_color(owner,doc,palette):
 if not numeric(owner):return GOLD
 var seats=doc.get("seats",[]);var i=int(owner)
 if not seats is Array or i<0 or i>=seats.size() or not seats[i] is Dictionary:return GOLD
 var index=seats[i].get("color",-1)
 if not numeric(index) or int(index)<0 or int(index)>=palette.size():return GOLD
 var value=palette[int(index)]
 if value is String and Color.html_is_valid(value):return Color(value)
 if value is Array and value.size()>=3 and numeric(value[0]) and numeric(value[1]) and numeric(value[2]):return Color(clampf(value[0],0.,1.),clampf(value[1],0.,1.),clampf(value[2],0.,1.))
 return GOLD
static func rows(packet,key,limit):
 var a=packet.get(key,[])
 if not a is Array:return []
 return a if a.size()<=limit else a.slice(0,limit)
# Quantize the existing terrain and authored-surface colors exactly once.
# Every byte code (including invalid surface bytes) keeps its old RGB.
static func rgb_palette():
 if not terrain_rgb_lookup.is_empty():return terrain_rgb_lookup
 var colors=PackedByteArray()
 colors.resize((256+512)*3)
 for v in 256:
  var c=terrain_color(v);var at=v*3
  colors[at]=roundi(c.r*255);colors[at+1]=roundi(c.g*255);colors[at+2]=roundi(c.b*255)
 for code in 256:
  for shore in 2:
   var c=Ground.appearance_color(code,bool(shore));var at=(256+2*code+shore)*3
   colors[at]=roundi(c.r*255);colors[at+1]=roundi(c.g*255);colors[at+2]=roundi(c.b*255)
 terrain_rgb_lookup=colors
 return terrain_rgb_lookup

static func terrain(raw,edge,surface=PackedByteArray()):
 if edge<1 or edge>512 or raw.size()!=edge*edge:return null
 var pixels=PackedByteArray()
 var raster_edge=edge
 if raw is PackedByteArray and surface is PackedByteArray:
  var colors=rgb_palette()
  var has_surface=surface.size()==raw.size()
  # Nearest-neighbor downsampling uses the center of each target pixel.
  # On large maps, generate only the actual displayed 288x288 pixels.
  raster_edge=mini(edge,EDGE)
  pixels.resize(raster_edge*raster_edge*3)
  var columns=PackedInt32Array();columns.resize(raster_edge)
  for x in raster_edge:columns[x]=(2*x+1)*edge/(2*raster_edge)
  var j=0
  for y in raster_edge:
   var row=columns[y]*edge
   for x in raster_edge:
    var i=row+columns[x]
    var value=int(raw[i]);var at=value*3
    if has_surface and value>=128:
     var code=int(surface[i])
     if code>0:at=(256+2*code+int(value<=150))*3
    pixels[j]=colors[at];pixels[j+1]=colors[at+1];pixels[j+2]=colors[at+2]
    j+=3
 else:
  pixels.resize(edge*edge*3)
  # Preserve the old generic numeric-array API for direct callers,
  # including fractional terrain values rather than coercing them.
  for i in raw.size():
   var c=terrain_color(raw[i])
   if raw[i]>=128 and surface.size()==raw.size() and surface[i]>0:c=Ground.appearance_color(surface[i],raw[i]<=150)
   pixels[i*3]=roundi(c.r*255);pixels[i*3+1]=roundi(c.g*255);pixels[i*3+2]=roundi(c.b*255)
 var img=Image.create_from_data(raster_edge,raster_edge,false,Image.FORMAT_RGB8,pixels)
 if raster_edge!=EDGE:img.resize(EDGE,EDGE,Image.INTERPOLATE_NEAREST)
 return img

# A multiset difference is needed for identical ready berth rows. Anchor
# keys locate changed/removed records; actual snapped locations still come
# exclusively from their corresponding authoritative preview marker rows.
static func signature(row):
 var normal=[]
 for value in row:normal.append(int(value) if numeric(value) and float(value)==floorf(float(value)) else value)
 return JSON.stringify(normal)
static func anchor(row,resource=false):
 if not row is Array:return ""
 if resource:
  if row.size()<2 or not numeric(row[0]) or not numeric(row[1]):return ""
  return "%d:%d"%[int(row[0]),int(row[1])]
 if row.size()<4 or not numeric(row[0]) or not row[1] is String or not numeric(row[2]) or not numeric(row[3]):return ""
 return "%d:%s:%d:%d"%[int(row[0]),row[1],int(row[2]),int(row[3])]
static func changed_anchors(old,new,layer,resource=false):
 var by_key={};var counts={}
 for sign_ in [-1,1]:
  var doc=old if sign_<0 else new
  for row in rows(doc,layer,MAX_OBJECTS):
   var k=anchor(row,resource)
   if k.is_empty():continue
   var id=signature(row);counts[id]=int(counts.get(id,0))+sign_;by_key[id]=k
 var result={}
 for id in counts:
  if counts[id]!=0:result[by_key[id]]=true
 return result
static func highlight_locations(markers,edge,resource,sites,units,berths,delta):
 for k in ["nodes","oilFields"]:
  for row in rows(markers,k,MAX_NODES):
   if resource.has(anchor(row,true)):
    var p=point(row,0,edge,.5)
    if inside(p):delta[p]=maxi(5,int(delta.get(p,0)))
 for k in ["authoredSites","authoredUnits","authoredBerths"]:
  var keys=sites if k=="authoredSites" else units if k=="authoredUnits" else berths
  for row in rows(markers,k,MAX_OBJECTS):
   if keys.has(anchor(row)):
    var p=point(row,5 if k=="authoredBerths" else 4,edge)
    if inside(p):delta[p]=maxi(5,int(delta.get(p,0)))
static func render(raw:PackedByteArray,edge:int,packet:Dictionary,doc:Dictionary,palette:Array=[],prior:Dictionary={}):
 var appearance=Ground.surface_mask(packet,edge)
 var img=terrain(raw,edge,appearance)
 if img==null:return {}
 var compared=int(prior.get("edge",0))==edge and prior.get("raw") is PackedByteArray and prior.raw.size()==raw.size()
 var changed_tiles=0;var surface_changes=0;var delta={}
 if compared:
  var old_appearance=Ground.surface_mask(prior.get("packet",{}),edge)
  # Equal authoritative byte rasters have zero terrain/surface changes.
  # Marker differences below are still evaluated for every compared preview.
  if raw!=prior.raw or appearance!=old_appearance:
   var changed=PackedByteArray();changed.resize(EDGE*EDGE)
   var has_surface=appearance.size()==raw.size();var had_surface=old_appearance.size()==raw.size()
   for i in raw.size():
    var terrain_changed=raw[i]!=prior.raw[i]
    var surface_changed=(appearance[i] if has_surface else 0)!=(old_appearance[i] if had_surface else 0)
    if terrain_changed:changed_tiles+=1
    if surface_changed:surface_changes+=1
    if terrain_changed or surface_changed:
     var p=project(i%edge+.5,i/edge+.5,edge);changed[p.x+p.y*EDGE]=1
   # Outline altered terrain, with a subtle sparse tint for large fills, so
   # the underlying real land/water classes remain legible.
   for y in EDGE:
    for x in EDGE:
     var j=x+y*EDGE
     if not changed[j]:continue
     var boundary=x==0 or y==0 or x==EDGE-1 or y==EDGE-1 or not changed[j-1] or not changed[j+1] or not changed[j-EDGE] or not changed[j+EDGE]
     if boundary or (x+y)%4==0:img.set_pixel(x,y,img.get_pixel(x,y).lerp(GOLD,.76 if boundary else .36))
  var old_doc=prior.get("document",{});var old_packet=prior.get("packet",{})
  var resource=changed_anchors(old_doc,doc,"resources",true)
  resource.merge(changed_anchors(old_doc,doc,"removals",true),true)
  var sites=changed_anchors(old_doc,doc,"sites");var units=changed_anchors(old_doc,doc,"units");var berths=changed_anchors(old_doc,doc,"berths")
  highlight_locations(old_packet,edge,resource,sites,units,berths,delta)
  highlight_locations(packet,edge,resource,sites,units,berths,delta)
  var old_bases=rows(old_packet,"bases",12);var new_bases=rows(packet,"bases",12)
  for i in maxi(old_bases.size(),new_bases.size()):
   var a=point(old_bases[i],0,edge) if i<old_bases.size() else Vector2i(-1,-1)
   var b=point(new_bases[i],0,edge) if i<new_bases.size() else Vector2i(-1,-1)
   if a!=b:
    if inside(a):delta[a]=8
    if inside(b):delta[b]=8
 var counts={"nodes":0,"oil":0,"sites":0,"units":0,"berths":0,"starts":0}
 # V5 named rectangles are direct canonical preview data, not guessed
 # object positions or private live dwell progress.
 if doc.get("version",0)>=5 and packet.get("authoredRegions") is Array:
  counts.regions=0
  for region in rows(packet,"authoredRegions",16):
   if not region is Dictionary or not numeric(region.get("x")) or not numeric(region.get("y")) or not numeric(region.get("width")) or not numeric(region.get("height")):continue
   var a=project(region.x,region.y,edge);var b=project(region.x+region.width-1,region.y+region.height-1,edge)
   if not inside(a) or not inside(b) or b.x<a.x or b.y<a.y:continue
   var color=Color("b5a1e8")
   for x in range(a.x,b.x+1):pixel(img,Vector2i(x,a.y),color);pixel(img,Vector2i(x,b.y),color)
   for y in range(a.y,b.y+1):pixel(img,Vector2i(a.x,y),color);pixel(img,Vector2i(b.x,y),color)
   counts.regions+=1
 for row in rows(packet,"nodes",MAX_NODES):
  if not row is Array or row.size()<3 or not numeric(row[2]) or int(row[2])<0 or int(row[2])>=RESOURCE_COLORS.size():continue
  var p=point(row,0,edge,.5)
  if inside(p):pixel(img,p,RESOURCE_COLORS[int(row[2])]);counts.nodes+=1
 for row in rows(packet,"oilFields",MAX_NODES):
  var p=point(row,0,edge,.5)
  if inside(p):diamond(img,p,2,RESOURCE_COLORS[3]);counts.oil+=1
 for row in rows(packet,"authoredSites",MAX_OBJECTS):
  var p=point(row,4,edge)
  if inside(p):square(img,p,2,INK);square(img,p,1,owner_color(row[0],doc,palette));counts.sites+=1
 for row in rows(packet,"authoredUnits",MAX_OBJECTS):
  var p=point(row,4,edge)
  if inside(p):disc(img,p,2,INK);disc(img,p,1,owner_color(row[0],doc,palette));counts.units+=1
 for row in rows(packet,"authoredBerths",MAX_OBJECTS):
  var p=point(row,5,edge)
  if inside(p):diamond(img,p,4,INK,true);diamond(img,p,3,READY,true);counts.berths+=1
 var bases=rows(packet,"bases",12)
 for i in bases.size():
  var p=point(bases[i],0,edge)
  if inside(p):start_mark(img,p,i+1,owner_color(i,doc,palette));counts.starts+=1
 for p in delta:ring(img,p,int(delta[p]),GOLD)
 var result={"image":img,"counts":counts,"compared":compared,"terrainChanges":changed_tiles,"markerChanges":delta.size()}
 if int(doc.get("version",1))>=6 or int(prior.get("document",{}).get("version",1))>=6:result.surfaceChanges=surface_changes
 return result
