extends Control
## Standalone native scenario-editor player settings. The editor passes only
## backend-validated canonical seats. This panel never reads or writes files,
## launches a match, guesses missing civilization keys, or repairs imported data.
signal changed(seats: Array)
# V2 only: parent owns map gestures and authoritative validation.
signal place_start_requested(seat: int, color: int)
signal cancel_start_requested
signal selection_changed(seat: int, color: int)

const ERAS = ["Inherit match era", "1970s", "2000s", "Modern Day", "Post Modern Day"]
const STOCK_NAMES = ["Food", "Timber", "Steel", "Oil", "Money"]
const MIN_PLAYERS = 2
const MAX_PLAYERS = 12
const STOCK_MAX = 100000

var seats: Array = []
var nation_names: Array = []
var nation_keys: Array = []
var colors: Array = []
var start_context: Dictionary = {}
var selected_seat = 0
var rebuilding = false

var frame: VBoxContainer
var count_picker: OptionButton
var human_picker: OptionButton
var seat_picker: OptionButton
var scroll: ScrollContainer
var details: VBoxContainer
var civ_picker: OptionButton
var team_picker: OptionButton
var team_note: Label
var color_picker: OptionButton
var era_picker: OptionButton
var stock_toggle: CheckButton
var stock_fields: Array[SpinBox] = []
var stock_box: VBoxContainer
var role_label: Label
var start_box: VBoxContainer
var start_status: Label
var start_rules: Label
var start_notice: Label
var place_start: Button
var reset_start: Button
var generated_note: Label

func _ready():
 _ensure_ui()

func setup(value: Array, names: Array, keys: Array, color_names: Array, context: Dictionary = {}):
 _ensure_ui()
 # Values originated in a validated backend response; preserve exact keys,
 # nulls, seat roles, and stocks rather than canonicalizing them in the UI.
 if value==seats and names==nation_names and keys==nation_keys and color_names==colors and context==start_context:
  return
 seats=value.duplicate(true)
 nation_names=names.duplicate()
 nation_keys=keys.duplicate()
 colors=color_names.duplicate()
 start_context=context.duplicate(true)
 selected_seat=clampi(selected_seat,0,maxi(0,seats.size()-1))
 _refresh()

