extends RefCounted
# A match between computer players, seen from outside. The viewer sees the
# whole map, follows one player at a time (whose supplies, queues and orders
# the panels show) and can hand the camera to the match itself.
const GOLD=Color("efcf91")
const IVORY=Color("f4ecda")
const DIM=Color("7d8a8d")
const SPEEDS=[1,2,4,8]
const W=330.
const ROW=22.
const VIEW_SLOTS=4
const VIEW_ROW=27.
# Tiles per side of a square of the map that counts as one place to look at.
const PATCH=12.
const FINAL_TICKS=300 # Last 30 game seconds of a winning hold or project.
const CITY_VISIT=12.
var g
var h
var action=true
var shown=true
# Local spectator presentation only. Never sent to the match engine.
var cinematic=false
# Four match-local camera bookmarks; no engine commands, saves or player IDs.
var views={}
var heat={}
var goal=null
var dwell=0.
var look=0.
# Seconds since anything happened where the camera is, after a fight.
var calm=0.
var fighting=false
# The match step the last shots were counted in, and the wall clock.
var seen=0.
var clock=0

func _init(game):
 g=game
 h=g.hud
func reset():
 action=true
 shown=true
 cinematic=false
 views.clear()
 heat.clear()
 goal=null
 dwell=0.
 look=0.
 calm=0.
 fighting=false
 seen=0.
 clock=Time.get_ticks_msec()
func on():return g.session.get("watch",false)
func clean():return cinematic and on() and g.state and g.state.win==-1
func toggle_cinematic():
 if not on() or not g.state or g.state.win!=-1:return
 cinematic=not cinematic
 if cinematic:
  # Clean footage cannot accidentally inspect a unit or leave a selection
  # ring on the field. Camera mode and the local clock are unchanged.
  g.selected=[]
  g.survey=0
  if g.has_method("clear_neutral_selection"):g.clear_neutral_selection()
  g.hover=-1
  g.pan=false
  g.minimoving=false
  g.dragging=false
func board():return g.state.get("board",[]) if g.state else []
func alive(i):
 var rows=board()
 return i>=0 and i<rows.size() and not rows[i][1]

# Whose side the panels show. Details arrive with the next snapshot.
func follow(i):
 i=int(i)
 if i==int(g.session.seat) or i<0 or i>=g.session.players.size():return
 g.session.seat=i
 g.selected=[]
 g.survey=0
 if g.has_method("clear_neutral_selection"):g.clear_neutral_selection()
 g.send({"op":"follow","seat":i})
 g.refresh()
func next_player():
 var n=g.session.players.size()
 for j in range(1,n+1):
  var i=(int(g.session.seat)+j)%n
  if alive(i):return i
 return -1
# Headquarters if it stands, otherwise any building that can still train.
func home_of(i):
 var best=null
 for u in g.units.values():
  if int(u[2])!=i or not g.db.types[u[1]].get("b",false):continue
  if u[1]=="hq":return Vector2(u[3],u[4])
  if best==null or g.db.types[u[1]].get("producer",false):best=Vector2(u[3],u[4])
 return best
func visit(i):
 follow(i)
 var spot=home_of(int(i))
 if spot!=null:g.center_at(spot)

# The viewer took the camera. It stays theirs until they give it back.
func manual():
 action=false
 goal=null
func toggle_action():
 action=not action
 goal=null
 dwell=100.
 look=1.
# Preserve the centre of the visible playfield rather than the centre of
# the window, so a view saved with the HUD works in clean view too.
func save_view(slot):
 if not on() or not g.state or g.state.win!=-1 or slot<0 or slot>=VIEW_SLOTS:return
 views[slot]=[g.focus-offset(),g.zoom]
 if not clean():g.deck.flash("Camera view %d saved."%(slot+1))
func recall_view(slot):
 if not on() or not g.state or g.state.win!=-1:return
 if not views.has(slot):
  if not clean():g.deck.flash("Save camera view %d first."%(slot+1))
  return
 var saved=views[slot]
 g.zoom=saved[1]
 g.center_at(saved[0])
 # Unlike visiting a player's home, jumping is a purely local camera move.
 if not clean():g.deck.flash("Camera view %d recalled."%(slot+1))
