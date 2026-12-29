extends RefCounted
const WorkerBoard=preload("res://worker_board.gd")
const FACE=preload("res://ui/OpenSans-Semibold.ttf")
const TITLE=preload("res://ui/LiberationSerif-Bold.ttf")
const INK=Color("0c1922fa")
const GOLD=Color("ecc883")
const TEXT=Color("eef4f5")
const DIM=Color("a1b7c2")
const RED=Color("ff806d")
const GREEN=Color("88e2b9")
const LINE=Color("38515b")
const TINT={"attack":Color("ff9170"),"defend":Color("67ceff"),"help":Color("ffd471")}
const JOB={"attack":"Attack here","defend":"Defend here","help":"Need help"}
var page=""
var channel=false
var chart=1
var regions=[]
var objective_area=Rect2()
var g
var cue=preload("res://field_sound.gd").new()
var latest=-1
var worker_source=null
var worker_seat=-1
var worker_groups=[]
var worker_cursor={}

func _init(game):g=game
func reset():
 g.ui.visible=true
 page=""
 channel=false
 latest=-1
 regions.clear()
 objective_area=Rect2()
 worker_source=null
 worker_seat=-1
 worker_groups.clear()
 worker_cursor.clear()
 cue.reset()

func receive(packet,previous):
 if page=="workers" and (packet.get("dead",false) or packet.get("report",[])):
  worker_source=null
  worker_groups.clear()
 if packet.get("report",[]) and not previous.get("report",[]) and not g.watch.on():
  regions.clear()
  page="results"
  g.ui.visible=false
  chart=1
  g.showing_menu=false
  g.dragging=false
  g.minimoving=false
  g.pan=false
  cue.play(g,"ready")
 elif packet.get("dead",false) and not previous.get("dead",false):
  regions.clear()
  page=""
  g.ui.visible=true
 if packet.get("strikes",[]).size()>previous.get("strikes",[]).size():cue.play(g,"alarm")
 elif packet.get("alerts",[])!=previous.get("alerts",[]) and packet.get("alerts",[]):cue.play(g,"danger")
 if not g.session.get("watch",false):
  for a in packet.get("dispatch",[]):
   if a.t<latest-20 or packet.tick-a.t>25 or previous.get("dispatch",[]).has(a):continue
   match a.kind:
    "ping":cue.play(g,"ping")
    "built":cue.play(g,"build")
    "study":cue.play(g,"ready")
    "base","lost":cue.play(g,"danger",null,1.,2.)
    "worker":cue.play(g,"danger")
    "army":cue.play(g,"danger",null,1.,-3.)
 latest=maxi(latest,int(packet.tick))

func jump(a):
 if not a:
  g.deck.flash("No attacks reported yet.")
  return
 g.focus=Vector2(a.x,a.y)
 g.move_camera()

func toggle(mode):
 if mode=="workers" and not workers_available():return
 if mode=="workers" and page!="workers":
  g.set_place("")
  worker_source=null
 page="" if mode==page else mode
 if page!="workers":
  worker_source=null
  worker_groups.clear()
 g.ui.visible=not (g.over() and page!="")
 regions.clear()
 g.dragging=false
 g.minimoving=false
 g.pan=false
 g.pipe_start=0
 g.delete_held=-1.
 if g.deck.tree_open:g.deck.toggle_tree()
 cue.play(g,"order")

func workers_available():
 return not g.watch.on() and not g.over()

func key(e):
 if e.keycode==KEY_B and e.ctrl_pressed and not e.alt_pressed and not e.shift_pressed:
  if workers_available():toggle("workers")
  return true
 if e.keycode==KEY_ESCAPE and page:
  toggle(page)
  return true
 if e.keycode==KEY_F3 and (g.state.win==-1 and not g.watch.on() or g.state.has("report")):
  toggle("results" if g.state.win!=-1 else "teams")
  return true
 if e.keycode==KEY_F1 and not g.over():
  toggle("help")
  return true
 if page=="workers":
  if not e.ctrl_pressed and not e.alt_pressed:
   for code in [e.physical_keycode,e.keycode]:
    if code>=KEY_0 and code<=KEY_9:
     choose_workers(posmod(code-KEY_1,10),e.shift_pressed)
     break
  return true
 if page:return true
 if e.keycode==KEY_F6 and not g.deck.tree_open:
  g.deck.toggle_scores()
  return true
 if e.keycode==KEY_F4 and not g.over() and not g.watch.on():
  jump(g.state.get("lastAttack"))
  return true
 return false

