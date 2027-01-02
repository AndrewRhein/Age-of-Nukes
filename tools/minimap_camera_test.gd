extends SceneTree
# Native tests of camera locator geometry, contrast and local navigation.
# Generated local bridge fixtures supply real terrain, seat palettes and units.
const Game=preload("res://main.gd")
const Deck=preload("res://command.gd")
const Terrain=preload("res://terrain.gd")
const Intake=preload("res://intake.gd")
class Relief extends "res://visuals.gd":
 func _init(n):mapn=n
class CameraGame extends Game:
 var packets=[]
 func _ready():pass
 func send(p):packets.append(p)
 func move_camera():pass
class Ink:
 var ops=[]
 var marker_colors=PackedColorArray()
 var markers=[]
 func draw_rect(r,c,fill=true,w=-1.):ops.append(["rect",r,c,fill,w])
 func draw_polyline(p,c,w=-1.,aa=false):ops.append(["polyline",p.duplicate(),c,w,aa])
 func draw_multiline_colors(lines,colors,w):
  marker_colors.append_array(colors)
  for i in colors.size():
   markers.append([[lines[2*i].x,lines[2*i].y],[lines[2*i+1].x,lines[2*i+1].y],colors[i].to_html(),w])
func check(ok,why):
 if not ok:
  printerr("MINIMAP CAMERA: "+why)
  quit(1)
  assert(ok,why)
func luminance(c:Color):
 return c.srgb_to_linear().r*.2126+c.srgb_to_linear().g*.7152+c.srgb_to_linear().b*.0722
func contrast(a:Color,b:Color):
 var l=luminance(a);var r=luminance(b)
 return (maxf(l,r)+.05)/(minf(l,r)+.05)
# Exact previous frame geometry, independently computed from inverse field
# projection and the same diamond intersection. Only the ink may change.
func legacy_outline(g,deck):
 var a=deck.map_point(g.at(Vector2(0,32)))
 var b=deck.map_point(g.at(Vector2(g.size.x,deck.top)))
 var r=Rect2(a,b-a)
 var far=(r.get_center()-deck.map_center).abs()+r.size*.5
 if deck.on_map(deck.map_center+far):return [["rect",r,Color.WHITE,false,1.]]
 var points=PackedVector2Array([a,Vector2(b.x,a.y),b,Vector2(a.x,b.y)])
 var geometry=[]
 for poly in Geometry2D.intersect_polygons(points,deck.map_shape):
  poly.append(poly[0])
  geometry.append(["polyline",poly,Color.WHITE,1.,true])
 return geometry
func same_shape(left,right):
 return left[0]==right[0] and left[1]==right[1]
func record(g,deck,baseline):
 var ink=Ink.new();deck.h=ink
 deck.draw_camera_view()
 var prior=legacy_outline(g,deck)
 check(ink.ops.size()==prior.size()*(1 if baseline else 2),"expected one original line and one backing line per outline")
 for i in prior.size():
  if baseline:check(ink.ops[i]==prior[i],"baseline geometry")
  else:
   var under=ink.ops[i*2];var white=ink.ops[i*2+1]
   check(white==prior[i] and same_shape(under,white),"white frame/clipped polygons must remain exact")
   var w=under[4] if under[0]=="rect" else under[3]
   check(w==3. and contrast(under[2],white[2])>=10.,"legible 3px backing around unchanged white line")
 return ink.ops
# Overlapping rows must stay in snapshot order. Adjacent FPVs and
# submarines of the same type can have different visibility.
func mixed_markers(g,deck):
 g.units={}
 for spec in [["worker",1],["fpv",1],["fpv",0],["fpv",1],["hq",0],["hq",1],["sub",0,false],["sub",1,true],["sub",0],["home",1]]:
  var id=g.units.size()+1
  var row=[id,spec[0],spec[1],10.,10.]
  if spec.size()>2:
   row.resize(35)
   row[34]={"track":spec[2]}
  g.units[id]=row
 var expected=[[1,0,0,1,1,0,1],[0,0,1,1,0],[1,0,1,1]]
 for mode in 3:
  deck.mode=mode
  var ink=Ink.new()
  deck.h=ink
  deck.rebuild_unit_markers()
  deck.draw_unit_markers()
  var colors=PackedColorArray()
  for seat in expected[mode]:colors.append(g.vis.palette[seat].lightened(.11))
  check(ink.marker_colors==colors and ink.ops.size()==2,"per-row visibility, filter order and two HQ outlines in mode "+str(mode))

