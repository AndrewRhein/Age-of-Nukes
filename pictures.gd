extends Node
# Takes pictures of vehicles for the batches in crowd.gd. The camera of a match
# never zooms, so every tank is drawn at one size, and one set of pictures from
# all sides replaces its model: the same look for a hundredth of the work.
#
# A kind is photographed when it first comes into view, a sheet at a time, on
# the player's own graphics card. Nothing is stored on disk. Until its sheets
# are ready, and whenever the view is closer than the pictures are sharp, the
# batch draws the model itself.
const ACROSS=8
const DOWN=8
const FRAMES=ACROSS*DOWN
# Screen pixels of a tile at the zoom of a match, and a little to spare.
const SHARP=46.16*1.2
# Stop taking new pictures here. Later kinds stay models.
const MOST_BYTES=320*1024*1024
const TOWARD=Vector3(.612372,.5,.612372)
const RIGHT=Vector3(.707107,0.,-.707107)
const UP=Vector3(-.353553,.866025,-.353553)

class Album:
 var paint:ImageTexture
 var solid:ImageTexture
 var middle:Vector3
 var half:Vector3

var albums={}
var waiting=[]
var bytes=0
var studio:SubViewport
var eye:Camera3D
var stage:Node3D
var lens:ShaderMaterial
var job=null
var pass_no=0
var frames_left=0
var print_task=-1
var print_image:Image

func _ready():
 studio=SubViewport.new()
 studio.own_world_3d=true
 studio.transparent_bg=true
 studio.msaa_3d=Viewport.MSAA_4X
 studio.render_target_update_mode=SubViewport.UPDATE_DISABLED
 add_child(studio)
 eye=Camera3D.new()
 eye.projection=Camera3D.PROJECTION_ORTHOGONAL
 eye.near=.1
 eye.far=200.
 studio.add_child(eye)
 stage=Node3D.new()
 studio.add_child(stage)

# The pictures of one part, null while queued, or false when this part
# must stay a model (e.g. headless, over budget, or an unusable photograph).
func of(mesh,material):
 var key=[mesh,material.get_shader_parameter("tops")]
 if albums.has(key):return albums[key]
 if DisplayServer.get_name()=="headless" or bytes>=MOST_BYTES:
  albums[key]=false
  return false
 albums[key]=null
 waiting.append([key,mesh,material])
 return null

func busy():return job!=null or not waiting.is_empty()

func _process(_dt):
 if not RenderingServer.render_loop_enabled:return
 if job==null:
  if waiting.is_empty():return
  if bytes>=MOST_BYTES:
   # Pending requests cannot complete now. The frame-time harness waits for
   # busy() to clear before measuring the match, so do not strand the queue.
   for request in waiting:albums[request[0]]=false
   waiting.clear()
   return
  start(waiting.pop_front())
  return
 if print_task>=0:
  if not WorkerThreadPool.is_task_completed(print_task):return
  WorkerThreadPool.wait_for_task_completion(print_task)
  print_task=-1
  keep(print_image)
  print_image=null
  return
 frames_left-=1
 if frames_left>0:return
 print_image=studio.get_texture().get_image()
 var form=Image.FORMAT_RGBA8 if pass_no==0 else Image.FORMAT_RG8
 var picture=print_image
 print_task=WorkerThreadPool.add_task(func():
  picture.convert(form)
  picture.generate_mipmaps())

func keep(image:Image):
 # A card that cannot take pictures keeps drawing the models. So does one
 # that loses the clear background: its cards would draw as solid squares.
 if pass_no==0 and (image.is_invisible() or not clear_corners(image)):
  finish(false)
  return
 var sheet=ImageTexture.create_from_image(image)
 bytes+=image.get_data_size()
 if pass_no==0:
  job.album.paint=sheet
  pass_no=1
  lens.set_shader_parameter("sizes",true)
  shoot()
  return
 job.album.solid=sheet
 finish(true)

# Every cell has a pixel of air around its part, so each cell's corner must
# be see-through.
func clear_corners(image:Image)->bool:
 var cell=image.get_size()/Vector2i(ACROSS,DOWN)
 for j in DOWN:
  for i in ACROSS:
   if image.get_pixel(i*cell.x,j*cell.y).a>.05:return false
 return true

func finish(good):
 albums[job.key]=job.album if good else false
 job=null
 for c in stage.get_children():c.queue_free()

func _exit_tree():
 if print_task>=0:WorkerThreadPool.wait_for_task_completion(print_task)
 print_task=-1

# A colored RGBA8 atlas and a two-channel RG8 depth/solid atlas, including
# every mip. Account for rectangular and odd-sized sheets and do not start
# a request unless the complete pair fits the remaining memory budget.
static func sheet_bytes(size:Vector2i)->int:
 var total=0
 while size.x>0 and size.y>0:
  total+=size.x*size.y*6
  if size==Vector2i.ONE:break
  size=(size/2).max(Vector2i.ONE)
 return total

func start(request):
 var mesh:Mesh=request[1]
 var album=Album.new()
 var box=mesh.get_aabb()
 album.middle=box.get_center()
 var level=Vector2(box.size.x,box.size.z).length()*.5
 var tall=box.size.y*.5
 # Room for every side of the part, and a pixel of air around it.
 var air=2./SHARP
 var cell=Vector2i(ceili((level+air)*2.*SHARP),ceili((level*.5+tall*.866+air)*2.*SHARP))
 cell=Vector2i(cell.x+cell.x%2,cell.y+cell.y%2)
 album.half=Vector3(cell.x*.5/SHARP,cell.y*.5/SHARP,level*.866+tall*.5+.01)
 var dimensions=cell*Vector2i(ACROSS,DOWN)
 if bytes+sheet_bytes(dimensions)>MOST_BYTES:
  albums[request[0]]=false
  return
 lens=ShaderMaterial.new()
 lens.shader=preload("res://portrait.gdshader")
 for name in ["atlas","tops","grain_map"]:lens.set_shader_parameter(name,request[2].get_shader_parameter(name))
 lens.set_shader_parameter("team",Vector3(.5,.5,.5))
 lens.set_shader_parameter("middle",album.middle)
 lens.set_shader_parameter("reach",album.half.z)
 studio.size=dimensions
 eye.size=studio.size.y/SHARP
 eye.look_at_from_position(TOWARD*100.,Vector3.ZERO)
 for i in FRAMES:
  var one=MeshInstance3D.new()
  one.mesh=mesh
  one.material_override=lens
  one.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
  # Ask for the full model, not a lighter one meant for the distance.
  one.lod_bias=4.
  var way=TAU*i/FRAMES
  one.rotation.y=-way
  var spot=Vector2((i%ACROSS+.5-ACROSS*.5)*album.half.x*2.,(DOWN*.5-(i/ACROSS+.5))*album.half.y*2.)
  one.position=RIGHT*spot.x+UP*spot.y-one.basis*album.middle
  stage.add_child(one)
 job={"key":request[0],"album":album}
 pass_no=0
 shoot()

func shoot():
 studio.render_target_update_mode=SubViewport.UPDATE_ONCE
 # Read it back once it has surely been drawn.
 frames_left=3
