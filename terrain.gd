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
static func preview(raw:PackedByteArray,n:int,paint)->Image:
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
static func minimap(raw:PackedByteArray,n:int,paint,relief:PackedByteArray):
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
   # Keep the map perimeter flat where the slope samples are clamped.
   if tile>150 and x>0 and y>0 and x<n-1 and y<n-1:
    var light=1.+(relief[2*i]-128)*.0008+(relief[2*i+1]-128)*.00045
    color*=light
   image.set_pixel(x,y,color)
 return image

# Preserve the complete four original climate quadrants at base resolution.
# Separate mip chains keep snow/sand/grass/straw from bleeding into each
# other at the strategic camera's low LODs. No extra disk art or sampler.
static var ground_layers:Texture2DArray

static func prepare_ground_layers(image:Image)->Array[Image]:
 var layers:Array[Image]=[]
 if not image or image.is_empty():return layers
 if image.is_compressed() and image.decompress()!=OK:return layers
 var size=image.get_size()
 if size.x<2 or size.y<2 or size.x%2 or size.y%2:return layers
 var side=Vector2i(size.x/2,size.y/2)
 for row in 2:
  for col in 2:
   var piece=image.get_region(Rect2i(Vector2i(col,row)*side,side))
   piece.convert(Image.FORMAT_RGB8)
   piece.generate_mipmaps()
   layers.append(piece)
 return layers

static func load_ground():
 # Decode the original art once and retain one four-layer GPU resource.
 if ground_layers:return ground_layers
 var image=Image.new()
 var error=image.load_webp_from_buffer(FileAccess.get_file_as_bytes("res://data/ground.bin"))
 if error!=OK:
  push_error("Failed to load terrain atlas")
  return null
 var layers=prepare_ground_layers(image)
 if layers.size()!=4:
  push_error("Invalid terrain climate quadrants")
  return null
 var bank=Texture2DArray.new()
 if bank.create_from_images(layers)!=OK:
  push_error("Failed to create isolated terrain climate layers")
  return null
 ground_layers=bank
 return ground_layers
