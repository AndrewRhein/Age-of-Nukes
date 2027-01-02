extends RefCounted
const Manual=preload("res://field_manual.gd")
const Hotkeys=preload("res://hotkeys.gd")
const WorkerBoard=preload("res://worker_board.gd")
const EconomyNeeds=preload("res://economy_needs.gd")
const FreightBoard=preload("res://freight_board.gd")
const ScenarioObjectives=preload("res://scenario_objectives_ui.gd")
const CivicSites=preload("res://civic_sites.gd")
const CivicBudget=preload("res://civic_budget.gd")
const CityJournal=preload("res://city_journal.gd")
const IdleAssignment=preload("res://idle_assignment.gd")
const PowerbookUI=preload("res://powerbook_ui.gd")
const AirfieldTraffic=preload("res://airfield_traffic.gd")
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
var gift_draw_session=null
var gift_draw_seat=-1
var gift_draw_size=Vector2.ZERO
var gift_notice=""
var gift_notice_until=0
var g
var civic
var budget
var journal
var idle_assignment
var cue=preload("res://field_sound.gd").new()
var latest=-1
var worker_source=null
var worker_seat=-1
var worker_groups=[]
var worker_cursor={}
var needs=EconomyNeeds.new()
var needs_cursor={}
var freight_source=null
var freight_seat=-1
var freight_data={}
var freight_cursor={}
var freight_offset=0
var traffic_source=null
var traffic_seat=-1
var traffic_data={}
var traffic_rows=[]
var traffic_filter=0
var traffic_filter_cache=-1
var traffic_offset=0
var finder_entry:LineEdit
var finder_category=-1
var finder_scroll=0
var finder_notice=""
const FINDER_CATEGORIES=["All","Economy","Military","Defense","Roads"]
const FINDER_ALIASES={"farm":"farm food camp","lumber":"lumber camp timber wood","mine":"mining camp steel","field":"farm crop","townCenter":"town centre civic center civic centre","hq":"capital headquarters town center town centre civic center civic centre","road":"roads transport","office":"business commerce","home":"housing residence","flats":"housing apartments","market":"trade goods"}
var manual_section=0
var manual_page=0
var manual_cache_key=[]
var manual_cache={}
var manual_release=false
var scenario_ui
var powerbook_release=false
var powerbook_size=Vector2.ZERO

func _init(game):g=game;scenario_ui=ScenarioObjectives.new(g);civic=CivicSites.new(g,self);budget=CivicBudget.new(g,self);journal=CityJournal.new(g,self);idle_assignment=IdleAssignment.new(g,self)
func reset():
 journal.reset()
 scenario_ui.reset()
 scenario_ui.cue_presenter.reset()
 civic.reset()
 budget.reset()
 idle_assignment.reset()
 close_finder_input()
 g.ui.visible=true
 page=""
 channel=false
 latest=-1
 regions.clear()
 clear_gift_context()
 objective_area=Rect2()
 worker_source=null
 worker_seat=-1
 worker_groups.clear()
 worker_cursor.clear()
 needs.reset()
 needs_cursor.clear()
 clear_freight(true)
 clear_traffic()
 manual_section=0
 manual_page=0
 manual_cache_key=[]
 manual_cache={}
 manual_release=false
 powerbook_release=false
 powerbook_size=Vector2.ZERO
 cue.reset()

func clear_freight(reset_cursor=false):
 freight_source=null
 freight_seat=-1
 freight_data={}
 if reset_cursor:
  freight_cursor.clear()
  freight_offset=0

func receive(packet,previous):
 scenario_ui.cue_presenter.receive(packet,previous)
 if packet.has("correction") or packet.get("dead",false) or int(packet.get("win",-1))!=-1 or (gift_draw_seat>=0 and gift_draw_seat!=int(g.session.get("seat",-1))):clear_gift_context()
 journal.observe(packet)
 if page==CityJournal.PAGE and (packet.has("correction") or packet.get("dead",false) or int(packet.get("win",-1))!=-1 or packet.get("report",[]) or not journal.session_allowed()):toggle(CityJournal.PAGE)
 if packet.has("correction") or packet.get("dead",false) or int(packet.get("win",-1))!=-1 or packet.get("report",[]) or (idle_assignment.seat>=0 and (idle_assignment.seat!=int(g.session.get("seat",-1)) or g.watch.on())):
  idle_assignment.reset()
  if page==IdleAssignment.PAGE:page="";regions.clear()
 else:idle_assignment.received(packet)
 if packet.has("correction") or packet.get("dead",false) or int(packet.get("win",-1))!=-1 or packet.get("report",[]) or (budget.seat>=0 and (budget.seat!=int(g.session.get("seat",-1)) or g.watch.on())):
  budget.reset()
  if page==CivicBudget.PAGE:page="";regions.clear()
 if (page==ScenarioObjectives.PAGE or packet.has("correction")) and not scenario_ui.snapshot(packet):
  scenario_ui.close_stale()
 if packet.has("correction") or packet.get("dead",false) or int(packet.get("win",-1))!=-1 or packet.get("report",[]):
  var held=civic.release
  civic.reset();civic.release=held
  if page==CivicSites.PAGE:page="";regions.clear()
 if page=="powerbook" and (not packet.get("powerbook") is Dictionary or packet.get("dead",false) or int(packet.get("win",-1))!=-1):
  page="";regions.clear();g.ui.visible=true
 if packet.has("correction") or packet.get("dead",false) or int(packet.get("win",-1))!=-1 or packet.get("report",[]):
  clear_traffic()
  if page=="airports":page="";regions.clear()
 if packet.has("correction") or packet.get("dead",false) or int(packet.get("win",-1))!=-1:
  needs.reset()
  needs_cursor.clear()
  if page=="needs" and (packet.get("dead",false) or int(packet.get("win",-1))!=-1):page="";regions.clear()
 if packet.has("correction") or packet.get("dead",false) or packet.get("report",[]):
  clear_freight(true)
  if page=="freight":
   page=""
   regions.clear()
 if page=="build" and (packet.get("dead",false) or int(packet.get("win",-1))!=-1):toggle("build")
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
  g.cancel_placement_gesture()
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
 if mode==CityJournal.PAGE and page!=mode:
  if not journal.available():return
  g.set_place("")
  journal.opened()
 if mode==ScenarioObjectives.PAGE and page!=mode:
  if not scenario_ui.available():return
  g.set_place("")
  scenario_ui.reset_navigation()
 if mode==IdleAssignment.PAGE and page!=mode:
  if not idle_assignment.available():return
  g.set_place("")
  idle_assignment.opened()
 if mode==CivicBudget.PAGE and page!=mode:
  if not budget.available():return
  g.set_place("")
  budget.opened()
 if mode==CivicSites.PAGE and page!=mode:
  if not civic.available():return
  g.set_place("")
  civic.opened()
 if mode=="powerbook" and page!="powerbook":
  if not PowerbookUI.available(g):return
  g.set_place("")
 if mode=="help" and page!="help":
  manual_section=0
  manual_page=0
  manual_release=false
 if page=="build":close_finder_input()
 if mode=="build" and page!="build":g.set_place("")
 if mode in ["workers","freight"] and not workers_available():return
 if mode=="airports" and page!="airports":
  if not traffic_available():return
  g.set_place("")
  clear_traffic()
 if mode=="needs" and page!="needs" and not needs_available():return
 if mode=="needs" and page!="needs":
  g.set_place("")
  refresh_needs()
 if mode=="workers" and page!="workers":
  g.set_place("")
  worker_source=null
 if mode=="freight" and page!="freight":
  g.set_place("")
  if freight_seat!=int(g.session.seat):clear_freight(true)
 if page=="teams" or mode=="teams":clear_gift_context()
 page="" if mode==page else mode
 if page!=CivicSites.PAGE:civic.closed()
 if page!=CivicBudget.PAGE:budget.closed()
 if page!=CityJournal.PAGE:journal.closed()
 if page!=IdleAssignment.PAGE:idle_assignment.closed()
 if page!="workers":
  worker_source=null
  worker_groups.clear()
 if page!="freight":
  freight_source=null
  freight_data={}
 if page!="airports":clear_traffic()
 g.ui.visible=not (g.over() and page!="")
 regions.clear()
 g.dragging=false
 g.minimoving=false
 g.pan=false
 if g.place!="":g.cancel_placement_gesture()
 g.pipe_start=0
 g.delete_held=-1.
 if g.deck.tree_open:g.deck.toggle_tree()
 cue.play(g,"order")

func workers_available():
 return not g.watch.on() and not g.over()

