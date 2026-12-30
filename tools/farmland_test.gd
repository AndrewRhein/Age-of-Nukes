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
  base_palette=palette.duplicate()
  fog=ImageTexture.create_from_image(clear_sky())
  fx=[]
  for key in ["b:field","crops"]:
   textures[key]=load("res://art/buildings/field.png" if key=="b:field" else "res://art/crops.webp")

 func plot(id,x,z,stage=0,work=0):
  var u=[id,"field",id%2,x,z,0.,0.,200,200,work,0.,0,false,false,stage,"",-100]
  update(u,0.,0.,true)
  return objs[id].sprite.material_override

var failed=0
func check(ok,reason):
 if not ok:
  failed+=1
  printerr(reason)

# An independent rectangle/containment oracle; do not use the renderer's
# farmland dictionary to derive the expected edges.
func expected_edges(center:Vector2i,plots:Dictionary)->Vector4i:
 var result=Vector4i.ZERO
 var origin=center-Vector2i(2,2)
 for side in 4:
  for along in 4:
   var boundary=[Vector2i(-1,along),Vector2i(4,along),Vector2i(along,-1),Vector2i(along,4)][side]
   var tile=origin+boundary
   for other in plots.values():
    if Rect2i(other.center-Vector2i(2,2),Vector2i(4,4)).has_point(tile):
     result[side]|=(other.stage+1)<<(3*along)
     break
 return result

func expect_plots(v,plots:Dictionary,context:String):
 check(v.farmland.size()==plots.size()*16,context+" wrong live footprint")
 for id in plots:
  var actual=v.objs[id].sprite.material_override.get_shader_parameter("edges")
  check(actual==expected_edges(plots[id].center,plots),context+" wrong shared edge at "+str(id))

func four_sides(v):
 var center=Vector2i(224,224)
 for direction in [Vector2i.LEFT,Vector2i.RIGHT,Vector2i.UP,Vector2i.DOWN]:
  var perpendicular=Vector2i(-direction.y,direction.x)
  for offset in range(-3,4):
   v.reset()
   var neighbor=center+direction*4+perpendicular*offset
   var plots={2:{"center":center,"stage":1},3:{"center":neighbor,"stage":3}}
   v.plot(2,center.x,center.y,20)
   v.plot(3,neighbor.x,neighbor.y,100)
   expect_plots(v,plots,"Partial edge "+str(direction)+" offset "+str(offset))
   # Growth must update the existing material and both sides immediately.
   v.plot(3,neighbor.x,neighbor.y,55)
   plots[3].stage=2
   expect_plots(v,plots,"Harvest change")
   v.remove(3)
   plots.erase(3)
   expect_plots(v,plots,"Neighbor removed")

func large_fields(v):
 v.reset()
 var plots={}
 var crop_values=[0,20,55,100]
 # A mixed-growth farming district near the far edge of a 448-tile map.
 for y in 12:
  for x in 12:
   var id=100+y*12+x
   var center=Vector2i(394+x*4,394+y*4)
   var stage=posmod(x+2*y,4)
   plots[id]={"center":center,"stage":stage}
   v.plot(id,center.x,center.y,crop_values[stage])
 expect_plots(v,plots,"144 plots")
 var inner=100+5*12+5
 var center=plots[inner].center
 var material=v.objs[inner].sprite.material_override
 # Undo/replay may turn a completed plot back into a blueprint.
 v.plot(inner,center.x,center.y,0,40)
 plots.erase(inner)
 expect_plots(v,plots,"Blueprint excludes former plot")
 v.plot(inner,center.x,center.y,100)
 plots[inner]={"center":center,"stage":3}
 check(v.objs[inner].sprite.material_override!=material,"Blueprint retained stale field material")
 expect_plots(v,plots,"Rebuilt inner plot")
 check(v.farmland.size()==2304,"Mixed farming district did not retain exact 2304 occupied tiles")
 # A restored/reused field ID must leave no ghost neighbor at the old site.
 var moved=Vector2i(389,389)
 v.plot(inner,moved.x,moved.y,55)
 plots[inner]={"center":moved,"stage":2}
 expect_plots(v,plots,"Reused plot moved")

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
 four_sides(v)
 large_fields(v)
 v.reset()
 check(v.farmland.is_empty(),"Old plots survived reset")
 v.db.catalog.erase("field")
 var fallback=v.plot(1,24,24,60)
 check(fallback.get_shader_parameter("grid")==Vector2(2,2) and fallback.get_shader_parameter("growth")==2,"Fallback crop sheet")
 v.scene.free()
 if not failed:print("Pass: four growth stages, all 28 compass/offset joins, 144 mixed-growth plots, harvest, removal, replay, reset and fallback art")
 quit(1 if failed else 0)
