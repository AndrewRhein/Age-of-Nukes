extends SceneTree
# Exact real backend compare reports, native panel UI, and independently
# preserved prior map raster/mask source. CPU timings descriptive only.
# CIVS=none node tools/scenario_compare_map_fixture.mjs /tmp/aon-compare.json
# AON_SCENARIO_COMPARE_MAP_FIXTURE=/tmp/aon-compare.json godot --headless --audio-driver Dummy --script tools/scenario_compare_map_performance_test.gd
# Optional AON_SCENARIO_COMPARE_MAP_BENCH=1 repeats actual panel switches.
var bench=OS.get_environment("AON_SCENARIO_COMPARE_MAP_BENCH")=="1"
const MapView=preload("res://scenario_compare_map.gd")
const ComparePanel=preload("res://scenario_compare_panel.gd")
class BeforeMap extends MapView:
 func set_frame(edge:int):
  if edge<current_edge or edge>448 or edge%8!=0 or actual.size()!=current_edge*current_edge:return false
  if frame_edge==edge and base_image!=null:return true
  frame_edge=edge
  var rgb=PackedByteArray();rgb.resize(edge*edge*3)
  for y in edge:
   for x in edge:
    var c=OUTSIDE
    if x<current_edge and y<current_edge:
     var v=actual[x+y*current_edge]
     c=Color("17394c") if v<=98 else Color("285770") if v<128 else Color("536c49") if v<=150 else Color("6b8057")
     var index=x+y*current_edge
     if v>=128 and appearance.size()==actual.size() and appearance[index]>0:c=Ground.appearance_color(appearance[index],v<=150)
    var j=(x+y*edge)*3;rgb[j]=roundi(c.r*255);rgb[j+1]=roundi(c.g*255);rgb[j+2]=roundi(c.b*255)
  base_image=Image.create_from_data(edge,edge,false,Image.FORMAT_RGB8,rgb)
  clear_mask();fit();return true
 func set_mask(mask:Dictionary,expected_edge:int)->bool:
  clear_mask()
  if not whole(mask.get("edge"),184,448) or int(mask.edge)!=expected_edge or expected_edge<current_edge or expected_edge%8!=0 or not mask.get("encoding") is String or mask.get("encoding")!="base64-bitset-lsb0" or not whole(mask.get("changedTiles"),0,expected_edge*expected_edge) or not mask.get("bits") is String:return false
  var count=int(mask.changedTiles)
  if count==0:
   if mask.bits!="" or mask.get("bounds")!=null:return false
   if not set_frame(expected_edge):return false
   clear_mask();return true
  var rect=mask.get("bounds")
  if not rect is Array or rect.size()!=4 or not whole(rect[0],0,expected_edge-1) or not whole(rect[1],0,expected_edge-1) or not whole(rect[2],1,expected_edge) or not whole(rect[3],1,expected_edge):return false
  var expected=Rect2i(int(rect[0]),int(rect[1]),int(rect[2]),int(rect[3]))
  if not Rect2i(0,0,expected_edge,expected_edge).encloses(expected):return false
  var bytes=Marshalls.base64_to_raw(mask.bits)
  if bytes.size()!=ceili(float(expected_edge*expected_edge)/8.) or Marshalls.raw_to_base64(bytes)!=mask.bits:return false
  var min_x=expected_edge;var min_y=expected_edge;var max_x=-1;var max_y=-1;var actual_count=0
  # Iterate only nonzero bytes; exact changed pixels, even when samples omit
  # every row, remain represented at their true coordinate.
  for index in bytes.size():
   var byte=int(bytes[index])
   if byte==0:continue
   for k in 8:
    if (byte & (1<<k))==0:continue
    var j=index*8+k
    if j>=expected_edge*expected_edge:return false
    var x=j%expected_edge;var y=j/expected_edge
    min_x=mini(min_x,x);max_x=maxi(max_x,x);min_y=mini(min_y,y);max_y=maxi(max_y,y);actual_count+=1
  if actual_count!=count or expected!=Rect2i(min_x,min_y,max_x-min_x+1,max_y-min_y+1):return false
  if not set_frame(expected_edge):return false
  bits=bytes;changed_tiles=count;bounds=expected;display_image=base_image.duplicate()
  for index in bits.size():
   var byte=int(bits[index])
   if byte==0:continue
   for k in 8:
    if byte&(1<<k):
     var j=index*8+k;display_image.set_pixel(j%frame_edge,j/frame_edge,HIGHLIGHT)
  texture=ImageTexture.create_from_image(display_image);queue_redraw();return true

