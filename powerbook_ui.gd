extends RefCounted
# Original painted UI atlas; confirmed in-world effects stay separate.
const MagicIcons=preload("res://magic_icons.gd")
# Original local power UI and confirmed textured fantasy effects.
const MagicVFX=preload("res://magic_vfx.gd")
const GOLD=Color("ecc883")
const TEXT=Color("eef4f5")
const DIM=Color("a1b7c2")
const LINE=Color("38515b")
const INK=Color("0c1922fa")
const COLORS={"harvest":Color("8ee3a5"),"mason":Color("e4bb76"),"renewal":Color("b7b6ff"),"workshop":Color("f3a878"),"wayfarer":Color("79d9e5")}
const KEYS=["harvest","mason","renewal"]
const EXPANDED_KEYS=KEYS+["workshop","wayfarer"]
const NAMES={"harvest":"Harvest Blessing","mason":"Mason’s Circle","renewal":"Ward of Renewal","workshop":"Workshop Chorus","wayfarer":"Wayfarer Call"}
const EFFECTS={"harvest":"Own workers: +25% Food, Timber and Steel extraction rate. Cargo unchanged.","mason":"Own workers: +50% ordinary civilian construction; not stacked with Workday.","renewal":"Restore 25% max health to up to six most injured, non-defending own workers.","workshop":"Own worker queues at government halls: +50% training labor; ordinary costs and exits.","wayfarer":"Welcome up to two permanent own workers at regular hall exits; spare population required."}
const TIMES={"harvest":"30s active  ·  90s cooldown","mason":"20s active  ·  100s cooldown","renewal":"Instant  ·  120s cooldown","workshop":"25s active  ·  120s cooldown","wayfarer":"Instant  ·  180s cooldown"}

static func available(g):
 if g.page!="game" or g.over() or g.state.get("dead",false) or not g.state.get("powerbook") is Dictionary:return false
 var data=g.state.powerbook
 if g.watch.on():return not g.watch.clean() and data.get("readOnly",false) and int(data.get("seat",-1))==int(g.session.seat)
 return not data.get("readOnly",false)

static func strip_rect(g):
 return Rect2(g.size.x-636,40,287,30) if g.watch.on() else Rect2(g.size.x-299,75,287,30)

static func layout(g):
 var w=minf(810.,g.size.x-30.)
 var h=522. if g.state.get("powerbook",{}).get("expanded",false) else 398.
 var p=Rect2(Vector2(floorf((g.size.x-w)*.5),floorf((g.size.y-h)*.5)),Vector2(w,h))
 return p

static func seconds(ticks):return ceili(float(ticks)/10.)

static func panel(desk):
 var g=desk.g
 var data=g.state.powerbook
 if data.get("expanded",false):expanded_panel(desk);return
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
 desk.label("God mode • Unlimited Influence • Temporary access" if data.get("unlimited",false) else "%d available  •  %d / %d points earned"%[data.points,data.earned,data.max],x,y+58,w,GOLD,15)
 var progress_text="%s / %s raw worker supplies delivered toward next point"%[str(data.raw),str(data.next)] if data.next else "All Influence milestones reached"
 desk.label(progress_text,x,y+80,w,DIM,13)
 g.box(x,y+87,w,5,Color("233844"))
 g.box(x,y+87,w*clampf(float(data.progress),0.,1.),5,GOLD)
 desk.label("All powers available until God mode ends; normal Influence is preserved." if data.get("unlimited",false) else "Earn from genuine Food, Timber and Steel worker deliveries. Unlock once; cast on cooldown.",x,y+110,w,DIM,13)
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
  var art_dim=not d.unlocked and not str(d.unlockBlocked).is_empty()
  MagicIcons.draw(g.hud,key,Rect2(bx+4.,yy+4.,33.,33.),art_dim)
  desk.label(NAMES[key],bx+39.,yy+18.,bw-186.,color,15)
  desk.label(EFFECTS[key],bx+39.,yy+35.,bw-46.,TEXT,12)
  desk.label((TIMES[key].split("  ·  ")[0]+"  ·  Instant recharge" if data.get("unlimited",false) else TIMES[key])+("  ·  Requires Harvest Blessing" if i and not data.get("unlimited",false) else ""),bx+39.,yy+51.,bw-46.,DIM,12)
  var active=d.get("active",0)
  var unlocked=d.unlocked
  var blocked=str(d.castBlocked if unlocked else d.unlockBlocked)
  var text="Cast" if unlocked else "Unlock  %d ◆"%d.cost
  var rect=Rect2(bx+bw-132.,yy+3.,125.,27.)
  if active>0 and not data.get("unlimited",false):blocked="Active: %ds"%seconds(active)
  elif unlocked and d.remaining>0:blocked="Ready in %ds"%seconds(d.remaining)
  if blocked.is_empty():desk.button(rect,text,["powerbook",key,"cast" if unlocked else "unlock"],true,13)
  else:
   g.hud.draw_rect(rect,Color("233742"))
   g.hud.draw_rect(rect,LINE,false,1.)
   g.hud.draw_string(desk.FACE,Vector2(rect.position.x,rect.get_center().y+5),text,HORIZONTAL_ALIGNMENT_CENTER,rect.size.x,13,DIM)
  desk.label(("Temporary  •  " if data.get("unlimited",false) else "Unlocked  •  " if unlocked else "Locked  •  ")+(blocked if blocked else "Active %ds · Recast"%seconds(active) if active>0 and data.get("unlimited",false) else "Ready"),bx+39.,yy+67.,bw-46.,GOLD if blocked.is_empty() or active>0 else DIM,12)
 desk.label("Casting returns to the field. Standard Solo only; no extra supplies or civic credit cost.",x,p.end.y-13.,w,DIM,12)

