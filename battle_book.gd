extends RefCounted
const Icons=preload("res://magic_icons.gd")
const GOLD=Color("f5d392")
const ICE=Color("8ff5ff")
const INK=Color("07141f")
const PALE=Color("e4f2f5")
const SLOTS={
 "heal":Vector2(-139,-130),"fury":Vector2(0,-130),"labor":Vector2(139,-130),
 "shield":Vector2(-78,-31),"bolt":Vector2(78,-31),
 "renew":Vector2(-78,81),"raid":Vector2(78,81),"tempest":Vector2(0,193)}
const PAGES=[SLOTS,{
 "recon":Vector2(-101,-123),"smoke":Vector2(101,-123),
 "emp":Vector2(-101,7),"blitz":Vector2(101,7),
 "propaganda":Vector2(-140,124),"covid":Vector2(0,124),"nano":Vector2(140,124)},{
 "stimulus":Vector2(-101,-123),"firestorm":Vector2(101,-123),
 "boom":Vector2(-101,7),"quake":Vector2(101,7),
 "oilFind":Vector2(-101,137),"tornado":Vector2(101,137)}]
const TITLES=["Battle","Operations","Economy & nature"]
var tab=0
func tab_rect(g,i):
 return Rect2(center(g)+Vector2(-437,-90+i*53),Vector2(150,44))
var opened=false
var armed=""
var pointer=Vector2.ZERO
var focus="heal"
var message=""
var glow:GradientTexture2D
var cloud:NoiseTexture2D

func _init():
 glow=GradientTexture2D.new()
 glow.width=256
 glow.height=256
 glow.fill=GradientTexture2D.FILL_RADIAL
 glow.fill_from=Vector2(.5,.5)
 glow.fill_to=Vector2(.5,1.)
 var gradient=Gradient.new()
 gradient.offsets=PackedFloat32Array([0.,.45,.78,1.])
 gradient.colors=PackedColorArray([Color.WHITE,Color(1,1,1,.48),Color(1,1,1,.11),Color.TRANSPARENT])
 glow.gradient=gradient
 cloud=NoiseTexture2D.new()
 var noise=FastNoiseLite.new()
 noise.noise_type=FastNoiseLite.TYPE_SIMPLEX_SMOOTH
 noise.frequency=.022
 noise.fractal_octaves=5
 noise.domain_warp_enabled=true
 noise.domain_warp_amplitude=28.
 cloud.noise=noise
 var ramp=Gradient.new()
 ramp.offsets=PackedFloat32Array([0.,.3,.53,.72,1.])
 ramp.colors=PackedColorArray([Color.TRANSPARENT,Color.TRANSPARENT,Color("24638744"),Color("3aabc9a0"),Color("beffff")])
 cloud.color_ramp=ramp

func available(g):
 return g.page=="game" and g.state.has("battleBook") and not g.watch.on() and not g.over() and not g.showing_menu and not g.chatting and g.results_tab<0 and not g.deck.tree_open and g.desk.page=="" and not g.state.reconnecting

func counter(g):
 return Vector2(g.size.x*.5,60)

func center(g):
 return g.size*.5

func rail(g):
 var out={}
 var j=0
 var book=g.state.battleBook
 var rows=maxi(1,floori((g.size.y-g.panel_y-154.)/46.)+1)
 for page in PAGES:
  for k in page:
   if book.ready.has(k):
    out[k]=Vector2(34.+47.*floorf(float(j)/rows),123.+46.*(j%rows))
    j+=1
 return out

func linked(book,k):
 var needs=book.powers[k].needs
 return not needs or needs.any(func(parent):return book.ready.has(parent))

func delay(g,k):
 return maxi(0,int(g.state.battleBook.ready.get(k,0))-int(g.state.tick))

func earning_hint(book):
 if book.get("unlimited",false):return "Temporary powers; normal progress preserved."
 return "%d damage to next point · Enemy damage only"%int(book.get("damageToNext",book.get("damagePerPoint",700)))

func cancel():
 opened=false
 armed=""
 message=""