func send(text):
 g.send({"op":"command","data":{"kind":"chat","what":text,"ids":[],"x":0,"y":0,"target":0}})

func mouse(e):
 if not e.pressed:return page!=""
 var left=e.button_index==MOUSE_BUTTON_LEFT
 if not page and g.state.has("playerScores") and (left or e.button_index==MOUSE_BUTTON_RIGHT):
  var panel=g.deck.score_area()
  if panel.has_point(e.position):
   if left and e.position.y<panel.position.y+g.deck.SCORE_HEADER:g.deck.toggle_scores()
   return true
 if not page and e.alt_pressed and not g.over() and not g.watch.on() and (left or e.button_index==MOUSE_BUTTON_RIGHT):
  var p
  if g.deck.on_map(e.position):p=g.mini_click(e.position)
  elif e.position.y>=32 and e.position.y<g.size.y-g.panel_y:p=g.at(e.position)
  else:return false
  p=p.clamp(Vector2.ZERO,Vector2.ONE*(g.vis.mapn-.01))
  send("/ping %s %d %d"%["help" if e.shift_pressed else "attack" if left else "defend",floori(p.x),floori(p.y)])
  return true
 if left and (page or not (g.attack or g.place or g.intent or g.choosing_rally)):
  for item in regions:
   if not item[0].has_point(e.position):continue
   var action=item[1]
   match action[0]:
    "page":toggle(action[1])
    "worker_select":choose_workers(int(action[1]),false)
    "worker_locate":choose_workers(int(action[1]),true)
    "details":g.show_results(0)
    "chart":chart=action[1]
    "jump":jump(action[1])
    "objective":g.visit_objective()
    "give":
     send("/give %d %d %d"%[action[1],action[2],500 if e.shift_pressed else 100])
     cue.play(g,"order")
   return true
 return page!=""

func label(text,x,y,w,color=TEXT,font_size=14,font=FACE):
 g.hud.draw_string(font,Vector2(x,y),str(text),HORIZONTAL_ALIGNMENT_LEFT,w,font_size,color)

func button(r,text,action,active=false,font_size=13):
 regions.append([r,action])
 var hot=r.has_point(g.mouse)
 g.hud.draw_rect(r,Color("314d56") if hot or active else Color("172d38fa"))
 g.hud.draw_rect(r,GOLD if hot or active else LINE,false,1.)
 g.hud.draw_string(FACE,Vector2(r.position.x,r.get_center().y+5),text,HORIZONTAL_ALIGNMENT_CENTER,r.size.x,font_size,GOLD if hot or active else TEXT)

func race_percent(seat):
 if not g.state.has("prosperity") or seat<0 or seat>=g.session.allies.size():return 0
 var key=g.session.allies[seat]
 for side in g.state.prosperity.sides:
  if side.key==key:return int(side.percent)
 return 0

func secondary_clock():
 var limit=int(g.session.get("secondaryLimit",0))
 if limit<=0:return ""
 var left=ceili(maxf(0,limit-g.state.tick)/10.)
 return "%02d:%02d"%[left/60,left%60]

func objective():
 var clock=secondary_clock()
 if clock:
  match g.session.get("victory","conquest"):
   "hq":return "HQ · deadline "+clock
   "prosperity":return "Race %d%% · lead %d%% · %s"%[race_percent(int(g.session.seat)),int(g.state.get("prosperity",{}).get("leaderPercent",0)),clock]
   _:return "Conquest %d · %s left"%[int(g.state.producers),clock]
 match g.session.get("victory","conquest"):
  "regicide":return "Protect command tank  ·  Ctrl+H"
  "hill":return "King of the Hill  ·  Ctrl+H"
  "wonder":return "Wonder Race  ·  Ctrl+H"
  "defend":return "Defend the Wonder  ·  Ctrl+H"
  "hq":return "Protect HQ or town center"
  "prosperity":return "Race %d%%  ·  lead %d%%"%[race_percent(int(g.session.seat)),int(g.state.get("prosperity",{}).get("leaderPercent",0))]
  "time":
   var left=ceili(maxf(0,g.session.limit-g.state.tick)/10.)
   return "Investment  ·  %02d:%02d left"%[left/60,left%60]
 return "Conquest  ·  %d producer%s"%[int(g.state.producers),"" if g.state.producers==1 else "s"]