func key(e):
 if page==CityJournal.PAGE:return journal.key(e)
 if page==ScenarioObjectives.PAGE:
  scenario_ui.key(e)
  return true
 if page=="" and ScenarioObjectives.shortcut(e) and scenario_ui.available():
  toggle(ScenarioObjectives.PAGE)
  return true
 if page==CivicSites.PAGE:return civic.key(e)
 if page==CivicBudget.PAGE:return budget.key(e)
 if page==IdleAssignment.PAGE:return idle_assignment.key(e)
 if page=="help":
  match e.keycode:
   KEY_ESCAPE,KEY_F1:toggle("help")
   KEY_LEFT,KEY_PAGEUP:manual_step(-1)
   KEY_RIGHT,KEY_PAGEDOWN:manual_step(1)
   KEY_HOME:manual_select(0)
   KEY_END:
    var groups=manual_layout().groups
    manual_select(groups.size()-1,groups[-1].pages.size()-1)
  return true
 if page=="build":
  if e.keycode==KEY_ESCAPE or finder_shortcut(e):toggle("build")
  return true
 if finder_shortcut(e):
  if page=="" and finder_available():open_finder()
  return true
 if Hotkeys.matches(g,"freight",e):
  if workers_available() and not g.deck.tree_open:toggle("freight")
  return true
 if Hotkeys.matches(g,"needs",e):
  if needs_available() and not g.deck.tree_open:toggle("needs")
  return true
 if Hotkeys.matches(g,"workforce",e):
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
 if page=="airports":
  if e.keycode in [KEY_LEFT,KEY_RIGHT,KEY_PAGEUP,KEY_PAGEDOWN]:scroll_traffic(-1 if e.keycode in [KEY_LEFT,KEY_PAGEUP] else 1)
  return true
 if page=="freight":
  if e.keycode in [KEY_LEFT,KEY_RIGHT]:scroll_freight(-1 if e.keycode==KEY_LEFT else 1)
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

func clear_gift_context():
 gift_draw_session=null
 gift_draw_seat=-1
 gift_draw_size=Vector2.ZERO
 gift_notice=""
 gift_notice_until=0

# Gifts use an existing paid /give envelope. The UI only knows the
# donor's current reported stock and whether the recipient is a visible,
# living allied row. The server still decides execution and hidden state.
func gift_recipient(i)->bool:
 var seat=int(g.session.get("seat",-1))
 var rows=g.state.get("statusRows",[])
 var players=g.session.get("players",[])
 if not rows is Array or not players is Array:return false
 if i<0 or i==seat or seat<0 or seat>=players.size() or i>=players.size() or i>=rows.size() or not g.friendly(i):return false
 var row=rows[i]
 return row is Array and row.size()>=4 and row[0]==false

func gift_stock(resource)->int:
 var stock=g.state.get("stock",[])
 if resource<0 or resource>=5 or not stock is Array or resource>=stock.size() or not EconomyNeeds.number(stock[resource]):return -1
 return floori(stock[resource])

func gift_reason(i,resource,amount)->String:
 if page!="teams" or not is_same(gift_draw_session,g.session) or gift_draw_seat!=int(g.session.get("seat",-1)) or gift_draw_size!=g.size:
  return "Gift selection changed. Choose again."
 if g.over() or g.watch.on():return "Supply gifts are unavailable."
 if g.state.get("god",false):return "Gifts are unavailable in God mode."
 if not gift_recipient(i):return "Choose a living ally."
 if not amount in [100,500] or resource<0 or resource>=5:return "Choose a supply amount."
 var available=gift_stock(resource)
 if available<0:return "Current supplies unavailable."
 if available<amount:return "Need %d more %s"%[amount-available,g.db.res[resource]]
 return ""

func gift_action(i,resource,amount):
 var why=gift_reason(i,resource,amount)
 if why:
  gift_notice="Not sent: "+why
  gift_notice_until=Time.get_ticks_msec()+2500
  return
 gift_notice=""
 gift_notice_until=0
 send("/give %d %d %d"%[i,resource,amount])
 cue.play(g,"order")

func gift_button(r,i,resource)->String:
 var name=str(g.db.res[resource])
 var why=gift_reason(i,resource,100)
 if not why:button(r,name,["give",i,resource])
 else:
  g.hud.draw_rect(r,Color("10222c"))
  g.hud.draw_rect(r,LINE,false,1.)
  g.hud.draw_string(FACE,Vector2(r.position.x,r.get_center().y+5),name,HORIZONTAL_ALIGNMENT_CENTER,r.size.x,13,DIM)
 if not r.has_point(g.mouse):return ""
 var stock=gift_stock(resource)
 if stock<0 or g.state.get("god",false):return why
 if why:return "%d %s available · %s to send 100"%[stock,name,why]
 var shift=gift_reason(i,resource,500)
 return "%d %s available · Click: 100 · Shift: %s"%[stock,name,shift if shift else "500"]


func mouse(e):
 if scenario_ui.cue_presenter.mouse(e):return true
 if civic.mouse(e):return true
 if powerbook_release and e.button_index==MOUSE_BUTTON_LEFT:
  powerbook_release=false
  if not e.pressed:return true
 if page=="powerbook":
  if not PowerbookUI.available(g):toggle("powerbook");return true
  if powerbook_size!=g.size:return true
  if not e.pressed or e.button_index!=MOUSE_BUTTON_LEFT:return true
  for item in regions:
   if not item[0].has_point(e.position):continue
   var action=item[1]
   if action[0]=="page":
    toggle("powerbook");powerbook_release=true
   elif action[0]=="powerbook":powerbook_action(str(action[1]),str(action[2]))
   break
  return true
 if manual_release and e.button_index==MOUSE_BUTTON_LEFT:
  manual_release=false
  if not e.pressed:return true
 if budget.mouse(e):return true
 if journal.mouse(e):return true
 if idle_assignment.mouse(e):return true
 if page==ScenarioObjectives.PAGE:return scenario_ui.mouse(e)
 if page=="help":
  # A resize can happen between a rendered page and its next click.
  # Expire old hit regions before using them with the new geometry.
  manual_layout()
  if e.pressed:
   if e.button_index==MOUSE_BUTTON_WHEEL_UP:manual_step(-1)
   elif e.button_index==MOUSE_BUTTON_WHEEL_DOWN:manual_step(1)
   elif e.button_index==MOUSE_BUTTON_LEFT:
    for item in regions:
     if not item[0].has_point(e.position):continue
     var action=item[1]
     match action[0]:
      "manual_tab":manual_select(int(action[1]))
      "manual_step":manual_step(int(action[1]))
      "page":
       if action[1]=="help":
        toggle("help")
        manual_release=true
       elif action[1]=="freight" and workers_available():
        toggle("freight")
        manual_release=true
       elif action[1]==ScenarioObjectives.PAGE and scenario_ui.available():
        toggle(ScenarioObjectives.PAGE)
        manual_release=true
       elif action[1]==CityJournal.PAGE and journal.available():
        toggle(CityJournal.PAGE)
        manual_release=true
       elif action[1]=="airports" and traffic_available():
        toggle("airports")
        manual_release=true
     break
  # This modal never falls through to game orders, group slots or pings.
  return true
 if page=="build":
  if not e.pressed:return true
  if not finder_available():toggle("build");return true
  if e.button_index in [MOUSE_BUTTON_WHEEL_DOWN,MOUSE_BUTTON_WHEEL_UP]:
   if finder_rect().has_point(e.position):scroll_finder(1 if e.button_index==MOUSE_BUTTON_WHEEL_DOWN else -1)
   return true
  if e.button_index!=MOUSE_BUTTON_LEFT:return true
  for item in regions:
   if not item[0].has_point(e.position):continue
   var action=item[1]
   match action[0]:
    "page":toggle("build")
    "build_category":finder_category=int(action[1]);finder_scroll=0;finder_notice="";regions.clear()
    "build_scroll":scroll_finder(int(action[1]))
    "build_pick":pick_finder(str(action[1]))
   return true
  return true
 if not e.pressed:return page!=""
 if page=="airports" and e.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN]:
  scroll_traffic(-1 if e.button_index==MOUSE_BUTTON_WHEEL_UP else 1)
  return true
 if page=="freight" and e.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN]:
  scroll_freight(-1 if e.button_index==MOUSE_BUTTON_WHEEL_UP else 1)
  return true
 var left=e.button_index==MOUSE_BUTTON_LEFT
 # A visible report button owns its hit even while a field order/placement
 # is armed. An expired seat-scoped button consumes the stale click.
 if not page and (left or e.button_index==MOUSE_BUTTON_RIGHT):
  for item in regions:
   if item[1]==["page",ScenarioObjectives.PAGE] and item[0].has_point(e.position):
    if left and not e.alt_pressed and scenario_ui.available():toggle(ScenarioObjectives.PAGE)
    return true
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
    "need":choose_need(str(action[1]))
    "traffic_scroll":scroll_traffic(int(action[1]))
    "traffic_filter":set_traffic_filter(int(action[1]))
    "traffic_locate":locate_traffic(int(action[1]),int(action[2]))
    "freight_scroll":scroll_freight(int(action[1]))
    "freight_select","freight_locate","freight_home":choose_freight(action[1],action[0],int(action[2]))
    "details":g.show_results(0)
    "chart":chart=action[1]
    "jump":jump(action[1])
    "objective":g.visit_objective()
    "give":gift_action(int(action[1]),int(action[2]),500 if e.shift_pressed else 100)
   return true
 return page!=""

