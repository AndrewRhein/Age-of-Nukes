extends SceneTree
const Vis=preload("res://visuals.gd")
const Ground=preload("res://terrain.gd")
# Independent exact former noise/stencil loop, used by native match
# entry and RG8 byte parity. No scratch prototype files required.
class Reference:
 static func bake(raw:PackedByteArray,mapn:int,out:PackedByteArray):
  var noise=FastNoiseLite.new()
  noise.noise_type=FastNoiseLite.TYPE_SIMPLEX_SMOOTH
  noise.seed=hash(raw)
  noise.frequency=1./32.
  noise.fractal_type=FastNoiseLite.FRACTAL_FBM
  noise.fractal_octaves=3
  noise.fractal_gain=.35
  # Land a few tiles in from the water, soft at the edges.
  var mask=Image.create_from_data(mapn,mapn,false,Image.FORMAT_L8,raw)
  var coarse=maxi(8,mapn/6)
  mask.resize(coarse,coarse,Image.INTERPOLATE_BILINEAR)
  mask.resize(mapn,mapn,Image.INTERPOLATE_BILINEAR)
  var keep=mask.get_data()
  var h=PackedFloat32Array()
  h.resize(mapn*mapn)
  for y in mapn:
   for x in mapn:
    var i=y*mapn+x
    h[i]=noise.get_noise_2d(x,y)
  out.resize(mapn*mapn*2)
  # Height increases against the light on a sun-facing slope.
  var sun=Vector2(-1.,.42).normalized()
  var shore_lut=PackedFloat64Array()
  shore_lut.resize(256)
  for v in 256:
   var s=clampf((v-152.)/42.,0.,1.)
   shore_lut[v]=s*s*(3.-2.*s)
  var left=PackedInt32Array()
  var right=PackedInt32Array()
  left.resize(mapn)
  right.resize(mapn)
  for x in mapn:
   left[x]=maxi(x-2,0)
   right[x]=mini(x+2,mapn-1)
  for y in mapn:
   var row=y*mapn
   var below=mini(y+2,mapn-1)*mapn
   var above=maxi(y-2,0)*mapn
   for x in mapn:
    var i=row+x
    var shore=shore_lut[keep[i]]
    if shore==0.:
     out[2*i]=128
     out[2*i+1]=128
     continue
    var gx=h[row+right[x]]-h[row+left[x]]
    var gy=h[below+x]-h[above+x]
    # Dry land is 200 in the terrain bytes, beaches 140: full hills from
    # about two tiles inland, none on the sand.
    out[2*i]=clampi(roundi(128.+(gx*sun.x+gy*sun.y)*520.*shore),0,255)
    out[2*i+1]=clampi(roundi(128.+h[i]*127.*shore),0,255)
  return out
const New=preload("res://terrain_relief.gd")
class Field extends Vis:
 var candidate=false
 func _init(which,assets,data):
  candidate=which
  scene=Node3D.new()
  db=data;unit_defs=db.types
  textures=assets.duplicate()
  for c in db.colors:
   base_palette.append(Color(c));base_mats.append(StandardMaterial3D.new())
  palette=base_palette.duplicate();team_mats=base_mats.duplicate()
  shadow_plane.size=Vector2.ONE
  fog=ImageTexture.create_from_image(clear_sky())
 # Native entry allocates/warms all generic terrain resources; only the
 # unrelated large nation asset preload is omitted in this fixture.
 func art_of(_civ):return {}
 func hills(raw,out=PackedByteArray()):
  if candidate:return super.hills(raw,out)
  Reference.bake(raw,mapn,out)
  return ImageTexture.create_from_image(Image.create_from_data(mapn,mapn,false,Image.FORMAT_RG8,out))
var failures=0
func check(ok,label):
 if not ok:
  failures+=1
  if failures<16:printerr("Relief entry: "+label)
func exact_img(a:Image,b:Image)->bool:
 return a!=null and b!=null and a.get_size()==b.get_size() and a.get_format()==b.get_format() and a.get_data()==b.get_data()
