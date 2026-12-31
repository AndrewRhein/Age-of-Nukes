extends VBoxContainer
# Display-only reuse of the native tech-tree turntable. The real game visual
# source owns meshes and textures; this private viewport never builds a
# battlefield, owns gameplay IDs, issues placement, or changes shader globals.
const Turntable=preload("res://tech_turntable.gd")
class ArtView extends RefCounted:
 var db:Dictionary
 var meshes:Array
 var chosen:Dictionary
 var paint:Material
 func native_model(_key,_civ):return chosen
 func model_for(_key,_civ,_seat):return chosen
 func armor(_seat,_model):return paint

var stage
var caption:Label
var illustration:TextureRect
var current_key=[]
var shown_info={}
var source_view:ArtView
var selection_builds=0
# A visible inspector can still be covered by the trigger workbench.
var modal_paused=false

func _ready():
 mouse_filter=Control.MOUSE_FILTER_IGNORE
 add_theme_constant_override("separation",2)
 custom_minimum_size=Vector2(88,64)
 size_flags_horizontal=Control.SIZE_SHRINK_CENTER
 caption=Label.new()
 caption.text="3D model"
 caption.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 caption.clip_text=true
 caption.add_theme_font_size_override("font_size",11)
 caption.mouse_filter=Control.MOUSE_FILTER_IGNORE
 add_child(caption)
 var picture=Control.new();picture.custom_minimum_size.y=48
 picture.size_flags_vertical=Control.SIZE_EXPAND_FILL
 picture.mouse_filter=Control.MOUSE_FILTER_IGNORE
 add_child(picture)
 illustration=TextureRect.new();picture.add_child(illustration)
 illustration.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 illustration.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
 illustration.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
 illustration.mouse_filter=Control.MOUSE_FILTER_IGNORE
 stage=Turntable.new();picture.add_child(stage)
 stage.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 stage.mouse_filter=Control.MOUSE_FILTER_IGNORE
 # Keep the tech-tree antialiasing in this small, bounded preview target.
 stage.viewport.msaa_3d=Viewport.MSAA_4X
 visibility_changed.connect(_sync_rendering)
 clear_selection()

func static_parts(model:Dictionary)->Array:
 if model.get("frames",[]) is Array and not model.get("frames",[]).is_empty():
  var first=model.frames[0]
  return first if first is Array else []
 if model.has("studyMesh"):return [[model.studyMesh,0.,0.,0.]]
 return []

func _has_meshes(model:Dictionary,meshes:Array)->bool:
 var parts=static_parts(model)
 if parts.is_empty():return false
 for part in parts:
  if not part is Array or part.size()<4:return false
  for i in 4:
   if not (part[i] is int or part[i] is float) or not is_finite(float(part[i])):return false
  if part[0]!=floor(part[0]) or part[0]<0 or part[0]>=meshes.size() or not meshes[int(part[0])] is Mesh:return false
 return true

func _paint(source,model:Dictionary,color:int):
 var bases=source.get("base_mats")
 if not bases is Array or color<0 or color>=bases.size() or not bases[color] is Material:return null
 var base:Material=bases[color]
 var top=str(model.get("tops","tops"))
 if top=="tops":return base
 var textures=source.get("textures")
 if not textures is Dictionary or not textures.get(top) is Texture2D or not base is ShaderMaterial:return null
 # Match the existing tech-tree material selection without touching the
 # live renderer's palette or long-lived per-nation material cache.
 var material=base.duplicate()
 material.set_shader_parameter("tops",textures[top])
 return material

func clear_selection():
 if not is_instance_valid(stage):return
 current_key=[];shown_info={};source_view=null
 stage.clear()
 stage.set_process(false)
 illustration.texture=null
 hide()

# This can also be called for a future selected authored map object. Caller
# remains responsible for supplying its authoritative role, nation and color.
func show_selection(source,role:String,civ:int,color:int,icon:Texture2D,title:String)->bool:
 if not is_instance_valid(stage):return false
 var key=[source.get_instance_id() if is_instance_valid(source) else 0,role,civ,color,icon,title]
 if current_key==key:return stage.active
 clear_selection()
 current_key=key
 shown_info={"role":role,"civ":civ,"color":color,"fallback":true}
 selection_builds+=1
 caption.text="Illustration" if icon else "No 3D model"
 caption.tooltip_text=title+" · Existing illustration only; no 3D model available." if icon else title+" · No 3D model available."
 illustration.texture=icon;illustration.show();show()
 if not is_instance_valid(source) or not source.has_method("model_for") or not source.has_method("native_model"):return false
 var data=source.get("db")
 if not data is Dictionary or civ<0 or civ>=data.get("nations",[]).size():return false
 var catalog=data.get("catalog",{})
 var definition=data.get("types",{}).get(role,{})
 if not catalog is Dictionary or definition.is_empty():return false
 var model_key=role if catalog.has(role) else str(definition.get("look",definition.get("art",role)))
 var shared=catalog.get(model_key,{})
 # -1 is the tech-tree's non-match context: do not use a running match seat.
 var actual=source.model_for(model_key,civ,-1)
 if not actual is Dictionary:actual={}
 var meshes=source.get("meshes")
 if not meshes is Array:return false
 var material=_paint(source,actual,color) if not actual.is_empty() else null
 var shared_fallback=false
 if not _has_meshes(actual,meshes) or material==null:
  shared_fallback=true
  actual=shared if shared is Dictionary else {}
  material=_paint(source,actual,color) if not actual.is_empty() else null
 if not _has_meshes(actual,meshes) or material==null:return false
 source_view=ArtView.new();source_view.db=data;source_view.meshes=meshes;source_view.chosen=actual;source_view.paint=material
 if not stage.show_role(source_view,role,civ,color):
  source_view=null;return false
 shown_info.fallback=false
 shown_info.shared_fallback=shared_fallback
 shown_info.model_key=model_key
 caption.text="Shared 3D" if shared_fallback else "3D model"
 caption.tooltip_text=title+" · Existing shared 3D model; this nation's art has no complete 3D model." if shared_fallback else title+" · Rotating existing game model."
 illustration.hide()
 _sync_rendering()
 return true

func set_modal_paused(value:bool):
 if modal_paused==value:return
 modal_paused=value;_sync_rendering()

func _sync_rendering():
 if not is_instance_valid(stage):return
 var running=is_visible_in_tree() and stage.active and not modal_paused
 stage.set_process(running)
 stage.viewport.render_target_update_mode=SubViewport.UPDATE_ONCE if running else SubViewport.UPDATE_DISABLED
