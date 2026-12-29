extends RefCounted
# Read-only own-seat overview of the existing berth reports. Never guess
# home assignments from world positions, or synthesize missing arrivals.
const FACILITIES=["airport","carrier","runway"]
const PHASES=["ready","queued","servicing","takeoff","approach","holding","landing","airborne","other"]
const LABELS=["Ready","Queued","Service","Takeoff","Approach","Holding","Landing","Airborne","Other"]
const FILTERS=["All","Ready","Arrivals","Open berths"]
const ROWS=6

static func whole(n)->bool:
 return (n is int or n is float) and is_finite(n) and n==floor(n) and n>=0

static func site(u,seat:int)->Dictionary:
 if not u is Array or u.size()<35 or not whole(u[0]) or u[0]<=0 or not whole(u[2]) or int(u[2])!=seat or not whole(u[7]) or u[7]<=0 or u[9]!=0:return {}
 if not u[1] in FACILITIES or not u[34] is Dictionary:return {}
 var report=u[34]
 if not report.get("planes") is Array or not whole(report.get("limit")) or report.limit<=0 or not whole(report.get("reserved")):return {}
 var counts=[]
 counts.resize(PHASES.size());counts.fill(0)
 # The bridge reports every assigned berth, including hangared aircraft.
 # A legacy/unknown phase still occupies its reported slot; never guess.
 for plane in report.planes:
  var phase=plane[1] if plane is Array and plane.size()>1 and plane[1] is String else "other"
  var at=PHASES.find(phase)
  counts[at if at>=0 else PHASES.size()-1]+=1
 var assigned=report.planes.size()
 var reserved=int(report.reserved)
 var limit=int(report.limit)
 return {"id":int(u[0]),"kind":str(u[1]),"assigned":assigned,"reserved":reserved,"limit":limit,
  "free":maxi(0,limit-assigned-reserved),"counts":counts,"arrivals":counts[4]+counts[5]+counts[6],
  "strip":str(report.get("strip","")),"rally":u[19] is Array and not u[19].is_empty()}

static func collect(units,seat:int)->Dictionary:
 var rows=[]
 var counts=[]
 counts.resize(PHASES.size());counts.fill(0)
 var totals={"assigned":0,"reserved":0,"limit":0,"free":0,"arrivals":0}
 for u in units.values():
  var row=site(u,seat)
  if row.is_empty():continue
  rows.append(row)
  for key in totals:totals[key]+=row[key]
  for i in counts.size():counts[i]+=row.counts[i]
 rows.sort_custom(func(a,b):return a.id<b.id)
 return {"rows":rows,"totals":totals,"counts":counts}

static func accepts(row:Dictionary,which:int)->bool:
 if row.is_empty():return false
 match which:
  1:return row.counts[0]>0
  2:return row.arrivals>0
  3:return row.free>0
 return which==0

static func filtered(rows:Array,which:int)->Array:
 if which==0:return rows
 return rows.filter(func(row):return accepts(row,which))

static func title(row:Dictionary)->String:
 return "%s #%d"%[{"airport":"Airfield","carrier":"Alternate berth","runway":"Emergency strip"}.get(row.kind,"Facility"),row.id]

static func strip_label(raw:String)->String:
 return {"clear":"Clear","takeoff":"Takeoff","landing":"Landing","final":"Final arrival","approach":"Approach","holding":"Holding"}.get(raw,"Not reported" if raw.is_empty() else "Other")

static func phases(row:Dictionary)->String:
 var parts=[]
 for i in LABELS.size():
  if row.counts[i]:parts.append("%s %d"%[LABELS[i],row.counts[i]])
 return "  ·  ".join(parts) if parts else "No assigned aircraft"