func next_speed():
 g.state.speed=SPEEDS[(SPEEDS.find(int(g.state.speed))+1)%SPEEDS.size()]
 g.speed(g.state.speed,g.state.pause)
func change_speed(step):
 var index=clampi(SPEEDS.find(int(g.state.speed))+step,0,SPEEDS.size()-1)
 if g.state.speed==SPEEDS[index]:return
 g.state.speed=SPEEDS[index]
 g.speed(g.state.speed,g.state.pause)

# Remember where shots land and things blow up. Losses weigh more than fire,
# and a fight fades within a few seconds of its last shot, however large.
const PEAK=60.
func record(list,tick):
 var fade=exp(-clampf(tick-seen,0.,600.)/25.)
 seen=tick
 for key in heat.keys():
  heat[key][0]*=fade
  heat[key][1]*=fade
  if heat[key][0]<.2:heat.erase(key)
 for f in list:
  if f.get("melee",false):continue
  var weight=80. if f.get("nuclear",false) else (7. if f.get("b",false) else 4.) if f.get("boom",false) else 1.
  var p=Vector2(f.get("tx",f.x),f.get("ty",f.y))
  var key=Vector2i((p/PATCH).floor())
  var spot=heat.get(key,[0.,Vector2.ZERO])
  spot[0]+=weight
  spot[1]+=p*weight
  if spot[0]>PEAK and weight<PEAK:
   spot[1]*=PEAK/spot[0]
   spot[0]=PEAK
  heat[key]=spot
func fight(key):
 var weight=0.
 var sum=Vector2.ZERO
 for y in [-1,0,1]:
  for x in [-1,0,1]:
   var spot=heat.get(key+Vector2i(x,y))
   if spot:
    weight+=spot[0]
    sum+=spot[1]
 return [weight,sum/weight if weight>0. else Vector2.ZERO]

func advance(dt):
 # A slow frame reports less time than it took. The wall clock does not.
 var now=Time.get_ticks_msec()
 dt=maxf(dt,minf(1.,(now-clock)*.001))
 clock=now
 if g.state.win!=-1 or not alive(int(g.session.seat)) and board():
  # Move on from a player who is out of the match.
  if g.state.win==-1:
   var i=next_player()
   if i>=0:follow(i)
  if g.state.win!=-1:
   cinematic=false
   return
 if g.state.pause:return
 if not action or g.showing_menu or g.deck.tree_open:return
 # Everything passes quicker at high speed, visits included.
 var quick=1.+.25*(float(g.state.speed)-1.)
 dwell+=dt*quick
 calm+=dt*quick
 look+=dt
 if look>=.4:
  look=0.
  decide()
 if goal==null:return
 var to=goal+offset()
 var left=g.focus.distance_to(to)
 if left<.05:return
 # Glide within a battlefield, cut across the map.
 g.focus=to if left>46. else g.focus.lerp(to,1.-exp(-dt*2.4))
 g.move_camera()
func offset():return Vector2.ZERO if clean() else Vector2.ONE*(g.panel_y-32)/(40.*g.zoom)

# Follow public clocks. In Defend the Wonder, the win comes after the hold.
func finish_target():
 var hill=g.state.get("hill")
 if hill and hill.side>=0 and not hill.contested and hill.goal-hill.held<=FINAL_TICKS:
  return Vector2(hill.x,hill.y)
 var wonder=g.state.get("wonder")
 if wonder and wonder.sites:
  var first=wonder.sites[0]
  if first.end-g.state.tick<=FINAL_TICKS:return Vector2(first.x,first.y)
 return null

func decide():
 var finish=finish_target()
 if finish!=null:
  goal=finish
  # Treat this visit as complete so a reset or a destroyed site immediately
  # yields to the next fight or city instead of lingering over empty terrain.
  dwell=CITY_VISIT
  calm=0.
  fighting=false
  return
 var here=[0.,Vector2.ZERO]
 var best=[0.,Vector2.ZERO]
 for key in heat:
  var spot=fight(key)
  if spot[0]>best[0]:best=spot
  if goal!=null and spot[1].distance_to(goal)<18. and spot[0]>here[0]:here=spot
 if here[0]>=4.:
  # Stay for a while, drifting with the fight, unless a bigger one starts.
  calm=0.
  if goal.distance_to(here[1])>4.:goal=here[1]
  if dwell<7. or best[0]<here[0]*1.8+6.:return
 elif dwell<4.:return
 if best[0]>=4.:
  goal=best[1]
  dwell=0.
  calm=0.
  fighting=true
  return
 # Nothing to see: look in on the next city.
 if goal!=null and (calm<2. if fighting else dwell<CITY_VISIT):return
 var i=next_player() if goal!=null else int(g.session.seat)
 if i<0:return
 follow(i)
 var spot=home_of(i)
 if spot!=null:goal=spot
 dwell=0.
 fighting=false

