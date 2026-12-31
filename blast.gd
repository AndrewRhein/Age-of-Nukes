extends RefCounted
const National=preload("res://national.gd")
const ImpactPaint=preload("res://impact_paint.gd")
# All sizes below use the field's 1x projection. Reuse the painted effects
# sheet so fire, dust and smoke have the same grain as burning buildings.
const DIAMETERS={
 "fpv":29., "mortar":43., "rocket":36., "manpad":34., "lightTank":38.,
 "heavyTank":55., "superTank":80., "superArty":120., "heavyBomber":150., "seaMine":40., "battleship":76., "missileSub":89., "mlrs":65.,
 "arty":82., "bomber":112., "samSite":62., "sam":57.
}

static func sprite(g,at,extent,frame,tint,angle=0.):
 if tint.a<=.005:return
 var tile=Rect2(192*(frame%4),192*int(frame/4),192,192)
 g.hud.draw_set_transform(at,angle)
 g.hud.draw_texture_rect_region(g.vis.textures.effects,Rect2(-extent*.5,extent),tile,tint)
 g.hud.draw_set_transform(Vector2.ZERO)

# Keep unrotated painted cells on the old one-draw HUD path.
static func tinted_burst(g,at,size,frame,tint):
 var tile=Rect2(192*(frame%4),192*int(frame/4),192,192)
 g.hud.draw_texture_rect_region(g.vis.textures.effects,Rect2(at-Vector2.ONE*size/2,Vector2.ONE*size),tile,tint)

static func wave(g,at,radius,width,opacity,tone):
 if opacity<=0. or radius<1.:return
 g.hud.draw_set_transform(at,0.,Vector2(1.,.5))
 g.hud.draw_arc(Vector2.ZERO,radius,0.,TAU,64,ImpactPaint.tint(tone,.16*opacity),width*3.,true)
 g.hud.draw_arc(Vector2.ZERO,radius,0.,TAU,64,ImpactPaint.tint(tone.lerp(Color.WHITE,.45),.64*opacity),width,true)
 g.hud.draw_set_transform(Vector2.ZERO)

static func diameter(style,key,def):
 if style=="wreck":return 91. if key=="heavyTank" else 76.
 if style=="blast":
  if def.get("b",false):return clampf(32.+def.size*22.,32.,152.)
  if key=="fpv":return 29.
  return 86. if def.get("air",false) or def.get("sea",false) else 56.
 if National.BLASTS.has(key):return National.BLASTS[key]
 return DIAMETERS.get(key,46. if style=="shell" else 51.)

static func explosion(g,fx,at,age):
 var style=fx[3]
 var key=fx[4]
 var def=g.db.types.get(key,{})
 var paint=ImpactPaint.for_casualty(style,def)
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
  if not low_detail and size>53. and key not in ["sub","missileSub"]:wave(g,at,reach,zoom*1.4,1.-dust,paint.ring)
  for side in [-1.,1.]:
   var drift=Vector2(side*reach*.53,size*.11)
   tinted_burst(g,at+drift,size*(.58+dust*.54),8+mini(3,int(dust*4)),ImpactPaint.tint(paint.hud_dust,.72*(1.-dust)))
 # Smoke lingers and drifts independently of the short incandescent flash.
 var wind=Vector2(.2+.1*sin(phase),-.72 if style=="wreck" else -.49)
 var smoke=at+wind*size*t
 tinted_burst(g,smoke,size*(.58+.8*t),4+mini(3,int(t*4)),ImpactPaint.tint(paint.hud_smoke,.84*(1.-t)))
 if hot<1.:
  var fire=at+Vector2.UP*size*hot*.23
  var frame=1 if hot<.24 else 2 if hot<.62 else 3
  var span=size*(.48+.68*sqrt(hot))
  sprite(g,fire,Vector2.ONE*span,frame,ImpactPaint.tint(paint.fire if frame<3 else paint.after,1.-smoothstep(.5,1.,hot)),phase*.36)
  if hot<.32:tinted_burst(g,at,1.45*size,0,ImpactPaint.tint(paint.flash,1.-hot/.32))
  if not low_detail and hot<.74:
   for j in (9 if size>92. else 5):
    var angle=phase+j*2.4
    var ray=Vector2(cos(angle),sin(angle)*.72-.38)*size*(.52+.36*absf(sin(j*8.+phase)))
    var end=at+ray*sqrt(hot)+Vector2.DOWN*size*.48*hot*hot
    g.hud.draw_line(end-ray*.13,end,ImpactPaint.tint(paint.ray,1.-hot/.74),zoom*1.25,true)
 if style=="wreck" and age>.18 and age<.78:
  var second=(age-.18)/.6
  tinted_burst(g,at+Vector2(cos(phase)*.26,-.12)*size,size*(.42+second*.36),1 if second<.3 else 2,ImpactPaint.tint(paint.after,1.-second))
