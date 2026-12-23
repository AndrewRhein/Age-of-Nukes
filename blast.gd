extends RefCounted
# All sizes below use the field's 1x projection. Reuse the painted effects
# sheet so fire, dust and smoke have the same grain as burning buildings.
const CLOUD_LIFE=8.0
const DIAMETERS={
 "fpv":29., "mortar":43., "rocket":36., "manpad":34., "lightTank":38.,
 "heavyTank":55., "battleship":76., "missileSub":89., "mlrs":65.,
 "arty":82., "bomber":112., "samSite":62., "sam":57.
}

static func sprite(g,at,extent,frame,tint,angle=0.):
 if tint.a<=.005:return
 var tile=Rect2(192*(frame%4),192*int(frame/4),192,192)
 g.hud.draw_set_transform(at,angle)
 g.hud.draw_texture_rect_region(g.vis.textures.effects,Rect2(-extent*.5,extent),tile,tint)
 g.hud.draw_set_transform(Vector2.ZERO)

static func wave(g,at,radius,width,opacity):
 if opacity<=0. or radius<1.:return
 g.hud.draw_set_transform(at,0.,Vector2(1.,.5))
 g.hud.draw_arc(Vector2.ZERO,radius,0.,TAU,64,Color(1.,.79,.5,.16*opacity),width*3.,true)
 g.hud.draw_arc(Vector2.ZERO,radius,0.,TAU,64,Color(1.,.92,.73,.64*opacity),width,true)
 g.hud.draw_set_transform(Vector2.ZERO)

static func diameter(style,key,def):
 if style=="wreck":return 91. if key=="heavyTank" else 76.
 if style=="blast":
  if def.get("b",false):return clampf(32.+def.size*22.,32.,152.)
  if key=="fpv":return 29.
  return 86. if def.get("air",false) or def.get("sea",false) else 56.
 return DIAMETERS.get(key,46. if style=="shell" else 51.)

static func explosion(g,fx,at,age):
 var style=fx[3]
 var key=fx[4]
 var def=g.db.types.get(key,{})
 var phase=fposmod(fx[1].x*4.37+fx[1].z*7.83+fx[7]*.73,TAU)
 var zoom=clampf(g.zoom,.6,3.6)
 var size=diameter(style,key,def)*zoom*(1.+.085*sin(phase))
 var life=fx[6]-(fx[5] if style in ["missile","breach","shell"] else 0.)
 var t=clampf(age/life,0.,1.)
 var hot=age/clampf(.24+size/zoom*.003,.3,.64)
 var low_detail=g.vis.throttle or g.effects.size()>85
 var ground=style!="missile" and fx[1].y<1.
 if ground and hot<1.2:
  var dust=hot/1.2
  var reach=size*(.26+.62*sqrt(dust))
  if not low_detail and size>53.:wave(g,at,reach,zoom*1.4,1.-dust)
  for side in [-1.,1.]:
   var drift=Vector2(side*reach*.53,size*.11)
   g.burst(at+drift,size*(.58+dust*.54),8+mini(3,int(dust*4)),.72*(1.-dust))
 # Smoke lingers and drifts independently of the short incandescent flash.
 var wind=Vector2(.2+.1*sin(phase),-.72 if style=="wreck" else -.49)
 var smoke=at+wind*size*t
 g.burst(smoke,size*(.58+.8*t),4+mini(3,int(t*4)),.84*(1.-t))
 if hot<1.:
  var fire=at+Vector2.UP*size*hot*.23
  var frame=1 if hot<.24 else 2 if hot<.62 else 3
  var span=size*(.48+.68*sqrt(hot))
  sprite(g,fire,Vector2.ONE*span,frame,Color(1.,1.,1.,1.-smoothstep(.5,1.,hot)),phase*.36)
  if hot<.32:g.burst(at,1.45*size,0,1.-hot/.32)
  if not low_detail and hot<.74:
   for j in (9 if size>92. else 5):
    var angle=phase+j*2.4
    var ray=Vector2(cos(angle),sin(angle)*.72-.38)*size*(.52+.36*absf(sin(j*8.+phase)))
    var end=at+ray*sqrt(hot)+Vector2.DOWN*size*.48*hot*hot
    g.hud.draw_line(end-ray*.13,end,Color(1.,.79,.36,1.-hot/.74),zoom*1.25,true)
 if style=="wreck" and age>.18 and age<.78:
  var second=(age-.18)/.6
  g.burst(at+Vector2(cos(phase)*.26,-.12)*size,size*(.42+second*.36),1 if second<.3 else 2,1.-second)

static func nuclear(g,at,age,radius):
 var reach=radius*28.28427*g.zoom
 if not Rect2(Vector2.ZERO,g.size).grow(reach*1.15).has_point(at):return
 var fade=1.-smoothstep(4.4,CLOUD_LIFE,age)
 var rise=1.-exp(-age*.73)
 var spread=1.-exp(-age*1.45)
 var heat=1.-smoothstep(.65,3.6,age)
 var size=reach*.48
 # A low wave crosses the same ellipse as the public warning ring.
 if age<1.8:
  var progress=1.-pow(1.-age/1.8,2.)
  var edge=reach*progress
  wave(g,at,edge,3.4*g.zoom,1.-smoothstep(.48,1.,progress))
  for j in 24:
   var angle=j*TAU/24.
   var rim=at+Vector2(cos(angle),sin(angle)*.5)*edge
   g.burst(rim,reach*(.18+.18*progress),9+j%3,.56*(1.-progress))
 if age<.85:
  g.burst(at,reach*(.5+spread),1,1.-age/.85)
  g.burst(at,reach*1.6,0,1.-age/.85)
 # The column pulls dust up from the ground. Its narrower waist and flared
 # shoulders remain readable against the dark, rolling underside of the cap.
 var height=size*(.12+.64*rise)
 var crown=at+Vector2(size*.13*rise*rise,-height)
 for j in 10:
  var f=j/9.
  var center=at.lerp(crown,f)+Vector2(sin(j*5.+age*2.)*.026,-.02)*size
  var width=size*(.23+.17*pow(absf(2.*f-1.),2.))*(.56+.44*spread)
  sprite(g,center,Vector2(width,width*1.28),3,Color(1.36,1.17,1.,fade),j*.86+age*.21)
  if heat>0.:
   g.burst(center,width*.83,2,heat*.8)
 var cap=size*(.26+.74*spread+.08*rise)
 for j in 13:
  var x=j/6.-1.
  var billow=crown+Vector2(x*.49,.12*x*x-.053*sin(j*2.4+age*1.1))*cap
  var diameter=cap*(.39+.06*cos(j*5.+age*.83))
  var tint=Color(1.16,.97,.86,fade)
  sprite(g,billow,Vector2(diameter,diameter*.87),3,tint,j*.72-age*.16*x)
  if heat>0.:g.burst(billow,diameter*.93,2,heat*.96)
 # Lighter curls roll up over the hot rim, cooling to ash as they spread.
 for j in 11:
  var x=j/5.-1.
  var top=crown+Vector2(.44*x,.16*x*x-.13+.028*cos(j*4.+age*1.7))*cap
  var diameter=cap*(.37+.055*sin(j*2.+age))
  var tint=Color(1.7,1.54-.37*heat,1.36-.61*heat,fade)
  sprite(g,top,Vector2.ONE*diameter,3,tint,-j*.91+age*.19*x)
 for j in 9:
  var x=j/4.-1.
  var dust=at+Vector2(x*.47*spread,.02+.06*cos(x*2.9))*size
  g.burst(dust,size*(.35+.18*rise),9+j%3,fade*.76)
