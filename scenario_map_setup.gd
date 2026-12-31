extends Control
## Optional native V2-only map setup, metadata and actual balance report.
## Parent owns canonical model, history, preview requests and validation.
## This panel emits only changed template/description/tags, never other
## scenario fields, coordinates, file actions or simulation commands.
signal changed(patch: Dictionary)

const MAPS=["sapphire-coast","pine-inlet","sunset-basin","great-desert","desert-oasis","dune-sea","islands","team-islands","four-lakes","ring-basin","crossroads","heartland","river-valley","alpine-pass"]
const SIZES=["small","medium","large","huge","vast","colossal"]
const KINDS=["generated","blank"]
const OPENINGS=["standard","minimal"]
const MAX_SEED=2147483646
const MAX_DESCRIPTION=240
const MAX_TAG=24
const MAX_TAGS=8
const MAX_SEATS=12
const GOODS=["Food","Timber","Steel"]

var data={}
var context={}
var built=false
var updating=false
var frame: VBoxContainer
var tabs: TabBar
var scroll: ScrollContainer
var body: VBoxContainer
var pages: Array[VBoxContainer]=[]
var kind: OptionButton
var map_picker: OptionButton
var size_picker: OptionButton
var opening: OptionButton
var seed: SpinBox
var random_seed: Button
var fair: CheckButton
var map_summary: Label
var map_help: Label
var desc: TextEdit
var desc_status: Label
var desc_apply: Button
var tags: ItemList
var tag_input: LineEdit
var tag_add: Button
var tag_remove: Button
var tag_status: Label
var balance_status: Label
var balance_warnings: Label
var balance_rows: VBoxContainer

func _ready():
 _ensure_ui()

func setup(config:Dictionary,preview_context:Dictionary={}):
 _ensure_ui()
 var next={"version":config.get("version",1),"template":config.get("template",{}).duplicate(true) if config.get("template") is Dictionary else {},"description":config.get("description",""),"tags":config.get("tags",[]).duplicate(true) if config.get("tags") is Array else [],"seat_count":config.get("seats",[]).size() if config.get("seats") is Array else 0}
 var version_changed=next.version!=data.get("version")
 var desc_changed=version_changed or next.description!=data.get("description")
 var previous_tag=""
 if not tags.get_selected_items().is_empty():previous_tag=tags.get_item_text(tags.get_selected_items()[0])
 if next==data and preview_context==context:return
 data=next
 context=preview_context.duplicate(true)
 visible=_v2()
 if not _v2():return
 updating=true
 var t=data.template
 kind.select(KINDS.find(t.get("kind")))
 map_picker.select(MAPS.find(t.get("map")))
 size_picker.select(SIZES.find(t.get("size")))
 opening.select(OPENINGS.find(t.get("opening")))
 seed.set_value_no_signal(int(t.get("seed",0)))
 fair.set_pressed_no_signal(t.get("fairStarts",false)==true)
 if desc_changed:desc.text=str(data.description)
 if version_changed:tag_input.clear()
 _populate_tags(previous_tag)
 updating=false
 _refresh_lock()
 _refresh_map()
 _refresh_metadata()
 _refresh_balance()

func _ensure_ui():
 if built:return
 built=true
 custom_minimum_size=Vector2(240,0)
 frame=VBoxContainer.new();add_child(frame)
 frame.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 frame.add_theme_constant_override("separation",5)
 tabs=TabBar.new()
 tabs.add_theme_font_size_override("font_size",13)
 for title in ["Map","Details","Balance"]:tabs.add_tab(title)
 tabs.tab_changed.connect(_select_page)
 frame.add_child(tabs)
 scroll=ScrollContainer.new()
 scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
 scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 frame.add_child(scroll)
 body=VBoxContainer.new();body.size_flags_horizontal=Control.SIZE_EXPAND_FILL;scroll.add_child(body)
 for i in 3:
  var page=VBoxContainer.new();page.size_flags_horizontal=Control.SIZE_EXPAND_FILL;page.add_theme_constant_override("separation",6);body.add_child(page);pages.append(page)
 _build_map(pages[0])
 _build_details(pages[1])
 _build_balance(pages[2])
 _select_page(0)
 hide()

func _label(parent:VBoxContainer,text:String,fs:int=12)->Label:
 var node=Label.new();node.text=text
 node.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 node.add_theme_font_size_override("font_size",fs)
 parent.add_child(node);return node

func _row(parent:VBoxContainer,title:String)->HBoxContainer:
 var row=HBoxContainer.new();row.add_theme_constant_override("separation",5);parent.add_child(row)
 var lab=Label.new();lab.text=title;lab.custom_minimum_size.x=75
 lab.add_theme_font_size_override("font_size",12);row.add_child(lab)
 return row

