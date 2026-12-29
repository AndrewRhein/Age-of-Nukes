extends RefCounted
const MagicVFX=preload("res://magic_vfx.gd")
# A small decorative shimmer around a confirmed active civilian Workday.
# It is local to the owner, not the mentoring area, a range indicator,
# an inferred activation, or a reveal of someone else's private ability.
static func active_id(state,session,units,visibility)->int:
 if state.is_empty() or session.get("watch",false) or state.get("dead",false) or int(state.get("win",-1))!=-1:return 0
 var hero=state.get("hero",{})
 var day=hero.get("workday",{})
 if hero.get("status","")!="field" or not day.get("active",false) or int(day.get("remaining",0))<=0:return 0
 var id=int(hero.get("focus",0))
 var u=units.get(id,[])
 if u.size()<10 or u[1]!="president" or int(u[2])!=int(session.get("seat",-1)) or float(u[7])<=0. or float(u[9])>0.:return 0
 if visibility==null or visibility.is_empty():return 0
 var x=int(u[3])
 var y=int(u[4])
 if x<0 or y<0 or x>=visibility.get_width() or y>=visibility.get_height() or visibility.get_pixel(x,y).r<.9:return 0
 return id

static func draw(g):
 if g.vis==null or not g.state.get("hero",{}).get("workday",{}).get("active",false):return
 var id=active_id(g.state,g.session,g.units,g.vis.visibility)
 if not id or not g.vis.objs.has(id):return
 var u=g.units[id]
 if not g.on_screen(Vector2(u[3],u[4]),30.):return
 var center:Vector2=g.band(u)[0]
 var zoom=clampf(g.zoom,.65,2.8)
 # Clock is the game's existing pausable presentation clock. Never
 # accrue or replay local particles as a match rewinds or resumes.
 MagicVFX.aura(g.hud,center,clampf(54.*zoom,36.,118.),g.visual_clock,MagicVFX.quality(g))
