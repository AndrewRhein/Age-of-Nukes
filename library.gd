extends Node
# Model library: every 3D model in the repository with its stable ID and the
# game roles that use it. Reads data/models.json from tools/model_index.mjs.
# main.gd adds it as a child. It draws on its own layer above the menu.
const GOLD=Color("edc889")
const LIGHT=Color("e4edea")
const FADE=Color("a2b7bf")
const GREEN=Color("8fd47a")
const CATEGORIES=["All types","Ground vehicle","Artillery","Ship","Aircraft","Infantry","Building","Missile","Procedural","Civilian","Projectile","World leader"]
const SHOWS=["Used and unused","Used in the game","Not used"]
# Pieces that depend on their neighbours stay out of the 3D viewer.
const SURFACES=["wall","reinforced","gate","road","bridge","runway","pipe","field"]
var data={}
var models=[]
var shown=[]
var show=0
var kind=0
var query=""
var chosen=""
var layer=CanvasLayer.new()
var root=Control.new()
var list
var detail
var detail_scroll
var detail_actions
var g

func _ready():
 var path="res://data/models.json"
 if FileAccess.file_exists(path):
  var parsed=JSON.parse_string(FileAccess.get_file_as_string(path))
  if parsed is Dictionary:
   data=parsed
   models=data.get("models",[])
 layer.layer=20
 add_child(layer)
 layer.add_child(root)
 root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 root.visible=false
 g=get_parent()
 get_viewport().size_changed.connect(resized)

func resized():
 if root.visible:build()

func _unhandled_input(e):
 if root.visible and e is InputEventKey and e.pressed and not e.echo and e.keycode==KEY_ESCAPE:
  close()
  get_viewport().set_input_as_handled()

func ids_for(key,skin=-1,nation=""):
 var out=[]
 for m in models:
  for u in m.uses:
   if u.key==key and u.get("nation","")==nation and (skin<0 or int(u.skin)<0 or int(u.skin)==skin) and not m.id in out:out.append(m.id)
 return out

func open():
 if g.page!="home":g.home()
 root.visible=true
 build()

func close():
 root.visible=false
 for c in root.get_children():
  root.remove_child(c)
  c.queue_free()
 list=null
 detail=null
 detail_scroll=null
 detail_actions=null

# Home visits keep their warm pictures. Once a match opens there is no
# visible library to display them; keep missing-file markers but release
# decoded textures until the next library visit.
func release_pictures_for_game():
 if root.visible:return
 for id in pictures.keys():
  if pictures[id]!=null:pictures.erase(id)

func skin(bg,edge):
 var st=StyleBoxFlat.new()
 st.bg_color=bg
 st.border_color=edge
 st.set_border_width_all(1)
 st.set_corner_radius_all(4)
 st.content_margin_left=8
 st.content_margin_right=8
 return st

func put(parent,n,x,y,w,h):
 parent.add_child(n)
 n.position=Vector2(x,y)
 n.size=Vector2(w,h)
 if not n is ItemList and not n is LineEdit:n.focus_mode=Control.FOCUS_NONE
 n.add_theme_font_size_override("font_size",15)
 return n

func text(parent,txt,x,y,w,h,fs,c):
 var n=put(parent,Label.new(),x,y,w,h)
 n.text=txt
 n.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 n.add_theme_font_size_override("font_size",fs)
 n.add_theme_color_override("font_color",c)
 return n

func button(parent,txt,x,y,w,h,cb,gold=false):
 var b=put(parent,Button.new(),x,y,w,h)
 b.text=txt
 b.clip_text=true
 b.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND
 b.add_theme_color_override("font_color",Color("14212a") if gold else LIGHT)
 b.add_theme_color_override("font_hover_color",Color.WHITE)
 b.add_theme_color_override("font_disabled_color",Color("6d7e88"))
 b.add_theme_stylebox_override("normal",skin(GOLD if gold else Color("203542"),Color("ebce96") if gold else Color("516473")))
 b.add_theme_stylebox_override("hover",skin(Color("385468"),GOLD))
 b.add_theme_stylebox_override("pressed",skin(Color("142535"),GOLD))
 b.add_theme_stylebox_override("disabled",skin(Color("17242e"),Color("33434e")))
 b.pressed.connect(cb)
 return b

