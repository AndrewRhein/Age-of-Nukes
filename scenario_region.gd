extends VBoxContainer
## Native region-copy authoring intent. The parent draws selection guides and
## validates the exact declarative transaction using the match service.
signal pick_requested(mode:String)
signal changed
signal preview_requested(operation:Dictionary,revision:int)
signal apply_requested(revision:int)
signal repeat_requested(revision:int)
const PreviewMap=preload("res://scenario_preview_image.gd")
const TRANSFORMS=["copy","mirror-x","mirror-y","rotate-180","rotate-90","rotate-270"]
const LAYERS=["terrain","resources","civilian-sites","civilian-units","surfaces"]
const GOLD=Color("edc889")
const FADE=Color("a2b7bf")
const WARN=Color("f1ae70")
const GOOD=Color("9cda98")
var built=false
var updating=false
var context={}
var source=Rect2i(0,0,1,1)
var target=Vector2i.ZERO
var has_source=false
var has_target=false
var transform="copy"
var terrain_mode="overlay"
var layers={"terrain":true,"resources":false,"civilian-sites":false,"civilian-units":false,"surfaces":false}
var seat_map={}
var revision=0
var pending=-1
var accepted=-1
var accepted_hash=""
var source_fields=[]
var target_fields=[]
var source_button:Button
var target_button:Button
var transform_picker:OptionButton
var terrain_picker:OptionButton
var layer_buttons={}
var remap_rows:VBoxContainer
var remap_pickers={}
var count_label:Label
var notice:Label
var preview_button:Button
var apply_button:Button
var repeat_button:Button
var image_view:TextureRect
var preview_legend:Label
var preview_data={}
func _ready():build()
func label(parent,text,fs=13,color=FADE):
 var l=Label.new();l.text=text;l.add_theme_font_size_override("font_size",fs);l.add_theme_color_override("font_color",color);l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;parent.add_child(l);return l
func row(parent):
 var h=HBoxContainer.new();h.add_theme_constant_override("separation",5);parent.add_child(h);return h
func button(parent,text,fn):
 var b=Button.new();b.text=text;b.custom_minimum_size.y=31;b.size_flags_horizontal=Control.SIZE_EXPAND_FILL;b.pressed.connect(fn);parent.add_child(b);return b
func spin(parent,caption,index,arr,fn):
 var box=VBoxContainer.new();box.size_flags_horizontal=Control.SIZE_EXPAND_FILL;parent.add_child(box)
 label(box,caption,11,GOLD)
 var s=SpinBox.new();s.min_value=1 if index>=2 and arr==source_fields else 0;s.max_value=512;s.step=1;s.allow_greater=false;s.allow_lesser=false;s.custom_minimum_size.x=92
 box.add_child(s);arr.append(s);s.value_changed.connect(func(_v):if not updating:fn.call());return s
func build():
 if built:return
 built=true;add_theme_constant_override("separation",6);size_flags_horizontal=Control.SIZE_EXPAND_FILL
 label(self,"Region copy & transform",18,GOLD)
 label(self,"Drag a rectangle, choose layers, then click its destination. Only authored map/civilian edits copy; generated terrain, starts, roster groups, ready berths and triggers stay untouched.")
 source_button=button(self,"1 · Pick source rectangle",func():pick_requested.emit("source"))
 var a=row(self);spin(a,"Source X",0,source_fields,edit_source);spin(a,"Source Y",1,source_fields,edit_source)
 var b=row(self);spin(b,"Width",2,source_fields,edit_source);spin(b,"Height",3,source_fields,edit_source)
 target_button=button(self,"2 · Pick destination anchor",func():pick_requested.emit("destination"))
 var c=row(self);spin(c,"Target X",0,target_fields,edit_target);spin(c,"Target Y",1,target_fields,edit_target)
 label(self,"3 · Transform",14,GOLD)
 transform_picker=OptionButton.new();transform_picker.fit_to_longest_item=false;add_child(transform_picker)
 for n in ["Direct copy","Mirror horizontally","Mirror vertically","Rotate 180°","Rotate 90° clockwise","Rotate 270° clockwise"]:transform_picker.add_item(n)
 transform_picker.item_selected.connect(func(i):transform=TRANSFORMS[i];invalidate())
 label(self,"4 · Authored layers",14,GOLD)
 for i in LAYERS.size():
  var k=LAYERS[i];var toggle=CheckButton.new();toggle.text=["Terrain paint","Neutral additions","Civilian sites","Civilian units","Ground appearance"][i];toggle.button_pressed=layers[k];add_child(toggle);layer_buttons[k]=toggle
  toggle.toggled.connect(func(v):layers[k]=v;invalidate())
 terrain_picker=OptionButton.new();terrain_picker.fit_to_longest_item=false;add_child(terrain_picker)
 terrain_picker.add_item("Overlay: keep other target paint");terrain_picker.add_item("Replace: clear uncovered target paint")
 terrain_picker.item_selected.connect(func(i):terrain_mode="overlay" if i==0 else "replace";invalidate())
 label(self,"5 · Explicit owner mapping",14,GOLD)
 remap_rows=VBoxContainer.new();add_child(remap_rows)
 count_label=label(self,"No region selected.")
 preview_button=button(self,"Preview and validate",request_preview)
 image_view=TextureRect.new();image_view.expand_mode=TextureRect.EXPAND_IGNORE_SIZE;image_view.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED;image_view.custom_minimum_size.y=104;image_view.texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST;add_child(image_view)
 image_view.visible=false
 preview_legend=label(self,"",11);preview_legend.visible=false
 apply_button=button(self,"Apply validated region",apply)
 repeat_button=button(self,"Apply & repeat",repeat_apply)
 notice=label(self,"Select the source and destination first.")
 update_fields();refresh()
