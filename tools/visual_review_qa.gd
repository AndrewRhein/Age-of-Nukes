extends SceneTree
class Game extends "res://main.gd":
 var fixed=false
 var first={}
 var halt=false
 func qa():pass
 func launch_engine():
  if server.listen(0,"127.0.0.1")!=OK:printerr("Visual QA loopback failure");return
  token=Crypto.new().generate_random_bytes(24).hex_encode()
  var deny="globalThis.fetch=async()=>{throw Error('Remote fetch disabled by local visual QA')}"
  pid=OS.create_process("node",["--import","data:text/javascript,"+deny.uri_encode(),ProjectSettings.globalize_path("res://engine/bridge.mjs"),str(server.get_local_port()),token,""],false)
 func receive(p):
  if p.get("init",false):first=p.duplicate(true)
  if p.has("tick") and page=="game":
   if fixed:return
   super.receive(p);fixed=true;return
  super.receive(p)
 func _process(dt):
  if not halt:super._process(dt)
var failures=0
var folder=""
func check(ok,why):
 if not ok:failures+=1;printerr("VISUAL QA FAILURE: "+why)
func until(fn,why,seconds=35.):
 var end=Time.get_ticks_msec()+int(seconds*1000.)
 while not fn.call() and Time.get_ticks_msec()<end:await process_frame
 check(fn.call(),why)
 return fn.call()
func _init():call_deferred("run")
func shot(g,name,center,zoom):
 g.focus=center;g.zoom=zoom;g.move_camera();g.hud.queue_redraw()
 for i in 8:
  await process_frame;await RenderingServer.frame_post_draw
 var im=root.get_texture().get_image()
 if im==null or im.is_empty():
  check(false,"empty native framebuffer "+name);return
 check(im.get_size()==Vector2i(1280,720),"native resolution "+str(im.get_size()))
 var varied=0
 var sample=im.get_pixel(640,200)
 for y in range(80,540,20):
  for x in range(40,1240,20):
   if not im.get_pixel(x,y).is_equal_approx(sample):varied+=1
 check(varied>150,"nonempty rendered scene "+name)
 var dest=folder.path_join(name+".png")
 check(im.save_png(dest)==OK,"save renderer frame "+name)
 print("VISUAL_FRAME ",JSON.stringify({"name":name,"map":g.first.get("map",-1),"n":g.first.n,"tick":g.state.tick,"focus":[center.x,center.y],"zoom":zoom,"camera":[g.camera.position.x,g.camera.position.y,g.camera.position.z],"backend":DisplayServer.get_name(),"varied":varied}))
func reset_game():
 var g=Game.new()
 root.add_child(g)
 if not await until(func():return g.ready_net and g.page=="home","real game and local bridge initialized"):return null
 return g
func ridge_case(map_id,setting):
 var g=await reset_game()
 if g==null:return
 g.send({"op":"solo","name":"Native terrain review","civ":1,"level":0,"map":map_id,"size":setting,"count":2,"resources":1,"seed":731,"reveal":2,"pop":200,"era":0,"speed":1,"victory":"conquest","minutes":30})
 if await until(func():return g.fixed and g.page=="game" and not g.state.is_empty(),"actual ordinary initial snapshot and full stage"):
  var ridges=g.first.get("cliffs",[])
  check(not ridges.is_empty(),"ordinary ridge map")
  if not ridges.is_empty():
   var run=ridges[0]
   for r in ridges:
    if r.size()>run.size():run=r
   var p=Vector2(run[run.size()/2][0],run[run.size()/2][1])
   var prefix="ridge-"+str(map_id)+"-"+str(g.first.n)
   await shot(g,prefix+"-context",p,.85)
   await shot(g,prefix+"-detail",p,2.1)
   print("VISUAL_RIDGE ",JSON.stringify({"map":map_id,"n":g.first.n,"runCells":run.size(),"center":[p.x,p.y],"seed":731}))
 g.queue_free();await process_frame;await process_frame
var expected_growth=1.
func fort_plane(g,u,rig,label):
 var fp=rig.model.footprint
 var dims=Vector2(float(fp[0]),float(fp[1]))
 var lot=g.footprint(u)
 var p=rig.shadow.position;var sz=rig.shadow.scale
 check(lot==Vector2(5,5),label+" exact logical lot")
 check(is_zero_approx(p.x) and is_zero_approx(p.z) and sz.is_equal_approx(Vector3(dims.x,1.,dims.y)),label+" exact original centered kit contact dimensions")
 check(absf(p.x)+sz.x*.5<=lot.x*.5+.001 and absf(p.z)+sz.z*.5<=lot.y*.5+.001,label+" contact plane never outside lot")
 check(rig.body.scale.is_equal_approx(Vector3.ONE*float(rig.model.s)*expected_growth),label+" exact uniform body growth")
 return {"lot":[lot.x,lot.y],"kit":[dims.x,dims.y],"shadowScale":[sz.x,sz.y,sz.z],"shadowPosition":[p.x,p.y,p.z],"bodyScale":[rig.body.scale.x,rig.body.scale.y,rig.body.scale.z]}