class PanelProbe extends ComparePanel:
 var variant=0
 func _init(code):variant=code
 func build():
  if built:return
  super.build()
  if variant==1:return
  var old=viewer;var parent=old.get_parent();var index=old.get_index()
  parent.remove_child(old);old.free()
  viewer=BeforeMap.new()
  viewer.custom_minimum_size.y=135;viewer.size_flags_vertical=Control.SIZE_EXPAND_FILL
  parent.add_child(viewer);parent.move_child(viewer,index)
  viewer.cursor_changed.connect(func(tile,changed):
   if Rect2i(0,0,viewer.frame_edge,viewer.frame_edge).has_point(tile):cursor_label.text="Tile %d,%d  ·  %s"%[tile.x,tile.y,"changed" if changed else "not highlighted"]
   else:cursor_label.text="Wheel zoom · drag to pan")
func setup(f,variant):
 var p=PanelProbe.new(variant);p.size=Vector2(1100,720);root.add_child(p)
 var raw=Marshalls.base64_to_raw(f.preview.preview);var paint=Marshalls.base64_to_raw(f.preview.get("surfaceMask",""))
 var t=Time.get_ticks_usec()
 if not p.setup(raw,int(f.preview.n),f.afterHash,"","",paint):
  printerr("setup failed");quit(1);return null
 var setup_us=Time.get_ticks_usec()-t
 p.set_baseline(f.before,f.beforeHash,"Actual baseline");p.request_compare()
 if not p.show_result(p.revision,f.beforeHash,f.afterHash,f.report):
  printerr("actual report rejected ",p.status.text);quit(1);return null
 return [p,setup_us]
func check_equal(a,b,label):
 var x=a.viewer;var y=b.viewer
 if x.current_edge!=y.current_edge or x.frame_edge!=y.frame_edge or x.changed_tiles!=y.changed_tiles or x.bounds!=y.bounds or x.bits!=y.bits or x.zoom!=y.zoom or x.pan!=y.pan or x.base_image.get_size()!=y.base_image.get_size() or x.base_image.get_format()!=y.base_image.get_format() or x.base_image.get_data()!=y.base_image.get_data() or x.display_image.get_data()!=y.display_image.get_data() or a.details.text!=b.details.text or a.legend.text!=b.legend.text or a.focus_button.disabled!=b.focus_button.disabled or a.report!=b.report or a.current_hash!=b.current_hash or a.baseline!=b.baseline:
  printerr("exact comparison mismatch ",label);quit(1);return false
 return true
func pct(values):
 values.sort();return [values[values.size()/2],values[ceili(values.size()*.95)-1],values.reduce(func(a,b):return a+b,0)]
func equal_views(a,b,label):
 if a.current_edge!=b.current_edge or a.frame_edge!=b.frame_edge or a.changed_tiles!=b.changed_tiles or a.bounds!=b.bounds or a.bits!=b.bits or a.zoom!=b.zoom or a.pan!=b.pan or a.base_image.get_size()!=b.base_image.get_size() or a.base_image.get_format()!=b.base_image.get_format() or a.base_image.get_data()!=b.base_image.get_data() or a.display_image.get_data()!=b.display_image.get_data():
  printerr("strict view mismatch ",label);quit(1);return false
 return true
func mask_from_bytes(edge,bytes):
 var min_x=edge;var min_y=edge;var max_x=-1;var max_y=-1;var count=0
 for j in edge*edge:
  if int(bytes[j>>3])&(1<<(j&7)):
   var x=j%edge;var y=j/edge
   min_x=mini(min_x,x);max_x=maxi(max_x,x);min_y=mini(min_y,y);max_y=maxi(max_y,y);count+=1
 return {"edge":edge,"encoding":"base64-bitset-lsb0","changedTiles":count,"bounds":[min_x,min_y,max_x-min_x+1,max_y-min_y+1] if count else null,"bits":Marshalls.raw_to_base64(bytes) if count else ""}
