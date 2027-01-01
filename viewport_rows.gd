extends RefCounted
# Derived local viewport membership only. Never creates/removes rigs,
# changes visibility, selects units or owns a simulation row.
const Visuals=preload("res://visuals.gd")
const MIN_ROWS=512
var source:Dictionary={}
var previous:Dictionary={}
var pending:Dictionary={}
var row_array:Array=[]
var members:Dictionary={}
var focus_at=Vector2.ZERO
var size_at=Vector2.ZERO
var zoom_at=0.
var seat_at
var valid=false
var ready=false
# A real membership-churn fallback must not pay repeated speculative
# preflights. Keep only the latest accepted source until a safe reset.
var blocked=false
var blocked_source:Dictionary={}

func invalidate(reopen=true):
 if reopen:
  blocked=false;blocked_source={}
 if not valid:return
 source={};previous={};pending={};row_array=[];members={}
 valid=false;ready=false

func block(current:Dictionary)->bool:
 invalidate(false)
 blocked=true;blocked_source=current
 return false

# Seed from the original ordered cull, not from another full-row scan.
# Sparse-view and known-rig budgets avoid maintaining a dense view.
func seed(fresh:Dictionary,rows:Array,known:Dictionary,focus:Vector2,size:Vector2,zoom:float,seat):
 if blocked:return
 invalidate(false)
 if fresh.size()<MIN_ROWS or rows.size()*2>=fresh.size() or known.size()*2>=fresh.size():return
 source=fresh;row_array=rows
 focus_at=focus;size_at=size;zoom_at=zoom;seat_at=seat
 valid=true
 for i in rows.size():
  var id=int(rows[i][0])
  if members.has(id) or not is_same(fresh.get(id),rows[i]):
   block(fresh)
   return
  members[id]=i

# Keep at most one set of changes between draws. A delta with no changed
# or removed rows can share the entire table with the previous snapshot.
func advance(old:Dictionary,fresh:Dictionary,changed:Dictionary,gone,reset:bool):
 if reset or fresh.size()<MIN_ROWS:
  invalidate()
  return
 if blocked:
  var same_source=is_same(blocked_source,old)
  blocked_source=fresh
  if same_source and changed.is_empty() and gone.is_empty():invalidate()
  return
 if not valid:return
 if not gone.is_empty() or changed.size()*2>=fresh.size():
  invalidate()
  return
 if not is_same(source,old):
  block(fresh)
  return
 if ready and not pending.is_empty():
  # Keep the original pre-edit rows for identity and append checks.
  if changed.is_empty():source=fresh
  else:invalidate()
  return
 previous=old;source=fresh;pending=changed;ready=true

# Same geometric predicate as Main.update_units_in_view's ordered full
# scan. The original full path stays inline for dense and small views.
static func contains(u,wide:float,tall:float,across:float,down:float)->bool:
 var x:float=u[3]
 var y:float=u[4]
 var vertical=x+y-down
 var in_height=absf(vertical)<=tall or (vertical>tall and vertical<=tall+5. and u[1] in Visuals.FIXED_WINGS and not u[13])
 if not in_height and vertical>tall and vertical<=tall+20. and Visuals.Arrivals.active(u):in_height=true
 return absf(x-y-across)<=wide and in_height

func try_update(current:Dictionary,rows:Array,known:Dictionary,focus:Vector2,size:Vector2,zoom:float,seat)->bool:
 if not valid or not ready:return false
 if not is_same(source,current) or not is_same(row_array,rows) or rows.size()!=members.size():return block(current)
 if focus!=focus_at or size!=size_at or zoom!=zoom_at or seat!=seat_at:return false
 # Count the actual known-rig guard as work, including neutral anchors.
 # Never scan the complete accepted-row dictionary in this path.
 if (pending.size()+known.size())*2>=current.size():return false
 # Never assume an unchanged offscreen rig is absent. The original
 # full cull alone owns removals and their global order. A newly
 # accepted row that already has a rig receives the same fallback.
 for id in known:
  if current.has(id) and not members.has(id):return block(current)
 var wide:float=(size.x*.5+170*zoom)/(20.*zoom)
 var tall:float=(size.y*.5+170*zoom)/(10.*zoom)
 var across:float=focus.x-focus.y
 var down:float=focus.x+focus.y
 var edits=[]
 var appends=[]
 for id in pending:
  var u=pending[id]
  if int(u[0])!=int(id) or not is_same(current.get(id),u):return block(current)
  var inside=contains(u,wide,tall,across,down)
  if members.has(id):
   # Any departure must use the original ordered rig-removal pass.
   if not inside:return block(current)
   var slot:int=members[id]
   if slot<0 or slot>=rows.size() or int(rows[slot][0])!=int(id) or not is_same(rows[slot],previous.get(id)):return block(current)
   edits.append([slot,u])
  elif inside:
   # An existing row entering belongs at its original global position.
   if previous.has(id):return block(current)
   appends.append(u)
 if (rows.size()+appends.size())*2>=current.size():return false
 # The visible array is also the current step array; keep its identity.
 # All existing members stay at the same ordered position; new IDs
 # append in the accepted incremental merge order.
 for edit in edits:rows[edit[0]]=edit[1]
 for u in appends:
  members[int(u[0])]=rows.size()
  rows.append(u)
 previous={};pending={};ready=false
 return true
