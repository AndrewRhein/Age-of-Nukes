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
  for i in raw.size():
   if raw[i]>=128 and appearance[i]>0:image.set_pixel(i%n,i/n,appearance_color(appearance[i],raw[i]<=150))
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
 var image=Image.create_empty(n,n,false,Image.FORMAT_RGB8)
 for y in n:
  for x in n:
   var i=y*n+x
   var tile=raw[i]
   var color:Color=water[tile] if tile<128 else paint[2] if tile<=150 else paint[1]
   if tile>=128 and appearance.size()==n*n and appearance[i]>0:color=appearance_color(appearance[i],tile<=150)
   # Keep the map perimeter flat where the slope samples are clamped.
   if tile>150 and x>0 and y>0 and x<n-1 and y<n-1:
    var light=1.+(relief[2*i]-128)*.0008+(relief[2*i+1]-128)*.00045
    color*=light
   image.set_pixel(x,y,color)
 return image

# Ground types (engine/ground.mjs GROUND, same order): key, name, minimap tint.
const GROUND_TYPES=[["mud","Mud","4a3521"],["tallgrass","Tall grass","7f8a33"],["rough","Rocky ground","7c7468"],["ice","Ice sheet","b5d8ea"],["deepsnow","Deep snow","e8f0fb"],["softsand","Soft sand","e3bd78"],["marsh","Marsh","46552e"],["trail","Dirt trail","96754b"],["craters","Crater field","57483a"],["salt","Salt flat","ece5d6"],["bramble","Brambles","414d22"],["ash","Ash field","37332f"]]
static func ground_codes(info,n)->PackedByteArray:
 var encoded=info.get("ground","")
 if not encoded is String or encoded=="" or encoded.length()>ceili(n*n*4./3.)+4:return PackedByteArray()
 var bytes=Marshalls.base64_to_raw(encoded)
 return bytes if bytes.size()==n*n else PackedByteArray()
static func ground_marks(image,info):
 var n=image.get_width()
 var bytes=ground_codes(info,n)
 for i in bytes.size():
  if bytes[i]>0 and bytes[i]<=GROUND_TYPES.size():image.set_pixel(i%n,i/n,image.get_pixel(i%n,i/n).lerp(Color(GROUND_TYPES[bytes[i]-1][2]),.6))
# Standing detail: each type's script in res://ground/ gets its own tiles.
static func ground_detail(host,bytes:PackedByteArray,n:int,climate:int):
 var tiles={}
 for i in bytes.size():
  if bytes[i]>0 and bytes[i]<=GROUND_TYPES.size():
   if not tiles.has(bytes[i]):tiles[bytes[i]]=PackedInt32Array()
   tiles[bytes[i]].append(i)
 for code in tiles:load("res://ground/"+GROUND_TYPES[code-1][0]+".gd").build(host,tiles[code],n,climate)

static func load_ground():
 # One atlas for every map, decoded and mipmapped once per client.
 var image=Image.new()
 var error=image.load_webp_from_buffer(FileAccess.get_file_as_bytes("res://data/ground.bin"))
 if error!=OK:
  push_error("Failed to load terrain atlas")
  return null
 image.generate_mipmaps()
 return ImageTexture.create_from_image(image)
