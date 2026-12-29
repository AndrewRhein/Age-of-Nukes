extends SceneTree
const Art=preload("res://magic_vfx.gd")
var failures=0
class Ink:
 var stamps=[]
 var transform=[]
 func draw_set_transform(p,r=0.,s=Vector2.ONE):transform=[p,r,s]
 func draw_texture_rect_region(tex,rect,src,color,_transpose=false,_clip=true):
  stamps.append([tex.resource_path,rect,src,color,transform.duplicate()])
class Native extends Control:
 var draws=0
 func _draw():
  for i in Art.PROFILES.keys().size():
   var key=Art.PROFILES.keys()[i]
   var at=Vector2(65.+(i%5)*120.,95.+(i/5)*130.)
   if key=="workday":Art.aura(self,at,60.,1.2,false)
   else:Art.burst(self,at,110.,key,.34,false,i)
  draws+=1
func check(v,why):
 if not v:failures+=1;printerr("MAGIC ASSET: "+why)
func validate_asset(texture):
 check(texture.get_size()==Vector2(1024,1024),"actual imported atlas dimensions")
 var image=Image.new()
 var err=image.load_webp_from_buffer(FileAccess.get_file_as_bytes(texture.resource_path))
 check(err==OK and image.get_width()==1024 and image.get_height()==1024 and image.detect_alpha()!=Image.ALPHA_NONE,"actual source alpha")
 if err!=OK or image.is_empty():return
 for cell in 16:
  var x=(cell%4)*256;var y=(cell/4)*256
  var maximum=0.
  for j in range(8,248,4):
   for i in range(8,248,4):maximum=maxf(maximum,image.get_pixel(x+i,y+j).a)
  check(maximum>.5,"missing visible organic stamp "+str(cell))
  for i in 256:
   check(image.get_pixel(x+i,y).a==0. and image.get_pixel(x+i,y+255).a==0. and image.get_pixel(x,y+i).a==0. and image.get_pixel(x+255,y+i).a==0.,"atlas gutter bleeds")
func valid(stamps):
 for s in stamps:
  var r=s[2]
  if not s[0] in [Art.MAGIC.resource_path,Art.WARM.resource_path] or r.size!=Vector2(256,256) or r.position.x<0 or r.position.y<0 or r.end.x>1024 or r.end.y>1024 or fposmod(r.position.x,256.)!=0. or fposmod(r.position.y,256.)!=0. or s[3].a<=0 or s[3].a>1 or not s[1].has_area():return false
 return true
func _initialize():call_deferred("run")
func run():
 validate_asset(Art.MAGIC);validate_asset(Art.WARM)
 var profiles={}
 for kind in Art.PROFILES:
  if kind=="workday":continue
  var a=Ink.new();var b=Ink.new();var low=Ink.new();var late=Ink.new()
  Art.burst(a,Vector2(200,200),110.,kind,.36,false,17)
  Art.burst(b,Vector2(200,200),110.,kind,.36,false,17)
  Art.burst(low,Vector2(200,200),110.,kind,.36,true,17)
  Art.burst(late,Vector2(200,200),110.,kind,.8,false,17)
  check(a.stamps==b.stamps and a.stamps!=late.stamps,"deterministic staged animation "+kind)
  check(a.stamps.size()>=14 and a.stamps.size()<=20 and low.stamps.size()>=6 and low.stamps.size()<=9 and low.stamps.size()<a.stamps.size(),"texture layer budgets "+kind)
  check(valid(a.stamps) and valid(low.stamps) and valid(late.stamps),"actual sprite region/tint "+kind)
  check(a.transform==[Vector2.ZERO,0.,Vector2.ONE],"canvas transform leak "+kind)
  profiles[kind]=var_to_bytes(a.stamps).hex_encode().sha256_text()
  var gone=Ink.new()
  Art.burst(gone,Vector2.ZERO,100.,kind,-.1,false);Art.burst(gone,Vector2.ZERO,100.,kind,1.,false)
  check(gone.stamps.is_empty(),"expired/pre-event art "+kind)
 check(profiles.values().size()==profiles.values().reduce(func(out,v):out[v]=true;return out,{}).size(),"profiles collapsed to indistinguishable textures")
 var fire=Ink.new();Art.burst(fire,Vector2.ZERO,110.,"workshop",.4,false,19)
 check(fire.stamps.any(func(s):return s[0]==Art.WARM.resource_path and s[2].position.y==0) and fire.stamps.any(func(s):return s[0]==Art.WARM.resource_path and s[2].position.y==256),"actual animated flame and smoke layers missing")
 var aura=Ink.new();var detail=Ink.new()
 Art.aura(aura,Vector2.ZERO,60.,1.2,false);Art.aura(detail,Vector2.ZERO,60.,1.2,true)
 check(aura.stamps.size()>=9 and aura.stamps.size()<=11 and detail.stamps.size()==5 and valid(aura.stamps) and valid(detail.stamps),"continuous Workday aura")
 var channel=Ink.new();Art.channel(channel,Vector2.ZERO,110.,"invokerHush",.5,20.,true,1)
 check(channel.stamps.size()==3 and valid(channel.stamps),"confirmed concentration subtle texture budget")
 var native=Native.new();root.add_child(native);native.queue_redraw()
 await process_frame;await process_frame
 check(native.draws>0,"actual native texture draw callback missing")
 native.queue_free()
 await process_frame
 if failures:quit(1)
 else:
  print("Pass: actual imported original 32-cell particle art, transparent gutters, deterministic distinct staged texture envelopes/flame+smoke, bounded detail and native CanvasItem draws")
  quit()
