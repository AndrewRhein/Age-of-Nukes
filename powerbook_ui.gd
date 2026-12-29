extends RefCounted
# Original local power art: geometric gem/arc motifs, no imported spell art.
const GOLD=Color("ecc883")
const TEXT=Color("eef4f5")
const DIM=Color("a1b7c2")
const LINE=Color("38515b")
const INK=Color("0c1922fa")
const COLORS={"harvest":Color("8ee3a5"),"mason":Color("e4bb76"),"renewal":Color("b7b6ff")}
const KEYS=["harvest","mason","renewal"]
const NAMES={"harvest":"Harvest Blessing","mason":"Mason’s Circle","renewal":"Ward of Renewal"}
const EFFECTS={"harvest":"Own workers: +25% Food, Timber and Steel extraction rate. Cargo unchanged.","mason":"Own workers: +50% ordinary civilian construction; not stacked with Workday.","renewal":"Restore 25% max health to up to six most injured, non-defending own workers."}
const TIMES={"harvest":"30s active  ·  90s cooldown","mason":"20s active  ·  100s cooldown","renewal":"Instant  ·  120s cooldown"}

static func available(g):
 return g.page=="game" and not g.watch.on() and not g.over() and not g.state.get("dead",false) and g.state.get("powerbook") is Dictionary

static func strip_rect(g):
 return Rect2(g.size.x-299,75,287,30)

static func layout(g):
 var w=minf(810.,g.size.x-30.)
 var h=398.
 var p=Rect2(Vector2(floorf((g.size.x-w)*.5),floorf((g.size.y-h)*.5)),Vector2(w,h))
 return p

static func seconds(ticks):return ceili(float(ticks)/10.)

static func panel(desk):
 var g=desk.g
 var data=g.state.powerbook
 var p=layout(g)
 var x=p.position.x+18.
 var y=p.position.y
 var w=p.size.x-36.
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(p.position.x,y,p.size.x,p.size.y,INK)
 g.hud.draw_rect(p,LINE,false,1.)
 g.box(p.position.x,y,p.size.x,3,GOLD)
 desk.label("POWERBOOK  /  Influence",x,y+32,w-140,GOLD,24,desk.TITLE)
 desk.button(Rect2(p.end.x-133.,y+12.,115.,29.),"Close  Esc",["page","powerbook"])
 desk.label("%d available  •  %d / %d points earned"%[data.points,data.earned,data.max],x,y+58,w,GOLD,15)
 var progress_text="%s / %s raw worker supplies delivered toward next point"%[str(data.raw),str(data.next)] if data.next else "All Influence milestones reached"
 desk.label(progress_text,x,y+80,w,DIM,13)
 g.box(x,y+87,w,5,Color("233844"))
 g.box(x,y+87,w*clampf(float(data.progress),0.,1.),5,GOLD)
 desk.label("Earn from genuine Food, Timber and Steel worker deliveries. Unlock once; cast on cooldown.",x,y+110,w,DIM,13)
 for i in KEYS.size():
  var key=KEYS[i]
  var d=data.powers[key]
  var bx=x+(24. if i else 0.)
  var yy=y+122.+i*80.
  var bw=w-(24. if i else 0.)
  g.box(bx,yy,bw,75,Color("152b35"))
  if i:
   g.hud.draw_line(Vector2(x+10.,yy-6.),Vector2(x+10.,yy+22.),LINE,2.)
   g.hud.draw_line(Vector2(x+10.,yy+22.),Vector2(bx,yy+22.),LINE,2.)
  var color=COLORS[key]
  var orb=Vector2(bx+20.,yy+22.)
  g.hud.draw_circle(orb,12.,Color(color,.18))
  g.hud.draw_arc(orb,10.,0.,TAU,32,color,1.5,true)
  g.hud.draw_colored_polygon(PackedVector2Array([orb+Vector2(0,-6),orb+Vector2(4,0),orb+Vector2(0,6),orb+Vector2(-4,0)]),color)
  desk.label(NAMES[key],bx+39.,yy+18.,bw-186.,color,15)
  desk.label(EFFECTS[key],bx+39.,yy+35.,bw-46.,TEXT,12)
  desk.label(TIMES[key]+("  ·  Requires Harvest Blessing" if i else ""),bx+39.,yy+51.,bw-46.,DIM,12)
  var active=d.get("active",0)
  var unlocked=d.unlocked
  var blocked=str(d.castBlocked if unlocked else d.unlockBlocked)
  var text="Cast" if unlocked else "Unlock  %d ◆"%d.cost
  var rect=Rect2(bx+bw-132.,yy+3.,125.,27.)
  if active>0:blocked="Active: %ds"%seconds(active)
  elif unlocked and d.remaining>0:blocked="Ready in %ds"%seconds(d.remaining)
  if blocked.is_empty():desk.button(rect,text,["powerbook",key,"cast" if unlocked else "unlock"],true,13)
  else:
   g.hud.draw_rect(rect,Color("233742"))
   g.hud.draw_rect(rect,LINE,false,1.)
   g.hud.draw_string(desk.FACE,Vector2(rect.position.x,rect.get_center().y+5),text,HORIZONTAL_ALIGNMENT_CENTER,rect.size.x,13,DIM)
  desk.label(("Unlocked  •  " if unlocked else "Locked  •  ")+(blocked if blocked else "Ready"),bx+39.,yy+67.,bw-46.,GOLD if blocked.is_empty() or active>0 else DIM,12)
 desk.label("Casting returns to the field. Standard Solo only; no extra supplies or civic credit cost.",x,p.end.y-13.,w,DIM,12)

static func effect(g):
 if not available(g) or g.showing_menu:return
 var event=g.state.powerbook.get("event",{})
 if event.is_empty():return
 var age=float(g.state.tick-int(event.tick))
 if age<0. or age>=24.:return
 var c=COLORS.get(str(event.key),GOLD)
 var t=age/24.
 for marker in event.markers:
  var pos=g.screen(Vector2(float(marker[0]),float(marker[1])))
  if pos.x<0. or pos.x>g.size.x or pos.y<40. or pos.y>g.size.y-g.panel_y:continue
  var fade=1.-t
  g.hud.draw_arc(pos,16.+34.*t,0,TAU,48,Color(c,fade*.9),2.,true)
  g.hud.draw_arc(pos,9.+22.*t,t*TAU,t*TAU+PI*1.5,32,Color(c,fade*.55),1.5,true)
  for j in 8:
   var a=TAU*float(j)/8.+t*.7
   var spark=pos+Vector2(cos(a),sin(a)*.65)*(10.+29.*t)
   g.hud.draw_circle(spark,2.6*fade,Color(c,fade))
