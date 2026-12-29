extends RefCounted
# Local presets contain only match options, not identity, presentation or
# multiplayer state. Name references survive reordering installed nations.
const MapSeed=preload("res://map_seed.gd")
const SeatResources=preload("res://seat_resources.gd")
const SeatEras=preload("res://seat_eras.gd")
const DepositAbundance=preload("res://deposit_abundance.gd")
const GatherPace=preload("res://gather_pace.gd")
const SeatAiTargets=preload("res://seat_ai_targets.gd")
const SeatAiEconomy=preload("res://seat_ai_economy.gd")
const SeatWorkers=preload("res://seat_workers.gd")
const SLOT_COUNT=6
const NAME_LIMIT=32
const DEADLINES=[0,15,30,45,60,90]
const KEYS=["map","count","civ","mode","size","level","resources","era","pop","victory","minutes","reveal","speed"]
static func number(value,default_value,lo,hi):
 return clampi(value if typeof(value)==TYPE_INT else default_value,lo,hi)

static func normalize(source,defaults,limits):
 var settings={}
 var data=source if source is Dictionary else {}
 for k in KEYS:
  settings[k]=number(data.get(k),defaults[k],2 if k=="count" else 0,limits[k]-1 if k!="count" else limits[k])
 var cheat=data.get("god",false)
 settings.god=cheat if cheat is bool else false
 if defaults.has("expandedPowerbook"):settings.expandedPowerbook=data.get("expandedPowerbook",false)==true if data.get("expandedPowerbook",false) is bool else false
 # Explicit zero remains "0"; legacy or invalid values remain random.
 settings.map_seed=MapSeed.normalized(data.get("map_seed",""))
 # In earlier profiles/presets an absent deadline means no secondary clock.
 var deadline=data.get("secondaryDeadline",0)
 settings.secondaryDeadline=deadline if deadline is int and deadline in DEADLINES else 0
 settings.seatResources=SeatResources.normalized(data.get("seatResources",{}))
 settings.seatWorkers=SeatWorkers.normalized(data.get("seatWorkers",{}))
 settings.seatEras=SeatEras.normalized(data.get("seatEras",{}))
 settings.aiTargets=SeatAiTargets.normalized(data.get("aiTargets",{}))
 if defaults.has("aiEconomy"):settings.aiEconomy=SeatAiEconomy.normalized(data.get("aiEconomy",{}))
 settings.gatherPace=GatherPace.normalized(data.get("gatherPace",GatherPace.NORMAL))
 settings.depositAbundance=DepositAbundance.normalized(data.get("depositAbundance",DepositAbundance.NORMAL))
 var seats=data.get("seats",[])
 if not seats is Array:seats=[]
 settings.seats=[]
 var used=[]
 for i in limits.count:
  var seat=seats[i] if i<seats.size() and seats[i] is Dictionary else {}
  var civ=number(seat.get("civ"),(settings.civ+i)%limits.civ,0,limits.civ-1)
  var color=number(seat.get("color"),i,0,limits.count-1)
  if color in used:
   for c in limits.count:
    if not c in used:color=c;break
  used.append(color)
  settings.seats.append({"civ":settings.civ if i==0 else civ,"color":color,"team":number(seat.get("team"),0,0,6),"bot":false})
 return settings

static func clean_name(value):
 return value.strip_edges().left(NAME_LIMIT) if value is String else ""

static func slots(value):
 var out=[]
 for i in SLOT_COUNT:
  var slot=value[i] if value is Array and i<value.size() else null
  if slot is Dictionary and clean_name(slot.get("name"))!="" and slot.get("setup") is Dictionary:
   out.append({"name":clean_name(slot.name),"setup":slot.setup.duplicate(true)})
  else:out.append(null)
 return out

static func read(cfg:ConfigFile):
 return slots(cfg.get_value("presets","slots",[]))

static func write(cfg:ConfigFile,value):
 cfg.set_value("presets","slots",slots(value))

static func capture(source,defaults,limits,nations,maps):
 var settings=normalize(source,defaults,limits)
 settings.map_name=maps[settings.map]
 settings.civ_name=nations[settings.civ]
 for seat in settings.seats:seat.nation_name=nations[seat.civ]
 return settings

# A removed nation falls back to the normal default instead of silently
# becoming the unrelated custom nation that inherited its numerical index.
static func restore(source,defaults,limits,nations,maps):
 var data=source.duplicate(true) if source is Dictionary else {}
 var missing=[]
 for pair in [["map",maps],["civ",nations]]:
  var k=pair[0]
  var value=data.get(k+"_name")
  if value is String:
   var at=pair[1].find(value)
   if at==-1:missing.append(value);at=clampi(defaults[k],0,pair[1].size()-1)
   data[k]=at
 var seats=data.get("seats",[])
 if seats is Array:
  for seat in seats:
   if seat is Dictionary and seat.get("nation_name") is String:
    var at=nations.find(seat.nation_name)
    if at==-1:missing.append(seat.nation_name);at=clampi(defaults.civ,0,nations.size()-1)
    seat.civ=at
 return {"settings":normalize(data,defaults,limits),"missing":missing}
