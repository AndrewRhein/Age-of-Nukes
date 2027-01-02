extends SceneTree
const Relief=preload("res://terrain_relief.gd")
var mapn:int
# Frozen PC279 reference (only returns the RG8 bytes, not the texture).
func baseline(raw,out=PackedByteArray()):
 var noise=FastNoiseLite.new()
 noise.noise_type=FastNoiseLite.TYPE_SIMPLEX_SMOOTH
 noise.seed=hash(raw)
 noise.frequency=1./32.
 noise.fractal_type=FastNoiseLite.FRACTAL_FBM
 noise.fractal_octaves=3
 noise.fractal_gain=.35
 # Land a few tiles in from the water, soft at the edges.
 var mask=Image.create_from_data(mapn,mapn,false,Image.FORMAT_L8,raw)
 var coarse=maxi(8,mapn/6)
 mask.resize(coarse,coarse,Image.INTERPOLATE_BILINEAR)
 mask.resize(mapn,mapn,Image.INTERPOLATE_BILINEAR)
 var keep=mask.get_data()
 var h=PackedFloat32Array()
 h.resize(mapn*mapn)
 for y in mapn:
  for x in mapn:
   var i=y*mapn+x
   h[i]=noise.get_noise_2d(x,y)
 out.resize(mapn*mapn*2)
 # Height increases against the light on a sun-facing slope.
 var sun=Vector2(-1.,.42).normalized()
 for y in mapn:
  for x in mapn:
   var i=y*mapn+x
   var gx=h[y*mapn+mini(x+2,mapn-1)]-h[y*mapn+maxi(x-2,0)]
   var gy=h[mini(y+2,mapn-1)*mapn+x]-h[maxi(y-2,0)*mapn+x]
   # Dry land is 200 in the terrain bytes, beaches 140: full hills from
   # about two tiles inland, none on the sand.
   var shore=clampf((keep[i]-152.)/42.,0.,1.)
   shore*=shore*(3.-2.*shore)
   out[2*i]=clampi(roundi(128.+(gx*sun.x+gy*sun.y)*520.*shore),0,255)
   out[2*i+1]=clampi(roundi(128.+h[i]*127.*shore),0,255)
 return out

func _initialize():
 var rng=RandomNumberGenerator.new()
 rng.seed=178
 var profile="--profile" in OS.get_cmdline_user_args()
 for side in [8,184,224,264,312,376,448]:
  mapn=side
  for mode in range(5):
   var raw=PackedByteArray()
   raw.resize(side*side)
   for y in side:
    for x in side:
     var i=y*side+x
     match mode:
      0:raw[i]=200
      1:raw[i]=200 if sin(x*.045)+cos(y*.041)>-.05 else 100
      2:raw[i]=200 if sin(x*.045)+cos(y*.041)>1. else rng.randi_range(60,140)
      3:raw[i]=100
      4:raw[i]=rng.randi_range(0,255)
   var a=PackedByteArray()
   var b=PackedByteArray()
   baseline(raw,a)
   Relief.bake(raw,side,b)
   if a!=b or a.size()!=side*side*2:
    printerr("Relief mismatch: ",side," ",mode)
    quit(1)
    return
   # Different terrain, unchanged/undo and size must be distinct appropriately.
   var key=Relief.geometry_key(raw,side)
   var edit=raw.duplicate()
   edit[0]=(int(edit[0])+1)%256
   if key==Relief.geometry_key(edit,side) or key==Relief.geometry_key(raw,side+1) or key!=Relief.geometry_key(raw.duplicate(),side):
    printerr("Geometry key mismatch")
    quit(1)
    return
   if profile and side>=184 and mode<4:
    var old=[]
    var new=[]
    for rep in range(7):
     for which in ([0,1] if rep%2==0 else [1,0]):
      var t=Time.get_ticks_usec()
      if which==0:
       baseline(raw,a)
       old.append(Time.get_ticks_usec()-t)
      else:
       Relief.bake(raw,side,b)
       new.append(Time.get_ticks_usec()-t)
    old.sort()
    new.sort()
    print(side," mode=",mode," old_us=",old[3]," new_us=",new[3])
   if a!=b:
    printerr("Relief changed during repeated generation")
    quit(1)
    return
 print("Terrain relief byte-exact in 35 cases; cache identity covers edit/undo/dimensions.")
 quit()