func input(g,e):
 if not available(g):
  cancel()
  return false
 if e is InputEventKey:
  if (opened or armed) and e.keycode==KEY_ESCAPE:
   if e.pressed:cancel()
   return true
  return opened or not armed.is_empty()
 if not e is InputEventMouse:return false
 pointer=e.position
 if g.dragging or g.pipe_start or g.pan or g.minimoving:return false
 var book=g.state.battleBook
 if armed and (not book.ready.has(armed) or delay(g,armed)>0 or book.get("blocked","")):armed=""
 var click=e is InputEventMouseButton and e.pressed
 if click and e.button_index==MOUSE_BUTTON_RIGHT and (opened or armed):
  cancel()
  return true
 var left=click and e.button_index==MOUSE_BUTTON_LEFT
 if opened:
  for i in PAGES.size():
   if tab_rect(g,i).has_point(pointer):
    if left:
     tab=i
     focus=PAGES[tab].keys()[0]
     message=""
    return true
  for k in PAGES[tab]:
   if pointer.distance_to(center(g)+PAGES[tab][k])<=42:
    if focus!=k:message=""
    focus=k
    if left:
     var d=book.powers[k]
     if book.get("unlimited",false):message="Temporarily available in God mode"
     elif book.ready.has(k):message="Already learned"
     elif not linked(book,k):message="Learn a connected power first"
     elif book.points<d.cost:message="Need %d more points"%int(d.cost-book.points)
     else:
      g.give("up","pp+"+k,Vector2.ZERO,0,0,false)
      message=""
    return true
  if left and (pointer.distance_to(center(g))>277 or pointer.distance_to(center(g)+Vector2(235,-208))<24):cancel()
  return true
 if pointer.distance_to(counter(g))<29:
  if left:
   cancel()
   opened=true
   g.place=""
   g.intent=""
   g.attack=false
   g.choosing_rally=false
  return true
 var positions=rail(g)
 for k in positions:
  if pointer.distance_to(positions[k])<22:
   if left and delay(g,k)==0 and not book.get("blocked",""):
    armed="" if armed==k else k
    g.place=""
    g.intent=""
    g.attack=false
    g.choosing_rally=false
   return true
 if armed:
  if left and pointer.y>33 and pointer.y<g.size.y-g.panel_y and not g.group_strip_contains(pointer) and not g.city_view_strip_contains(pointer) and not g.deck.hero_strip_contains(pointer):
   g.give("up","pp!"+armed,g.at(pointer),0,0,false)
   armed=""
  return true
 return false

func label(h,pos,txt,fs=15,color=PALE,width=560):
 var start=pos+Vector2(-width*.5,fs*.34)
 h.draw_string(ThemeDB.fallback_font,start+Vector2(1,2),txt,HORIZONTAL_ALIGNMENT_CENTER,width,fs,Color.BLACK)
 h.draw_string(ThemeDB.fallback_font,start,txt,HORIZONTAL_ALIGNMENT_CENTER,width,fs,color)

func halo(h,p,r,c):
 h.draw_texture_rect(glow,Rect2(p-Vector2.ONE*r,Vector2.ONE*r*2),false,c)

func ring(h,p,r,c,width=1.):
 h.draw_arc(p,r,-PI*.5,1.5*PI,96,c,width,true)

func medal(g,h,p,r,d,lit,hover):
 if hover or lit:halo(h,p,r*1.8,Color(ICE,.72 if hover else .24))
 h.draw_circle(p,r+3,INK)
 ring(h,p,r+2,GOLD if hover else Color("728896"),1.8)
 ring(h,p,r-1,ICE if lit else Color("49545e"),2.)
 if d.effect=="raid":
  var a=g.deck.art("bomber",g.deck.faction)
  h.draw_texture_rect_region(a[0],Rect2(p-Vector2.ONE*r*.72,Vector2.ONE*r*1.44),a[1],Color.WHITE if lit else Icons.DIM)
 else:Icons.draw(h,d.icon,Rect2(p-Vector2.ONE*r*.86,Vector2.ONE*r*1.72),not lit)
 if hover:ring(h,p,r+5,Color(GOLD,.85),1.)

