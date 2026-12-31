extends Control
## Editor-only preview/apply affordance. The parent supplies verified engine
## results; this UI never parses operations into executable actions or adopts
## a scenario itself.
signal preview_requested(operations:String,revision:int)
signal apply_requested(revision:int)
signal closed
const PreviewMap=preload("res://scenario_preview_image.gd")
const LIMIT=524288
const GOLD=Color("edc889")
const FADE=Color("a2b7bf")
const GOOD=Color("9cda98")
const WARN=Color("f1ae70")
var revision=0
var accepted=-1
var pending=-1
var base_hash=""
var version=1
var built=false
var panel:PanelContainer
var box:VBoxContainer
var hash_box:LineEdit
var operations:TextEdit
var notice:Label
var result_summary:Label
var image_view:TextureRect
var legend:Label
var preview_data={}
var base_preview={}
var preview_button:Button
var apply_button:Button
var example_button:Button
var load_button:Button
var close_button:Button
var copy_button:Button
var file_dialog:FileDialog
var updating=false
func _ready():
 build()
 resized.connect(arrange)
func label(parent,text,fs=14,color=FADE):
 var l=Label.new();l.text=text;l.add_theme_font_size_override("font_size",fs);l.add_theme_color_override("font_color",color);parent.add_child(l);return l
func action(parent,text,fn):
 var b=Button.new();b.text=text;b.custom_minimum_size.y=32;b.pressed.connect(fn);parent.add_child(b);return b
func build():
 if built:return
 built=true
 mouse_filter=Control.MOUSE_FILTER_STOP
 var shade=ColorRect.new();shade.color=Color(0.025,.05,.07,.91);add_child(shade);shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 panel=PanelContainer.new();add_child(panel)
 var skin=StyleBoxFlat.new();skin.bg_color=Color("122631");skin.border_color=Color("a4895d");skin.set_border_width_all(1);skin.set_corner_radius_all(10);skin.content_margin_top=14;skin.content_margin_bottom=14;skin.content_margin_left=16;skin.content_margin_right=16
 panel.add_theme_stylebox_override("panel",skin)
 box=VBoxContainer.new();box.add_theme_constant_override("separation",8);panel.add_child(box)
 var header=HBoxContainer.new();box.add_child(header)
 var title=label(header,"Apply an edit batch",25,GOLD);title.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 close_button=action(header,"Close",func():closed.emit())
 var intro=label(box,"Paste bounded declarative JSON from an assistant or your own tools. Preview checks the real playable map; Apply is one undoable edit. No scripts or automatic changes.",13);intro.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 var digest=HBoxContainer.new();box.add_child(digest);label(digest,"Current base",13,GOLD)
 hash_box=LineEdit.new();hash_box.editable=false;hash_box.size_flags_horizontal=Control.SIZE_EXPAND_FILL;digest.add_child(hash_box)
 copy_button=action(digest,"Copy SHA",func():DisplayServer.clipboard_set(base_hash))
 var split=HBoxContainer.new();split.size_flags_vertical=Control.SIZE_EXPAND_FILL;split.add_theme_constant_override("separation",12);box.add_child(split)
 var left=VBoxContainer.new();left.size_flags_horizontal=Control.SIZE_EXPAND_FILL;left.size_flags_stretch_ratio=1.4;split.add_child(left)
 var head=HBoxContainer.new();left.add_child(head);var json_title=label(head,"Operations (JSON array)",14,GOLD);json_title.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 example_button=action(head,"Example",func():replace_text('[\n  {"op":"set_metadata","changes":{"name":"My revised scenario"}}\n]'))
 load_button=action(head,"Load JSON…",func():file_dialog.popup_centered_ratio(.72))
 operations=TextEdit.new();operations.placeholder_text='[{"op":"set_metadata","changes":{"name":"New name"}}]';operations.wrap_mode=TextEdit.LINE_WRAPPING_NONE;operations.size_flags_vertical=Control.SIZE_EXPAND_FILL;operations.custom_minimum_size.y=135;left.add_child(operations);operations.text_changed.connect(changed)
 var right=VBoxContainer.new();right.size_flags_horizontal=Control.SIZE_EXPAND_FILL;split.add_child(right)
 label(right,"Authoritative result",14,GOLD)
 image_view=TextureRect.new();image_view.expand_mode=TextureRect.EXPAND_IGNORE_SIZE;image_view.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED;image_view.custom_minimum_size=Vector2(170,120);image_view.size_flags_vertical=Control.SIZE_EXPAND_FILL;image_view.texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST;right.add_child(image_view)
 legend=label(right,"Map: numbered rings = starts · dots = resources · square = site · small circle = unit · diamond = ready berth",11);legend.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;legend.custom_minimum_size.y=27
 legend.tooltip_text="Resource colors: food gold, timber brown, steel pale blue, oil tan. Owner colors mark starts/sites/units; cyan diamond marks a ready facility. Gold shows changes or removed locations on a comparable map."
 result_summary=label(right,"No result yet. The current draft is unchanged.",13);result_summary.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;result_summary.custom_minimum_size.y=64;result_summary.clip_text=false
 notice=label(box,"",13);notice.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;notice.custom_minimum_size.y=38;notice.max_lines_visible=2
 var footer=HBoxContainer.new();box.add_child(footer)
 preview_button=action(footer,"Preview and validate",request_preview);preview_button.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 apply_button=action(footer,"Apply validated edit",apply);apply_button.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 file_dialog=FileDialog.new();file_dialog.file_mode=FileDialog.FILE_MODE_OPEN_FILE;file_dialog.access=FileDialog.ACCESS_FILESYSTEM;file_dialog.add_filter("*.json","JSON operation file");add_child(file_dialog);file_dialog.file_selected.connect(read_file)
 arrange();changed()
