extends RefCounted
# Optional local handicaps; color keys survive reordering of the roster.
const MINIMUM=25
const MAXIMUM=400
const NORMAL=100
const COLORS=12

static func percent(value)->int:
 if value is int and value>=MINIMUM and value<=MAXIMUM:return value
 # Shared setup JSON may decode all numbers as floats.
 if value is float and is_finite(value) and value==floorf(value) and value>=MINIMUM and value<=MAXIMUM:return int(value)
 return NORMAL

static func parse(text:String)->int:
 var s=text.strip_edges()
 if s.is_empty() or s.length()>3:return -1
 for c in s:
  if not c in "0123456789":return -1
 var n=int(s)
 return n if n>=MINIMUM and n<=MAXIMUM else -1

static func normalized(value)->Dictionary:
 var out={}
 if not value is Dictionary:return out
 for i in COLORS:
  var key=str(i)
  var n=percent(value.get(key,NORMAL))
  if n!=NORMAL:out[key]=n
 return out

static func assign(d:Dictionary,color:int,n:int):
 var key=str(color)
 if n==NORMAL:d.erase(key)
 else:d[key]=n

# Preserve the player's handicap when they swap cosmetic colors.
static func swap(d:Dictionary,old_color:int,new_color:int):
 if old_color==new_color:return
 var old=percent(d.get(str(old_color),NORMAL))
 var next=percent(d.get(str(new_color),NORMAL))
 assign(d,new_color,old)
 assign(d,old_color,next)

static func ordered(d:Dictionary,seats:Array)->Array:
 return seats.map(func(s):return percent(d.get(str(s.color),NORMAL)))