func draw(g):
 if not available(g):
  cancel()
  return
 var book=g.state.battleBook
 if armed and (not book.ready.has(armed) or delay(g,armed)>0 or book.get("blocked","")):armed=""
 var h=g.hud
 var c=counter(g)
 var pulse=.5+.5*sin(g.visual_clock*3.)
 if opened:
  draw_tree(g,h,book,pulse)
  return
 var hot=pointer.distance_to(c)<29
 halo(h,c,44,Color(ICE,.5 if hot else .2))
 h.draw_circle(c,27,INK)
 ring(h,c,26,GOLD,1.5)
 ring(h,c,22,Color("293e49"),3.)
 if book.progress>0:h.draw_arc(c,22,-PI*.5,TAU*book.progress-PI*.5,80,ICE,3.,true)
 label(h,c,"∞" if book.get("unlimited",false) else str(int(book.points)),19,GOLD)
 if hot:
  h.draw_rect(Rect2(c+Vector2(-216,33),Vector2(432,54)),INK)
  label(h,c+Vector2(0,48),"God mode   ·   Unlimited power points" if book.get("unlimited",false) else "Power tree   ·   %d%% toward the next point"%int(book.progress*100),15,GOLD)
  label(h,c+Vector2(0,70),earning_hint(book),14)
 var positions=rail(g)
 for k in positions:
  var p=positions[k]
  var d=book.powers[k]
  var left=delay(g,k)
  var hover=pointer.distance_to(p)<22
  medal(g,h,p,18,d,left==0 and not book.get("blocked",""),hover or armed==k)
  if left:
   h.draw_circle(p,17,Color("06111b94"))
   h.draw_arc(p,19,-PI*.5,TAU*left/float(d.cd)-PI*.5,48,GOLD,2.5,true)
   label(h,p,str(ceili(left*.1)),14)
 for k in positions:
  var p=positions[k]
  var d=book.powers[k]
  var left=delay(g,k)
  if pointer.distance_to(p)<22:
   h.draw_rect(Rect2(p+Vector2(29,-26),Vector2(482,52)),INK)
   label(h,p+Vector2(270,-11),d.name+"   ·   "+("Effect limit reached" if book.get("blocked","") else "Ready" if not left else "%ds remaining"%ceili(left*.1)),15,GOLD)
   label(h,p+Vector2(270,10),d.description,14)
 if armed:
  var d=book.powers[armed]
  var path=PackedVector2Array()
  var at=g.at(pointer)
  for i in 65:
   var v=Vector2.from_angle(TAU*i/64.)*d.radius
   if armed=="raid":v+=Vector2(4*signf(v.x),1.55*signf(v.y))
   path.append(g.screen(at+v))
  h.draw_polyline(path,Color("06111b99"),4.,true)
  h.draw_polyline(path,Color(ICE,.75+pulse*.25),1.7,true)
  var note=Vector2(g.size.x*.5,g.size.y-g.panel_y-29)
  h.draw_rect(Rect2(note-Vector2(236,16),Vector2(472,32)),INK)
  label(h,note,d.name+("   ·   Scan anywhere" if armed=="recon" else "   ·   Click visible ground")+"   /   Esc to cancel",15,GOLD)

