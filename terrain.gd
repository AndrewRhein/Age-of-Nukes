extends RefCounted
# Visual surfaces are independent of the pathing/vegetation biome. Match,
# replay and setup preview receive the same map number from the engine.
const PAINT={
 "grass":[0,"496432","b4a562"],
 "dead_grass":[1,"997946","c2a168"],
 "desert":[2,"c9a866","d2b77a"],
 "snow":[3,"aabccb","8a948b"]
}
const MAP_PAINT={1:"snow",2:"dead_grass",13:"snow"}
const SURFACES=["auto","grass","dead_grass","desert","snow"]
const SURFACE_NAMES=["Map default","Green grass","Dry grass","Desert sand","Snow"]
const EDGE_STYLES=["smooth","crisp"]
const EDGE_NAMES=["Smooth","Crisp"]
static func edge_preference(value):return value if value is String and value in EDGE_STYLES else "smooth"
static func read_edges(cfg:ConfigFile):return edge_preference(cfg.get_value("options","terrain_edges","smooth"))
static func write_edges(cfg:ConfigFile,value):cfg.set_value("options","terrain_edges",edge_preference(value))

static func preference(value):
 return value if value is String and value in SURFACES else "auto"

static func style(info,local_surface="auto"):
 var fallback="desert" if info.get("biome","")=="desert" else "grass"
 var key=info.get("surface",MAP_PAINT.get(int(info.get("map",-1)),fallback))
 # A local appearance preference never changes the terrain bytes, the
 # resource biome, visibility, match setup or another client's view.
 var preferred=preference(local_surface)
 if preferred!="auto":key=preferred
 var paint=PAINT.get(key,PAINT[fallback])
 return [paint[0],Color(paint[1]),Color(paint[2])]

# Setup thumbnails have only four material colors. Fill contiguous spans
# instead of allocating a Color and calling set_pixel for each tile.
# The old RGBA8 palette and tile thresholds remain byte-for-byte identical.
# R8 codes 0=map/local default; 1–4=the exact four installed appearances.
const AUTHORED=["grass","dead_grass","desert","snow"]
static func surface_mask(info,n):
 var encoded=info.get("surfaceMask","")
 if not encoded is String or encoded.length()>ceili(n*n*4./3.)+4:return PackedByteArray()
 var bytes=Marshalls.base64_to_raw(encoded)
 if bytes.size()!=n*n:return PackedByteArray()
 var count=0
 for i in 5:count+=bytes.count(i)
 return bytes if count==bytes.size() else PackedByteArray()
static func valid_surface_packet(packet,doc,n):
 if int(doc.get("version",1))<6:return not doc.has("surfaces") and not packet.has("surfaceMask")
 var runs=doc.get("surfaces")
 if not runs is Array:return false
 if runs.is_empty():return not packet.has("surfaceMask")
 var bytes=surface_mask(packet,n)
 if bytes.size()!=n*n:return false
 var expected=PackedByteArray();expected.resize(n*n)
 for row in runs:
  if not row is Array or row.size()!=4:return false
  var x=int(row[0]);var y=int(row[1]);var length=int(row[2]);var code=AUTHORED.find(row[3])+1
  if x<0 or y<0 or y>=n or length<1 or x+length>n or code<=0:return false
  for i in range(x+y*n,x+y*n+length):expected[i]=code
 return expected==bytes
static func appearance_color(code,shore=false):
 if code<1 or code>AUTHORED.size():return Color.TRANSPARENT
 var value=PAINT[AUTHORED[code-1]]
 return Color(value[2] if shore else value[1])
# Cache every valid appearance color once; unexpected nonzero mask bytes
# retain the old transparent fallback rather than introducing a new color.
static func appearance_palette(base:Color,shore:bool)->PackedColorArray:
 var colors=PackedColorArray()
 colors.resize(256)
 colors.fill(Color.TRANSPARENT)
 colors[0]=base
 for code in range(1,AUTHORED.size()+1):colors[code]=appearance_color(code,shore)
 return colors
static func preview(raw:PackedByteArray,n:int,paint,appearance=PackedByteArray())->Image:
 if n<=0 or raw.size()!=n*n:return null
 var image=Image.create_empty(n,n,false,Image.FORMAT_RGBA8)
 var colors=[Color("0b2f49"),Color("15506a"),paint[2],paint[1]]
 var classes=PackedByteArray()
 classes.resize(256)
 for t in 256:classes[t]=0 if t<=75 else 1 if t<128 else 2 if t<=150 else 3
 for y in n:
  var row=y*n
  var first=0
  var previous=classes[raw[row]]
  for x in range(1,n):
   var next=classes[raw[row+x]]
   if next!=previous:
    image.fill_rect(Rect2i(first,y,x-first,1),colors[previous])
    first=x
    previous=next
  image.fill_rect(Rect2i(first,y,n-first,1),colors[previous])
 if appearance.size()==n*n:
  var land=appearance_palette(paint[1],false)
  var beach=appearance_palette(paint[2],true)
  for y in n:
   var row=y*n
   for x in n:
    var i=row+x
    var code=appearance[i]
    if code==0 or raw[i]<128:continue
    image.set_pixel(x,y,beach[code] if raw[i]<=150 else land[code])
 return image

# The same existing cliff tint marks actual collision cells in the setup
# thumbnail and minimap. No visual recolour changes the underlying terrain.
static func cliff_marks(image,runs):
 for run in runs:
  for tile in run:
   var p=Vector2i(int(tile[0]),int(tile[1]))
   if p.x>=0 and p.y>=0 and p.x<image.get_width() and p.y<image.get_height():image.set_pixelv(p,Color("635746"))

# Match the world surface without generating a second noise field or
# reading the hills texture back from the GPU. Forest stores these colors
# underneath trees so clearing a tree restores the exact terrain.
static func minimap(raw:PackedByteArray,n:int,paint,relief:PackedByteArray,appearance=PackedByteArray()):
 var water=PackedColorArray()
 for depth in 128:
  var blue=Color("092741").lerp(Color("175677"),smoothstep(0.,90.,depth))
  water.append(blue.lerp(Color("358897"),smoothstep(85.,127.,depth)))
 var land=appearance_palette(paint[1],false)
 var beach=appearance_palette(paint[2],true)
 var has_appearance=appearance.size()==n*n
 var image=Image.create_empty(n,n,false,Image.FORMAT_RGB8)
 for y in n:
  var row=y*n
  var inner_y=y>0 and y<n-1
  for x in n:
   var i=row+x
   var tile=raw[i]
   if tile<128:
    image.set_pixel(x,y,water[tile])
    continue
   var code=appearance[i] if has_appearance else 0
   if tile<=150:
    image.set_pixel(x,y,beach[code])
    continue
   var color=land[code]
   # Keep the map perimeter flat where the slope samples are clamped.
   if inner_y and x>0 and x<n-1:
    var light=1.+(relief[2*i]-128)*.0008+(relief[2*i+1]-128)*.00045
    color*=light
   image.set_pixel(x,y,color)
 return image

static func load_ground():
 # One atlas for every map, decoded and mipmapped once per client.
 var image=Image.new()
 var error=image.load_webp_from_buffer(FileAccess.get_file_as_bytes("res://data/ground.bin"))
 if error!=OK:
  push_error("Failed to load terrain atlas")
  return null
 image.generate_mipmaps()
 return ImageTexture.create_from_image(image)

