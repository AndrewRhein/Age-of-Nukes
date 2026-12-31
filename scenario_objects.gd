extends Control
## Explicit V3/V4 native object palette. The editor supplies the exact backend
## scenario_palette response, flattened with a "site"/"unit" layer. This
## component selects an authoring mode; it never creates objects, assumes
## availability, writes a group ID, issues orders or edits simulation stats.
signal owner_changed(seat:int,color:int)
signal placement_requested(kind:String,layer:String,seat:int,color:int,count:int)
# V4 sites use quarter turns; berth intents select a completed authored
# owner facility anchor, never an airborne map coordinate.
signal site_placement_requested(kind:String,seat:int,color:int,turn:int)
signal berth_requested(kind:String,facility:String,seat:int,color:int)
signal erase_requested(layer:String,seat:int,color:int)
signal cancel_requested
signal recent_changed(keys:Array)
signal refresh_requested
signal relocation_select_requested
signal relocation_move_requested
signal relocation_facing_requested(heading:int)
signal catalog_item_chosen

const ModelPreview=preload("res://scenario_model_preview.gd")
const ERAS=["1970s","2000s","Modern Day","Post Modern Day"]
const RECENT_LIMIT=8
const MAX_CATALOG=128
const LAYERS=["all","site","unit"]
var catalog:Array=[]
var seats:Array=[]
var context:Dictionary={}
var selected_owner=0
var selected_key=""
var selected_count=1
var selected_turn=0
var recent:Array=[]
var categories:Array=[]
var rows:Array=[]
var built=false
var updating=false
var show_limits=false
var frame:VBoxContainer
var owner_row:HBoxContainer
var action_row:HBoxContainer
var erase_row:HBoxContainer
var inspector_frame:HBoxContainer
var catalog_preview
var preview_source
var preview_nations:Array=[]
var refresh_button:Button
var owner_picker:OptionButton
var search:LineEdit
var layer_picker:OptionButton
var category_picker:OptionButton
var recent_toggle:CheckButton
var limits_button:Button
var status:Label
var list:ItemList
var detail_scroll:ScrollContainer
var details:Label
var count_row:HBoxContainer
var count_spin:SpinBox
var rotation_row:HBoxContainer
var rotation_label:Label
var rotation_picker:OptionButton
var place_button:Button
var select_button:Button
var erase_site:Button
var erase_unit:Button
var erase_berth:Button
var cancel_button:Button
var mode_label:Label

func _ready():_ensure_ui()

func setup(entries:Array,player_seats:Array,scope:Dictionary):
 _ensure_ui()
 if scope==context and entries==catalog and player_seats==seats:return
 var previous_version=int(context.get("version",0))
 context=scope.duplicate(true)
 seats=player_seats.duplicate(true)
 catalog=entries.duplicate(true)
 selected_owner=clampi(int(context.get("owner",selected_owner)),0,maxi(0,seats.size()-1))
 if context.get("recent") is Array:
  recent=[]
  for key in context.recent:
   if key is String and not key in recent and recent.size()<RECENT_LIMIT:recent.append(key)
 if previous_version!=int(context.get("version",0)) and _v3():
  updating=true
  selected_key="";selected_count=1;selected_turn=0;search.clear();recent_toggle.set_pressed_no_signal(false);show_limits=false
  layer_picker.clear()
  for label in (["All types","Sites","Units","Berths"] if _v4() else ["All types","Sites","Units"]):layer_picker.add_item(label)
  layer_picker.select(0)
  updating=false
 visible=_v3()
 if not _v3():return
 erase_berth.visible=_v4()
 updating=true
 owner_picker.clear()
 var names=context.get("color_names",[])
 for i in seats.size():
  var s=seats[i]
  if not s is Dictionary:continue
  var color=int(s.get("color",-1))
  var label=str(names[color]) if names is Array and color>=0 and color<names.size() else "Color %d"%(color+1)
  owner_picker.add_item("Player %d · %s"%[i+1,label],i)
 if selected_owner<owner_picker.item_count:owner_picker.select(selected_owner)
 owner_picker.disabled=_locked() or seats.size()<2
 updating=false
 _refresh_categories()
 _filter()