func powerbook_action(key,action):
 if page!="powerbook" or not PowerbookUI.available(g) or g.state.powerbook.get("readOnly",false) or not key in PowerbookUI.EXPANDED_KEYS or not action in ["unlock","cast"]:return
 var d=g.state.powerbook.powers.get(key,{})
 if d.is_empty() or str(d.get("unlockBlocked" if action=="unlock" else "castBlocked","Unavailable"))!="":return
 g.send({"op":"command","data":{"kind":"powerbook","what":action+":"+key,"ids":[],"x":0,"y":0,"target":0}})
 if action=="cast":
  toggle("powerbook")
  powerbook_release=true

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
  "regicide":return "Protect command tank  ·  "+Hotkeys.label(g,"hq",Hotkeys.CTRL)
  "hill":return "King of the Hill  ·  "+Hotkeys.label(g,"hq",Hotkeys.CTRL)
  "wonder":return "Wonder Race  ·  "+Hotkeys.label(g,"hq",Hotkeys.CTRL)
  "defend":return "Defend the Wonder  ·  "+Hotkeys.label(g,"hq",Hotkeys.CTRL)
  "hq":return "Protect HQ or town center"
  "prosperity":return "Race %d%%  ·  lead %d%%"%[race_percent(int(g.session.seat)),int(g.state.get("prosperity",{}).get("leaderPercent",0))]
  "time":
   var left=ceili(maxf(0,g.session.limit-g.state.tick)/10.)
   return "Investment  ·  %02d:%02d left"%[left/60,left%60]
 return "Conquest  ·  %d producer%s"%[int(g.state.producers),"" if g.state.producers==1 else "s"]

func victory_help():
 var key=g.session.get("victory","conquest")
 if key in g.OBJECTIVE_MODES:return g.MODE_INFO[g.OBJECTIVE_MODES[key]].replace("Ctrl+H",Hotkeys.label(g,"hq",Hotkeys.CTRL)).replace("Press H","Press "+Hotkeys.label(g,"hq"))
 if int(g.session.get("secondaryLimit",0))>0:
  var goal={"hq":"Protect HQ or town center","prosperity":"Earn the race goal first"}.get(key,"Keep a unit producer")
  return goal+". Deadline: allied standing assets, not supplies; lowest active seat wins ties."
 match key:
  "prosperity":return "Earn income per starting team seat. Gifts, swaps, relief and starting stock don’t count. Last side can also win."
  "time":return "Allies pool unit and building costs. Unspent reserves don’t count. Lowest active seat breaks ties."
  "hq":return "Keep a headquarters or a finished town center standing."
 return "Protect your last finished unit producer. If HQ falls, press %s to find a surviving producer."%Hotkeys.label(g,"hq")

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

func alert_top():return ALERT_TOP+(34 if PowerbookUI.available(g) else 0)

func alert_area():
 if page or g.over() or g.showing_menu or g.deck.tree_open:return Rect2()
 var count=mini(ALERT_ROWS,g.state.get("dispatch",[]).size())
 return Rect2(g.size.x-299,75 if PowerbookUI.available(g) else ALERT_TOP,287,count*ALERT_STEP+(38 if PowerbookUI.available(g) else 0))

func draw():
 regions.clear()
 if page==CityJournal.PAGE and not journal.available():toggle(CityJournal.PAGE)
 if page=="powerbook" and not PowerbookUI.available(g):toggle("powerbook")
 PowerbookUI.effect(g)
 if page=="build" and not finder_available():toggle("build")
 if g.showing_menu or g.deck.tree_open:return
 if page:
  panel()
  return
 scenario_ui.indicator()
 scenario_ui.cue_presenter.banner()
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
 if g.watch.on():
  if PowerbookUI.available(g):
   var data=g.state.powerbook
   button(PowerbookUI.strip_rect(g),"AI Powerbook  •  %d Influence"%data.points,["page","powerbook"],data.points>0,13)
  return
 var x=g.size.x-299
 g.box(x,40,287,31,INK)
 if g.state.has("commandFocus") or g.state.has("hill") or g.state.has("wonder"):
  button(Rect2(x+4,43,199,25),objective(),["objective"],false,12)
 else:label(objective(),x+10,61,198,GOLD,12)
 button(Rect2(x+207,43,36,25),"F1",["page","help"])
 button(Rect2(x+247,43,36,25),"F3",["page","teams"])
 if PowerbookUI.available(g):
  var data=g.state.powerbook
  button(PowerbookUI.strip_rect(g),"Powerbook  •  Unlimited Influence" if data.get("unlimited",false) else "Powerbook  •  %d Influence available"%data.points,["page","powerbook"],data.get("unlimited",false) or data.points>0,13)
 var y=alert_top()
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
  if y>=alert_top()+ALERT_ROWS*ALERT_STEP:continue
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

# The passive indicator is optional; the current needs panel can always be
# opened by the player. The command deck supplies counts from its existing
# snapshot pass; an explicit panel open or click freshly checks own rows.
func needs_available():
 return g.has_method("economy_needs_allowed") and g.economy_needs_allowed()

func needs_price()->Array:
 var quote=g.state.get("researchPrices",{}).get("worker")
 if quote is Array:return quote
 var prices=g.db.get("types",{}).get("worker",{}).get("prices",[])
 var players=g.session.get("players",[])
 var owner=int(g.session.get("seat",-1))
 if prices is Array and owner>=0 and owner<players.size():
  var civ=int(players[owner].get("civ",-1))
  if civ>=0 and civ<prices.size() and prices[civ] is Array:return prices[civ]
 return []

func observe_needs(data:Dictionary):
 if not needs_available():needs.reset();return
 if needs.seat!=int(g.session.seat):needs_cursor.clear()
 needs.update(data,g.state,int(g.session.seat),int(g.session.get("popLimit",0)),needs_price(),g.state.has("correction"))

func refresh_needs():
 if not needs_available():needs.reset();return
 observe_needs(EconomyNeeds.collect(g.units,int(g.session.seat)))

func needs_badge()->int:
 if not needs_available() or not g.economy_needs_on or needs.seat!=int(g.session.seat):return 0
 return needs.badge

func choose_need(key):
 if page!="needs" or not needs_available():return
 refresh_needs()
 var info=needs.current
 if key=="capacity":
  if not info.full:return
  if info.match_cap:
   toggle("workers")
   return
  var candidates=EconomyNeeds.matching(g.units,int(g.session.seat),EconomyNeeds.HOUSING)
  if candidates.is_empty():
   candidates=EconomyNeeds.matching(g.units,int(g.session.seat),EconomyNeeds.IDLE)
   if candidates.is_empty():candidates=EconomyNeeds.matching(g.units,int(g.session.seat),EconomyNeeds.WORKER)
  if candidates.is_empty():return
  var id=g.deck.choose_next(candidates,needs_cursor.get(key,0))
  needs_cursor[key]=id
  toggle("needs")
  g.deck.focus_id(id)
  return
 if not key in ["idle","blocked","exit","supplies","field_supplies"] or not info.get(key,0):return
 var bits={"idle":EconomyNeeds.IDLE,"blocked":EconomyNeeds.BLOCKED,"exit":EconomyNeeds.EXIT,"supplies":EconomyNeeds.SUPPLIES,"field_supplies":EconomyNeeds.FIELD_SUPPLIES}[key]
 var rows=EconomyNeeds.matching(g.units,int(g.session.seat),bits)
 if rows.is_empty():return
 if key=="idle":
  toggle("needs")
  g.set_place("")
  g.selected=rows.map(func(u):return int(u[0]))
  g.refresh()
 else:
  var id=g.deck.choose_next(rows,needs_cursor.get(key,0))
  needs_cursor[key]=id
  toggle("needs")
  g.deck.focus_id(id)

