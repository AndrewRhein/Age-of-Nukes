extends RefCounted

# Append only. Original characters invented for the game by role, with
# invented names. They portray no real person. Each wears one of the shared
# commander figures in the field, and the match's hero power is theirs too.
const FIRST=2001
# dress: 0 and 1 suits, 2 a woman's suit, 3 and 4 officers, 5 a party tunic.
const HEROES=[
 {"name":"Helena Voss","role":"President","dress":2},
 {"name":"Marcus Thorne","role":"General","dress":3},
 {"name":"Ana Kowal","role":"Field Medic","dress":2},
 {"name":"Idris Calder","role":"Spy Chief","dress":1},
 {"name":"Tomas Adler","role":"Prime Minister","dress":0},
 {"name":"Dmitri Varga","role":"Special Forces Colonel","dress":4},
 {"name":"Lucia Marin","role":"Senator","dress":2},
 {"name":"Kenji Arata","role":"Defense Minister","dress":1},
 {"name":"Yuri Balan","role":"Party Commissar","dress":5},
 {"name":"Rhea Okafor","role":"Admiral","dress":2},
]

static func has_id(id:int)->bool:
 return id>=FIRST and id<FIRST+HEROES.size()

static func identity(id:int)->Dictionary:
 if not has_id(id):return {}
 var h=HEROES[id-FIRST]
 return {"name":h.role+" "+h.name,"heroModel":id,"role":h.role,"invented":true}

static func dress(id:int)->int:
 return int(HEROES[id-FIRST].dress) if has_id(id) else 0

# A plain drawn badge stands in for a photograph: the role's colour behind
# a head-and-shoulders silhouette. It resembles nobody.
const TINTS=[Color(.2,.28,.5),Color(.3,.36,.22),Color(.55,.18,.18),Color(.18,.18,.2),Color(.24,.3,.42),Color(.28,.3,.18),Color(.4,.26,.36),Color(.2,.3,.3),Color(.42,.14,.12),Color(.14,.24,.42)]
const SIZE=192
static var sheets={}
static func portrait(id:int)->Texture2D:
 if not has_id(id):return null
 if sheets.has(id):return sheets[id]
 var img=Image.create(SIZE,SIZE,false,Image.FORMAT_RGBA8)
 var back=TINTS[(id-FIRST)%TINTS.size()]
 var figure=back.darkened(.55)
 var light=back.lightened(.25)
 for y in SIZE:
  for x in SIZE:
   var c=back.lerp(light,float(SIZE-y)/SIZE*.6)
   var head=Vector2(x-96,y-78).length()<34
   var shoulders=y>122 and Vector2((x-96)*.62,y-196).length()<64
   if head or shoulders:c=figure
   img.set_pixel(x,y,c)
 var t=ImageTexture.create_from_image(img)
 sheets[id]=t
 return t
