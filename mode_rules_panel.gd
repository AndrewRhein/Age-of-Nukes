extends Control
# Read-only guide shared by local setup, Watch and multiplayer rooms.
# All names, descriptions and effective rules come from the host's existing
# setup model. This panel has no settings callbacks or match service access.
const INK=Color("0c1922fa")
const GOLD=Color("edc889")
const TEXT=Color("e4edea")
const FADE=Color("a2b7bf")
const EDGE=Color("405563")
var host
var scrim=ColorRect.new()
var panel=Panel.new()
var stack=VBoxContainer.new()
var current_title:Label
var current_rule:Label
var current_description:Label
var scroll=ScrollContainer.new()
var rows=VBoxContainer.new()
var close_button=Button.new()
var cards={}
var active_mode=-1

func _init(game):
 host=game
 mouse_filter=Control.MOUSE_FILTER_STOP
 z_index=100
 add_child(scrim)
 scrim.color=Color("02080cbf")
 scrim.mouse_filter=Control.MOUSE_FILTER_STOP
 add_child(panel)
 panel.add_theme_stylebox_override("panel",surface(INK,GOLD,14))
 panel.add_child(stack)
 stack.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 stack.offset_left=14.
 stack.offset_top=14.
 stack.offset_right=-14.
 stack.offset_bottom=-14.
 stack.add_theme_constant_override("separation",8)
 var header=HBoxContainer.new()
 stack.add_child(header)
 var title=make_label("Game mode rules",24,GOLD)
 title.add_theme_font_override("font",host.SERIF)
 title.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 header.add_child(title)
 close_button.text="Close"
 close_button.custom_minimum_size=Vector2(86,32)
 close_button.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND
 close_button.add_theme_font_size_override("font_size",14)
 close_button.add_theme_color_override("font_color",TEXT)
 close_button.add_theme_stylebox_override("normal",surface(Color("203542"),EDGE,6))
 close_button.add_theme_stylebox_override("hover",surface(Color("385468"),GOLD,6))
 close_button.pressed.connect(host.close_mode_rules)
 header.add_child(close_button)
 current_title=make_label("",17,GOLD)
 stack.add_child(current_title)
 current_rule=make_label("",15,TEXT)
 stack.add_child(current_rule)
 current_description=make_label("",13,FADE)
 stack.add_child(current_description)
 var section=make_label("SPECIAL MODES",12,GOLD)
 stack.add_child(section)
 stack.add_child(scroll)
 scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
 scroll.custom_minimum_size.y=100
 scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 scroll.vertical_scroll_mode=ScrollContainer.SCROLL_MODE_AUTO
 scroll.add_child(rows)
 rows.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 rows.add_theme_constant_override("separation",6)
 for mode in host.SPECIAL_MODES:
  var card=PanelContainer.new()
  rows.add_child(card)
  var col=VBoxContainer.new()
  col.add_theme_constant_override("separation",3)
  card.add_child(col)
  var name=make_label(host.MODES[mode],15,TEXT)
  name.add_theme_color_override("font_color",GOLD)
  col.add_child(name)
  var note=make_label(host.mode_info(mode),13,TEXT)
  col.add_child(note)
  cards[mode]={"panel":card,"title":name,"note":note}

func surface(fill:Color,border:Color,padding:float)->StyleBoxFlat:
 var s=StyleBoxFlat.new()
 s.bg_color=fill
 s.border_color=border
 s.set_border_width_all(1)
 s.set_corner_radius_all(5)
 s.content_margin_left=padding
 s.content_margin_right=padding
 s.content_margin_top=padding
 s.content_margin_bottom=padding
 return s

func make_label(value:String,font_size:int,tint:Color)->Label:
 var l=Label.new()
 l.text=value
 l.add_theme_font_size_override("font_size",font_size)
 l.add_theme_color_override("font_color",tint)
 l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 l.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 l.mouse_filter=Control.MOUSE_FILTER_IGNORE
 return l

func refresh():
 size=host.size
 scrim.size=size
 panel.size=Vector2(minf(760.,size.x-40.),minf(520.,size.y-40.))
 panel.position=(size-panel.size)*.5
 active_mode=host.match_mode()
 var settings=host.rules().duplicate(true)
 settings.mode=active_mode
 # Multiplayer has no secondary deadline even if a local preset retains one.
 if host.in_room():settings.secondaryDeadline=0
 current_title.text=("Watch setup" if host.viewer() else "Current setup")+"  ·  "+host.MODES[active_mode]
 current_rule.text="Victory: "+host.setup_rule_summary(settings)
 current_description.text=host.mode_info(active_mode)
 if active_mode==host.DEATH_MATCH:current_description.text+=" The selected Victory rule still decides how the match ends."
 elif active_mode in host.OBJECTIVE_MODES.values():current_description.text+=" This mode fixes its own victory rule."
 for mode in cards:
  var selected=mode==active_mode
  var card=cards[mode]
  card.title.text=host.MODES[mode]+("  ·  Selected" if selected else "")
  card.note.text=host.mode_info(mode)
  card.panel.add_theme_stylebox_override("panel",surface(Color("253443") if selected else Color("14232f"),GOLD if selected else EDGE,8))

# Keep keyboard focus inside the read-only modal. These keys never reach the
# setup, chat field, lobby shortcuts or underlying match controls.
func key(e)->bool:
 if not e is InputEventKey or not e.pressed:return false
 match e.keycode:
  KEY_ESCAPE:host.close_mode_rules()
  KEY_TAB:close_button.grab_focus()
  KEY_PAGEUP:scroll.scroll_vertical=maxi(0,scroll.scroll_vertical-int(scroll.size.y*.8))
  KEY_PAGEDOWN:scroll.scroll_vertical+=int(scroll.size.y*.8)
  KEY_HOME:scroll.scroll_vertical=0
  KEY_END:scroll.scroll_vertical=int(scroll.get_v_scroll_bar().max_value)
  KEY_UP:scroll.scroll_vertical=maxi(0,scroll.scroll_vertical-32)
  KEY_DOWN:scroll.scroll_vertical+=32
  _:return false
 return true
