extends RefCounted
# The contributor sheets contain cardinal views only. Build the missing
# directions in world space so the opening writes real depth at either angle.
# Meshes are shared across seats. The armor shader supplies paint and damage.
const STONE=Color(.55,.54,.48,.375)
const CAP=Color(.66,.67,.64,.375)
const STEEL=Color(.24,.27,.26,0.)
const PANEL=Color(.33,.35,.37,0.)
const SLOT=Color(.075,.105,.115,0.)
const TEAM=Color(1.,1.,1.,.625)
const AMBER=Color(.97,.62,.16,0.)
var cache={}
var cube=BoxMesh.new().surface_get_arrays(0)

static func slope(u):
 return (-1 if int(u[14])&1 else 1) if u[1]=="gate" and int(u[14])&8 else 0

static func cells(u):
 var center=Vector2(u[3],u[4])
 var axis=Vector2(slope(u),1)
 var result=[]
 for i in 6:result.append(center+axis*(i-2.5))
 return result

func box(st,basis,at,size,color):
 st.set_color(color)
 for i in cube[Mesh.ARRAY_INDEX]:
  st.set_normal(basis*cube[Mesh.ARRAY_NORMAL][i])
  st.set_uv(cube[Mesh.ARRAY_TEX_UV][i]*Vector2(maxf(size.x,size.z),size.y)*4.)
  st.add_vertex(basis*(at+cube[Mesh.ARRAY_VERTEX][i]*size))

# Each connected wall supplies half the run to its neighbor. Mixed cardinal
# and diagonal arms share a capped pier so angled joins stay closed.
func panel(st,mask):
 var up=Basis.IDENTITY
 for i in 8:
  if not (mask & (1<<i)):continue
  var angle=(i%4)*PI*.5+(.25*PI if i>=4 else 0.)
  var basis=Basis(Vector3.UP,PI-angle)
  var half=sqrt(2.)*.5 if i>=4 else .5
  var z=half*.5
  # Matches the reinforced wall art: a tall run of dark steel panels on a
  # concrete toe, a team band under a pale walkway, and a thin rail.
  box(st,basis,Vector3(0,.12,z),Vector3(.58,.24,half),STONE)
  box(st,basis,Vector3(0,.68,z),Vector3(.44,1.12,half),PANEL)
  box(st,basis,Vector3(0,1.17,z),Vector3(.46,.07,half),TEAM)
  box(st,basis,Vector3(0,1.25,z),Vector3(.5,.08,half),CAP)
  box(st,basis,Vector3(.22,1.33,z),Vector3(.03,.1,half),AMBER)
 box(st,up,Vector3(0,.12,0),Vector3(.66,.24,.66),STONE)
 box(st,up,Vector3(0,.76,0),Vector3(.56,1.28,.56),PANEL)
 box(st,up,Vector3(0,1.3,0),Vector3(.58,.08,.58),TEAM)
 box(st,up,Vector3(0,1.4,0),Vector3(.62,.1,.62),CAP)

func gate(st,frame):
 var basis=Basis(Vector3.UP,-PI*.25 if frame&1 else PI*.25)
 var pitch=sqrt(2.)
 for side in [-1,1]:
  var z=side*2.5*pitch
  box(st,basis,Vector3(0,.15,z),Vector3(.94,.3,pitch),STEEL)
  box(st,basis,Vector3(0,.83,z),Vector3(.78,1.36,1.28),STONE)
  box(st,basis,Vector3(0,1.25,z),Vector3(.83,.17,1.32),SLOT)
  box(st,basis,Vector3(0,1.45,z),Vector3(.84,.14,1.34),TEAM)
  box(st,basis,Vector3(0,1.58,z),Vector3(.94,.12,1.39),CAP)
  for edge in [-1,1]:
   box(st,basis,Vector3(0,.7,z+edge*.55),Vector3(.86,1.3,.1),STEEL)
  box(st,basis,Vector3(0,1.7,z-side*.46),Vector3(.14,.14,.14),AMBER)
 if frame&4:
  box(st,basis,Vector3(0,1.39,0),Vector3(.44,.19,4.2*pitch),STEEL)
  box(st,basis,Vector3(0,1.49,0),Vector3(.48,.06,4.2*pitch),CAP)
  box(st,basis,Vector3(0,1.4,0),Vector3(.49,.15,.75),TEAM)
 if frame&2:return
 for i in 8:
  var z=(i-3.5)*pitch*.5
  box(st,basis,Vector3(0,.59,z),Vector3(.24,1.18,pitch*.5),STEEL)
  box(st,basis,Vector3(0,.58,z),Vector3(.26,.96,.62),STONE)
  box(st,basis,Vector3(0,.85,z),Vector3(.28,.12,.63),TEAM)

func mesh(frame):
 if cache.has(frame):return cache[frame]
 var st=SurfaceTool.new()
 st.begin(Mesh.PRIMITIVE_TRIANGLES)
 if frame<16:gate(st,frame)
 else:panel(st,frame)
 st.index()
 cache[frame]=st.commit()
 return cache[frame]
