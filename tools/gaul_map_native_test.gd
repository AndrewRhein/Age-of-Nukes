extends SceneTree
const Library=preload("res://scenario_library.gd")
const Preview=preload("res://scenario_preview_image.gd")
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func frames():
 await process_frame
 await process_frame
func run():
 var host=Control.new();root.add_child(host);host.size=Vector2(1024,600)
 var panel=Library.new();host.add_child(panel)
 var opened=[]
 panel.open_requested.connect(func(raw,hash):opened.append([raw,hash]))
 for seats in [2,4,12]:
  check(panel.setup(),"Could not open production library")
  var name="gaul-"+str(seats);var index=-1
  for i in panel.rows.size():
   if panel.rows[i].name==name:index=i;break
  check(index>=0,"Missing shipped "+name)
  if index<0:continue
  panel.list.select(index);panel.list.item_selected.emit(index)
  check(not panel.open_button.disabled and panel.delete_button.disabled,"Shipped map must be openable, never deletable.")
  check(panel.selected.get("bundled",false),"Expected packaged identity")
  check("Players: "+str(seats) in panel.details.text,"Wrong packaged seat count")
  await frames()
  var expected=FileAccess.get_file_as_string("res://data/"+name+".json")
  panel.delete_button.pressed.emit()
  check(not panel.confirmation.visible,"Packaged deletion must never be offered.")
  panel.open_button.pressed.emit()
  check(not opened.is_empty() and opened.back()==[expected,expected.sha256_text()],"Native Open did not emit exact packaged canonical bytes/hash.")
 check(opened.size()==3,"Expected all three packaged import signals")
 var evidence=OS.get_environment("AON_GAUL_EVIDENCE")
 if not evidence.is_empty():
  var packet=JSON.parse_string(FileAccess.get_file_as_string(evidence.path_join("actual-4-preview.json")))
  var doc=JSON.parse_string(FileAccess.get_file_as_string("res://data/gaul-4.json"))
  check(packet is Dictionary and packet.get("n")==448,"Actual World preview absent")
  if packet is Dictionary:
   var rendered=Preview.render(Marshalls.base64_to_raw(packet.preview),int(packet.n),packet,doc,["#6db2ff","#f8b463","#d792df","#8cd5aa"])
   check(not rendered.is_empty() and rendered.counts.starts==4 and rendered.counts.regions==16 and rendered.counts.nodes>1700,"Native actual preview count mismatch")
   if not rendered.is_empty():
    var full=rendered.image.duplicate();full.resize(864,864,Image.INTERPOLATE_NEAREST)
    check(full.save_png(evidence.path_join("gaul-native-overview.png"))==OK,"Could not save native overview.")
    var raster=rendered.image.get_size()
    var scale=Vector2(raster)/448.0
    var metadata=JSON.parse_string(FileAccess.get_file_as_string("res://data/gaul-geography.json"))
    var crop=metadata.detailCrop
    var rect=Rect2i(Vector2i(Vector2(crop[0],crop[1])*scale),Vector2i(Vector2(crop[2]-crop[0],crop[3]-crop[1])*scale))
    check(Rect2i(Vector2i.ZERO,raster).encloses(rect),"Requested detail exceeds actual native raster.")
    var detail=rendered.image.get_region(rect);detail.resize(rect.size.x*8,rect.size.y*8,Image.INTERPOLATE_NEAREST)
    check(detail.save_png(evidence.path_join("gaul-native-armorica.png"))==OK,"Could not save native Armorica detail.")
    # Full-resolution actual World raster, using the native preview palette.
    # This avoids hiding one-tile channels in the ordinary 288px thumbnail.
    var raw=Marshalls.base64_to_raw(packet.preview)
    var river_crop=metadata.rivers.detailCrop
    var cw=int(river_crop[2]-river_crop[0]);var ch=int(river_crop[3]-river_crop[1])
    var channels=Image.create(cw,ch,false,Image.FORMAT_RGB8)
    for y in ch:
     for x in cw:
      var tile=(int(river_crop[1])+y)*int(packet.n)+int(river_crop[0])+x
      channels.set_pixel(x,y,Preview.terrain_color(raw[tile]))
    channels.resize(cw*6,ch*6,Image.INTERPOLATE_NEAREST)
    check(channels.save_png(evidence.path_join("gaul-native-rivers.png"))==OK,"Could not save full-resolution actual river raster.")
 host.queue_free();await frames()
 if not failures:print("Pass: packaged Gaul library entries open exact canonical bytes, cannot delete, and render actual World tile/resource/region preview.")
 quit(int(failures>0))
func _init():run.call_deferred()
