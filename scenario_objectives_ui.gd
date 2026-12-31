extends RefCounted
## Actual scenario trigger report, scoped to the seat stamped by the local
## match service. Never reconstruct hidden objectives, conditions or grants.
const Manual=preload("res://field_manual.gd")
const CuePresentation=preload("res://scenario_cues_ui.gd")
const FACE=preload("res://ui/OpenSans-Semibold.ttf")
const TITLE=preload("res://ui/LiberationSerif-Bold.ttf")
const FORMAT="age-of-nukes-scenario-triggers"
const PAGE="scenario_objectives"
const GOODS=["Food","Timber","Steel","Oil","Money"]
const INK=Color("0c1922fa")
const GOLD=Color("ecc883")
const TEXT=Color("eef4f5")
const DIM=Color("a1b7c2")
const GREEN=Color("88e2b9")
const LINE=Color("38515b")

var g
var cue_presenter
var source=null
var source_seat=-1
var source_report=null
var data={}
var tab=0
var offset=0
var page_count=1
var layout_key=[]
var layout_pages=[]

func _init(game):g=game;cue_presenter=CuePresentation.new(game)

static func whole(v)->bool:
 return (v is int or v is float) and is_finite(v) and v>=0 and v==floor(v)

static func read(packet,seat:int,seats:int,scenario_version:int=2)->Dictionary:
 if not packet is Dictionary or seat<0 or seat>=seats or not whole(packet.get("scenarioObjectiveSeat")) or int(packet.scenarioObjectiveSeat)!=seat or not whole(packet.get("tick")):return {}
 var report=packet.get("scenarioObjectives")
 if not report is Dictionary or report.get("format")!=FORMAT or (report.get("version")!=2 and not (scenario_version>=5 and report.get("version")==3) and not (scenario_version>=7 and report.get("version")==4)):return {}
 if not report.get("objectives") is Array or report.objectives.size()>16 or not report.get("messages") is Array or report.messages.size()>(256 if report.get("version")==4 else 64) or not report.get("authoredGrants") is Array or report.authoredGrants.size()!=5 or not report.has("outcome"):return {}
 var seen={}
 var count=0
 for obj in report.objectives:
  if not obj is Dictionary or not obj.get("id") is String or obj.id in seen or not obj.get("title") is String or not obj.get("description") is String or not obj.has("completedAt"):return {}
  if obj.id.length()>32 or obj.title.length()>80 or obj.description.length()>180:return {}
  seen[obj.id]=true
  if obj.completedAt!=null:
   if not whole(obj.completedAt) or obj.completedAt>packet.tick:return {}
   count+=1
 for message in report.messages:
  if not message is Dictionary or not message.get("title") is String or not message.get("text") is String or message.title.length()>48 or message.text.length()>160 or not whole(message.get("tick")) or message.tick>packet.tick:return {}
 for amount in report.authoredGrants:
  if not whole(amount):return {}
 var outcome=report.outcome
 if outcome!=null:
  if not outcome is Dictionary or not whole(outcome.get("tick")) or outcome.tick>packet.tick:return {}
  var winner=outcome.get("winner")
  if winner!=-2 and (not whole(winner) or winner>=seats):return {}
 return {"objectives":report.objectives,"messages":report.messages,"grants":report.authoredGrants,"outcome":outcome,"count":count}

func reset():
 source=null
 source_seat=-1
 source_report=null
 data={}
 tab=0
 offset=0
 page_count=1
 layout_key=[]
 layout_pages=[]

func current()->Dictionary:
 if g.page!="game" or not g.state is Dictionary or not g.state.has("scenarioObjectives") or not g.session.has("scenarioHash") or not g.session.has("seat") or g.session.get("stress",false):
  if source!=null or not data.is_empty():reset()
  return data
 var seat=int(g.session.seat)
 # The scope itself is rechecked even on an in-place packet edit.
 if not whole(g.state.get("scenarioObjectiveSeat")) or int(g.state.scenarioObjectiveSeat)!=seat:
  reset();return data
 var report=g.state.get("scenarioObjectives")
 if not is_same(source,g.state) or source_seat!=seat or not is_same(source_report,report):
  source=g.state
  source_seat=seat
  source_report=report
  data=read(g.state,seat,g.session.get("players",[]).size(),int(g.session.get("scenarioVersion",1)))
  layout_key=[]
 return data

func available()->bool:
 if current().is_empty():return false
 return not g.watch.clean() and not g.showing_menu and not g.chatting and g.results_tab<0 and not g.deck.tree_open

func snapshot(packet)->bool:
 # Desk receives packets before g.state is replaced. Catch invalid scope
 # even if an old click or modal is still visible until the next draw.
 if not g.session.has("seat") or packet.has("correction") or read(packet,int(g.session.seat),g.session.get("players",[]).size(),int(g.session.get("scenarioVersion",1))).is_empty():
  reset()
  return false
 return true

