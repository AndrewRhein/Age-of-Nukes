extends SceneTree
const Nature=preload("res://nature.gd")
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func build(fog):
 var grove=Nature.new(fog)
 for kind in range(14):
  var stages=4 if kind==9 else 3 if kind in [8,10] else 2
  for stage in stages:grove.model(kind,stage)
 for kind in [0,4,11]:grove.canopy(kind)
 return grove
func _initialize():
 call_deferred("run")
func exercise(a,b):
 var start=Time.get_ticks_usec()
 var first=build(a)
 var cold=Time.get_ticks_usec()-start
 var samples=[]
 var proof=0
 for i in range(7):
  start=Time.get_ticks_usec()
  var next=build(b)
  samples.append(Time.get_ticks_usec()-start)
  check(first.material!=next.material and first.material.get_shader_parameter("sight")==a and next.material.get_shader_parameter("sight")==b,"Scene shader or fog incorrectly shared")
  check(first.material.get_shader_parameter("grain")==next.material.get_shader_parameter("grain"),"Immutable grain texture duplicated")
  for key in first.models:
   check(first.models[key]==next.models[key],"Duplicate procedural mesh "+str(key))
   proof+=1
  for family in first.canopies:
   check(first.canopies[family]!=next.canopies[family] and first.canopies[family].albedo_texture==next.canopies[family].albedo_texture,"Shared editable material or duplicate immutable canopy")
  next=null
 check(proof==7*32 and first.models.size()==32,"Incomplete tested nature resource set")
 samples.sort()
 print("Cold/all 32 meshes + 4 textures usec=",cold,"; warm median=",samples[3]," across 7 second-grove openings")
 # Preserve fingerprints without retaining any actual resource objects.
 var mesh_hashes={}
 for key in first.models:
  mesh_hashes[key]=hash(first.models[key].surface_get_arrays(0))
 var grain_bytes=first.material.get_shader_parameter("grain").get_image().get_data()
 var canopy_bytes={}
 for family in first.canopies:
  canopy_bytes[family]=first.canopies[family].albedo_texture.get_image().get_data()
 return [mesh_hashes,grain_bytes,canopy_bytes]

func run():
 var a=ImageTexture.create_from_image(Image.create_empty(8,8,false,Image.FORMAT_L8))
 var b=ImageTexture.create_from_image(Image.create_empty(16,16,false,Image.FORMAT_L8))
 var snapshots=exercise(a,b)
 for i in range(3):await process_frame
 for key in Nature.shared_models:
  check(Nature.shared_models[key].get_ref()==null,"Mesh weak cache retained dead object")
 check(Nature.shared_grain.get_ref()==null,"Grain weak cache retained dead object")
 for family in Nature.shared_canopy_textures:
  check(Nature.shared_canopy_textures[family].get_ref()==null,"Canopy weak cache retained dead object")
 var fresh=build(a)
 for key in fresh.models:
  check(hash(fresh.models[key].surface_get_arrays(0))==snapshots[0][key],"Rebuilt mesh geometry changed")
 check(fresh.material.get_shader_parameter("grain").get_image().get_data()==snapshots[1],"Rebuilt grain bytes changed")
 for family in fresh.canopies:
  check(fresh.canopies[family].albedo_texture.get_image().get_data()==snapshots[2][family],"Rebuilt canopy bytes changed")
 check(Nature.shared_models.size()<=56 and Nature.shared_canopy_textures.size()==3,"Unbounded cache keys")
 if failures==0:print("Pass: shared immutable nature geometry and texture data, separate scene materials/fog, weak-resource lifetime and exact deterministic recreation")
 quit(int(failures>0))

