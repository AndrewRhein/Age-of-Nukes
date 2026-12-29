extends Control
const PreviewMap=preload("res://scenario_preview_image.gd")
const Parameters=preload("res://scenario_template_parameters.gd")
## Read-only scenario quick-start catalog. The parent validates the exact
## selected template with the actual match service before it may replace a
## draft. This modal never changes profile or scenario bytes.
signal preview_requested(id:String,revision:int)
signal options_requested(id:String,revision:int)
signal configured_preview_requested(id:String,revision:int,parameters:Dictionary)
signal use_requested(id:String,revision:int)
signal closed
const GOLD=Color("edc889")
const FADE=Color("a2b7bf")
const GOOD=Color("9cda98")
const WARN=Color("f1ae70")
var built=false
var panel:PanelContainer
var list:ItemList
var search:LineEdit
var summary:Label
var notice:Label
var details:RichTextLabel
var image_view:TextureRect
var legend:Label
var preview_data={}
var use_button:Button
var verify_button:Button
var close_button:Button
var catalog=[]
var visible_rows=[]
var choice=""
var revision=0
var pending=-1
var accepted=-1
var settings_mode=false
var settings_button:Button
var parameter_panel:VBoxContainer
var options_waiting=false
func _ready():build();resized.connect(arrange)
func label(parent,text,fs=14,color=FADE):
 var l=Label.new();l.text=text;l.add_theme_font_size_override("font_size",fs);l.add_theme_color_override("font_color",color);parent.add_child(l);return l
func button(parent,text,fn):
 var b=Button.new();b.text=text;b.custom_minimum_size.y=32;b.pressed.connect(fn);parent.add_child(b);return b
func build():
 if built:return
 built=true
 mouse_filter=Control.MOUSE_FILTER_STOP
 var shade=ColorRect.new();shade.color=Color(.025,.05,.07,.91);add_child(shade);shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 panel=PanelContainer.new();add_child(panel)
 var skin=StyleBoxFlat.new();skin.bg_color=Color("122631");skin.border_color=Color("a4895d");skin.set_border_width_all(1);skin.set_corner_radius_all(10);skin.content_margin_left=16;skin.content_margin_right=16;skin.content_margin_top=14;skin.content_margin_bottom=14
 panel.add_theme_stylebox_override("panel",skin)
 var box=VBoxContainer.new();panel.add_child(box);box.add_theme_constant_override("separation",8)
 var header=HBoxContainer.new();box.add_child(header)
 var t=label(header,"Quick-start scenarios",25,GOLD);t.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 close_button=button(header,"Close",func():closed.emit())
 var intro=label(box,"Start from a ready-to-edit original scenario. Preview the real map and fairness report before replacing the current draft.",13);intro.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 var split=HBoxContainer.new();split.size_flags_vertical=Control.SIZE_EXPAND_FILL;split.add_theme_constant_override("separation",12);box.add_child(split)
 var left=VBoxContainer.new();left.size_flags_horizontal=Control.SIZE_EXPAND_FILL;left.size_flags_stretch_ratio=1.1;split.add_child(left)
 search=LineEdit.new();search.placeholder_text="Search templates by name, map or category…";search.clear_button_enabled=true;left.add_child(search);search.text_changed.connect(func(_t):filter())
 list=ItemList.new();list.size_flags_vertical=Control.SIZE_EXPAND_FILL;list.custom_minimum_size.y=180;list.add_theme_font_size_override("font_size",15);left.add_child(list);list.item_selected.connect(select_item);list.item_activated.connect(func(_i):request_preview())
 settings_button=button(left,"Customize template…",toggle_parameters);settings_button.disabled=true
 parameter_panel=Parameters.new();left.add_child(parameter_panel);parameter_panel.hide();parameter_panel.changed.connect(parameters_changed)
 var right=VBoxContainer.new();right.size_flags_horizontal=Control.SIZE_EXPAND_FILL;right.size_flags_stretch_ratio=1.25;split.add_child(right)
 summary=label(right,"Select a template",16,GOLD);summary.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 image_view=TextureRect.new();image_view.custom_minimum_size.y=150;image_view.size_flags_vertical=Control.SIZE_EXPAND_FILL;image_view.expand_mode=TextureRect.EXPAND_IGNORE_SIZE;image_view.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED;image_view.texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST;right.add_child(image_view)
 legend=label(right,"Rings: starts · dots: resources · squares: sites · circles: units · diamonds: ready berths",11);legend.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;legend.custom_minimum_size.y=27
 legend.tooltip_text="Numbered starts and owner-colored authored sites/units, actual resource deposits and cyan ready-facility diamonds. Food gold, timber brown, steel pale blue and oil tan."
 details=RichTextLabel.new();details.bbcode_enabled=false;details.custom_minimum_size.y=110;details.scroll_active=true;details.add_theme_font_size_override("normal_font_size",13);right.add_child(details)
 notice=label(box,"Loading template catalog…",13);notice.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;notice.custom_minimum_size.y=36;notice.max_lines_visible=2
 var footer=HBoxContainer.new();box.add_child(footer)
 verify_button=button(footer,"Preview selected template",request_preview);verify_button.size_flags_horizontal=Control.SIZE_EXPAND_FILL;verify_button.disabled=true
 use_button=button(footer,"Use this template",use);use_button.size_flags_horizontal=Control.SIZE_EXPAND_FILL;use_button.disabled=true
 arrange()
