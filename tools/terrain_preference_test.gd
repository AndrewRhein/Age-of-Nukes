extends SceneTree
const Ground=preload("res://terrain.gd")

class Field extends "res://main.gd":
 var saves=0
 func _ready():pass
 func _process(_dt):pass
 func save_profile():saves+=1

var failures=0
func check(ok,why):
 if not ok:
  printerr(why)
  failures+=1

# Compare the actual optimized raster to the original per-tile rule,
# including thresholds, single-pixel runs, row boundaries and full rows.
func check_preview_raster():
 for n in [1,16,184,448]:
  var raw=PackedByteArray()
  raw.resize(n*n)
  for i in raw.size():
   raw[i]=i%256 if n==16 else 0 if i/n%3==0 else 255 if i/n%3==1 else (i%17)*15
  for surface in Ground.SURFACES:
   var paint=Ground.style({"map":3,"biome":"desert"},surface)
   var expected=Image.create_empty(n,n,false,Image.FORMAT_RGBA8)
   for i in raw.size():
    var t=raw[i]
    var c=Color("0b2f49") if t<=75 else Color("15506a") if t<128 else paint[2] if t<=150 else paint[1]
    expected.set_pixel(i%n,i/n,c)
   check(Ground.preview(raw,n,paint).get_data()==expected.get_data(),"Raster differs for %s x %s, %s"%[n,n,surface])
 check(Ground.preview(PackedByteArray([1,2,3]),2,Ground.style({}))==null,"Invalid dimensions should not create a thumbnail")

func _init():run.call_deferred()

func run():
 check_preview_raster()
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.options_ui()
 var choices=g.ui.get_children().filter(func(c):return c is OptionButton and c.item_count==Ground.SURFACES.size())
 check(choices.size()==1,"Ground appearance setting not present")
 if choices.size()!=1:quit(1);return
 var control=choices[0]
 check(control.selected==0 and control.get_item_text(0)=="Map default","Old profiles must keep native map appearance")
 check(g.ui.get_children().all(func(c):return c.position.y>=g.size.y*.5-256 and c.position.y+c.size.y<=g.size.y*.5+256),"Options row outside panel")
 var sample={"map":3,"biome":"desert","n":2,"preview":Marshalls.raw_to_base64(PackedByteArray([220,140,80,220])),"bases":[]}
 var unchanged=sample.duplicate(true)
 for i in Ground.SURFACES.size():
  g.preview_key="old"
  control.select(i)
  control.item_selected.emit(i)
  check(g.terrain_surface==Ground.SURFACES[i] and g.preview_key=="","Setting failed to update or invalidate preview")
  g.show_preview(sample)
  var paint=Ground.style(sample,Ground.SURFACES[i])
  var image=g.preview_tex.get_image()
  check(image.get_pixel(0,0).is_equal_approx(paint[1]) and image.get_pixel(1,0).is_equal_approx(paint[2]),"Preview palette did not match ground preference")
  check(image.get_pixel(0,1).is_equal_approx(Color("15506a")) and sample==unchanged,"Cosmetic setting altered water or match packet")
 check(g.saves==Ground.SURFACES.size(),"Preference was not saved on selection")
 check(Ground.preference(33)=="auto" and Ground.preference("bogus")=="auto","Invalid preference not reset")
 g.queue_free()
 await process_frame
 if not failures:print("Pass: local terrain setting, five appearance choices, byte-identical preview raster and native map packet")
 quit(int(failures>0))