func _ensure_ui():
 if is_instance_valid(frame):return
 custom_minimum_size=Vector2(230,0)
 frame=VBoxContainer.new()
 add_child(frame)
 frame.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 frame.add_theme_constant_override("separation",4)
 frame.add_theme_font_size_override("font_size",13)
 count_picker=_picker(frame,"Players","2–12 player slots. Reducing the count removes only the last slots.")
 for n in range(MIN_PLAYERS,MAX_PLAYERS+1):count_picker.add_item(str(n),n)
 count_picker.item_selected.connect(_change_count)
 human_picker=_picker(frame,"Human slots","At least one human slot; humans occupy the first seats. Watch overrides all roles. Online needs at least two designated humans.")
 human_picker.item_selected.connect(_change_humans)
 seat_picker=_picker(frame,"Edit player","Choose a player slot to edit. Each slot retains its settings.")
 seat_picker.item_selected.connect(_select_seat)
 role_label=Label.new()
 role_label.add_theme_font_size_override("font_size",12)
 frame.add_child(role_label)
 scroll=ScrollContainer.new()
 scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
 scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 scroll.vertical_scroll_mode=ScrollContainer.SCROLL_MODE_AUTO
 frame.add_child(scroll)
 details=VBoxContainer.new()
 details.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 details.add_theme_constant_override("separation",4)
 scroll.add_child(details)
 civ_picker=_picker(details,"Civilization","Civilization is saved by stable built-in or custom key, not installed list position.")
 civ_picker.item_selected.connect(_change_civ)
 team_picker=_picker(details,"Team","0 = no shared team; 1–6 = shared team.")
 team_picker.add_item("No team",0)
 for i in range(1,7):team_picker.add_item("Team %d"%i,i)
 team_picker.item_selected.connect(_change_team)
 team_note=Label.new();team_note.add_theme_font_size_override("font_size",11);team_note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;details.add_child(team_note);team_note.hide()
 color_picker=_picker(details,"Color","Each player has a unique color. Choosing another player's color swaps the two.")
 color_picker.item_selected.connect(_change_color)
 # Explicit V2 parent context only. V1 never exposes custom start controls.
 start_box=VBoxContainer.new()
 start_box.add_theme_constant_override("separation",3)
 details.add_child(start_box)
 var start_title=Label.new();start_title.text="Starting position"
 start_title.add_theme_font_size_override("font_size",14);start_box.add_child(start_title)
 start_status=Label.new()
 start_status.add_theme_font_size_override("font_size",12)
 start_status.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 start_box.add_child(start_status)
 var start_actions=HBoxContainer.new();start_actions.add_theme_constant_override("separation",5);start_box.add_child(start_actions)
 place_start=Button.new();place_start.text="Place on map"
 place_start.add_theme_font_size_override("font_size",12);place_start.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 place_start.tooltip_text="Choose a tile for this seat in the scenario map. The parent editor and match service validate placement."
 place_start.pressed.connect(_place_start)
 start_actions.add_child(place_start)
 reset_start=Button.new();reset_start.text="Use generated"
 reset_start.add_theme_font_size_override("font_size",12);reset_start.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 reset_start.tooltip_text="Remove this authored start and let the template generate it. Undo is available in the editor."
 reset_start.pressed.connect(_reset_start)
 start_actions.add_child(reset_start)
 start_rules=Label.new()
 start_rules.add_theme_font_size_override("font_size",11);start_rules.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 start_box.add_child(start_rules)
 start_notice=Label.new()
 start_notice.add_theme_font_size_override("font_size",11);start_notice.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 start_box.add_child(start_notice)
 era_picker=_picker(details,"Starting era","Inherit the global era or choose one of the existing eras for this seat.")
 for i in ERAS.size():era_picker.add_item(ERAS[i],i)
 era_picker.item_selected.connect(_change_era)
 stock_toggle=CheckButton.new()
 stock_toggle.text="Custom starting stock"
 stock_toggle.add_theme_font_size_override("font_size",12)
 stock_toggle.tooltip_text="Off inherits the global Resources setting. On uses the exact five stock values below, initially zero."
 stock_toggle.toggled.connect(_change_stock_mode)
 details.add_child(stock_toggle)
 stock_box=VBoxContainer.new()
 stock_box.add_theme_constant_override("separation",2)
 details.add_child(stock_box)
 var note=Label.new()
 note.text="Exact starting stock (0–100,000)"
 note.add_theme_font_size_override("font_size",11)
 note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 stock_box.add_child(note)
 for i in STOCK_NAMES.size():
  var row=_row(stock_box,STOCK_NAMES[i])
  var spin=SpinBox.new()
  spin.min_value=0;spin.max_value=STOCK_MAX;spin.step=1
  spin.allow_greater=false;spin.allow_lesser=false
  spin.custom_minimum_size.x=109
  spin.size_flags_horizontal=Control.SIZE_EXPAND_FILL
  spin.add_theme_font_size_override("font_size",13)
  spin.get_line_edit().add_theme_font_size_override("font_size",13)
  spin.tooltip_text="Exact whole starting %s for this player."%STOCK_NAMES[i].to_lower()
  spin.value_changed.connect(_change_stock.bind(i))
  row.add_child(spin)
  stock_fields.append(spin)
 generated_note=Label.new()
 generated_note.text="Starting positions are generated by the map and seed (V1). See preview."
 generated_note.add_theme_font_size_override("font_size",11)
 generated_note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 details.add_child(generated_note)
 _refresh()

func _row(parent: VBoxContainer,title: String)->HBoxContainer:
 var row=HBoxContainer.new()
 row.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 row.add_theme_constant_override("separation",5)
 parent.add_child(row)
 var lab=Label.new()
 lab.text=title
 lab.custom_minimum_size.x=76
 lab.add_theme_font_size_override("font_size",12)
 row.add_child(lab)
 return row

func _picker(parent: VBoxContainer,title: String,help: String)->OptionButton:
 var row=_row(parent,title)
 var picker=OptionButton.new()
 picker.fit_to_longest_item=false
 picker.clip_text=true
 picker.custom_minimum_size.x=104
 picker.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 picker.add_theme_font_size_override("font_size",13)
 picker.tooltip_text=help
 row.add_child(picker)
 return picker

func human_count()->int:
 var total=0
 for seat in seats:
  if not seat.bot:total+=1
 return total

