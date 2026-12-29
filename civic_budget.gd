extends RefCounted
## An advisory, own-seat civilian capital plan. No order or reserve is sent.
const PAGE="budget"
const KINDS=["worker","home","flats","office","farm","field","lumber","mine","market","university","townCenter"]
const LIMIT=99
const RES=["Food","Timber","Steel","Oil","Money"]
const TITLE=preload("res://ui/LiberationSerif-Bold.ttf")
const GOLD=Color("ecc883")
const TEXT=Color("eef4f5")
const DIM=Color("a1b7c2")
const RED=Color("ff806d")
const GREEN=Color("88e2b9")
const INK=Color("0c1922fa")
const LINE=Color("38515b")
var g
var desk_ref:WeakRef
var desk:
 get:return desk_ref.get_ref()
var counts={}
var seat=-1
var selected=0
var drawn_size=Vector2.ZERO
var drawn_seat=-1
var release=false

func _init(game,owner):g=game;desk_ref=weakref(owner)
func reset():
 counts.clear();seat=-1;selected=0;drawn_size=Vector2.ZERO;drawn_seat=-1
func current_seat()->int:
 return int(g.session.get("seat",-1))
func available()->bool:
 if not g.economy_needs_allowed():return false
 var players=g.session.get("players",[])
 var who=current_seat()
 return players is Array and who>=0 and who<players.size() and players[who] is Dictionary and players[who].has("civ")
func opened():
 if seat!=current_seat():reset();seat=current_seat()
 drawn_size=Vector2.ZERO;drawn_seat=-1
func closed():
 drawn_size=Vector2.ZERO;drawn_seat=-1
static func amount(value)->bool:
 return (value is float or value is int) and is_finite(value) and value>=0 and value==floor(value)
static func normal_price(d:Dictionary,civ:int)->Array:
 var prices=d.get("prices",[])
 if not prices is Array or civ<0 or civ>=prices.size():return []
 var source=prices[civ]
 if not source is Array or source.is_empty() or source.size()>RES.size() or not source.all(amount):return []
 var out=[0,0,0,0,0]
 for r in source.size():out[r]=int(source[r])
 return out
static func supported(k:String,d:Dictionary)->bool:
 if not k in KINDS or d.get("k","")!=k:return false
 return (k=="worker" and d.get("category","")=="Civil" and not d.get("b",false)) or (d.get("category","")=="Economy" and d.get("b",false))
static func quote(types:Dictionary,civ:int,state:Dictionary,stock_requests:Dictionary,current_units:Dictionary,who:int)->Dictionary:
 var rows=[]
 var total=[0,0,0,0,0]
 var unquoted=0
 var locked=0
 var count=0
 var worker_offered=false
 for u in current_units.values():
  if u is Array and u.size()>17 and int(u[2])==who and u[7]>0 and u[9]==0 and u[17] is Array and "worker" in u[17]:
   worker_offered=true;break
 var locks=state.get("locks",null)
 for k in KINDS:
  var d=types.get(k,{})
  if not d is Dictionary or not supported(k,d):continue
  var q=clampi(int(stock_requests.get(k,0)),0,LIMIT)
  var per=normal_price(d,civ)
  var reason=""
  if not locks is Dictionary:reason="Prerequisite state unavailable"
  elif locks.has(k):reason=str(locks[k])
  elif int(d.get("age",0))>int(state.get("era",-1)):reason="Requires a later epoch"
  elif k=="worker" and not worker_offered:reason="No completed site offering workers"
  if q>0:
   count+=q
   if per.is_empty():unquoted+=q
   else:
    for r in RES.size():total[r]+=q*per[r]
   if not reason.is_empty():locked+=q
  rows.append({"kind":k,"name":str(d.get("name",k)),"count":q,"unit":per,"reason":reason})
 var stock=state.get("stock",[])
 var known=stock is Array and stock.size()==RES.size() and stock.all(amount) and not state.get("god",false)
 var balance=[]
 if known and unquoted==0:
  for r in RES.size():balance.append(int(stock[r])-total[r])
 var workers=clampi(int(stock_requests.get("worker",0)),0,LIMIT)
 return {"rows":rows,"total":total,"balance":balance,"stock":stock if known else [],"count":count,"unquoted":unquoted,"locked":locked,"workers":workers}
func current()->Dictionary:
 if not available() or seat!=current_seat():return {}
 return quote(g.db.get("types",{}),int(g.session.players[seat].civ),g.state,counts,g.units,seat)
func modify(k:String,delta:int):
 if not available() or desk.page!=PAGE or seat!=current_seat():return
 var d=g.db.get("types",{}).get(k,{})
 if not d is Dictionary or not supported(k,d):return
 var v=clampi(int(counts.get(k,0))+delta,0,LIMIT)
 if v==0:counts.erase(k)
 else:counts[k]=v
 selected=KINDS.find(k)
 desk.regions.clear()
func key(e:InputEventKey)->bool:
 if not available() or seat!=current_seat():desk.toggle(PAGE);reset();return true
 if e.ctrl_pressed or e.alt_pressed or e.meta_pressed:return true
 match e.keycode:
  KEY_ESCAPE:desk.toggle(PAGE)
  KEY_UP: selected=posmod(selected-1,KINDS.size())
  KEY_DOWN: selected=posmod(selected+1,KINDS.size())
  KEY_LEFT,KEY_MINUS,KEY_KP_SUBTRACT:modify(KINDS[selected],-5 if e.shift_pressed else -1)
  KEY_RIGHT,KEY_EQUAL,KEY_KP_ADD:modify(KINDS[selected],5 if e.shift_pressed else 1)
 return true
