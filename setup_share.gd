extends RefCounted
# Setup codes are portable text, not executable game data. Strictly validate
# the version and schema before normalizing names against installed content.
const Presets=preload("res://match_presets.gd")
const MapSeed=preload("res://map_seed.gd")
const SeatAiTargets=preload("res://seat_ai_targets.gd")
const SeatAiEconomy=preload("res://seat_ai_economy.gd")
const SeatWorkers=preload("res://seat_workers.gd")
const SeatEras=preload("res://seat_eras.gd")
const DepositAbundance=preload("res://deposit_abundance.gd")
const GatherPace=preload("res://gather_pace.gd")
const FORMAT="AgeOfNukesSetup"
const VERSION=1
const MAX_CODE_LENGTH=8192
const MAX_NAME_LENGTH=128
const MAX_REFERENCE=4095

static func export_code(source,defaults,limits,nations,maps)->String:
 var data=Presets.capture(source,defaults,limits,nations,maps)
 # Normal pace needs no extension, so existing version-one clients can
 # still read ordinary setup codes. Non-default rates must be preserved.
 if data.get("gatherPace",GatherPace.NORMAL)==GatherPace.NORMAL:data.erase("gatherPace")
 if not data.secondaryDeadline:data.erase("secondaryDeadline")
 if not data.get("expandedPowerbook",false):data.erase("expandedPowerbook")
 if data.get("aiEconomy",{}).is_empty():data.erase("aiEconomy")
 if data.get("seatEras",{}).is_empty():data.erase("seatEras")
 if data.get("depositAbundance",DepositAbundance.NORMAL)==DepositAbundance.NORMAL:data.erase("depositAbundance")
 return JSON.stringify({"format":FORMAT,"version":VERSION,"setup":data})

static func invalid(message)->Dictionary:
 return {"ok":false,"error":message}

static func whole(value,lo,hi)->bool:
 return (value is int or value is float) and is_finite(value) and value==floor(value) and value>=lo and value<=hi

static func name_ok(value)->bool:
 return value is String and not value.strip_edges().is_empty() and value.length()<=MAX_NAME_LENGTH and value==value.strip_edges()

static func exact_keys(data,keys)->bool:
 return data is Dictionary and data.size()==keys.size() and keys.all(func(k):return data.has(k))