func area():
 if clean():return Rect2()
 var n=board().size() if shown else 0
 return Rect2(g.size.x-W-8,40,W,26+VIEW_ROW+(18+n*ROW+33 if shown else 0))
func draw():
 if clean():return
 var d=g.deck
 var r=area()
 d.box(r,Color("0c161cf0"))
 d.border(r,GOLD)
 var clock=g.desk.secondary_clock()
 var title="Race lead %d%%"%g.state.prosperity.leaderPercent if g.state.has("prosperity") else "Players"
 if clock:title="Lead %d%% · %s"%[g.state.prosperity.leaderPercent,clock] if g.state.has("prosperity") else "Deadline "+clock
 d.txt(title,r.position.x+10,r.position.y+19,13 if clock else 15,GOLD,150,d.TITLE)
 # Always reachable, even when the player table is folded.
 var cinema=Rect2(r.end.x-160,r.position.y+3,129,20)
 var hot_cinema=d.pressable(cinema,["watch","cinematic"],["info","Clean view   ·   F10","Hide match interface for recording. F10 or Esc restores it. C toggles the camera director; [ and ] adjust speed. Shift+1 / Shift+2 visit seats 11 and 12. Ctrl+1–4 save views; Alt+1–4 recall."])
 if hot_cinema:d.box(cinema,Color("3b524e"))
 d.center("Clean view  ·  F10",cinema.position.x,cinema.position.y+15,cinema.size.x,12,GOLD if hot_cinema else IVORY)
 var fold=Rect2(r.end.x-27,r.position.y+3,22,20)
 if d.pressable(fold,["watch","fold"],["info","Hide the table" if shown else "Show the table",""]):d.box(fold,Color("3b524e"))
 d.center("–" if shown else "+",fold.position.x,fold.position.y+16,22,17,IVORY)
 # A compact camera strip remains available when the player table is folded.
 var y=r.position.y+26
 d.txt("Views",r.position.x+10,y+17,12,DIM,68,d.TITLE)
 for slot in VIEW_SLOTS:
  var jump=Rect2(r.position.x+74+slot*63,y+2,37,22)
  var save=Rect2(jump.end.x+2,y+2,20,22)
  var filled=views.has(slot)
  var tip="Recall this camera position and zoom. Stops the director." if filled else "Empty. Use + to save this camera position and zoom."
  var hot=d.pressable(jump,["watch","view",slot],["info","Camera view %d  ·  Alt+%d"%[slot+1,slot+1],tip])
  d.box(jump,Color("655536") if filled else Color("263337") if not hot else Color("3b524e"))
  d.border(jump,GOLD if filled or hot else Color("425358"))
  d.center(str(slot+1),jump.position.x,jump.position.y+16,jump.size.x,13,GOLD if filled or hot else DIM)
  var save_hot=d.pressable(save,["watch","save_view",slot],["info","Save view %d  ·  Ctrl+%d"%[slot+1,slot+1],"Replace this view with the current camera." if filled else "Remember the current position and zoom."])
  if save_hot:d.box(save,Color("3b524e"))
  d.center("+",save.position.x,save.position.y+16,save.size.x,15,GOLD if save_hot else IVORY)
 if not shown:return
 var cols=[[166.,44.,"Pop"],[210.,38.,"Army"],[248.,38.,"City"],[286.,36.,"Race" if g.state.has("prosperity") else "Lost"]]
 y+=VIEW_ROW
 for c in cols:d.right(c[2],r.position.x+c[0],y+11,c[1],11,DIM)
 y+=18
 var rows=board()
 for i in rows.size():
  var row=rows[i]
  var who=g.session.players[i]
  var line=Rect2(r.position.x+4,y,W-8,ROW)
  var dead=bool(row[1])
  var tip=["info",who.name,"Out of the match." if dead else "%s   ·   %d workers   ·   Economy %d   ·   Army %d   ·   Click to visit."%[g.db.ages[int(row[2])],row[5],row[9],row[10]]]
  var economy=g.session.get("aiEconomy",[])
  if i<economy.size() and int(economy[i]) in [1,2,3]:tip[2]+="  ·  AI economy: "+["Automatic","Builder","Scholar","Merchant"][int(economy[i])]
  var hot=d.pressable(line,["watch","player",i],tip)
  if i==int(g.session.seat):d.box(line,Color("655536a0"))
  elif hot:d.box(line,Color("3b524e90"))
  d.box(Rect2(line.position.x+4,y+4,14,14),Color(g.vis.palette[i],.35 if dead else 1.))
  var name=who.name+("   T%d"%int(who.team) if g.session.get("teams",false) and int(who.team) else "")
  d.txt(name,line.position.x+24,y+16,14,DIM if dead else IVORY,136)
  if dead:d.right("Out",r.position.x+166,y+16,44,13,DIM)
  else:
   for j in 3:d.right(str(int([row[3],row[6],row[7]][j])),r.position.x+cols[j][0],y+16,cols[j][1],14,IVORY)
  d.right("%d%%"%g.desk.race_percent(i) if g.state.has("prosperity") else str(int(row[8])),r.position.x+cols[3][0],y+16,cols[3][1],14,DIM if dead else IVORY)
  y+=ROW
 var b=Rect2(r.position.x+6,y+4,W-12,25)
 var hot=d.pressable(b,["watch","action"],["info","Follow the action   ·   C","The camera goes to the biggest fight. Moving the map yourself switches it off."])
 d.box(b,Color("655536") if action else Color("3b524e") if hot else Color("263337"))
 d.border(b,GOLD if action or hot else Color("87734d"))
 d.center("Camera follows the action" if action else "Follow the action   ·   C",b.position.x,b.position.y+18,b.size.x,14,GOLD if action else IVORY)
