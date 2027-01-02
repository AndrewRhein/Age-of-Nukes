extends RefCounted
# Standalone art-only demonstration. Inputs are a decorative screen center,
# normalized presentation phase, visual extent and cosmetic seed. No actors,
# world authority, targets, commands, simulation or gameplay timing.
const MAGIC=preload("res://art/magic-vfx.webp")
const WARM=preload("res://art/magic-warm-vfx.webp")
const CELL=256
const CAP_HIGH=28
const CAP_LOW=12
const MAX_CUES=6
# Hard sum of textured quad areas in screen pixels, independent of overlap.
# Dense previews shrink all layers uniformly rather than deleting the core.
const AREA_HIGH=3000000.
const AREA_LOW=1100000.
const TAU_STEP=2.39996322972865
class Paint:
 var stamps:Array=[]
 var cap:int
 func _init(limit):cap=limit
 func add(atlas:int,cell:int,center:Vector2,extent:Vector2,angle:float,tint:Color):
  if stamps.size()>=cap or tint.a<=.008 or not center.is_finite() or not extent.is_finite() or extent.x<=0. or extent.y<=0.:return
  stamps.append([atlas,cell,center,extent,angle,Color(tint,clampf(tint.a,0.,1.))])
 func flip(atlas:int,start:int,center:Vector2,extent:Vector2,angle:float,tint:Color,phase:float,low:bool):
  var f=clampf(phase,0.,1.)*3.
  var i=floori(f);var mix_=f-float(i)
  if low:add(atlas,start+roundi(f),center,extent,angle,tint)
  elif i>=3 or mix_<.015:add(atlas,start+i,center,extent,angle,tint)
  else:
   add(atlas,start+i,center,extent,angle,Color(tint,tint.a*(1.-mix_)))
   add(atlas,start+i+1,center,extent,angle,Color(tint,tint.a*mix_))

static func square(s:float)->Vector2:return Vector2.ONE*s
static func alpha(c:Color,a:float)->Color:return Color(c,clampf(a,0.,1.))
static func seed_angle(seed:int)->float:return float(posmod(seed,4093))/4093.*TAU
static func art_offset(theta:float,r:float,vertical=.68)->Vector2:return Vector2(cos(theta),sin(theta)*vertical)*r

