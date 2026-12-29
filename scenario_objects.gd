extends Control
## V3-only native object palette. The editor supplies the exact backend
## scenario_palette response, flattened with a "site"/"unit" layer. This
## component selects an authoring mode; it never creates objects, assumes
## availability, writes a group ID, issues orders or edits simulation stats.
signal owner_changed(seat:int,color:int)
signal placement_requested(kind:String,layer:String,seat:int,color:int,count:int)
signal erase_requested(layer:String,seat:int,color:int)
signal cancel_requested
signal recent_changed(keys:Array)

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
var recent:Array=[]
var categories:Array=[]
var rows:Array=[]
var built=false
var updating=false
var show_limits=false
var frame:VBoxContainer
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
var place_button:Button
var erase_site:Button
var erase_unit:Button
var cancel_button:Button
var mode_label:Label

func _ready():_ensure_ui()

func setup(entries:Array,player_seats:Array,scope:Dictionary):
 _ensure_ui()
 if scope==context and entries==catalog and player_seats==seats:return
 var was_v3=_v3()
 context=scope.duplicate(true)
 seats=player_seats.duplicate(true)
 catalog=entries.duplicate(true)
 selected_owner=clampi(int(context.get("owner",selected_owner)),0,maxi(0,seats.size()-1))
 if context.get("recent") is Array:
  recent=[]
  for key in context.recent:
   if key is String and not key in recent and recent.size()<RECENT_LIMIT:recent.append(key)
 if not was_v3 and _v3():
  selected_key="";selected_count=1;search.clear();recent_toggle.set_pressed_no_signal(false);layer_picker.select(0);show_limits=false
 visible=_v3()
 if not _v3():return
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
 var ownrow=HBoxContainer.new();ownrow.add_theme_constant_override("separation",5);frame.add_child(ownrow)
 var ownlabel=Label.new();ownlabel.text="Owner";ownlabel.add_theme_font_size_override("font_size",12);ownrow.add_child(ownlabel)
 owner_picker=_picker(ownrow);owner_picker.item_selected.connect(_select_owner)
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
 status=Label.new();status.add_theme_font_size_override("font_size",11);status.clip_text=true;status.size_flags_horizontal=Control.SIZE_EXPAND_FILL;filter2.add_child(status)
 list=ItemList.new();list.size_flags_vertical=Control.SIZE_EXPAND_FILL;list.size_flags_stretch_ratio=1.5
 list.custom_minimum_size.y=70;list.fixed_icon_size=Vector2i(24,24)
 list.add_theme_font_size_override("font_size",13);list.item_selected.connect(_select_item);list.item_activated.connect(_activate_item)
 frame.add_child(list)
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
 var actions=HBoxContainer.new();actions.add_theme_constant_override("separation",4);frame.add_child(actions)
 place_button=_button(actions,"Place on map",_place)
 place_button.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 cancel_button=_button(actions,"Cancel",_cancel)
 var erase=HBoxContainer.new();erase.add_theme_constant_override("separation",4);frame.add_child(erase)
 erase_site=_button(erase,"Erase site",func():_erase("site"));erase_site.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 erase_unit=_button(erase,"Erase unit",func():_erase("unit"));erase_unit.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 mode_label=Label.new();mode_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;mode_label.add_theme_font_size_override("font_size",11)
 mode_label.max_lines_visible=2
 frame.add_child(mode_label)
 hide()

func _picker(parent:Control)->OptionButton:
 var picker=OptionButton.new();picker.fit_to_longest_item=false;picker.clip_text=true;picker.custom_minimum_size.x=88
 picker.size_flags_horizontal=Control.SIZE_EXPAND_FILL;picker.add_theme_font_size_override("font_size",13);parent.add_child(picker);return picker

func _button(parent:Control,title:String,callback:Callable)->Button:
 var b=Button.new();b.text=title;b.add_theme_font_size_override("font_size",12);b.pressed.connect(callback);parent.add_child(b);return b

func _v3()->bool:return context.get("version",0)==3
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
 var s=seats[selected_owner]
 return _era()>=0 and context.get("catalog_seat",-1)==selected_owner and context.get("catalog_color",-1)==s.color and context.get("catalog_civ","")==s.civ and context.get("catalog_era",-1)==_era()

static func _whole(value)->bool:
 return (value is int or value is float) and is_finite(value) and value>=0 and value==floor(value)
static func _positive(value)->bool:
 return (value is int or value is float) and is_finite(value) and value>0
static func _key(row:Dictionary)->String:return str(row.layer)+":"+str(row.id)

static func _valid_entry(row)->bool:
 if not row is Dictionary or not row.get("id") is String or row.id.is_empty() or row.id.length()>64 or not row.get("name") is String or row.name.is_empty() or not row.get("category") is String or row.category.is_empty() or not row.get("available") is bool or not _whole(row.get("age")) or row.age>3:return false
 if not row.get("layer") in ["site","unit"]:return false
 if row.available==false and (not row.get("reason") is String or row.reason.is_empty()):return false
 if row.get("limit")!=null and not _whole(row.limit):return false
 if row.layer=="site":
  return row.get("footprint") is Array and row.footprint.size()==2 and _positive(row.footprint[0]) and _positive(row.footprint[1])
 return _positive(row.get("pop")) and _whole(row.get("squadSize")) and row.squadSize<=4096 and row.get("requiresGroup") is bool and row.requiresGroup==(row.squadSize>0)

