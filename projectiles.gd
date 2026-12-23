extends RefCounted
# Flight times for indirect fire are supplied by the simulation. Direct rounds
# interpolate the already resolved hit, with speed expressed in tiles/second.
const CANNON=["lightTank","tank","heavyTank","destroyer","atGun","coastal","battleship"]
const GUIDED=["rocket","manpad","sam","samSite","strikeDrone","apache"]
const TRAIL_LIFE=.43
# The mortar is baked at 55 degrees and the Tornado pack at .23 radians.
const ELEVATION={"mortar":deg_to_rad(55.),"arty":deg_to_rad(32.),"mlrs":.23}

static func kind(k,air=false):
 if k=="sub":return "torpedo"
 if k=="missileSub":return "breach"
 if k in CANNON:return "shell"
 if k in GUIDED or (air and k in ["fighter","jet","ship","frigate","cruiser","carrier"]):return "missile"
 return "shot"

static func duration(style,distance):
 match style:
  "shell":return clampf(distance/36.,.075,.42)
  "torpedo":return clampf(distance/8.,.18,1.4)
  "breach":return .36+distance/16.
  "missile":return clampf(distance/21.,.12,.92)
 return clampf(distance/52.,.055,.19)

static func powered(style,k):
 return style in ["missile","breach"] or (style=="arc" and k=="mlrs")

static func point(a:Vector3,b:Vector3,t:float,style,k,flight,heading=null):
 t=clampf(t,0.,1.)
 var p=a.lerp(b,t)
 var arc=t*(1.-t)
 var horizontal=Vector3(b.x-a.x,0.,b.z-a.z)
 var distance=horizontal.length()
 match style:
  "arc":
   # Choose the parabola from its starting slope and both endpoint heights.
   # Keep the baked muzzle direction initially, even for an offset tube.
   p.y+=arc*(distance*tan(ELEVATION.get(k,ELEVATION.arty))+a.y-b.y)
   if heading!=null:
    var forward=Vector3(cos(heading),0.,sin(heading))
    p+=(forward*distance-horizontal)*arc*(1.-t)
  "breach":
   # Vertical emergence, then a smooth pitch-over into terminal descent.
   var clear_tube=minf(.24,.125/flight)
   p=a.lerp(b,smoothstep(clear_tube,1.,t))
   p.y+=4.*arc*clampf(distance*.29,1.8,4.6)
  "missile":
   if k=="samSite":
    # The center canister in samSite.js points along +X at .84 radians.
    # Leave it on axis, then steer smoothly toward the target.
    var tube=Vector3(cos(.84),sin(.84),0.)
    p=a.lerp(b,t*t*(2.-t))+tube*a.distance_to(b)*arc*(1.-t)
   else:p.y+=arc*minf(distance*.26,1.55)
  "bomb":
   # Forward travel survives release. Vertical speed grows until impact.
   p.y=lerpf(a.y,b.y,t*t)
 return p

static func projected(g,fx,t):
 return g.proj(point(fx[0],fx[1],t,fx[3],fx[4],fx[5],fx[8] if fx.size()>8 else null))

static func trail(g,fx):
 # Fixed emission times pin each wisp to the path as the missile turns.
 # Reconstruct from the launch event so pausing and camera movement are free.
 var age=fx[2]
 var flight=fx[5]
 var size=clampf(g.zoom,.6,4.)
 var width=1.42 if fx[3]=="breach" else .92 if fx[4]=="mlrs" else 1.
 var interval=.04 if g.vis.throttle or g.effects.size()>85 else .014
 var first=maxi(0,ceili((age-TRAIL_LIFE)/interval))
 # Keep fresh exhaust behind the motor, especially on vertical launches.
 var lag=.048 if fx[3]=="breach" else .025
 var last=floori(minf(age-lag,flight)/interval)
 for i in range(first,last+1):
  var emitted=i*interval
  var life=(age-emitted)/TRAIL_LIFE
  var at=projected(g,fx,emitted/flight)
  var drift=Vector2(6.+sin(i*7.)*3.,-9.+cos(i*5.)*3.)*life*size
  g.burst(at+drift,(12.+24.*life)*width*size,4+mini(3,int(life*4)),.46*(1.-life))