func palette_and_mask_controls():
 var views=[BeforeMap.new(),MapView.new()]
 for v in views:root.add_child(v);v.size=Vector2(410,310)
 # Every raw byte against every appearance byte, including unexpected codes;
 # existing RGB8 quantization and outside frame are byte-identical.
 var raw=PackedByteArray();raw.resize(256*256);var paint=PackedByteArray();paint.resize(raw.size())
 for i in raw.size():raw[i]=i%256;paint[i]=i/256
 for appearance in [paint,PackedByteArray(),PackedByteArray([4,1,2])]:
  for v in views:
   if not v.set_current(raw,256,appearance):printerr("valid palette fixture rejected");quit(1);return false
  if not equal_views(views[0],views[1],"palette all 65536 pairs"):return false
  for edge in [448,264,256]:
   for v in views:
    if not v.set_frame(edge):printerr("valid outside frame rejected");quit(1);return false
   if not equal_views(views[0],views[1],"outside frame"+str(edge)):return false
 # Every byte bit pattern, including row ends and first/last bit, full
 # bytes mixed with partial zero. Verify exact per-tile hit for all cells.
 var edge=448;var bytes=PackedByteArray();bytes.resize(edge*edge/8)
 for i in bytes.size():bytes[i]=i%256
 bytes[0]=255;bytes[edge/8-1]=255;bytes[edge/8]=255;bytes[-1]=255
 var good=mask_from_bytes(edge,bytes)
 for v in views:
  if not v.set_mask(good,edge):printerr("valid exhaustive mask rejected");quit(1);return false
 if not equal_views(views[0],views[1],"every LSB byte and row boundary"):return false
 for j in edge*edge:
  var pt=Vector2i(j%edge,j/edge);var expected=(int(bytes[j>>3])&(1<<(j&7)))!=0
  if views[0].is_changed(pt)!=expected or views[1].is_changed(pt)!=expected:printerr("LSB hit drift ",pt);quit(1);return false
 # A sparse mask with full byte at x=440..447 and partial in the next row.
 var sparse=PackedByteArray();sparse.resize(bytes.size());sparse[edge/8-1]=255;sparse[edge/8]=129;sparse[-1]=1
 var bound=mask_from_bytes(edge,sparse)
 for v in views:
  if not v.set_mask(bound,edge) or not v.focus_changes():printerr("dense byte boundary/focus rejected");quit(1);return false
 if not equal_views(views[0],views[1],"full-byte plus partial bounds/focus"):return false
 # Native wheel, drag and cursor projection preserve the exact current tile.
 for v in views:
  var wheel=InputEventMouseButton.new();wheel.position=Vector2(170,112);wheel.button_index=MOUSE_BUTTON_WHEEL_UP;wheel.pressed=true;v._gui_input(wheel)
  var press=InputEventMouseButton.new();press.position=Vector2(170,112);press.button_index=MOUSE_BUTTON_MIDDLE;press.pressed=true;v._gui_input(press)
  var motion=InputEventMouseMotion.new();motion.position=Vector2(190,138);motion.relative=Vector2(20,26);v._gui_input(motion)
  press.pressed=false;v._gui_input(press)
 if not equal_views(views[0],views[1],"native wheel/pan"):return false
 for pt in [Vector2i(440,0),Vector2i(0,1),Vector2i(447,447)]:
  if views[0].tile_at(views[0].point_at(pt))!=views[1].tile_at(views[1].point_at(pt)):printerr("pan tile parity");quit(1);return false
 # Reject each malformed input with old overlay cleared, then immediately
 # accept the valid mask on the same frame. Include noncanonical encoding
 # and wrong-size/fractional bounds without normalizing them.
 var bad_cases=[]
 for key in ["changedTiles","bounds","bits","edge","encoding"]:
  var bad=bound.duplicate(true)
  match key:
   "changedTiles":bad.changedTiles+=1
   "bounds":bad.bounds=[0,0,1,1]
   "bits":bad.bits=bad.bits.left(8)
   "edge":bad.edge=440
   "encoding":bad.encoding="wrong"
  bad_cases.append(bad)
 var bad=bound.duplicate(true);bad.bits+=" ";bad_cases.append(bad)
 bad=bound.duplicate(true);bad.changedTiles=.5;bad_cases.append(bad)
 bad=bound.duplicate(true);bad.bounds=[0,0,448.5,1];bad_cases.append(bad)
 bad=bound.duplicate(true);bad.changedTiles=0;bad_cases.append(bad)
 bad=bound.duplicate(true);bad.bits="";bad_cases.append(bad)
 bad=bound.duplicate(true);bad.bounds=[447,447,2,2];bad_cases.append(bad)
 for m in bad_cases:
  for v in views:
   if v.set_mask(m,edge) or v.changed_tiles!=0 or not v.bits.is_empty():printerr("Malformed mask accepted/retained");quit(1);return false
  if not equal_views(views[0],views[1],"malformed cleared"):return false
  for v in views:
   if not v.set_mask(bound,edge):printerr("valid mask recovery rejected");quit(1);return false
  if not equal_views(views[0],views[1],"valid recovery"):return false
 var empty={"edge":edge,"encoding":"base64-bitset-lsb0","changedTiles":0,"bounds":null,"bits":""}
 for v in views:
  if not v.set_mask(empty,edge) or v.focus_changes():printerr("Exact empty mask/focus failed");quit(1);return false
 if not equal_views(views[0],views[1],"empty exact mask"):return false
 for v in views:v.free()
 print("PASS exact RGB palette every 65536 raw/appearance pairs, outside frame, all bit patterns, full/partial row bounds, native pan/zoom, malformed clear and recovery")
 return true