func _refresh():
 rebuilding=true
 var valid=seats.size()>=MIN_PLAYERS and seats.size()<=MAX_PLAYERS
 count_picker.disabled=not valid
 human_picker.disabled=not valid
 seat_picker.disabled=not valid
 details.visible=valid
 start_box.visible=valid and _v2()
 generated_note.visible=not _v2()
 role_label.text="" if not valid else "Player %d · %s"%[selected_seat+1,"Computer" if seats[selected_seat].bot else "Human"]
 if not valid:
  rebuilding=false
  return
 count_picker.select(seats.size()-MIN_PLAYERS)
 human_picker.clear()
 for n in range(1,seats.size()+1):human_picker.add_item("%d human · %d AI"%[n,seats.size()-n],n)
 human_picker.select(human_count()-1)
 seat_picker.clear()
 for i in seats.size():
  var seat=seats[i]
  var name=_nation_name(seat.civ)
  seat_picker.add_item("%d · %s · %s"%[i+1,name,"AI" if seat.bot else "Human"],i)
 seat_picker.select(selected_seat)
 var s=seats[selected_seat]
 civ_picker.clear()
 for i in nation_keys.size():civ_picker.add_item(str(nation_names[i]) if i<nation_names.size() else str(nation_keys[i]),i)
 var civ_index=nation_keys.find(s.civ)
 if civ_index<0:
  # Imported unknown civilization remains intact for backend validation;
  # this panel never silently picks another installed nation.
  civ_picker.add_item("Unavailable: "+str(s.civ),nation_keys.size())
  civ_picker.set_item_disabled(nation_keys.size(),true)
  civ_index=nation_keys.size()
 civ_picker.select(civ_index)
 team_picker.select(int(s.team))
 var islands=start_context.get("map","")=="team-islands"
 team_picker.disabled=islands
 team_note.visible=islands
 team_note.text="Team Islands: effective Team %d (fixed). Stored choice is kept for other maps."%(selected_seat%2+1) if islands else ""
 team_picker.tooltip_text="Stored team. Team Islands uses fixed alternating teams." if islands else "0 = no shared team; 1–6 = shared team."
 color_picker.clear()
 for i in colors.size():
  var owner=-1
  for j in seats.size():
   if seats[j].color==i:owner=j;break
  color_picker.add_item(str(colors[i])+(" · P%d"%(owner+1) if owner>=0 and owner!=selected_seat else ""),i)
 color_picker.select(int(s.color))
 era_picker.select(0 if s.era==null else int(s.era)+1)
 var custom=s.stock!=null
 stock_toggle.set_pressed_no_signal(custom)
 stock_box.visible=custom
 if custom:
  for i in STOCK_NAMES.size():stock_fields[i].set_value_no_signal(int(s.stock[i]))
 _refresh_start(s)
 rebuilding=false

func _nation_name(key)->String:
 var at=nation_keys.find(key)
 return str(nation_names[at]) if at>=0 and at<nation_names.size() else str(key)

func _emit_change(refresh=true):
 if refresh:_refresh()
 changed.emit(seats.duplicate(true))

func _select_seat(index: int):
 if rebuilding or index<0 or index>=seats.size():return
 selected_seat=index
 _refresh()
 if _v2():selection_changed.emit(selected_seat,int(seats[selected_seat].color))

func _change_count(index: int):
 var n=index+MIN_PLAYERS
 if rebuilding or n<MIN_PLAYERS or n>MAX_PLAYERS or n==seats.size():return
 if n<seats.size():
  seats.resize(n)
 else:
  if nation_keys.is_empty() or colors.size()<MAX_PLAYERS:return
  var used=[]
  for seat in seats:used.append(seat.color)
  while seats.size()<n:
   var color=0
   while color in used:color+=1
   used.append(color)
   var new_seat={"civ":nation_keys[seats.size()%nation_keys.size()],"team":0,"color":color,"bot":true,"stock":null,"era":null}
   if _v2():new_seat.start=null
   seats.append(new_seat)
 selected_seat=clampi(selected_seat,0,seats.size()-1)
 _emit_change()

func _change_humans(index: int):
 var n=index+1
 if rebuilding or n<1 or n>seats.size() or n==human_count():return
 for i in seats.size():seats[i].bot=i>=n
 _emit_change()

