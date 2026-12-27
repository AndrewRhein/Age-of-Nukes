extends SceneTree
# Rolling ground: level light and height on water and beaches, hills inland,
# the same layout for the same map, and quick to lay out on the largest map.
func _initialize():call_deferred("run")
func run():
 var world=Node3D.new()
 root.add_child(world)
 var vis=preload("res://visuals.gd").new(world)
 var n=312
 vis.resize_map(n)
 var raw=PackedByteArray()
 raw.resize(n*n)
 for y in n:for x in n:
  var d=Vector2(x-100,y-150).length()
  raw[y*n+x]=200 if d>30 else (140 if d>26 else 60)
 var t0=Time.get_ticks_usec()
 var a=vis.hills(raw).get_image()
 var ms=(Time.get_ticks_usec()-t0)/1000.
 var b=vis.hills(raw).get_image()
 if a.get_data()!=b.get_data():return fail("same map gave other hills")
 for p in [Vector2i(100,150),Vector2i(128,150),Vector2i(100,122)]:
  var c=a.get_pixelv(p)
  if absf(c.r-128./255.)>.01 or absf(c.g-128./255.)>.01:return fail("hills on water or sand at %s"%p)
 var light={}
 var high={}
 for y in range(40,n-40,3):for x in range(200,n-20,3):
  var c=a.get_pixel(x,y)
  light[roundi(c.r*20.)]=true
  high[roundi(c.g*20.)]=true
 if light.size()<5 or high.size()<5:return fail("inland ground is level")
 if ms>400.:return fail("laying out the hills took %.0f ms"%ms)
 print("Pass: level shores, inland hills, the same each time, %.0f ms on the largest map"%ms)
 quit()
func fail(msg):
 printerr("HILLS: "+msg)
 quit(1)