func _picker(parent:VBoxContainer,title:String,labels:Array,help:String,field:String,keys:Array)->OptionButton:
 var row=_row(parent,title)
 var picker=OptionButton.new()
 picker.fit_to_longest_item=false;picker.clip_text=true;picker.custom_minimum_size.x=115
 picker.size_flags_horizontal=Control.SIZE_EXPAND_FILL;picker.add_theme_font_size_override("font_size",13);picker.tooltip_text=help
 for name in labels:picker.add_item(str(name))
 picker.item_selected.connect(func(i):if i>=0 and i<keys.size():_template(field,keys[i]))
 row.add_child(picker)
 return picker

func _button(parent:Control,title:String,action:Callable)->Button:
 var node=Button.new();node.text=title;node.add_theme_font_size_override("font_size",12)
 node.pressed.connect(action);parent.add_child(node)
 return node

func _build_map(page:VBoxContainer):
 kind=_picker(page,"Terrain",["Generated","Blank land"],"Generated uses the selected template. Blank is uniform land without global scatter.","kind",KINDS)
 map_picker=_picker(page,"Map",MAPS.map(func(s):return s.replace("-"," ").capitalize()),"Stable map/biome key. Blank still uses the map's size/biome.","map",MAPS)
 size_picker=_picker(page,"Size",SIZES.map(func(s):return s.capitalize()),"Choose a size; the real preview reports its tile dimensions.","size",SIZES)
 opening=_picker(page,"Opening",["Standard","Minimal HQ + oil"],"Standard is the normal starter kit. Minimal retains mandatory legal HQ and start oil, plus authored assets.","opening",OPENINGS)
 var seed_row=_row(page,"Seed")
 seed=SpinBox.new();seed.min_value=0;seed.max_value=MAX_SEED;seed.step=1;seed.allow_lesser=false;seed.allow_greater=false
 seed.size_flags_horizontal=Control.SIZE_EXPAND_FILL;seed.custom_minimum_size.x=130;seed.get_line_edit().add_theme_font_size_override("font_size",13)
 seed.value_changed.connect(func(v):_template("seed",int(v)))
 seed_row.add_child(seed)
 random_seed=_button(page,"New random seed",func():_template("seed",randi_range(0,MAX_SEED)))
 fair=CheckButton.new();fair.text="Require fair starts";fair.add_theme_font_size_override("font_size",12)
 fair.tooltip_text="Reject the authored layout if the authoritative reachability report has any fairness warnings."
 fair.toggled.connect(func(v):_template("fairStarts",v))
 page.add_child(fair)
 map_summary=_label(page,"",13)
 map_help=_label(page,"",12)

func _build_details(page:VBoxContainer):
 _label(page,"Scenario description",14)
 desc=TextEdit.new();desc.custom_minimum_size.y=88
 desc.wrap_mode=TextEdit.LINE_WRAPPING_BOUNDARY
 desc.add_theme_font_size_override("font_size",13)
 desc.tooltip_text="Optional single-line description, up to 240 UTF-16 units. Apply to commit the edit."
 desc.text_changed.connect(_refresh_metadata)
 page.add_child(desc)
 desc_status=_label(page,"",11)
 desc_apply=_button(page,"Apply description",_apply_description)
 _label(page,"Tags (up to eight)",14)
 tags=ItemList.new();tags.custom_minimum_size.y=94
 tags.add_theme_font_size_override("font_size",13)
 tags.item_selected.connect(func(_i):_refresh_metadata())
 page.add_child(tags)
 var row=HBoxContainer.new();row.add_theme_constant_override("separation",5);page.add_child(row)
 tag_input=LineEdit.new();tag_input.placeholder_text="New tag";tag_input.size_flags_horizontal=Control.SIZE_EXPAND_FILL;tag_input.custom_minimum_size.x=95
 tag_input.add_theme_font_size_override("font_size",13);tag_input.text_changed.connect(func(_v):_refresh_metadata())
 tag_input.text_submitted.connect(func(_v):_add_tag())
 row.add_child(tag_input)
 tag_add=_button(row,"Add",_add_tag)
 tag_remove=_button(page,"Remove selected tag",_remove_tag)
 tag_status=_label(page,"",11)

func _build_balance(page:VBoxContainer):
 balance_status=_label(page,"",13)
 _label(page,"Reachable supplies within 24 tiles from a legal HQ worker exit. Finite stock, renewable fields and start oil are separate. Nearest is tile distance to a reachable finite node.",11)
 balance_warnings=_label(page,"",12)
 balance_rows=VBoxContainer.new();balance_rows.add_theme_constant_override("separation",8);page.add_child(balance_rows)