func sample(file,expected_workers,baseline):
 var value=JSON.parse_string(FileAccess.get_file_as_string(file))
 var info=value.init;var news=value.news
 var g=CameraGame.new();g.page="game";g.session=info;g.state=news;g.session.seat=0
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var palette=[]
 for p in info.players:palette.append(Color(g.db.colors[int(p.color)]))
 g.units=Intake.new_rows(news)
 check(g.units.values().filter(func(u):return u[1]=="worker").size()==expected_workers,"actual units")
 var n=int(info.n)
 g.vis={"mapn":n,"palette":palette,"textures":{}}
 var deck=Deck.new(g);g.deck=deck
 var raw=Marshalls.base64_to_raw(info.terrain)
 var relief=PackedByteArray();var terrain_view=Relief.new(n)
 terrain_view.hills(raw,relief)
 var colors=[]
 var weak=0;var terrain_pixels=0;var water=0;var weak_water=0
 for style in ["snow","grass","dead_grass","desert"]:
  var image=Terrain.minimap(raw,n,Terrain.style(info,style),relief)
  Terrain.cliff_marks(image,info.cliffs)
  var forest=Relief.Forest.new(image,info.nodes,info.biome=="desert")
  for y in n:
   for x in n:
    var c=image.get_pixel(x,y)
    if contrast(Color.WHITE,c)<3.:weak+=1
    if raw[y*n+x]<128:
     water+=1
     if contrast(Color.WHITE,c)<3.:weak_water+=1
    terrain_pixels+=1
    if x%11==0 and y%11==0:colors.append(c)
  if style=="snow" and OS.get_environment("AON_CAMERA_PREVIEW_DIR")!="":
   image.save_png(OS.get_environment("AON_CAMERA_PREVIEW_DIR").path_join(str(n)+"-terrain.png"))
  check(forest.texture.get_width()==n,"native map dimensions")
 var all_frames=[]
 var ink_color=Color("101820")
 var preview_markers=[]
 var preview_origin=Vector2.ZERO
 var full=0;var clipped=0;var out=0
 for size in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=size;deck.layout();deck.map_layout()
  var ink=Ink.new();deck.h=ink
  deck.rebuild_unit_markers();deck.draw_unit_markers()
  check(ink.marker_colors.size()==g.units.size(),"actual marker rows")
  for c in ink.marker_colors:colors.append(c)
  if size==Vector2(1600,900):
   preview_markers=ink.markers
   preview_origin=deck.map_center
  for watch in [false,true]:
   g.session.watch=watch
   for tile in [Vector2.ONE*n*.5,Vector2(1,1),Vector2(n-1,1),Vector2(1,n-1),Vector2.ONE*(n-1),Vector2(-2*n,-2*n)]:
    g.focus=tile
    var ops=record(g,deck,baseline)
    if ops.is_empty():out+=1
    elif ops[0][0]=="rect":full+=1
    else:clipped+=1
    if not baseline and not ops.is_empty():ink_color=ops[0][2]
    if size==Vector2(1600,900) and not watch:
     var outlines=[]
     for op in ops:
      var pts=[]
      if op[0]=="rect":
       var r=op[1];pts=[r.position,Vector2(r.end.x,r.position.y),r.end,Vector2(r.position.x,r.end.y),r.position]
      else:pts=op[1]
      outlines.append([Array(pts).map(func(p):return [p.x,p.y]),op[2].to_html(),op[4] if op[0]=="rect" else op[3]])
     all_frames.append(outlines)
   # Real deck press and local camera mechanics, not just matched transforms.
   for tile in [Vector2.ONE*n*.5,Vector2(1,1),Vector2(n-1,1),Vector2(1,n-1),Vector2.ONE*(n-1)]:
    var p=deck.map_point(tile)
    check(deck.on_map(p) and deck.mini_click(p).distance_to(tile)<.001,"diamond roundtrip")
    var click=InputEventMouseButton.new();click.position=p;click.button_index=MOUSE_BUTTON_LEFT;click.pressed=true
    deck.press(click)
    check(g.minimoving and g.focus.distance_to(tile+g.watch.offset())<.001,"camera press")
   check(deck.mini_click(deck.map_point(Vector2(-5,n+5))).distance_to(Vector2(0,n))<.001,"drag clamps unchanged")
 check(g.packets.is_empty(),"local locator emitted gameplay packet")
 check(full>0 and clipped>0 and out>0,"exercise full, clipped and entirely off-map")
 var worst=100.;var low=0
 var backing=ink_color
 for c in colors:
  worst=minf(worst,maxf(contrast(c,Color.WHITE),contrast(c,backing)))
  if contrast(c,Color.WHITE)<3.:low+=1
 check(worst>=3.,"two-tone locator insufficient contrast")
 print(JSON.stringify({"tiles":n,"seats":info.players.size(),"workers":expected_workers,"unitRows":g.units.size(),"terrainPixels":terrain_pixels,"waterPixels":water,"waterBelow3to1":weak_water,"whiteBelow3to1":weak,"sampleWhiteBelow3to1":low,"sampleWorstTwoToneContrast":worst,"fullFrames":full,"clippedFrames":clipped,"offMapFrames":out}))
 if OS.get_environment("AON_CAMERA_PREVIEW_DIR")!="":
  var report={"center":[preview_origin.x,preview_origin.y],"frames":all_frames,"markers":preview_markers}
  var output=FileAccess.open(OS.get_environment("AON_CAMERA_PREVIEW_DIR").path_join(str(n)+"-camera.json"),FileAccess.WRITE)
  output.store_string(JSON.stringify(report))
 mixed_markers(g,deck)
 for node in [g.camera,g.world,g.hud,g.chart,g.dash,g.lens,g.ui]:node.free()
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.free()
func _initialize():call_deferred("run")
func run():
 var path=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 var baseline=OS.get_environment("AON_CAMERA_BASELINE")=="1"
 check(not path.is_empty(),"set real fixture directory")
 sample(path.path_join("small.json"),30,baseline)
 sample(path.path_join("colossal.json"),2000,baseline)
 print("Pass: camera frame geometry, terrain contrast, local navigation and real marker rows")
 quit()