func needs_panel():
 if not needs_available():
  page="";regions.clear();needs.reset()
  return
 if needs.current.is_empty() or needs.seat!=int(g.session.seat):refresh_needs()
 var info=needs.current
 var field_wait=bool(g.session.get("finiteFarmRules",0)) or info.get("field_supplies",0)>0
 var extra=47. if field_wait and g.session.get("civicReview",false) else 0.
 var w=minf(832.,g.size.x-32.)
 var height=354.+extra
 var x=floorf((g.size.x-w)*.5)
 var y=floorf((g.size.y-height)*.5)
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(x,y,w,height,INK)
 g.hud.draw_rect(Rect2(x,y,w,height),LINE,false,1.)
 g.box(x,y,w,2,GOLD)
 x+=18
 w-=36
 label("Economy needs",x,y+37,250,GOLD,27,TITLE)
 if civic.available():button(Rect2(x+w-351,y+12,104,28),"Civic Sites",["page",CivicSites.PAGE])
 button(Rect2(x+w-239,y+12,112,28),"Workforce",["page","workers"])
 button(Rect2(x+w-120,y+12,120,28),"Close Esc",["page","needs"])
 label("Current own-seat civilian bottlenecks. Click to inspect or select; no orders are issued.",x,y+67,w,TEXT,14)
 var cap_text="Capacity unavailable"
 var cap_action=""
 if info.capacity_known:
  if info.full:
   cap_text="%d/%d occupied · %s"%[info.used,info.cap,"match cap" if info.match_cap else "%d housing project%s"%[info.housing,"" if info.housing==1 else "s"] if info.housing else "housing full"]
   if g.session.get("civicReview",false) and info.population:cap_text+=" · %d repeat site%s waiting"%[info.population,"" if info.population==1 else "s"]
   cap_action="Workforce" if info.match_cap else "Locate housing" if info.housing else "Select builder" if info.workers else ""
  else:cap_text="%d slots free (%d/%d occupied)"%[maxi(0,info.cap-info.used),info.used,info.cap]
 var supplies="%d site%s waiting for supplies"%[info.supplies,"" if info.supplies==1 else "s"] if info.supplies else "No reported shortage"
 if info.supplies and not info.missing.is_empty():supplies="%d waiting · need %s"%[info.supplies,", ".join(info.missing)]
 var rows=[
  ["capacity","Housing / population",cap_text,cap_action,info.full],
  ["idle","Idle workers","%d waiting for orders"%info.idle if info.idle else "No idle field workers","Select idle" if info.idle else "",info.idle>0],
  ["blocked","Blocked worker routes","%d worker%s need%s a route"%[info.blocked,"" if info.blocked==1 else "s","s" if info.blocked==1 else ""] if info.blocked else "No blocked field workers","Locate next" if info.blocked else "",info.blocked>0],
  ["exit","Worker production exits","%d government site%s blocked"%[info.exit,"" if info.exit==1 else "s"] if info.exit else "No blocked worker exits","Locate site" if info.exit else "",info.exit>0]]
 if g.session.get("civicReview",false):rows.append(["supplies","Repeat worker supplies",supplies,"Locate site" if info.supplies else "",info.supplies>0])
 if field_wait:
  var n=int(info.get("field_supplies",0))
  rows.append(["field_supplies","Field replant supplies","%d farmer%s waiting for field supplies"%[n,"" if n==1 else "s"] if n else "No reported field shortage","Locate farmer" if n else "",n>0])
 for j in rows.size():
  var row=rows[j]
  var yy=y+82+j*47
  g.box(x,yy,w,42,Color("1b3038") if row[4] else Color("10222c"))
  g.box(x,yy,4,42,Color("f3b45f") if row[4] else LINE)
  label(row[1],x+12,yy+26,219,GOLD if row[4] else TEXT,15)
  # Resource shortages are normally Food only. Keep exceptionally long
  # custom-nation quotes readable without exceeding a fixed row.
  var text_size=13
  var room=w-365
  if FACE.get_string_size(row[2],HORIZONTAL_ALIGNMENT_LEFT,-1,text_size).x>room:text_size=12
  var message=str(row[2])
  if FACE.get_string_size(message,HORIZONTAL_ALIGNMENT_LEFT,-1,text_size).x>room:
   message="%d site%s waiting for supplies"%[info.supplies,"" if info.supplies==1 else "s"] if row[0]=="supplies" else "%d farmer%s waiting"%[info.field_supplies,"" if info.field_supplies==1 else "s"] if row[0]=="field_supplies" else "%d/%d occupied · see capacity"%[info.used,info.cap]
  label(message,x+237,yy+26,room,TEXT if row[4] else DIM,text_size)
  if row[3]:button(Rect2(x+w-120,yy+7,112,28),row[3],["need",row[0]],false,12)
 var footer_right=w
 if budget.available():
  button(Rect2(x+footer_right-146,y+315+extra,146,27),"Civic Budget",["page",CivicBudget.PAGE])
  footer_right-=152
 if journal.available():
  button(Rect2(x+footer_right-159,y+315+extra,159,27),"City Journal"+(" · %d"%journal.badge() if journal.badge() else ""),["page",CityJournal.PAGE],false,12)
  footer_right-=165
 var footer_text="Population indicator: "+("On" if g.economy_needs_on else "Off")+" · change in Options or game menu."
 if FACE.get_string_size(footer_text,HORIZONTAL_ALIGNMENT_LEFT,-1,13).x>footer_right-8:footer_text="Population indicator: "+("On" if g.economy_needs_on else "Off")+" · Options"
 label(footer_text,x,y+337+extra,footer_right-8,DIM,13)

# The finder is a local worker menu, never a selection or construction order.
# Recheck the first selected row, the seat, and a deployed live worker at
# every opening and placement choice. No stale deck/group cache is trusted.
func finder_available():
 if page!="" and page!="build":return false
 if g.page!="game" or not g.state or not g.session.has("seat") or not g.deck:return false
 if g.watch.on() or g.over() or g.showing_menu or g.chatting or g.results_tab>=0 or g.deck.tree_open or g.deck.engineering:return false
 var first=g.one()
 if not first or first[7]<=0 or not g.own(first):return false
 var worker=false
 for id in g.selected:
  var u=g.units.get(id)
  # A stale/mixed selection is not a safe placement source even if its
  # first row is ours. Normal selection cleanup will restore eligibility.
  if not u or not g.own(u) or u[7]<=0:return false
  if u[1]=="worker":worker=true
 return worker

func finder_shortcut(e):
 return Hotkeys.matches(g,"finder",e)

func open_finder():
 if page!="" or not finder_available():return false
 toggle("build")
 finder_category=-1
 finder_scroll=0
 finder_notice=""
 finder_entry=LineEdit.new()
 g.lens.add_child(finder_entry)
 finder_entry.name="ConstructionSearch"
 finder_entry.placeholder_text="Search buildings, e.g. housing, mining camp, road"
 finder_entry.max_length=96
 finder_entry.clear_button_enabled=true
 finder_entry.add_theme_font_size_override("font_size",15)
 finder_entry.add_theme_stylebox_override("normal",g.skin(Color("192e3d"),LINE))
 finder_entry.add_theme_stylebox_override("focus",g.skin(Color("192e3d"),GOLD))
 finder_entry.text_changed.connect(func(_text):finder_scroll=0;finder_notice="";regions.clear())
 position_finder_input()
 finder_entry.grab_focus()
 return true

func close_finder_input():
 if is_instance_valid(finder_entry):
  finder_entry.release_focus()
  if finder_entry.get_parent():finder_entry.get_parent().remove_child(finder_entry)
  finder_entry.queue_free()
 finder_entry=null

func finder_rect():
 # The modal stays wholly inside the battlefield, even at 1024x600.
 var w=minf(800.,g.size.x-32.)
 var available=g.size.y-g.panel_y-42.
 var height=minf(460.,available-12.)
 return Rect2(floorf((g.size.x-w)*.5),42.+floorf((available-height)*.5),w,height)

func position_finder_input():
 if not is_instance_valid(finder_entry):return
 var r=finder_rect()
 finder_entry.position=r.position+Vector2(16,42)
 finder_entry.size=Vector2(r.size.x-32,32)

func finder_page_size():
 return maxi(1,floori((finder_rect().size.y-166.)/42.))

# Only the Military/all category can offer replacement headquarters.
# Scan only when needed, avoiding a per-row callable and ownership check
# for ordinary workers. Always derive from the current authoritative rows.
func finder_rebuild_capital():
 for u in g.units.values():
  if u[1]=="hq" and u[7]>0 and g.own(u):return false
 return true

func finder_matches():
 if not finder_available():return []
 g.deck.layout()
 var rebuild=(finder_category<0 or finder_category==1) and finder_rebuild_capital()
 var terms=finder_entry.text.to_lower().strip_edges().split(" ",false) if is_instance_valid(finder_entry) else PackedStringArray()
 var result=[]
 for i in 4:
  if finder_category>=0 and finder_category!=i:continue
  for k in g.deck.construction_slots(i,rebuild):
   if not g.deck.offered(k):continue
   var d=g.db.types[k]
   var title=g.deck.name_for(k)
   var keywords=(title+" "+str(d.name)+" "+k+" "+g.deck.CATEGORIES[i]+" "+FINDER_ALIASES.get(k,"")).to_lower()
   if k=="road" and g.has_method("unified_roads") and g.unified_roads():keywords+=" bridge crossing water"
   var matches=true
   for term in terms:
    if not term in keywords:matches=false;break
   if not matches:continue
   var reason=g.deck.blocked(k)
   var price=[]
   var prices=g.deck.prices(d)
   for r in prices.size():
    if prices[r]:price.append("%d %s"%[prices[r],g.db.res[r]])
   result.append({"kind":k,"name":title,"category":FINDER_CATEGORIES[i+1],"reason":reason,"price":", ".join(price) if price else "Free"})
 return result

