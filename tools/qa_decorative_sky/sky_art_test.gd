extends SceneTree
const SkyArt=preload("res://sky_burst.gd")
class Ink:
 var stamps:Array=[]
 var transform:Array=[]
 func draw_set_transform(p,r=0.,s=Vector2.ONE):transform=[p,r,s]
 func draw_texture_rect_region(tex,rect,src,color,_transpose=false,_clip=true):stamps.append([tex.resource_path,rect,src,color,transform.duplicate()])
class Native extends Control:
 var draws=0
 var count=0
 func _draw():
  var samples=SkyArt.batch([{"center":Vector2(150,150),"extent":120.,"phase":.18,"seed":17}],false)
  SkyArt.paint(self,samples)
  draws+=1;count=samples.size()
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr("ERROR: SKY ART QA "+why)
func valid(stamps:Array)->bool:
 for s in stamps:
  if not s[0] in [0,1] or s[1]<0 or s[1]>=16 or not s[2].is_finite() or not s[3].is_finite() or s[3].x<=0 or s[3].y<=0 or not is_finite(s[4]) or s[5].a<=0. or s[5].a>1.:return false
 return true
func asset(tex):
 check(tex.get_size()==Vector2(1024,1024),"original 1024² atlas")
 var im=Image.new()
 var err=im.load_webp_from_buffer(FileAccess.get_file_as_bytes(tex.resource_path))
 check(err==OK and im.get_width()==1024 and im.get_height()==1024 and im.detect_alpha()!=Image.ALPHA_NONE,"original RGBA source")
 if err!=OK:return
 for cell in 16:
  var x=(cell%4)*256;var y=int(cell/4)*256;var peak=0.
  for j in range(8,248,4):
   for i in range(8,248,4):peak=maxf(peak,im.get_pixel(x+i,y+j).a)
  check(peak>.5,"actual organic art cell "+str(cell))
  for i in 256:check(im.get_pixel(x+i,y).a==0. and im.get_pixel(x+i,y+255).a==0. and im.get_pixel(x,y+i).a==0. and im.get_pixel(x+255,y+i).a==0.,"transparent atlas gutter")
func quant(a:Array):
 a.sort();return [a[a.size()/2],a[ceili(a.size()*.95)-1]]
func _initialize():call_deferred("run")
func run():
 asset(SkyArt.MAGIC);asset(SkyArt.WARM)
 var max_count=[0,0];var max_area=[0.,0.]
 var phases=[0.,.02,.06,.12,.18,.24,.35,.50,.65,.80,.91,.98]
 for low in [false,true]:
  var l=int(low);var cap=SkyArt.CAP_LOW if low else SkyArt.CAP_HIGH
  for t in phases:
   var a=SkyArt.compose(Vector2(400,250),300.,t,low,17)
   var b=SkyArt.compose(Vector2(400,250),300.,t,low,17)
   check(a==b and valid(a),"deterministic finite stamps "+str(t)+" "+str(low))
   check(a.size()<=cap,"bounded stamp count")
   max_count[l]=maxi(max_count[l],a.size())
   var area=0.
   for s in a:area+=s[3].x*s[3].y
   max_area[l]=maxf(max_area[l],area)
   var ink=Ink.new();SkyArt.paint(ink,a)
   check(ink.stamps.size()==a.size() and ink.transform==[Vector2.ZERO,0.,Vector2.ONE],"actual draw command/transform reset")
  check(SkyArt.compose(Vector2.ZERO,0.,.3,low).is_empty() and SkyArt.compose(Vector2.ZERO,100.,-1.,low).is_empty() and SkyArt.compose(Vector2.ZERO,100.,1.,low).is_empty(),"expired or invalid art never renders")
  var early=SkyArt.compose(Vector2.ZERO,290.,.06,low,17);var late=SkyArt.compose(Vector2.ZERO,290.,.65,low,17)
  check(early!=late and early!=SkyArt.compose(Vector2.ZERO,290.,.06,low,45),"time and seed distinct")
  check(early.any(func(s):return s[0]==1 and s[1]<4) and early.any(func(s):return s[0]==1 and s[1]>=4 and s[1]<8),"real warm flame and smoke atlas layers")
  check(early.any(func(s):return s[0]==1 and s[1]>=8 and s[1]<12) and early.any(func(s):return s[0]==0 and s[1]==14),"textured filaments and glints")
  check(late.any(func(s):return s[0]==1 and s[1]>=4 and s[1]<8) and not late.any(func(s):return s[0]==1 and s[1]<4),"fire cleared, lingering smoke")
  var cues=[]
  for i in 10:cues.append({"center":Vector2(500+i,320+i),"extent":380.,"phase":.18,"seed":i})
  var six=SkyArt.batch(cues.slice(0,6),low);var capped=SkyArt.batch(cues,low)
  check(six==capped and valid(capped) and capped.size()<=SkyArt.MAX_CUES*cap,"dense decorative cue cap")
  var area_cap=SkyArt.AREA_LOW if low else SkyArt.AREA_HIGH
  check(SkyArt.quad_area(capped)<=area_cap+.1,"hard dense quad-area budget")
  var largest_area=0.
  for phase_idx in range(0,1000,5):
   for row in cues:row.phase=float(phase_idx)/1000.
   var dense=SkyArt.batch(cues,low)
   largest_area=maxf(largest_area,SkyArt.quad_area(dense))
   check(valid(dense) and dense.size()<=SkyArt.MAX_CUES*cap and SkyArt.quad_area(dense)<=area_cap+.1,"continuous sampled dense phase budget")
  print("SKY_DENSE_AREA ",JSON.stringify({"low":low,"sampled_max":largest_area,"hard_cap":area_cap}))
  for row in cues:row.phase=.18
  for count in [1,3,6]:
   var batch_cues=cues.slice(0,count);var times=[];var count_seen=0
   for i in 260:
    var begin=Time.get_ticks_usec();var stamps=SkyArt.batch(batch_cues,low)
    var elapsed=Time.get_ticks_usec()-begin
    if i>=20:times.append(elapsed)
    count_seen=stamps.size()
   print("SKY_CPU ",JSON.stringify({"low":low,"cues":count,"stamps":count_seen,"p50_p95_us":quant(times)}))
 check(max_count[0]>max_count[1] and max_area[1]<max_area[0],"reduced detail lowers commands and area")
 print("SKY_BUDGET ",JSON.stringify({"high_observed":max_count[0],"low_observed":max_count[1],"hard_per_cue":[SkyArt.CAP_HIGH,SkyArt.CAP_LOW],"hard_cues":SkyArt.MAX_CUES,"max_quad_area_at_extent300":max_area}))
 var native=Native.new();root.add_child(native);native.queue_redraw()
 await process_frame;await process_frame
 check(native.draws>0 and native.count>0,"actual native CanvasItem draw callback")
 native.queue_free();await process_frame
 if failures==0:print("PASS standalone original sky art, deterministic phases, expiry, native draw path and bounded dense detail")
 quit(int(failures>0))