static func effect(g):
 if not available(g) or g.showing_menu:return
 var event=g.state.powerbook.get("event",{})
 if event.is_empty() or not event.key in EXPANDED_KEYS:return
 var server_age=float(g.state.tick-int(event.tick))
 if server_age<0. or server_age>=24.:return
 # Sample the existing paused/rewind-aware presentation cursor while
 # clamping to the confirmed snapshot. The actual event lifetime is unchanged.
 var age=clampf(float(g.motion.cursor)-float(event.tick),0.,server_age)
 var size=clampf(82.*float(g.zoom),58.,146.)
 var low=MagicVFX.quality(g)
 for j in mini(event.markers.size(),MagicVFX.MAX_MARKERS):
  var marker=event.markers[j]
  var pos=g.screen(Vector2(float(marker[0]),float(marker[1])))
  if pos.x<0. or pos.x>g.size.x or pos.y<40. or pos.y>g.size.y-g.panel_y:continue
  MagicVFX.burst(g.hud,pos,size,str(event.key),age/24.,low,int(event.tick)+j*137)

# The two branch columns retain the dependency path at 1024 x 600.
# Every effect, lock, cost and timer remains visible without scrolling.
const DETAIL_LINES={
 "harvest":["+25% raw Food, Timber and Steel extraction.","Own workers only; cargo unchanged."],
 "mason":["+50% ordinary civilian construction labor.","Uses max with Workday, never multiplies."],
 "renewal":["Restore 25% max health to up to 6 injured","non-defending own civilian workers."],
 "workshop":["+50% worker training labor at own halls.","Paid queue, costs, cap and exits unchanged."],
 "wayfarer":["Welcome up to 2 permanent own workers.","Needs free population and legal hall exits."]
}
static func expanded_panel(desk):
 var g=desk.g
 var data=g.state.powerbook
 var p=layout(g)
 var x=p.position.x+18.
 var y=p.position.y
 var w=p.size.x-36.
 var cw=(w-16.)*.5
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(p.position.x,y,p.size.x,p.size.y,INK)
 g.hud.draw_rect(p,LINE,false,1.)
 g.box(p.position.x,y,p.size.x,3,GOLD)
 desk.label("POWERBOOK  /  Influence",x,y+29,w-135,GOLD,24,desk.TITLE)
 desk.button(Rect2(p.end.x-133.,y+9.,115.,28.),"Close  Esc",["page","powerbook"])
 desk.label("God mode • Unlimited Influence • Temporary access" if data.get("unlimited",false) else "%d available  •  %d / %d points earned%s"%[data.points,data.earned,data.max,"  •  Observing AI" if data.get("readOnly",false) else ""],x,y+53,w,GOLD,15)
 var progress_text="%s / %s raw worker supplies delivered"%[str(data.raw),str(data.next)] if data.next else "All Influence milestones reached"
 desk.label(progress_text,x,y+72,w,DIM,13)
 g.box(x,y+79,w,5,Color("233844"))
 g.box(x,y+79,w*clampf(float(data.progress),0.,1.),5,GOLD)
 desk.label("Temporary access • Instant recharge • Normal Influence preserved." if data.get("unlimited",false) else "Earn from genuine raw worker cargo • Permanent unlocks • Free casts on game-time cooldowns.",x,y+104,w,DIM,12)
 # Center root; then split into city-building and civilian welfare paths.
 var half=x+w*.5
 var left=x+cw*.5
 var right=x+cw+16.+cw*.5
 g.hud.draw_line(Vector2(half,y+224),Vector2(half,y+234),LINE,2.)
 g.hud.draw_line(Vector2(left,y+234),Vector2(right,y+234),LINE,2.)
 for cx in [left,right]:
  g.hud.draw_line(Vector2(cx,y+234),Vector2(cx,y+246),LINE,2.)
  g.hud.draw_line(Vector2(cx,y+355),Vector2(cx,y+370),LINE,2.)
 expanded_card(desk,"harvest",Rect2(half-cw*.5,y+115,cw,109),1)
 expanded_card(desk,"mason",Rect2(x,y+246,cw,109),2)
 expanded_card(desk,"renewal",Rect2(x+cw+16.,y+246,cw,109),2)
 expanded_card(desk,"workshop",Rect2(x,y+370,cw,109),3)
 expanded_card(desk,"wayfarer",Rect2(x+cw+16.,y+370,cw,109),3)
 desk.label("Read-only Watch • AI uses the same earned points and cooldowns." if data.get("readOnly",false) else "Casting returns to the field. Standard local expansion; separate from personal Invoker Faith.",x,p.end.y-14.,w,DIM,12)