func arrange():
 if not built or size.x<100 or size.y<100:return
 var fit=Vector2(minf(size.x-32.,980.),minf(size.y-28.,640.));panel.position=(size-fit)*.5;panel.size=fit
func set_notice(message,color=FADE):
 notice.text=str(message).left(360);notice.tooltip_text=str(message).left(1000);notice.add_theme_color_override("font_color",color)
func setup(rows:Array):
 build();catalog=[]
 var ids={}
 for row in rows:
  if not row is Dictionary or not row.get("id") is String or row.id.is_empty() or row.id in ids or not row.get("name") is String or not row.get("description") is String or not row.get("category") is String:continue
  ids[row.id]=true;catalog.append(row.duplicate(true))
  if catalog.size()>=64:break
 set_notice("%d actual built-in templates available."%catalog.size() if not catalog.is_empty() else "No templates available.")
 filter()
func filter():
 close_parameters(false)
 visible_rows=[];list.clear();choice="";revision+=1;accepted=-1;pending=-1;image_view.texture=null;preview_data={}
 var words=search.text.to_lower().strip_edges().split(" ",false)
 for row in catalog:
  var hay=(row.name+" "+row.category+" "+str(row.get("map",""))).to_lower()
  if not Array(words).all(func(v):return v in hay):continue
  visible_rows.append(row);list.add_item("%s · V%d"%[row.name.left(64),int(row.get("version",1))])
  list.set_item_tooltip(list.item_count-1,row.description.left(360))
 summary.text="Select a template";details.text="Select a catalog entry, then request an actual preview."
 verify_button.disabled=true;use_button.disabled=true;settings_button.disabled=true
func select_item(i):
 if i<0 or i>=visible_rows.size():return
 close_parameters(false)
 revision+=1;pending=-1;accepted=-1;choice=visible_rows[i].id;image_view.texture=null;preview_data={}
 var row=visible_rows[i]
 summary.text=row.name.left(72)
 details.text="%s\n\n%s · %s · %s\nFormat V%d · %d seats (%d human)\n%s"%[row.description.left(380),str(row.category),str(row.get("map","")).replace("-"," ").capitalize(),str(row.get("size","")).capitalize(),int(row.get("version",1)),int(row.get("seatCount",0)),int(row.get("humanCount",0)),str(row.get("opening","standard")).capitalize()+" opening"]
 verify_button.disabled=false;use_button.disabled=true;settings_button.disabled=false
 set_notice("Request actual terrain and validation before using this template.")
func invalidate_preview():
 revision+=1;pending=-1;accepted=-1;image_view.texture=null;preview_data={};use_button.disabled=true
 details.text="Preview required. No current validated map or exact file hash."