func setup(next:Dictionary):
 build()
 if next==context:return
 var old_hash=context.get("hash","")
 var old_edge=context.get("edge",0)
 var old_version=context.get("version",1)
 var old_owners=context.get("owners",[])
 var old_names=context.get("seat_names",[])
 context=next.duplicate(true)
 var edge=maxi(1,int(context.get("edge",1)))
 if old_edge!=edge:
  has_source=false;has_target=false;source=Rect2i(0,0,1,1);target=Vector2i.ZERO
 if int(context.get("version",1))<2:
  layers["civilian-sites"]=false;layers["civilian-units"]=false
 if int(context.get("version",1))<6:layers["surfaces"]=false
 if old_hash!=context.get("hash","") or old_edge!=edge or old_version!=context.get("version",1):
  revision+=1;pending=-1;accepted=-1;accepted_hash="";image_view.texture=null;image_view.visible=false;preview_legend.visible=false;preview_data={}
 if old_owners!=context.get("owners",[]) or old_names!=context.get("seat_names",[]) or old_version!=context.get("version",1):rebuild_mapping()
 updating=true
 for i in source_fields.size():source_fields[i].max_value=edge if i>=2 else edge-1
 for s in target_fields:s.max_value=edge-1
 for k in LAYERS:
  layer_buttons[k].set_pressed_no_signal(layers[k])
  layer_buttons[k].visible=k!="surfaces" or int(context.get("version",1))>=6
  layer_buttons[k].disabled=context.get("locked",false) or str(k).begins_with("civilian-") and int(context.get("version",1))<2 or k=="surfaces" and int(context.get("version",1))<6
 updating=false
 update_fields();refresh()
func update_fields():
 if not built:return
 updating=true
 var values=[source.position.x,source.position.y,source.size.x,source.size.y]
 for i in source_fields.size():source_fields[i].set_value_no_signal(values[i])
 target_fields[0].set_value_no_signal(target.x);target_fields[1].set_value_no_signal(target.y)
 updating=false
func edit_source():
 var edge=int(context.get("edge",0))
 if edge<1:return
 source=Rect2i(int(source_fields[0].value),int(source_fields[1].value),int(source_fields[2].value),int(source_fields[3].value))
 has_source=true;invalidate()
func edit_target():
 target=Vector2i(int(target_fields[0].value),int(target_fields[1].value));has_target=true;invalidate()
func choose_source(a:Vector2i,b:Vector2i):
 var corner=Vector2i(mini(a.x,b.x),mini(a.y,b.y));var other=Vector2i(maxi(a.x,b.x),maxi(a.y,b.y))
 source=Rect2i(corner,other-corner+Vector2i.ONE);has_source=true;update_fields();invalidate()
func choose_target(p:Vector2i):
 target=p;has_target=true;update_fields();invalidate()
func destination_rect():
 var swapped=transform in ["rotate-90","rotate-270"]
 return Rect2i(target,Vector2i(source.size.y,source.size.x) if swapped else source.size)
func active_layers():
 return LAYERS.filter(func(k):return layers.get(k,false))
