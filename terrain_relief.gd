extends RefCounted
# Generates the same visual-only RG8 relief bytes used by the map shader.
# The terrain seed, two-pixel stencil and edge falloff are unchanged.
static func geometry_key(raw:PackedByteArray,n:int)->String:
 var sha=HashingContext.new()
 sha.start(HashingContext.HASH_SHA256)
 sha.update(raw)
 return str(n)+":"+sha.finish().hex_encode()

static func bake(raw:PackedByteArray,mapn:int,out:PackedByteArray):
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
 var shore_lut=PackedFloat64Array()
 shore_lut.resize(256)
 for v in 256:
  var s=clampf((v-152.)/42.,0.,1.)
  shore_lut[v]=s*s*(3.-2.*s)
 var left=PackedInt32Array()
 var right=PackedInt32Array()
 left.resize(mapn)
 right.resize(mapn)
 for x in mapn:
  left[x]=maxi(x-2,0)
  right[x]=mini(x+2,mapn-1)
 for y in mapn:
  var row=y*mapn
  var below=mini(y+2,mapn-1)*mapn
  var above=maxi(y-2,0)*mapn
  for x in mapn:
   var i=row+x
   var shore=shore_lut[keep[i]]
   if shore==0.:
    out[2*i]=128
    out[2*i+1]=128
    continue
   var gx=h[row+right[x]]-h[row+left[x]]
   var gy=h[below+x]-h[above+x]
   # Dry land is 200 in the terrain bytes, beaches 140: full hills from
   # about two tiles inland, none on the sand.
   out[2*i]=clampi(roundi(128.+(gx*sun.x+gy*sun.y)*520.*shore),0,255)
   out[2*i+1]=clampi(roundi(128.+h[i]*127.*shore),0,255)
 return out