static func compose(center:Vector2,extent:float,t:float,low:bool,seed:int=0)->Array:
 if not center.is_finite() or not is_finite(extent) or not is_finite(t) or extent<=0. or t<0. or t>=1.:return []
 # Screen-space art budget, not a world radius. Never allow giant overdraw.
 extent=clampf(extent,12.,380.)
 var p=Paint.new(CAP_LOW if low else CAP_HIGH)
 var theta=seed_angle(seed)
 var peak=1.-smoothstep(.025,.22,t)
 var ember=(1.-smoothstep(.15,.53,t))*(.78+.22*smoothstep(0.,.065,t))
 var smoke=(.12+.88*smoothstep(.025,.24,t))*(1.-smoothstep(.57,1.,t))
 var haze=(.48+.52*smoothstep(.02,.16,t))*(1.-smoothstep(.48,.91,t))
 # Soft atmospheric backing from the existing original blue-gray cloud.
 # Avoid a solid circular opacity mask; the atlas provides organic alpha.
 if not low:
  p.add(0,15,center+Vector2(0.,-extent*(.045+.10*t)),square(extent*(.64+.42*t)),theta*.17,alpha(Color("#afaaa2"),.32*haze))
 # 2 or 3 layered volumetric smoke stamps, independent phase offsets
 # prevent the billow from looking like a synchronized row of flat discs.
 for j in (2 if low else 3):
  var a=theta+TAU_STEP*j+.36*t
  var radius=extent*(.035+.15*t)*(1.+.18*j)
  var pos=center+art_offset(a,radius)+Vector2(0.,-extent*(.03+.14*t))
  var size=extent*(.48+.45*t+.055*j)
  var ash=Color("#77736e").lerp(Color("#ada8a1"),smoothstep(.40,.90,t))
  # A cool darker outer lobe, warm interior, then translucent pale vapor.
  var shade=ash.lerp(Color("#ca9c73"),(.14+.13*sin(a))*ember)
  var cloud=(.44 if j==0 else .36)*smoke
  p.flip(1,4,pos,square(size),a*.12+sin(a)*.23*t,alpha(shade,cloud),clampf(t*.94+j*.09,0.,1.),low)
 # An actual feathered incandescent stamp, never a hard-edged circle.
 p.add(0,13,center,square(extent*(.68+.25*peak)),theta*.07,alpha(Color("#ffce91"),.50*peak))
 if not low:
  p.add(0,7,center+Vector2(0.,-extent*.025),square(extent*.58),theta*.21,alpha(Color("#fff1db"),.62*peak))
 # Crossed organic flame envelope, brightest at the inner folds. This is
 # an art flipbook at a single decorative center, not a moving object.
 for j in (1 if low else 2):
  var a=theta+PI*.65*j
  var scale=extent*(.39+.32*smoothstep(.0,.13,t)+.045*j)
  var pos=center+art_offset(a,extent*.065)+Vector2(0.,-extent*.025)
  p.flip(1,0,pos,square(scale),a-PI*.35,alpha(Color.WHITE,(.93 if j==0 else .73)*ember),clampf(t*1.7+j*.035,0.,1.),low)
 # Irregular airy ribbons sit around the center and slowly disperse.
 # The offsets are aesthetic canvas layout, not paths or destinations.
 var wisps=2 if low else 5
 var wisp_alpha=(.45+.55*smoothstep(.04,.16,t))*(1.-smoothstep(.28,.74,t))
 for j in wisps:
  var a=theta+TAU_STEP*j+.41*t
  var radius=extent*(.09+.18*t)*(.82+.13*sin(j*2.3+theta))
  var pos=center+art_offset(a,radius,.82)+Vector2(0.,-extent*.06*t)
  var size=extent*(.28+.08*sin(j*1.7+theta)+.12*t)
  var cell=8+mini(3,floori(clampf(t*1.4+.055*j,0.,.999)*4.))
  p.add(1,cell,pos,Vector2(size*.9,size*1.18),a+PI*.28,alpha(Color("#e7bd96"),(.50+.14*sin(a))*wisp_alpha))
 # Soft residual filaments and textured glints: no dots, hard shapes,
 # screen flash, permanent trails or additional simulation entities.
 var glints=(1.-smoothstep(.48,.95,t))*(.5+.5*smoothstep(.03,.17,t))
 var spark_count=3 if low else 7
 for j in spark_count:
  var a=theta+TAU_STEP*j+.16*t
  var radius=extent*(.11+.27*t)*(.62+.34*cos(j*.91+theta))
  var pos=center+art_offset(a,radius,.72)+Vector2(0.,-extent*(.04+.09*t))
  var size=extent*(.08+.06*(.5+.5*sin(j*3.2+theta)))*(1.-.22*t)
  var tint=Color("#f6c17a").lerp(Color("#fff6de"),.65+.24*sin(a))
  p.add(0,14,pos,square(size),a,alpha(tint,(.52+.18*sin(a*2.))*glints))
 if not low:
  var tail=(.22+.37*smoothstep(.14,.38,t))*(1.-smoothstep(.56,1.,t))
  for j in 2:
   var a=theta+j*PI*.87
   var pos=center+art_offset(a,extent*(.19+.25*t),.65)+Vector2(0.,-extent*.10*t)
   var s=extent*(.23+.13*t)
   p.add(1,12+mini(3,floori(t*4.)),pos,square(s),a-PI*.35,alpha(Color("#e4cba8"),tail*.60))
 return p.stamps

static func quad_area(stamps:Array)->float:
 var area=0.
 for s in stamps:area+=s[3].x*s[3].y
 return area

static func batch(cues:Array,low:bool)->Array:
 var groups:Array=[];var area=0.
 for cue in cues:
  if groups.size()>=MAX_CUES:break
  if not cue is Dictionary or not cue.has_all(["center","extent","phase","seed"]):continue
  if not cue.center is Vector2 or not (cue.extent is float or cue.extent is int) or not (cue.phase is float or cue.phase is int) or not cue.seed is int:continue
  var stamps=compose(cue.center,cue.extent,cue.phase,low,int(cue.seed))
  if stamps.is_empty():continue
  groups.append([cue.center,stamps]);area+=quad_area(stamps)
 var cap=AREA_LOW if low else AREA_HIGH
 # Vector2 components are native floats; reserve eight pixel-squares to
 # keep the hard bound even after component rounding in dense batches.
 var factor=sqrt((cap-8.)/area) if area>cap else 1.
 var out:Array=[]
 for group in groups:
  var center:Vector2=group[0]
  for stamp in group[1]:
   if factor<1.:
    stamp[2]=center+(stamp[2]-center)*factor
    stamp[3]*=factor
   out.append(stamp)
 return out

static func paint(canvas,stamps:Array):
 for s in stamps:
  canvas.draw_set_transform(s[2],s[4],Vector2.ONE)
  var sheet=WARM if s[0]==1 else MAGIC
  var cell=int(s[1]);var at=Vector2((cell%4)*CELL,int(cell/4)*CELL)
  canvas.draw_texture_rect_region(sheet,Rect2(-s[3]*.5,s[3]),Rect2(at,Vector2.ONE*CELL),s[5],false)
 canvas.draw_set_transform(Vector2.ZERO)
