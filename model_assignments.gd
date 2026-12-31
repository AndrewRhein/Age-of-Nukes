extends RefCounted
# Local art only. Saved cells use stable source and civilization keys, never
# roster indices, display names, mesh numbers or user-supplied resource paths.
const FORMAT="aon-models-1"
const SHARED="shared"
var keys=[]
var choices={}
var native={}
var edits={}
var resolved={}

func _init(art):
 var db=art.db
 for i in db.nations.size():keys.append(art.art_key(i))
 for k in db.types:
  var d=db.types[k]
  if d.get("tech",false) or d.has("only_for") or d.get("hero",false) or k=="president":continue
  var base=db.catalog.get(k,db.catalog.get(d.get("look","")))
  if not base:continue
  choices[k]={}
  native[k]={}
  add_source(k,SHARED,-1,"Shared",base)
 # Index metadata once. Rendering loads texture sheets and meshes lazily.
 for i in keys.size():
  if not art.has_art(i):continue
  var data=JSON.parse_string(FileAccess.get_file_as_string(art.art_file(i)))
  if not data is Dictionary or not data.get("catalog") is Dictionary:continue
  var borrow=data.get("borrow",{})
  for k in choices:
   var role=k if db.catalog.has(k) else db.types[k].look
   var model=data.catalog.get(k,data.catalog.get(role))
   if not model:
    var family=borrow.get(role,borrow.get("*",""))
    for j in int(db.built_in):
     if family==db.nations[j][0] and choices[k].has(keys[j]):native[k][keys[i]]=keys[j]
    continue
   if i<db.built_in and k in ["guard","fort","coastal"] and model.get("flat",false) and db.catalog[k].get("emplacement",false):continue
   add_source(k,keys[i],i,db.nations[i][0],model)
   native[k][keys[i]]=keys[i]
 refresh()

func add_source(k,key,civ,title,model):
 var styles=model.get("skins",[])
 var name="Mixed styles" if styles else model.get("name",k)
 choices[k][key]={"civ":civ,"style":-1,"label":title+" · "+name}
 for j in styles.size():
  var s=styles[j]
  if s.has("source"):
   choices[k][key+"|"+s.source]={"civ":civ,"style":j,"label":title+" · "+s.get("name",s.source)}

# An omitted cell keeps the original national kit. An explicit empty
# string follows the row default even if this nation has its own kit.
func get_cell(k,civ):
 if civ<0:return edits.get(k,{}).get("*",SHARED)
 return edits.get(k,{}).get(keys[civ],native[k].get(keys[civ],""))

func refresh(role=""):
 for k in [role] if role else choices:
  var row=[]
  var fallback=get_cell(k,-1)
  for i in keys.size():
   var key=get_cell(k,i)
   row.append(choices[k][key if key else fallback])
  resolved[k]=row

func put(k,civ,token):
 if not choices.has(k) or civ< -1 or civ>=keys.size():return
 if not choices[k].has(token) and not (civ>=0 and token==""):return
 var key="*" if civ<0 else keys[civ]
 if token==(SHARED if civ<0 else native[k].get(key,"")):
  if edits.has(k):
   edits[k].erase(key)
   if edits[k].is_empty():edits.erase(k)
 else:
  if not edits.has(k):edits[k]={}
  edits[k][key]=token

func share(k,count):
 for i in count:put(k,i,"")

func read_rows(rows,strict=false):
 if not rows is Dictionary:return false
 var before=edits
 edits={}
 for k in rows:
  if not choices.has(k) or not rows[k] is Dictionary:
   if strict:
    edits=before
    return false
   continue
  for key in rows[k]:
   var token=rows[k][key]
   var i=keys.find(key)
   if (i<0 and key!="*") or not token is String or not (choices[k].has(token) or (i>=0 and token=="")):
    if strict:
     edits=before
     return false
    continue
   put(k,i,token)
 refresh()
 return true

func import_plan(data):
 if not data is Dictionary or data.get("format")!=FORMAT or not data.get("rows") is Dictionary:return false
 # The offline sheet edits only the listed nations. Keep other installed packs.
 var rows=edits.duplicate(true)
 for k in data.rows:
  if not data.rows[k] is Dictionary or not data.rows[k].has("*"):return false
  if not rows.has(k):rows[k]={}
  rows[k].merge(data.rows[k],true)
 return not data.rows.is_empty() and read_rows(rows,true)
