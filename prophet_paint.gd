extends RefCounted
# The Prophet displays authoritative local test spells and their shared clock.
const Library=preload("res://fantasy_vfx.gd")
const Gold=Color("#edd395")
const Ink=Color("#1c2438")
const Red=Color("#ff9180")
const RANGE=12.
const EFFECT_INFO=[
 "Fiery impact damages nearby enemies.","A cyan comet damages enemies around its landing point.",
 "Collapsing purple impact damages nearby enemies.","A narrow golden beam damages enemies along its path.",
 "A forward fan damages enemies in its path.","A circular wave damages surrounding enemies.",
 "A narrow arc damages enemies along its path.","A fiery bloom damages enemies around the selected point.",
 "A contracting void damages nearby enemies.","Restores up to 30% maximum HP to nearby allied mobile units.",
 "Nearby allied mobile units take 40% less damage for four seconds.","A ground ripple damages nearby enemies.",
 "Three timed pulses damage enemies around the selected point.","An icy wave damages nearby enemies.",
 "Three pulses damage enemies within the shadow mist.","A forward wave damages enemies including surfaced non-submarine ships."]
static func effect_info(id):
 var i=Library.index(id)
 return EFFECT_INFO[i] if i>=0 else ""
static func local(g)->bool:
 return g.session.get("invoker",false) and not g.session.get("online",false) and not g.watch.on() and not g.over()
static func selected(g):
 if not local(g) or g.selected.size()!=1:return null
 var u=g.units.get(int(g.selected[0]))
 if not u or u[1]!="prophet" or not g.own(u) or u[7]<=0 or u[9]:return null
 return u
static func surge_report(u):
 var data=u[34] if u and u.size()>34 and u[34] is Dictionary else {}
 return data.get("surge",{}) if data.get("surge") is Dictionary else {}

static func surge_reason(g)->String:
 var u=selected(g)
 if not u:return "Select your living Prophet in Standard Solo."
 var r=surge_report(u)
 if not r:return "Waiting for the confirmed spellbook status."
 if int(r.get("charge",0))>0:return "Charging Dome Surge."
 if not r.get("ready",false):return str(r.get("reason","Ready in %ds"%ceili(float(r.get("cooldown",0))*.1)))
 return ""

static func target_reason(g,u,pt:Vector2)->String:
 if not u or not local(g):return "Select your living Prophet in Standard Solo."
 var why=surge_reason(g)
 if why:return why
 if not pt.is_finite() or pt.x<1. or pt.y<1. or pt.x>=g.vis.mapn-1 or pt.y>=g.vis.mapn-1:return "Choose a valid map point."
 if Vector2(u[3],u[4]).distance_to(pt)>minf(RANGE,float(u[27])):return "Choose a point within the Prophet's sight."
 if g.vis.visibility is Image and g.vis.visibility.get_pixel(floori(pt.x),floori(pt.y)).r<.9:return "Choose a visible map point."
 return ""
static func sigil(h,pt:Vector2,r:float,col:Color=Gold):
 h.draw_circle(pt,r,Color(Ink,.75))
 h.draw_arc(pt,r,0,TAU,28,col,1.5,true)
 var tri=PackedVector2Array([pt+Vector2(0,-r*.66),pt+Vector2(r*.57,r*.38),pt+Vector2(-r*.57,r*.38),pt+Vector2(0,-r*.66)])
 h.draw_polyline(tri,col,1.4,true)
 h.draw_circle(pt,r*.13,col)