func press(cmd):
 match cmd[1]:
  "fold":shown=not shown
  "action":toggle_action()
  "cinematic":toggle_cinematic()
  "save_view":save_view(int(cmd[2]))
  "view":recall_view(int(cmd[2]))
  "player":
   if alive(int(cmd[2])):visit(cmd[2])

func digit(e):
 for code in [e.keycode,e.physical_keycode]:
  if code>=KEY_0 and code<=KEY_9:return code-KEY_0
  if code>=KEY_KP_0 and code<=KEY_KP_9:return code-KEY_KP_0
 return -1
func hotkey(e):
 if e.ctrl_pressed or e.alt_pressed:
  # Modified digits are distinct from the ordinary seat shortcuts.
  var n=digit(e)
  if not e.shift_pressed and not e.meta_pressed and e.ctrl_pressed!=e.alt_pressed and n>=1 and n<=VIEW_SLOTS:
   if e.ctrl_pressed:save_view(n-1)
   else:recall_view(n-1)
   return true
  return false
 match e.keycode:
  KEY_F10:toggle_cinematic();return true
  KEY_BRACKETLEFT:change_speed(-1);return true
  KEY_BRACKETRIGHT:change_speed(1);return true
  KEY_C:toggle_action();return true
  KEY_N:
   var i=next_player()
   if i>=0:visit(i)
   return true
  KEY_X,KEY_DELETE:return true
 var n=digit(e)
 if n<0:return false
 n=9 if n==0 else n-1
 if e.shift_pressed and n in [0,1]:n+=10
 if alive(n):visit(n)
 return true
func wheel(up):
 var before=g.at(g.mouse)
 g.zoom=clampf(g.zoom*(1.12 if up else 1./1.12),.5,3.2)
 g.focus=(g.focus+before-g.at(g.mouse)).clamp(Vector2.ZERO,Vector2.ONE*g.vis.mapn)
 g.move_camera()
func title():
 if g.state.win==-2:return "Draw"
 var winners=[]
 for i in g.session.players.size():
  if i==int(g.state.win) or g.session.allies[i]==g.session.allies[int(g.state.win)]:winners.append(g.session.players[i].name)
 return " and ".join(PackedStringArray(winners))+(" win" if winners.size()>1 else " wins")
