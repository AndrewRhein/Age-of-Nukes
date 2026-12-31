extends "res://tools/scenario_editor_world_test.gd"
const Reference=preload("res://tools/terrain_crisp_reference.gdshader")
const KEYS=["editor_map_edge","ground","materials","climate","land","visibility_map","hills","has_authored_surface","authored_surface"]
const MATERIALS=["grass","dead_grass","desert","snow"]
const EXTENT=Vector2(1280,720)
const FOCUS=Vector2(224.,224.)
func request(g,doc):
 g.scenario_serial+=1;var id=g.scenario_serial
 g.send({"op":"scenario_preview","requestId":id,"scenario":JSON.stringify(doc)})
 var p=await packet(g,id)
 check(p.get("ok",false),"Actual fixture rejected "+str(p.get("error","")))
 return p
func document(version,seats):
 var d=Draft.blank(version);d.name="Feather QA";d.template.map="heartland";d.template.size="colossal"
 if version>=2:d.template.kind="blank";d.template.opening="minimal"
 d.seats.clear()
 for i in seats:
  var seat=Draft.default_seat(i,version)
  seat.color=i;seat.team=i%2+1;seat.bot=i>=2
  d.seats.append(seat)
 return d
func fixture(kind,seats):
 var d=document(6,seats)
 if kind=="sparse":
  # Four adjoining authored areas, with one natural irregular edge and
  # hidden surface paint beneath actual authored water.
  for y in range(207,240):
   var first=207+(1 if y%7==0 else 0)
   var right=240-(1 if y%5==0 else 0)
   d.surfaces.append([first,y,224-first,"grass" if y<224 else "desert"])
   d.surfaces.append([224,y,right-224,"dead_grass" if y<224 else "snow"])
  for y in range(226,232):d.terrain.append([210,y,6,"water"])
 elif kind=="natural":
  for y in range(202,247):
   var left=204+roundi(sin(y*.29)*3.+sin(y*.73)*1.5)
   var seam=224+roundi(sin(y*.19)*4.+sin(y*.53)*1.5)
   var right=245+roundi(cos(y*.31)*3.)
   var side=224+roundi(sin(y*.17)*2.)
   d.surfaces.append([left,y,seam-left,"grass" if y<side else "desert"])
   d.surfaces.append([seam,y,right-seam,"dead_grass" if y<side else "snow"])
   d.terrain.append([left-8,y,10,"water"])
 elif kind=="stripes":
  for y in 448:d.surfaces.append([0,y,448,MATERIALS[y%4]])
 elif kind=="checker":
  for y in range(174,274):
   for x in range(174,274):d.surfaces.append([x,y,1,MATERIALS[(x%2)+2*(y%2)]])
 return d
func create_view(g,p,local="auto"):
 var host=LifecycleHost.new();host.size=EXTENT;root.add_child(host)
 var view=WorldView.new(g.vis);host.add_child(view);view.set_extent(EXTENT)
 check(view.load_validated(p,Marshalls.base64_to_raw(p.preview),local),"Actual world fixture renderer accepted")
 view.focus=FOCUS;view.scale=1.45;view.sync_camera()
 await until(func():return view.pending_ids.is_empty(),"Settled real world fixture")
 return [host,view]
func reference_material(view):
 var m=view.vis.surface.material_override
 var original=ShaderMaterial.new();original.shader=Reference
 for k in KEYS:
  var v=m.get_shader_parameter(k)
  if v!=null:original.set_shader_parameter(k,v)
 view.vis.surface.material_override=original
 return original
func simultaneous(a,b):
 a.viewport.render_target_update_mode=SubViewport.UPDATE_ONCE
 b.viewport.render_target_update_mode=SubViewport.UPDATE_ONCE
 await process_frame;await RenderingServer.frame_post_draw
 return [a.texture().get_image(),b.texture().get_image()]
func save_image(im,name):
 var folder=OS.get_environment("AON_FEATHER_CAPTURE")
 if folder!="":check(im.save_png(folder.path_join(name+".png"))==OK,"Actual capture saved "+name)
func sample_equal(a,b,p,r=3):
 for y in range(-r,r+1):
  for x in range(-r,r+1):
   var loc=p+Vector2i(x,y)
   if a.get_pixelv(loc)!=b.get_pixelv(loc):return false
 return true
func pixel_delta(a,b):
 var x=a.get_data();var y=b.get_data();var sum=0;var count=0
 if x.size()!=y.size():return {}
 for i in x.size():
  var d=absi(int(x[i])-int(y[i]));sum+=d
  if d>0:count+=1
 return {"bytes":count,"meanByteDelta":float(sum)/x.size()}
func clean(pair):
 pair[1].suspend();pair[0].queue_free();await process_frame;await process_frame
func control(g,version,has_mask,local):
 var d=document(version,2)
 if version>=2:
  for y in range(218,225):d.terrain.append([218,y,7,"water"])
 if has_mask:
  d.surfaces=[[220,218,5,"snow"],[222,225,5,"desert"]]
 var p=await request(g,d)
 if not p.get("ok",false):return
 var aa=await create_view(g,p,local);var bb=await create_view(g,p,local)
 var a=aa[1];var b=bb[1]
 reference_material(a)
 var live=b.vis.surface.material_override
 b.set_surface_edges("crisp" if has_mask else "smooth")
 var images=await simultaneous(a,b)
 check(images[0]!=null and images[1]!=null,"Actual old/current paired frame")
 if images[0]!=null and images[1]!=null:
  var delta=pixel_delta(images[0],images[1]);print("CONTROL version=",version," mask=",has_mask," local=",local," byte delta=",delta)
  check(delta.bytes==0,"Old shader / crisp fallback pixel bytes changed")
 await clean(aa);await clean(bb)