func mouse(e:InputEventMouseButton)->bool:
 if release and e.button_index==MOUSE_BUTTON_LEFT:
  release=false
  if not e.pressed:return true
 if desk.page!=PAGE:return false
 if not available() or seat!=current_seat():desk.toggle(PAGE);reset();return true
 if not e.pressed or e.button_index!=MOUSE_BUTTON_LEFT:return true
 if drawn_size!=g.size or drawn_seat!=current_seat():return true
 release=true
 for item in desk.regions:
  if not item[0].has_point(e.position):continue
  var a=item[1]
  match a[0]:
   "page":desk.toggle(a[1]);release=true
   "budget_adjust":modify(str(a[1]),int(a[2])*(5 if e.shift_pressed else 1))
   "budget_clear":counts.clear();desk.regions.clear()
  break
 return true
func panel():
 if not available() or current_seat()!=seat:desk.toggle(PAGE);reset();return
 var now=current()
 drawn_size=g.size;drawn_seat=seat
 var w=minf(960.,g.size.x-32.)
 var h=530.
 var x=floorf((g.size.x-w)*.5)
 var y=floorf((g.size.y-h)*.5)
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(x,y,w,h,INK);g.hud.draw_rect(Rect2(x,y,w,h),LINE,false,1.)
 g.box(x,y,w,2,GOLD)
 x+=18;w-=36
 desk.label("Civic Budget",x,y+35,w-330,GOLD,27,TITLE)
 desk.button(Rect2(x+w-321,y+12,101,28),"Workforce",["page","workers"])
 desk.button(Rect2(x+w-214,y+12,94,28),"Needs",["page","needs"])
 desk.button(Rect2(x+w-114,y+12,114,28),"Close Esc",["page",PAGE])
 desk.label("Plan future civilian purchases. Current normal unit prices; nothing is reserved or ordered.",x,y+60,w,TEXT,14)
 var rw=(w-510.)/5.
 var start=x+302
 var flag=x+w-196
 desk.label("Civilian project",x+7,y+84,190,DIM,13)
 desk.label("Quantity",x+205,y+84,92,DIM,13)
 for r in RES.size():desk.label(RES[r],start+r*(rw+2.),y+84,rw,DIM,13)
 desk.label("Current prerequisites",flag,y+84,196,DIM,13)
 var reason=""
 for i in now.rows.size():
  var row=now.rows[i]
  var yy=y+91+i*25.
  var active=KINDS[selected]==row.kind
  g.box(x,yy,w,24,Color("274049") if active else Color("172c37") if i%2==0 else Color("10222c"))
  desk.label(row.name,x+7,yy+17,195,TEXT,13)
  desk.button(Rect2(x+202,yy+1,25,22),"−",["budget_adjust",row.kind,-1])
  desk.label(str(row.count),x+232,yy+17,37,GOLD if row.count else DIM,14)
  desk.button(Rect2(x+271,yy+1,25,22),"+",["budget_adjust",row.kind,1])
  for r in RES.size():
   var value="?" if row.unit.is_empty() else str(row.unit[r]) if row.unit[r]>0 else "—"
   desk.label(value,start+r*(rw+2.),yy+17,rw,TEXT,13)
  desk.label("Check site/placement" if row.reason.is_empty() else "Locked / unavailable",flag,yy+17,196,DIM if row.reason.is_empty() else RED,12)
  if active:reason=row.reason if not row.reason.is_empty() else "No reported prerequisite block; placement, capacity and queues are not checked."
 var base=y+382
 desk.label("Selected: "+reason,x,base,w,GOLD,13)
 var sum_rows=[["Planned normal cost",now.total],["Available stock",now.stock],["Stock after plan",now.balance]]
 for j in sum_rows.size():
  var yy=base+23+j*22.
  desk.label(sum_rows[j][0],x+7,yy,286,TEXT,14)
  for r in RES.size():
   var values=sum_rows[j][1]
   var value="—" if values.is_empty() else str(values[r])
   desk.label(value,start+r*(rw+2.),yy,rw,RED if j==2 and not values.is_empty() and values[r]<0 else GREEN if j==2 and not values.is_empty() else TEXT,14)
 var capacity=""
 if amount(g.state.get("used")) and amount(g.state.get("pending")) and amount(g.state.get("cap")):
  capacity="Workers: %d requested / %d current free slots (planned housing not counted)."%[now.workers,maxi(0,int(g.state.cap)-int(g.state.used)-int(g.state.pending))]
 if not capacity.is_empty():desk.label(capacity,x,y+460,w-128,DIM,12)
 var status="%d planned · %d prerequisite-blocked · paid jobs already deducted"%[now.count,now.locked]
 if now.unquoted:status+=" · %d unquoted"%now.unquoted
 if g.state.get("god",false):status="God mode: actual orders are free; reference-price plan only (stock hidden)."
 desk.label(status,x,y+479,w-124,DIM,13)
 desk.button(Rect2(x+w-117,y+454,117,32),"Clear plan",["budget_clear"])
 desk.label("↑/↓ choose · +/− adjust · Shift ×5 · Draft stays only for this match; no automatic orders.",x,y+508,w,DIM,13)