func _ensure_ui():
 if built:return
 built=true
 custom_minimum_size=Vector2(276,0)
 frame=VBoxContainer.new();add_child(frame)
 frame.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 frame.add_theme_constant_override("separation",4)
 owner_row=HBoxContainer.new();owner_row.add_theme_constant_override("separation",5);frame.add_child(owner_row)
 var ownlabel=Label.new();ownlabel.text="Owner";ownlabel.add_theme_font_size_override("font_size",12);owner_row.add_child(ownlabel)
 owner_picker=_picker(owner_row);owner_picker.item_selected.connect(_select_owner)
 search=LineEdit.new();search.placeholder_text="Search name, role or ID…";search.clear_button_enabled=true
 search.add_theme_font_size_override("font_size",13);search.text_changed.connect(func(_v):_filter());search.text_submitted.connect(func(_v):_focus_results())
 frame.add_child(search)
 var filters=HBoxContainer.new();filters.add_theme_constant_override("separation",4);frame.add_child(filters)
 layer_picker=_picker(filters)
 for name in ["All types","Sites","Units"]:layer_picker.add_item(name)
 layer_picker.item_selected.connect(func(_i):_filter())
 category_picker=_picker(filters);category_picker.item_selected.connect(func(_i):_filter())
 var filter2=HBoxContainer.new();filter2.add_theme_constant_override("separation",4);frame.add_child(filter2)
 recent_toggle=CheckButton.new();recent_toggle.text="Recent picks";recent_toggle.add_theme_font_size_override("font_size",12);recent_toggle.toggled.connect(func(_v):_filter())
 filter2.add_child(recent_toggle)
 limits_button=_button(filter2,"Limits",func():show_limits=not show_limits;_refresh_details())
 refresh_button=_button(filter2,"Reload",func():refresh_requested.emit());refresh_button.tooltip_text="Refresh the selected owner’s actual roster."
 status=Label.new();status.add_theme_font_size_override("font_size",11);status.clip_text=true;status.size_flags_horizontal=Control.SIZE_EXPAND_FILL;filter2.add_child(status)
 list=ItemList.new();list.size_flags_vertical=Control.SIZE_EXPAND_FILL;list.size_flags_stretch_ratio=1.5
 list.custom_minimum_size.y=70;list.fixed_icon_size=Vector2i(24,24)
 list.add_theme_font_size_override("font_size",13);list.item_selected.connect(_select_item);list.item_activated.connect(_activate_item)
 frame.add_child(list)
 catalog_preview=ModelPreview.new();frame.add_child(catalog_preview)
 catalog_preview.hide()
 detail_scroll=ScrollContainer.new()
 detail_scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL;detail_scroll.custom_minimum_size.y=70
 detail_scroll.size_flags_stretch_ratio=1.;detail_scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 frame.add_child(detail_scroll)
 details=Label.new();details.size_flags_horizontal=Control.SIZE_EXPAND_FILL;details.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 details.add_theme_font_size_override("font_size",12);detail_scroll.add_child(details)
 count_row=HBoxContainer.new();count_row.add_theme_constant_override("separation",5);frame.add_child(count_row)
 var hint=Label.new();hint.text="Group members";hint.add_theme_font_size_override("font_size",12);count_row.add_child(hint)
 count_spin=SpinBox.new();count_spin.min_value=1;count_spin.max_value=1;count_spin.step=1;count_spin.allow_greater=false;count_spin.allow_lesser=false
 count_spin.size_flags_horizontal=Control.SIZE_EXPAND_FILL;count_spin.get_line_edit().add_theme_font_size_override("font_size",13)
 count_spin.value_changed.connect(func(v):if not updating:selected_count=int(v))
 count_row.add_child(count_spin)
 rotation_row=HBoxContainer.new();rotation_row.add_theme_constant_override("separation",5);frame.add_child(rotation_row)
 rotation_label=Label.new();rotation_label.text="Rotation";rotation_label.add_theme_font_size_override("font_size",12);rotation_row.add_child(rotation_label)
 rotation_picker=_picker(rotation_row)
 for title in ["0°","90°","180°","270°"]:rotation_picker.add_item(title)
 rotation_picker.tooltip_text="Quarter turns of this authored object's existing map footprint; the editor validates the chosen location."
 rotation_picker.item_selected.connect(func(i):
  if updating or not rotation_row.visible or rotation_picker.disabled:return
  var edit=context.get("relocate",{})
  if not str(edit.get("mode","")).is_empty():
   if edit.get("can_face",false) and i>=0 and i<=4:relocation_facing_requested.emit(i-1)
  elif _v4() and i>=0 and i<=3:
   selected_turn=i;_refresh_details())
 rotation_row.hide()
 action_row=HBoxContainer.new();action_row.add_theme_constant_override("separation",4);frame.add_child(action_row)
 select_button=_button(action_row,"Select",func():relocation_select_requested.emit())
 select_button.toggle_mode=true;select_button.hide()
 select_button.tooltip_text="Inspect an existing authored civilian site or worker on the map."
 place_button=_button(action_row,"Place on map",_place)
 place_button.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 cancel_button=_button(action_row,"Cancel",_cancel)
 erase_row=HBoxContainer.new();erase_row.add_theme_constant_override("separation",4);frame.add_child(erase_row)
 erase_site=_button(erase_row,"Erase site",func():_erase("site"));erase_site.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 erase_unit=_button(erase_row,"Erase unit",func():_erase("unit"));erase_unit.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 erase_berth=_button(erase_row,"Erase berth",func():_erase("berth"));erase_berth.size_flags_horizontal=Control.SIZE_EXPAND_FILL;erase_berth.hide()
 mode_label=Label.new();mode_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;mode_label.add_theme_font_size_override("font_size",11)
 mode_label.max_lines_visible=2
 frame.add_child(mode_label)
 hide()