func scroll_finder(delta):
 finder_scroll=clampi(finder_scroll+delta,0,maxi(0,finder_matches().size()-finder_page_size()))
 regions.clear()

func pick_finder(k):
 if page!="build":return
 if not finder_available():toggle("build");return
 var current=finder_matches().filter(func(entry):return entry.kind==k)
 if current.is_empty():return
 var item=current[0]
 if item.reason:
  finder_notice=item.reason
  return
 # Every result goes through the existing build control, which checks
 # costs again and starts the ghost. Only the normal map click buys it.
 toggle("build")
 g.deck.page=1 if k=="hq" else g.deck.CATEGORIES.find(g.db.types[k].category)
 g.deck.activate(k,false)
 g.dash_age=1.

func finder_panel():
 if not finder_available():toggle("build");return
 position_finder_input()
 var r=finder_rect()
 var x=r.position.x
 var y=r.position.y
 var w=r.size.x
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(x,y,w,r.size.y,INK)
 g.hud.draw_rect(r,LINE,false,1.)
 g.box(x,y,w,2,GOLD)
 label("Find construction",x+16,y+30,w-165,GOLD,24,TITLE)
 button(Rect2(r.end.x-120,y+8,104,26),"Close  Esc",["page","build"])
 var chip=(w-48.)/5.
 for i in FINDER_CATEGORIES.size():
  button(Rect2(x+16+i*(chip+4),y+80,chip,27),FINDER_CATEGORIES[i],["build_category",i-1],finder_category==i-1,12)
 var rows=finder_matches()
 var count=finder_page_size()
 finder_scroll=clampi(finder_scroll,0,maxi(0,rows.size()-count))
 var end=mini(finder_scroll+count,rows.size())
 label("%d matching entries  •  Click Place, then choose a site on the map."%rows.size(),x+16,y+126,w-32,DIM,13)
 if rows.is_empty():label("No matching construction. Try another name or category.",x+20,y+164,w-40,TEXT,15)
 for i in range(finder_scroll,end):
  var item=rows[i]
  var sy=y+134+(i-finder_scroll)*42
  var rr=Rect2(x+16,sy,w-32,39)
  var enabled=item.reason==""
  g.hud.draw_rect(rr,Color("29424c") if enabled and rr.has_point(g.mouse) else Color("172c37"))
  label(item.name,rr.position.x+8,sy+15,rr.size.x*.43,GOLD if enabled else TEXT,14)
  label(item.category+"  ·  "+item.price,rr.position.x+8,sy+32,rr.size.x-(104 if enabled else 24),DIM,12)
  if enabled:
   button(Rect2(rr.end.x-86,sy+6,78,27),"Place",["build_pick",item.kind])
   # The label row itself is also a hit target, behind the explicit button.
   regions.append([rr,["build_pick",item.kind]])
  else:
   var need=str(item.reason)
   var max_width=rr.size.x*.53-12
   var fs=12 if FACE.get_string_size(need,HORIZONTAL_ALIGNMENT_LEFT,-1,12).x<=max_width else 11
   label(need,rr.position.x+rr.size.x*.45,sy+15,max_width,RED,fs)
   regions.append([rr,["build_pick",item.kind]])
 var fy=r.end.y-31
 var msg=finder_notice if finder_notice else ("%d–%d of %d"%[finder_scroll+1,end,rows.size()] if rows else "No results")
 label(msg,x+16,fy+20,w-224,RED if finder_notice else DIM,13)
 if finder_scroll>0:button(Rect2(r.end.x-195,fy,84,25),"↑ Earlier",["build_scroll",-count])
 if end<rows.size():button(Rect2(r.end.x-104,fy,88,25),"↓ More",["build_scroll",count])

func worker_panel():
 if not workers_available():
  page=""
  worker_source=null
  worker_groups.clear()
  return
 var groups=current_workers()
 var field_wait=bool(g.session.get("finiteFarmRules",0)) or not groups[WorkerBoard.FIELD_SUPPLIES].is_empty()
 var extra=42. if field_wait else 0.
 var w=minf(874.,g.size.x-32.)
 var height=356.+extra
 var x=floorf((g.size.x-w)*.5)
 var y=floorf((g.size.y-height)*.5)
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(x,y,w,height,INK)
 g.hud.draw_rect(Rect2(x,y,w,height),LINE,false,1.)
 g.box(x,y,w,2,GOLD)
 x+=18
 w-=36
 label("Workforce",x,y+37,230,GOLD,27,TITLE)
 label("%d field workers"%groups[WorkerBoard.ALL].size(),x+218,y+33,w-(575 if needs_available() else 460),TEXT,15)
 if civic.available():button(Rect2(x+w-(351 if needs_available() else 232),y+12,104,28),"Civic Sites",["page",CivicSites.PAGE])
 if needs_available():button(Rect2(x+w-239,y+12,112,28),"Needs"+("  %d"%needs_badge() if needs_badge() else ""),["page","needs"])
 button(Rect2(x+w-120,y+12,120,28),"Close Esc",["page","workers"])
 label("Select a group with 1–0; Shift+number or Locate cycles one worker.",x,y+63,w,TEXT,14)
 label("Assignments include travel to a resource. Transported workers are not on the map.",x,y+85,w,DIM,13)
 var col=(w-12.)/2.
 for i in (WorkerBoard.LABELS.size() if field_wait else WorkerBoard.FIELD_SUPPLIES):
  var xx=x+(i%2)*(col+12.)
  var yy=y+99+floori(i/2.)*42
  g.box(xx,yy,col,37,Color("172c37") if i<6 else Color("10222c"))
  var title=WorkerBoard.LABELS[i] if i==WorkerBoard.FIELD_SUPPLIES else "%d  %s"%[(i+1)%10,WorkerBoard.LABELS[i]]
  label(title,xx+8,yy+24,col-204,TEXT,14)
  var count=groups[i].size()
  label(str(count),xx+col-199,yy+24,41,GOLD if count else DIM,15)
  if count:
   button(Rect2(xx+col-151,yy+5,68,27),"Select",["worker_select",i])
   button(Rect2(xx+col-78,yy+5,71,27),"Locate",["worker_locate",i])
  else:label("—",xx+col-137,yy+24,113,DIM)
 if groups[WorkerBoard.ALL]:
  button(Rect2(x,y+318+extra,155,26),"Select all field workers",["worker_select",WorkerBoard.ALL],false,12)
 if idle_assignment.available():
  button(Rect2(x+172,y+318+extra,117,26),"Assign idle",["page",IdleAssignment.PAGE])
  label("%s or Esc closes"%Hotkeys.label(g,"workforce"),x+300,y+336+extra,w-460,DIM,13)
 else:label("Local view only • %s or Esc closes"%Hotkeys.label(g,"workforce"),x+172,y+336+extra,w-330,DIM,13)
 if budget.available():button(Rect2(x+w-146,y+318+extra,146,26),"Civic Budget",["page",CivicBudget.PAGE])

func current_freight():
 var seat=int(g.session.seat)
 if freight_seat!=seat:clear_freight(true)
 if not is_same(freight_source,g.units):
  freight_source=g.units
  freight_seat=seat
  freight_data=FreightBoard.collect(g.units,seat)
 return freight_data

func scroll_freight(direction):
 if page!="freight" or not workers_available():return
 var n=current_freight().routes.size()
 freight_offset=clampi(freight_offset+direction*FreightBoard.ROWS,0,maxi(0,ceili(float(n)/FreightBoard.ROWS)-1)*FreightBoard.ROWS)
 regions.clear()

func choose_freight(key,action,seat):
 if page!="freight" or not workers_available() or seat!=int(g.session.seat):return
 # A rendered button may now point to a removed/reassigned trader. Re-read
 # the current authoritative rows and match the stable route key, not index.
 var rows=FreightBoard.collect(g.units,seat).routes
 for route in rows:
  if route.key!=key:continue
  if action=="freight_home":
   var home=FreightBoard.home_row(g.units,key,seat)
   if home:
    toggle("freight")
    g.deck.focus_id(int(home[0]))
  elif action=="freight_locate":
   var id=g.deck.choose_next(route.units,freight_cursor.get(key,0))
   freight_cursor[key]=id
   toggle("freight")
   g.deck.focus_id(id)
  elif action=="freight_select":
   toggle("freight")
   g.set_place("")
   g.selected=route.units.map(func(u):return int(u[0]))
   g.refresh()
  return

