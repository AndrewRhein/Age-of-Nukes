extends RefCounted

# Cliff runs as continuous rock walls. Nearby runs share one mesh and one
# shadow mesh per map chunk, so a map full of cliffs costs a few draw calls.
const CHUNK=48.
const STEPS=4 # cross sections per tile
const LATTICE=3 # shadow samples per tile
const CAST=Vector2(-1.,.42)/1.55 # sun.gdshaderinc
# Height share, half width, recess shade: two chipped ledges under the rim.
const FACE=[[0.,.66,.62],[.34,.56,.9],[.40,.47,.6],[.72,.43,.95],[.78,.36,.66],[.97,.36,1.]]
const ROWS=6
const RING=14 # both faces and two turf points

static func build(parent,runs):
 var chunks={}
 for run in runs:
  for path in pieces(run):
   var mid=path[path.size()/2]
   var key=Vector2i(floori(mid.x/CHUNK),floori(mid.y/CHUNK))
   if not chunks.has(key):chunks[key]=[]
   chunks[key].append(path)
 if chunks.is_empty():return []
 var rock=ShaderMaterial.new()
 rock.shader=preload("res://cliffs.gdshader")
 dress(rock,parent)
 var shade=ShaderMaterial.new()
 shade.shader=preload("res://cliffs_shadow.gdshader")
 shade.render_priority=-5
 var made=[]
 for key in chunks:
  var verts=PackedVector3Array()
  var tones=PackedColorArray()
  var index=PackedInt32Array()
  var dark={}
  for path in chunks[key]:
   wall(path,verts,tones,index)
   rubble(path,verts,tones,index)
   shadow(path,dark)
  made.append(item(parent,verts,tones,index,rock))
  made.append(shadow_item(parent,dark,shade))
 return made

# Use the live ground's own fog, climate and grain. Reset frees the previous
# ground at the end of the frame, so skip one that is already leaving.
static func dress(mat,parent):
 for child in parent.get_children():
  if not child is MeshInstance3D or child.is_queued_for_deletion():continue
  var land=child.material_override
  if not land is ShaderMaterial or land.shader!=preload("res://map.gdshader"):continue
  mat.set_shader_parameter("sight",land.get_shader_parameter("visibility_map"))
  mat.set_shader_parameter("ground",land.get_shader_parameter("ground"))
  mat.set_shader_parameter("climate",land.get_shader_parameter("climate"))
  if child.mesh is PlaneMesh:mat.set_shader_parameter("span",child.mesh.size.x)

static func item(parent,verts,tones,index,mat):
 var data=[]
 data.resize(Mesh.ARRAY_MAX)
 data[Mesh.ARRAY_VERTEX]=verts
 data[Mesh.ARRAY_COLOR]=tones
 data[Mesh.ARRAY_INDEX]=index
 var mesh=ArrayMesh.new()
 mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,data)
 var v=MeshInstance3D.new()
 v.mesh=mesh
 v.material_override=mat
 v.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 parent.add_child(v)
 return v

static func roll(a,b):
 return fposmod(sin(a*12.9898+b*78.233)*43758.5453,1.)

# Split a run at any gap, and reach a little past both end tiles.
static func pieces(run):
 var out=[]
 var path=PackedVector2Array()
 for tile in run:
  var p=Vector2(tile[0],tile[1])
  if path.size() and path[-1].distance_squared_to(p)>2.6:
   out.append(path)
   path=PackedVector2Array()
  path.append(p)
 if path.size():out.append(path)
 for i in out.size():
  var p=out[i]
  var a=p[0]-p[1] if p.size()>1 else Vector2.LEFT
  var b=p[-1]-p[-2] if p.size()>1 else Vector2.RIGHT
  p.insert(0,p[0]+a.normalized()*.45)
  p.append(p[-1]+b.normalized()*.45)
  out[i]=p
 return out

static func height(p):
 return 1.47+.18*sin(p.x*.46+p.y*.5)+.13*sin(p.x*1.1-p.y*.9)

