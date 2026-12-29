extends RefCounted
# Original local fantasy UI symbols, precise informational rings, and
# textured organic effects driven only by confirmed snapshots.
const MagicVFX=preload("res://magic_vfx.gd")
const GOLD=Color("f0d58c")
const INDIGO=Color("b8a7ff")
const INK=Color("1b1845e8")
const RED=Color("ff8070")
const CYAN=Color("7de3ee")
const GREEN=Color("b6edac")
const NAMES={"sanctuaryCharter":"Sanctuary Charter","sanctuaryCancel":"Cancel Sanctuary","invokerHush":"Lantern Hush","invokerStone":"Stonewake","invokerCancel":"Cancel concentration","invokerTide":"Tidemirror","invokerMend":"Mending Light","sanctuaryArchive":"Sanctuary Archive","sanctuaryArchiveCancel":"Cancel Archive"}
const SPELLS=["invokerHush","invokerStone","invokerTide","invokerMend"]
const ORDERS=["sanctuaryCharter","sanctuaryCancel","sanctuaryArchive","sanctuaryArchiveCancel","invokerHush","invokerStone","invokerTide","invokerMend","invokerCancel"]
static func spell_color(key):
 return CYAN if key=="invokerTide" else GREEN if key=="invokerMend" else INDIGO if key=="invokerHush" else GOLD
static func local(g):
 return g.session.get("invoker",false) and not g.session.get("online",false) and not g.watch.on()
static func sanctuary(u):
 var r=u[34].get("sanctuary",{}) if u and u[1]=="university" and u.size()>34 and u[34] is Dictionary else {}
 return r if r is Dictionary else {}
static func faith(u):
 var r=u[34].get("invocation",{}) if u and u[1]=="invoker" and u.size()>34 and u[34] is Dictionary else {}
 return r if r is Dictionary else {}
static func selected(g,k):
 if not local(g) or g.over() or g.selected.size()!=1:return null
 var u=g.units.get(g.selected[0])
 if not u or u[1]!=k or not g.own(u) or u[7]<=0 or u[9]:return null
 return u
static func target_reason(g,u,key,pt):
 if not local(g) or not u or not faith(u):return "Select your living Invoker."
 var f=faith(u)
 var why=f.get("options",{}).get(key,{}).get("blocked","Unavailable")
 if why:return why
 if pt.x<1 or pt.y<1 or pt.x>=g.vis.mapn-1 or pt.y>=g.vis.mapn-1:return "Choose a valid map point."
 if Vector2(u[3],u[4]).distance_to(pt)>float(f.range):return "Choose a point within %d tiles."%int(f.range)
 if g.vis.get("terrain") is Image:
  var water=g.vis.terrain.get_pixel(floori(pt.x),floori(pt.y)).r*255.<128.
  if water!=bool(f.options[key].get("water",false)):return "Choose water." if f.options[key].get("water",false) else "Choose dry ground."
 for id in g.state.get("invocationMarkers",[]):
  var v=g.units.get(int(id))
  var s=sanctuary(v)
  if s.get("active",false) and v[7]>0 and Vector2(v[3],v[4]).distance_to(pt)<=float(s.radius):return "Sanctuary protection covers this point."
 return ""
static func sigil(h,pt,r,col=GOLD):
 h.draw_circle(pt,r,INK)
 h.draw_arc(pt,r,0,TAU,32,col,1.4,true)
 var points=PackedVector2Array([pt+Vector2(0,-r*.74),pt+Vector2(r*.61,0),pt+Vector2(0,r*.74),pt+Vector2(-r*.61,0),pt+Vector2(0,-r*.74)])
 h.draw_polyline(points,col,1.5,true)
 h.draw_circle(pt,r*.14,col)
static func icon(h,key,r,dim=false):
 var col=Color(GOLD,.42 if dim else 1.)
 var pt=r.get_center()
 sigil(h,pt,r.size.x*.32,col)
 if key in ["invokerCancel","sanctuaryCancel","sanctuaryArchiveCancel"]:
  h.draw_line(pt-Vector2(8,8),pt+Vector2(8,8),RED,2.2,true)
  h.draw_line(pt+Vector2(-8,8),pt+Vector2(8,-8),RED,2.2,true)
 elif key=="invokerHush":
  for j in 3:h.draw_arc(pt,5.+5*j,PI*.12,PI*.88,20,INDIGO,1.7,true)
 elif key=="invokerStone":
  h.draw_polyline(PackedVector2Array([pt+Vector2(-11,-6),pt+Vector2(-4,1),pt+Vector2(0,-3),pt+Vector2(3,5),pt+Vector2(11,8)]),INDIGO,2.0,true)
 elif key=="invokerTide":
  for j in 3:h.draw_arc(pt+Vector2(0,j*5-5),9.,PI*.15,PI*.85,20,CYAN,1.7,true)
 elif key=="invokerMend":
  h.draw_line(pt-Vector2(0,10),pt+Vector2(0,10),GREEN,2.5,true)
  h.draw_line(pt-Vector2(10,0),pt+Vector2(10,0),GREEN,2.5,true)
 elif key=="sanctuaryArchive":
  for j in 2:h.draw_arc(pt,r.size.x*(.34+.10*j),0,TAU,32,GREEN,1.5,true)
 elif key=="sanctuaryCharter":
  h.draw_arc(pt,r.size.x*.42,0,TAU,32,col,1.4,true)
