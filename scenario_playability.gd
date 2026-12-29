extends Control
## Explicit read-only advisory report. Parent owns lint request, canonical
## revision and actual camera. No document, file or match commands.
signal refresh_requested
signal focus_requested(seat:int,tile:Vector2i)

const GOODS=["Food","Timber","Steel"]
const AMBER=Color("#f6c97b")
const BLUE=Color("#9bcee5")
const GREEN=Color("#99d6ae")
const RED=Color("#ff9d9d")
var frame:VBoxContainer
var status:Label
var refresh_button:Button
var tabs:TabBar
var filter:OptionButton
var scroll:ScrollContainer
var body:VBoxContainer
var report:Dictionary={}
var context:Dictionary={}
var current=false
var generation=0
var built=false

func _ready():
 _build()

func setup(next_report:Dictionary,next_context:Dictionary={}):
 _build()
 if report==next_report and context==next_context:return
 report=next_report.duplicate(true);context=next_context.duplicate(true)
 _rebuild()

func _build():
 if built:return
 built=true
 custom_minimum_size=Vector2(240,0)
 frame=VBoxContainer.new();add_child(frame)
 frame.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 frame.add_theme_constant_override("separation",6)
 var top=HBoxContainer.new();frame.add_child(top)
 var title=_label(top,"Playability Check",16)
 title.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 refresh_button=_button(top,"Refresh",func():if not refresh_button.disabled:refresh_requested.emit())
 refresh_button.tooltip_text="Run the check against the exact current draft. Never changes the scenario."
 status=_label(frame,"",12)
 tabs=TabBar.new();tabs.add_theme_font_size_override("font_size",13)
 tabs.add_tab("Findings");tabs.add_tab("Seats");frame.add_child(tabs)
 tabs.tab_changed.connect(func(_i):_rebuild())
 filter=OptionButton.new();filter.fit_to_longest_item=false;filter.clip_text=true
 filter.add_theme_font_size_override("font_size",12)
 for name in ["All findings","Warnings only","Information only"]:filter.add_item(name)
 frame.add_child(filter);filter.item_selected.connect(func(_i):_rebuild())
 scroll=ScrollContainer.new();scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
 scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED;frame.add_child(scroll)
 body=VBoxContainer.new();body.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 body.add_theme_constant_override("separation",8);scroll.add_child(body)
 _rebuild()

func _label(parent:Control,value:String,fs:int=12,color:Color=Color.WHITE)->Label:
 var lab=Label.new();lab.text=value;lab.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 lab.add_theme_font_size_override("font_size",fs);lab.add_theme_color_override("font_color",color)
 parent.add_child(lab);return lab

func _button(parent:Control,title:String,action:Callable)->Button:
 var node=Button.new();node.text=title;node.add_theme_font_size_override("font_size",12)
 node.pressed.connect(action);parent.add_child(node);return node

func _clear_body():
 for child in body.get_children():
  body.remove_child(child);child.queue_free()

func _sha(value:Variant)->bool:
 if not value is String or value.length()!=64:return false
 for ch in value:
  if not "0123456789abcdef".contains(ch):return false
 return true

func _array(value:Variant)->Array:
 return value if value is Array else []

func _dict(value:Variant)->Dictionary:
 return value if value is Dictionary else {}

func _integer(value:Variant)->bool:
 return (value is int or value is float) and is_finite(float(value)) and float(value)==floor(float(value))

func _seat(value:Variant)->int:
 return int(value) if _integer(value) and value>=0 and value<12 else -1

func _point(value:Variant)->Vector2i:
 var size_value=context.get("map_size",0)
 if not _integer(size_value) or size_value<=0 or not value is Array or value.size()!=2:return Vector2i(-1,-1)
 if not _integer(value[0]) or not _integer(value[1]):return Vector2i(-1,-1)
 if value[0]<0 or value[1]<0 or value[0]>=size_value or value[1]>=size_value:return Vector2i(-1,-1)
 return Vector2i(int(value[0]),int(value[1]))

func _seat_name(index:int)->String:
 var names=_array(context.get("seat_names",[]))
 if index>=0 and index<names.size() and names[index] is String and not names[index].is_empty():
  return "Seat %d · %s"%[index+1,names[index]]
 return "Seat %d"%(index+1)

func _row_for(index:int)->Dictionary:
 for item in _array(report.get("seats")):
  if item is Dictionary and _seat(item.get("seat"))==index:return item
 return {}

func _locate(parent:Control,index:int,at:Vector2i,caption:String="Locate"):
 if index<0 or at.x<0:return
 # A removed card can still receive a queued pressed signal; its original
 # revision may no longer be current, even if the new report is valid.
 var epoch=generation
 var node=_button(parent,caption,func():
  if generation==epoch and current and not context.get("pending",false):focus_requested.emit(index,at))
 node.tooltip_text="Focus %s at tile (%d, %d); does not modify the map."%[_seat_name(index),at.x,at.y]

