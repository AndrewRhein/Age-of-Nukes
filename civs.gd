extends Node
# Adds the custom civs (civs/README.md) behind the built-in nations, in the order
# the engine gives them. A game built from source has them baked in. The installed
# game has none: it keeps one file per civ in the civs folder of the player's
# profile, and this node keeps that folder the same as everyone else's.
const FOLDER="user://civs/"
const INDEX=FOLDER+"index.json"
const DATA=FOLDER+"data/"
const SOURCE="https://github.com/AndrewRhein/Age-of-Nukes/releases/download/civs/"
const LARGEST=60000000
# New civs are here, but the game was started without them.
signal fresh
var note=""
static var opened=[]
# Once per run, so that a broken list can never restart the game over and over.
static var told=false

static func node_app(folder):
 var app=folder.path_join("node.exe") if OS.get_name()=="Windows" else "node"
 return "node" if OS.has_feature("editor") and not FileAccess.file_exists(app) else app
static func engine_folder():
 return ProjectSettings.globalize_path("res://engine") if OS.has_feature("editor") and DirAccess.dir_exists_absolute(ProjectSettings.globalize_path("res://engine")) else OS.get_executable_path().get_base_dir().path_join("engine")
static func read(path):
 return JSON.parse_string(FileAccess.get_file_as_string(path)) if FileAccess.file_exists(path) else null
static func baked():
 var list=read("res://data/civs.json")
 return list if list is Array else []
static func valid(name):
 var rule=RegEx.create_from_string("^[a-z][a-z0-9-]*\\.[0-9a-f]{12}\\.zip$")
 return rule.search(str(name))!=null

# A civ may bring its own pictures, models and numbers: no scripts or scenes, and
# nothing that would take the place of a file of the game or of another civ.
static func harmless(path,key):
 var zip=ZIPReader.new()
 if zip.open(path)!=OK:return false
 var own=RegEx.create_from_string("^(civs/%s/civ\\.json|data/([a-z]+-)?civ-%s[-.][^/]*(json|bin)|art/([^/]*[-_])?civ-%s\\.png\\.import|art/buildings/civ-%s/[^/]+\\.png\\.import|\\.godot/imported/[^/]+\\.ctex)$"%[key,key,key,key])
 var names=zip.get_files()
 zip.close()
 for name in names:
  if own.search(name)==null or name.begins_with(".godot") and ResourceLoader.exists("res://"+name) and not old_art(key,name):
   push_warning("Not a custom civ: %s holds %s"%[path.get_file(),name])
   return false
 return names.size()>0
# Converted art of an earlier version of the same civ, which the new one replaces.
static func old_art(key,name):
 for file in opened:
  if file.get_slice(".",0)!=key:continue
  var zip=ZIPReader.new()
  if zip.open(FOLDER+file)==OK and name in zip.get_files():return true
 return false

# Opens the fetched files and lets the engine work out their numbers.
static func fetched():
 OS.set_environment("AGE_OF_NUKES_CIVS","")
 var index=read(INDEX)
 if not index is Array:return []
 var data=ProjectSettings.globalize_path(DATA)
 DirAccess.make_dir_recursive_absolute(data)
 for f in DirAccess.get_files_at(data):DirAccess.remove_absolute(data.path_join(f))
 var files=[]
 var listed=index.map(func(civ):return str(civ.get("file","")) if civ is Dictionary else "")
 for civ in index:
  if not civ is Dictionary or not valid(civ.get("file","")):continue
  var file=str(civ.file)
  var key=file.get_slice(".",0)
  if not file in opened:
   if not harmless(FOLDER+file,key) or not ProjectSettings.load_resource_pack(FOLDER+file):continue
   opened.append(file)
  var words=FileAccess.get_file_as_bytes("res://civs/%s/civ.json"%key)
  if words.is_empty():continue
  files.append(file)
  var out=FileAccess.open(data.path_join(key+".json"),FileAccess.WRITE)
  out.store_buffer(words)
  out.close()
 # What the list no longer names goes. A file in use stays until the next start.
 for f in DirAccess.get_files_at(FOLDER):
  if f.ends_with(".part") or valid(f) and not f in listed and not f in opened:DirAccess.remove_absolute(FOLDER+f)
 if files.is_empty():return []
 OS.set_environment("AGE_OF_NUKES_CIVS",data)
 var engine=engine_folder()
 var list=ProjectSettings.globalize_path(FOLDER+"list.json")
 if OS.execute(node_app(engine),[engine.path_join("civ_list.mjs"),"--list",list])==0:
  var made=read(FOLDER+"list.json")
  if made is Array:return made
 # Without its numbers a civ cannot be shown, so the engine must not have it either.
 OS.set_environment("AGE_OF_NUKES_CIVS","")
 return []