func quant(values):
 values.sort();return [values[values.size()/2],values[ceili(values.size()*.95)-1],values.back()]
func bench(view,enabled,zoom):
 var m=view.vis.surface.material_override
 view.set_surface_edges("smooth" if enabled else "crisp")
 view.scale=zoom;view.focus=FOCUS;view.sync_camera()
 var cpu=[];var frame=[]
 for i in 40:
  var start=Time.get_ticks_usec();view.pan_by(Vector2(5 if i%2==0 else -5,2 if i%2==0 else -2))
  var t=Time.get_ticks_usec()-start
  await process_frame;await RenderingServer.frame_post_draw
  if i>=8:cpu.append(t);frame.append(Time.get_ticks_usec()-start)
 return {"cpu":cpu,"frame":frame}
func performance_case(g,kind,seats,zoom):
 var p=await request(g,fixture(kind,seats))
 if not p.get("ok",false):return
 var pair=await create_view(g,p,"snow")
 var view=pair[1];var m=view.vis.surface.material_override
 check(p.n==448 and p.editorVisual.players.size()==seats,"Actual 448 and authored seat count")
 var tex=m.get_shader_parameter("authored_surface");var rebuilds=view.vis.editor_terrain_rebuilds
 var values={"crispCPU":[],"crispFrame":[],"softCPU":[],"softFrame":[]}
 for enabled in [false,true,true,false]:
  var result=await bench(view,enabled,zoom);var label="soft" if enabled else "crisp"
  values[label+"CPU"].append_array(result.cpu);values[label+"Frame"].append_array(result.frame)
 var stats={}
 for k in values:stats[k]=quant(values[k])
 check(view.vis.editor_terrain_rebuilds==rebuilds and m.get_shader_parameter("authored_surface")==tex,"No texture/terrain rebuild on camera motion")
 print("BENCH 448 seats=",seats," case=",kind," zoom=",zoom," p50/p95/max microseconds ",JSON.stringify(stats))
 await clean(pair)
func appearance_pair(g):
 var p=await request(g,fixture("sparse",2))
 if not p.get("ok",false):return
 var aa=await create_view(g,p,"snow");var bb=await create_view(g,p,"snow");var a=aa[1];var b=bb[1]
 reference_material(a)
 var m=b.vis.surface.material_override;b.set_surface_edges("smooth")
 a.scale=1.05;b.scale=1.05;a.focus=FOCUS;b.focus=FOCUS;a.sync_camera();b.sync_camera()
 var pictures=await simultaneous(a,b)
 if pictures[0]!=null and pictures[1]!=null:
  var delta=pixel_delta(pictures[0],pictures[1]);print("SPARSE actual paired visual delta=",delta)
  check(delta.bytes>1000 and delta.meanByteDelta<20.,"Feather has visible bounded image difference")
  # Only transition pixels change: interior authored tiles, unpainted local
  # snow, and the center of real water remain exactly identical.
  for point in [Vector2(217.5,217.5),Vector2(230.5,217.5),Vector2(231.5,232.5),Vector2(206.5,216.5),Vector2(212.5,228.5)]:
   var pixel=Vector2i(a.project(point))
   check(sample_equal(pictures[0],pictures[1],pixel,2),"Interior/unpainted/water pixel changed "+str(point))
  save_image(pictures[0],"V6-surface-edges-crisp-overview");save_image(pictures[1],"V6-surface-edges-soft-overview")
 a.scale=2.4;b.scale=2.4;a.focus=Vector2(224.,224.);b.focus=a.focus;a.sync_camera();b.sync_camera()
 pictures=await simultaneous(a,b);save_image(pictures[0],"V6-surface-edges-crisp-corner");save_image(pictures[1],"V6-surface-edges-soft-corner")
 await clean(aa);await clean(bb)
func natural_pair(g):
 var p=await request(g,fixture("natural",2))
 if not p.get("ok",false):return
 var aa=await create_view(g,p,"snow");var bb=await create_view(g,p,"snow");var a=aa[1];var b=bb[1]
 reference_material(a);b.set_surface_edges("smooth")
 a.scale=.8;b.scale=.8;a.focus=FOCUS;b.focus=FOCUS;a.sync_camera();b.sync_camera()
 var pictures=await simultaneous(a,b)
 if pictures[0]!=null and pictures[1]!=null:
  var delta=pixel_delta(pictures[0],pictures[1]);print("NATURAL actual paired visual delta=",delta)
  check(delta.bytes>1000,"Natural coastline mixed material differs")
  save_image(pictures[0],"V6-surface-edges-crisp-natural");save_image(pictures[1],"V6-surface-edges-soft-natural")
 await clean(aa);await clean(bb)
func run():
 if DisplayServer.get_name()=="headless":print("Graphical-only actual surface edge benchmark; run with native GL renderer.");quit(0);return
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1280,720)
 var g=Game.new();root.add_child(g);g.initialize();g.size=Vector2(root.size)
 if not await until(func():return g.ready_net and g.page=="home","Actual feather fixture TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.vis=Renderer.new(g.world);g.vis.configure_models();g.db=g.vis.db
 print("RENDERER ADAPTER ",RenderingServer.get_video_adapter_name()," / ",RenderingServer.get_video_adapter_vendor())
 for version in range(1,6):await control(g,version,false,"auto")
 await control(g,6,false,"snow")
 await control(g,6,true,"grass")
 await appearance_pair(g)
 await natural_pair(g)
 await performance_case(g,"sparse",2,1.25)
 await performance_case(g,"sparse",12,1.25)
 await performance_case(g,"stripes",12,1.25)
 await performance_case(g,"checker",12,2.4)
 print("Local Smooth/Crisp actual controls and rendering tests, failures=",failures)
 g.queue_free();await process_frame;quit(int(failures>0))
