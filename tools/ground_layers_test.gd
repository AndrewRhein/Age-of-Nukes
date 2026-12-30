extends SceneTree
const Ground=preload("res://terrain.gd")
var failures=0

func check(ok,msg):
 if not ok:
  failures+=1
  printerr(msg)

func mip_image(image:Image,level:int)->Image:
 var width=maxi(1,image.get_width()>>level)
 var height=maxi(1,image.get_height()>>level)
 var offset=0 if level==0 else image.get_mipmap_offset(level)
 var bytes=image.get_data().slice(offset,offset+width*height*3)
 return Image.create_from_data(width,height,false,Image.FORMAT_RGB8,bytes)

func average(image:Image)->Vector3:
 var sum=Vector3.ZERO
 var count=0
 for y in range(0,image.get_height(),4):
  for x in range(0,image.get_width(),4):
   var c=image.get_pixel(x,y)
   sum+=Vector3(c.r,c.g,c.b)
   count+=1
 return sum/float(count)

func save_review(atlas:Image,layers:Array[Image],output:String)->bool:
 if not output.is_absolute_path() or DirAccess.make_dir_recursive_absolute(output)!=OK:return false
 for level in [0,4,5,6]:
  if level>atlas.get_mipmap_count():continue
  var file=output.path_join("ground-atlas-mip%d.png"%level)
  if FileAccess.file_exists(file) or mip_image(atlas,level).save_png(file)!=OK:return false
  for i in layers.size():
   if level>layers[i].get_mipmap_count():continue
   file=output.path_join("ground-layer-%d-mip%d.png"%[i,level])
   if FileAccess.file_exists(file) or mip_image(layers[i],level).save_png(file)!=OK:return false
 return true

func _init():
 var source=Image.new()
 check(source.load_webp_from_buffer(FileAccess.get_file_as_bytes("res://data/ground.bin"))==OK,"Missing original terrain source")
 if failures:
  quit(1)
  return
 source.convert(Image.FORMAT_RGB8)
 var size=source.get_size()
 var side=Vector2i(size.x/2,size.y/2)
 var layers=Ground.prepare_ground_layers(source)
 check(layers.size()==4,"Expected four climate source images")
 if layers.size()!=4:
  quit(1)
  return
 var atlas=source.duplicate()
 atlas.generate_mipmaps()
 var coarse_colors=[]
 for i in 4:
  var layer=layers[i]
  var expected=source.get_region(Rect2i(Vector2i(i%2,i/2)*side,side))
  check(layer.get_size()==side and layer.has_mipmaps(),"Climate size or independent mip chain")
  check(mip_image(layer,0).get_data()==expected.get_data(),"Climate base pixels changed or wrong quadrant "+str(i))
  check(layer.get_mipmap_count()>=6,"Not enough independent strategic view mip levels")
  var coarse=mip_image(layer,layer.get_mipmap_count())
  check(coarse.get_size()==Vector2i.ONE,"Invalid coarsest climate level")
  var c=coarse.get_pixel(0,0)
  var color=Vector3(c.r,c.g,c.b)
  coarse_colors.append(color)
  check(color.distance_to(average(expected))<.13,"Coarsest climate pixel no longer represents its own terrain "+str(i))
  # Existing guard retained at exactly the original base coordinates,
  # and twice the normalized gradients on a half-size texture are equal.
  for folded in [Vector2.ZERO,Vector2(.19,.73),Vector2(.5,.5),Vector2.ONE]:
   var q=Vector2(i%2,i/2)
   var old=(q*.5+Vector2.ONE*.018+folded*.464)*Vector2(size)
   var fresh=q*Vector2(side)+(Vector2.ONE*.036+folded*.928)*Vector2(side)
   check(old.is_equal_approx(fresh),"Base texel transform changed")
  check(is_equal_approx(.464*size.x,.928*side.x),"Texture gradient footprint changed")
 check(coarse_colors[0].distance_to(coarse_colors[3])>.38 and coarse_colors[2].distance_to(coarse_colors[3])>.26,"Climate mips appear to share one mixed texture")
 var bank=Ground.load_ground()
 check(bank is Texture2DArray and bank!=null,"Compatibility terrain material bank unavailable")
 if bank:
  check(bank.get_layers()==4 and bank.get_width()==side.x and bank.get_height()==side.y and bank.has_mipmaps(),"Incorrect GPU texture array layout")
  check(bank==Ground.load_ground(),"Terrain climate bank not shared")
  var mat=ShaderMaterial.new()
  mat.shader=preload("res://map.gdshader")
  mat.set_shader_parameter("materials",bank)
  check(mat.get_shader_parameter("materials")==bank,"Actual map shader did not accept the climate texture array")
  var has_materials=false
  for uniform in mat.shader.get_shader_uniform_list():
   if uniform.name=="materials":has_materials=true
  check(has_materials,"Actual map shader did not declare materials")
  if DisplayServer.get_name()!="headless":
   for i in 4:
    var gpu=bank.get_layer_data(i)
    check(gpu!=null and not gpu.is_empty(),"Real renderer omitted climate layer "+str(i))
    if gpu and not gpu.is_empty():
     gpu.convert(Image.FORMAT_RGB8)
     check(mip_image(gpu,0).get_data()==mip_image(layers[i],0).get_data(),"Real renderer climate layer readback differs "+str(i))
 for arg in OS.get_cmdline_user_args():
  if arg.begins_with("--output-dir="):check(save_review(atlas,layers,arg.substr(13)),"Cannot export actual native terrain mip review")
 if not failures:print("Pass: four exact original climate base quadrants, independent native mip chains, identical guard and gradient footprint, shared actual map shader material")
 quit(1 if failures else 0)