static func wall(path,verts,tones,index):
 var last=path.size()-1
 var count=last*STEPS+1
 var base=verts.size()
 var at=base
 var put=index.size()
 index.resize(put+last*STEPS*(ROWS*12+6))
 verts.resize(base+count*RING)
 tones.resize(base+count*RING)
 for i in count:
  var j=mini(i/STEPS,last-1)
  var t=float(i)/STEPS-j
  var a=path[maxi(j-1,0)]
  var b=path[j]
  var c=path[j+1]
  var d=path[mini(j+2,last)]
  # Uniform B-spline: rounded corners, always inside the blocked tiles.
  var u=1.-t
  var mid=(a*u*u*u+b*(3.*t*t*t-6.*t*t+4.)+c*(3.*u*u*u-6.*u*u+4.)+d*t*t*t)/6.
  var way=(-a*u*u+b*(3.*t*t-4.*t)+c*(1.+2.*t-3.*t*t)+d*t*t)
  var side=way.normalized().orthogonal()
  # Ends slope down to the ground.
  var near=minf(i,count-1-i)/STEPS
  var taper=smoothstep(-.35,1.7,near)
  var wide=smoothstep(-.3,.9,near)
  # Crest drops in blocks a few sections long, not at every section.
  var h=height(mid)*taper*(.90+.16*roll(i/3+path[0].x,path[0].y)+.05*roll(i,path[0].x))
  for s in 2:
   var out=side if s else -side
   # Alternate buttresses and clefts make the vertical strata.
   var cleft=roll(i*3.+s,path[0].x+path[0].y)
   var bay=roll((i+s)/3+s*31.,path[0].y)
   var push=(bay-.5)*.20+(cleft-.5)*.19
   var tone=.68+.32*clampf(.5+push*3.,0.,1.)
   for r in ROWS:
    var f=FACE[r]
    var chip=roll(i+r*17.,s*5.+path[0].x)-.5
    var lift=(.13*sin(i*.43+s*2.1+path[0].y)+(bay-.5)*.16+chip*.05) if r and r<ROWS-1 else 0.
    var q=mid+out*(f[1]+push*(1.-.35*f[0])+chip*.08)*wide
    verts[at]=Vector3(q.x,h*clampf(f[0]+lift,0.,.93 if r<ROWS-1 else 1.),q.y)
    tones[at]=Color(f[2]*tone,f[0],.28 if r==ROWS-1 else 0.)
    at+=1
   var rim=mid+out*.2*wide
   verts[at]=Vector3(rim.x,h*1.01+.03*cleft,rim.y)
   tones[at]=Color(1.,1.,1.)
   at+=1
  if i==0:continue
  var p=base+(i-1)*RING
  var q=p+RING
  for s in 2:
   var o=s*(ROWS+1)
   for r in ROWS:
    var k=o+r
    index[put]=p+k
    index[put+1]=q+k
    index[put+2]=p+k+1
    index[put+3]=q+k
    index[put+4]=q+k+1
    index[put+5]=p+k+1
    put+=6
  index[put]=p+6
  index[put+1]=q+6
  index[put+2]=p+13
  index[put+3]=q+6
  index[put+4]=q+13
  index[put+5]=p+13
  put+=6

# Fallen blocks at the foot: squat, skewed six-sided lumps.
static func rubble(path,verts,tones,index):
 for i in range(1,path.size()-1):
  var side=(path[i+1]-path[i-1]).normalized().orthogonal()
  for j in 3:
   var k=roll(path[i].x+j*3.7,path[i].y)
   if k<.3:continue
   var s=-1. if (i+j)%2 else 1.
   var size=.10+.20*k*k
   var c=path[i]+side*s*(.62+.20*roll(k,i))+side.orthogonal()*(roll(j,k*9.)-.5)
   var base=verts.size()
   for r in 2:
    for e in 5:
     var ang=TAU*(e+.5*r+k)/5.
     var far=size*(1. if r==0 else .68)*(.8+.4*roll(e+r*7.,k))
     verts.append(Vector3(c.x+cos(ang)*far,0. if r==0 else size*(.75+.4*roll(e,k*3.)),c.y+sin(ang)*far))
     tones.append(Color(.7+.3*r,.15+.35*r,0.))
   verts.append(Vector3(c.x,size*1.25,c.y))
   tones.append(Color(1.,.6,0.))
   for e in 5:
    var n=(e+1)%5
    index.append_array([base+e,base+n,base+5+e,base+n,base+5+n,base+5+e,base+5+e,base+5+n,base+10])

# Coverage on a shared lattice: the wall's plan swept along the sun's ray.
static func shadow(path,dark):
 var last=path.size()-1
 for i in range(1,last):
  var a=path[i]
  var tall=height(a)*(.72 if i==1 or i==last-1 else 1.)
  var ray=CAST*tall
  var b=a+ray
  var long=ray.length_squared()
  var low=(a.min(b)-Vector2.ONE*.85)*LATTICE
  var high=(a.max(b)+Vector2.ONE*.85)*LATTICE
  for y in range(ceili(low.y),floori(high.y)+1):
   for x in range(ceili(low.x),floori(high.x)+1):
    var p=Vector2(x,y)/LATTICE-a
    var near=clampf(p.dot(ray)/long,0.,1.)
    var v=(.85-p.distance_to(ray*near))*2.6
    if v<=0.:continue
    var key=Vector2i(x,y)
    if v>dark.get(key,0.):dark[key]=minf(v,1.)

static func shadow_item(parent,dark,mat):
 var verts=PackedVector3Array()
 var tones=PackedColorArray()
 var index=PackedInt32Array()
 var spots={}
 var cells={}
 for key in dark:
  for o in [Vector2i.ZERO,Vector2i.LEFT,Vector2i.UP,-Vector2i.ONE]:cells[key+o]=true
 for cell in cells:
  var q=[]
  for o in [Vector2i.ZERO,Vector2i.RIGHT,Vector2i.ONE,Vector2i.DOWN]:
   var key=cell+o
   if not spots.has(key):
    spots[key]=verts.size()
    verts.append(Vector3(float(key.x)/LATTICE,.009,float(key.y)/LATTICE))
    tones.append(Color(0.,0.,0.,dark.get(key,0.)))
   q.append(spots[key])
  index.append_array([q[0],q[1],q[2],q[0],q[2],q[3]])
 return item(parent,verts,tones,index,mat)
