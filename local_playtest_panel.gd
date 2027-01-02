extends CanvasLayer
# Deliberately small new-match rules panel. No persistent profile or lobby
# writes; Apply updates only the current Standard Solo setup draft.
const OPTIONS=[
 ["heroChoice","Choose starting / replacement hero","Use the existing hero roster, or leave the seeded Random choice."],
 ["finiteFarms","Finite fields and paid replanting","Fields run out; their assigned worker can pay to replant the same plot."],
 ["unifiedRoads","Unified roads and bridges","One drag builds road on land and ordinary priced bridges across water."],
 ["civilianPlanner","Adaptive civilian economy AI","Eligible empty workers nearer scarce civilian resources are preferred."],
 ["governmentCenters","Era advances at any civic center","Use the same paid age research at a completed Headquarters or Town center."]
]
const MATCH_OPTIONS=[
 ["disableMagic","Disable non-hero magic powers","Heroes keep their abilities; all other power points and magic are unavailable."],
 ["disableWildlife","Disable wild animals","No roaming wildlife, wolf caves or carcasses on the new map."],
 ["enableMud","Mud patches","Soft ground on the open map that slows ground units to 70% pace. Local matches only."]
]
const MATCH_BITS={"disableMagic":16,"disableWildlife":32,"enableMud":64}
var g
var shared_mode=0 # 0 local, 1 pre-host, 2 read-only joined room
var shared_mask=0
var shared_ai_growth=0
var growth_picker:OptionButton
var growth_note:Label
const ONLINE_AI_GROWTH_TARGET=300
const SHARED_BITS={"finiteFarms":1,"unifiedRoads":2,"civilianPlanner":4,"heroChoice":8}
var shell:ColorRect
var panel:PanelContainer
var checks={}
var match_checks={}
var apply_button:Button
var cancel_button:Button
var enable_button:Button
var reset_button:Button
func _init(game,mode=0,mask=0,growth=0):
 g=game
 shared_mode=mode
 shared_mask=mask
 shared_ai_growth=ONLINE_AI_GROWTH_TARGET if growth==ONLINE_AI_GROWTH_TARGET else 0
 layer=40
func _ready():
 shell=ColorRect.new()
 shell.color=Color(0.025,0.04,0.055,.93)
 shell.mouse_filter=Control.MOUSE_FILTER_STOP
 add_child(shell)
 shell.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 panel=PanelContainer.new()
 var skin=StyleBoxFlat.new()
 skin.bg_color=Color("142231")
 skin.border_color=Color("c9ac6f")
 skin.set_border_width_all(1)
 skin.set_corner_radius_all(4)
 skin.content_margin_left=20
 skin.content_margin_right=20
 skin.content_margin_top=16
 skin.content_margin_bottom=16
 panel.add_theme_stylebox_override("panel",skin)
 shell.add_child(panel)
 var body=VBoxContainer.new()
 body.add_theme_constant_override("separation",5)
 panel.add_child(body)
 var title=Label.new();title.text="Match rules · Single Player" if shared_mode==0 else "Shared rules · Multiplayer";title.add_theme_font_size_override("font_size",23)
 body.add_child(title)
 var lead=Label.new();lead.text="Choose the rules for this new match." if shared_mode==0 else "Civilian and hero options require Standard; disable switches work in any mode." if shared_mode==1 else "Confirmed by the room title; fixed for everyone until a new room."
 body.add_child(lead)
 for item in OPTIONS:
  if shared_mode==0 and not g.local_playtest_setup_allowed():continue
  if shared_mode!=0 and not SHARED_BITS.has(item[0]):continue
  var check=CheckButton.new()
  var title_text="Choose starting hero identity" if shared_mode!=0 and item[0]=="heroChoice" else item[1]
  var detail_text="Each human picks before Ready; duplicate requests resolve by seat order." if shared_mode!=0 and item[0]=="heroChoice" else item[2]
  check.text=title_text;check.tooltip_text=detail_text;check.button_pressed=g.local_playtest_rules.get(item[0],false) if shared_mode==0 else bool(shared_mask&int(SHARED_BITS[item[0]]))
  check.disabled=shared_mode==2
  check.custom_minimum_size.y=30
  checks[item[0]]=check
  if shared_mode==1:check.toggled.connect(func(_on):update_growth_scope())
  body.add_child(check)
  var line=Label.new();line.text=detail_text;line.add_theme_font_size_override("font_size",13)
  body.add_child(line)
 for item in MATCH_OPTIONS:
  # Shared rooms carry only the flags the room title can pack.
  if item[0]=="enableMud" and shared_mode!=0:continue
  var check=CheckButton.new()
  check.text=item[1];check.tooltip_text=item[2]
  check.button_pressed=g.local_match_options.get(item[0],false) if shared_mode==0 else bool(shared_mask&int(MATCH_BITS[item[0]]))
  check.disabled=shared_mode==2
  check.custom_minimum_size.y=30
  match_checks[item[0]]=check
  body.add_child(check)
 if shared_mode!=0:
  var row=HBoxContainer.new()
  var growth_label=Label.new();growth_label.text="AI growth target (all computers)"
  growth_label.size_flags_horizontal=Control.SIZE_EXPAND_FILL
  row.add_child(growth_label)
  growth_picker=OptionButton.new()
  growth_picker.add_item("Automatic",0)
  growth_picker.add_item("300 · Hardest Conquest",ONLINE_AI_GROWTH_TARGET)
  growth_picker.select(1 if shared_ai_growth else 0)
  growth_picker.disabled=shared_mode==2
  growth_picker.tooltip_text="300 is a planning target capped by match population. Hardest Conquest only, at most 8 participating players. A measured 8-seat match segment used about 25% more simulation CPU; may run slower."
  growth_picker.item_selected.connect(func(_i):update_growth_scope())
  row.add_child(growth_picker)
  body.add_child(row)
  growth_note=Label.new()
  growth_note.add_theme_font_size_override("font_size",12)
  growth_note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
  body.add_child(growth_note)
 var spacer=Control.new();spacer.size_flags_vertical=Control.SIZE_EXPAND_FILL;body.add_child(spacer)
 var actions=HBoxContainer.new()
 body.add_child(actions)
 enable_button=Button.new();enable_button.text="Enable new rules";enable_button.pressed.connect(func():set_all(true));actions.add_child(enable_button)
 reset_button=Button.new();reset_button.text="Legacy defaults";reset_button.pressed.connect(reset_defaults);actions.add_child(reset_button)
 if checks.is_empty():enable_button.hide()
 var gap=Control.new();gap.size_flags_horizontal=Control.SIZE_EXPAND_FILL;actions.add_child(gap)
 cancel_button=Button.new();cancel_button.text="Cancel";cancel_button.pressed.connect(g.close_local_playtest_panel);actions.add_child(cancel_button)
 apply_button=Button.new();apply_button.text="Host game" if shared_mode==1 else "Apply";apply_button.pressed.connect(confirm);actions.add_child(apply_button)
 for b in [enable_button,reset_button,cancel_button,apply_button]:b.custom_minimum_size.y=36
 if shared_mode==2:
  enable_button.hide();reset_button.hide();apply_button.hide();cancel_button.text="Close"
 update_growth_scope()
 get_viewport().size_changed.connect(arrange)
 arrange()
 if shared_mode==2:cancel_button.grab_focus()
 else:enable_button.grab_focus()
