extends RefCounted
# Derived from accepted native visible-row packets. This index is only a
# private command-panel optimization, never a source of visible entities.
const MIN_VISIBLE=256
var source:Dictionary={}
var owner
var owned:Dictionary={}
var valid=false
var pending_work=0

func invalidate():
 if not valid:return
 source={}
 owner=null
 owned={}
 valid=false
 pending_work=0

# Seed only from the authoritative summary that already scanned the live
# rows; no second full-world scan after a full, dense or corrected packet.
func seed(fresh:Dictionary,seat,rows:Array):
 invalidate()
 if fresh.size()<MIN_VISIBLE or rows.size()*2>=fresh.size():return
 for row in rows:owned[int(row[0])]=row
 source=fresh
 owner=seat
 valid=true

func advance(previous:Dictionary,fresh:Dictionary,changed:Dictionary,gone,seat,full:bool):
 if not valid:return
 # Large/coalesced bursts can cost more to maintain than one full scan.
 # This budget is expressed in visible rows, not machine-specific timings.
 pending_work+=changed.size()+gone.size()
 if full or owner!=seat or not is_same(source,previous) or fresh.size()<MIN_VISIBLE or pending_work*2>=fresh.size():
  invalidate()
  return
 for id in changed:
  var row=changed[id]
  if row[2]==seat:
   # A newly owned existing ID belongs in its original global position,
   # not at the end of the current subset. Rebuild via the next summary.
   if previous.has(id) and not owned.has(id):
    invalidate()
    return
   owned[id]=row
  elif owned.has(id):owned.erase(id)
 for id in gone:owned.erase(int(id))
 source=fresh

# A direct caller, seat change, replay or unknown source must use the
# authoritative full scan instead; null differs from a valid empty subset.
func rows(current:Dictionary,seat):
 if not valid or owner!=seat or not is_same(current,source):
  invalidate()
  return null
 pending_work=0
 return owned.values()
