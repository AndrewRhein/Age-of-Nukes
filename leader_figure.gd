extends RefCounted
# Static commander figures in metres. +Z is the front.
const Profiles=preload("res://leader_profiles.gd")
var suit:Color
var tie:Color
var hair:Color
var skin:Color
var width:float
var style:int
var idx:int
var p:Array
var swatches={}
var palette=Image.create(256,256,false,Image.FORMAT_RGB8)
var solid=SurfaceTool.new()
var face=SurfaceTool.new()
var sculpting=true
var ns=0
var nf=0
var tex:ImageTexture
var female:bool
var officer:bool
var tunic:bool

func make(id:int)->MeshInstance3D:
 assert(Profiles.has_id(id))
 idx=id-Profiles.FIRST
 p=PEOPLE[idx]
 hair=Color(p[6])
 style=p[7]
 width=p[8]
 suit=Color(p[9])
 tie=Color(p[10])
 female=idx in [5,7,10,14,42,47]
 officer=idx in range(16,32) or idx==43
 tunic=idx in [20,21,26,29,30,38,39,43,44,45]
 var photo=Profiles.SHEET.get_image().get_region(Rect2i(Profiles.region(id)))
 skin=photo.get_pixel(104,68).lerp(photo.get_pixel(124,105),.67)
 if skin.v<.29 and idx!=19:skin=Color("ba8567")
 solid.begin(Mesh.PRIMITIVE_TRIANGLES)
 face.begin(Mesh.PRIMITIVE_TRIANGLES)
 head(photo)
 sculpting=false
 body()
 var mesh=ArrayMesh.new()
 for tool in [solid,face]:
  var mat=StandardMaterial3D.new()
  mat.cull_mode=BaseMaterial3D.CULL_DISABLED
  mat.texture_filter=BaseMaterial3D.TEXTURE_FILTER_LINEAR
  mat.roughness=.83
  mat.albedo_texture=tex if tool==face else ImageTexture.create_from_image(palette)
  tool.set_material(mat)
  tool.commit(mesh)
 var unit=MeshInstance3D.new()
 unit.name="Leader_"+str(id)
 unit.mesh=mesh
 unit.scale=Vector3.ONE*p[13]
 return unit

func point(v,n,c,uv=Vector2.ZERO,textured=false):
 var st=face if textured else solid
 if sculpting:v.y-=.017
 st.set_normal(n.normalized())
 if not textured:
  var key=c.to_html(false)
  if not swatches.has(key):
   var code=swatches.size()
   assert(code<16384)
   var location=Vector2i(code%128,int(code/128))*2
   palette.fill_rect(Rect2i(location,Vector2i(2,2)),c)
   swatches[key]=(Vector2(location)+Vector2.ONE)/256.
  uv=swatches[key]
 st.set_uv(uv)
 st.add_vertex(v)
 if textured:nf+=1
 else:ns+=1

func stitch(base,n,st,stride=0):
 var step=stride if stride else n+1
 for i in n:
  var a=base+i
  for k in ([a,a+1,a+step,a+1,a+step+1,a+step] if st==face else [a,a+step,a+1,a+1,a+step,a+step+1]):st.add_index(k)

# Horizontal sections [height, lateral radius, depth, x, z].
func loft(rows,c,n=20,fold=0.):
 for j in rows.size():
  var row=rows[j]
  var a=rows[maxi(j-1,0)]
  var b=rows[mini(j+1,rows.size()-1)]
  var start=ns
  for k in n+1:
   var u=TAU*k/n
   var x=sin(u)
   var z=cos(u)
   var slope=Vector3((b[1]-a[1])*x+b[3]-a[3],b[0]-a[0],(b[2]-a[2])*z+b[4]-a[4])
   var normal=Vector3(z*row[1],0,-x*row[2]).cross(slope)
   var f=fold*sin(u*6.+row[0]*41.)*sin(u*3.-row[0]*5.)
   point(Vector3(row[3]+x*row[1]*(1.+f),row[0],row[4]+z*row[2]*(1.+f)),normal,c)
  if j:stitch(start-n-1,n,solid)

func oval(x,y,z,w,h,d,c,n=14):
 var rows=[]
 for i in 11:
  var a=PI*(i*.0998-.499)
  rows.append([y+h*sin(a),w*cos(a),d*cos(a),x,z])
 loft(rows,c,n)