# The editor docks the same current owner/selection and action controls
# below the map. Standalone palette callers retain the original vertical
# layout; neither path duplicates the catalog or authoring intent.
func dock_inspector(parent:Control):
 _ensure_ui()
 if is_instance_valid(inspector_frame):return
 inspector_frame=HBoxContainer.new();parent.add_child(inspector_frame)
 inspector_frame.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 inspector_frame.add_theme_constant_override("separation",10)
 var left=VBoxContainer.new();left.custom_minimum_size.x=158
 left.size_flags_horizontal=Control.SIZE_EXPAND_FILL;left.size_flags_stretch_ratio=.75
 left.add_theme_constant_override("separation",3);inspector_frame.add_child(left)
 for n in [owner_row,count_row,rotation_row]:n.reparent(left,false)
 catalog_preview.reparent(inspector_frame,false)
 detail_scroll.reparent(inspector_frame,false)
 detail_scroll.custom_minimum_size=Vector2(158,66)
 detail_scroll.size_flags_horizontal=Control.SIZE_EXPAND_FILL;detail_scroll.size_flags_stretch_ratio=1.15
 var right=VBoxContainer.new();right.custom_minimum_size.x=244
 right.size_flags_horizontal=Control.SIZE_EXPAND_FILL;right.size_flags_stretch_ratio=1.1
 right.add_theme_constant_override("separation",3);inspector_frame.add_child(right)
 for n in [action_row,erase_row,mode_label]:n.reparent(right,false)
 list.custom_minimum_size.y=90
 inspector_frame.resized.connect(_fit_preview)
 _fit_preview()

func set_preview_paused(value:bool):
 if is_instance_valid(catalog_preview):catalog_preview.set_modal_paused(value)

