extends CanvasLayer
const LeaderProfiles=preload("res://leader_profiles.gd")

# Local-only identity chooser for model and portrait identities. No
# simulation rules, unit stats or ability data belong in this interface.
const FACES=preload("res://art/hero_portraits.webp")
const FACE_SIZE=96
const FACE_COLUMNS=8
const RANDOM=-1
const NONE=-2

var g
var replacement=false
var launch=false
var picked=NONE
var shell:ColorRect
var panel:PanelContainer
var search:LineEdit
var list:ItemList
var portrait:TextureRect
var identity:Label
var availability:Label
var apply_button:Button
var cancel_button:Button
var rows:Array=[]
var icons={}
var figure_button:Button
var viewer:PanelContainer
var studio

func _init(game,replace:bool,initial:int,start_match=false):
 g=game
 replacement=replace
 launch=start_match
 picked=initial
 layer=40

func _ready():
 shell=ColorRect.new()
 shell.color=Color(0.025,0.04,0.055,.93)
 shell.mouse_filter=Control.MOUSE_FILTER_STOP
 add_child(shell)
 shell.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 panel=PanelContainer.new()
 var style=StyleBoxFlat.new()
 style.bg_color=Color("142231")
 style.border_color=Color("c9ac6f")
 style.set_border_width_all(1)
 style.set_corner_radius_all(5)
 style.content_margin_left=20
 style.content_margin_right=20
 style.content_margin_top=16
 style.content_margin_bottom=16
 panel.add_theme_stylebox_override("panel",style)
 shell.add_child(panel)
 var v=VBoxContainer.new()
 v.add_theme_constant_override("separation",10)
 panel.add_child(v)
 var heading=Label.new()
 heading.text="Choose a replacement hero" if replacement else "Choose your starting hero"
 heading.add_theme_font_size_override("font_size",24)
 heading.add_theme_color_override("font_color",Color("ebd39a"))
 v.add_child(heading)
 var sub=Label.new()
 sub.text="Choose an available portrait. Normal recruitment cost and queue still apply." if replacement else "Shared opening · duplicate choices go to the lowest seat; others keep a seeded draw." if g.in_room() else "Random keeps the normal seeded deal. Your choice changes identity only."
 sub.add_theme_font_size_override("font_size",15)
 v.add_child(sub)
 search=LineEdit.new()
 search.placeholder_text="Find a hero by name…"
 search.clear_button_enabled=true
 search.custom_minimum_size.y=34
 search.text_changed.connect(func(_s):rebuild())
 v.add_child(search)
 var middle=HBoxContainer.new()
 middle.size_flags_vertical=Control.SIZE_EXPAND_FILL
 middle.add_theme_constant_override("separation",20)
 v.add_child(middle)
 list=ItemList.new()
 list.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 list.size_flags_vertical=Control.SIZE_EXPAND_FILL
 list.fixed_icon_size=Vector2i(52,52)
 list.add_theme_constant_override("v_separation",6)
 list.add_theme_font_size_override("font_size",16)
 list.item_selected.connect(select_row)
 list.item_activated.connect(func(_at):confirm())
 middle.add_child(list)
 var detail=VBoxContainer.new()
 detail.custom_minimum_size.x=196
 detail.add_theme_constant_override("separation",10)
 middle.add_child(detail)
 portrait=TextureRect.new()
 portrait.custom_minimum_size=Vector2(164,164)
 portrait.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
 portrait.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
 portrait.texture_filter=CanvasItem.TEXTURE_FILTER_LINEAR
 detail.add_child(portrait)
 identity=Label.new()
 identity.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 identity.add_theme_font_size_override("font_size",19)
 detail.add_child(identity)
 availability=Label.new()
 availability.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 availability.add_theme_font_size_override("font_size",14)
 availability.add_theme_color_override("font_color",Color("b6c5d2"))
 detail.add_child(availability)
 var footer=HBoxContainer.new()
 footer.alignment=BoxContainer.ALIGNMENT_END
 v.add_child(footer)
 figure_button=Button.new()
 figure_button.text="View 3D model"
 figure_button.pressed.connect(view_model)
 footer.add_child(figure_button)
 cancel_button=Button.new()
 cancel_button.text="Cancel"
 cancel_button.custom_minimum_size=Vector2(116,40)
 cancel_button.pressed.connect(cancel)
 footer.add_child(cancel_button)
 apply_button=Button.new()
 apply_button.text="Recruit chosen hero" if replacement else "Start with this hero" if launch else "Use this hero"
 apply_button.custom_minimum_size=Vector2(192,40)
 apply_button.pressed.connect(confirm)
 footer.add_child(apply_button)
 get_viewport().size_changed.connect(arrange)
 arrange()
 rebuild()
 search.grab_focus()

func arrange():
 if not is_instance_valid(panel):return
 var viewport=get_viewport().get_visible_rect().size
 var bounds=Vector2(minf(760,viewport.x-56),minf(670,viewport.y-48))
 panel.size=bounds
 panel.position=(viewport-panel.size)*.5

 if is_instance_valid(viewer):
  viewer.size=bounds
  viewer.position=panel.position