func choice(arr,index,x,y,w,cb):
 var b=put(root,OptionButton.new(),x,y,w,38)
 for i in arr:b.add_item(i)
 b.select(index)
 b.add_theme_stylebox_override("normal",skin(Color("192e3d"),Color("415766")))
 b.item_selected.connect(cb)
 return b

func build():
 for c in root.get_children():
  root.remove_child(c)
  c.queue_free()
 var w=root.size.x if root.size.x>0 else g.size.x
 var h=root.size.y if root.size.y>0 else g.size.y
 var back=ColorRect.new()
 root.add_child(back)
 back.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 back.color=Color("061321f5")
 var bar=put(root,ColorRect.new(),0,0,w,4)
 bar.color=GOLD
 text(root,"MODEL LIBRARY     /     EVERY 3D MODEL IN THE REPOSITORY",36,25,w-220,25,14,GOLD)
 button(root,"Back",w-141,32,110,40,close)
 if not models:
  text(root,"No model list found. Run  node tools/model_index.mjs  from the repository root, then restart.",36,70,w-72,60,17,LIGHT)
  return
 text(root,"%d models     ·     %d used in the game     ·     %d not used"%[int(data.total),int(data.used),int(data.unused)],34,50,w-220,40,22,LIGHT)
 var search=put(root,LineEdit.new(),36,100,250,38)
 search.text=query
 search.placeholder_text="Search name, ID, nation or role"
 search.text_changed.connect(func(t):query=t.strip_edges().to_lower();fill())
 choice(SHOWS,show,296,100,190,func(i):show=i;fill())
 choice(CATEGORIES,kind,496,100,170,func(i):kind=i;fill())
 var list_w=clampf(w*.46,420.,640.)
 list=put(root,ItemList.new(),36,150,list_w,h-186)
 list.fixed_icon_size=Vector2i(44,44)
 list.add_theme_stylebox_override("panel",skin(Color("0c1b27ee"),Color("415766")))
 list.add_theme_color_override("font_color",LIGHT)
 list.item_selected.connect(func(i):pick(shown[i]))
 list.item_activated.connect(func(i):pick(shown[i]);view())
 var panel=put(root,VBoxContainer.new(),list_w+60,150,w-list_w-96,h-186)
 panel.add_theme_constant_override("separation",12)
 detail_scroll=ScrollContainer.new()
 detail_scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 detail_scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
 panel.add_child(detail_scroll)
 detail=VBoxContainer.new()
 detail.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 detail_scroll.add_child(detail)
 detail_actions=HBoxContainer.new()
 detail_actions.add_theme_constant_override("separation",12)
 panel.add_child(detail_actions)
 fill()

func matches(m):
 if show==1 and not m.used:return false
 if show==2 and m.used:return false
 if kind>0 and m.category!=CATEGORIES[kind]:return false
 if query=="":return true
 var words=" ".join(PackedStringArray([m.id,m.name,m.nation,m.role,m.category,m.file])).to_lower()
 for u in m.uses:words+=" "+str(u.name).to_lower()+" "+str(u.key).to_lower()+" "+str(u.get("nation","")).to_lower()
 return query in words or query.replace(" ","") in words.replace("-","").replace(" ","")

func fill():
 if not list:return
 list.clear()
 shown=models.filter(matches)
 var at=-1
 for i in shown.size():
  var m=shown[i]
  list.add_item("%s     %s     ·  %s"%[m.id,m.name,"IN USE" if m.used else "not used"])
  var icon=thumb(m)
  if icon:list.set_item_icon(i,icon)
  list.set_item_custom_fg_color(i,LIGHT if m.used else FADE)
  list.set_item_tooltip(i,m.file)
  if m.id==chosen:at=i
 if at<0 and shown:at=0
 if at>=0:
  list.select(at)
  list.ensure_current_is_visible()
  pick(shown[at])
 else:
  chosen=""
  describe(null)

# Rendered in the model viewer and stored as data/library/<id>.pic (WebP).
var pictures={}
func picture(m):
 if not pictures.has(m.id):
  pictures[m.id]=null
  var path="res://data/library/%s.pic"%m.id
  if FileAccess.file_exists(path):
   var image=Image.new()
   if image.load_webp_from_buffer(FileAccess.get_file_as_bytes(path))==OK:pictures[m.id]=ImageTexture.create_from_image(image)
 return pictures[m.id]