func alternating_control():
 var views=[BeforeMap.new(),MapView.new()]
 var raw=PackedByteArray();raw.resize(448*448)
 var paint=PackedByteArray();paint.resize(raw.size())
 for i in raw.size():raw[i]=0 if (i+i/448)%2 else 255;paint[i]=i%4+1
 var times=[[],[]]
 for r in (4 if bench else 1):
  for k in ([0,1] if r%2==0 else [1,0]):
   var t=Time.get_ticks_usec()
   if not views[k].set_current(raw,448,paint):printerr("alternating valid frame rejected");quit(1);return false
   times[k].append(Time.get_ticks_usec()-t)
  if not equal_views(views[0],views[1],"alternating every pixel"):return false
 for v in views:
  if v.set_current(PackedByteArray([1]),448) or v.set_frame(440):
   printerr("invalid input accepted");quit(1);return false
 if not equal_views(views[0],views[1],"invalid current/frame preserved"):return false
 for v in views:v.free()
 print(JSON.stringify({"synthetic":"alternating pixel frame","prior":pct(times[0]),"candidate":pct(times[1])}))
 return true
func _initialize():call_deferred("run")
func run():
 root.size=Vector2i(1200,800)
 if not palette_and_mask_controls():return
 if not alternating_control():return
 var path=OS.get_environment("AON_SCENARIO_COMPARE_MAP_FIXTURE")
 if path.is_empty() or not FileAccess.file_exists(path):printerr("Actual compare fixture missing");quit(1);return
 var f=JSON.parse_string(FileAccess.get_file_as_string(path))
 if not f or int(f.largeDense.preview.n)!=448 or f.largeDense.report.surfaces.mask.changedTiles!=448*448 or not f.unchanged.report.sameHash:printerr("Invalid actual large/unchanged compare fixture");quit(1);return
 for label in ["smallDense","largeDense","largeSparse","crossSize","unchanged"]:
  for variant in [1]:
   var open=[[],[]];var times={}
   for key in ["terrain","surfaces","actualTerrain","resources","summary"]:times[key]=[[],[]]
   for r in (4 if bench else 2):
    var arms=[null,null]
    for k in ([0,1] if r%2==0 else [1,0]):
     arms[k]=setup(f[label],k)
     if arms[k]==null:return
     open[k].append(arms[k][1])
    var panels=[arms[0][0],arms[1][0]]
    if not check_equal(panels[0],panels[1],label+" open"):return
    for i in (3 if bench else 1):
     for key in times:
      for k in ([0,1] if (r+i)%2==0 else [1,0]):
       var p=panels[k];var t=Time.get_ticks_usec();p.show_section(ComparePanel.KEYS.find(key))
       times[key][k].append(Time.get_ticks_usec()-t)
      if not check_equal(panels[0],panels[1],label+" "+key):return
      if panels[0].viewer.changed_tiles>0:
       for p in panels:p.viewer.focus_changes()
       if not check_equal(panels[0],panels[1],label+" focus"):return
       var tile=panels[0].viewer.bounds.position
       if panels[0].viewer.is_changed(tile)!=panels[1].viewer.is_changed(tile) or panels[0].viewer.tile_at(panels[0].viewer.point_at(tile))!=panels[1].viewer.tile_at(panels[1].viewer.point_at(tile)):printerr("focus/pick mismatch");quit(1);return
    for p in panels:p.show_section(ComparePanel.KEYS.find("surfaces"))
    for p in panels:
     p.report.surfaces.mask.changedTiles+=1
     p.show_section(ComparePanel.KEYS.find("surfaces"))
     if p.viewer.changed_tiles!=0 or "Invalid returned tile mask" not in p.legend.text:
      printerr("invalid actual returned mask retained overlay");quit(1);return
    if not check_equal(panels[0],panels[1],label+" malformed returned section"):return
    for p in panels:p.report=f[label].report.duplicate(true);p.show_section(ComparePanel.KEYS.find("surfaces"))
    if not check_equal(panels[0],panels[1],label+" returned report recovery"):return
    for p in panels:p.free()
   var summary={}
   for key in times:summary[key]=[pct(times[key][0]),pct(times[key][1])]
   print(JSON.stringify({"fixture":label,"variant":variant,"open":[pct(open[0]),pct(open[1])],"sections":summary}))
 print("Pass: native compare map exact RGB spans, strict ordered bitset, current/cross-size panel sections and unchanged report parity")
 quit(0)