func freight_panel():
 if not workers_available():
  page=""
  clear_freight(true)
  return
 var data=current_freight()
 var routes=data.routes
 var w=minf(940.,g.size.x-32.)
 var h=467.
 var x=floorf((g.size.x-w)*.5)
 var y=floorf((g.size.y-h)*.5)
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(x,y,w,h,INK)
 g.hud.draw_rect(Rect2(x,y,w,h),LINE,false,1.)
 g.box(x,y,w,2,GOLD)
 x+=18
 w-=36
 label("Freight routes",x,y+37,235,GOLD,27,TITLE)
 label("%d trucks  /  %d vessels  /  %d Steel aboard"%[data.counts[0],data.counts[1],data.load],x+237,y+33,w-359,TEXT,15)
 button(Rect2(x+w-112,y+12,112,28),"Close Esc",["page","freight"])
 label("Home → known partner (player / site ID). A partner may be out of sight.",x,y+63,w,TEXT,14)
 label("Counts are current legs or orders. Blocked means the reported route retry; loading is not a separate phase.",x,y+83,w,DIM,13)
 var statuses=data.statuses
 label("To home %d   •   Outbound %d   •   Returning %d   •   Recalled %d   •   Blocked %d   •   Idle %d   •   Other %d"%statuses,x,y+106,w,GOLD,13)
 label("Route",x+8,y+128,300,DIM,12)
 label("Units",x+307,y+128,54,DIM,12)
 label("Steel aboard",x+365,y+128,85,DIM,12)
 label("Actions",x+w-245,y+128,245,DIM,12)
 freight_offset=mini(freight_offset,maxi(0,ceili(float(routes.size())/FreightBoard.ROWS)-1)*FreightBoard.ROWS)
 for j in mini(FreightBoard.ROWS,routes.size()-freight_offset):
  var r=routes[freight_offset+j]
  var key=r.key
  var yy=y+135+j*41
  var seat=int(g.session.seat)
  g.box(x,yy,w,39,Color("172c37") if j%2==0 else Color("10222c"))
  label(FreightBoard.title(key),x+8,yy+15,300,TEXT,13)
  var items=[]
  for i in r.counts.size():
   if r.counts[i]:items.append("%s %d"%[["Home","Out","Back","Recall","Blocked","Idle","Other"][i],r.counts[i]])
  label("  •  ".join(items),x+8,yy+31,w-266,RED if r.counts[4] else DIM,12)
  label(str(r.units.size()),x+307,yy+16,54,GOLD,13)
  label(str(r.load),x+365,yy+16,85,TEXT,13)
  button(Rect2(x+w-245,yy+6,76,27),"Select",["freight_select",key,seat])
  button(Rect2(x+w-164,yy+6,76,27),"Locate",["freight_locate",key,seat])
  if FreightBoard.home_row(g.units,key,seat):
   button(Rect2(x+w-83,yy+6,83,27),"Home",["freight_home",key,seat])
  else:label("—",x+w-53,yy+25,45,DIM,13)
 if routes.is_empty():label("No freight on the map. Train trucks at a market or container vessels at a port.",x+8,y+180,w-16,DIM,15)
 var pages=maxi(1,ceili(float(routes.size())/FreightBoard.ROWS))
 label("Page %d / %d   •   %d route groups"%[floori(float(freight_offset)/FreightBoard.ROWS)+1,pages,routes.size()],x,y+h-18,300,TEXT,13)
 if freight_offset>0:button(Rect2(x+302,y+h-40,86,28),"Previous",["freight_scroll",-1])
 if freight_offset+FreightBoard.ROWS<routes.size():button(Rect2(x+394,y+h-40,86,28),"Next",["freight_scroll",1])
 label("Local only • "+(Hotkeys.label(g,"freight")+" or " if Hotkeys.bound(g,"freight") else "")+"Esc closes",x+w-300,y+h-18,300,DIM,13)

# A private airfield directory from the existing own-seat berth report.
# No new launch/reassignment commands are available here.
func clear_traffic():
 traffic_source=null
 traffic_seat=-1
 traffic_data={}
 traffic_rows=[]
 traffic_filter=0
 traffic_filter_cache=-1
 traffic_offset=0

func traffic_available():
 return g.page=="game" and not g.state.is_empty() and g.session.has("seat") and not g.watch.on() and not g.over() and not g.session.get("stress",false) and not g.showing_menu and not g.chatting and g.results_tab<0 and not g.deck.tree_open

func open_traffic(id=-1):
 if not traffic_available():return
 # A selected airport card may have been painted before another selection
 # or snapshot. Opening the directory is always a read-only choice.
 if id>=0:
  if g.selected.size()!=1 or int(g.selected[0])!=id or AirfieldTraffic.site(g.units.get(id),int(g.session.seat)).is_empty():return
 toggle("airports")

func current_traffic():
 var seat=int(g.session.seat)
 if not is_same(traffic_source,g.units) or traffic_seat!=seat:
  traffic_source=g.units
  traffic_seat=seat
  traffic_data=AirfieldTraffic.collect(g.units,seat)
  traffic_filter_cache=-1
 if traffic_filter_cache!=traffic_filter:
  traffic_rows=AirfieldTraffic.filtered(traffic_data.rows,traffic_filter)
  traffic_filter_cache=traffic_filter
 return traffic_data

func set_traffic_filter(which):
 if page!="airports" or not traffic_available() or which<0 or which>=AirfieldTraffic.FILTERS.size():return
 traffic_filter=which
 traffic_offset=0
 traffic_filter_cache=-1
 regions.clear()

func scroll_traffic(delta):
 if page!="airports" or not traffic_available():return
 current_traffic()
 var last=maxi(0,ceili(float(traffic_rows.size())/AirfieldTraffic.ROWS)-1)*AirfieldTraffic.ROWS
 traffic_offset=clampi(traffic_offset+delta*AirfieldTraffic.ROWS,0,last)
 regions.clear()

func locate_traffic(id,seat):
 if page!="airports" or not traffic_available() or seat!=int(g.session.seat):return
 var current=AirfieldTraffic.site(g.units.get(id),seat)
 if not AirfieldTraffic.accepts(current,traffic_filter):
  traffic_source=null
  regions.clear()
  return
 toggle("airports")
 g.deck.focus_id(id)

func traffic_panel():
 if not traffic_available():
  page="";regions.clear();clear_traffic()
  return
 var data=current_traffic()
 var totals=data.totals
 var counts=data.counts
 var w=minf(940.,g.size.x-32.)
 var h=459.
 var x=floorf((g.size.x-w)*.5)
 var y=floorf((g.size.y-h)*.5)
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(x,y,w,h,INK)
 g.hud.draw_rect(Rect2(x,y,w,h),LINE,false,1.)
 g.box(x,y,w,2,GOLD)
 x+=18
 w-=36
 label("Airfield traffic",x,y+37,254,GOLD,27,TITLE)
 button(Rect2(x+w-112,y+12,112,28),"Close Esc",["page","airports"])
 label("%d facilities · %d assigned + %d reserved / %d berths · %d open"%[data.rows.size(),totals.assigned,totals.reserved,totals.limit,totals.free],x,y+61,w,TEXT,14)
 label("Ready %d   ·   Queued %d   ·   Service %d   ·   Airborne %d   ·   Other %d"%[counts[0],counts[1],counts[2],counts[7],counts[8]],x,y+82,w,GOLD,13)
 label("Takeoff %d   ·   Approach %d   ·   Holding %d   ·   Landing %d"%[counts[3],counts[4],counts[5],counts[6]],x,y+102,w,DIM,13)
 for i in AirfieldTraffic.FILTERS.size():
  button(Rect2(x+i*127,y+112,119,26),AirfieldTraffic.FILTERS[i],["traffic_filter",i],traffic_filter==i,12)
 label("Assigned home",x+8,y+153,190,DIM,12)
 label("Assigned + reserved / total",x+210,y+153,270,DIM,12)
 label("Runway / rally",x+500,y+153,190,DIM,12)
 var last=maxi(0,ceili(float(traffic_rows.size())/AirfieldTraffic.ROWS)-1)*AirfieldTraffic.ROWS
 traffic_offset=mini(traffic_offset,last)
 for j in mini(AirfieldTraffic.ROWS,traffic_rows.size()-traffic_offset):
  var row=traffic_rows[traffic_offset+j]
  var yy=y+160+j*39
  g.box(x,yy,w,37,Color("172c37") if j%2==0 else Color("10222c"))
  label(AirfieldTraffic.title(row),x+8,yy+15,198,TEXT,13)
  label("%d + %d / %d   ·   %d open"%[row.assigned,row.reserved,row.limit,row.free],x+210,yy+15,280,GOLD if row.free else DIM,13)
  label(AirfieldTraffic.strip_label(row.strip)+" · "+("Rally set" if row.rally else "No rally"),x+500,yy+15,w-616,TEXT,12)
  var status=AirfieldTraffic.phases(row)
  if FACE.get_string_size(status,HORIZONTAL_ALIGNMENT_LEFT,-1,12).x>w-124:status="%d assigned · %d ready · %d reported arrivals"%[row.assigned,row.counts[0],row.arrivals]
  label(status,x+8,yy+31,w-124,DIM,12)
  button(Rect2(x+w-106,yy+5,98,27),"Locate",["traffic_locate",row.id,int(g.session.seat)],false,12)
 if traffic_rows.is_empty():label("No reported facilities match this filter." if not data.rows.is_empty() else "No completed airfields or alternate landing facilities reported.",x+8,y+194,w-16,DIM,15)
 var pages=maxi(1,ceili(float(traffic_rows.size())/AirfieldTraffic.ROWS))
 label("Page %d / %d   ·   %d matching"%[floori(float(traffic_offset)/AirfieldTraffic.ROWS)+1,pages,traffic_rows.size()],x,y+h-18,275,TEXT,13)
 if traffic_offset>0:button(Rect2(x+280,y+h-40,86,28),"Previous",["traffic_scroll",-1])
 if traffic_offset<last:button(Rect2(x+372,y+h-40,86,28),"Next",["traffic_scroll",1])
 label("Current own reports only · Locate issues no orders",x+w-348,y+h-18,348,DIM,13)

