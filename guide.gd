extends CanvasLayer

# Lobby reference sheet. All filters read the baked roster and national
# prices; nothing here requires a match or changes simulation state.
const GOLD=Color("f3ce81")
const FADE=Color("a9bdc6")
const INK=Color("f0f2e9")
const ERA_COLORS=[Color("8caa8c"),Color("86b5c7"),Color("e2ba71")]
const COLUMN_WIDTH=292
const FILTERS=["All entries","Units","Research","National exclusives"]
var scroll=ScrollContainer.new()
var columns=HBoxContainer.new()
var db
var picker=OptionButton.new()
var search=LineEdit.new()
var era_picker=OptionButton.new()
var filter_picker=OptionButton.new()
var prev=Button.new()
var next=Button.new()
var summary=Label.new()
var doctrine=Label.new()
var empty=Label.new()
var visible_keys:Array=[]
var selected_nation=0

func label_for(parent,text,points,tint):
 var l=Label.new()
 l.text=text
 l.add_theme_font_size_override("font_size",points)
 l.add_theme_color_override("font_color",tint)
 l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 parent.add_child(l)
 return l

func button(parent,text,cb,tip=""):
 var b=Button.new()
 b.text=text
 b.tooltip_text=tip
 b.pressed.connect(cb)
 parent.add_child(b)
 return b

func style_panel(color,border=Color.TRANSPARENT,margin=12):
 var s=StyleBoxFlat.new()
 s.bg_color=color
 s.border_color=border
 if border!=Color.TRANSPARENT:s.set_border_width_all(1)
 s.set_corner_radius_all(6)
 s.set_content_margin_all(margin)
 return s

func row(parent,gap=12):
 var r=HBoxContainer.new()
 r.add_theme_constant_override("separation",gap)
 parent.add_child(r)
 return r

func open(data,civ):
 db=data
 layer=60
 var bg=ColorRect.new()
 bg.color=Color("08131bfa")
 add_child(bg)
 bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 var layout=VBoxContainer.new()
 bg.add_child(layout)
 layout.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT,Control.PRESET_MODE_MINSIZE,24)
 layout.add_theme_constant_override("separation",12)
 var top=row(layout)
 var title=label_for(top,"Technology Tree",28,GOLD)
 title.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 top.add_child(picker)
 picker.custom_minimum_size.x=185
 picker.tooltip_text="Choose a nation to see its roster and costs."
 for n in db.nations:picker.add_item(n[0])
 picker.select(clampi(civ,0,db.nations.size()-1))
 picker.item_selected.connect(show_nation)
 button(top," Close  ·  Esc ",queue_free,"Close the technology tree")

 var filter=row(layout)
 search.placeholder_text="Search units, research or buildings…"
 search.tooltip_text="Search entry names, producer names and descriptions (Ctrl+F)."
 search.clear_button_enabled=true
 search.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 search.custom_minimum_size.x=140
 filter.add_child(search)
 search.text_changed.connect(func(_value):refresh())
 filter.add_child(era_picker)
 era_picker.add_item("All eras")
 for age in db.ages:era_picker.add_item(age)
 era_picker.item_selected.connect(func(_index):refresh())
 filter.add_child(filter_picker)
 for item in FILTERS:filter_picker.add_item(item)
 filter_picker.item_selected.connect(func(_index):refresh())
 button(filter," Reset ",reset_filters,"Show every entry for this nation")

 var overview=PanelContainer.new()
 overview.add_theme_stylebox_override("panel",style_panel(Color("13252e"),Color("334d55"),10))
 layout.add_child(overview)
 var readout=row(overview,16)
 readout.add_child(doctrine)
 doctrine.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 doctrine.add_theme_color_override("font_color",GOLD)
 doctrine.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
 readout.add_child(summary)
 summary.add_theme_color_override("font_color",FADE)
 summary.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT

 layout.add_child(scroll)
 scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
 scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_SHOW_ALWAYS
 scroll.add_child(columns)
 columns.add_theme_constant_override("separation",14)
 columns.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 empty.text="No entries found. Try a different search, era or entry type."
 empty.add_theme_color_override("font_color",FADE)
 empty.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 empty.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 empty.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 empty.size_flags_vertical=Control.SIZE_EXPAND_FILL
 layout.add_child(empty)

 var nav=row(layout)
 var left=label_for(nav,"Browse by production building  ·  Scroll sideways for more",14,FADE)
 left.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 prev.text="◀  Previous"
 prev.tooltip_text="Scroll one building to the left"
 nav.add_child(prev)
 prev.pressed.connect(func():scroll.scroll_horizontal-=COLUMN_WIDTH+14)
 next.text="Next  ▶"
 next.tooltip_text="Scroll one building to the right"
 nav.add_child(next)
 next.pressed.connect(func():scroll.scroll_horizontal+=COLUMN_WIDTH+14)
 scroll.get_h_scroll_bar().value_changed.connect(func(_value):update_navigation())
 scroll.get_h_scroll_bar().changed.connect(update_navigation)
 show_nation(picker.selected)

func reset_filters():
 search.text=""
 era_picker.select(0)
 filter_picker.select(0)
 refresh()

