extends RefCounted
# Group on the assigned endpoints, not the current leg's target. Only the
# live player's own rows count; the partner is historical order metadata.
const KINDS=["trade","cargo"]
const PHASES=["home","out","back","recall","blocked","idle","other"]
const ROWS=7

static func owned(u,seat):
 return u.size()>34 and u[1] in KINDS and int(u[2])==seat and u[7]>0

static func collect(units,seat):
 var routes={}
 var totals=[0,0,0,0,0,0,0]
 var counts=[0,0]
 var load=0
 for u in units.values():
  if not owned(u,seat):continue
  var kind=KINDS.find(u[1])
  var home=0
  var partner=0
  var partner_seat=-1
  var phase="idle" if u[15]=="idle" else "other"
  var carried=0
  if u[15]=="trade" and u[34] is Dictionary:
   var t=u[34]
   home=int(t.get("home",0))
   var known=t.get("partner",{})
   partner=int(known.get("id",0))
   partner_seat=int(known.get("i",-1))
   phase=t.get("phase","other")
   carried=int(t.get("load",0))
  if u[31]=="Route blocked" or u[15]=="blocked":phase="blocked"
  var status=PHASES.find(phase)
  if status<0:status=6
  # Older rows may not include endpoint metadata; still report their known leg
  # and cargo, but never guess which terminals their route connects.
  var key=Vector4i(kind,home,partner,partner_seat)
  if not routes.has(key):
   routes[key]={"key":key,"units":[],"counts":[0,0,0,0,0,0,0],"load":0}
  var route=routes[key]
  route.units.append(u)
  route.counts[status]+=1
  route.load+=carried
  totals[status]+=1
  counts[kind]+=1
  load+=carried
 var keys=routes.keys()
 keys.sort_custom(func(a,b):
  if a.x!=b.x:return a.x<b.x
  if a.y!=b.y:return a.y<b.y
  if a.z!=b.z:return a.z<b.z
  return a.w<b.w)
 return {"routes":keys.map(func(k):return routes[k]),"counts":counts,"statuses":totals,"load":load}

static func title(key):
 var kind="Truck" if key.x==0 else "Vessel"
 if key.y<=0 or key.z<=0:return kind+" • Unassigned / unknown route"
 return "%s • %s #%d → P%d #%d"%[kind,"Market" if key.x==0 else "Port",key.y,key.w+1,key.z]

static func home_row(units,key,seat):
 var u=units.get(key.y,[])
 if u.size()>9 and int(u[2])==seat and u[7]>0 and not u[9] and u[1]==("market" if key.x==0 else "port"):return u
 return []