func victory_help():
 var key=g.session.get("victory","conquest")
 if key in g.OBJECTIVE_MODES:return g.MODE_INFO[g.OBJECTIVE_MODES[key]]
 if int(g.session.get("secondaryLimit",0))>0:
  var goal={"hq":"Protect HQ or town center","prosperity":"Earn the race goal first"}.get(key,"Keep a unit producer")
  return goal+". Deadline: allied standing assets, not supplies; lowest active seat wins ties."
 match key:
  "prosperity":return "Earn income per starting team seat. Gifts, swaps, relief and starting stock don’t count. Last side can also win."
  "time":return "Allies pool unit and building costs. Unspent reserves don’t count. Lowest active seat breaks ties."
  "hq":return "Keep a headquarters or a finished town center standing."
 return "Protect your last finished unit producer. If HQ falls, press H to find a surviving producer."

func relation(i):
 if i==int(g.session.seat):return "You"
 return "Ally" if g.friendly(i) else "Enemy"

# Between elimination and the final result only public objectives can be visited.
func draw_remaining_objective(banner):
 var r=Rect2(banner.position+Vector2(200,13),Vector2(banner.size.x-402,31))
 if g.state.has("hill"):
  button(r,g.hill_status(g.state.hill),["objective"],false,14)
 elif g.state.has("wonder"):
  if g.state.wonder.sites:button(r,g.wonder_status(),["objective"],false,14)
  else:label("No active Wonder",r.position.x,r.position.y+21,r.size.x,DIM)
 elif g.session.get("victory") in ["time","prosperity"] or int(g.session.get("secondaryLimit",0))>0:
  label(objective(),r.position.x,r.position.y+21,r.size.x,GOLD)

const ALERT_TOP=79
const ALERT_STEP=31
const ALERT_ROWS=4

func alert_area():
 if page or g.over() or g.showing_menu or g.deck.tree_open:return Rect2()
 var count=mini(ALERT_ROWS,g.state.get("dispatch",[]).size())
 return Rect2(g.size.x-299,ALERT_TOP,287,count*ALERT_STEP)

func draw():
 regions.clear()
 if g.showing_menu or g.deck.tree_open:return
 if page:
  panel()
  return
 if g.over():
  var banner=g.result_rect()
  var shortcut=Rect2(g.size.x-146,44,132,29)
  if shortcut.intersects(banner):shortcut.position.y=banner.end.y+6
  if g.state.has("report"):button(shortcut,"F3   Statistics",["page","results"])
  elif not g.watch.on():
   if g.state.win==-1:draw_remaining_objective(banner)
   button(shortcut,"F3   Players",["page","teams"])
  return
 # The public countdown moves below placement hints on narrow screens.
 if g.state.has("hill") or g.state.has("wonder"):regions.append([objective_area,["objective"]])
 if g.watch.on():return
 var x=g.size.x-299
 g.box(x,40,287,31,INK)
 if g.state.has("commandFocus") or g.state.has("hill") or g.state.has("wonder"):
  button(Rect2(x+4,43,199,25),objective(),["objective"],false,12)
 else:label(objective(),x+10,61,198,GOLD,12)
 button(Rect2(x+207,43,36,25),"F1",["page","help"])
 button(Rect2(x+247,43,36,25),"F3",["page","teams"])
 var y=ALERT_TOP
 var events=g.state.get("dispatch",[])
 for j in range(events.size()-1,-1,-1):
  var a=events[j]
  var ping=a.kind=="ping"
  var color=TINT[a.k] if ping else GREEN if a.kind in ["built","study"] else RED
  var unit=g.db.types[a.k].name if not ping else ""
  var text=""
  match a.kind:
   "ping":text=JOB[a.k]+"  ·  "+g.session.players[int(a.from)].name
   "base":text=unit+" under attack"
   "lost":text="Pipeline severed" if a.k=="pipe" else unit+" destroyed"
   "worker":text="Workers under attack"
   "army":text="Troops under attack"
   _:text=unit+" complete"
  var age=maxf(0.,g.state.tick-a.t)
  if color!=GREEN and age<80:
   var pos=Vector2(a.x,a.y)
   var m=g.deck.map_point(pos)
   var phase=fmod(age/14.,1.)
   g.hud.draw_circle(m,3.,color)
   g.hud.draw_arc(m,4.+8.*phase,0,TAU,24,Color(color,1.-phase),2.,true)
   if ping:
    var f=g.screen(pos)
    if f.y>80 and f.y<g.size.y-g.panel_y-36:
     g.hud.draw_arc(f,14.+24.*phase,0,TAU,36,color,2.,true)
     g.box(f.x-58,f.y-53,116,22,INK)
     label(JOB[a.k],f.x-44,f.y-37,95,color,13)
  if y>=ALERT_TOP+ALERT_ROWS*ALERT_STEP:continue
  var r=Rect2(x,y,287,28)
  regions.append([r,["jump",a]])
  g.hud.draw_rect(r,Color("29424cf8") if r.has_point(g.mouse) else INK)
  g.box(x,y,3,28,color)
  label(text,x+10,y+19,241,color,13)
  label("%ds"%int(age/10.),x+257,y+19,30,DIM,12)
  y+=ALERT_STEP

