extends SceneTree
# Actual native monochrome vector helper, draw callback and legacy mark renderer.
const Emblems=preload("res://destination_emblems.gd")
const Deck=preload("res://command.gd")
const Fixture=preload("res://tools/guide_inspector_test.gd")
var failures=0
var g
var painted=0
var painted_many=0
var painted_catalogue=0
var painted_stress=0
func check(ok,why):
 if not ok:failures+=1;printerr("Destination emblems QA: "+why)
func item(token,kind,x,y,count=1):
 return {"token":token,"kind":kind,"point":[x,y],"count":count}
func settle():
 await process_frame;await process_frame;await process_frame
func _init():run.call_deferred()
func run():
 g=Fixture.Game.new()
 for child in [g.world,g.camera,g.hud,g.lens,g.dash,g.chart,g.ui]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.vis=Fixture.Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session={"stress":false,"watch":false,"seat":0,"online":false,"players":[{"civ":0},{"civ":1}]}
 g.state={"stock":[1000,1000,1000,1000,1000],"used":1,"pending":0,"cap":10,"tick":7,"flow":0,"breaks":[],"finances":{"gain":{},"rate":0,"housing":0},"pause":true,"speed":1,"tech":{},"locks":{},"era":2,"dead":false,"win":-1}
 g.deck=Deck.new(g);g.page="game";g.size=Vector2(1024,600);g.focus=Vector2(100,100)
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var raw=[item(-1,"rifle",80,80,15),item(2,"tank",110,80),item(3,"worker",140,80),item(4,"custom:alpha-one",170,80),item(5,"custom:alpha-two",200,80),item(6,"custom:alpha-two",230,80),item(6,"worker",231,81),item(0,"rifle",1,1),{"token":{},"kind":"rifle","point":[1,2]},item(11,"rifle","bad",3),{}]
 var p=Emblems.prepare(raw,g.deck.illustrations)
 check(p.size()==6,"One emblem per distinct actual token, malformed/duplicate entries rejected")
 if p.size()!=6:quit(1);return
 check(p[0].token==-1 and p[0].count==15,"Squad kept one typed emblem and original metadata")
 for i in 3:
  check(p[i].glyph.size()==Emblems.GLYPH_SIZES.size() and not p[i].has("texture") and not p[i].has("region"),"Known role must use cached original vector raster sizes, never command/model art "+p[i].kind)
  if not p[i].glyph.is_empty():check(p[i].glyph[0]==Emblems.glyph_textures(p[i].kind)[0] and p[i].glyph.back().get_width()==36,"Original glyph cache/size unavailable "+p[i].kind)
 check(p[0].glyph!=p[1].glyph and p[1].glyph!=p[2].glyph,"Known distinct role glyphs collided")
 check(p[3].glyph.is_empty() and p[4].glyph.is_empty() and p[3].tag!=p[4].tag and p[4].tag==p[5].tag,"Unknown catalogue glyph labels not distinct/stable")
 var classes=[]
 for k in g.db.types:
  var d=g.db.types[k]
  if d.get("b",false) or d.get("tech",false):continue
  classes.append(k)
  var body=Emblems.glyph(k)
  check(not body.is_empty() and not body.contains("<image"),"Stock mobile game role has no original vector definition "+k)
  var hi=Emblems.glyph_image(k)
  check(hi!=null,"Stock role SVG could not rasterize "+k)
  if hi==null:continue
  check(hi.get_size()==Vector2i(144,144) and hi.get_pixel(0,0).a==0.,"Vector symbol lacks 4x transparent raster "+k)
  var occupied=hi.get_used_rect()
  check(occupied.has_area() and maxi(occupied.size.x,occupied.size.y)>=78,"Optical footprint too small "+k)
  var white_pixels=0
  for y in range(0,144,8):
   for x in range(0,144,8):
    var px=hi.get_pixel(x,y)
    if px.a>.95:
     white_pixels+=1
     check(px.r>.98 and px.g>.98 and px.b>.98,"Nonwhite opaque glyph pixels "+k)
  check(white_pixels>5,"Vector symbol unexpectedly empty "+k)
 var tank=Emblems.glyph_image("tank")
 if tank:
  check(tank.get_pixel(32,109).a<.05 and tank.get_pixel(72,78).a>.95,"Tank negative-space track wheels/solid hull missing")
 var mortar=Emblems.glyph_image("mortar")
 if mortar:check(mortar.get_pixel(92,29).a<.05,"Mortar abstract open-ended negative space missing")
 check(classes.size()>=55,"Stock catalogue coverage unexpectedly small")
 var catalogue=[]
 for i in classes.size():catalogue.append(item(8000+i,classes[i],25+i%10*35,25+floori(i/10.)*35))
 var catalogue_prepared=Emblems.prepare(catalogue,{})
 check(catalogue_prepared.size()==classes.size() and catalogue_prepared[0].glyph==Emblems.glyph_textures(classes[0]),"Original vector raster cache depends on old image atlas")
 var known=["worker","rifle","mg","mortar","arty","tank","trade","medic"]
 for i in known.size():
  for j in range(i+1,known.size()):check(Emblems.glyph(known[i])!=Emblems.glyph(known[j]),"Distinct stock role silhouettes collided")
 var rev=raw.duplicate();rev.reverse()
 var rp=Emblems.prepare(rev,g.deck.illustrations)
 var tags={}
 for e in rp:
  if e.glyph.is_empty():tags[e.kind]=e.tag
 check(tags.get(p[3].kind)==p[3].tag and tags.get(p[4].kind)==p[4].tag,"Fallback aliases changed when slot order changed")
 check(p[3].tag.begins_with("AL") and p[4].tag.begins_with("AL"),"Fallback label lost recognizable catalogue leaf")
 var style=Emblems.square(Color("a4ffaf"),.8)
 check(style.corner_radius_top_left==4 and style.corner_radius_bottom_right==4 and style.border_width_left==1 and style.bg_color.a==0. and style.border_color.a<.3,"Native slot is not a subtle transparent rounded outline")
 var rect=Rect2(0,0,400,240)
 var close=Emblems.prepare([item(7,"rifle",70,140),item(8,"tank",80,140),item(9,"worker",200,180),item(10,"worker",-10,30)],g.deck.illustrations)
 var placed=Emblems.layout(close,func(v):return v,rect,1.6)
 check(placed.size()==3,"Viewport cull or dense centers lost typed entry")
 if placed.size()==3:
  check(placed[0].side<=9. and placed[1].side<=9. and placed[2].side>=34.,"Dense local overlap or readable sparse symbol sizing incorrect")
  check(placed[0].center==Vector2(70,140) and placed[1].center==Vector2(80,140),"Marker centers moved away from actual slots")
 var many=[]
 for j in 500:many.append(item(100+j,"rifle" if j%2==0 else "tank",40+j%25*26,40+floori(j/25.)*25))
 var many_prepared=Emblems.prepare(many,g.deck.illustrations)
 var many_placed=Emblems.layout(many_prepared,func(v):return v,Rect2(0,0,800,600),1.6)
 check(many_prepared.size()==500 and many_placed.size()==500,"Large visible plan lost a destination")
 var stress=[]
 for j in 3000:stress.append(item(1000+j,"rifle" if j%2==0 else "tank",20+j%60*20,20+floori(j/60.)*20))
 var started=Time.get_ticks_usec()
 var stress_prepared=Emblems.prepare(stress,g.deck.illustrations)
 var stress_placed=Emblems.layout(stress_prepared,func(v):return v,Rect2(0,0,1250,1050),1.6)
 check(stress_prepared.size()==3000 and stress_placed.size()==3000,"3000-slot layout lost actual typed destinations")
 print("Destination layout 3000 slots, preparation+layout microseconds: ",Time.get_ticks_usec()-started)
 var dense_bounds=Rect2(0,0,1250,1050)
 var layout_start=Time.get_ticks_usec()
 var dense=Emblems.render_plan(stress_prepared,func(v):return v,dense_bounds,1.6)
 var dense_us=Time.get_ticks_usec()-layout_start
 check(dense.count==3000 and dense.glyphs.size()<=Emblems.DENSE_GLYPH_LIMIT and dense.glyphs.size()+dense.dots.size()/2==3000,"Dense renderer omitted or duplicated an actual destination")
 var positions={}
 for cell in dense.glyphs:positions[cell.center]=true
 for j in range(0,dense.dots.size(),2):positions[(dense.dots[j]+dense.dots[j+1])*.5]=true
 check(positions.size()==3000 and stress_prepared.all(func(e):return positions.has(e.point)),"Dense marker centers moved away from actual slots")
 var sparse=Emblems.render_plan(stress_prepared,func(v):return v,Rect2(0,0,200,200),1.6)
 check(sparse.count>0 and sparse.count<=Emblems.FULL_DETAIL_LIMIT and sparse.count==sparse.glyphs.size() and sparse.dots.is_empty(),"Zooming into a large plan did not restore every visible role glyph")
 var cache={};var project_calls=[0]
 var projection=func(v):project_calls[0]+=1;return v
 var first_plan=Emblems.cached_plan(stress_prepared,projection,dense_bounds,1.6,cache,[1])
 var first_calls=project_calls[0]
 var cached_start=Time.get_ticks_usec()
 for repeat in 20:
  var again=Emblems.cached_plan(stress_prepared,projection,dense_bounds,1.6,cache,[1])
  check(is_same(again,first_plan),"Unchanged camera discarded exact local plan cache")
 check(project_calls[0]==first_calls,"Cached plan projected unchanged points again")
 var cached_us=(Time.get_ticks_usec()-cached_start)/20.
 Emblems.cached_plan(stress_prepared,projection,dense_bounds,1.6,cache,[2])
 check(project_calls[0]>first_calls,"Changed camera was not reprojected")
 print("Dense 3000-slot plan microseconds: ",dense_us,"; 20 cached hits mean ",cached_us,"; glyphs ",dense.glyphs.size(),", exact centered batched dots ",dense.dots.size()/2)
 var world=Emblems.prepare([item(-11,"rifle",99,99,15),item(12,"tank",101,100),item(13,"custom:alpha-one",100,101)],g.deck.illustrations)
 var mark={"age":.27,"red":false,"point":Vector2(100,100),"points":PackedVector2Array([Vector2(101,100),Vector2(100,101)]),"squads":[g.squad_destination_hull([[99,99],[99.5,99.5]])],"target":0,"emblems":world}
 var old={"age":.27,"red":false,"point":Vector2(100,100),"points":PackedVector2Array([Vector2(100,99)]),"squads":[],"target":0}
 var callback=func():
  painted=Emblems.draw(g.hud,p,func(v):return v,rect,1.6,Color("a4ffaf"),.8)
  painted_many=Emblems.draw(g.hud,many_prepared,func(v):return v,Rect2(0,0,800,600),1.6,Color("a4ffaf"),.8)
  painted_catalogue=Emblems.draw(g.hud,catalogue_prepared,func(v):return v,Rect2(0,0,400,300),1.6,Color("a4ffaf"),1.)
  painted_stress=Emblems.draw(g.hud,stress_prepared,func(v):return v,dense_bounds,1.6,Color("a4ffaf"),.8)
  g.draw_order_mark(mark)
  g.draw_order_mark(old)
 g.hud.draw.connect(callback)
 g.hud.queue_redraw();await settle()
 check(painted==6,"Actual native rounded-square draw did not paint each visible emblem")
 check(painted_many==500,"Actual native vector draw did not retain 500 visible destination emblems")
 check(painted_catalogue==classes.size(),"Actual native vector raster draw omitted stock catalogue glyphs")
 check(painted_stress==3000,"Actual native batched dense draw lost a destination")
 g.hud.draw.disconnect(callback)
 g.queue_free();await settle()
 if not failures:print("Pass: native antialiased original white vector signs drawn across stock catalogue with transparent cutouts, distinct fallback labels, transparent subtle outline, adaptive layout, one squad symbol, 500 actual detailed draws, 3000 exact dense slots, camera-cache reuse and typed/legacy actual mark draw")
 quit(int(failures>0))