func _rebuild():
 if not built:return
 generation+=1
 _clear_body()
 var pending=context.get("pending",false)==true
 var error=str(context.get("error",""))
 var rev=context.get("current_hash","")
 current=not pending and error.is_empty() and _sha(rev) and rev==context.get("report_hash") and report.get("version")==1 and report.get("issues") is Array and report.get("seats") is Array
 refresh_button.disabled=pending
 tabs.visible=current
 filter.visible=current and tabs.current_tab==0
 if pending:
  status.text="Checking the current draft…";status.add_theme_color_override("font_color",BLUE)
  _label(body,"The previous report and its map links are withheld until this request completes.")
  return
 if not error.is_empty():
  var strict=context.get("strict_error",false)==true
  status.text="Strict validation failed" if strict else "Check unavailable"
  status.add_theme_color_override("font_color",RED)
  _label(body,error)
  _label(body,"Fix the existing validation error and refresh. No advisory report was produced." if strict else "Refresh to try again. No advisory report is available.")
  return
 if not current:
  status.text="Check this draft" if report.is_empty() else "Draft has changed · check again"
  status.add_theme_color_override("font_color",BLUE)
  _label(body,"Refresh for a report on the real opening map and economy. The checker does not edit your draft.")
  _label(body,"Warnings are optional advice. Only ordinary strict validation blocks play or hosting.",12,AMBER)
  return
 var warnings:Array=[]
 var info:Array=[]
 for issue in report.issues:
  if not issue is Dictionary:continue
  match issue.get("severity"):
   "warning":warnings.append(issue)
   "info":info.append(issue)
 status.text="%d warnings · %d info"%[warnings.size(),info.size()]
 status.add_theme_color_override("font_color",AMBER if not warnings.is_empty() else GREEN)
 status.tooltip_text="Exact current draft: "+rev
 _label(body,"Valid opening · advisory only. This report never blocks play or hosting.",12,GREEN)
 if tabs.current_tab==1:
  _seat_pages()
  return
 if filter.selected!=2:
  if not warnings.is_empty():_issue_group("Warnings",AMBER,warnings)
  elif filter.selected==1:_label(body,"No warnings.",13,GREEN)
 if filter.selected!=1:
  if not info.is_empty():_issue_group("Information",BLUE,info)
  elif filter.selected==2:_label(body,"No informational findings.",13,GREEN)
 if warnings.is_empty() and info.is_empty() and filter.selected==0:
  _label(body,"No findings. This is an opening-state check, not a guarantee of future balance.",13,GREEN)

func _issue_group(title:String,color:Color,issues:Array):
 _label(body,"%s (%d)"%[title,issues.size()],14,color)
 for issue in issues:
  var panel=VBoxContainer.new();panel.size_flags_horizontal=Control.SIZE_EXPAND_FILL
  panel.add_theme_constant_override("separation",4);body.add_child(panel)
  var index=_seat(issue.get("seat"))
  var at=_point(issue.get("tile"))
  var heading=str(issue.get("code","Finding")).replace("-"," ").capitalize()
  _label(panel,heading,13,color)
  if index>=0:
   var location=_seat_name(index)
   if at.x>=0:location+=" · (%d, %d)"%[at.x,at.y]
   _label(panel,location,12)
   _locate(panel,index,at)
  else:_label(panel,"Scenario-wide",12)
  _label(panel,str(issue.get("message","")))
  var suggestion=str(issue.get("suggestion",""))
  if not suggestion.is_empty():_label(panel,"Suggestion: "+suggestion,12,BLUE)
  var objective_ids=_array(issue.get("objectives"))
  if not objective_ids.is_empty():
   var ids=PackedStringArray()
   for id in objective_ids:ids.append(str(id))
   _label(panel,"Affected objectives: "+", ".join(ids))
  var details=_dict(issue.get("details"))
  for group in _array(details.get("groups")):
   if not group is Dictionary:continue
   _label(panel,"Land area %d · %s tiles"%[int(group.get("id",0))+1,str(group.get("tiles","—"))],12)
   for seat_index in _array(group.get("seats")):
    var si=_seat(seat_index)
    var point=_point(_row_for(si).get("tile"))
    _locate(panel,si,point,"Locate Seat %d"%(si+1))
  panel.add_child(HSeparator.new())

func _seat_pages():
 _label(body,"Actual starts · measured opening state",14,BLUE)
 _label(body,"%s alliances · %d land/bridge areas"%[str(report.get("allianceCount","—")),_array(report.get("landGroups")).size()])
 for row in _array(report.get("seats")):
  if not row is Dictionary:continue
  var index=_seat(row.get("seat"))
  if index<0:continue
  var at=_point(row.get("tile"))
  _label(body,_seat_name(index),14,BLUE)
  if at.x>=0:_label(body,"Start tile (%d, %d)"%[at.x,at.y])
  _locate(body,index,at,"Locate start")
  _label(body,"Workers: %s · no current HQ route: %s"%[str(row.get("workerCount","—")),str(row.get("workersWithoutHQRoute","—"))])
  var pop=_dict(row.get("population"))
  _label(body,"Population %s + %s queued / %s · %s free"%[str(pop.get("used","—")),str(pop.get("pending","—")),str(pop.get("capacity","—")),str(pop.get("free","—"))])
  _label(body,"Worker can queue now: "+("Yes" if pop.get("workerCanQueue")==true else "No"),12,GREEN if pop.get("workerCanQueue")==true else AMBER)
  for short in _array(pop.get("workerMissingStock")):
   if short is Dictionary:_label(body,"Missing %s: %s"%[str(short.get("resource","")),str(short.get("amount",""))],12,AMBER)
  var near=_dict(row.get("nearby"))
  var stock=_array(near.get("stock"))
  var nearest=_array(near.get("nearest"))
  if stock.size()==3:
   _label(body,"Reachable finite resources (24 tiles)",12)
   for k in 3:
    var distance="—"
    if nearest.size()==3 and nearest[k]!=null:distance=str(nearest[k])+" tiles"
    _label(body,"%s: %s · nearest %s"%[GOODS[k],str(stock[k]),distance])
  _label(body,"Own reachable fields: %s · starting oil: %s"%[str(near.get("fields","—")),str(near.get("oilStock","—"))])
  body.add_child(HSeparator.new())
 _label(body,"Land areas ignore removable obstacles; worker routes and deposits reflect the current opening only. Not a forecast of later access.",12,BLUE)