# Keep a cached summary only for this snapshot's dictionary. A click
# classifies fresh authoritative rows again, so a delayed draw never selects
# an old assignment, an enemy, or a worker that has left the map.
func current_workers():
 if not is_same(worker_source,g.units) or worker_seat!=int(g.session.seat):
  worker_source=g.units
  worker_seat=int(g.session.seat)
  worker_groups=WorkerBoard.collect(g.units,worker_seat)
 return worker_groups

func choose_workers(category,locate):
 if page!="workers" or not workers_available():return
 if category<0 or category>WorkerBoard.ALL:return
 var rows=WorkerBoard.collect(g.units,int(g.session.seat))[category]
 if not rows:
  worker_source=null
  return
 if locate:
  var id=g.deck.choose_next(rows,worker_cursor.get(category,0))
  worker_cursor[category]=id
  toggle("workers")
  g.deck.focus_id(id)
 else:
  toggle("workers")
  g.set_place("")
  g.selected=rows.map(func(u):return int(u[0]))
  g.refresh()

func worker_panel():
 if not workers_available():
  page=""
  worker_source=null
  worker_groups.clear()
  return
 var groups=current_workers()
 var w=minf(874.,g.size.x-32.)
 var height=356.
 var x=floorf((g.size.x-w)*.5)
 var y=floorf((g.size.y-height)*.5)
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(x,y,w,height,INK)
 g.hud.draw_rect(Rect2(x,y,w,height),LINE,false,1.)
 g.box(x,y,w,2,GOLD)
 x+=18
 w-=36
 label("Workforce",x,y+37,230,GOLD,27,TITLE)
 label("%d workers on the map"%groups[WorkerBoard.ALL].size(),x+220,y+33,w-350,TEXT,16)
 button(Rect2(x+w-120,y+12,120,28),"Close Esc",["page","workers"])
 label("Select a group with 1–0; Shift+number or Locate cycles one worker.",x,y+63,w,TEXT,14)
 label("Assignments include travel to a resource. Transported workers are not on the map.",x,y+85,w,DIM,13)
 var col=(w-12.)/2.
 for i in WorkerBoard.LABELS.size():
  var xx=x+(i%2)*(col+12.)
  var yy=y+99+floori(i/2.)*42
  g.box(xx,yy,col,37,Color("172c37") if i<6 else Color("10222c"))
  label("%d  %s"%[(i+1)%10,WorkerBoard.LABELS[i]],xx+8,yy+24,col-204,TEXT,14)
  var count=groups[i].size()
  label(str(count),xx+col-199,yy+24,41,GOLD if count else DIM,15)
  if count:
   button(Rect2(xx+col-151,yy+5,68,27),"Select",["worker_select",i])
   button(Rect2(xx+col-78,yy+5,71,27),"Locate",["worker_locate",i])
  else:label("—",xx+col-137,yy+24,113,DIM)
 if groups[WorkerBoard.ALL]:
  button(Rect2(x,y+318,155,26),"Select all field workers",["worker_select",WorkerBoard.ALL],false,12)
 label("Local view only • Ctrl+B or Esc closes",x+172,y+336,w-172,DIM,13)