func _eligible()->Array:
 if not _scope_ready() or catalog.size()>MAX_CATALOG:return []
 var found={}
 var entries=[]
 # Reject ambiguous duplicate IDs rather than letting a stale row choose
 # a different kind. The backend remains the only catalog authority.
 for row in catalog:
  if not _valid_entry(row):continue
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
 selected_owner=index;selected_key="";selected_count=1;show_limits=false
 _refresh_categories();_filter()
 if _valid_owner():owner_changed.emit(selected_owner,int(seats[selected_owner].color))

func _filter():
 if not built or updating or not _v3():return
 rows=[]
 list.clear()
 var layer=LAYERS[maxi(0,layer_picker.selected)]
 var role=categories[category_picker.selected] if category_picker.selected>=0 and category_picker.selected<categories.size() else "All roles"
 var words=search.text.to_lower().strip_edges().split(" ",false)
 for row in _eligible():
  if layer!="all" and row.layer!=layer or role!="All roles" and row.category!=role:continue
  if recent_toggle.button_pressed and not _key(row) in recent:continue
  var hay=(row.name+" "+row.id+" "+row.category+" "+row.layer).to_lower()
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
  list.add_item(str(row.name)+(" · site" if row.layer=="site" else " · unit"),icon if icon is Texture2D else null)
  if not row.available:list.set_item_custom_fg_color(i,Color("a0a0a0"))
  list.set_item_tooltip(i,str(row.name)+" · "+str(row.category)+(" · "+str(row.reason) if not row.available else ""))
  if _key(row)==selected_key:at=i
 if at>=0:list.select(at)
 else:selected_key="";selected_count=1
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
 show_limits=false
 _refresh_details()

func _activate_item(index:int):
 if index<0 or index>=rows.size() or not _scope_ready():return
 var key=_key(rows[index])
 _select_item(index)
 if selected_key==key:_place()

func _refresh_details():
 if not built or not _v3():return
 var row=_selected()
 var active=context.get("active",{})
 var has_active=active is Dictionary and not active.is_empty()
 var mode=""
 if has_active:
  mode="Mode: "+("Erase "+str(active.get("layer","")) if active.get("mode")=="erase" else "Place "+str(active.get("name",active.get("kind","object"))))
  if _whole(active.get("count")) and int(active.count)>1:mode+=" ×%d"%int(active.count)
 var notice=str(context.get("notice","")).left(240)
 mode_label.text=notice if not notice.is_empty() else mode if not mode.is_empty() else "Select a listed asset, then click a map tile."
 mode_label.tooltip_text=mode_label.text
 var valid=_valid_owner() and not _locked()
 erase_site.disabled=not valid;erase_unit.disabled=not valid
 cancel_button.disabled=not has_active
 place_button.disabled=not valid or row.is_empty() or not bool(row.get("available",false))
 count_row.visible=not row.is_empty() and row.layer=="unit" and row.get("requiresGroup",false)
 updating=true
 if count_row.visible:
  count_spin.max_value=int(row.squadSize)
  selected_count=clampi(selected_count,1,int(row.squadSize))
  count_spin.set_value_no_signal(selected_count)
 count_spin.editable=not place_button.disabled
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
  if row.layer=="site":lines.append("Footprint: %s × %s tiles"%[str(row.footprint[0]),str(row.footprint[1])])
  else:
   lines.append("Roster population: "+str(row.pop))
   if row.requiresGroup:lines.append("Group members: 1–%d (existing roster size)"%int(row.squadSize))
  if row.get("terrain") is String:lines.append("Terrain: "+row.terrain.replace("-"," "))
  if row.get("limit")!=null:lines.append("Existing per-kind limit: %d"%int(row.limit))
  if row.get("requiresSite") is String:lines.append("Roster site: "+row.requiresSite)
  if row.get("requiresResearch") is String:lines.append("Roster research: "+row.requiresResearch)
  lines.append("Eligible catalog entry; map and population still need validation." if row.available else str(row.reason))
  details.text="\n".join(lines)
 detail_scroll.scroll_vertical=0

func _place():
 if not _v3() or _locked() or not _scope_ready():return
 var row=_selected()
 if row.is_empty() or not row.available:return
 var count=clampi(selected_count,1,int(row.squadSize)) if row.layer=="unit" and row.requiresGroup else 1
 var key=_key(row)
 recent.erase(key);recent.push_front(key)
 if recent.size()>RECENT_LIMIT:recent.resize(RECENT_LIMIT)
 var seat=selected_owner
 var color=int(seats[seat].color)
 placement_requested.emit(row.id,row.layer,seat,color,count)
 recent_changed.emit(recent.duplicate())

func _erase(layer:String):
 if _v3() and not _locked() and _valid_owner() and layer in ["site","unit"]:
  erase_requested.emit(layer,selected_owner,int(seats[selected_owner].color))

func _cancel():
 if _v3() and context.get("active") is Dictionary and not context.active.is_empty():cancel_requested.emit()