func configure_preview(source,nation_keys:Array,host:Control=null):
 if is_instance_valid(catalog_preview):catalog_preview.configure_host(host)
 if preview_source==source and preview_nations==nation_keys:return
 preview_source=source;preview_nations=nation_keys.duplicate()
 if is_instance_valid(catalog_preview):catalog_preview.clear_selection()
 if built and _v3():
  var edit=context.get("relocate",{})
  if not str(edit.get("mode","")).is_empty():sync_authored_preview(edit.get("model_preview",{}))
  else:sync_catalog_preview(_selected())

func preview_open()->bool:return is_instance_valid(catalog_preview) and catalog_preview.preview_open()
func close_preview():
 if is_instance_valid(catalog_preview):catalog_preview.close_expanded()

func _fit_preview():
 if not is_instance_valid(catalog_preview) or not is_instance_valid(inspector_frame):return
 catalog_preview.custom_minimum_size.x=88. if inspector_frame.size.x<900. else 146.

func clear_authored_preview():
 if is_instance_valid(catalog_preview) and not catalog_preview.authored_identity.is_empty():catalog_preview.clear_selection()

func sync_authored_preview(payload:Dictionary):
 if not is_instance_valid(catalog_preview):return
 if payload.is_empty() or _locked() or not is_instance_valid(preview_source) or not preview_source.has_method("native_model") or not preview_source.has_method("model_for"):
  catalog_preview.clear_selection();return
 var icon=context.get("icons",{}).get(payload.icon_key)
 catalog_preview.show_authored_selection(preview_source,str(payload.role),int(payload.civ),int(payload.color),icon if icon is Texture2D else null,str(payload.title),payload.identity)

func sync_catalog_preview(row:Dictionary):
 if not is_instance_valid(catalog_preview):return
 if not catalog_preview.authored_identity.is_empty():catalog_preview.clear_selection()
 if row.is_empty() or not _scope_ready() or _locked() or show_limits or not is_instance_valid(preview_source) or not preview_source.has_method("native_model") or not preview_source.has_method("model_for"):
  catalog_preview.clear_selection();return
 var civ=preview_nations.find(seats[selected_owner].civ)
 var icon=context.get("icons",{}).get(_key(row))
 catalog_preview.show_selection(preview_source,str(row.id),civ,int(seats[selected_owner].color),icon if icon is Texture2D else null,str(row.name))

func _picker(parent:Control)->OptionButton:
 var picker=OptionButton.new();picker.fit_to_longest_item=false;picker.clip_text=true;picker.custom_minimum_size.x=88
 picker.size_flags_horizontal=Control.SIZE_EXPAND_FILL;picker.add_theme_font_size_override("font_size",13);parent.add_child(picker);return picker

func _button(parent:Control,title:String,callback:Callable)->Button:
 var b=Button.new();b.text=title;b.add_theme_font_size_override("font_size",12);b.pressed.connect(callback);parent.add_child(b);return b

func _v3()->bool:return context.get("version",0) in [3,4,5,6,7]
func _v4()->bool:return context.get("version",0) in [4,5,6,7]
func _locked()->bool:return bool(context.get("locked",false))
func _valid_owner()->bool:
 return selected_owner>=0 and selected_owner<seats.size() and seats[selected_owner] is Dictionary and seats[selected_owner].get("civ") is String and _whole(seats[selected_owner].get("color")) and seats[selected_owner].color<12
func _era()->int:
 if not _valid_owner():return -1
 var value=seats[selected_owner].get("era")
 if value==null:value=context.get("global_era")
 return int(value) if _whole(value) and value<=3 else -1
func _scope_ready()->bool:
 if not _v3() or not _valid_owner() or not context.get("current",false):return false
 if context.has("catalog_version") and context.catalog_version!=context.version:return false
 if _v4() and context.get("catalog_version",0)!=context.version:return false
 var s=seats[selected_owner]
 return _era()>=0 and context.get("catalog_seat",-1)==selected_owner and context.get("catalog_color",-1)==s.color and context.get("catalog_civ","")==s.civ and context.get("catalog_era",-1)==_era()