static func draw_round(g,fx):
 var style=fx[3]
 var k=fx[4]
 var t=fx[2]/fx[5]
 var tip=projected(g,fx,t)
 var dir=(projected(g,fx,t+.008)-projected(g,fx,t-.008)).normalized()
 if dir==Vector2.ZERO:dir=Vector2.UP
 var size=clampf(g.zoom,.6,4.)
 var start=g.proj(fx[0])
 var torpedo=style=="torpedo"
 var missile=powered(style,k)
 var bomb=style=="bomb"
 if torpedo:
  var wake=tip-dir*minf(start.distance_to(tip),25.*size)
  for side in [-1.,1.]:
   g.hud.draw_line(tip,wake+dir.orthogonal()*side*size*3.,Color("d4faffaa"),size,true)
 elif style=="breach" and fx[2]<.32:
  var steam=fx[2]/.32
  for side in [-1.,1.]:
   var vent=start+Vector2(side*10.,-7.)*sqrt(steam)*size
   g.burst(vent,(6.+12.*steam)*size,12+mini(3,int(steam*4.)),.55*(1.-steam))
 elif not bomb and fx[2]<.11:
  g.burst(start,size*(18. if k=="mortar" else 32.),0,1.-fx[2]/.11)
 if style=="arc" and fx[2]<.4:
  g.burst(start+Vector2(5,-13)*size*fx[2],size*(19.+51.*fx[2]),5,.58-fx[2])
 var length_px=(22. if style=="breach" else 15. if missile or torpedo else 7. if k=="mortar" else 11. if bomb else 8.)*size
 # Reveal the round from the bore without drawing its tail through the gun.
 var length_shown=minf(length_px,start.distance_to(tip))
 if length_shown<.5:return
 var base=tip-dir*length_shown
 var nose=tip-dir*length_shown*.27
 var normal=dir.orthogonal()*minf(length_shown*.22,size*(1.75 if missile or bomb else 1.25))
 var metal=Color("cbd5d6") if missile else Color("375e71") if torpedo else Color("626846") if bomb else Color("d09d56")
 var shape=PackedVector2Array([base-normal*.73,nose-normal,tip,nose+normal,base+normal*.73,base-normal*.73])
 g.hud.draw_colored_polygon(shape,metal)
 g.hud.draw_polyline(shape,Color("202326"),maxf(.7,size*.6),true)
 g.hud.draw_line(base+normal*.38,nose+normal*.55,Color("fff5cbbb"),size*.54,true)
 if missile or bomb:
  for side in [-1.,1.]:
   g.hud.draw_colored_polygon(PackedVector2Array([base,base+normal*side*1.85,base+dir*length_shown*.25]),Color("43484b"))
 if missile:
  var band=nose-dir*length_shown*.1
  g.hud.draw_line(band-normal*.92,band+normal*.92,Color("a24a32"),size*1.3,true)
  var flame=base-dir*size*(7.+1.6*sin(fx[2]*81.))
  g.hud.draw_colored_polygon(PackedVector2Array([base-normal,base+normal,flame]),Color("ff832be0"))
  g.hud.draw_line(base,base.lerp(flame,.66),Color("fff5bb"),size*1.4,true)
  g.burst(base,size*14.,0,.83)
 elif not torpedo and not bomb:
  g.hud.draw_line(base,base+dir*length_shown*.24,Color("ffdd86"),size*1.75,true)

static func splash(g,at,age):
 var t=clampf(age/.55,0.,1.)
 var size=clampf(g.zoom,.6,4.)
 g.hud.draw_set_transform(at,0.,Vector2(1.,.5))
 g.hud.draw_arc(Vector2.ZERO,1.+t*30.*size,0,TAU,32,Color(.81,.96,1.,1.-t),2.*size,true)
 g.hud.draw_set_transform(Vector2.ZERO)
 g.burst(at+Vector2.UP*size*t*12.,size*(32.+46.*t),12+mini(3,int(t*4)),1.-t)
 for j in range(-2,3):
  var drop=g.flight_point(at,at+Vector2.RIGHT*j*7.*size,t,(31.-abs(j)*5.)*size)
  g.hud.draw_line(drop,drop+Vector2.DOWN*5.*size,Color(.75,.93,1.,1.-t),2.*size,true)