func arrange():
 if not built or size.x<100 or size.y<100:return
 var fit=Vector2(minf(980.,size.x-32.),minf(640.,size.y-28.))
 panel.position=(size-fit)*.5;panel.size=fit
 settle_layout.call_deferred(fit)
func settle_layout(fit):
 await get_tree().process_frame
 if is_instance_valid(panel):panel.size=fit;panel.position=(size-fit)*.5
func setup(hash_value:String,format_version:int,prior:Dictionary={}):
 build();base_hash=hash_value;version=format_version;base_preview=prior
 hash_box.text="V%d  •  %s"%[version,base_hash]
 changed()
func replace_text(raw:String):
 if not operations.text.is_empty() and operations.text!=raw:
  # Replacing scratch data should be explicit; Example inserts at cursor
  # only in an empty scratchpad, while file selection is explicit.
  set_notice("Clear the scratchpad first to replace its contents.",WARN);return
 updating=true;operations.text=raw;updating=false;changed()
func read_file(path:String):
 var f=FileAccess.open(path,FileAccess.READ)
 if not f:set_notice("Could not open JSON file.",WARN);return
 if f.get_length()>LIMIT:f.close();set_notice("Operation JSON exceeds 512 KiB.",WARN);return
 var bytes=f.get_buffer(f.get_length());f.close()
 var raw=bytes.get_string_from_utf8()
 if raw.to_utf8_buffer()!=bytes:set_notice("Operation file is not valid UTF-8.",WARN);return
 replace_text(raw)
func set_notice(message:String,color=FADE):
 notice.text=message.left(500);notice.tooltip_text=message.left(2000);notice.add_theme_color_override("font_color",color)
func changed():
 if updating:return
 revision+=1;accepted=-1;pending=-1
 image_view.texture=null;preview_data={};result_summary.text="No result for this edit. The current draft is unchanged."
 legend.text="Rings: starts · dots: resources · squares: sites · circles: units · diamonds: ready berths"
 var bytes=operations.text.to_utf8_buffer().size()
 preview_button.disabled=bytes==0 or bytes>LIMIT
 apply_button.disabled=true
 set_notice("%s · %d / %d bytes"%["Ready to preview" if bytes>0 and bytes<=LIMIT else "Paste or load a JSON edit batch" if bytes==0 else "Operation JSON is too large",bytes,LIMIT],WARN if bytes>LIMIT else FADE)
func request_preview():
 if preview_button.disabled:return
 var raw=operations.text
 var parsed=JSON.new()
 # Preliminary syntax/size check only: send exact raw text to authoritative
 # parser so duplicate keys are never normalized away by Godot JSON.
 if raw.to_utf8_buffer().size()>LIMIT or parsed.parse(raw)!=OK or not parsed.data is Array or parsed.data.is_empty() or parsed.data.size()>256:
  set_notice("Enter a valid JSON array of 1–256 operations (512 KiB maximum).",WARN);return
 pending=revision;accepted=-1;apply_button.disabled=true;preview_button.disabled=true;image_view.texture=null;preview_data={}
 legend.text="Rings: starts · dots: resources · squares: sites · circles: units · diamonds: ready berths"
 set_notice("Validating the actual resulting scenario…");preview_requested.emit(raw,revision)
func show_result(local_revision:int,hash_value:String,result:Dictionary,raw:PackedByteArray,edge:int,count:int,packet:Dictionary={},palette:Array=[]):
 if local_revision!=revision or pending!=revision:return false
 if edge<1 or edge>512 or raw.size()!=edge*edge or hash_value.length()!=64:return false
 pending=-1;accepted=revision
 preview_data=PreviewMap.render(raw,edge,packet,result,palette,base_preview)
 if preview_data.is_empty():return false
 image_view.texture=ImageTexture.create_from_image(preview_data.image)
 legend.text="Rings: starts · dots: resources · squares: sites · circles: units · diamonds: ready berths"+("\nGold: %d changed terrain tiles, %d changed/removed marker locations."%[preview_data.terrainChanges,preview_data.markerChanges] if preview_data.compared else "\nNo comparable base raster; current result only.")
 if preview_data.has("surfaceChanges"):legend.text+="\n%d appearance tiles changed (visual only)."%int(preview_data.surfaceChanges)
 result_summary.text="%s • %d × %d tiles\n%d players · %d terrain runs · %d resource additions\n%d sites · %d units · %d berths\nNew SHA: %s"%[str(result.name).left(72),edge,edge,result.seats.size(),result.terrain.size(),result.resources.size(),result.get("sites",[]).size(),result.get("units",[]).size(),result.get("berths",[]).size(),hash_value.left(16)]
 preview_button.disabled=false;apply_button.disabled=false
 set_notice("%d operations validated against the actual world. Apply to replace the draft as one undoable step."%count,GOOD)
 return true
func reject(local_revision:int,error:String):
 if local_revision!=revision:return
 pending=-1;accepted=-1;image_view.texture=null;preview_data={};apply_button.disabled=true
 preview_button.disabled=operations.text.is_empty() or operations.text.to_utf8_buffer().size()>LIMIT
 legend.text="Rings: starts · dots: resources · squares: sites · circles: units · diamonds: ready berths"
 result_summary.text="No validated result. The current draft is unchanged."
 set_notice(error,WARN)
func apply():
 if accepted!=revision or apply_button.disabled:return
 apply_requested.emit(revision)