func arrange():
 if not is_instance_valid(panel):return
 var viewport=get_viewport().get_visible_rect().size
 panel.size=Vector2(minf(710,viewport.x-56),minf(555,viewport.y-48))
 panel.position=(viewport-panel.size)*.5
func set_all(enabled):
 for control in checks.values():control.button_pressed=enabled
func reset_defaults():
 set_all(false)
 for control in match_checks.values():control.button_pressed=false
 if is_instance_valid(growth_picker):growth_picker.select(0)
 update_growth_scope()
func selected_growth()->int:
 return ONLINE_AI_GROWTH_TARGET if is_instance_valid(growth_picker) and growth_picker.get_selected_id()==ONLINE_AI_GROWTH_TARGET else 0
func growth_conflict()->bool:
 return selected_growth()!=0 and checks.values().any(func(c):return c.button_pressed)
func update_growth_scope():
 if not is_instance_valid(growth_note):return
 var selected=selected_growth()!=0
 var conflict=shared_mode==1 and growth_conflict()
 growth_note.text="Clear Standard-only rules to host Hardest Conquest with target 300." if conflict else "Hardest Conquest only, max 8 players. Measured about 25% more simulation CPU; may run slower." if selected else "Automatic preserves ordinary AI planning and every existing mode."
 if is_instance_valid(apply_button) and shared_mode==1:apply_button.disabled=conflict
func confirm():
 if shared_mode==1 and growth_conflict():return
 var draft={}
 var match_draft={}
 for key in match_checks:
  if match_checks[key].button_pressed:match_draft[key]=true
 for key in checks:
  if checks[key].button_pressed:draft[key]=true
 g.close_local_playtest_panel()
 if shared_mode==1:
  var mask=0
  for key in draft:mask|=int(SHARED_BITS[key])
  for key in match_draft:mask|=int(MATCH_BITS[key])
  var growth=selected_growth()
  if growth:g.host_room_with_growth(mask,growth)
  else:g.host_room(mask)
 elif shared_mode==0:g.apply_local_playtest_rules(draft,match_draft)
func key(event):
 if event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_ESCAPE:
  g.close_local_playtest_panel()
  return true
 return false
