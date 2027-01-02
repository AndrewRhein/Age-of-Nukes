extends SceneTree
const Preview=preload("res://scenario_preview_image.gd")
const Ground=preload("res://terrain.gd")
var failures=0

func check(ok,why):
 if not ok:failures+=1;printerr(why)

# Exact former pixel loop, including unusual surface byte values and
# Godot's real nearest-neighbor resize.
func reference(raw,edge,surface=PackedByteArray()):
 if edge<1 or edge>512 or raw.size()!=edge*edge:return null
 var pixels=PackedByteArray();pixels.resize(edge*edge*3)
 for i in raw.size():
  var c=Preview.terrain_color(raw[i])
  if raw[i]>=128 and surface.size()==raw.size() and surface[i]>0:c=Ground.appearance_color(surface[i],raw[i]<=150)
  pixels[i*3]=roundi(c.r*255);pixels[i*3+1]=roundi(c.g*255);pixels[i*3+2]=roundi(c.b*255)
 var img=Image.create_from_data(edge,edge,false,Image.FORMAT_RGB8,pixels)
 if edge!=Preview.EDGE:img.resize(Preview.EDGE,Preview.EDGE,Image.INTERPOLATE_NEAREST)
 return img

func fixture(edge):
 var raw=PackedByteArray();raw.resize(edge*edge)
 var appearance=PackedByteArray();appearance.resize(raw.size())
 var all_bytes=PackedByteArray();all_bytes.resize(raw.size())
 for i in raw.size():
  raw[i]=i%256
  appearance[i]=(i/256)%5
  all_bytes[i]=(i/256)%256
 return [raw,appearance,all_bytes]

func equal(a,b):
 return a!=null and b!=null and a.get_size()==b.get_size() and a.get_format()==b.get_format() and a.get_data()==b.get_data()

func measure(raw,edge,surface,label):
 var old=[]
 var revised=[]
 var ratios=[]
 for sample in range(7):
  var pair=[0.,0.]
  for i in ([0,1] if sample%2==0 else [1,0]):
   var start=Time.get_ticks_usec()
   var actual=reference(raw,edge,surface) if i==0 else Preview.terrain(raw,edge,surface)
   pair[i]=(Time.get_ticks_usec()-start)/1000.
   check(actual!=null,"Preview missing")
  old.append(pair[0]);revised.append(pair[1]);ratios.append(pair[1]/maxf(.001,pair[0]))
 old.sort();revised.sort();ratios.sort()
 print("PREVIEW_MEDIAN_MS ",label," ",old[3]," -> ",revised[3]," paired ratio=",ratios[3])

# Confirm the native Image.resize sample-center convention for every
# larger source width accepted by this helper, not only the current six
# packaged map widths. One-dimensional RGB indices identify exact pixels.
func compare_native_axes():
 for edge in range(Preview.EDGE+1,513):
  var raw=PackedByteArray();raw.resize(edge*3)
  for x in edge:raw[x*3]=x&255;raw[x*3+1]=(x>>8)&255
  for vertical in [false,true]:
   var img=Image.create_from_data(1 if vertical else edge,edge if vertical else 1,false,Image.FORMAT_RGB8,raw)
   img.resize(1 if vertical else Preview.EDGE,Preview.EDGE if vertical else 1,Image.INTERPOLATE_NEAREST)
   var out=img.get_data()
   for x in Preview.EDGE:
    var native_index=out[x*3]|(out[x*3+1]<<8)
    check(native_index==(2*x+1)*edge/(2*Preview.EDGE),"Native nearest source mismatch "+str([edge,vertical,x]))

func run():
 var f=fixture(448)
 var t=Time.get_ticks_usec();var expected=reference(f[0],448,f[1]);var baseline=(Time.get_ticks_usec()-t)/1000.
 t=Time.get_ticks_usec();var actual=Preview.terrain(f[0],448,f[1]);var cold=(Time.get_ticks_usec()-t)/1000.
 check(equal(expected,actual),"Cold image pixel bytes or format differs")
 print("PREVIEW_COLD_MS 448-edge mixed land/water/authored surface ",baseline," -> ",cold)
 compare_native_axes()
 for edge in [184,224,264,289,290,311,312,376,447,448,512,288,1,7]:
  f=fixture(edge)
  for paint in [PackedByteArray(),f[1],f[2],PackedByteArray([1,2,3])]:
   check(equal(reference(f[0],edge,paint),Preview.terrain(f[0],edge,paint)),"Pixel mismatch at edge %d surface length %d"%[edge,paint.size()])
 f=fixture(448)
 measure(f[0],448,f[1],"448-edge valid mixed appearance")
 measure(f[0],448,PackedByteArray(),"448-edge no appearance")
 f=fixture(184)
 measure(f[0],184,f[1],"184-edge valid mixed appearance")
 check(Preview.terrain(PackedByteArray(),0)==null and Preview.terrain(PackedByteArray([0]),513)==null and Preview.terrain(PackedByteArray([0]),184)==null,"Invalid raster accepted")
 # Direct helper callers previously accepted normal arrays; keep parity
 # (including fractional raw class and a short surface mismatch).
 var raw=[0.,98.,99.,127.,128.,150.,151.,255.,200.]
 check(equal(reference(raw,3,[1,2,3,4,0,1,2,3,4]),Preview.terrain(raw,3,[1,2,3,4,0,1,2,3,4])),"Generic numeric array parity")
 if not failures:print("Pass: exact native thumbnail RGB bytes, cold/reuse, all supported widths, all byte combinations, malformed appearance and invalid raster")
 quit(int(failures>0))

func _init():run.call_deferred()