static func _whole(value)->bool:
 return (value is int or value is float) and is_finite(value) and value>=0 and value==floor(value)
static func _positive(value)->bool:
 return (value is int or value is float) and is_finite(value) and value>0
static func _key(row:Dictionary)->String:return str(row.layer)+":"+str(row.id)

static func _valid_entry(row,version=3)->bool:
 if not row is Dictionary or not row.get("id") is String or row.id.is_empty() or row.id.length()>64 or not row.get("name") is String or row.name.is_empty() or not row.get("category") is String or row.category.is_empty() or not row.get("available") is bool or not _whole(row.get("age")) or row.age>3:return false
 if not row.get("layer") in (["site","unit","berth"] if version>=4 else ["site","unit"]):return false
 if row.available==false and (not row.get("reason") is String or row.reason.is_empty()):return false
 if row.get("limit")!=null and not _whole(row.limit):return false
 if row.layer=="berth":
  if not row.get("facility") in ["airport","heliport"] or not _positive(row.get("pop")) or not _whole(row.get("capacity")) or row.capacity<=0:return false
  return row.get("state")==("inside-ready" if row.facility=="airport" else "at-helipad")
 if row.layer=="site":
  if version>=4 and (not row.get("turnAllowed") is bool or row.turnAllowed and row.id!="airport"):return false
  return row.get("footprint") is Array and row.footprint.size()==2 and _positive(row.footprint[0]) and _positive(row.footprint[1])
 return _positive(row.get("pop")) and _whole(row.get("squadSize")) and row.squadSize<=4096 and row.get("requiresGroup") is bool and row.requiresGroup==(row.squadSize>0)

func _eligible()->Array:
 if not _scope_ready() or catalog.size()>MAX_CATALOG:return []
 var found={}
 var entries=[]
 # Reject ambiguous duplicate IDs rather than letting a stale row choose
 # a different kind. The backend remains the only catalog authority.
 for row in catalog:
  if not _valid_entry(row,4 if _v4() else 3):continue
  var key=_key(row)
  if found.has(key):return []
  found[key]=true;entries.append(row)
 return entries

func _refresh_categories():
 if not built:return
 var previous=category_picker.get_item_text(category_picker.selected) if category_picker.selected>=0 else ""
 categories=["All roles"]
 for row in _eligible():
  if not row.category in categories:categories.append(row.category)
 var other=categories.slice(1);other.sort();categories=["All roles"]+other
 updating=true
 category_picker.clear()
 for name in categories:category_picker.add_item(name)
 category_picker.select(maxi(0,categories.find(previous)))
 updating=false

func _select_owner(index:int):
 if updating or not _v3() or _locked() or index<0 or index>=seats.size() or index==selected_owner:return
 selected_owner=index;selected_key="";selected_count=1;selected_turn=0;show_limits=false
 _refresh_categories();_filter()
 if _valid_owner():owner_changed.emit(selected_owner,int(seats[selected_owner].color))