func panel():
 if page==CityJournal.PAGE:journal.panel();return
 if page==ScenarioObjectives.PAGE:
  scenario_ui.panel()
  return
 if page==CivicSites.PAGE:civic.panel();return
 if page==CivicBudget.PAGE:budget.panel();return
 if page==IdleAssignment.PAGE:idle_assignment.panel();return
 if page=="powerbook":
  powerbook_size=g.size
  PowerbookUI.panel(self)
  return
 if page=="airports":
  traffic_panel()
  return
 if page=="needs":
  needs_panel()
  return
 if page=="help":
  manual_panel()
  return
 if page=="build":
  finder_panel()
  return
 if page=="freight":
  freight_panel()
  return
 if page=="workers":
  worker_panel()
  return
 var report=page=="results"
 var gift_hover=""
 if page=="teams":
  gift_draw_session=g.session
  gift_draw_seat=int(g.session.get("seat",-1))
  gift_draw_size=g.size
 var n=g.session.players.size()
 var w=940
 var height=(267 if report else 154)+n*24
 var x=floorf((g.size.x-w)*.5)
 var y=floorf((g.size.y-height)*.5)
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(x,y,w,height,INK)
 g.hud.draw_rect(Rect2(x,y,w,height),LINE,false,1.)
 g.box(x,y,w,2,GOLD)
 x+=22
 label({"teams":"Commanders","results":g.result_title() if not g.watch.on() else "After action"}[page],x,y+36,215,GOLD,26,TITLE)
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
    if gift_recipient(i) and not g.over() and not g.watch.on():
     for j in 5:
      var hovered=gift_button(Rect2(x+581+j*63,sy+1,61,21),i,j)
      if hovered:gift_hover=hovered
   if g.state.has("prosperity"):label("%d%%"%race_percent(i),x+490,sy+17,86,GOLD if not row[0] else DIM,13)
 var bottom=y+79+24*n
 if report:
  graph(x,bottom)
 else:
  var hint=gift_notice if Time.get_ticks_msec()<gift_notice_until else g.state.get("note","")
  if not hint:hint=gift_hover
  if not hint and g.state.has("prosperity"):
   var key=g.session.allies[int(g.session.seat)]
   for side in g.state.prosperity.sides:
    if side.key==key:
     hint="Your side earned %d / %d points. Lead %d%%. Select allies' supplies to transfer them; transfers do not count."%[floori(side.earned),int(side.goal),int(g.state.prosperity.leaderPercent)]
     break
  var gift_help="Gifts unavailable in God mode." if g.state.get("god",false) else "Click: 100  ·  Shift-click: 500  ·  Grey: need 100  ·  Enter: chat  /  Shift+Enter: allies"
  label(hint if hint else gift_help,x,bottom+26,882,GOLD)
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

func finding_help():
 return "%s HQ • %s idle • %s all idle • %s blocked • %s workforce • %s hero"%[Hotkeys.label(g,"hq"),Hotkeys.label(g,"idle"),Hotkeys.label(g,"idle",Hotkeys.SHIFT),Hotkeys.label(g,"idle",Hotkeys.CTRL),Hotkeys.label(g,"workforce"),Hotkeys.label(g,"hero")]+(" • "+Hotkeys.label(g,"finder")+" build finder." if Hotkeys.bound(g,"finder") else " • Build finder button with selected workers.")

func production_help():
 return "F2 Tech tree, F5 nation. %s active • %s waiting • %s idle."%[Hotkeys.label(g,"production"),Hotkeys.label(g,"production",Hotkeys.SHIFT),Hotkeys.label(g,"production",Hotkeys.CTRL)]