func _select_page(index:int):
 if not built or index<0 or index>=pages.size():return
 for i in pages.size():pages[i].visible=i==index
 scroll.scroll_vertical=0

func _v2()->bool:return data.get("version",1) in [2,3,4,5,6,7]
func _locked()->bool:return bool(context.get("locked",false))
func _editable()->bool:return _v2() and not updating and not _locked()

func _refresh_lock():
 var locked=_locked()
 for picker in [kind,map_picker,size_picker,opening]:picker.disabled=locked
 seed.editable=not locked
 random_seed.disabled=locked
 fair.disabled=locked
 desc.editable=not locked
 tag_input.editable=not locked

func _template(field:String,value):
 if not _editable() or not data.template.has(field) or data.template[field]==value:return
 data.template[field]=value
 # The parent may immediately reapply this same patch with a new preview
 # context; never leave stale balance marked current after an edit.
 _invalidate_preview()
 updating=true
 kind.select(KINDS.find(data.template.kind));map_picker.select(MAPS.find(data.template.map))
 size_picker.select(SIZES.find(data.template.size));opening.select(OPENINGS.find(data.template.opening))
 seed.set_value_no_signal(int(data.template.seed));fair.set_pressed_no_signal(data.template.fairStarts)
 updating=false
 _refresh_map();_refresh_balance()
 changed.emit({"template":data.template.duplicate(true)})

func _invalidate_preview():
 context.current=false
 context.ok=false
 context.erase("fairness")
 context.erase("error")

func _refresh_map():
 var t=data.template
 map_help.text=(("Blank terrain begins as uniform land without global scatter. " if t.get("kind")=="blank" else "Generated terrain uses the selected map and seed. ")+("Minimal opening: mandatory HQ and legal start oil, plus authored assets. " if t.get("opening")=="minimal" else "Standard opening: normal starter civic/unit kit. ")+
  "Custom start markers require 18-tile edge clearance, 32-tile spacing and legal dry opening footprints.")
 var parts=[]
 if context.get("current",false) and context.get("ok",false) and _whole(context.get("n")) and int(context.n)>0:parts.append("Validated map: %d × %d tiles"%[int(context.n),int(context.n)])
 else:parts.append("Map dimensions await current validation.")
 if _whole(context.get("placed")):parts.append("Authored resource additions: %d"%int(context.placed))
 if _whole(context.get("removed")):parts.append("Authored resource removals: %d"%int(context.removed))
 map_summary.text="\n".join(parts)

static func _units(text:String)->int:
 # Godot counts Unicode scalars; the canonical backend bounds UTF-16.
 var count=0
 for i in text.length():count+=2 if text.unicode_at(i)>65535 else 1
 return count

static func _valid_text(text:String,limit:int,allow_empty=false)->bool:
 if text.is_empty():return allow_empty
 if _units(text)>limit or text.strip_edges()!=text:return false
 for i in text.length():
  var c=text.unicode_at(i)
  if c<32 or c==127 or c>=0xd800 and c<=0xdfff:return false
 # JS trim also catches a few Unicode whitespace characters beyond ASCII.
 var trim_chars=[0x00a0,0x1680,0x2000,0x2001,0x2002,0x2003,0x2004,0x2005,0x2006,0x2007,0x2008,0x2009,0x200a,0x2028,0x2029,0x202f,0x205f,0x3000,0xfeff]
 return not text.unicode_at(0) in trim_chars and not text.unicode_at(text.length()-1) in trim_chars

func _populate_tags(previous=""):
 tags.clear()
 for tag in data.tags:
  tags.add_item(str(tag))
  if str(tag)==previous:tags.select(tags.item_count-1)

func _refresh_metadata():
 if not built or updating or not _v2():return
 var value=desc.text
 var valid=_valid_text(value,MAX_DESCRIPTION,true)
 desc_status.text="%d / %d UTF-16 units"%[_units(value),MAX_DESCRIPTION] if valid else "Description must be single-line, trimmed and at most 240 UTF-16 units."
 desc_apply.disabled=_locked() or not valid or value==data.description
 var tag=tag_input.text
 var tag_valid=_valid_text(tag,MAX_TAG)
 tag_status.text="%d / %d tags"%[data.tags.size(),MAX_TAGS]
 if not tag.is_empty():
  if not tag_valid:tag_status.text="Tag must be trimmed, single-line and at most 24 UTF-16 units."
  elif tag in data.tags:tag_status.text="That exact tag is already present."
  elif data.tags.size()>=MAX_TAGS:tag_status.text="Eight tags maximum."
 tag_add.disabled=_locked() or not tag_valid or tag in data.tags or data.tags.size()>=MAX_TAGS
 tag_remove.disabled=_locked() or tags.get_selected_items().is_empty()