static func decode(code,defaults,limits,nations,maps)->Dictionary:
 if not code is String:return invalid("Setup code must be text.")
 if code.length()>MAX_CODE_LENGTH or code.to_utf8_buffer().size()>MAX_CODE_LENGTH:return invalid("Setup code is too long (8 KiB maximum).")
 var parser=JSON.new()
 if parser.parse(code)!=OK or not parser.data is Dictionary:return invalid("Invalid setup code. Paste the complete JSON text.")
 var packet=parser.data
 if packet.get("format")!=FORMAT:return invalid("Not an Age of Nukes setup code.")
 if not whole(packet.get("version"),VERSION,VERSION):return invalid("Unsupported setup code version.")
 if not exact_keys(packet,["format","version","setup"]):return invalid("Unexpected setup code fields.")
 var data=packet.setup
 var keys=Presets.KEYS+["god","map_seed","map_name","civ_name","seats"]
 # Optional compatible extension: per-seat resources may be missing in
 # earlier version-1 codes, and must not be silently lost on older clients.
 if data is Dictionary and data.has("seatResources"):keys.append("seatResources")
 if data is Dictionary and data.has("aiTargets"):keys.append("aiTargets")
 if data is Dictionary and data.has("aiEconomy"):keys.append("aiEconomy")
 if data is Dictionary and data.has("seatWorkers"):keys.append("seatWorkers")
 if data is Dictionary and data.has("gatherPace"):keys.append("gatherPace")
 if data is Dictionary and data.has("depositAbundance"):keys.append("depositAbundance")
 if data is Dictionary and data.has("secondaryDeadline"):keys.append("secondaryDeadline")
 if data is Dictionary and data.has("seatEras"):keys.append("seatEras")
 if data is Dictionary and data.has("expandedPowerbook"):keys.append("expandedPowerbook")
 if not exact_keys(data,keys):return invalid("Setup is missing rules or contains unexpected fields.")
 var expanded=data.get("expandedPowerbook",false)
 if not expanded is bool:return invalid("Expanded Powerbook must be true or false.")
 if expanded and not defaults.has("expandedPowerbook"):return invalid("This version does not support Expanded Powerbook.")
 if defaults.has("expandedPowerbook"):data.expandedPowerbook=expanded
 var deadline=data.get("secondaryDeadline",0)
 if not whole(deadline,0,90) or not int(deadline) in Presets.DEADLINES:return invalid("Invalid secondary match deadline.")
 if int(deadline)!=0 and not defaults.has("secondaryDeadline"):return invalid("This version does not support a secondary deadline.")
 if defaults.has("secondaryDeadline"):data.secondaryDeadline=int(deadline)
 var handicaps=data.get("seatResources",{})
 if not handicaps is Dictionary or handicaps.size()>limits.count:return invalid("Invalid starting-resource handicaps.")
 var canonical={}
 for key in handicaps:
  if not key is String or not key.is_valid_int() or key!=str(int(key)) or int(key)<0 or int(key)>=limits.count or not whole(handicaps[key],25,400):return invalid("Invalid starting-resource handicap.")
  if handicaps[key]!=100:canonical[key]=int(handicaps[key])
 if not canonical.is_empty() and not defaults.has("seatResources"):return invalid("This version does not support starting-resource handicaps.")
 if defaults.has("seatResources"):data.seatResources=canonical
 var ai=data.get("aiTargets",{})
 if not ai is Dictionary or ai.size()>limits.count:return invalid("Invalid AI population targets.")
 var targets={}
 for key in ai:
  if not key is String or not key.is_valid_int() or key!=str(int(key)) or int(key)<0 or int(key)>=limits.count or not whole(ai[key],0,500) or not int(ai[key]) in SeatAiTargets.OPTIONS:return invalid("Invalid AI population target.")
  if ai[key]!=0:targets[key]=int(ai[key])
 if not targets.is_empty() and not defaults.has("aiTargets"):return invalid("This version does not support AI population targets.")
 if defaults.has("aiTargets"):data.aiTargets=targets
 var economies=data.get("aiEconomy",{})
 if not economies is Dictionary or economies.size()>limits.count:return invalid("Invalid AI economy preferences.")
 var choices_by_color={}
 for key in economies:
  if not key is String or not key.is_valid_int() or key!=str(int(key)) or int(key)<0 or int(key)>=limits.count or not whole(economies[key],0,3):return invalid("Invalid AI economy preference.")
  if int(economies[key])!=0:choices_by_color[key]=int(economies[key])
 if not choices_by_color.is_empty() and not defaults.has("aiEconomy"):return invalid("This version does not support AI economy preferences.")
 if defaults.has("aiEconomy"):data.aiEconomy=choices_by_color
 var workers=data.get("seatWorkers",{})
 if not workers is Dictionary or workers.size()>limits.count:return invalid("Invalid starting workforce.")
 var workforce={}
 for key in workers:
  if not key is String or not key.is_valid_int() or key!=str(int(key)) or int(key)<0 or int(key)>=limits.count or not whole(workers[key],0,20) or not int(workers[key]) in SeatWorkers.OPTIONS:return invalid("Invalid starting worker count.")
  if workers[key]!=0:workforce[key]=int(workers[key])
 if not workforce.is_empty() and not defaults.has("seatWorkers"):return invalid("This version does not support starting workforce.")
 if defaults.has("seatWorkers"):data.seatWorkers=workforce
 var rate=data.get("gatherPace",GatherPace.NORMAL)
 if not whole(rate,50,200) or not int(rate) in GatherPace.OPTIONS:return invalid("Invalid worker gathering pace.")
 if rate!=GatherPace.NORMAL and not defaults.has("gatherPace"):return invalid("This version does not support worker gathering pace.")
 if defaults.has("gatherPace"):data.gatherPace=int(rate)
 var eras=data.get("seatEras",{})
 if not eras is Dictionary or eras.size()>limits.count:return invalid("Invalid starting epochs.")
 var choices={}
 for key in eras:
  if not key is String or not key.is_valid_int() or key!=str(int(key)) or int(key)<0 or int(key)>=limits.count or not whole(eras[key],-1,3):return invalid("Invalid starting epoch.")
  if eras[key]!=SeatEras.INHERIT:choices[key]=int(eras[key])
 if not choices.is_empty() and not defaults.has("seatEras"):return invalid("This version does not support per-seat starting epochs.")
 if defaults.has("seatEras"):data.seatEras=choices
 var abundance=data.get("depositAbundance",DepositAbundance.NORMAL)
 if not whole(abundance,50,200) or not int(abundance) in DepositAbundance.OPTIONS:return invalid("Invalid natural deposit capacity.")
 if abundance!=DepositAbundance.NORMAL and not defaults.has("depositAbundance"):return invalid("This version does not support natural deposit capacity.")
 if defaults.has("depositAbundance"):data.depositAbundance=int(abundance)
 for k in Presets.KEYS:
  # Legacy numeric positions may differ across installations. Stable names
  # resolve them below, including a removed map/nation; bounds still apply.
  var hi=MAX_REFERENCE if k in ["map","civ"] else limits[k] if k=="count" else limits[k]-1
  if not whole(data[k],2 if k=="count" else 0,hi):return invalid("Invalid match setting: "+k+".")
  data[k]=int(data[k])
 if not data.god is bool:return invalid("God mode must be true or false.")
 if not data.map_seed is String or (data.map_seed!="" and MapSeed.parse(data.map_seed)<0):return invalid("Invalid map seed.")
 data.map_seed=MapSeed.normalized(data.map_seed)
 if not name_ok(data.map_name) or not name_ok(data.civ_name):return invalid("Invalid map or nation reference.")
 if not data.seats is Array or data.seats.size()!=limits.count:return invalid("Setup must include all %d seat settings."%limits.count)
 var colors=[]
 for i in data.seats.size():
  var seat=data.seats[i]
  if not exact_keys(seat,["civ","color","team","bot","nation_name"]):return invalid("Invalid seat %d fields."%(i+1))
  if not whole(seat.civ,0,MAX_REFERENCE) or not whole(seat.color,0,limits.count-1) or not whole(seat.team,0,6) or not name_ok(seat.nation_name):return invalid("Invalid seat %d settings."%(i+1))
  if not seat.bot is bool or seat.bot:return invalid("Shared local setups cannot contain multiplayer seats.")
  for k in ["civ","color","team"]:seat[k]=int(seat[k])
  if seat.color in colors:return invalid("Seat colours must be unique.")
  colors.append(seat.color)
 if data.seats[0].civ!=data.civ or data.seats[0].nation_name!=data.civ_name:return invalid("Commander nation and first seat disagree.")
 var restored=Presets.restore(data,defaults,limits,nations,maps)
 return {"ok":true,"settings":restored.settings,"missing":restored.missing,"portable":data.duplicate(true)}