func patch(v,c):
 var start=ns
 for q in v:point(Vector3(q[0],q[1],q[2]),Vector3.FORWARD*-1.,c)
 for j in range(1,v.size()-1):
  for k in [start,start+j+1,start+j]:solid.add_index(k)

func bump(x,y,w,h):
 return exp(-x*x/(w*w)-y*y/(h*h))

func head(tex_source):
 var wrap=Image.create(385,193,false,Image.FORMAT_RGB8)
 var cuts=[[0.,.003,.003],[.014,.37,.4],[.05,.64,.69],[.09,.78,.83],[.14,.89,.92],[.25,.99,1.],[.43,1.,1.],[.56,.99,.96],[.69,.94,.88],[.8,.89*p[11],.79],[.89,.74*p[11],.67],[.95,.56,.47],[.982,.34,.31],[1.,.001,.001]]
 var w=p[1]*.00282
 var eye=p[2]/float(p[5])
 var nose=p[3]/float(p[5])
 var lips=p[4]/float(p[5])
 var rings=[]
 for j in 65:
  var t=j/64.
  var l=1
  while cuts[l][0]<t:l+=1
  var A=cuts[l-1]
  var B=cuts[l]
  var f=inverse_lerp(A[0],B[0],t)
  var rw=lerpf(A[1],B[1],f)
  var rd=lerpf(A[2],B[2],f)
  var row=[]
  for k in 97:
   var a=TAU*(k/96.-.5)
   var z=cos(a)
   var x=sin(a)*rw
   var front=maxf(z,0.)
   var u=absf(x)
   var relief=.021*bump(x,t-nose,.215,.054)+.016*bump(x,t-nose+.069,.12,.12)
   relief*=p[12]
   relief+=.006*bump(x,t-lips,.42,.066)+.009*bump(x,t-.916,.44,.073)
   relief+=.005*bump(u-.44,t-eye+.063,.31,.045)-.006*bump(u-.43,t-eye,.245,.046)
   relief+=.005*bump(u-.52,t-nose+.029,.3,.084)-.003*bump(x,t-nose-.047,.21,.019)
   var depth=.103*rd*z+.06*pow(t,3.8)+front*(relief+.021*x*x)
   var y=1.795-.244*t+.011*smoothstep(.65,1.,t)*(1.-front)*(1.-smoothstep(.88,1.,t))
   if style in [1,3,4,0]:
    var volume=(.015 if style==1 else .007)*(1.-smoothstep(.02,.245,t))*(1.-.47*x)
    y+=volume*(.94+.08*sin(37.*a+12.*t)*rw)
    depth+=volume*z*rd
   var v=Vector3(w*x,y,depth)
   row.append(v)
  rings.append(row)
 for j in 65:
  var t=j/64.
  var first=nf
  for k in 97:
   var a=TAU*(k/96.-.5)
   var v=rings[j][k]
   var dx=rings[j][mini(k+1,96)]-rings[j][maxi(k-1,0)]
   var dy=rings[mini(j+1,64)][k]-rings[maxi(j-1,0)][k]
   var normal=dy.cross(dx)
   if normal.length_squared()<1e-15:normal=Vector3.UP if j==0 else Vector3.DOWN
   var side=absf(a)
   var lock=style in [3,4]
   var grain=sin(a*41.+t*29.)*.06+sin(a*117.-t*47.)*.08

   var uv_y=(.034+.95*t)*p[5]*.01
   for iy in (1 if j==64 else 3):
    for ix in (1 if k==96 else 4):
     var ax=a+ix*TAU/384.
     var xx=sin(ax)*rings[j][72].x/w
     if j<64:xx=lerpf(xx,sin(ax)*rings[j+1][72].x/w,iy/3.)
     var sx=(lerpf(50.,p[0],smoothstep(.08,.39,t))+xx*p[1]*(.982-.075*smoothstep(.55,1.,absf(xx))-.12*smoothstep(.68,.93,t)*absf(xx)))*1.91
     var sy=(uv_y+p[5]*.0095*iy/192.)*191.
     var px=int(sx)
     var py=int(sy)
     var photo=tex_source.get_pixel(px,py).lerp(tex_source.get_pixel(px+1,py),sx-px).lerp(tex_source.get_pixel(px,py+1).lerp(tex_source.get_pixel(px+1,py+1),sx-px),sy-py)
     var jaw=smoothstep(.62,.83,t)
     var blend=smoothstep(.85-.29*jaw,1.49-.38*jaw,absf(ax))
     if photo.b>photo.r*1.22 and t>.54:blend=maxf(blend,smoothstep(.34,.81,absf(ax)))
     var hairline=.24+.16*smoothstep(.5,1.38,side)+.35*smoothstep(1.5,2.1,side)
     if style==2:hairline-=.19
     if style==5:hairline-=.057
     if lock:hairline+=.15
     var base=skin*.91
     if idx==19:base=Color("754733")
     var tint=base.lerp(hair*(.88+grain),1.-smoothstep(hairline-.038,hairline+.045,t))
     if t<.065:blend=maxf(blend,.68*(1.-smoothstep(.005,.065,t)))
     wrap.set_pixel(k*4+ix,j*3+iy,photo.lerp(tint,blend))
   point(v,normal,Color.WHITE,Vector2((k*4+.5)/385.,(j*3+.5)/193.),true)
  if j:stitch(first-97,96,face)
 wrap.generate_mipmaps()
 tex=ImageTexture.create_from_image(wrap)
 for s in [-1,1]:
  oval(s*w,1.665,.002,.014,.026,.016,skin*.86)
  oval(s*w*1.07,1.664,.012,.006,.014,.007,skin*.68)
 if style==3:
  var end=[1.49,1.42,1.45,1.57,1.59][[5,7,10,42,47].find(idx)]
  loft([[end,.066,.025,0,-.071],[end+.03,.11,.062,0,-.064],[1.68,.108,.081,0,-.045],[1.76,.083,.073,0,-.023],[1.79,.031,.03,0,0]],hair,48,.072)
  for s in [-1,1]:
   loft([[end,.002,.003,s*.097,.012],[end+.025,.029,.04,s*.105,.001],[1.667,.025,.053,s*.089,0],[1.739,.026,.047,s*.078,.006],[1.762,.017,.034,s*.054,.012],[1.776,.001,.001,s*.05,.008]],hair,22,.067)
 if style==4:oval(0,1.707,-.104,.056,.059,.056,hair)
 if style in [6,7,8,9,10]:
  var c=Color(["a18c6e","726046","29252a","1a181b","e5dfcd"][style-6])
  var r=.106 if style!=7 else .122
  var top=1.79 if style in [6,9,10] else 1.81
  var dx=.024 if style==9 else 0.
  loft([[1.725,.09,.104,0,0],[1.737,.096,.111,0,0],[1.751,r,.115,dx*.48,-.003],[top-.018,r,.116,dx,0],[top-.006,r*.95,.111,dx,0],[top,r*.78,.093,dx,0],[top+.004,.001,.001,dx,0]],c,38,.009)
  var stripe=Color("b9985b") if style in [7,8] else c*.61
  loft([[1.731,.096,.112,0,0],[1.739,.099,.114,0,0]],stripe,40)
  if style in [6,7,8]:oval(0,1.728,.093,.087,.008,.065,c*.58,28)
  if style in [7,8,9]:oval(.035 if style==9 else 0,1.765,.117,.012,.014,.004,Color("b4904b"))
 if idx==45:loft([[1.515,.002,.003,0,.073],[1.547,.017,.014,0,.083],[1.576,.028,.01,0,.09]],hair*.68,24,.11)