func _apply_description():
 if not _editable() or not _valid_text(desc.text,MAX_DESCRIPTION,true) or desc.text==data.description:return
 data.description=desc.text
 _invalidate_preview();_refresh_map();_refresh_balance();_refresh_metadata()
 changed.emit({"description":str(data.description)})

func _add_tag():
 if not _editable() or not _valid_text(tag_input.text,MAX_TAG) or tag_input.text in data.tags or data.tags.size()>=MAX_TAGS:return
 var value=tag_input.text
 data.tags.append(value)
 tag_input.clear();_populate_tags(value)
 _invalidate_preview();_refresh_map();_refresh_balance();_refresh_metadata()
 changed.emit({"tags":data.tags.duplicate(true)})

func _remove_tag():
 if not _editable() or tags.get_selected_items().is_empty():return
 var index=tags.get_selected_items()[0]
 if index<0 or index>=data.tags.size():return
 data.tags.remove_at(index)
 _populate_tags()
 _invalidate_preview();_refresh_map();_refresh_balance();_refresh_metadata()
 changed.emit({"tags":data.tags.duplicate(true)})

static func _whole(value)->bool:
 return (value is int or value is float) and is_finite(value) and value>=0 and value==floor(value)

static func _report_row(row)->bool:
 if not row is Dictionary or not _whole(row.get("seat")) or row.seat>=MAX_SEATS or not _whole(row.get("fields")) or not _whole(row.get("oilStock")):return false
 if not row.get("stock") is Array or row.stock.size()!=3 or not row.get("nearest") is Array or row.nearest.size()!=3:return false
 for i in 3:
  if not _whole(row.stock[i]):return false
  var d=row.nearest[i]
  if d!=null and (not (d is int or d is float) or not is_finite(d) or d<0 or d>24):return false
  if (row.stock[i]>0)!=(d!=null):return false
 return true

func _refresh_balance():
 for child in balance_rows.get_children():
  balance_rows.remove_child(child);child.queue_free()
 balance_warnings.text=""
 var requirement="Fair starts required. " if data.template.get("fairStarts",false) else "Fair starts advisory. "
 if not context.get("current",false):
  balance_status.text=requirement+"Validate the current draft to view actual reachable supplies."
  return
 if not context.get("ok",false):
  balance_status.text=requirement+"Current validation failed."
  balance_warnings.text=str(context.get("error","No validation reason reported.")).left(1500)
  return
 var report=context.get("fairness")
 if not report is Dictionary or not report.get("rows") is Array or not report.get("warnings") is Array or report.rows.size()<2 or report.rows.size()>MAX_SEATS or (data.get("seat_count",0)>0 and report.rows.size()!=data.seat_count):
  balance_status.text=requirement+"No complete fairness report returned for this preview."
  return
 var used=[]
 for row in report.rows:
  if not _report_row(row) or row.seat in used or row.seat>=report.rows.size():
   balance_status.text=requirement+"Incomplete or invalid fairness report."
   return
  used.append(row.seat)
 for warning in report.warnings:
  if not warning is String:
   balance_status.text=requirement+"Incomplete or invalid fairness report."
   return
 balance_status.text=requirement+("%d seats; no fairness warnings reported."%report.rows.size() if report.warnings.is_empty() else "%d seats; %d service warning%s."%[report.rows.size(),report.warnings.size(),"" if report.warnings.size()==1 else "s"])
 var warning_lines=[]
 for warning in report.warnings.slice(0,48):warning_lines.append("• "+warning.left(240))
 if report.warnings.size()>48:warning_lines.append("Additional warnings omitted.")
 balance_warnings.text="\n".join(warning_lines)
 var ordered=report.rows.duplicate()
 ordered.sort_custom(func(a,b):return a.seat<b.seat)
 for row in ordered:
  var card=VBoxContainer.new();card.add_theme_constant_override("separation",1);balance_rows.add_child(card)
  _label(card,"Player %d"%[int(row.seat)+1],14)
  for i in 3:
   var distance="—" if row.nearest[i]==null else "%.1f tiles"%float(row.nearest[i])
   _label(card,"%s: %d · nearest %s"%[GOODS[i],int(row.stock[i]),distance],12)
  _label(card,"Renewable fields: %d · start oil: %d"%[int(row.fields),int(row.oilStock)],12)