func _filter():
 if not built or updating or not _v3():return
 rows=[]
 list.clear()
 var layers=LAYERS+["berth"] if _v4() else LAYERS
 var layer=layers[clampi(layer_picker.selected,0,layers.size()-1)]
 var role=categories[category_picker.selected] if category_picker.selected>=0 and category_picker.selected<categories.size() else "All roles"
 var words=search.text.to_lower().strip_edges().split(" ",false)
 for row in _eligible():
  if layer!="all" and row.layer!=layer or role!="All roles" and row.category!=role:continue
  if recent_toggle.button_pressed and not _key(row) in recent:continue
  var hay=(row.name+" "+row.id+" "+row.category+" "+row.layer+(" "+str(row.get("facility",""))+" "+str(row.get("state",""))+" "+str(row.get("terrain","")) if _v4() else "")).to_lower()
  var match_all=true
  for word in words:
   if not word in hay:match_all=false;break
  if match_all:rows.append(row)
 if recent_toggle.button_pressed:rows.sort_custom(func(a,b):return recent.find(_key(a))<recent.find(_key(b)))
 else:rows.sort_custom(func(a,b):return a.name.to_lower()<b.name.to_lower() if a.name.to_lower()!=b.name.to_lower() else _key(a)<_key(b))
 var at=-1
 var icons=context.get("icons",{})
 for i in rows.size():
  var row=rows[i]
  var icon=icons.get(_key(row)) if icons is Dictionary else null
  list.add_item(str(row.name)+" · "+str(row.layer),icon if icon is Texture2D else null)
  if not row.available:list.set_item_custom_fg_color(i,Color("a0a0a0"))
  list.set_item_tooltip(i,str(row.name)+" · "+str(row.category)+(" · "+str(row.reason) if not row.available else ""))
  if _key(row)==selected_key:at=i
 if at>=0:list.select(at)
 else:selected_key="";selected_count=1;selected_turn=0
 status.text="%d shown"%rows.size() if _scope_ready() else "Awaiting catalog"
 status.tooltip_text=status.text
 _refresh_details()

func _focus_results():
 if rows.is_empty():return
 if selected_key.is_empty():list.select(0);_select_item(0)
 list.grab_focus()

func _selected()->Dictionary:
 if not _scope_ready() or selected_key.is_empty():return {}
 for row in rows:
  if _key(row)==selected_key:return row
 return {}

func _select_item(index:int):
 if updating or index<0 or index>=rows.size() or not _scope_ready():return
 var row=rows[index]
 if selected_key!=_key(row):
  selected_key=_key(row)
  selected_count=int(row.squadSize) if row.layer=="unit" and row.requiresGroup else 1
  selected_turn=0
 show_limits=false
 if not _locked() and not str(context.get("relocate",{}).get("mode","")).is_empty():catalog_item_chosen.emit()
 _refresh_details()

func _activate_item(index:int):
 if index<0 or index>=rows.size() or not _scope_ready():return
 var key=_key(rows[index])
 _select_item(index)
 if selected_key==key:_place()

func _rotation_options(facing:bool):
 var titles=["Default","East","South","West","North"] if facing else ["0°","90°","180°","270°"]
 rotation_label.text="Facing" if facing else "Rotation"
 if rotation_picker.item_count==titles.size() and rotation_picker.get_item_text(0)==titles[0]:return
 rotation_picker.set_block_signals(true);rotation_picker.clear()
 for title in titles:rotation_picker.add_item(title)
 rotation_picker.set_block_signals(false)