func show_nation(civ):
 selected_nation=clampi(civ,0,db.nations.size()-1)
 picker.select(selected_nation)
 var profile=db.get("doctrines",[])
 var national=profile[selected_nation] if selected_nation<profile.size() else {}
 doctrine.text=national.get("title",db.nations[selected_nation][0])
 doctrine.tooltip_text="\n".join(national.get("text",[]))
 refresh()

func name_for(d,civ):
 return d.names[civ] if d.has("names") and civ<d.names.size() else d.name

func is_unique(d):
 var base=db.types.get(d.get("line",""),d)
 return base.has("only_for")

func offered(d,civ):
 var base=db.types.get(d.get("line",""),d)
 return not base.has("only_for") or base.only_for.any(func(n):return int(n)==civ)

func matches_entry(d,site,civ):
 if not offered(d,civ):return false
 if era_picker.selected>0 and int(d.get("age",0))!=era_picker.selected-1:return false
 var is_tech=d.get("tech",false)
 match filter_picker.selected:
  1:
   if is_tech:return false
  2:
   if not is_tech:return false
  3:
   if not is_unique(d):return false
 var haystack=(name_for(d,civ)+" "+d.name+" "+name_for(site,civ)+" "+d.get("desc","")+" "+d.get("category","")).to_lower()
 for word in search.text.to_lower().split(" ",false):
  if not haystack.contains(word):return false
 return true

func refresh():
 for child in columns.get_children():
  columns.remove_child(child)
  child.queue_free()
 scroll.scroll_horizontal=0
 visible_keys.clear()
 var civ=selected_nation
 var locations=0
 for k in db.types:
  var site=db.types[k]
  if not site.get("b",false) or not offered(site,civ):continue
  var products=site.get("national",{}).get(str(civ),{}).get("train",site.get("train",[])).duplicate()
  if k=="hq":
   for advance in ["ind","avi"]:
    if db.types.has(advance) and not advance in products:products.append(advance)
  var entries=products.filter(func(key):return db.types.has(key) and matches_entry(db.types[key],site,civ))
  if entries.is_empty():continue
  locations+=1
  var column=VBoxContainer.new()
  column.custom_minimum_size.x=COLUMN_WIDTH
  column.add_theme_constant_override("separation",8)
  columns.add_child(column)
  var header=PanelContainer.new()
  header.custom_minimum_size.y=82
  header.add_theme_stylebox_override("panel",style_panel(Color("20353d"),Color("3c5962"),12))
  column.add_child(header)
  var title=VBoxContainer.new()
  title.add_theme_constant_override("separation",4)
  header.add_child(title)
  label_for(title,name_for(site,civ),20,GOLD)
  label_for(title,"%s  ·  %d entries"%[db.ages[int(site.age)],entries.size()],13,FADE)
  # Keep the existing order within each era to preserve upgrade groups.
  for age in db.ages.size():
   var band=entries.filter(func(key):return int(db.types[key].get("age",0))==age)
   if band.is_empty():continue
   label_for(column,db.ages[age],14,ERA_COLORS[mini(age,ERA_COLORS.size()-1)])
   for key in band:
    visible_keys.append(key)
    entry_card(column,db.types[key],civ,age)
 summary.text="%d entries  ·  %d buildings"%[visible_keys.size(),locations]
 empty.visible=visible_keys.is_empty()
 scroll.visible=not empty.visible
 update_navigation.call_deferred()

func entry_card(col,d,civ,age):
 var card=PanelContainer.new()
 var style=style_panel(Color("172930"),Color("30464f"),11)
 style.border_width_left=3
 style.border_color=GOLD if is_unique(d) else ERA_COLORS[mini(age,ERA_COLORS.size()-1)]
 card.add_theme_stylebox_override("panel",style)
 col.add_child(card)
 var details=VBoxContainer.new()
 details.add_theme_constant_override("separation",5)
 card.add_child(details)
 var title=label_for(details,name_for(d,civ),17,INK)
 title.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 var kind="Research" if d.get("tech",false) else "Unit"
 if is_unique(d):kind+="  ·  National exclusive"
 label_for(details,kind,12,GOLD if is_unique(d) else FADE)
 var prices=d.prices[civ] if d.has("prices") and civ<d.prices.size() else d.get("cost",[])
 var cost=PackedStringArray()
 for i in mini(prices.size(),db.res.size()):
  if prices[i]>0:cost.append("%d %s"%[prices[i],db.res[i].to_lower()])
 label_for(details,"  /  ".join(cost) if not cost.is_empty() else "No resource cost",13,GOLD)
 var desc=d.get("desc","")
 if desc:label_for(details,desc,14,FADE)

func update_navigation():
 var bar=scroll.get_h_scroll_bar()
 var limit=maxf(0.,bar.max_value-bar.page)
 prev.disabled=empty.visible or bar.value<=0.5
 next.disabled=empty.visible or bar.value>=limit-0.5

func _input(e):
 if e is InputEventKey and e.pressed and not e.echo:
  if e.keycode==KEY_ESCAPE:
   get_viewport().set_input_as_handled()
   queue_free()
  elif e.keycode==KEY_F and e.ctrl_pressed:
   get_viewport().set_input_as_handled()
   search.grab_focus()