func body():
 var pants=suit*.83 if !female or idx==7 else Color("332e33")
 var white=Color("d8d9d5")
 var boot=Color("201c19")
 var brass=Color("c6a865")
 var b=width
 var d=.124*sqrt(b)
 var w=(.183 if female else .204)*b
 var shirt=Color("b4ad95") if officer else white
 loft([[1.38,.075,.076,0,0],[1.50,.059,.063,0,0],[1.631,.064,.069,0,-.016]],skin*.72)
 for s in [-1,1]:
  var x=s*.097*b
  var step=.036*s
  var foot=x*1.23
  loft([[.014,.066,.137,foot,.056+step],[.035,.068,.139,foot,.056+step],[.067,.065,.13,foot,.054+step],[.09,.059,.095,foot,.018+step],[.144,.055,.064,foot,step]],boot)
  loft([[.011,.065,.132,foot,.056+step],[.029,.069,.141,foot,.056+step],[.036,.068,.14,foot,.056+step]],boot*.57)
  loft([[.088,.074,.089,foot,step],[.126,.079,.088,foot,step],[.176,.07,.082,foot,step],[.255,.074,.087,foot,step],[.391,.079,.084,x*1.15,step*.77],[.468,.082,.089,x*1.13,step*.65],[.5,.078,.092,x*1.12,step*.69],[.542,.084,.091,x*1.11,step*.55],[.735,.094*b,.113,x*1.05,step*.34],[.88,.106*b,.124,x,.002],[1.03,.09*b,.116,x,0]],pants,24,.031)
  var a=w+(.047 if female else .059)
  var cuff=a+.019
  var sleeve=[[.848,.052,.063,cuff*s,.057],[.899,.054,.065,cuff*s,.051],[1.03,.059,.068,a*s,.017],[1.105,.062,.072,a*s,-.004],[1.14,.06,.07,a*s,-.009],[1.177,.066,.07,a*s,-.01],[1.344,.072,.084,(w+.027)*s,0],[1.417,.074,.092,(w+.004)*s,0],[1.458,.063,.081,(w-.011)*s,0],[1.483,.038,.052,(w-.015)*s,0],[1.49,.002,.002,(w-.02)*s,0]]
  loft(sleeve,suit,24,.027)
  loft([[.832,.047,.056,cuff*s,.058],[.855,.05,.062,cuff*s,.054]],shirt)
  oval(cuff*s,.793,.065,.039,.07,.048,skin)
  for j in 4:
   oval(cuff*s,.744+absf(j-1.4)*.006,.03+j*.023,.027,.041,.014,skin*(1.-j*.032),10)
  oval((cuff-.026)*s,.796,.1,.019,.046,.023,skin)
  for j in 3:oval(s*(cuff+.051),.872+j*.021,.043,.004,.007,.007,brass if officer else boot)
  if officer and idx not in [20,21,26,29]:
   for j in 2:
    var y=.875+.019*j
    loft([[y,.054,.066,s*cuff,.054],[y+.009,.054,.066,s*cuff,.054]],brass)
 loft([[.82,.001,.001,0,0],[.823,w*.98,d*1.05,0,0],[.92,w*.976,d*1.06,0,0],[1.066,w*.92,d,0,0],[1.13,w*.89,d*.995,0,0],[1.23,w*.922,d*1.03,0,0],[1.35,w,d*1.08,0,.004],[1.41,w*1.04,d,0,0],[1.465,w*.99,d*.85,0,0],[1.494,w*.65,.089,0,0],[1.515,.072,.073,0,0]],suit,42,.008)
 loft([[1.445,.092,.095,0,0],[1.527,.073,.078,0,0],[1.529,.064,.067,0,0]],suit if tunic else shirt)
 if not tunic:
  # Shirtfront follows the changing depth of the torso.
  var rows=[[1.168,.002,d*1.052],[1.26,.029,d*1.107],[1.36,.054,d*1.155],[1.405,.056,d*1.094],[1.467,.058,.119],[1.51,.056,.091]]
  for i in range(1,rows.size()):
   var a=rows[i-1]
   var upper=rows[i]
   patch([[-a[1],a[0],a[2]],[a[1],a[0],a[2]],[upper[1],upper[0],upper[2]],[-upper[1],upper[0],upper[2]]],shirt)
  if not female:
   loft([[1.163,.002,.004,0,d*1.089],[1.255,.025,.006,0,d*1.145],[1.36,.021,.006,0,d*1.196],[1.406,.018,.006,0,d*1.132],[1.457,.014,.007,0,.129],[1.482,.025,.011,0,.116],[1.501,.017,.008,0,.1]],tie,16)
  else:oval(0,1.414,d*1.153,.012,.017,.005,brass)
 for s in [-1,1]:
  if not tunic:
   patch([[.061*s,1.515,.096],[.015*s,1.509,.11],[.042*s,1.431,.143],[.074*s,1.463,.127]],shirt*.94)
   var cloth=suit*1.17
   patch([[.057*s,1.512,.089],[.139*s,1.451,d*.841],[.095*s,1.429,d*1.048],[.062*s,1.402,d*1.153]],cloth)
   patch([[.062*s,1.402,d*1.153],[.125*s,1.434,d*.995],[.146*s,1.401,d*.946],[.053*s,1.351,d*1.195]],cloth)
   patch([[.053*s,1.351,d*1.195],[.146*s,1.401,d*.946],[.092*s,1.297,d*1.07],[.03*s,1.253,d*1.135]],cloth)
   patch([[.03*s,1.253,d*1.135],[.092*s,1.297,d*1.07],[0,1.13,d*1.065]],cloth)
  if idx==0:
   var colors=["e1bb47","284486","92283a"]
   for j in 3:
    var x=(j-1)*.026
    if s==1:
     for k in 12:
      var u=k/12.
      var v=(k+1)/12.
      var left=.166-.33*u+x
      var right=.166-.33*v+x
      var z1=d*(1.26-.29*pow(absf(u*2.-1.),2.))
      var z2=d*(1.26-.29*pow(absf(v*2.-1.),2.))
      patch([[left,1.461-u*.53,z1],[left+.027,1.461-u*.53,z1],[right+.027,1.461-v*.53,z2],[right,1.461-v*.53,z2]],Color(colors[j]))
  var mid=w*.57*s
  patch([[mid-.054,1.037,d*.94],[mid+.054,1.037,d*.94],[mid+.052,1.005,d*.964],[mid-.052,1.005,d*.964]],suit*1.17)
  if officer and idx not in [20,21,26,29]:
   patch([[s*.096,1.51,.035],[s*(w+.015),1.491,.031],[s*(w+.012),1.467,.071],[s*.09,1.488,.069]],suit*.72)
   for k in 3:oval(s*(.123+k*.031),1.5-k*.005,.056,.01,.006,.011,brass,10)
 for j in (6 if tunic else 3):
  var y=.925+j*.098
  oval(.002,y,d*(1.073 if y<1.05 else 1.028 if y<1.24 else 1.119),.009,.009,.005,brass if officer or tunic else Color("14151a"),12)
 if female and idx in [5,42,47]:
  loft([[.437,.226,.153,0,.006],[.77,.215,.143,0,0],[.96,.186,.12,0,0]],pants,38,.019)
 if tunic:
  for s in [-1,1]:
   var color=Color("81372b") if idx==30 else suit*1.17
   patch([[s*.067,1.52,.083],[s*.106,1.46,.126],[s*.034,1.41,d*1.19],[s*.008,1.473,.134]],color)
   var xx=s*w*.49
   patch([[xx-.059,1.287,d*1.015],[xx+.059,1.287,d*1.015],[xx+.054,1.174,d*.98],[xx-.054,1.174,d*.98]],suit*.93)
   patch([[xx-.06,1.295,d*1.047],[xx+.06,1.295,d*1.047],[xx+.058,1.27,d*1.047],[xx,1.252,d*1.067],[xx-.058,1.27,d*1.047]],suit*1.12)
   oval(xx,1.269,d*1.072,.006,.006,.004,brass)
 if officer and idx not in [20,21,26,29]:
  for j in 12:
   var x=.085+.018*(j%4)
   var y=1.32+.011*int(j/4)
   var z=d*1.12*sqrt(1.-pow(x/w,2.))+.021
   patch([[x,y,z],[x+.017,y,z-.006],[x+.017,y+.01,z-.006],[x,y+.01,z]],Color(["9b3b2c","d5be67","3b5270","dad6ca","4e6d55"][(j+idx)%5]))
 elif not tunic and idx!=0:
  oval(.113,1.398,d*1.074,.009,.009,.004,brass)