func _refresh_details():
 if not built or not _v3():return
 var edit=context.get("relocate",{})
 var edit_mode=str(edit.get("mode",""))
 select_button.visible=context.has("relocate")
 select_button.disabled=not bool(edit.get("can_select",false))
 select_button.set_pressed_no_signal(not edit_mode.is_empty())
 if not edit_mode.is_empty():
  var valid=_valid_owner() and not _locked()
  refresh_button.disabled=not valid
  erase_site.disabled=not valid;erase_unit.disabled=not valid;erase_berth.disabled=not valid or not _v4()
  cancel_button.disabled=false
  place_button.text="Checking…" if edit_mode=="pending" else "Pick destination" if edit_mode=="target" else "Move selected"
  place_button.disabled=not bool(edit.get("can_move",false))
  place_button.tooltip_text="Move this exact authored item without changing its owner."
  count_row.hide()
  rotation_row.visible=bool(edit.get("has_object",false))
  var facing=bool(edit.get("face_supported",false));_rotation_options(facing)
  rotation_picker.disabled=not bool(edit.get("can_face",false));rotation_picker.tooltip_text="Initial worker pose only. Ordinary movement determines later direction." if facing else str(edit.get("rotate_reason","This authored item has no supported saved scenario rotation."))
  updating=true;rotation_picker.select(int(edit.get("facing",-1))+1 if facing else 0);updating=false
  details.text=str(edit.get("details","Click an authored civilian site or worker on the map."))
  mode_label.text=str(edit.get("notice","Select an authored map object."));mode_label.tooltip_text=mode_label.text
  detail_scroll.scroll_vertical=0
  sync_authored_preview(edit.get("model_preview",{}))
  return
 place_button.tooltip_text=""
 _rotation_options(false)
 rotation_picker.tooltip_text="Quarter turns of this authored object's existing map footprint; the editor validates the chosen location."
 var row=_selected()
 var active=context.get("active",{})
 var has_active=active is Dictionary and not active.is_empty()
 var mode=""
 if has_active:
  mode="Mode: "+("Erase "+str(active.get("layer","")) if active.get("mode")=="erase" else "Choose owned facility · "+str(active.get("name",active.get("kind","role"))) if _v4() and active.get("layer")=="berth" else "Place "+str(active.get("name",active.get("kind","object"))))
  if _v4() and _whole(active.get("turn")) and active.turn>0 and active.turn<=3:mode+=" · %d°"%(int(active.turn)*90)
  if _whole(active.get("count")) and int(active.count)>1:mode+=" ×%d"%int(active.count)
 var notice=str(context.get("notice","")).left(240)
 mode_label.text=notice if not notice.is_empty() else mode if not mode.is_empty() else "Select a listed asset, then click a map tile."
 mode_label.tooltip_text=mode_label.text
 var valid=_valid_owner() and not _locked()
 refresh_button.disabled=not valid
 erase_site.disabled=not valid;erase_unit.disabled=not valid;erase_berth.disabled=not valid or not _v4()
 cancel_button.disabled=not has_active
 var berth=_v4() and row.get("layer")=="berth"
 var facilities=_facility_summary(row) if berth else {}
 place_button.text="Choose facility" if berth else "Place on map"
 place_button.disabled=not valid or row.is_empty() or not bool(row.get("available",false)) or (berth and facilities.get("known",false) and int(facilities.open)<=0)
 count_row.visible=not row.is_empty() and row.layer=="unit" and row.get("requiresGroup",false)
 updating=true
 if count_row.visible:
  count_spin.max_value=int(row.squadSize)
  selected_count=clampi(selected_count,1,int(row.squadSize))
  count_spin.set_value_no_signal(selected_count)
 count_spin.editable=not place_button.disabled
 rotation_row.visible=_v4() and row.get("layer")=="site" and row.get("turnAllowed",false)==true
 rotation_picker.disabled=not rotation_row.visible or place_button.disabled
 if rotation_row.visible:rotation_picker.select(clampi(selected_turn,0,3))
 updating=false
 if show_limits:
  var lines=[]
  var values=context.get("limitations",[])
  if values is Array:
   for line in values:
    if line is String:lines.append("• "+line.left(240))
  details.text="\n".join(lines) if not lines.is_empty() else "Only the backend-listed palette is available; no additional catalog information reported."
 elif row.is_empty():
  details.text="Choose an object to inspect its actual game placement metadata." if _scope_ready() else "Waiting for the selected owner's current nation/era catalog. Stale catalogs cannot be placed."
 else:
  var lines=[str(row.name)+" · "+str(row.category), "Starting era: "+ERAS[int(row.age)]]
  if row.layer=="site":
   lines.append("Footprint: %s × %s tiles"%[str(row.footprint[0]),str(row.footprint[1])])
   if _v4() and row.get("turnAllowed",false):lines.append("Rotation: %d quarter turn(s)"%selected_turn)
  elif berth:
   lines.append("Roster population: "+str(row.pop))
   lines.append("Facility: "+("Airfield" if row.facility=="airport" else "Transport helipad"))
   lines.append("Capacity: %d per facility (not a free-slot count)"%int(row.capacity))
   lines.append("Authored state: "+("Ready inside facility" if row.state=="inside-ready" else "At transport helipad"))
   if facilities.get("known",false):
    lines.append("Current owned eligible facilities: %d · open berths: %d"%[int(facilities.count),int(facilities.open)])
    if int(facilities.open)==0:lines.append("No open berth in current owned authored facilities.")
   else:lines.append("Current occupancy not reported; editor checks the facility on selection.")
   lines.append("Choose a completed owned authored facility anchor, not an airborne coordinate.")
  else:
   lines.append("Roster population: "+str(row.pop))
   if row.requiresGroup:lines.append("Group members: 1–%d (existing roster size)"%int(row.squadSize))
  if row.get("terrain") is String:lines.append("Terrain: "+row.terrain.replace("-"," "))
  if row.get("limit")!=null:lines.append("Existing per-kind limit: %d"%int(row.limit))
  if row.get("requiresSite") is String:lines.append("Roster site: "+row.requiresSite)
  if row.get("requiresResearch") is String:lines.append("Roster research: "+row.requiresResearch)
  lines.append(("Eligible catalog role; facility, capacity and population still need validation." if berth else "Eligible catalog entry; map and population still need validation.") if row.available else str(row.reason))
  details.text="\n".join(lines)
 detail_scroll.scroll_vertical=0
 sync_catalog_preview(row)