func _change_civ(index: int):
 if rebuilding or seats.is_empty() or index<0 or index>=nation_keys.size() or seats[selected_seat].civ==nation_keys[index]:return
 seats[selected_seat].civ=nation_keys[index]
 _emit_change()

func _change_team(index: int):
 if rebuilding or start_context.get("map","")=="team-islands" or seats.is_empty() or index<0 or index>6 or seats[selected_seat].team==index:return
 seats[selected_seat].team=index
 _emit_change(false)

func _change_color(index: int):
 if rebuilding or seats.is_empty() or index<0 or index>=colors.size() or index>=MAX_PLAYERS:return
 var old=seats[selected_seat].color
 if old==index:return
 for i in seats.size():
  if i!=selected_seat and seats[i].color==index:
   seats[i].color=old
   break
 seats[selected_seat].color=index
 _emit_change()

func _change_era(index: int):
 if rebuilding or seats.is_empty() or index<0 or index>=ERAS.size():return
 var value=null if index==0 else index-1
 if seats[selected_seat].era==value:return
 seats[selected_seat].era=value
 _emit_change(false)

func _change_stock_mode(on: bool):
 if rebuilding or seats.is_empty() or on==(seats[selected_seat].stock!=null):return
 seats[selected_seat].stock=[0,0,0,0,0] if on else null
 _emit_change()

func _change_stock(value: float,index: int):
 if rebuilding or seats.is_empty() or seats[selected_seat].stock==null or index<0 or index>=STOCK_NAMES.size():return
 var amount=clampi(roundi(value),0,STOCK_MAX)
 if seats[selected_seat].stock[index]==amount:return
 seats[selected_seat].stock[index]=amount
 _emit_change(false)


func _v2()->bool:
 return start_context.get("version",1) in [2,3,4,5,6,7]

func _placing(s:Dictionary)->bool:
 var active=start_context.get("placing",[])
 return active is Array and active.size()==2 and int(active[0])==selected_seat and int(active[1])==int(s.color)

func _refresh_start(s:Dictionary):
 if not _v2():return
 var has_start=s.has("start")
 var authored=s.get("start")
 var custom=authored is Array and authored.size()==2
 var active=_placing(s)
 var locked=bool(start_context.get("locked",false))
 var edge=int(start_context.get("edge",0))
 # Never infer generated positions; preview bases are supplied only by
 # the parent editor when current and validated.
 var text="Generated by template" if has_start else "Start not available in this draft"
 if custom:text="Authored tile: %d, %d"%[int(authored[0]),int(authored[1])]
 var bases=start_context.get("bases",[])
 if bases is Array and selected_seat<bases.size():
  var base=bases[selected_seat]
  if base is Array and base.size()==2 and (base[0] is int or base[0] is float) and (base[1] is int or base[1] is float):
   text+="\nValidated base: %.1f, %.1f"%[float(base[0]),float(base[1])]
 start_status.text=text
 place_start.text="Cancel placement" if active else "Place on map"
 place_start.disabled=not active and (locked or not has_start or edge<37)
 reset_start.disabled=locked or not custom
 start_rules.text=(("Tiles %d–%d on each axis. "%[18,edge-19] if edge>=37 else "Validate a map before placing. ")+"Custom starts need 18-tile edge clearance and 32-tile spacing. Dry ground and required opening sites are checked by the service.")
 var notice=str(start_context.get("notice","")).left(240)
 if active and notice.is_empty():notice="Click a tile on the map; Esc cancels."
 start_notice.text=notice
 start_notice.visible=not notice.is_empty()

func _place_start():
 if rebuilding or not _v2() or selected_seat<0 or selected_seat>=seats.size():return
 var s=seats[selected_seat]
 if _placing(s):cancel_start_requested.emit()
 elif s.has("start") and not bool(start_context.get("locked",false)) and int(start_context.get("edge",0))>=37:
  place_start_requested.emit(selected_seat,int(s.color))

func _reset_start():
 if rebuilding or not _v2() or selected_seat<0 or selected_seat>=seats.size() or bool(start_context.get("locked",false)):return
 var s=seats[selected_seat]
 var authored=s.get("start")
 if not authored is Array or authored.size()!=2:return
 var active=_placing(s)
 seats[selected_seat].start=null
 _emit_change()
 if active:cancel_start_requested.emit()