func rebuild_mapping():
 if not built:return
 for c in remap_rows.get_children():remap_rows.remove_child(c);c.queue_free()
 remap_pickers={}
 var owners=context.get("owners",[])
 var names=context.get("seat_names",[])
 if owners.is_empty():label(remap_rows,"No eligible civilian owners in selected layers/source.");seat_map={};return
 var retained={}
 for seat in owners:
  if not int(seat) in range(names.size()):continue
  var h=row(remap_rows);var title=label(h,"Seat %d →"%(int(seat)+1),12,GOLD);title.custom_minimum_size.x=66
  var picker=OptionButton.new();picker.fit_to_longest_item=false;picker.size_flags_horizontal=Control.SIZE_EXPAND_FILL;h.add_child(picker)
  picker.add_item("Choose owner",0)
  for i in names.size():picker.add_item("Seat %d · %s"%[i+1,str(names[i]).left(24)],i+1)
  var previous=int(seat_map.get(seat,-1))
  if previous>=0 and previous<names.size():retained[seat]=previous;picker.select(previous+1)
  picker.item_selected.connect(func(i):
   if i==0:seat_map.erase(seat)
   else:seat_map[seat]=i-1
   invalidate())
  remap_pickers[seat]=picker
 seat_map=retained
func mapping_valid():
 var owners=context.get("owners",[])
 var targets={}
 for seat in owners:
  if not seat_map.has(seat):return false
  var target_seat=int(seat_map[seat])
  if targets.has(target_seat) or target_seat<0 or target_seat>=context.get("seat_names",[]).size():return false
  targets[target_seat]=true
 return true
func geometry_valid():
 if not has_source or not has_target:return false
 var map=Rect2i(0,0,int(context.get("edge",0)),int(context.get("edge",0)))
 return source.size.x>0 and source.size.y>0 and map.encloses(source) and map.encloses(destination_rect())
func repeat_ready():
 return accepted==revision and not operation().is_empty() and not source.intersects(destination_rect()) and not accepted_hash.is_empty() and accepted_hash!=context.get("hash","")
func repeat_intent():
 if not repeat_ready():return {}
 return {"source":source,"transform":transform,"terrain_mode":terrain_mode,"layers":layers.duplicate(true),"seat_map":seat_map.duplicate(true)}
func restore_repeat(intent:Dictionary):
 var fixed=intent.get("source")
 var map=Rect2i(0,0,int(context.get("edge",0)),int(context.get("edge",0)))
 if not fixed is Rect2i or fixed.size.x<1 or fixed.size.y<1 or not map.encloses(fixed) or not intent.get("transform","") in TRANSFORMS:return false
 source=fixed;has_source=true;target=Vector2i.ZERO;has_target=false
 transform=intent.transform;terrain_mode=intent.terrain_mode
 layers=intent.layers.duplicate(true);layers["surfaces"]=layers.get("surfaces",false) and int(context.get("version",1))>=6;seat_map=intent.seat_map.duplicate(true)
 transform_picker.select(TRANSFORMS.find(transform));terrain_picker.select(1 if terrain_mode=="replace" else 0)
 for k in LAYERS:layer_buttons[k].set_pressed_no_signal(layers[k])
 update_fields();invalidate()
 set_notice("Source and settings kept. Pick a new destination, then preview and validate.",GOOD)
 return true
func operation():
 if not context.get("valid",false) or context.get("locked",false) or not geometry_valid() or active_layers().is_empty() or not mapping_valid():return {}
 var mappings=[]
 if layers["civilian-sites"] or layers["civilian-units"]:
  for seat in context.get("owners",[]):mappings.append([int(seat),int(seat_map[seat])])
 return {"op":"copy_region","source":[source.position.x,source.position.y,source.size.x,source.size.y],"destination":[target.x,target.y],"transform":transform,"layers":active_layers(),"terrainMode":terrain_mode if layers.terrain or layers.surfaces else null,"seatMap":mappings}
func invalidate():
 revision+=1;pending=-1;accepted=-1;accepted_hash="";image_view.texture=null;image_view.visible=false;preview_legend.visible=false;preview_data={}
 changed.emit();refresh()