func _place():
 var edit=context.get("relocate",{})
 if not str(edit.get("mode","")).is_empty():
  if bool(edit.get("can_move",false)):relocation_move_requested.emit()
  return
 if not _v3() or _locked() or not _scope_ready():return
 var row=_selected()
 if row.is_empty() or not row.available:return
 if _v4() and row.layer=="berth":
  var facilities=_facility_summary(row)
  if facilities.get("known",false) and int(facilities.open)<=0:return
 var count=clampi(selected_count,1,int(row.squadSize)) if row.layer=="unit" and row.requiresGroup else 1
 var key=_key(row)
 recent.erase(key);recent.push_front(key)
 if recent.size()>RECENT_LIMIT:recent.resize(RECENT_LIMIT)
 var seat=selected_owner
 var color=int(seats[seat].color)
 if _v4() and row.layer=="site":site_placement_requested.emit(row.id,seat,color,clampi(selected_turn,0,3) if row.turnAllowed else 0)
 elif _v4() and row.layer=="berth":berth_requested.emit(row.id,row.facility,seat,color)
 else:placement_requested.emit(row.id,row.layer,seat,color,count)
 recent_changed.emit(recent.duplicate())

func _erase(layer:String):
 if _v3() and not _locked() and _valid_owner() and layer in (["site","unit","berth"] if _v4() else ["site","unit"]):
  erase_requested.emit(layer,selected_owner,int(seats[selected_owner].color))

func _cancel():
 if _v3() and (not str(context.get("relocate",{}).get("mode","")).is_empty() or context.get("active") is Dictionary and not context.active.is_empty()):cancel_requested.emit()


func _facility_summary(row:Dictionary)->Dictionary:
 # A static role/capacity catalog is NOT facility occupancy. Only display
 # current, explicit owner/anchor records supplied by the parent editor.
 if not _v4() or not _valid_owner() or row.get("layer")!="berth" or not context.get("facilities_current",false) or not context.get("facilities") is Array:return {}
 var count=0
 var open=0
 var seen={}
 for facility in context.facilities:
  if not facility is Dictionary:return {}
  if facility.get("seat",-1)!=selected_owner or facility.get("color",-1)!=seats[selected_owner].color or facility.get("kind")!=row.facility:continue
  if facility.get("complete")!=true:continue
  var anchor=facility.get("anchor")
  if not anchor is Array or anchor.size()!=2 or not _whole(anchor[0]) or not _whole(anchor[1]) or not _whole(facility.get("occupied")) or facility.get("capacity")!=row.capacity or facility.occupied>row.capacity:return {}
  var key=Vector2i(int(anchor[0]),int(anchor[1]))
  if seen.has(key):return {}
  seen[key]=true
  count+=1
  open+=int(row.capacity)-int(facility.occupied)
 return {"known":true,"count":count,"open":open}
