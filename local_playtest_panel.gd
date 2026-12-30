extends CanvasLayer
# Deliberately small new-match rules panel. No persistent profile or lobby
# writes; Apply updates only the current Standard Solo setup draft.
const OPTIONS=[
 ["heroChoice","Choose starting / replacement hero","Use the existing hero roster, or leave the seeded Random choice."],
 ["finiteFarms","Finite fields and paid replanting","Fields run out; their assigned worker can pay to replant the same plot."],
 ["unifiedRoads","Unified roads and bridges","One drag builds road on land and ordinary priced bridges across water."],
 ["civilianPlanner","Adaptive civilian economy AI","Eligible empty workers nearer scarce civilian resources are preferred."]
]
var g
var shell:ColorRect
var panel:PanelContainer
var checks={}
var apply_button:Button
var cancel_button:Button
var enable_button:Button
var reset_button:Button
func _init(game):
 g=game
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
 body.add_theme_constant_override("separation",8)
 panel.add_child(body)
 var title=Label.new();title.text="Playtest rules · Standard Solo";title.add_theme_font_size_override("font_size",23)
 body.add_child(title)
 var lead=Label.new();lead.text="Choose optional rules for this new local match only."
 body.add_child(lead)
 for item in OPTIONS:
  var check=CheckButton.new()
  check.text=item[1];check.tooltip_text=item[2];check.button_pressed=g.local_playtest_rules.get(item[0],false)
  check.custom_minimum_size.y=34
  checks[item[0]]=check
  body.add_child(check)
  var line=Label.new();line.text=item[2];line.add_theme_font_size_override("font_size",13)
  body.add_child(line)
 var spacer=Control.new();spacer.size_flags_vertical=Control.SIZE_EXPAND_FILL;body.add_child(spacer)
 var actions=HBoxContainer.new()
 body.add_child(actions)
 enable_button=Button.new();enable_button.text="Enable new rules";enable_button.pressed.connect(func():set_all(true));actions.add_child(enable_button)
 reset_button=Button.new();reset_button.text="Legacy defaults";reset_button.pressed.connect(func():set_all(false));actions.add_child(reset_button)
 var gap=Control.new();gap.size_flags_horizontal=Control.SIZE_EXPAND_FILL;actions.add_child(gap)
 cancel_button=Button.new();cancel_button.text="Cancel";cancel_button.pressed.connect(g.close_local_playtest_panel);actions.add_child(cancel_button)
 apply_button=Button.new();apply_button.text="Apply";apply_button.pressed.connect(confirm);actions.add_child(apply_button)
 for b in [enable_button,reset_button,cancel_button,apply_button]:b.custom_minimum_size.y=36
 get_viewport().size_changed.connect(arrange)
 arrange()
 enable_button.grab_focus()
func arrange():
 if not is_instance_valid(panel):return
 var viewport=get_viewport().get_visible_rect().size
 panel.size=Vector2(minf(710,viewport.x-56),minf(500,viewport.y-48))
 panel.position=(viewport-panel.size)*.5
func set_all(enabled):
 for control in checks.values():control.button_pressed=enabled
func confirm():
 var draft={}
 for key in checks:
  if checks[key].button_pressed:draft[key]=true
 g.close_local_playtest_panel()
 g.apply_local_playtest_rules(draft)
func key(event):
 if event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_ESCAPE:
  g.close_local_playtest_panel()
  return true
 return false