# Center, half-width, eyes, nose, lips, chin in percent of the portrait.
# Hair, cut, build, jacket, tie, jaw, nose projection, stature.
const PEOPLE=[
 [53,31,46,61,70,90,"282328",1,1.18,"182133","a52530",1.06,1.04,1.07],
 [52,30,43,57,67,86,"39241c",0,1.01,"202a3d","b52733",.96,.92,.99],
 [52,31,43,57,66,86,"442b1e",1,1.12,"18243c","365b90",1.07,.98,1.0],
 [53,29,43,56,66,86,"737378",1,1.03,"15243a","314169",1.01,1.07,1.06],
 [54,31,42,56,66,87,"4a3124",1,1.14,"18253b","b32333",1.06,1.,1.05],
 [55,27,41,55,65,83,"41281f",3,.96,"332d46","eee9de",.91,.92,.91],
 [53,30,42,57,66,85,"575053",1,1.08,"1d2532","bd363e",1.1,1.,1.03],
 [57,28,40,56,65,85,"201818",3,.89,"182433","e1c499",.87,.94,.91],
 [51,31,42,56,66,87,"89847c",0,1.07,"192334","762337",1.05,.96,.98],
 [54,28,45,59,69,88,"796d60",2,.96,"1d2733","455586",.96,1.14,1.1],
 [53,28,42,57,66,84,"b48d5c",3,.9,"1d304b","e0dad2",.92,1.,.91],
 [51,29,42,57,67,86,"827970",0,1.01,"232a37","637590",1.01,.96,1.],
 [54,31,43,57,67,85,"b5b0ae",0,1.1,"19293c","376997",1.02,1.03,1.02],
 [57,30,44,59,68,88,"78726d",2,1.05,"252a33","b4272f",1.,1.15,1.05],
 [54,28,43,58,67,86,"302523",4,.9,"74263b","ecd2aa",.92,1.,.92],
 [54,31,43,56,66,86,"19171b",1,1.01,"17253b","566c9f",.96,.91,.98],
 [53,29,43,57,66,85,"66503f",0,1.06,"314364","202a40",1.03,1.,1.04],
 [53,29,42,56,65,83,"604b3b",2,1.,"344565","202b40",.99,1.,1.],
 [52,32,40,55,64,83,"888580",0,1.19,"504e3b","27231d",1.08,.93,1.02],
 [51,31,42,57,66,83,"302b29",2,1.16,"20293a","212435",1.07,.93,1.11],
 [52,32,40,55,65,83,"5f4735",5,1.16,"77704e","48483a",1.06,.98,1.03],
 [51,29,42,56,65,83,"716150",5,.99,"777052","4a4636",1.,1.,.97],
 [56,32,41,55,65,83,"766958",0,1.11,"34413c","182224",1.,.94,1.02],
 [54,32,42,56,66,84,"66584c",0,1.1,"394638","191f1c",1.08,.9,.99],
 [56,28,41,55,65,84,"473222",0,.97,"424330","282a22",.97,1.04,1.],
 [53,31,41,56,65,83,"97918a",5,1.09,"393f30","181c17",1.,1.,1.05],
 [56,32,42,55,64,82,"b7a486",6,1.2,"ad9673","69604e",1.08,.96,1.05],
 [53,29,42,56,66,85,"756553",7,1.02,"a38d6a","594938",1.03,1.05,1.04],
 [57,28,42,56,65,84,"574b41",8,1.04,"756750","392f24",.95,1.18,1.11],
 [54,29,41,55,65,83,"716050",2,1.,"85734d","53462e",.98,1.12,1.01],
 [56,30,41,55,64,83,"686057",0,1.01,"77744e","424334",1.,.92,.95],
 [54,30,42,56,66,85,"918172",2,1.04,"5a5946","35312a",1.,1.,1.02],
 [50,31,43,57,67,87,"533924",1,1.08,"1f2734","343e58",1.08,1.,1.04],
 [48,30,43,57,67,87,"5f5144",2,1.14,"302e31","733334",1.,1.1,1.09],
 [53,31,42,57,67,87,"342b26",0,1.06,"242631","39364d",1.,1.12,1.02],
 [55,29,43,57,67,86,"98816a",0,.98,"293342","52425a",.98,.98,1.],
 [51,32,43,57,66,85,"aaa198",2,1.2,"333238","692f38",1.04,.94,.93],
 [52,32,43,57,67,86,"68605a",1,1.15,"282831","6b3639",1.04,1.04,1.],
 [50,33,44,57,67,86,"272323",2,1.15,"60605a","524f4a",1.01,.88,1.01],
 [56,32,43,56,66,85,"49413e",0,1.08,"494944","43413c",.98,.9,.9],
 [55,31,43,56,67,88,"302a24",5,1.1,"36393b","322932",1.,1.1,1.04],
 [53,29,43,57,66,86,"312522",2,1.02,"383a42","493033",.95,1.14,1.],
 [54,30,43,57,68,87,"625d58",3,1.06,"262834","bfb8a5",1.,1.02,.94],
 [55,31,43,58,68,88,"211d1a",9,1.13,"4b503d","202820",1.02,1.06,1.05],
 [55,28,43,57,67,88,"898784",10,.95,"d8d2c6","ded7c4",.94,1.06,.98],
 [53,27,43,56,66,89,"bab1a6",2,.85,"b4a88e","ae9d80",.91,.94,.93],
 [53,31,43,56,66,86,"81766a",2,.99,"343d4d","48526a",1.,.93,.99],
 [57,30,43,57,67,87,"2d1c18",3,.93,"e1b42e","f4e8ca",.96,.94,.91]
]
