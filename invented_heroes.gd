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