static func ring(g,pt,r,col,wide=1.5,filled=false):
 g.hud.draw_set_transform(g.screen(pt),0,Vector2(1,.5))
 var radius=28.284*float(g.zoom)*r
 if filled:g.hud.draw_circle(Vector2.ZERO,radius,Color(col,.09))
 g.hud.draw_arc(Vector2.ZERO,radius,0,TAU,96,col,wide,true)
 g.hud.draw_set_transform(Vector2.ZERO)
static func event(g,e,clock):
 if not e.kind in SPELLS:return
 var age=(clock-float(e.t))/maxf(1.,float(e.end-e.t))
 if age<0. or age>=1.:return
 var color=spell_color(e.kind)
 var center=Vector2(e.x,e.y)
 var opacity=sin(PI*(.12+.88*age))
 # One restrained informational area cue; the actual artwork is the
 # layered textured burst, not a filled disc or a set of geometric glyphs.
 ring(g,center,float(e.radius),Color(color,opacity*.28),1.25)
 var size=clampf(28.284*float(g.zoom)*float(e.radius)*1.35,68.,255.)
 var seed=int(e.t)+roundi(float(e.x)*31.+float(e.y)*17.)
 MagicVFX.burst(g.hud,g.screen(center),size,e.kind,age,MagicVFX.quality(g),seed)
static func draw(g,over_field):
 if not local(g):return
 # All rows are already visibility-filtered; own markers and installed
 # circles use private owner reports, never omniscient hidden building data.
 for id in g.state.get("invocationMarkers",[]):
  if not g.vis.objs.has(int(id)):continue
  var u=g.units.get(int(id))
  if not u or not g.own(u):continue
  var f=faith(u);var s=sanctuary(u);var point=Vector2(u[3],u[4])
  if f and g.on_screen(point,36):
   sigil(g.hud,g.screen(point,1.8),clampf(12.*g.zoom,8.,16.),GOLD)
   if f.cast:
    var target=Vector2(f.cast.x,f.cast.y)
    var radius=float(f.options[f.cast.kind].radius)
    ring(g,target,radius,spell_color(f.cast.kind),1.8,true)
    # This is an already confirmed concentration, not a success preview.
    # The bright full burst is drawn only from the completion event.
    var clock=clampf(float(g.motion.cursor),float(f.cast.start),float(g.state.tick))
    var progress=clampf((clock-float(f.cast.start))/maxf(1.,float(f.cast.end-f.cast.start)),0.,1.)
    if g.on_screen(target,120.):
     MagicVFX.channel(g.hud,g.screen(target),clampf(28.284*float(g.zoom)*radius*1.2,62.,220.),f.cast.kind,progress,clock,MagicVFX.quality(g),int(id))
  elif s.get("active",false) and g.on_screen(point,200):
   sigil(g.hud,g.screen(point,2.),clampf(12.*g.zoom,8.,16.),INDIGO)
   if id in g.selected:ring(g,point,float(s.radius),Color(INDIGO,.65),1.5,true)
 var events=g.state.get("invocationEvents",[])
 # Valid local casts already have tightly bounded concurrency. Retain the
 # newest confirmed events and bound work even under malformed/test input.
 for j in range(maxi(0,events.size()-MagicVFX.MAX_EVENTS),events.size()):
  var e=events[j]
  if g.on_screen(Vector2(e.x,e.y),200):event(g,e,clampf(float(g.motion.cursor),float(e.t),float(g.state.tick)))
 if not over_field or g.chatting or g.desk.page!="" or g.results_tab>=0 or g.intent not in SPELLS:return
 var u=selected(g,"invoker")
 if not u or not faith(u):return
 var f=faith(u);var center=Vector2(u[3],u[4]);var pt=g.at(g.mouse)
 var why=target_reason(g,u,g.intent,pt)
 ring(g,center,float(f.range),Color(GOLD,.75),1.4)
 ring(g,pt,float(f.options[g.intent].radius),RED if why else spell_color(g.intent),2.,true)