static func icon(h,key:String,r:Rect2,dim=false):
 var pt=r.get_center()-Vector2(0,5)
 if key=="prophetSurge":
  var col=Color("#8fe6ff") if not dim else Color("#688397")
  h.draw_circle(pt,13,Color(Ink,.9))
  h.draw_arc(pt,10,PI,TAU,24,col,2.3,true)
  h.draw_arc(pt+Vector2(0,5),14,0,TAU,32,Color(col,.7),1.3,true)
  h.draw_circle(pt,3,col)
  h.draw_string(ThemeDB.fallback_font,Vector2(r.get_center().x-16,r.end.y-4),"SURGE",HORIZONTAL_ALIGNMENT_LEFT,-1,9,col)
  return
 var id=Library.id_from_order(key)
 var i=Library.index(id)
 var col=Color(Gold,.4 if dim else 1.) if i<0 else Color(Library.COLORS[i],.42 if dim else 1.)
 h.draw_circle(pt,11,Color(Ink,.9))
 match i:
  0,1,2:
   h.draw_circle(pt+Vector2(3,1),6,col)
   h.draw_line(pt-Vector2(9,4),pt+Vector2(1,1),col,3.,true)
  3,6:
   h.draw_polyline(PackedVector2Array([pt-Vector2(9,6),pt+Vector2(0,-2),pt+Vector2(-1,3),pt+Vector2(9,7)]),col,2.5,true)
  4,15:
   h.draw_colored_polygon(PackedVector2Array([pt-Vector2(10,0),pt+Vector2(8,-8),pt+Vector2(8,8)]),Color(col,.55))
   h.draw_arc(pt-Vector2(10,0),19.,-.43,.43,12,col,2.,true)
  5,13:
   h.draw_arc(pt,9,0,TAU,24,col,2.,true)
   h.draw_arc(pt,5,0,TAU,18,col,1.,true)
  7,8:
   for j in 7:
    var d=Vector2.UP.rotated(j*TAU/7)
    h.draw_line(pt+d*3,pt+d*10,col,2.,true)
   h.draw_circle(pt,3,col)
  9:
   h.draw_line(pt-Vector2(8,0),pt+Vector2(8,0),col,3.,true)
   h.draw_line(pt-Vector2(0,8),pt+Vector2(0,8),col,3.,true)
  10:
   h.draw_arc(pt+Vector2(0,3),10,PI,TAU,24,col,2.,true)
   h.draw_line(pt+Vector2(-10,3),pt+Vector2(10,3),col,2.,true)
  11:
   h.draw_polyline(PackedVector2Array([pt-Vector2(9,0),pt+Vector2(-4,4),pt+Vector2(0,-6),pt+Vector2(4,3),pt+Vector2(9,-2)]),col,2.,true)
  12:
   for j in 3:h.draw_line(pt+Vector2(-7+6*j,-8),pt+Vector2(-4+6*j,8),col,2.,true)
  14:
   for j in 3:h.draw_arc(pt+Vector2(j*3-4,j-2),7.,-.4,PI*1.25,16,col,1.7,true)
  _:
   h.draw_polyline(PackedVector2Array([pt+Vector2(-8,-5),pt+Vector2(6,-5),pt+Vector2(6,6),pt+Vector2(-8,6),pt+Vector2(-8,-5)]),col,1.5,true)
   h.draw_line(pt+Vector2(-3,-4),pt+Vector2(-3,5),col,1.5,true)
 var name=Library.SHORT[i] if i>=0 else "PAGE"
 var font=ThemeDB.fallback_font
 var w=font.get_string_size(name,HORIZONTAL_ALIGNMENT_LEFT,-1,9).x
 h.draw_string(font,Vector2(r.get_center().x-w*.5,r.end.y-4),name,HORIZONTAL_ALIGNMENT_LEFT,-1,9,col)
static func draw(g,over_field:bool):
 if not local(g):return
 var u=selected(g)
 if not u:return
 var point=Vector2(u[3],u[4])
 if g.on_screen(point,100):sigil(g.hud,g.screen(point,1.95),clampf(10.*g.zoom,7.,15.))
 var id=Library.id_from_order(g.intent)
 if id=="" or not over_field or g.chatting or g.desk.page!="" or g.results_tab>=0:return
 var p=g.at(g.mouse)
 var color=Red if target_reason(g,u,p)!="" else Library.COLORS[Library.index(id)]
 var cursor=g.screen(p)
 g.hud.draw_arc(cursor,12.,0,TAU,28,color,1.4,true)
 g.hud.draw_line(cursor-Vector2(5,0),cursor+Vector2(5,0),color,1.5,true)
 g.hud.draw_line(cursor-Vector2(0,5),cursor+Vector2(0,5),color,1.5,true)