static func shortcut(e)->bool:
 return e.keycode==KEY_O and e.ctrl_pressed and e.shift_pressed and not e.alt_pressed and not e.meta_pressed

func reset_navigation():
 tab=0;offset=0;layout_key=[];layout_pages=[];page_count=1

func indicator_rect()->Rect2:
 var r=Rect2(8,40,238,28)
 if g.over() and r.intersects(g.result_rect()):r.position.y=g.result_rect().end.y+6
 return r

func indicator():
 if not available():return
 var r=indicator_rect()
 g.desk.button(r,"Objectives %d/%d  ·  Ctrl+Shift+O"%[data.count,data.objectives.size()],["page",PAGE],false,12)

static func elapsed(tick)->String:
 var seconds=floori(float(tick)/10.)
 return "%d:%02d"%[floori(float(seconds)/60.),seconds%60]

func choose_tab(index:int):
 if index<0 or index>(3 if cue_presenter.current() else 2) or not available():return
 tab=index;offset=0;layout_key=[];g.desk.regions.clear()

func scroll(delta:int):
 if not available():return
 offset=clampi(offset+delta,0,maxi(0,page_count-1))
 g.desk.regions.clear()

func key(e):
 if not available():
  close_stale()
  return
 if e.keycode==KEY_ESCAPE or shortcut(e):g.desk.toggle(PAGE)
 elif e.keycode in [KEY_LEFT,KEY_PAGEUP]:scroll(-1)
 elif e.keycode in [KEY_RIGHT,KEY_PAGEDOWN]:scroll(1)
 elif not (e.ctrl_pressed or e.alt_pressed or e.meta_pressed) and e.keycode in [KEY_1,KEY_2,KEY_3,KEY_4]:choose_tab(e.keycode-KEY_1)

func mouse(e):
 if not available():
  close_stale();return true
 if not e.pressed:return true
 if e.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN]:
  scroll(-1 if e.button_index==MOUSE_BUTTON_WHEEL_UP else 1)
  return true
 if e.button_index!=MOUSE_BUTTON_LEFT:return true
 for region in g.desk.regions:
  if not region[0].has_point(e.position):continue
  var action=region[1]
  match action[0]:
   "page":g.desk.toggle(PAGE)
   "scenario_tab":choose_tab(int(action[1]))
   "scenario_scroll":scroll(int(action[1]))
   "scenario_cue_pref":cue_presenter.preference(str(action[1]));g.desk.regions.clear()
   "scenario_cue_view":
    cue_presenter.release=true
    if not (e.alt_pressed or e.ctrl_pressed or e.meta_pressed or e.shift_pressed):cue_presenter.view_area(str(action[1]),int(action[2]),action[3],int(action[4]))
  break
 return true

func close_stale():
 reset()
 if g.desk.page==PAGE:
  g.desk.page=""
  g.desk.regions.clear()
  g.ui.visible=true

func _layout(body:Rect2):
 var signature=[source_seat,g.state.tick,tab,body.size,data,cue_presenter.records if tab==3 else [],g.scenario_cue_links if tab==3 else false]
 if layout_key==signature:return
 layout_key=signature
 var entries=[]
 if tab==0:
  for item in data.objectives:
   entries.append({"title":item.title,"text":item.description,"status":"Active" if item.completedAt==null else "Completed at "+elapsed(item.completedAt),"complete":item.completedAt!=null})
 elif tab==3:
  for i in range(cue_presenter.records.size()-1,-1,-1):
   var item=cue_presenter.records[i]
   entries.append({"title":item.title,"text":item.text,"status":"Presented at "+elapsed(item.tick),"complete":false,"cue_id":item.id,"cue_target":item.target})
 else:
  for i in range(data.messages.size()-1,-1,-1):
   var item=data.messages[i]
   entries.append({"title":item.title,"text":item.text,"status":"Received at "+elapsed(item.tick),"complete":false})
 var pages=[]
 var rows=[]
 var used=0.
 var text_width=body.size.x-24.
 for entry in entries:
  var title_lines=Manual.wrap_words(entry.title,text_width,FACE,16)
  var text_lines=Manual.wrap_words(entry.text,text_width,FACE,14) if entry.text!="" else []
  var height=18.+title_lines.size()*22.+text_lines.size()*19.+20.+(28. if entry.has("cue_id") and entry.cue_target!=null and g.scenario_cue_links else 0.)
  if not rows.is_empty() and used+height>body.size.y:
   pages.append(rows);rows=[];used=0.
  rows.append({"title":title_lines,"text":text_lines,"status":entry.status,"complete":entry.complete,"height":height,"cue_id":entry.get("cue_id","")})
  used+=height
 if not rows.is_empty() or pages.is_empty():pages.append(rows)
 layout_pages=pages
 page_count=pages.size()
 offset=mini(offset,page_count-1)

