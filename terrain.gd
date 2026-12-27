extends RefCounted
# Visual surfaces are independent of the pathing/vegetation biome. Match,
# replay and setup preview receive the same map number from the engine.
const PAINT={
 "grass":[0,"496432","b4a562"],
 "dead_grass":[1,"997946","c2a168"],
 "desert":[2,"c9a866","d2b77a"],
 "snow":[3,"aabccb","8a948b"]
}
const MAP_PAINT={1:"snow",2:"dead_grass"}

static func style(info):
 var fallback="desert" if info.get("biome","")=="desert" else "grass"
 var key=info.get("surface",MAP_PAINT.get(int(info.get("map",-1)),fallback))
 var paint=PAINT.get(key,PAINT[fallback])
 return [paint[0],Color(paint[1]),Color(paint[2])]

static func load_ground():
 # One atlas for every map, decoded and mipmapped once per client.
 var image=Image.new()
 var error=image.load_webp_from_buffer(FileAccess.get_file_as_bytes("res://data/ground.bin"))
 if error!=OK:
  push_error("Failed to load terrain atlas")
  return null
 image.generate_mipmaps()
 return ImageTexture.create_from_image(image)