static func expanded_card(desk,key,rect,tier):
 var g=desk.g
 var data=g.state.powerbook
 var d=data.powers.get(key,{})
 if d.is_empty():return
 var x=rect.position.x
 var y=rect.position.y
 var w=rect.size.x
 var color=COLORS[key]
 g.box(x,y,w,rect.size.y,Color("152b35"))
 g.hud.draw_rect(rect,LINE,false,1.)
 g.box(x,y,3,rect.size.y,color)
 MagicIcons.draw(g.hud,key,Rect2(x+7.,y+3.,28.,28.),not d.unlocked and not str(d.unlockBlocked).is_empty())
 desk.label("T%d  •  %s"%[tier,NAMES[key]],x+39,y+18,w-144,color,14)
 var unlocked=d.unlocked
 var active=d.get("active",0)
 var blocked=str(d.castBlocked if unlocked else d.unlockBlocked)
 var text="Cast" if unlocked else "Unlock %d ◆"%d.cost
 var btn=Rect2(rect.end.x-98.,y+4.,92.,26.)
 if active>0 and not data.get("unlimited",false):blocked="Active: %ds"%seconds(active)
 elif unlocked and d.remaining>0:blocked="Ready in %ds"%seconds(d.remaining)
 if blocked.is_empty() and not data.get("readOnly",false):desk.button(btn,text,["powerbook",key,"cast" if unlocked else "unlock"],true,12)
 else:
  g.hud.draw_rect(btn,Color("233742"))
  g.hud.draw_rect(btn,LINE,false,1.)
  g.hud.draw_string(desk.FACE,Vector2(btn.position.x,btn.get_center().y+4),text,HORIZONTAL_ALIGNMENT_CENTER,btn.size.x,12,DIM)
 desk.label(DETAIL_LINES[key][0],x+10,y+39,w-20,TEXT,12)
 desk.label(DETAIL_LINES[key][1],x+10,y+54,w-20,TEXT,12)
 desk.label(TIMES[key].split("  ·  ")[0]+"  ·  Instant recharge" if data.get("unlimited",false) else TIMES[key],x+10,y+70,w-20,DIM,12)
 var need=str(d.need) if d.need!=null else ""
 desk.label("Requires "+NAMES[need] if not need.is_empty() else "Root of both branches",x+10,y+85,w-20,DIM,12)
 desk.label(("Temporary  •  " if data.get("unlimited",false) else "Unlocked  •  " if unlocked else "Locked  •  ")+(blocked if not blocked.is_empty() else "Active %ds · Recast"%seconds(active) if active>0 and data.get("unlimited",false) else "Ready"),x+10,y+101,w-20,GOLD if blocked.is_empty() or active>0 else DIM,12)