func panel():
 if page=="workers":
  worker_panel()
  return
 var report=page=="results"
 var n=g.session.players.size()
 var w=940
 var height=435 if page=="help" else (267 if report else 154)+n*24
 var x=floorf((g.size.x-w)*.5)
 var y=floorf((g.size.y-height)*.5)
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(x,y,w,height,INK)
 g.hud.draw_rect(Rect2(x,y,w,height),LINE,false,1.)
 g.box(x,y,w,2,GOLD)
 x+=22
 label({"teams":"Commanders","help":"Field manual","results":g.result_title() if not g.watch.on() else "After action"}[page],x,y+36,215,GOLD,26,TITLE)
 var sec=int(g.state.tick/10)
 var title="%02d:%02d   /   "%[sec/60,sec%60]
 var title_size=15
 if report:
  title+=g.result_objective()+"   /   "
  var winner=int(g.state.win)
  if winner<0:title+="Draw"
  else:
   var team=g.session.allies.count(g.session.allies[winner])>1
   var ending=" and allies win" if team else " wins"
   var name=g.session.players[winner].name
   if FACE.get_string_size(title+name+ending,HORIZONTAL_ALIGNMENT_LEFT,-1,title_size).x>510:
    name=g.objective_name(winner)
    title_size=13
   title+=name+ending
 else:title+=objective()
 label(title,x+223,y+33,510,TEXT,title_size)
 button(Rect2(x+771,y+12,125,29),"Close   Esc",["page",page])
 if page=="help":
  help(x,y+61)
  return
 var cols=[201,305,373,443,513,588,660,739,822]
 var heads=["Commander","Outcome","Kills","Lost","Sites","Damage","Peak","Earned","Spent","ICBM / ABM"] if report else ["Commander","Side","Status","Population","Race progress" if g.state.has("prosperity") else "Producers","Send supplies to an ally"]
 var offsets=[0]+cols if report else [0,201,295,387,490,581]
 for j in heads.size():label(heads[j],x+offsets[j],y+68,142,DIM,12)
 var rows=g.state.get("statusRows",[])
 for i in n:
  var p=g.session.players[i]
  var sy=y+79+i*24
  var tint=g.vis.palette[i].lightened(.25)
  g.box(x,sy,896,23,Color("172c37") if i%2==0 else Color("10222c"))
  g.box(x,sy,4,23,tint)
  label(p.name,x+10,sy+17,156,tint,14)
  if p.get("team",0):label("T%d"%p.team,x+168,sy+17,32,DIM,12)
  if report:
   var r=g.state.report[i]
   var result={"lost the command tank":"Tank lost","lost the headquarters":"HQ lost","was outscored at the time limit":"Outscored","lost the time-limit tiebreak":"Lost tie","removed from power":"Deposed","Lost production":"Base lost","resigned":"Resigned"}
   var outcome="Won" if g.state.win>=0 and g.session.allies[i]==g.session.allies[int(g.state.win)] else "Draw" if g.state.win==-2 else result.get(r.reason,"Defeated")
   var fields=[outcome,r.kills,r.lost,r.buildings,r.damage,r.peak,r.income,r.spent,"%d / %d"%[r.launches,r.intercepts]]
   for j in cols.size():label(fields[j],x+cols[j],sy+17,cols[j+1]-cols[j]-4 if j+1<cols.size() else 72,TEXT,12)
  elif i<rows.size():
   var row=rows[i]
   label(relation(i),x+201,sy+17,92,RED if not g.friendly(i) else GREEN,13)
   label("Out" if row[0] else "Active",x+295,sy+17,85,DIM if row[0] else TEXT,13)
   if row.size()>1:
    label("%d / %d"%[row[1],row[2]],x+387,sy+17,99,TEXT,13)
    if not g.state.has("prosperity"):label(row[3],x+490,sy+17,74,TEXT,13)
    if i!=int(g.session.seat) and not row[0] and not g.over() and not g.watch.on():
     for j in 5:button(Rect2(x+581+j*63,sy+1,61,21),g.db.res[j],["give",i,j])
   if g.state.has("prosperity"):label("%d%%"%race_percent(i),x+490,sy+17,86,GOLD if not row[0] else DIM,13)
 var bottom=y+79+24*n
 if report:
  graph(x,bottom)
 else:
  var hint=g.state.get("note","")
  if not hint and g.state.has("prosperity"):
   var key=g.session.allies[int(g.session.seat)]
   for side in g.state.prosperity.sides:
    if side.key==key:
     hint="Your side earned %d / %d points. Lead %d%%. Select allies' supplies to transfer them; transfers do not count."%[floori(side.earned),int(side.goal),int(g.state.prosperity.leaderPercent)]
     break
  label(hint if hint else "Send 100 with a click or 500 with Shift-click.    •    Enter for all chat   /   Shift+Enter for allies",x,bottom+26,882,GOLD)
  label("Alt + left click   Attack     /     Alt + right click   Defend     /     Alt + Shift + click   Help     /     F4   Latest attack",x,bottom+52,885,TEXT)

