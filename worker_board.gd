extends RefCounted
# One exclusive category per living field worker. The snapshot intentionally
# omits units inside transports; only the current player's map rows count.
const LABELS=["Food assignment","Timber assignment","Steel assignment","Other gathering","Delivering","Building / repairs","Blocked route","Idle","Travel / boarding","Other orders","Field supplies wait"]
# Preserve the original 1–0 categories; field supplies is click-only.
const FIELD_SUPPLIES=10
const ALL=11

static func category(u):
 var job=u[15]
 if u[31]=="Waiting for field supplies":return FIELD_SUPPLIES
 if job=="blocked" or u[31]=="Route blocked":return 6
 if job=="return":return 4
 if job=="gather":
  var resource=int(u[26])
  return resource if resource>=0 and resource<3 else 3
 if job=="build":return 5
 if job=="idle" and not u[31] and not u[30]:return 7
 if job in ["move","advance","board","returnPost"]:return 8
 return 9

static func collect(units,seat,subset=null):
 var groups=[]
 for i in LABELS.size()+1:groups.append([])
 for u in units.values() if subset==null else subset:
  if u.size()<32 or u[1]!="worker" or int(u[2])!=seat or u[7]<=0:continue
  groups[category(u)].append(u)
  groups[ALL].append(u)
 return groups
