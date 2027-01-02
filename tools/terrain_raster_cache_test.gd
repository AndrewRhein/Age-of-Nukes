extends SceneTree
const Ground=preload("res://terrain.gd")
# Frozen PC279 raster loops. Share the unchanged public palette policy.
func reference_preview(raw:PackedByteArray,n:int,paint,appearance=PackedByteArray())->Image:
 if n<=0 or raw.size()!=n*n:return null
 var image=Image.create_empty(n,n,false,Image.FORMAT_RGBA8)
 var colors=[Color("0b2f49"),Color("15506a"),paint[2],paint[1]]
 var classes=PackedByteArray()
 classes.resize(256)
 for t in 256:classes[t]=0 if t<=75 else 1 if t<128 else 2 if t<=150 else 3
 for y in n:
  var row=y*n
  var first=0
  var previous=classes[raw[row]]
  for x in range(1,n):
   var next=classes[raw[row+x]]
   if next!=previous:
    image.fill_rect(Rect2i(first,y,x-first,1),colors[previous])
    first=x
    previous=next
  image.fill_rect(Rect2i(first,y,n-first,1),colors[previous])
 if appearance.size()==n*n:
  for i in raw.size():
   if raw[i]>=128 and appearance[i]>0:image.set_pixel(i%n,i/n,Ground.appearance_color(appearance[i],raw[i]<=150))
 return image

func reference_minimap(raw:PackedByteArray,n:int,paint,relief:PackedByteArray,appearance=PackedByteArray()):
 var water=PackedColorArray()
 for depth in 128:
  var blue=Color("092741").lerp(Color("175677"),smoothstep(0.,90.,depth))
  water.append(blue.lerp(Color("358897"),smoothstep(85.,127.,depth)))
 var image=Image.create_empty(n,n,false,Image.FORMAT_RGB8)
 for y in n:
  for x in n:
   var i=y*n+x
   var tile=raw[i]
   var color:Color=water[tile] if tile<128 else paint[2] if tile<=150 else paint[1]
   if tile>=128 and appearance.size()==n*n and appearance[i]>0:color=Ground.appearance_color(appearance[i],tile<=150)
   # Keep the map perimeter flat where the slope samples are clamped.
   if tile>150 and x>0 and y>0 and x<n-1 and y<n-1:
    var light=1.+(relief[2*i]-128)*.0008+(relief[2*i+1]-128)*.00045
    color*=light
   image.set_pixel(x,y,color)
 return image

func _initialize():call_deferred("run")
func run():
 var rng=RandomNumberGenerator.new()
 rng.seed=4827
 var cases=0
 for n in [1,8,184,224,264,312,376,448]:
  for mode in range(4):
   var raw=PackedByteArray()
   raw.resize(n*n)
   var relief=PackedByteArray()
   relief.resize(n*n*2)
   var mask=PackedByteArray()
   if mode>0:mask.resize(n*n)
   for y in n:
    for x in n:
     var i=y*n+x
     raw[i]=200 if mode==0 else rng.randi_range(0,255) if mode==3 else 200 if sin(x*.065)+cos(y*.07)>-.3 else rng.randi_range(70,148)
     relief[2*i]=rng.randi_range(0,255)
     relief[2*i+1]=rng.randi_range(0,255)
     if mode>0:mask[i]=rng.randi_range(0,4) if mode<3 else rng.randi_range(0,255)
   for style in ["grass","dead_grass","desert","snow"]:
    var paint=Ground.style({},style)
    if reference_minimap(raw,n,paint,relief,mask).get_data()!=Ground.minimap(raw,n,paint,relief,mask).get_data():
     printerr("Minimap byte mismatch ",n," mode ",mode," climate ",style)
     quit(1);return
    if reference_preview(raw,n,paint,mask).get_data()!=Ground.preview(raw,n,paint,mask).get_data():
     printerr("Preview byte mismatch ",n," mode ",mode," climate ",style)
     quit(1);return
    cases+=1
   # A wrong-sized mask must be ignored, never interpreted partially.
   if n>1:
    var incomplete=PackedByteArray([4])
    var paint=Ground.style({},"snow")
    if Ground.minimap(raw,n,paint,relief,incomplete).get_data()!=reference_minimap(raw,n,paint,relief).get_data() or Ground.preview(raw,n,paint,incomplete).get_data()!=reference_preview(raw,n,paint).get_data():
     printerr("Incomplete mask was not ignored ",n);quit(1);return
 if Ground.preview(PackedByteArray([1]),2,Ground.style({}))!=null:
  printerr("Invalid terrain size accepted");quit(1);return
 print("Pass: exact PC279 RGB/RGBA terrain rasters in ",cases," cases, all production sizes, climates, water/seams, authored and malformed masks")
 quit()