func exact(a,b):
 check(a.mapn==b.mapn and a.roster==b.roster and a.local_seat==b.local_seat and a.desert==b.desert,"match map/roster metadata")
 check(exact_img(a.terrain,b.terrain),"terrain byte image")
 check(a.surface.position==b.surface.position and a.surface.mesh.size==b.surface.mesh.size and a.surface.mesh.get_aabb()==b.surface.mesh.get_aabb(),"plane size/position/bounds")
 check(a.surface.mesh.surface_get_arrays(0)==b.surface.mesh.surface_get_arrays(0),"native plane geometry")
 var ma=a.surface.material_override;var mb=b.surface.material_override
 check(ma.shader==mb.shader,"unchanged ground material shader")
 for key in ["ground","materials","climate","editor_map_edge","has_authored_surface","feather_authored_surface"]:
  check(ma.get_shader_parameter(key)==mb.get_shader_parameter(key),"material "+key)
 for key in ["land","hills","visibility_map","authored_surface"]:
  var x=ma.get_shader_parameter(key);var y=mb.get_shader_parameter(key)
  if x!=null and y!=null:check(exact_img(x.get_image(),y.get_image()),"material texture "+key)
  else:check(x==y,"material absent "+key)
 check(exact_img(a.forest.image,b.forest.image) and exact_img(a.mini.get_image(),b.mini.get_image()),"native minimap after forest/cliffs")
 check(a.forest.trees==b.forest.trees and a.discovered_wells==b.discovered_wells,"forest/well metadata")
 check(a.editor_surface_bytes==b.editor_surface_bytes,"authored appearance bytes")
func dispose(a):
 a.scene.free()
 a.crowd=null;a.outlines=null;a.scene=null
func summary(t:Array):
 t.sort();return "%.3f/%.3f/%.1f"%[t[t.size()/2]/1000.,t[ceili(t.size()*.95)-1]/1000.,t.reduce(func(a,b):return a+b,0)/1000.]
func raw_controls():
 var rng=RandomNumberGenerator.new();rng.seed=355
 for n in [1,2,7,8,9,16,184,448]:
  for mode in 7:
   var raw=PackedByteArray();raw.resize(n*n)
   for y in n:
    for x in n:
     var i=y*n+x
     match mode:
      0:raw[i]=200
      1:raw[i]=90
      2:raw[i]=152 if (x+y)%2 else 153
      3:raw[i]=rng.randi_range(0,255)
      4:raw[i]=200 if x<3 or y<3 or x>=n-3 or y>=n-3 else 60
      5:raw[i]=200 if (x==n/2 and y==n/2) else 60
      6:raw[i]=200 if y%5==0 and (x%8<3) else 120
   var a=PackedByteArray([1,2]);var b=PackedByteArray([3,4,5])
   Reference.bake(raw,n,a);New.bake(raw,n,b)
   check(a==b and a.size()==n*n*2,"exact RG8 "+str([n,mode]))
func run():
 raw_controls()
 var fixture=OS.get_environment("AON_RELIEF_ENTRY_FIXTURE")
 var cases=JSON.parse_string(FileAccess.get_file_as_string(fixture)) if not fixture.is_empty() else null
 if not cases is Dictionary or not cases.has("small-heartland") or not cases.has("caribbean"):
  printerr("Generate real local fixture with node tools/terrain_relief_entry_fixture.mjs");quit(1);return
 var data=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var assets={"grass":load("res://art/grass.webp"),"ground_atlas":Ground.load_ground(),"b:oilfield":load("res://art/buildings/oilfield.png")}
 if assets.values().has(null):
  printerr("Import the existing native terrain assets before the test");quit(1);return
 var bench=OS.get_environment("AON_RELIEF_ENTRY_BENCH")=="1"
 for name in cases:
  var info=cases[name]
  var results=[[],[]];var hills=[[],[]]
  for rep in (21 if bench else 1):
   var fields=[Field.new(false,assets,data),Field.new(true,assets,data)]
   for v in fields:root.add_child(v.scene)
   for k in ([0,1] if rep%2==0 else [1,0]):
    var v=fields[k]
    var t=Time.get_ticks_usec()
    v.battlefield(info)
    results[k].append(Time.get_ticks_usec()-t);hills[k].append(v.hills_usec)
   exact(fields[0],fields[1])
   for v in fields:dispose(v)
  if bench:print(name," entry old ",summary(results[0])," new ",summary(results[1])," ms | relief old ",summary(hills[0])," new ",summary(hills[1]))
 # Actual current appearance mask paths (same geometry with valid paint
 # and malformed mask deliberately ignored by the unchanged material logic).
 var base=cases["small-heartland"]
 var n=int(base.n)
 var mask=PackedByteArray();mask.resize(n*n);mask.fill(4)
 for encoded in [Marshalls.raw_to_base64(mask),Marshalls.raw_to_base64(PackedByteArray([7])),12]:
  var info=base.duplicate(true);info.surfaceMask=encoded
  var fields=[Field.new(false,assets,data),Field.new(true,assets,data)]
  for v in fields:root.add_child(v.scene);v.battlefield(info,"snow")
  exact(fields[0],fields[1])
  for v in fields:dispose(v)
 if not failures:print("Pass: exact relief bytes and real native generic battlefield entry terrain/material/mesh/minimap/forest across ordinary land/water/geographic maps, valid and malformed appearance")
 quit(int(failures>0))
func _initialize():call_deferred("run")