func draw_tree(g,h,book,pulse):
 var c=center(g)
 h.draw_rect(Rect2(Vector2.ZERO,g.size),Color("030914bb"))
 halo(h,c,355,Color("42ccefaa"))
 # Sample a single noise atlas through an annulus, fading both edges.
 var vertices=PackedVector2Array()
 var coords=PackedVector2Array()
 var colors=PackedColorArray()
 for i in 96:
  vertices.clear()
  coords.clear()
  colors.clear()
  for j in 4:
   var angle=TAU*(i+(1 if j in [1,2] else 0))/96.
   var v=Vector2.from_angle(angle)
   var r=265. if j<2 else 312.+9.*sin(7.*angle+g.visual_clock)
   vertices.append(c+v*r)
   coords.append(Vector2(.5,.5)+v.rotated(g.visual_clock*.09)*r/670.)
   colors.append(Color.WHITE if j<2 else Color(1.,1.,1.,0.))
  h.draw_polygon(vertices,colors,coords,cloud)
 h.draw_circle(c,272,Color("06131efb"))
 halo(h,c,266,Color("164b5fa8"))
 var disc=PackedVector2Array()
 var uv=PackedVector2Array()
 for i in 96:
  var v=Vector2.from_angle(i*TAU/96.)
  disc.append(c+v*263.)
  uv.append(Vector2(.5,.5)+v.rotated(-g.visual_clock*.025)*.49)
 h.draw_polygon(disc,PackedColorArray([Color(1.,1.,1.,.28)]),uv,cloud)
 for r in [263,269,274]:ring(h,c,r,Color(ICE,.38) if r!=269 else GOLD,1.4)
 for i in 96:
  var v=Vector2.from_angle(i*TAU/96.)
  h.draw_line(c+v*250,c+v*(259 if i%4==0 else 254),Color(GOLD,.65 if i%4==0 else .27),1.5,true)
 label(h,c+Vector2(0,-231),"P O W E R S",18,GOLD)
 label(h,c+Vector2(0,-207),"God mode · Unlimited points" if book.get("unlimited",false) else "%d points · %d damage / point"%[int(book.points),int(book.get("damagePerPoint",700))],16)
 for i in PAGES.size():
  var rect=tab_rect(g,i)
  var lit=i==tab or rect.has_point(pointer)
  h.draw_rect(rect,Color("17384c") if lit else INK)
  h.draw_rect(rect,GOLD if i==tab else Color("537181"),false,1.5)
  label(h,rect.get_center(),TITLES[i],15,GOLD if lit else PALE,148)
 var close=c+Vector2(235,-208)
 h.draw_circle(close,18,INK)
 ring(h,close,18,GOLD)
 label(h,close,"×",23)
 for k in PAGES[tab]:
  var pos=c+PAGES[tab][k]
  for parent in book.powers[k].needs:
   var a=c+PAGES[tab][parent]
   var live=book.ready.has(parent)
   var mid=a.lerp(pos,.5)
   var dir=a.direction_to(pos)
   h.draw_line(a,pos,Color("061019"),7.,true)
   h.draw_line(a,pos,ICE if live else Color("4d6877"),2.6,true)
   if live:halo(h,a.lerp(pos,.34+.32*pulse),14,ICE)
   for side in [-1,1]:h.draw_line(mid,mid-dir*7+dir.orthogonal()*5*side,ICE if live else Color("638092"),2.,true)
 for k in PAGES[tab]:
  var d=book.powers[k]
  var pos=c+PAGES[tab][k]
  var known=book.ready.has(k)
  var lit=known or linked(book,k) and book.points>=d.cost
  medal(g,h,pos,32,d,lit,focus==k)
  var badge=pos+Vector2(0,31)
  h.draw_circle(badge,13,INK)
  ring(h,badge,13,ICE if known else GOLD)
  label(h,badge,"✓" if known else str(int(d.cost)),13,ICE if known else GOLD)
  var offset=Vector2(0,-45)
  if tab==0 and int(d.cost) in [10,15]:offset=Vector2(signf(PAGES[tab][k].x)*88.,0.)
  elif d.cost==25:offset=Vector2(0,-43)
  label(h,pos+offset,d.name,14,PALE if lit else Color("a0b5c0"))
 var d=book.powers[focus]
 var info=c+Vector2(0,312)
 h.draw_rect(Rect2(info-Vector2(315,34),Vector2(630,68)),INK)
 h.draw_rect(Rect2(info-Vector2(315,34),Vector2(630,68)),Color(GOLD,.75),false,1.)
 var hint="Temporary access" if book.get("unlimited",false) else "Learned" if book.ready.has(focus) else "Click to learn for %d points"%int(d.cost)
 if not linked(book,focus):hint="Requires a connected power"
 label(h,info+Vector2(0,-13),"%s  ·  %s  ·  %s"%[d.name,"Instant recharge" if book.get("unlimited",false) else "%ds cooldown"%int(d.cd*.1),message if message else hint],15,GOLD)
 label(h,info+Vector2(0,12),d.description,15)

