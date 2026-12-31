extends RefCounted
## Seat-scoped purely local presentation. The authoritative event list is
## derived from authored occurrences, never input commands or camera state.
const FORMAT="age-of-nukes-scenario-triggers"
const PAGE="scenario_objectives"
const FACE=preload("res://ui/OpenSans-Semibold.ttf")
const Manual=preload("res://field_manual.gd")
const INK=Color("12212bf5")
const GOLD=Color("ecc883")
const TEXT=Color("eef4f5")
const DIM=Color("a1b7c2")
var g
var scope=[]
var seen_tick=-1
var accepted_tick=-1
var receipt=0
var records=[]
var source=null
var declared=false
var active_id=""
var hit_regions=[]
var draw_scope=[]
var release=false
var status=""
func _init(game):g=game
static func whole(v,lo:int,hi:int)->bool:
 return (v is int or v is float) and is_finite(v) and v==floor(v) and v>=lo and v<=hi
static func read(packet,seat:int,seats:int,edge:int,version:int)->Dictionary:
 if version!=7 or seat<0 or seat>=seats or edge<184 or edge>448 or not packet is Dictionary or not whole(packet.get("scenarioObjectiveSeat"),seat,seat) or not whole(packet.get("tick"),0,2147483647):return {}
 var r=packet.get("scenarioObjectives")
 if not r is Dictionary or r.get("format")!=FORMAT or r.get("version")!=4 or not r.has("cues") or not r.cues is Array or r.cues.size()>256:return {}
 var ids={};var prior=0
 for e in r.cues:
  if not e is Dictionary or e.size()!=6 or not e.has_all(["id","title","text","tick","durationTicks","target"]):return {}
  if not e.id is String or e.id.length()!=64 or not e.id.is_valid_hex_number(false) or e.id.begins_with("+") or e.id.begins_with("-") or e.id!=e.id.to_lower() or ids.has(e.id):return {}
  if not e.title is String or e.title.is_empty() or e.title.length()>48 or not e.text is String or e.text.is_empty() or e.text.length()>160:return {}
  if not whole(e.tick,maxi(1,prior),int(packet.tick)) or not whole(e.durationTicks,10,300):return {}
  prior=int(e.tick);ids[e.id]=true
  if e.target!=null:
   if not e.target is Array or e.target.size()!=2:return {}
   for x in e.target:
    if not (x is int or x is float) or not is_finite(x) or x<.5 or x>=edge or x!=floor(x)+.5:return {}
 return {"records":r.cues}
func match_scope()->Array:
 var hash=str(g.session.get("scenarioHash",""));var seat=g.session.get("seat",-1)
 if hash.length()!=64 or not hash.is_valid_hex_number(false) or hash.begins_with("+") or hash.begins_with("-") or not whole(seat,0,11) or int(g.session.get("scenarioVersion",0))!=7:return []
 return [hash,int(seat)]
func packet_data(packet)->Dictionary:
 var key=match_scope()
 if key.is_empty() or g.session.get("stress",false) or not is_instance_valid(g.vis):return {}
 return read(packet,key[1],g.session.get("players",[]).size(),int(g.vis.mapn),int(g.session.get("scenarioVersion",0)))
func reset():
 scope=[];seen_tick=-1;accepted_tick=-1;receipt+=1;records=[];source=null;declared=false;active_id="";hit_regions=[];draw_scope=[];release=false;status=""
func invalidate():
 active_id="";accepted_tick=-1;records=[];source=null;declared=false;status=""
func receive(packet,_previous):
 receipt+=1
 var key=match_scope();var data=packet_data(packet)
 if key.is_empty() or data.is_empty():
  if not key.is_empty() and whole(packet.get("tick"),0,2147483647):scope=key;seen_tick=maxi(seen_tick,int(packet.tick))
  invalidate();return
 var tick=int(packet.tick);var first=scope.is_empty();var switched=not first and key!=scope
 if switched:active_id="";seen_tick=-1
 scope=key;accepted_tick=tick;records=data.records.duplicate(true);source=packet;declared=true
 var blocked=packet.has("correction") or packet.get("reconnecting",0) or packet.get("dead",false) or int(packet.get("win",-1))!=-1 or g.watch.on()
 if blocked or switched or tick<seen_tick:
  active_id="";seen_tick=maxi(seen_tick,tick);return
 var baseline=seen_tick
 if first:
  # A fresh opening may arrive in the first few ticks. Resume/replay or
  # late first snapshots never resurrect old timed titles.
  if g.session.get("scenarioCueResume",false)==true or int(g.session.get("from",0))>0 or tick>5:baseline=tick
  else:baseline=0
 if tick>seen_tick:
  for e in records:
   if int(e.tick)>baseline and tick-int(e.tick)<=10 and tick<int(e.tick)+int(e.durationTicks):active_id=e.id
  seen_tick=tick
 if not g.scenario_cue_banners:active_id=""
 if not active_id.is_empty():
  var entry=find(active_id)
  if entry.is_empty() or tick>=int(entry.tick)+int(entry.durationTicks):active_id=""
func current()->bool:
 return declared and not scope.is_empty() and scope==match_scope() and g.page=="game" and g.state is Dictionary and int(g.state.get("tick",-1))==accepted_tick and not g.state.has("correction") and is_same(g.state,source) and whole(g.state.get("scenarioObjectiveSeat"),scope[1],scope[1]) and g.state.has("scenarioObjectives") and g.state.scenarioObjectives is Dictionary and g.state.scenarioObjectives.has("cues")
