extends RefCounted
## Explicit one-shot own idle civilian assignment. The engine revalidates
## every worker, source, visibility, connectivity and current drop-off.
const PAGE="assign_idle"
const RES=["food","timber","steel"]
const COUNTS=[5,10,25,50]
const GOLD=Color("ecc883")
const TEXT=Color("eef4f5")
const DIM=Color("a1b7c2")
const INK=Color("0c1922fa")
const LINE=Color("38515b")
const TITLE=preload("res://ui/LiberationSerif-Bold.ttf")
var g
var desk_ref:WeakRef
var desk:
 get:return desk_ref.get_ref()
var resource=0
var amount=0
var seat=-1
var drawn_size=Vector2.ZERO
var release=false
var pending=false
var prior_note=""
func _init(game,owner):g=game;desk_ref=weakref(owner)
func available()->bool:
 return g.economy_needs_allowed() and g.session.get("idleAssignment",false)==true and not g.session.get("online",false) and not g.session.has("scenarioHash") and int(g.session.get("seat",-1))==0
func reset():
 resource=0;amount=0;seat=-1;drawn_size=Vector2.ZERO;pending=false;prior_note=""
func opened():
 reset();seat=int(g.session.seat)
func closed():drawn_size=Vector2.ZERO
static func eligible(u,who:int)->bool:
 return u is Array and u.size()>=32 and u[1]=="worker" and int(u[2])==who and u[7]>0 and u[15]=="idle" and u[21]==0 and u[24] is Array and u[24].is_empty() and u[25]==0 and u[30] is Array and u[30].is_empty() and u[31]==""
func crew()->Array:
 if not available() or seat!=int(g.session.seat):return []
 var ids=[]
 for u in g.units.values():
  if eligible(u,seat):ids.append(int(u[0]))
 ids.sort()
 return ids
# The display needs a count, not a sorted allocation of every worker ID.
# Keep confirmation's fresh sorted crew() unchanged.
func crew_count()->int:
 if not available() or seat!=int(g.session.seat):return 0
 var count=0
 for u in g.units.values():
  if eligible(u,seat):count+=1
 return count

func send_order():
 if not available() or seat!=int(g.session.seat) or desk.page!=PAGE:return
 var ids=crew().slice(0,COUNTS[amount])
 if ids.is_empty():return
 pending=true;prior_note=str(g.state.get("note",""))
 g.send({"op":"command","data":{"kind":"assignIdle","what":RES[resource],"ids":ids,"x":0,"y":0,"target":COUNTS[amount],"queue":false,"attack":false}})
 desk.toggle(PAGE);release=true
func received(packet:Dictionary):
 if not pending or not available() or seat!=int(g.session.get("seat",-1)):return
 var note=str(packet.get("note",""))
 # The ordinary bridge supplies the result, including a zero-assignment
 # failure. Do not fabricate success on the click or repeat old notices.
 if note!=prior_note and (note=="No eligible idle workers." or ("idle worker" in note and "assigned to" in note and "remained idle." in note)):
  pending=false;g.deck.flash(note)
func key(e:InputEventKey)->bool:
 if not available() or seat!=int(g.session.seat):desk.toggle(PAGE);reset();return true
 if e.ctrl_pressed or e.alt_pressed or e.meta_pressed:return true
 match e.keycode:
  KEY_ESCAPE:desk.toggle(PAGE)
  KEY_LEFT:resource=posmod(resource-1,RES.size())
  KEY_RIGHT:resource=posmod(resource+1,RES.size())
  KEY_UP:amount=posmod(amount+1,COUNTS.size())
  KEY_DOWN:amount=posmod(amount-1,COUNTS.size())
 return true
func mouse(e:InputEventMouseButton)->bool:
 if release and e.button_index==MOUSE_BUTTON_LEFT:
  release=false
  if not e.pressed:return true
 if desk.page!=PAGE:return false
 if not available() or seat!=int(g.session.seat):desk.toggle(PAGE);reset();return true
 if not e.pressed or e.button_index!=MOUSE_BUTTON_LEFT:return true
 if drawn_size!=g.size:return true
 release=true
 for item in desk.regions:
  if not item[0].has_point(e.position):continue
  var a=item[1]
  match a[0]:
   "page":desk.toggle(a[1]);release=true
   "idle_res":resource=int(a[1])
   "idle_amount":amount=int(a[1])
   "idle_confirm":send_order()
  break
 return true
func panel():
 if not available() or seat!=int(g.session.seat):desk.toggle(PAGE);reset();return
 drawn_size=g.size
 var n=crew_count()
 var w=minf(640.,g.size.x-32.)
 var height=340.
 var x=floorf((g.size.x-w)*.5)
 var y=floorf((g.size.y-height)*.5)
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(x,y,w,height,INK);g.hud.draw_rect(Rect2(x,y,w,height),LINE,false,1.)
 g.box(x,y,w,2,GOLD)
 x+=18;w-=36
 desk.label("Assign idle workers",x,y+37,w-130,GOLD,27,TITLE)
 desk.button(Rect2(x+w-114,y+12,114,28),"Close Esc",["page",PAGE])
 desk.label("%d currently idle field workers; choose a resource and maximum crew."%n,x,y+63,w,TEXT,14)
 desk.label("1. Resource",x,y+91,w,GOLD,14)
 var rw=(w-12.)/3.
 for i in RES.size():desk.button(Rect2(x+i*(rw+6.),y+100,rw,32),RES[i].capitalize(),["idle_res",i],i==resource,15)
 desk.label("2. Up to",x,y+157,w,GOLD,14)
 var cw=(w-18.)/4.
 for i in COUNTS.size():desk.button(Rect2(x+i*(cw+6.),y+166,cw,32),str(COUNTS[i]),["idle_amount",i],i==amount,15)
 desk.label("Only visible reachable sources within 18 tiles, with a completed own drop-off.",x,y+220,w,DIM,13)
 desk.label("Workers without a valid job remain idle; busy workers and queues are left alone.",x,y+243,w,DIM,13)
 desk.label("No purchases or automatic repeated assignment. Normal gathering and delivery.",x,y+266,w,DIM,13)
 desk.button(Rect2(x,y+291,109,30),"Workforce",["page","workers"])
 if n>0:desk.button(Rect2(x+w-185,y+291,185,30),"Assign up to %d"%mini(n,COUNTS[amount]),["idle_confirm"],true,14)
 else:desk.label("No idle workers available",x+w-190,y+311,190,DIM,13)
