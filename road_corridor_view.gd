extends RefCounted
# Presentation only: the detached bridge supplies exact typed sections and
# prices. A stale quote never invents water/road geometry from terrain.
const BRIDGE=Color("8eddf0")
static func matches(q,site,anchor):
 return q.get("infrastructure",false) and q.get("check","")=="road" and int(q.get("start",-1))==int(anchor) and Vector2(q.get("x",-1),q.get("y",-1))==site
static func route(q,site,anchor):return q.get("route",[]) if matches(q,site,anchor) else []
static func bridges(q,site,anchor):
 var out={}
 if matches(q,site,anchor):
  for section in q.get("segments",[]):
   if section.size()==2 and section[1]=="bridge":out[int(section[0])]=true
 return out
static func caption(q):
 var reason=q.get("reason","")
 var fog="Fog estimate · " if q.get("uncertain",false) else ""
 var unfinished=int(q.get("unfinishedCount",0))
 match reason:
  "bounds":return fog+"Choose a road inside the map."
  "reach":return fog+"Drag a shorter road (up to 240 tiles)."
  "blocked":return fog+"Choose a clear road or bridge crossing."
  "bank":return fog+"Start on land or extend an existing bridge."
  "straight_bridge":return fog+"Straight bridges only. Curves/parallel decks pending."
  "existing":
   if unfinished>0:return fog+"%d unfinished section%s · Right-click with a worker to resume (no new purchase)"%[unfinished,"" if unfinished==1 else "s"]
   return fog+"This stretch is already paved."
 var roads=int(q.get("roadCount",0));var spans=int(q.get("bridgeCount",0))
 var prefix=fog+("Need supplies · " if reason=="supplies" else "Site occupied · " if reason=="occupied" else "")
 var amount="%d road%s · %d bridge%s"%[roads,"" if roads==1 else "s",spans,"" if spans==1 else "s"]
 if unfinished>0:amount="New: "+amount+" · %d existing unfinished · Right-click with a worker to resume"%unfinished
 return prefix+amount
static func cost(q,names):
 var parts=[];var paid=q.get("cost",[])
 for i in mini(paid.size(),names.size()):
  if int(paid[i])>0:parts.append("%d %s"%[int(paid[i]),names[i]])
 return " · ".join(parts)

# Draw the exact authority-returned footprint. The larger outline carries
# validity/fog; the extra inner cyan outline distinguishes a bridge plate.
# Existing bridge models and art remain unchanged.
static func draw(game,q,site,anchor,tint,valid):
 var bridge_tiles=bridges(q,site,anchor)
 for j in route(q,site,anchor):
  var at=Vector2(int(j)%game.vis.mapn,floori(j/float(game.vis.mapn)))
  game.diamond(at,Vector2.ONE*2.,tint)
  if bridge_tiles.has(int(j)):game.diamond(at,Vector2.ONE*1.62,BRIDGE if valid else tint)