func graph(x,y):
 if g.state.has("results"):button(Rect2(x+730,y+12,166,25),"Full results   Tab",["details"])
 button(Rect2(x,y+12,106,25),"Economy",["chart",1],chart==1)
 button(Rect2(x+112,y+12,95,25),"Army",["chart",2],chart==2)
 label("Standing value   /   Sites destroyed   /   ICBM launches and interceptions",x+222,y+30,500,DIM,13)
 var data=g.state.timeline
 var peak=1.
 for a in data:
  for i in g.session.players.size():peak=maxf(peak,a[i+1][chart-1])
 peak=ceilf(peak)
 label(int(peak),x,y+59,68,DIM,12)
 label("0",x,y+151,68,DIM,12)
 for j in 3:g.box(x+66,y+54+46*j,830,1,LINE)
 for i in g.session.players.size():
  var points=PackedVector2Array()
  for a in data:points.append(Vector2(x+66+830.*a[0]/maxf(1.,g.state.tick),y+146-92.*a[i+1][chart-1]/peak))
  if points.size()>1:g.hud.draw_polyline(points,g.vis.palette[i].lightened(.22),2.,true)
 label("Lost counts combat casualties. Earned includes gathering, taxes and trade. Spent covers production, sites and research.",x,y+173,898,DIM,12)

func help(x,y):
 var lines=[
  ["COMMAND","Right-click to move, gather or attack. X then click to attack-move. Shift queues orders."],
  ["FIND","H HQ • I idle worker • Shift+I all idle • Ctrl+I blocked • Ctrl+B workforce • F7 hero."],
  ["GROUPS","Ctrl + number saves a group. Tap the number twice to center. G selects your army."],
  ["ECONOMY","Assign workers to food, timber and steel. Houses add population and taxes. One farmer per field."],
  ["OIL & TRADE","Drag pipes from pump to refinery. Link markets with roads and send a truck to the other market."],
  ["PRODUCTION","Shift-click trains five. Click a queue entry to refund. Leave room for units to exit. F2 research. F5 nation. F8 projects; Shift+F8 waiting; Ctrl+F8 idle facilities."],
  ["AIR","Select the airfield to launch planes. Give a destination. Aircraft return for fuel and ammunition."],
  ["DEFENSE","Pair anti-air with armor. Two of your SAM batteries within 12 tiles of impact intercept a nuke."],
  ["ALERTS","Click a report to jump there. F4 returns to the latest attack. F3 shows players and resource gifts."],
  ["ALLIES","Shift+Enter for team chat. Alt-click to attack, Alt-right-click to defend, Alt-Shift-click for help."],
  ["VICTORY",victory_help()]]
 for j in lines.size():
  var ly=y+j*33
  g.box(x,ly,896,1,LINE)
  label(lines[j][0],x,ly+22,139,GOLD,13)
  label(lines[j][1],x+143,ly+22,752,TEXT,14)
