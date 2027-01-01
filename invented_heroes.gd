extends RefCounted

# Append only. Original characters invented for the game by role, with
# invented names. They portray no real person. Each wears one of the shared
# commander figures in the field, and the match's hero power is theirs too.
const FIRST=2001
# slug names the field model (vehicle-models/special/vehicles) and its portrait.
# power and text repeat engine/hero_powers; tools/hero_powers_test.mjs compares them.
# dress is the fallback figure until the model is baked: 0 and 1 suits, 2 a woman's
# suit, 3 and 4 officers, 5 a party tunic.
const HEROES=[
 {"name":"Helena Voss","role":"President","slug":"president","dress":2,"power":"Rally the Nation","text":"Nearby troops heal 15% and deal 35% more damage for 15s."},
 {"name":"Marcus Thorne","role":"General","slug":"general","dress":3,"power":"Rolling Barrage","text":"Nine shells land across the target over four seconds."},
 {"name":"Ana Kowal","role":"Field Medic","slug":"medic","dress":2,"power":"Triage Zone","text":"A field hospital heals allies inside 4% per second for 15s."},
 {"name":"Idris Calder","role":"Spy Chief","slug":"spychief","dress":1,"power":"Dead Drop Network","text":"Reveals any area of the map for 25s. Enemies there deal 30% less damage for 10s."},
 {"name":"Tomas Adler","role":"Prime Minister","slug":"premier","dress":0,"power":"Emergency Budget","text":"Gain 30 Money per worker and 60 per building nearby, up to 700."},
 {"name":"Dmitri Varga","role":"Special Forces Colonel","slug":"colonel","dress":4,"power":"Night Raid","text":"Six commandos drop onto the target and fight for 40s."},
 {"name":"Lucia Marin","role":"Senator","slug":"senator","dress":2,"power":"Public Works Bill","text":"Construction nearby jumps ahead 35%. Workers build and gather 50% faster for 25s."},
 {"name":"Kenji Arata","role":"Defense Minister","slug":"defense","dress":1,"power":"Iron Umbrella","text":"Everything you own inside takes 40% less damage for 20s."},
 {"name":"Yuri Balan","role":"Party Commissar","slug":"commissar","dress":5,"power":"No Step Back","text":"Troops lose 8% health, then move 30% faster and hit 35% harder for 18s."},
 {"name":"Rhea Okafor","role":"Admiral","slug":"admiral","dress":2,"power":"Offshore Salvo","text":"Six cruise missiles strike a line from twice the normal range."},
 {"name":"Sela Brandt","role":"Air Marshal","slug":"airmarshal","dress":3,"power":"Strafing Run","text":"Cannon fire rips along a 16-tile lane."},
 {"name":"Viktor Hale","role":"Tank Commander","slug":"tanker","dress":4,"power":"Steel Charge","text":"Vehicles move and fire 50% faster and take 40% less damage for 12s."},
 {"name":"Mina Sorel","role":"Cyber Chief","slug":"cyber","dress":2,"power":"Blackout","text":"Enemy vehicles and armed buildings cannot fire for 8s."},
 {"name":"Omar Nadir","role":"Combat Engineer","slug":"engineer","dress":4,"power":"Field Workshop","text":"Repairs vehicles and buildings inside 3% per second for 20s."},
 {"name":"Greta Lindqvist","role":"Sniper Ace","slug":"sniper","dress":2,"power":"Marked for Death","text":"One bullet: 400 damage to the strongest enemy soldier or vehicle in the circle."},
 {"name":"Rafael Duarte","role":"Rebel Leader","slug":"rebel","dress":5,"power":"Popular Uprising","text":"Ten armed volunteers join you for 45s."},
 {"name":"Ingrid Falk","role":"Diplomat","slug":"diplomat","dress":2,"power":"Ceasefire","text":"Nobody in the circle, friend or enemy, can fire for 8s."},
 {"name":"Noor Haddix","role":"Weather Scientist","slug":"weather","dress":1,"power":"Cold Front","text":"Enemies inside move 40% slower and freeze for light damage for 14s."},
 {"name":"Callum Reyes","role":"Press Secretary","slug":"press","dress":0,"power":"Breaking Story","text":"Enemy troops doubt the war and deal 30% less damage for 18s."},
 {"name":"Amara Quill","role":"Treasury Secretary","slug":"treasury","dress":2,"power":"War Bonds","text":"You gain 300 Money and each living ally gains 150."},
 {"name":"Boris Kettler","role":"Demolitions Expert","slug":"demolition","dress":4,"power":"Bunker Buster","text":"One deep charge: heavy damage to buildings, light to troops."},
 {"name":"Yuki Tamsin","role":"Drone Ace","slug":"droneace","dress":1,"power":"Drone Swarm","text":"Twelve drones each dive on an enemy in the circle."},
 {"name":"Solomon Tarrow","role":"Governor","slug":"governor","dress":0,"power":"Call-Up Order","text":"Training at buildings nearby jumps ahead 20s."},
 {"name":"Nadia Petrosk","role":"Ranger Captain","slug":"ranger","dress":2,"power":"Forced March","text":"Your troops move 30% faster for 25s and the ground ahead is revealed."},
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
