extends CanvasLayer

var scroll=ScrollContainer.new()
var columns=HBoxContainer.new()
var db
var picker=OptionButton.new()
var gold=Color("f3ce81")

func label_for(parent,text,points,tint):
 var l=Label.new()
 l.text=text
 l.add_theme_font_size_override("font_size",points)
 l.add_theme_color_override("font_color",tint)
 l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 parent.add_child(l)
 return l

func button(parent,text,cb):
 var b=Button.new()
 b.text=text
 b.pressed.connect(cb)
 parent.add_child(b)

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
 layout.add_theme_constant_override("separation",16)
 var row=HBoxContainer.new()
 row.add_theme_constant_override("separation",12)
 layout.add_child(row)
 var title=label_for(row,"Technology Tree",24,gold)
 title.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 row.add_child(picker)
 for n in db.nations:picker.add_item(n[0])
 picker.select(clampi(civ,0,db.nations.size()-1))
 picker.item_selected.connect(show_nation)
 button(row,"  ◀  ",func():scroll.scroll_horizontal-=292)
 button(row,"  ▶  ",func():scroll.scroll_horizontal+=292)
 button(row,"  Close   Esc  ",queue_free)
 layout.add_child(scroll)
 scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
 scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_SHOW_ALWAYS
 scroll.add_child(columns)
 columns.add_theme_constant_override("separation",14)
 label_for(layout,"Scroll right for more buildings. Each column lists what that building unlocks.",14,Color("abbfc6"))
 show_nation(picker.selected)

func show_nation(civ):
 for child in columns.get_children():
  columns.remove_child(child)
  child.queue_free()
 scroll.scroll_horizontal=0
 for k in db.types:
  var site=db.types[k]
  if not site.get("b",false) or not offered(site,civ):continue
  var products=site.get("national",{}).get(str(civ),{}).get("train",site.get("train",[]))
  var entries=products.filter(func(key):return offered(db.types[key],civ))
  if k=="hq":entries.append_array(["ind","avi"])
  if entries.is_empty():continue
  var col=VBoxContainer.new()
  col.custom_minimum_size.x=278
  col.add_theme_constant_override("separation",9)
  columns.add_child(col)
  label_for(col,site.name,21,gold)
  label_for(col,db.ages[int(site.age)],14,Color("95c1c6"))
  col.add_child(HSeparator.new())
  for key in entries:
   var d=db.types[key]
   var card=PanelContainer.new()
   var style=StyleBoxFlat.new()
   style.bg_color=Color("172930")
   style.border_width_left=3
   style.border_color=gold if d.has("only_for") else Color("537d82")
   style.set_content_margin_all(12)
   card.add_theme_stylebox_override("panel",style)
   col.add_child(card)
   var details=VBoxContainer.new()
   card.add_child(details)
   label_for(details,d.names[civ] if d.has("names") and civ<d.names.size() else d.name,17,Color.WHITE)
   var prices=d.prices[civ] if d.has("prices") and civ<d.prices.size() else d.cost
   var cost=PackedStringArray()
   for i in prices.size():
    if prices[i]>0:cost.append("%d %s"%[prices[i],["food","timber","steel","oil","money"][i]])
   label_for(details,db.ages[int(d.get("age",0))]+"  ·  "+", ".join(cost),13,gold)
   label_for(details,d.get("desc",""),14,Color("b6c8d1"))

func offered(d,civ):
 return not d.has("only_for") or d.only_for.any(func(n):return int(n)==civ)

func _input(e):
 if e is InputEventKey and e.pressed and e.keycode==KEY_ESCAPE:
  get_viewport().set_input_as_handled()
  queue_free()