func _rows(body:Rect2):
 _layout(body)
 var y=body.position.y
 if layout_pages[offset].is_empty():
  g.desk.label("No reported objectives for this seat." if tab==0 else "No tutorial cues received." if tab==3 else "No authored messages received.",body.position.x+12,y+26,body.size.x-24,DIM,15)
 for i in layout_pages[offset].size():
  var row=layout_pages[offset][i]
  g.box(body.position.x,y,body.size.x,row.height-2,Color("172c37") if i%2==0 else Color("10222c"))
  var yy=y+22.
  for line in row.title:
   g.desk.label(line,body.position.x+12,yy,body.size.x-24,GOLD,16);yy+=22.
  for line in row.text:
   g.desk.label(line,body.position.x+12,yy,body.size.x-24,TEXT,14);yy+=19.
  g.desk.label(row.status,body.position.x+12,yy,body.size.x-24,GREEN if row.complete else DIM,13)
  if tab==3 and cue_presenter.target_allowed(cue_presenter.find(row.cue_id)):
   g.desk.button(Rect2(body.position.x+body.size.x-114,yy+4,102,24),"View area",["scenario_cue_view",row.cue_id,cue_presenter.accepted_tick,cue_presenter.scope.duplicate(),cue_presenter.receipt],false,12)
  y+=row.height

func _grants(body:Rect2):
 page_count=1;offset=0
 g.desk.label("Cumulative authored stock gifts (not earned income)",body.position.x+12,body.position.y+22,body.size.x-24,GOLD,15)
 for i in GOODS.size():
  var y=body.position.y+34+i*32
  g.box(body.position.x,y,body.size.x,30,Color("172c37") if i%2==0 else Color("10222c"))
  g.desk.label("%s: %d"%[GOODS[i],int(data.grants[i])],body.position.x+12,y+21,body.size.x-24,TEXT,15)
 var y=body.position.y+218
 g.desk.label("Authored outcome",body.position.x+12,y,body.size.x-24,GOLD,16)
 var outcome=data.outcome
 var text="No authored outcome reported."
 if outcome!=null:
  var winner=int(outcome.winner)
  text=("Draw" if winner==-2 else "Player %d"%[winner+1])+" · declared at "+elapsed(outcome.tick)
  if winner>=0:
   var name=str(g.session.players[winner].get("name","")).left(80)
   if not name.is_empty():text+=" · "+name
 for line in Manual.wrap_words(text,body.size.x-24,FACE,14):
  y+=20
  g.desk.label(line,body.position.x+12,y,body.size.x-24,TEXT,14)

func panel():
 if not available():
  close_stale();return
 var w=minf(920.,g.size.x-32.)
 var h=minf(500.,g.size.y-36.)
 var x=floorf((g.size.x-w)*.5)
 var y=floorf((g.size.y-h)*.5)
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(x,y,w,h,INK)
 g.hud.draw_rect(Rect2(x,y,w,h),LINE,false,1.)
 g.box(x,y,w,2,GOLD)
 x+=18;w-=36
 g.desk.label("Scenario objectives",x,y+37,300,GOLD,26,TITLE)
 g.desk.button(Rect2(x+w-112,y+12,112,28),"Close Esc",["page",PAGE])
 var seat=int(g.session.seat)
 var scope=("Following player %d"%[seat+1] if g.watch.on() else "Your player %d report"%[seat+1])+" · %d / %d complete · %d messages"%[data.count,data.objectives.size(),data.messages.size()]
 g.desk.label(scope,x,y+61,w,TEXT,14)
 var count=4 if cue_presenter.current() else 3
 if tab>=count:tab=0;offset=0;layout_key=[]
 var stride=minf(197.,w/4.) if count==4 else 197.
 for i in count:
  var title=["Objectives (1)","Messages (2)","Grants / outcome (3)","Tutorial cues (4)"][i]
  g.desk.button(Rect2(x+i*stride,y+73,stride-8,28),title,["scenario_tab",i],tab==i,13)
 var body=Rect2(x,y+114,w,h-160)
 if tab==3:
  g.desk.button(Rect2(x,y+108,150,26),"Banners: "+("On" if g.scenario_cue_banners else "Off"),["scenario_cue_pref","banners"],g.scenario_cue_banners,12)
  g.desk.button(Rect2(x+158,y+108,150,26),"Camera links: "+("On" if g.scenario_cue_links else "Off"),["scenario_cue_pref","links"],g.scenario_cue_links,12)
  g.desk.label(cue_presenter.status if not cue_presenter.status.is_empty() else "Local only · camera never moves without your click",x+316,y+126,w-316,DIM,12)
  body.position.y+=30;body.size.y-=30
 if tab==2:_grants(body)
 else:_rows(body)
 g.desk.label("Page %d / %d"%[offset+1,page_count],x,y+h-17,140,TEXT,13)
 if offset>0:g.desk.button(Rect2(x+148,y+h-39,92,27),"Previous",["scenario_scroll",-1])
 if offset+1<page_count:g.desk.button(Rect2(x+248,y+h-39,92,27),"Next",["scenario_scroll",1])
 g.desk.label("Read-only · current reported seat · no orders",x+w-330,y+h-17,330,DIM,12)
