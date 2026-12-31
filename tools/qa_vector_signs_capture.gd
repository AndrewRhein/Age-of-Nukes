extends SceneTree
# Capture actual native draw_order_mark UI onto the real viewport. This is
# a native UI fixture driven by actual game World plan coordinates; it does
# not claim a full match/terrain screenshot or live pointer integration.
const Fixture=preload("res://tools/guide_inspector_test.gd")
const Deck=preload("res://command.gd")
const Emblems=preload("res://destination_emblems.gd")
var g
var paints=0
func _init():run.call_deferred()
func run():
 var input=OS.get_environment("AON_MARKER_PLAN")
 var dest=OS.get_environment("AON_MARKER_CAPTURE")
 var plan=JSON.parse_string(FileAccess.get_file_as_string(input))
 if not plan or not dest:printerr("Missing actual World fixture");quit(1);return
 g=Fixture.Game.new()
 for child in [g.world,g.camera,g.hud,g.lens,g.dash,g.chart,g.ui]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.vis=Fixture.Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session={"stress":false,"watch":false,"seat":0,"online":false,"players":[{"civ":0},{"civ":1}]}
 g.state={"stock":[1000,1000,1000,1000,1000],"used":1,"pending":0,"cap":10,"tick":7,"flow":0,"breaks":[],"finances":{"gain":{},"rate":0,"housing":0},"pause":true,"speed":1,"tech":{},"locks":{},"era":2,"dead":false,"win":-1}
 g.deck=Deck.new(g);g.page="game";g.size=Vector2(1280,720)
 var point=Vector2(plan.point[0],plan.point[1]);g.focus=point
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1280,720)
 var slots=PackedVector2Array()
 for p in plan.slots:slots.append(Vector2(p[0],p[1]))
 var hulls=[]
 for group in plan.squads:hulls.append(g.squad_destination_hull(group))
 var prepared=Emblems.prepare(plan.entities,g.deck.illustrations)
 if prepared.size()!=6:printerr("Wrong actual typed entity count");quit(1);return
 var mark={"age":.24,"red":false,"point":point,"points":slots,"squads":hulls,"target":0,"emblems":prepared}
 var callback=func():g.draw_order_mark(mark);paints+=1
 g.hud.draw.connect(callback)
 g.hud.queue_redraw()
 await process_frame;await process_frame;await RenderingServer.frame_post_draw
 if paints==0:printerr("Native draw callback not rendered");quit(1);return
 var mixed=root.get_texture().get_image()
 if mixed==null or mixed.is_empty():printerr("No rendered native viewport pixels");quit(1);return
 if mixed.save_png(dest+"/destination-vector-signs-native-fixture.png")!=OK:printerr("Native capture failed");quit(1);return
 var minp=Vector2(INF,INF);var maxp=Vector2(-INF,-INF)
 for e in prepared:
  var p=g.screen(e.point)
  minp=minp.min(p);maxp=maxp.max(p)
 for hull in hulls:
  for p in hull:
   var at=g.screen(p)
   minp=minp.min(at);maxp=maxp.max(at)
 var ripple=g.screen(point);minp=minp.min(ripple-Vector2(60,35));maxp=maxp.max(ripple+Vector2(60,35))
 minp=(minp-Vector2.ONE*40.).clamp(Vector2.ZERO,Vector2(mixed.get_size()))
 maxp=(maxp+Vector2.ONE*40.).clamp(Vector2.ZERO,Vector2(mixed.get_size()))
 var crop=Rect2i(Vector2i(minp.floor()),Vector2i((maxp-minp).ceil()))
 if crop.has_area():mixed.get_region(crop).save_png(dest+"/destination-vector-signs-native-fixture-crop.png")
 # Native review sheet: actual cached 36-pixel markers and the very same
 # vector masters rendered directly at 108 pixels from their 144px raster.
 # No scaling-up the small game rasters, new art or fake terrain.
 g.hud.draw.disconnect(callback)
 var names=["tank","arty","mortar","mg","rifle","worker","trade","medic"]
 var display_names=["Tank","Artillery","Mortar","MG","Infantry","Worker","Trade","Medic"]
 var normal=[]
 for i in names.size():normal.append({"token":100+i,"kind":names[i],"point":[100+i*154,180],"count":1})
 var signs=Emblems.prepare(normal,{})
 var masters=[]
 for kind in names:masters.append(ImageTexture.create_from_image(Emblems.glyph_image(kind)))
 var review=func():
  var font=Emblems.FONT
  g.hud.draw_string(font,Vector2(36,48),"Vector masters / native markers",HORIZONTAL_ALIGNMENT_LEFT,-1,25,Color.WHITE)
  g.hud.draw_string(font,Vector2(36,89),"Native markers · actual cached 36px renderer",HORIZONTAL_ALIGNMENT_LEFT,-1,20,Color.WHITE)
  g.hud.draw_string(font,Vector2(36,326),"Same vector masters · direct 108px native render",HORIZONTAL_ALIGNMENT_LEFT,-1,23,Color.WHITE)
  Emblems.draw(g.hud,signs,func(v):return v,Rect2(0,0,1280,720),1.632,Color("a4ffaf"),1.)
  for i in names.size():
   var at=Vector2(100+i*154,450)
   g.hud.draw_texture_rect(masters[i],Rect2(at-Vector2.ONE*54.,Vector2.ONE*108.),false,Color.WHITE)
   g.hud.draw_string(font,Vector2(at.x-72,225),display_names[i],HORIZONTAL_ALIGNMENT_CENTER,144,17,Color.WHITE)
   g.hud.draw_string(font,Vector2(at.x-72,535),display_names[i],HORIZONTAL_ALIGNMENT_CENTER,144,17,Color.WHITE)
 g.hud.draw.connect(review)
 g.hud.queue_redraw()
 await process_frame;await process_frame;await RenderingServer.frame_post_draw
 var sheet=root.get_texture().get_image()
 if sheet==null or sheet.is_empty():printerr("No native vector sign review pixels");quit(1);return
 if sheet.save_png(dest+"/destination-vector-signs-native-contact-sheet.png")!=OK:printerr("Native contact sheet capture failed");quit(1);return
 print("Pass: native rendered viewport and unmodified pixel crop from actual game World plan; not full live match: ",mixed.get_size(),"; actual vector-master and native-marker contact sheet ",sheet.get_size())
 g.hud.draw.disconnect(review);g.queue_free();await process_frame;quit()