func thumb(m):
 var art=picture(m)
 if art:return art
 for u in m.uses:
  var tile=int(u.get("portrait",-1))
  if tile>=0:
   var sheet=u.get("shared","shared")
   # A nation's portraits may not be in memory yet.
   if not g.vis.textures.has(sheet):g.vis.textures[sheet]=load("res://art/"+sheet+".png")
   var shared=g.vis.textures[sheet]
   var a=AtlasTexture.new()
   a.atlas=shared
   a.region=Rect2(tile%16*256,floori(tile/16.)*256,256,256)
   return a
 return null

func pick(m):
 chosen=m.id
 describe(m)

func detail_text(value,height,font_size,color):
 var label=text(detail,value,0,0,0,height,font_size,color)
 label.custom_minimum_size.y=height

func describe(m):
 for container in [detail,detail_actions]:
  for child in container.get_children():
   container.remove_child(child)
   child.queue_free()
 detail_scroll.set_deferred("scroll_vertical",0)
 if m==null:
  detail_text("No model matches the search.",26,17,FADE)
  return
 var art=thumb(m)
 if art:
  var side=320 if picture(m) else 176
  var frame=put(detail,Panel.new(),0,0,side,side)
  frame.custom_minimum_size=Vector2(side,side)
  frame.size_flags_horizontal=Control.SIZE_SHRINK_BEGIN
  frame.add_theme_stylebox_override("panel",skin(Color("0c1b27ee"),Color("415766")))
  var pic=put(frame,TextureRect.new(),8,8,side-16,side-16)
  pic.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
  pic.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
  pic.texture=art
 detail_text(m.id,44,34,GOLD)
 detail_text(m.name,32,22,LIGHT)
 var about=[m.role,m.nation,m.category].filter(func(s):return s!="")
 detail_text("  ·  ".join(PackedStringArray(about)),24,15,FADE)
 detail_text(m.file,22,14,FADE)
 if m.used:
  detail_text("IN USE",24,15,GREEN)
  for u in m.uses:
   var how="" if u["as"]=="model" else "   ("+u["as"]+")"
   if u.has("nation"):how+="   ·   "+u.nation
   detail_text("•  %s   %s%s"%[u.name,u.key,how],24,15,LIGHT)
 elif m.category=="World leader":
  detail_text("STATIC MODEL",24,15,GOLD)
  detail_text("Gallery figure at Marine scale.",24,15,FADE)
 else:
  detail_text("NOT USED IN THE GAME",24,15,FADE)
  detail_text("No unit, building or style loads this model yet.",24,15,FADE)
 var v=button(detail_actions,"View in 3D",0,0,150,42,view,true)
 v.custom_minimum_size=Vector2(150,42)
 if target(m).is_empty():
  v.disabled=true
  v.tooltip_text="Only models the game uses can be shown in 3D." if not m.used else "This piece is shown in place on the map, not in the 3D viewer."
 var copy=button(detail_actions,"Copy ID",0,0,120,42,func():DisplayServer.clipboard_set(m.id))
 copy.custom_minimum_size=Vector2(120,42)

func viewable(key):
 if key in g.inspect_keys:return true
 if not g.db.types.has(key) or key in SURFACES:return false
 var model=g.db.catalog.get(key,{})
 return g.db.types[key].get("b",false) and model.get("kit",false) and model.has("ruin")

func target(m):
 for u in m.uses:
  if viewable(u.key):return u
 return {}

func view():
 var m=null
 for x in models:
  if x.id==chosen:m=x
 if m==null:return
 var u=target(m)
 if u.is_empty():return
 if not u.key in g.inspect_keys:g.inspect_keys.append(u.key)
 g.inspect_idx=g.inspect_keys.find(u.key)
 g.vis.study_skin=maxi(0,int(u.skin))
 g.study_civ=1
 for i in g.db.nations.size():
  if g.db.nations[i][0]==u.get("nation",""):g.study_civ=i
 # Each worker source represents one job in its family's shared outfit.
 # Open the selected source's animation rather than the previously viewed job.
 if u.key=="worker":
  match u["as"]:
   "model":g.study_job=1
   "trade 2 of 4":g.study_job=2
   "trade 3 of 4":g.study_job=3
   "trade 4 of 4":g.study_job=4
   _:g.study_job=0
 close()
 g.inspect()

