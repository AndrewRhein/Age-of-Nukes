extends RefCounted
# Exact authored identity and local-only candidate integrity. No simulation
# IDs, new schema fields, orders, or terrain mutation.
const Draft=preload("res://scenario_draft.gd")
static func eligible(layer:String,kind:String)->bool:
 return kind in Draft.CIVILIAN_SITES if layer=="site" else layer=="unit" and kind=="worker"
static func field(layer:String)->String:return "sites" if layer=="site" else "units"
static func anchor(row:Array)->Vector2i:return Vector2i(int(row[2]),int(row[3]))
static func exact_row(document:Dictionary,layer:String,tile:Vector2i)->Array:
 if not layer in ["site","unit"]:return []
 for row in document.get(field(layer),[]):
  if row is Array and row.size()>=4 and anchor(row)==tile and eligible(layer,str(row[1])):
   if layer=="site":
    for berth in document.get("berths",[]):
     if int(berth[0])==int(row[0]) and anchor(berth)==tile:return []
   return row.duplicate(true)
 return []
static func make_token(document:Dictionary,layer:String,tile:Vector2i,rev:int,hash_value:String)->Dictionary:
 var row=exact_row(document,layer,tile)
 if row.is_empty() or hash_value.is_empty():return {}
 return {"layer":layer,"row":row,"anchor":tile,"rev":rev,"hash":hash_value}
static func current(document:Dictionary,token:Dictionary,rev:int,hash_value:String)->bool:
 return not token.is_empty() and token.get("row",[]).size()>=4 and token.get("rev",-1)==rev and token.get("hash","")==hash_value and exact_row(document,str(token.get("layer","")),token.get("anchor",Vector2i(-1,-1)))==token.get("row",[])
static func can_face(document:Dictionary,token:Dictionary)->bool:
 var row=token.get("row",[])
 return int(document.get("version",0))==Draft.VERSION7 and token.get("layer")=="unit" and row.size() in [5,6] and row[1]=="worker" and row[4]==null
static func heading(token:Dictionary)->int:
 var row=token.get("row",[])
 return int(row[5]) if row.size()==6 else -1
static func moved_row(token:Dictionary,tile:Vector2i,facing=-2)->Array:
 var row=token.row.duplicate(true)
 # Godot JSON parses integral canonical coordinates as floats. Preserve the
 # exact existing Variant numeric type instead of weakening row equality.
 row[2]=float(tile.x) if row[2] is float else tile.x
 row[3]=float(tile.y) if row[3] is float else tile.y
 if facing!=-2:
  if not facing in [-1,0,1,2,3] or token.get("layer")!="unit" or row[1]!="worker" or not row.size() in [5,6] or row[4]!=null:return []
  row.resize(5)
  if facing>=0:row.append(float(facing) if row[0] is float else int(facing))
 return row
static func operations(token:Dictionary,tile:Vector2i,facing=-2)->Array:
 var lane=field(token.layer)
 return [{"op":"remove_civilian_"+lane,"rows":[token.row.duplicate(true)]},{"op":"add_"+lane,"rows":[moved_row(token,tile,facing)]}]
static func row_key(row:Array)->String:return "%d:%d:%d"%[int(row[0]),int(row[2]),int(row[3])]
static func index_rows(rows:Array)->Dictionary:
 var out={}
 for row in rows:
  if not row is Array or row.size()<4:return {}
  var key=row_key(row)
  if out.has(key):return {}
  out[key]=row
 return out
static func matches(before:Dictionary,after:Dictionary,token:Dictionary,tile:Vector2i,facing=-2)->bool:
 if token.is_empty() or before.size()!=after.size():return false
 var lane=field(token.layer)
 for key in before:
  if not after.has(key) or key!=lane and before[key]!=after[key]:return false
 var old=before.get(lane,[]);var new=after.get(lane,[])
 if not old is Array or not new is Array or old.size()!=new.size():return false
 var expected=index_rows(old);var got=index_rows(new)
 if expected.size()!=old.size() or got.size()!=new.size():return false
 var source=row_key(token.row)
 if not expected.has(source) or expected[source]!=token.row:return false
 expected.erase(source)
 var row=moved_row(token,tile,facing)
 if row.is_empty():return false
 var target=row_key(row)
 if expected.has(target):return false
 expected[target]=row
 for key in expected:
  if not got.has(key) or expected[key]!=got[key]:return false
 return true
