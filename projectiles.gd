extends RefCounted
# Visuals only. Direct hits stay immediate in the simulation. Indirect fire
# uses the launch event's flight time and a separate, sight-filtered impact.
const CANNON=["lightTank","tank","heavyTank","destroyer","atGun","coastal","battleship"]
const GUIDED=["rocket","manpad","sam","samSite","strikeDrone","apache"]

static func kind(k,air=false):
 if k=="sub":return "torpedo"
 if k=="missileSub":return "breach"
 if k in CANNON:return "shell"
 if k in GUIDED or (air and k in ["fighter","jet","ship","frigate","cruiser","carrier"]):return "missile"
 return "shot"

static func duration(style,distance):
 match style:
  "shell":return clampf(distance*.024,.14,.32)
  "torpedo":return clampf(distance*.082,.28,.88)
  "breach":return clampf(.52+distance*.038,.6,1.24)
  "missile":return clampf(distance*.043,.18,.62)
 return .17

static func point(a:Vector3,b:Vector3,t:float,style,k,flight):
 t=clampf(t,0.,1.)
 var p=a.lerp(b,t)
 var arc=4.*t*(1.-t)
 match style:
  "arc":
   var lift=1.06 if k=="mlrs" else 2.16 if k=="arty" else 2.78
   p.y+=arc*lift*flight
  "breach":
   # Clear the water vertically, pitch over, then descend on the target.
   p=a.lerp(b,smoothstep(.08,1.,t))
   p.y+=arc*clampf(a.distance_to(b)*.29,1.8,4.6)
  "missile":p.y+=arc*.33
  "bomb":
   # Bombs keep the aircraft's forward speed and accelerate downward.
   p.y=a.y+(b.y-a.y)*t*t
 return p

static func draw_round(g,fx):
 var a=fx[0]
 var b=fx[1]
 var style=fx[3]
 var k=fx[4]
 var flight=fx[5]
 var t=fx[2]/flight
 var tip=g.proj(point(a,b,t,style,k,flight))
 var ahead=g.proj(point(a,b,t+.012,style,k,flight))
 var behind=g.proj(point(a,b,t-.012,style,k,flight))
 var dir=(ahead-behind).normalized()
 if dir==Vector2.ZERO:dir=Vector2.UP
 var size=clampf(g.zoom,.75,4.)
 var start=g.proj(a)
 var torpedo=style=="torpedo"
 var missile=style in ["missile","breach"] or k=="mlrs"
 if torpedo:
  var wake=tip-dir*minf(start.distance_to(tip),21.*size)
  for side in [-1.,1.]:
   g.hud.draw_line(tip,wake+dir.orthogonal()*side*size*3.,Color("d4faffaa"),size,true)
 elif missile:
  for j in range(1,6):
   var tail=t-.031*j
   if tail<=0.:break
   var at=g.proj(point(a,b,tail,style,k,flight))
   g.burst(at,size*(6.+j*2.),4,.67-j*.1)
 elif fx[2]<.12 and style!="bomb":
  g.burst(start,size*(19. if k=="mortar" else 32.),0,1.-fx[2]/.12)
 if style=="arc" and not missile and fx[2]<.4:
  g.burst(start+Vector2(5,-13)*fx[2],size*(19.+51.*fx[2]),5,.58-fx[2])
 # Draw the shell body, pointed cap and base band along the path tangent.
 var bomb=style=="bomb"
 var length_px=(13. if missile or torpedo else 6. if k=="mortar" else 10. if bomb else 8.)*size
 var base=tip-dir*length_px
 var nose=tip-dir*size*2.
 var normal=dir.orthogonal()*size*1.8
 var metal=Color("d1dcdf") if missile else Color("335264") if torpedo else Color("4e5844") if bomb else Color("89714a")
 g.hud.draw_line(base,nose,Color("191e20"),4.4*size,true)
 g.hud.draw_line(base,nose,metal,2.6*size,true)
 g.hud.draw_colored_polygon(PackedVector2Array([tip,nose+normal,nose-normal]),Color("f67943") if missile else Color("3a4236") if bomb else Color("fff0b0"))
 if missile:g.burst(base,size*9.,0)
 elif bomb:g.hud.draw_line(base,base-dir*size*2.5,Color("2b3127"),4.*size,true)
 elif not torpedo:g.hud.draw_line(base,base+dir*size*2.,Color("ffdb7a"),2.6*size,true)

static func impact(g,at,style,age):
 var t=clampf(age/.42,0.,1.)
 var size=clampf(g.zoom,.75,4.)
 if style=="torpedo":
  g.hud.draw_arc(at,1.+t*21.*size,0,TAU,20,Color(.81,.96,1.,1.-t),2.*size,true)
  for j in range(-2,3):
   var drop=g.flight_point(at,at+Vector2.RIGHT*j*7.*size,t,(31.-abs(j)*5.)*size)
   g.hud.draw_line(drop,drop+Vector2.DOWN*5.*size,Color(.75,.93,1.,1.-t),2.*size,true)
 else:
  var radius=32. if style=="shell" else 52. if style=="breach" else 41.
  g.burst(at+Vector2(7.,-12.)*size*t,radius*size*(.48+t),5,.64*(1.-t))
  if t<.74:g.burst(at,radius*size,1 if t<.19 else 2 if t<.42 else 3,1.-t)
  if style=="shell" and t<.5:
   for j in 5:
    var ray=Vector2.RIGHT.rotated(j*1.257+.5)*size*28.*t
    g.hud.draw_line(at+ray*.45,at+ray,Color(1.,.78,.34,1.-2.*t),size,true)
