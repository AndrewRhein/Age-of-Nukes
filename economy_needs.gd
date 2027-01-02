extends RefCounted
# Private UI summary from own visible rows and existing population/recruitment
# facts. No estimates of future shortages, AI, automatic orders or world state.
const Board=preload("res://worker_board.gd")
const WORKER=1
const IDLE=2
const BLOCKED=4
const HOUSING=8
const EXIT=16
const SUPPLIES=32
const POPULATION=64
const FIELD_SUPPLIES=128
const TARGET_BITS={"idle":IDLE,"blocked":BLOCKED,"exit":EXIT,"supplies":SUPPLIES,"field_supplies":FIELD_SUPPLIES}
const CONFIRM_TICKS=12
const KEYS=["capacity","idle","blocked","exit","supplies","field_supplies"]
var first_seen={}
var current={}
var badge=0
var seat=-1
var tick=-1

func reset():
 first_seen.clear()
 current={}
 badge=0
 seat=-1
 tick=-1

static func read(cfg:ConfigFile)->bool:
 var value=cfg.get_value("options","economy_needs",true)
 return value if value is bool else true

static func write(cfg:ConfigFile,on:bool):
 cfg.set_value("options","economy_needs",on)

static func number(value)->bool:
 return (value is int or value is float) and is_finite(value)

static func summary()->Dictionary:
 return {"workers":0,"idle":0,"blocked":0,"housing":0,"exit":0,"supplies":0,"population":0,"field_supplies":0}

static func mask(u)->int:
 if not u is Array or u.size()<32 or not number(u[7]) or u[7]<=0:return 0
 if u[1]=="worker":
  var category=Board.category(u)
  return WORKER|(IDLE if category==7 else BLOCKED if category==6 else FIELD_SUPPLIES if category==Board.FIELD_SUPPLIES else 0)
 var kind=u[1]
 if not number(u[9]):return 0
 if u[9]>0:return HOUSING if kind=="home" or kind=="flats" else 0
 if kind!="hq" and kind!="townCenter":return 0
 var flags=0
 var info=u[34] if u.size()>34 and u[34] is Dictionary else {}
 var district=info.get("district",{})
 if kind=="townCenter" and district is Dictionary and district.get("kind","")=="districtHousing" and district.get("left",0)>0:flags|=HOUSING
 var queue=u[18] if u[18] is Array else []
 # A manual civilian queue can also be at a blocked exit. Only an actual
 # worker at the head qualifies, never a non-civilian production order.
 if queue and queue[0] is Array and queue[0].size()>=2 and queue[0][0]=="worker" and number(queue[0][1]) and queue[0][1]<=0:flags|=EXIT
 var repeat=info.get("repeat",{})
 if not repeat is Dictionary or not number(repeat.get("target",0)) or not number(repeat.get("workers",0)) or not number(repeat.get("queued",0)):return flags
 var target=int(repeat.get("target",0))
 if not target or int(repeat.get("workers",0))+int(repeat.get("queued",0))>=target or not queue.is_empty():return flags
 match repeat.get("status",""):
  "Worker exit blocked":flags|=EXIT
  "Waiting for resources":flags|=SUPPLIES
  "Population full":flags|=POPULATION
 return flags

# The click handler also consumes the flags from the live summary pass.
static func add(out:Dictionary,u,owner:int)->int:
 if not u is Array or u.size()<32:return 0
 # Reject foreign rows before classifying jobs. JSON seats are floats,
 # while native rows may carry integers.
 var seat=u[2]
 if seat is float:
  if not is_finite(seat) or int(seat)!=owner:return 0
 elif not seat is int or seat!=owner:return 0
 var bits=mask(u)
 if bits&WORKER:
  out.workers+=1
  if bits&IDLE:out.idle+=1
  elif bits&BLOCKED:out.blocked+=1
  elif bits&FIELD_SUPPLIES:out.field_supplies+=1
 elif bits:
  if bits&HOUSING:out.housing+=1
  if bits&EXIT:out.exit+=1
  if bits&SUPPLIES:out.supplies+=1
  if bits&POPULATION:out.population+=1
 return bits

static func collect(units,owner:int)->Dictionary:
 var out=summary()
 for u in units.values():add(out,u,owner)
 return out

# Resolve the current click and counts together. Never keep targets
# between packets. Capacity prefers housing, then idle, then any worker.
static func for_action(units,owner:int,key:String)->Dictionary:
 var counts=summary()
 var rows=[]
 var capacity=key=="capacity"
 var wanted=int(TARGET_BITS.get(key,0))
 var best=0
 for u in units.values():
  var bits=add(counts,u,owner)
  if not bits:continue
  if capacity:
   var priority=3 if bits&HOUSING else 2 if bits&IDLE else 1 if bits&WORKER else 0
   if not priority or priority<best:continue
   if priority>best:
    rows.clear()
    best=priority
   rows.append(u)
  elif bits&wanted:rows.append(u)
 return {"counts":counts,"rows":rows}

static func describe(data:Dictionary,state:Dictionary,limit:int,price:Array)->Dictionary:
 var out=data.duplicate()
 out.full=false
 out.match_cap=false
 out.used=0
 out.cap=0
 out.capacity_known=number(state.get("used")) and number(state.get("pending")) and number(state.get("cap"))
 if out.capacity_known:
  out.used=int(state.used)+int(state.pending)
  out.cap=int(state.cap)
  out.full=out.used>=out.cap
  out.match_cap=out.full and limit>0 and out.cap>=limit
 if not out.full:out.population=0
 out.missing=[]
 # Only active reported recruitment shortages may trigger a repeat-worker supplies row.
 # Field waits are independent authoritative own-row notices, not worker-price estimates.
 # When the normal price is available, discard a report that is already
 # stale after a deposit. Otherwise do not guess a threshold or resource.
 var stock=state.get("stock",[])
 if out.supplies and not price.is_empty() and price.size()<=5 and stock is Array and stock.size()>=price.size() and price.all(number) and stock.slice(0,price.size()).all(number):
  var names=["Food","Timber","Steel","Oil","Money"]
  for r in mini(price.size(),names.size()):
   var deficit=ceili(float(price[r])-float(stock[r]))
   if deficit>0:out.missing.append("%d %s"%[deficit,names[r]])
  if out.missing.is_empty():out.supplies=0
 if state.get("god",false):
  out.supplies=0
  out.population=0
 return out

func update(data:Dictionary,state:Dictionary,owner:int,limit:int,price:Array,corrected=false):
 var now=int(state.get("tick",0))
 if corrected or owner!=seat or now<tick:reset()
 seat=owner
 tick=now
 current=describe(data,state,limit,price)
 badge=0
 for key in KEYS:
  var active=current.full if key=="capacity" else current[key]>0
  if not active:
   first_seen.erase(key)
   continue
  if not first_seen.has(key):first_seen[key]=now
  # Count a condition once after it persists for a little over a game
  # second. A resolved issue clears immediately and must settle again.
  if now-int(first_seen[key])>=CONFIRM_TICKS:badge+=1