func find(id:String)->Dictionary:
 for e in records:
  if e.id==id:return e
 return {}
func allowed()->bool:
 return current() and not g.watch.on() and not g.showing_menu and not g.chatting and g.results_tab<0 and not g.deck.tree_open and not g.over() and not g.state.get("reconnecting",0) and g.place.is_empty() and g.intent.is_empty() and not g.attack and not g.choosing_rally and not g.dragging and not g.pan and not g.minimoving and not is_instance_valid(g.hero_choice_modal)
func active()->Dictionary:
 if not allowed() or not g.scenario_cue_banners or active_id.is_empty():return {}
 var e=find(active_id)
 return e if not e.is_empty() and accepted_tick<int(e.tick)+int(e.durationTicks) else {}
func target_allowed(entry:Dictionary)->bool:
 if not allowed() or not g.scenario_cue_links or entry.is_empty() or entry.get("target")==null:return false
 var target=Vector2(float(entry.target[0]),float(entry.target[1]))
 var im=g.vis.visibility
 return im is Image and im.get_width()==g.vis.mapn and im.get_height()==g.vis.mapn and Rect2(Vector2.ZERO,Vector2.ONE*g.vis.mapn).has_point(target) and im.get_pixelv(Vector2i(target)).r>=.999
func fresh(id:String,stamp:int,key:Array,sequence:int)->Dictionary:
 if not current() or key!=scope or stamp!=accepted_tick or sequence!=receipt:return {}
 var data=packet_data(g.state)
 for e in data.get("records",[]):
  if e.id==id:return e
 return {}
func view_area(id:String,stamp:int,key:Array,sequence:int)->bool:
 var e=fresh(id,stamp,key,sequence)
 if not target_allowed(e):return false
 var target=Vector2(float(e.target[0]),float(e.target[1]))
 if g.desk.page==PAGE:g.desk.toggle(PAGE)
 elif not g.desk.page.is_empty():return false
 g.center_at(target)
 # User chose the view. Do not take their camera again.
 return true
func dismiss(id:String,stamp:int,key:Array,sequence:int)->bool:
 var event=fresh(id,stamp,key,sequence)
 if event.is_empty() or not allowed() or event.id!=active_id:return false
 active_id="";return true
func preference(key:String):
 if not current():return
 var old=g.scenario_cue_banners if key=="banners" else g.scenario_cue_links
 if g.set_scenario_cue_preference(key,not old):
  status=""
  if key=="banners" and old:active_id=""
 else:status="Could not save the local cue preference; previous choice kept."
func banner():
 hit_regions=[];draw_scope=[]
 if not g.desk.page.is_empty():return
 var e=active()
 if e.is_empty():return
 # The two HUD side rails are 246 and 299px. Center cue in the remaining
 # gap; no hit region on its body, only two explicit controls.
 var left=254.;var right=g.size.x-307.;var width=minf(540.,right-left)
 if width<288.:return
 var x=(left+right-width)*.5;var y=76.
 var title=Manual.wrap_words(e.title,width-24,FACE,15)
 var body=Manual.wrap_words(e.text,width-24,FACE,13)
 if title.size()>2 or body.size()>5:return
 var height=14.+title.size()*19.+body.size()*17.+38.
 if y+height>g.size.y-g.panel_y-10:return
 g.box(x,y,width,height,INK);g.hud.draw_rect(Rect2(x,y,width,height),GOLD,false,1.)
 var yy=y+18.
 for line in title:
  g.desk.label(line,x+12,yy,width-24,GOLD,15);yy+=19.
 for line in body:
  g.desk.label(line,x+12,yy,width-24,TEXT,13);yy+=17.
 var buttons_y=y+height-31
 var dismiss=Rect2(x+width-92,buttons_y,80,24)
 g.desk.button(dismiss,"Dismiss",["cue_dismiss",e.id],false,12)
 hit_regions.append([dismiss,"dismiss",e.id])
 if target_allowed(e):
  var link=Rect2(x+12,buttons_y,96,24)
  g.desk.button(link,"View area",["cue_view",e.id],false,12)
  hit_regions.append([link,"view",e.id])
 draw_scope=[scope.duplicate(),accepted_tick,g.size,receipt]
func mouse(e)->bool:
 if e.button_index!=MOUSE_BUTTON_LEFT:return false
 if release:
  release=false
  if not e.pressed:return true
 if not e.pressed or not g.desk.page.is_empty():return false
 for hit in hit_regions:
  if not hit[0].has_point(e.position):continue
  # Expire a stale rendered button without falling through to the map.
  release=true
  if e.alt_pressed or e.ctrl_pressed or e.meta_pressed or e.shift_pressed:return true
  if draw_scope.size()!=4 or draw_scope[2]!=g.size:return true
  var event=fresh(str(hit[2]),int(draw_scope[1]),draw_scope[0],int(draw_scope[3]))
  if event.is_empty() or not allowed() or event.id!=active_id:return true
  if hit[1]=="dismiss":dismiss(event.id,int(draw_scope[1]),draw_scope[0],int(draw_scope[3]))
  else:view_area(event.id,int(draw_scope[1]),draw_scope[0],int(draw_scope[3]))
  hit_regions=[];draw_scope=[]
  return true
 return false
