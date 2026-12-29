extends RefCounted
# Per-color local bot population planning targets. Zero is the existing
# automatic ceiling. Explicit targets remain independent of the human seat.
const OPTIONS=[0,50,100,200,300,400,500]
const COLORS=12

static func target(value)->int:
 if value is int and value in OPTIONS:return value
 if value is float and is_finite(value) and value==floorf(value) and int(value) in OPTIONS:return int(value)
 return 0

static func normalized(value)->Dictionary:
 var out={}
 if not value is Dictionary:return out
 for i in COLORS:
  var key=str(i)
  var n=target(value.get(key,0))
  if n:out[key]=n
 return out

static func assign(d:Dictionary,color:int,n:int):
 var key=str(color)
 if not target(n):d.erase(key)
 else:d[key]=n

static func swap(d:Dictionary,old_color:int,new_color:int):
 if old_color==new_color:return
 var old=target(d.get(str(old_color),0))
 var next=target(d.get(str(new_color),0))
 assign(d,new_color,old)
 assign(d,old_color,next)

static func ordered(d:Dictionary,seats:Array,viewing:bool)->Array:
 var out=[]
 for i in seats.size():
  out.append(0 if i==0 and not viewing else target(d.get(str(seats[i].color),0)))
 return out

static func automatic(bots:int)->int:
 return 500 if bots<=2 else 400 if bots<=4 else 300 if bots<=6 else 240 if bots<=8 else 200 if bots<=10 else 170

static func effective(n:int,bots:int,pop:int)->int:
 return mini(pop,n if n else automatic(bots))