func view_model():
 if not LeaderProfiles.has_id(picked) or not rows.has(picked) or is_instance_valid(viewer):return
 panel.hide()
 viewer=PanelContainer.new()
 viewer.add_theme_stylebox_override("panel",panel.get_theme_stylebox("panel"))
 shell.add_child(viewer)
 var column=VBoxContainer.new()
 viewer.add_child(column)
 var title=Label.new()
 title.text=LeaderProfiles.identity(picked).name
 title.add_theme_font_size_override("font_size",22)
 title.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 column.add_child(title)
 studio=preload("res://leader_studio.gd").new()
 viewer.add_child(studio)
 var picture=TextureRect.new()
 picture.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
 picture.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
 picture.size_flags_vertical=Control.SIZE_EXPAND_FILL
 picture.texture=studio.get_texture()
 column.add_child(picture)
 var bar=HBoxContainer.new()
 bar.alignment=BoxContainer.ALIGNMENT_CENTER
 column.add_child(bar)
 for option in [["Front",0.,false],["Angle",.66,false],["Side",1.47,false],["Full model",.3,true],["Back view",PI,true]]:
  var b=Button.new()
  b.text=option[0]
  b.pressed.connect(studio.view.bind(option[1],option[2]))
  bar.add_child(b)
 var close=Button.new()
 close.text="Done"
 close.pressed.connect(close_model)
 bar.add_child(close)
 arrange()
 studio.show_model(picked,.24)
 close.grab_focus()

func close_model():
 if not is_instance_valid(viewer):return
 viewer.queue_free()
 viewer=null
 studio=null
 panel.show()
 figure_button.grab_focus()

func model(id:int):
 return g.hero_choice_model(id)

func icon(id:int):
 if id<RANDOM+1:return null
 if not icons.has(id):
  var index=id-189
  if LeaderProfiles.Invented.has_id(id):
   var badge=AtlasTexture.new()
   badge.atlas=LeaderProfiles.Invented.portrait(id)
   badge.region=Rect2(0,0,LeaderProfiles.Invented.SIZE,LeaderProfiles.Invented.SIZE)
   icons[id]=badge
   return badge
  var extended=LeaderProfiles.has_id(id)
  if not extended and (index<0 or index>=37):return null
  var crop=AtlasTexture.new()
  crop.filter_clip=true
  crop.atlas=LeaderProfiles.SHEET if extended else FACES
  crop.region=LeaderProfiles.region(id) if extended else Rect2((index%FACE_COLUMNS)*FACE_SIZE,floori(float(index)/FACE_COLUMNS)*FACE_SIZE,FACE_SIZE,FACE_SIZE)
  icons[id]=crop
 return icons[id]

func search_key(value:String):
 var key=value.strip_edges().to_lower()
 for pair in ["áa","ée","íi","óo","öo","ồo","úu","üu","ğg","ễe","êe","õo"]:
  key=key.replace(pair[0],pair[1])
 return key

func rebuild():
 rows.clear()
 list.clear()
 var query=search_key(search.text)
 if not replacement and (query.is_empty() or "random seeded deal".contains(query)):
  rows.append(RANDOM)
  list.add_item("Random · seeded deal")
 for m in LeaderProfiles.choices(g.vis.presidents):
  var id=int(m.get("heroModel",NONE))
  if rows.has(id) or ((id<189 or id>225) and not LeaderProfiles.is_identity(id)):continue
  if not query.is_empty() and not search_key(str(m.name)).contains(query):continue
  rows.append(id)
  var allowed=not replacement or g.hero_choice_available(id)
  var current=replacement and id==g.hero_choice_current()
  list.add_item(str(m.name)+(" · current identity" if current else "" if allowed else " · assigned to another player"),icon(id))
  list.set_item_disabled(list.item_count-1,not allowed)
  list.set_item_selectable(list.item_count-1,allowed)
 var index=rows.find(picked)
 if index>=0 and not list.is_item_disabled(index):list.select(index)
 detail()

func select_row(at:int):
 if at<0 or at>=rows.size() or list.is_item_disabled(at):return
 picked=rows[at]
 detail()

func detail():
 var visible_row=rows.has(picked) and not list.is_item_disabled(rows.find(picked))
 var chosen=model(picked)
 figure_button.visible=visible_row and LeaderProfiles.has_id(picked)
 portrait.texture=icon(picked) if visible_row else null
 identity.text=("Random" if picked==RANDOM else str(chosen.get("name",""))) if visible_row else "Select a hero"
 availability.text="The match seed draws unique identities." if visible_row and picked==RANDOM else ("Requested identity · resolved when every seat confirms" if visible_row and not replacement and g.in_room() else "Available · appearance only" if visible_row else "Choose an available row. Your current selection is not visible in this search.")
 if visible_row and LeaderProfiles.has_id(picked):availability.text+="\nField unit: security detail"
 if visible_row and LeaderProfiles.Invented.has_id(picked):availability.text+="\nInvented character · field unit: security detail"
 apply_button.disabled=not visible_row or (replacement and not g.hero_choice_available(picked))

func confirm():
 if apply_button.disabled:return
 if replacement and not g.hero_choice_available(picked):rebuild();return
 var id=picked
 g.close_hero_choice()
 if replacement:g.recruit_chosen_hero(id)
 else:g.apply_starting_hero_choice(id,launch)

func cancel():
 if is_instance_valid(viewer):
  close_model()
  return
 g.close_hero_choice()

func key(event):
 if event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_ESCAPE:
  cancel()
  return true
 return false
