extends VBoxContainer
## Read-only server-described template choices. The scenario owner applies only
## the separately validated canonical result; this form never edits a draft.
signal changed
const GOLD=Color("edc889")
const FADE=Color("a2b7bf")
const WARN=Color("f1ae70")
const KEYS=["map","size","seatCount","humanCount","seed","layout","resourceStock","startWorkers"]
const CHOICES=["map","size","layout","resourceStock","startWorkers"]
var fields:Array=[]
var defaults:Dictionary={}
var values:Dictionary={}
var controls:Dictionary={}
var configurable=false
var ready_descriptor=false
var human_explicit=false
var form:VBoxContainer
var scroll:ScrollContainer
var notice:Label
var reset_button:Button
var status:Label
func _ready():
 size_flags_vertical=Control.SIZE_EXPAND_FILL
 notice=Label.new();notice.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;notice.add_theme_font_size_override("font_size",13);add_child(notice)
 scroll=ScrollContainer.new();scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED;scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL;scroll.custom_minimum_size.y=120;add_child(scroll)
 form=VBoxContainer.new();form.size_flags_horizontal=Control.SIZE_EXPAND_FILL;form.add_theme_constant_override("separation",7);scroll.add_child(form)
 status=Label.new();status.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;status.add_theme_font_size_override("font_size",12);add_child(status)
 reset_button=Button.new();reset_button.text="Reset to original defaults";reset_button.custom_minimum_size.y=30;reset_button.pressed.connect(reset);add_child(reset_button)
 waiting()
func whole(v,lo:int,hi:int)->bool:
 return (v is int or v is float) and is_finite(v) and v==floor(v) and v>=lo and v<=hi
func same(a,b)->bool:
 return (a is String and b is String and a==b) or ((a is int or a is float) and (b is int or b is float) and a==b)
func contains_value(list:Array,value)->bool:
 return list.any(func(v):return same(v,value))
func clear_form():
 for child in form.get_children():form.remove_child(child);child.queue_free()
 controls.clear();fields.clear();defaults.clear();values.clear();human_explicit=false;ready_descriptor=false;configurable=false
func waiting():
 clear_form();notice.text="Loading available settings…";status.text="";reset_button.disabled=true
func reject(message:String):
 clear_form();notice.text=message.left(250);status.text="Return to the catalog to retry or use the original defaults.";reset_button.disabled=true
func setup(packet:Dictionary)->bool:
 clear_form()
 if not packet.get("configurable") is bool or not packet.get("fields") is Array or not packet.get("defaults") is Dictionary or not packet.get("note") is String:return false
 var rows=packet.fields
 if rows.size()>8 or packet.defaults.size()!=rows.size():return false
 if not packet.configurable:
  if not rows.is_empty():return false
  ready_descriptor=true;notice.text=packet.note.left(220);status.text="This curated starter has fixed settings. Its original document remains editable after Use.";reset_button.disabled=true;return true
 if rows.is_empty():return false
 var seen={}
 for f in rows:
  if not f is Dictionary or not f.get("key") is String or not f.key in KEYS or seen.has(f.key) or not f.get("label") is String or not f.get("kind") is String or not packet.defaults.has(f.key):return false
  var def=packet.defaults[f.key]
  if f.get("kind")=="choice" and f.key in CHOICES:
   if not f.get("values") is Array or f.values.is_empty() or f.values.size()>16:return false
   for v in f.values:
    if f.key=="startWorkers":
     if not whole(v,0,12):return false
    elif not v is String or v.is_empty() or v.length()>40:return false
   if not contains_value(f.values,def):return false
  elif f.get("kind")=="integer" and f.key in ["seatCount","humanCount","seed"]:
   var bound=2147483646 if f.key=="seed" else 12
   if not whole(f.get("min"),0,bound) or not whole(f.get("max"),0,bound) or f.min>f.max or not whole(def,int(f.min),int(f.max)):return false
   if f.key=="humanCount" and f.get("maxFrom")!="seatCount":return false
  else:return false
  seen[f.key]=true
 if not seen.has("seatCount") or not seen.has("humanCount") or not seen.has("seed") or not seen.has("size"):return false
 if packet.defaults.humanCount>packet.defaults.seatCount:return false
 defaults=packet.defaults.duplicate(true);fields=rows.duplicate(true);values=defaults.duplicate(true)
 configurable=true;ready_descriptor=true;notice.text=packet.note.left(220);reset_button.disabled=false
 for f in fields:build_field(f)
 update_status();return true
func build_field(f:Dictionary):
 var row=HBoxContainer.new();form.add_child(row)
 var l=Label.new();l.text=f.label.left(48);l.size_flags_horizontal=Control.SIZE_EXPAND_FILL;l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;l.custom_minimum_size.x=104;l.add_theme_font_size_override("font_size",13);row.add_child(l)
 var key:String=f.key
 if f.kind=="choice":
  var o=OptionButton.new();o.name="Template_"+key;o.size_flags_horizontal=Control.SIZE_EXPAND_FILL;o.custom_minimum_size.x=140;o.fit_to_longest_item=false;row.add_child(o)
  for v in f.values:
   var typed=int(v) if key=="startWorkers" else v
   o.add_item(str(typed).replace("-"," ").capitalize());o.set_item_metadata(o.item_count-1,typed)
   if same(typed,defaults[key]):o.select(o.item_count-1)
  o.item_selected.connect(func(i):set_value(key,o.get_item_metadata(i)))
  controls[key]=o
 else:
  var spin=SpinBox.new();spin.name="Template_"+key;spin.size_flags_horizontal=Control.SIZE_EXPAND_FILL;spin.custom_minimum_size.x=140;spin.min_value=f.min;spin.max_value=f.max;spin.step=1;spin.allow_greater=false;spin.allow_lesser=false;spin.value=defaults[key];row.add_child(spin);spin.value_changed.connect(func(v):set_value(key,int(v)));controls[key]=spin
  if key=="seed":spin.tooltip_text="A whole-number repeatable seed. 0 is explicit, not random."
  if key=="humanCount":spin.tooltip_text="Seats after the human slots use ordinary AI. At least two human slots are required to host online."
func set_value(key:String,value):
 if not ready_descriptor or not configurable or not values.has(key) or same(values[key],value):return
 values[key]=value
 if key=="humanCount":human_explicit=true
 if key=="seatCount" and not human_explicit:
  values.humanCount=int(value)
  controls.humanCount.set_block_signals(true);controls.humanCount.value=int(value);controls.humanCount.set_block_signals(false)
 update_status();changed.emit()
func reset():
 if not configurable:return
 values=defaults.duplicate(true);human_explicit=false
 for key in controls:
  var node=controls[key];node.set_block_signals(true)
  if node is SpinBox:node.value=values[key]
  else:
   for i in node.item_count:
    if same(node.get_item_metadata(i),values[key]):node.select(i);break
  node.set_block_signals(false)
 update_status();changed.emit()
func valid()->bool:
 return ready_descriptor and configurable and int(values.humanCount)<=int(values.seatCount)
func parameters()->Dictionary:
 if not valid():return {}
 var out={}
 for key in values:out[key]=int(values[key]) if values[key] is float or values[key] is int else values[key]
 return out
func update_status():
 var count=int(values.get("seatCount",0));var people=int(values.get("humanCount",0))
 if people>count:
  status.text="Human slots cannot exceed seats. Choose a valid human count.";status.add_theme_color_override("font_color",WARN)
 else:
  status.text="%d human · %d AI  |  %s"%[people,count-people,"Local only until at least 2 human slots." if people==1 else "Human-slot hosting requirement met."];status.add_theme_color_override("font_color",FADE)
