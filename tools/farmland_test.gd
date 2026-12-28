extends SceneTree

# Use the real renderer and baked frames without loading the rest of the army.
class Plots extends "res://visuals.gd":
 func _init():
  scene=Node3D.new()
  db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
  unit_defs=db.types
  nation_art[0]={}
  roster=[{"civ":0},{"civ":0}]
  palette=[Color.WHITE,Color.RED]
  fog=ImageTexture.create_from_image(clear_sky())
  fx=[]
  for key in ["b:field","crops"]:
   var img=Image.load_from_file("res://art/buildings/field.png" if key=="b:field" else "res://art/crops.webp")
   img.generate_mipmaps()
   textures[key]=ImageTexture.create_from_image(img)

 func plot(id,x,z,stage=0,work=0):
  var u=[id,"field",id%2,x,z,0.,0.,200,200,work,0.,0,false,false,stage,"",-100]
  update(u,0.,0.,true)
  return objs[id].sprite.material_override

var failed=0
func check(ok,reason):
 if not ok:
  failed+=1
  printerr(reason)

func _init():
 var v=Plots.new()
 var home=v.plot(2,40,40)
 check(v.farmland.size()==16 and v.objs[2].sprite.scale==Vector3.ONE*4,"Wrong field extents")
 check(home.get_shader_parameter("edges")==Vector4i.ZERO,"Standalone plot has neighbors")
 check(home.get_shader_parameter("sight")==v.fog,"Field lost sight mask")
 check(home.get_shader_parameter("crops")==v.textures["b:field"],"Lost contributor art")
 var east=v.plot(3,44,40,100)
 # Each tile uses three bits, with 1 for plowed and 4 for ripe.
 check(home.get_shader_parameter("edges")==Vector4i(0,0x924,0,0),"Ripe east join")
 check(east.get_shader_parameter("edges")==Vector4i(0x249,0,0,0),"Plowed west join")
 for crop in [0,19,20,54,55,99,100,125,149,0]:
  var stage=0 if crop<20 else 1 if crop<55 else 2 if crop<100 else 3
  check(v.plot(2,40,40,crop)==home,"Reallocated plot on growth")
  check(home.get_shader_parameter("growth")==stage,"Wrong growth frame")
  check(east.get_shader_parameter("edges").x==0x249*(stage+1),"Stale neighbor after harvest")
 var north=v.plot(4,42,36,55)
 check(north.get_shader_parameter("edges").w==1+8+4*64+4*512,"Two plots on a staggered side")
 check(home.get_shader_parameter("edges").z==3*64+3*512,"Offset join covered bare ground")
 v.remove(3)
 check(home.get_shader_parameter("edges").y==0 and north.get_shader_parameter("edges").w==9,"Lost plot still joined")
 v.plot(4,42,36,0,40)
 check(home.get_shader_parameter("edges")==Vector4i.ZERO and v.farmland.size()==16,"Replay blueprint joined live crops")
 v.plot(4,42,36)
 v.plot(4,44,44)
 check(home.get_shader_parameter("edges")==Vector4i.ZERO,"Diagonal corner counted as a join")
 v.reset()
 check(v.farmland.is_empty(),"Old plots survived reset")
 v.db.catalog.erase("field")
 var fallback=v.plot(1,24,24,60)
 check(fallback.get_shader_parameter("grid")==Vector2(2,2) and fallback.get_shader_parameter("growth")==2,"Fallback crop sheet")
 v.scene.free()
 if not failed:print("Pass: four growth stages, full and partial joins, harvest, removal, replay, reset and fallback art")
 quit(1 if failed else 0)