# World coordinates keep each footprint aligned with the terrain at every zoom.
func fields(g):
 var h=g.hud
 var clock=g.visual_clock
 for e in g.state.get("battleEvents",[]):
  if not e.has("until"):continue
  var center_world=Vector2(e.x,e.y)
  if not g.on_screen(center_world,600):continue
  var age=maxf(0.,(g.state.tick-e.t)*.1)
  var radius=float(e.radius)
  if e.k=="firestorm":radius=minf(radius,1.+age*.5)
  var tint=Color("9ae8ff")
  if e.k=="nano":tint=Color("6dffaf")
  if e.k in ["firestorm","quake"]:tint=Color("ffac52")
  var edge=PackedVector2Array()
  for j in 65:edge.append(g.screen(center_world+Vector2.from_angle(j*TAU/64.)*radius))
  h.draw_polyline(edge,Color(tint,.46),1.6,true)
  var origin=g.screen(center_world)
  if e.k=="recon":
   h.draw_line(origin,g.screen(center_world+Vector2.from_angle(clock*2.)*radius),Color(ICE,.78),2.,true)
  if e.k=="tornado":
   label(h,origin+Vector2(0,-106*g.zoom),"HURRICANE" if e.hurricane else "TORNADO",14)
  for j in 44:
   var f=(j+.5)/44.
   var a=j*2.4+clock*(4. if e.k=="tornado" else .36)
   var v=Vector2.from_angle(a)
   var pos=g.screen(center_world+v*sqrt(f)*radius)
   match e.k:
    "smoke":halo(h,pos,65*g.zoom,Color(.69,.74,.79,.63))
    "nano":h.draw_circle(pos,1.8,Color(tint,.68+.3*sin(clock*6+j)))
    "firestorm":halo(h,pos-Vector2(0,fposmod(clock*29+j,20)),23*g.zoom,Color(1.,.29,.05,.82))
    "tornado":
     var spread=sqrt(f) if e.hurricane else .06+.56*f
     var tip=g.screen(center_world+v*radius*spread)-Vector2(0,f*g.zoom*(22 if e.hurricane else 90))
     halo(h,tip,29*g.zoom,Color(.75,.89,.97,.74))
    "quake":h.draw_line(pos,pos+v*12,Color(tint,.45+.42*sin(clock*10+j)),2.,true)

func status(g,u):
 var meta=u[34]
 if meta.has("covid"):
  label(g.hud,g.screen(Vector2(u[3],u[4]))-Vector2(0,49*g.zoom),"+"+str(int(meta.covid)),12,Color("ff8959") if meta.severe else Color("c1ef87"))
 if meta.has("riot"):
  var riot=meta.riot
  var p=g.screen(Vector2(u[3],u[4]))-Vector2(0,30*g.zoom)
  var tint=Color("ff6550") if riot.open else Color("ffd061")
  g.hud.draw_circle(p,9,INK)
  label(g.hud,p,"M" if riot.molotov else "!",14,tint)
  if riot.get("flame") and g.state.tick-riot.flame.t<8:
   var dest=g.screen(Vector2(riot.flame.x,riot.flame.y))
   var t=clampf((g.state.tick-riot.flame.t)/5.,0.,1.)
   halo(g.hud,p.lerp(dest,t)-Vector2(0,92*t*(1.-t)),12 if t<1 else 39,Color("ff781f"))
 elif meta.get("emp",false) or meta.get("blitz",false):
  label(g.hud,g.screen(Vector2(u[3],u[4]))-Vector2(0,32*g.zoom),"EMP" if meta.emp else "»",13,ICE)