func toggle_parameters():
 if choice.is_empty():return
 if settings_mode:close_parameters();return
 settings_mode=true;options_waiting=true;invalidate_preview()
 search.hide();list.hide();parameter_panel.show();parameter_panel.waiting()
 settings_button.text="Back to catalog / original defaults"
 verify_button.text="Preview selected settings";verify_button.disabled=true
 set_notice("Loading actual adjustable settings for this starter…")
 options_requested.emit(choice,revision)
func close_parameters(reset_preview=true):
 if not settings_mode:return
 settings_mode=false;options_waiting=false
 parameter_panel.hide();search.show();list.show()
 settings_button.text="Customize template…"
 verify_button.text="Preview selected template"
 if reset_preview:
  invalidate_preview();verify_button.disabled=choice.is_empty();set_notice("Original default settings selected. Preview again.")
func show_options(id:String,local_revision:int,packet:Dictionary)->bool:
 if not settings_mode or not options_waiting or choice!=id or revision!=local_revision:return false
 options_waiting=false
 if not parameter_panel.setup(packet):
  parameter_panel.reject("Invalid settings response.");verify_button.disabled=true;return false
 verify_button.disabled=not parameter_panel.valid() and parameter_panel.configurable
 verify_button.text="Preview selected settings" if parameter_panel.configurable else "Preview original template"
 set_notice("Adjust the visible settings, then Preview." if parameter_panel.configurable else "Fixed curated starter. Preview its original document.")
 return true
func reject_options(id:String,local_revision:int,error:String):
 if not settings_mode or choice!=id or revision!=local_revision:return
 options_waiting=false;parameter_panel.reject(error);verify_button.disabled=true;set_notice(error,WARN)
func parameters_changed():
 if not settings_mode:return
 invalidate_preview();verify_button.disabled=not parameter_panel.valid()
 set_notice("Settings changed. Preview the actual new map before using it.")
func request_preview():
 if verify_button.disabled or choice.is_empty() or (settings_mode and parameter_panel.configurable and not parameter_panel.valid()):return
 pending=revision;accepted=-1;verify_button.disabled=true;use_button.disabled=true;image_view.texture=null;preview_data={}
 set_notice("Generating the real scenario preview…")
 if settings_mode and parameter_panel.configurable:
  if not parameter_panel.valid():return
  configured_preview_requested.emit(choice,revision,parameter_panel.parameters())
 else:preview_requested.emit(choice,revision)
func show_result(id:String,local_revision:int,hash_value:String,result:Dictionary,raw:PackedByteArray,edge:int,fairness:Dictionary,packet:Dictionary={},palette:Array=[]):
 if id!=choice or local_revision!=revision or pending!=revision or edge<1 or edge>512 or raw.size()!=edge*edge:return false
 pending=-1;accepted=revision
 preview_data=PreviewMap.render(raw,edge,packet,result,palette)
 if preview_data.is_empty():return false
 image_view.texture=ImageTexture.create_from_image(preview_data.image)
 var warnings=fairness.get("warnings",[])
 var report="Fairness: not evaluated for this format." if fairness.is_empty() else "Fairness: no reported issues." if warnings.is_empty() else "Fairness warnings:\n"+ "\n".join(warnings).left(600)
 details.text="%d × %d tiles · %d players · V%d\n%s\nExact SHA: %s"%[edge,edge,result.seats.size(),int(result.version),report,hash_value.left(16)]
 if settings_mode and parameter_panel.configurable:details.text+="\nConfigured: "+", ".join(parameter_panel.parameters().keys().map(func(k):return str(k)+"="+str(parameter_panel.parameters()[k])))
 verify_button.disabled=false;use_button.disabled=false
 set_notice("Actual preview validated. Use this template to replace the draft.",GOOD)
 return true
func reject(id:String,local_revision:int,error:String):
 if choice!=id or revision!=local_revision:return
 pending=-1;accepted=-1;verify_button.disabled=false;use_button.disabled=true;image_view.texture=null;preview_data={}
 set_notice(error,WARN)
func use():
 if use_button.disabled or accepted!=revision or choice.is_empty():return
 use_requested.emit(choice,revision)