func fort_ready(g,u,rig,label):
 var receipt=fort_plane(g,u,rig,label)
 var mat=rig.shadow.material_override
 var has_cast=mat is ShaderMaterial and mat.shader!=null and mat.shader.resource_path=="res://sun_shadow.gdshader"
 check(has_cast,label+" actual completed cast shader")
 if not has_cast:return receipt
 var cast=mat.get_shader_parameter("cast_sheet")
 check(cast is Texture2D,label+" actual completed baked cast texture")
 var pose=mat.get_shader_parameter("pose")
 if pose==null:
  check(is_equal_approx(expected_growth,1.),label+" baseline-only default shader pose")
  pose=Vector3(0,0,1)
 var valid_pose=pose is Vector3 and pose.is_equal_approx(Vector3(0,0,expected_growth))
 check(valid_pose,label+" exact completed cast pose")
 if not valid_pose:return receipt
 receipt["castPose"]=[pose.x,pose.y,pose.z]
 return receipt
func fort_construction(g,u,rig,label):
 var receipt=fort_plane(g,u,rig,label)
 check(is_same(rig.shadow.material_override,g.vis.shades[1]),label+" original lot-bounded construction shade")
 check(rig.has("sprite"),label+" actual generated construction art")
 return receipt
func fortress_case():
 var g=await reset_game()
 if g==null:return
 var doc=FileAccess.get_file_as_string(OS.get_environment("AON_VISUAL_FORT_DOC"))
 check(not doc.is_empty(),"verified scenario bytes")
 g.send({"op":"scenario_play","scenario":doc,"watch":false,"seat":0,"requestId":1})
 if await until(func():return g.fixed and g.page=="game" and not g.state.is_empty(),"actual authored scenario initial snapshot"):
  var forts=g.units.values().filter(func(u):return u[1]=="fort")
  check(forts.size()==2,"two actual authored fortress rows, both seats visible")
  forts.sort_custom(func(a,b):return a[2]<b[2])
  for u in forts:
   var id=int(u[0]);var center=Vector2(u[3],u[4])
   g.focus=center;g.zoom=1.;g.move_camera()
   if await until(func():return g.vis.objs.has(id),"actual fortress rendered rig"):
    await shot(g,"fort-seat-"+str(u[2])+"-context",center,1.)
    await shot(g,"fort-seat-"+str(u[2])+"-detail",center,1.85)
    var rig=g.vis.objs[id]
    var receipt=fort_ready(g,u,rig,"completed seat "+str(u[2]))
    receipt.merge({"seat":u[2],"civ":rig.civ,"parts":rig.parts.size()},true)
    print("VISUAL_FORT ",JSON.stringify(receipt))
  for original in forts:
   var u=original.duplicate(true);var id=int(u[0]);var center=Vector2(u[3],u[4])
   g.halt=false
   g.focus=center;g.zoom=1.;g.move_camera()
   if await until(func():return g.vis.objs.has(id),"actual national fort rig restored"):
    g.halt=true
    var rig=g.vis.objs[id]
    for fraction in [.9,.5,.1,.6]:
     u[9]=int(g.db.types.fort.time*10*fraction)
     g.vis.update_kit(rig,u,g.db.types.fort,int(u[2]),false,0.,0)
     var receipt=fort_construction(g,u,rig,"construction seat "+str(u[2])+" fraction "+str(fraction))
     receipt.merge({"seat":u[2],"civ":rig.civ,"fraction":fraction},true)
     print("VISUAL_CONSTRUCTION ",JSON.stringify(receipt))
    await shot(g,"fort-seat-"+str(u[2])+"-controlled-construction",center,1.85)
    if int(u[2])==0:
     # Retain exact existing local-player uncertain placement preview.
     var ghost_point=center+Vector2(6.,-2.)
     var draw_ghost=func():
      var prior=g.place;g.place="fort";g.deck.h=g.hud
      g.deck.ghost(ghost_point,null)
      g.place=prior
     g.hud.draw.connect(draw_ghost)
     await shot(g,"fort-seat-0-controlled-construction-and-ghost",center+Vector2(2.,0.),1.25)
     g.hud.draw.disconnect(draw_ghost)
    g.vis.update_kit(rig,original,g.db.types.fort,int(u[2]),false,0.,0)
    fort_ready(g,original,rig,"restored completed seat "+str(u[2]))
    g.halt=false
 g.queue_free();await process_frame;await process_frame
func run():
 folder=OS.get_environment("AON_VISUAL_CAPTURE")
 if folder.is_empty() or DisplayServer.get_name()=="headless":printerr("Native graphics capture required");quit(1);return
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1280,720)
 var mode=OS.get_environment("AON_VISUAL_MODE")
 expected_growth=float(OS.get_environment("AON_FORT_GROWTH"))
 check(is_equal_approx(expected_growth,1.) or is_equal_approx(expected_growth,1.15),"predeclared exact baseline or corrected visual growth")
 if mode in ["base","cliff"]:
  await ridge_case(13,0)
  await ridge_case(13,5)
  await ridge_case(8,0)
 if mode in ["base","fort"]:
  await fortress_case()
 if failures==0:print("PASS native actual-art renderer visual review "+mode)
 quit(int(failures>0))