func refresh():
 if not built:return
 var locked=context.get("locked",false)
 source_button.disabled=locked or int(context.get("edge",0))<1
 target_button.disabled=source_button.disabled or not has_source
 for s in source_fields+target_fields:s.editable=not locked
 transform_picker.disabled=locked;terrain_picker.disabled=locked or not (layers.terrain or layers.surfaces)
 for p in remap_pickers.values():p.disabled=locked
 preview_button.disabled=operation().is_empty() or pending==revision
 apply_button.disabled=accepted!=revision or operation().is_empty()
 var overlap=geometry_valid() and source.intersects(destination_rect())
 var no_change=accepted==revision and not accepted_hash.is_empty() and accepted_hash==context.get("hash","")
 repeat_button.disabled=not repeat_ready()
 repeat_button.text="Repeat unavailable (overlap)" if overlap else "Repeat unavailable (no change)" if no_change else "Apply & repeat"
 repeat_button.tooltip_text="Source and destination overlap. Use normal Apply; repeating requires an unchanged source." if overlap else "No document change. Use normal Apply or pick a new destination." if no_change else "Apply this validated copy, keep source and settings, then choose a new destination and validate it."
 source_button.text="1 · Source %d,%d (%d×%d)"%[source.position.x,source.position.y,source.size.x,source.size.y] if has_source else "1 · Pick source rectangle"
 var d=destination_rect()
 target_button.text="2 · Target %d,%d (%d×%d)"%[d.position.x,d.position.y,d.size.x,d.size.y] if has_target else "2 · Pick destination anchor"
 var amount=context.get("counts",{})
 count_label.text="Source: %d painted tiles · %d resources · %d sites · %d units"%[int(amount.get("terrain",0)),int(amount.get("resources",0)),int(amount.get("sites",0)),int(amount.get("units",0))]
 if int(context.get("version",1))>=6:count_label.text+=" · %d appearance cells"%int(amount.get("surfaces",0))
 if pending==revision or accepted==revision:return
 if not context.get("valid",false):set_notice("Validate the current draft to preview this copy.",WARN)
 elif not has_source:set_notice("Select source and destination on the map or enter tile coordinates.")
 elif not has_target:set_notice("Source ready. Pick a destination or enter target tile coordinates.")
 elif not geometry_valid():set_notice("Source or transformed destination exceeds the actual map. Nothing clips.",WARN)
 elif active_layers().is_empty():set_notice("Select at least one authored layer.",WARN)
 elif not mapping_valid():set_notice("Map each copied civilian owner to a distinct destination owner.",WARN)
 else:set_notice("Ready for actual preview. The source stays unchanged; only target authored layers are edited.")
func set_notice(message:String,color=FADE):
 notice.text=message.left(360);notice.tooltip_text=message.left(1000);notice.add_theme_color_override("font_color",color)
func request_preview():
 var op=operation()
 if op.is_empty() or preview_button.disabled:return
 pending=revision;accepted=-1;accepted_hash="";refresh();set_notice("Checking the transformed region in the actual world…");preview_requested.emit(op,revision)
func show_result(local_revision:int,result_hash:String,raw:PackedByteArray,edge:int,delta:Dictionary,packet:Dictionary={},document:Dictionary={},palette:Array=[],prior:Dictionary={}):
 if local_revision!=revision or pending!=revision or raw.size()!=edge*edge or edge<1 or edge>512:return false
 preview_data=PreviewMap.render(raw,edge,packet,document,palette,prior)
 if preview_data.is_empty():return false
 pending=-1;accepted=revision;accepted_hash=result_hash
 image_view.texture=ImageTexture.create_from_image(preview_data.image);image_view.visible=true
 preview_legend.text="Actual markers: starts · deposits · sites · units · ready berths"+(" • Gold: %d changed tiles, %d marker locations."%[preview_data.terrainChanges,preview_data.markerChanges] if preview_data.compared else "")
 preview_legend.visible=true
 refresh()
 if preview_data.has("surfaceChanges"):preview_legend.text+=" • %d appearance tiles changed."%int(preview_data.surfaceChanges)
 set_notice("Validated result: %+d paint · %+d resources · %+d sites · %+d units. SHA %s"%[int(delta.get("terrain",0)),int(delta.get("resources",0)),int(delta.get("sites",0)),int(delta.get("units",0)),result_hash.left(12)],GOOD)
 return true
func reject(local_revision:int,message:String):
 if local_revision!=revision:return
 pending=-1;accepted=-1;accepted_hash="";image_view.texture=null;image_view.visible=false;preview_legend.visible=false;preview_data={};refresh();set_notice(message,WARN)
func apply():
 if accepted!=revision or apply_button.disabled:return
 apply_requested.emit(revision)
func repeat_apply():
 if not repeat_ready() or repeat_button.disabled:return
 repeat_requested.emit(revision)
