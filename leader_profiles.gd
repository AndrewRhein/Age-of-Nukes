extends RefCounted

# Append only. These IDs represent portraits, never indices into the model library.
const FIRST=1001
const SIZE=192
const SHEET=preload("res://art/leader_profiles.webp")
const Invented=preload("res://invented_heroes.gd")
const NAMES=[
 "Nicolás Maduro",
 "Marco Rubio",
 "Ron DeSantis",
 "Gavin Newsom",
 "JD Vance",
 "Kamala Harris",
 "Pete Hegseth",
 "Alexandria Ocasio-Cortez",
 "Keir Starmer",
 "Friedrich Merz",
 "Giorgia Meloni",
 "Mark Carney",
 "Benjamin Netanyahu",
 "Recep Tayyip Erdoğan",
 "Claudia Sheinbaum",
 "Lai Ching-te",
 "Dan Caine",
 "Alexus Grynkewich",
 "Mark Milley",
 "Lloyd Austin",
 "Valerii Zaluzhnyi",
 "Oleksandr Syrskyi",
 "Valery Gerasimov",
 "Sergei Shoigu",
 "David Petraeus",
 "Colin Powell",
 "Norman Schwarzkopf",
 "Douglas MacArthur",
 "Charles de Gaulle",
 "Moshe Dayan",
 "Võ Nguyên Giáp",
 "Dwight D. Eisenhower",
 "John F. Kennedy",
 "Lyndon B. Johnson",
 "Richard Nixon",
 "Jimmy Carter",
 "Nikita Khrushchev",
 "Leonid Brezhnev",
 "Mao Zedong",
 "Deng Xiaoping",
 "Gamal Abdel Nasser",
 "Anwar Sadat",
 "Golda Meir",
 "Saddam Hussein",
 "Jawaharlal Nehru",
 "Hồ Chí Minh",
 "Lee Kuan Yew",
 "Corazon Aquino",
]

static func has_id(id:int)->bool:
 return id>=FIRST and id<FIRST+NAMES.size()

static func region(id:int)->Rect2:
 if not has_id(id):return Rect2()
 var i=id-FIRST
 return Rect2(i%8*SIZE,floori(i/8.)*SIZE,SIZE,SIZE)

# A portrait leader or an invented hero: any identity a seat may wear.
static func is_identity(id:int)->bool:
 return has_id(id) or Invented.has_id(id)

static func identity(id:int)->Dictionary:
 if Invented.has_id(id):return Invented.identity(id)
 if not has_id(id):return {}
 return {"name":NAMES[id-FIRST],"heroModel":id}

static func choices(models:Array)->Array:
 var all=models.duplicate()
 for i in NAMES.size():all.append(identity(i+FIRST))
 for i in Invented.HEROES.size():all.append(Invented.identity(i+Invented.FIRST))
 return all