# The original short manual is now categorized, with actual controls and
# local setup features. Key family labels are always live.
func manual_sections()->Array:
 return [
  {"name":"Controls","rows":[
   ["COMMAND","Right-click to move, gather or attack. X then click to attack-move. Shift queues orders."],
   ["FORMATIONS","Select an own squad or multiple mobile units. Hold right-click on empty ground and drag to choose facing, or hold on a selected unit to turn in place. For several squads or units, drag farther for a wider line, back inward for more rows. Hold Shift at press to queue; release confirms; Esc cancels. A quick right-click stays normal."],
   ["FIND",finding_help()],
   ["GROUPS","Ctrl+number or Ctrl-click saves. Ctrl+Shift adds to the group; Shift selects in addition. Double-tap centers. Right-click a group slot clears it."],
   ["CITY VIEWS","Click Views beside the group strip. Ctrl+Alt+1–4 or + saves the current camera; Alt+1–4 or click recalls it. Ctrl-click a view saves; right-click clears. Returning to Groups leaves all shortcuts available. Active player views keep the fixed zoom and reset each match."],
   ["CAMERA","Arrow keys, screen edges, middle drag or the minimap move the view. Space or P pauses a local match. F11 toggles fullscreen."],
   ["ALERTS","Click a report to jump there. F4 returns to the latest attack. F3 shows commanders and resource gifts; F6 opens scores."],
   ["CITY JOURNAL","Open City Journal here or from Economy needs. It remembers received civilian reports in this session only; filter/search, mark read or locate the original report coordinate. Read status does not mute live alerts."]]},
  {"name":"Economy","rows":[
   ["GATHERING","Assign workers to food, timber and steel. One farmer per field. Houses add population and taxes."],
   ["RESEARCH GUIDE","Open F2, then Research guide. Search names, sites, effects and live status with Ctrl+F; filter by program and availability. Select a row for current prerequisites, affordability, progress, effects and related research links. Locate only selects the existing research site. In Standard Solo/Watch, Municipal Works improves eligible civilian construction and repairs through paid University studies; Freight Logistics improves subsequent genuine road/sea freight pickups through paid Market/Naval Yard studies."],
   ["ECONOMY NEEDS",(Hotkeys.label(g,"needs")+", " if Hotkeys.bound(g,"needs") else "")+"Shift-click Population or open Needs from the workforce dashboard to inspect idle workers, housing, blocked routes and actual worker recruitment issues. The indicator is optional."],
   ["WORKFORCE","Use %s or Ctrl-click population to inspect worker groups. Select or Locate a category; neither sends an order."%Hotkeys.label(g,"workforce")],
   ["MARKET","Auto sell retains a chosen amount; Auto buy tops up a shortfall. Keep Money reserves a cash floor. Both are optional, and trades use the live market price."],
   ["OIL & TRADE","Drag pipes from pump to refinery. Link markets with roads and send a trade truck to the other market; cargo vessels trade between ports."],
   ["FREIGHT",(Hotkeys.label(g,"freight")+" opens your private freight routes." if Hotkeys.bound(g,"freight") else "Use Freight in this manual tab to open your private routes.")+" Select, locate or return to a route’s home terminal without issuing movement orders."],
   ["POWERBOOK","In Standard Solo, open Powerbook beneath the match objective. Genuine raw worker deliveries earn Influence. Unlock powers permanently, then cast on game-time cooldowns. Advanced match settings offer Expanded Powerbook for every seat in Standard Solo/Watch; Watch is read-only."]]},
  {"name":"Production","rows":[
   ["PRODUCTION",production_help()],
   ["QUEUES","Train: click one; Shift-click up to five; Ctrl+Shift-click up to 25 total for eligible training across selected facilities. Research is one order. Leave exits clear. Click a paid queue entry to cancel and refund it."],
   ["CONSTRUCTION",(Hotkeys.label(g,"finder")+" opens the search and category finder with selected workers" if Hotkeys.bound(g,"finder") else "Use Find construction with selected workers")+"; choose a building, then place it normally. Paid plans can be crossed before work begins; builders need a cleared site. Select an unfinished civilian site and toggle Construction priority to prefer it when a free builder completes an assigned project."],
   ["ASSIGN IDLE","In Standard Solo, Workforce → Assign idle issues a one-time civilian gathering order. Choose Food, Timber or Steel and up to 5, 10, 25 or 50 currently idle workers. Only visible reachable nearby sources with an own drop-off are considered; other orders stay unchanged."],
   ["CIVIC BUDGET","Open Civic Budget from Workforce or Economy needs. Add future civilian purchases to compare normal prices against current stock. No resources are reserved, no orders are issued."],
   ["CIVIC SITES","Open Civic Sites from Workforce or Economy needs to inspect your existing civilian buildings by type, unfinished state, queues and waiting jobs. Select or Locate issues no orders."],
   ["HOUSING BLOCKS","In Standard Solo, choose House or Apartment complex and Ctrl-drag a block of up to 16 sites. Leave one-tile lanes; all sites must be clear and affordable. Shift queues the block."],
   ["INVOKER","Standard Solo fantasy option: install a Sanctuary Charter at a University, then train one Invoker. Personal Faith recovers over time. Lantern Hush slows labor; Stonewake weakens civilian sites; Tidemirror slows fishing and handling on water; Mending Light restores your own completed civilian sites. All require concentration and spare Sanctuary areas. Archive research extends protection and doubles nearby Faith recharge."],
   ["HERO","Use %s or the hero portrait. Nearby civilian deliveries develop leadership; resting leadership supports the economy. Community Workday becomes available at level two."%Hotkeys.label(g,"hero")],
   ["AIR","Select the airfield to use its existing individual or group controls and automatic return/service. Click Traffic on the airfield roster or use Airfield traffic in this tab to inspect all current own assigned berths, reserved orders and reported runway phases. Locate only; no flight orders."],
   ["DEFENSE","Pair anti-air with armor. Two of your SAM batteries within 12 tiles of impact intercept a nuke."]]},
  {"name":"Match","rows":[
   ["VICTORY",victory_help()],
   ["PROSPERITY","In this economy race, genuine deliveries, trade income, pumping and taxes count. Gifts, starting stock, refunds and market swaps do not."],
   ["ALLIES","Shift+Enter for team chat. Alt-click, Alt-right-click and Alt-Shift-click send attack, defend and help pings. The F3 panel allows supply gifts."],
   ["LOCAL SETUP","Choose starting supplies, workforce, AI growth targets and gathering pace under Advanced Player or Match-wide settings. Standard also offers finite natural deposit capacity. Set a map seed to repeat the world; an optional secondary deadline scores standing assets if the primary goal is not met. Presets remember settings; Share setup exports a reusable code."],
   ["DISPLAY","Change keyboard shortcuts, economy alerts, ground appearance, field atmosphere and health contrast in Options. These are local preferences, not game rules."]]},
  {"name":"Watch","rows":[
   ["SEATS","Number keys 1–0 follow seats 1–10. Shift+1 and Shift+2 follow seats 11 and 12. N advances to the next player."],
   ["CAMERA","Drag to pan, wheel to zoom, C toggles the camera director. Manual panning switches the director off; C enables it again."],
   ["BOOKMARKS","Ctrl+1–4 save a camera view; Alt+1–4 recall it. These are local to this match."],
   ["PLAYBACK","Space or P pauses; [ and ] change speed. F10 hides the interface for clean recording; F10 or Esc restores it."],
   ["OBSERVING","The standings use public observer information; private management actions are unavailable while watching. F1 remains available in the ordinary observer view."]]}
 ]

func manual_layout()->Dictionary:
 var signature=[g.size,Hotkeys.bindings(g).duplicate(true),victory_help()]
 if manual_cache_key!=signature:
  regions.clear()
  manual_cache_key=signature
  manual_cache=Manual.calculate(g.size,manual_sections(),FACE)
 return manual_cache

func manual_select(section,subpage=0):
 var groups=manual_layout().groups
 manual_section=clampi(section,0,groups.size()-1)
 manual_page=clampi(subpage,0,groups[manual_section].pages.size()-1)
 regions.clear()
 if g.hud.has_method("queue_redraw"):g.hud.queue_redraw()

func manual_step(direction):
 var groups=manual_layout().groups
 manual_section=clampi(manual_section,0,groups.size()-1)
 manual_page=clampi(manual_page,0,groups[manual_section].pages.size()-1)
 if direction<0:
  if manual_page>0:manual_select(manual_section,manual_page-1)
  elif manual_section>0:manual_select(manual_section-1,groups[manual_section-1].pages.size()-1)
 elif direction>0:
  if manual_page+1<groups[manual_section].pages.size():manual_select(manual_section,manual_page+1)
  elif manual_section+1<groups.size():manual_select(manual_section+1)

func manual_nav_button(r,text,step,enabled):
 if enabled:button(r,text,["manual_step",step])
 else:
  g.hud.draw_rect(r,Color("101c24"),true)
  g.hud.draw_rect(r,LINE,false,1.)
  g.hud.draw_string(FACE,Vector2(r.position.x,r.get_center().y+5),text,HORIZONTAL_ALIGNMENT_CENTER,r.size.x,13,DIM)

func manual_panel():
 var layout=manual_layout()
 var frame=layout.frame
 var body=layout.body
 var footer=layout.footer
 var groups=layout.groups
 manual_section=clampi(manual_section,0,groups.size()-1)
 manual_page=clampi(manual_page,0,groups[manual_section].pages.size()-1)
 var current=groups[manual_section].pages[manual_page]
 var index=manual_page
 for j in manual_section:index+=groups[j].pages.size()
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(frame.position.x,frame.position.y,frame.size.x,frame.size.y,INK)
 g.hud.draw_rect(frame,LINE,false,1.)
 g.box(frame.position.x,frame.position.y,frame.size.x,2,GOLD)
 label("Field manual",frame.position.x+20,frame.position.y+37,300,GOLD,26,TITLE)
 label("Quick reference",frame.position.x+320,frame.position.y+35,180,DIM,15)
 button(Rect2(frame.end.x-145,frame.position.y+12,125,30),"Close   Esc",["page","help"])
 if manual_section==0 and journal.available():button(Rect2(frame.end.x-285,frame.position.y+12,130,30),"City Journal",["page",CityJournal.PAGE])
 if manual_section==1 and workers_available():button(Rect2(frame.end.x-285,frame.position.y+12,130,30),"Freight"+("   "+Hotkeys.label(g,"freight") if Hotkeys.bound(g,"freight") else ""),["page","freight"])
 if manual_section==3 and scenario_ui.available():button(Rect2(frame.end.x-285,frame.position.y+12,130,30),"Scenario objectives",["page",ScenarioObjectives.PAGE])
 if manual_section==2 and traffic_available():button(Rect2(frame.end.x-285,frame.position.y+12,130,30),"Airfield traffic",["page","airports"])
 for j in groups.size():button(layout.tab_rects[j],groups[j].name,["manual_tab",j],j==manual_section,14)
 var y=body.position.y
 for row in current:
  g.box(body.position.x,y,body.size.x,1,LINE)
  var baseline=y+8+FACE.get_ascent(Manual.BODY_SIZE)
  label(row.title+(" …" if row.continued else ""),body.position.x+3,baseline,layout.title_width-6,GOLD,Manual.LABEL_SIZE)
  for j in row.lines.size():
   label(row.lines[j],body.position.x+layout.title_width+12,baseline+j*layout.line_height,layout.text_width,TEXT,Manual.BODY_SIZE)
  y+=row.height
 g.box(footer.position.x,footer.position.y-8,footer.size.x,1,LINE)
 manual_nav_button(Rect2(footer.position,Vector2(112,footer.size.y)),"‹ Previous",-1,index>0)
 manual_nav_button(Rect2(Vector2(footer.end.x-112,footer.position.y),Vector2(112,footer.size.y)),"Next ›",1,index+1<layout.total)
 var status="Page %d / %d   •   Tabs, arrows, PgUp/PgDn or wheel   •   F1 / Esc closes"%[index+1,layout.total]
 g.hud.draw_string(FACE,Vector2(footer.position.x+122,footer.get_center().y+5),status,HORIZONTAL_ALIGNMENT_CENTER,footer.size.x-244,13,DIM)
