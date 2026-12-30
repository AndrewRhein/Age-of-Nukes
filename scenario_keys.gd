extends Control
## Editor-only quick reference. This is static help for implemented controls,
## not another authoring operation or a route to the match service.
const GOLD=Color("edc889")
const LIGHT=Color("e4edea")
const FADE=Color("a2b7bf")
const FACE=preload("res://ui/OpenSans-Semibold.ttf")
const TITLE=preload("res://ui/LiberationSerif-Bold.ttf")
const SECTIONS=[
 ["Navigate the map",[
  ["Arrow keys","Pan the map; hold Shift for a faster step. Repeats are supported when no edit gesture or text/list field is active."],
  ["Wheel / + / −","Zoom around the pointer (wheel) or the map view center (+ / −)."],
  ["Home","Fit the entire map."],
  ["M / G","Toggle map overview / tile grid."],
  ["Right / middle drag","Pan with the mouse."],
 ]],
 ["Paint precisely",[
  ["1–7","Land, shallow water, deep water, food, timber, steel, erase edits (in that order)."],
  ["8–9","Oil reserve / remove generated resource, V2 and later."],
  ["[ / ]","Smaller / larger brush on Paint tab."],
  ["B / L / R / O","Freehand / straight line / filled rectangle / rectangle outline for shape-capable terrain brushes."],
  ["F","Toggle connected fill for a validated terrain brush."],
  ["Left drag","Paint the selected brush, or drag an exact shape and release to apply it."],
 ]],
 ["Draft and editor",[
  ["Ctrl+Z","Undo one whole brush gesture or setting change."],
  ["Ctrl+Y / Ctrl+Shift+Z","Redo one whole edit."],
  ["Ctrl+S","Save the exact current validated scenario locally."],
  ["Esc","Cancel the active shape, region, start or object placement; otherwise go back."],
  ["F11","Toggle fullscreen."],
  ["F1","Open or close this Keys guide."],
 ]]
]
var editor
var scrim=ColorRect.new()
var panel=Panel.new()
var stack=VBoxContainer.new()
var scroll=ScrollContainer.new()
var rows=VBoxContainer.new()
var close_button:Button

func _init(owner):
 editor=owner
 mouse_filter=Control.MOUSE_FILTER_STOP
 z_index=120
 add_child(scrim)
 scrim.color=Color("02080cc9")
 scrim.mouse_filter=Control.MOUSE_FILTER_STOP
 add_child(panel)
 panel.add_theme_stylebox_override("panel",editor.g.skin(Color("142732"),GOLD))
 panel.add_child(stack)
 stack.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 stack.offset_left=14.;stack.offset_top=14.;stack.offset_right=-14.;stack.offset_bottom=-14.
 stack.add_theme_constant_override("separation",7)
 var header=HBoxContainer.new()
 stack.add_child(header)
 var title=label("Scenario builder  ·  Keys",23,GOLD,TITLE)
 title.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 header.add_child(title)
 close_button=editor.make_button(header,"Close",editor.close_keys)
 close_button.focus_mode=Control.FOCUS_ALL
 close_button.custom_minimum_size=Vector2(88,32)
 var tip=label("Map controls are local. Draft edits keep their existing validation and undo rules.",13,FADE)
 stack.add_child(tip)
 stack.add_child(scroll)
 scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 scroll.vertical_scroll_mode=ScrollContainer.SCROLL_MODE_AUTO
 scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
 scroll.custom_minimum_size.y=110
 scroll.add_child(rows)
 rows.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 rows.add_theme_constant_override("separation",5)
 for section in SECTIONS:
  var group=label(section[0],17,GOLD,TITLE)
  group.custom_minimum_size.y=28
  rows.add_child(group)
  for entry in section[1]:
   var row=HBoxContainer.new()
   row.add_theme_constant_override("separation",12)
   rows.add_child(row)
   var name=label(entry[0],13,GOLD)
   name.custom_minimum_size.x=168
   row.add_child(name)
   var description=label(entry[1],13,LIGHT)
   description.size_flags_horizontal=Control.SIZE_EXPAND_FILL
   row.add_child(description)

func label(text:String,n:int,color:Color,font=FACE)->Label:
 var l=Label.new()
 l.text=text
 l.add_theme_font_override("font",font)
 l.add_theme_font_size_override("font_size",n)
 l.add_theme_color_override("font_color",color)
 l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 l.vertical_alignment=VERTICAL_ALIGNMENT_TOP
 l.mouse_filter=Control.MOUSE_FILTER_IGNORE
 return l

func arrange(view:Vector2):
 size=view
 scrim.size=size
 panel.size=Vector2(minf(720.,size.x-40.),minf(530.,size.y-40.))
 panel.position=(size-panel.size)*.5

func key(e):
 if not e is InputEventKey or not e.pressed:return
 if e.keycode in [KEY_ESCAPE,KEY_F1] and not e.echo:
  editor.close_keys()
 elif e.keycode==KEY_TAB:close_button.grab_focus()
 elif e.keycode==KEY_UP:scroll.scroll_vertical=maxi(0,scroll.scroll_vertical-30)
 elif e.keycode==KEY_DOWN:scroll.scroll_vertical+=30
 elif e.keycode==KEY_PAGEUP:scroll.scroll_vertical=maxi(0,scroll.scroll_vertical-int(scroll.size.y*.8))
 elif e.keycode==KEY_PAGEDOWN:scroll.scroll_vertical+=int(scroll.size.y*.8)
 elif e.keycode==KEY_HOME:scroll.scroll_vertical=0
 elif e.keycode==KEY_END:scroll.scroll_vertical=int(scroll.get_v_scroll_bar().max_value)