static func join(db):
 db.built_in=db.nations.size()
 db.civ_keys={}
 var list=baked()
 if list.is_empty():list=fetched()
 for own in list:
  var civ=db.nations.size()
  db.civ_keys[civ]=own.key
  db.nations.append([own.name,"Custom civilization","Shared technology tree","star"])
  db.doctrines.append({"title":own.title,"text":own.text})
  for k in db.types:
   var d=db.types[k]
   d.names.append(own.names.get(k,d.name))
   d.prices.append(own.prices[k])
   if own.national.has(k):
    if not d.has("national"):d.national={}
    d.national[str(civ)]=own.national[k]
   if d.has("only_for") and k in own.offered:d.only_for.append(civ)
# Their flags, below the built-in ones on one sheet.
static func flags(db,sheet):
 if db.civ_keys.is_empty():return sheet
 var first=plain(sheet)
 var both=Image.create_empty(first.get_width(),160*db.nations.size(),false,Image.FORMAT_RGBA8)
 both.blit_rect(first,Rect2i(0,0,first.get_width(),160*int(db.built_in)),Vector2i.ZERO)
 for civ in db.civ_keys:
  var path="res://art/flag-civ-%s.png"%db.civ_keys[civ]
  if ResourceLoader.exists(path):both.blit_rect(plain(load(path)),Rect2i(0,0,640,160),Vector2i(0,160*int(civ)))
 return ImageTexture.create_from_image(both)
static func plain(texture):
 var image=texture.get_image()
 if image.is_compressed():image.decompress()
 image.convert(Image.FORMAT_RGBA8)
 image.clear_mipmaps()
 return image

# Looks for new civs without holding up the game. Each civ counts as soon as its
# file is here and whole, so closing the game early or one bad file costs only
# the civs that are still missing. The next start asks for those again.
func fetch():
 if not baked().is_empty():return
 DirAccess.make_dir_recursive_absolute(FOLDER)
 var source=OS.get_environment("AGE_OF_NUKES_CIV_SOURCE") if OS.has_environment("AGE_OF_NUKES_CIV_SOURCE") else SOURCE
 var got=await ask(source+"index.json","")
 if got==null:
  if not read(INDEX) is Array:note="Custom civs could not be downloaded. Check the connection and restart."
  return
 var index=JSON.parse_string(got.get_string_from_utf8())
 if not index is Array or index.size()>200:return
 var before=read(INDEX)
 var old=before if before is Array else []
 var missing=[]
 for civ in index:
  if not civ is Dictionary or not valid(civ.get("file","")) or not str(civ.get("sha256","")).begins_with(str(civ.file).get_slice(".",1)):return
  if not FileAccess.file_exists(FOLDER+str(civ.file)):missing.append(civ)
 keep(index,old)
 var failed=0
 for i in missing.size():
  var civ=missing[i]
  note="Getting new civs: %s   (%d of %d)"%[str(civ.get("name","")),i+1,missing.size()]
  var part=FOLDER+str(civ.file)+".part"
  if await ask(source+str(civ.file),part)==null or FileAccess.get_sha256(part)!=str(civ.sha256) or DirAccess.rename_absolute(part,FOLDER+str(civ.file))!=OK:
   DirAccess.remove_absolute(part)
   failed+=1
   continue
  keep(index,old)
 note="Some custom civs could not be downloaded. Restart the game to try again." if failed else ""
 if told or JSON.stringify(read(INDEX))==JSON.stringify(before):return
 told=true
 fresh.emit()
# Writes the list of the civs that are here. One whose new file is still missing
# stays in its old version.
static func keep(index,old):
 var list=[]
 for civ in index:
  if FileAccess.file_exists(FOLDER+str(civ.file)):list.append(civ)
  else:
   for was in old:
    if was is Dictionary and str(was.get("file","")).get_slice(".",0)==str(civ.file).get_slice(".",0) and FileAccess.file_exists(FOLDER+str(was.file)):list.append(was)
 if list.is_empty() and not index.is_empty() or JSON.stringify(read(INDEX))==JSON.stringify(list):return
 var out=FileAccess.open(INDEX,FileAccess.WRITE)
 if out==null:return
 out.store_string(JSON.stringify(list))
 out.close()
func ask(url,file):
 var web=HTTPRequest.new()
 web.use_threads=true
 web.body_size_limit=LARGEST
 web.timeout=600. if file else 15.
 web.download_file=file
 add_child(web)
 var answer=[ERR_CANT_CONNECT,0,[],PackedByteArray()]
 if web.request(url)==OK:answer=await web.request_completed
 web.queue_free()
 return answer[3] if answer[0]==HTTPRequest.RESULT_SUCCESS and answer[1]==200 else null
