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
var compact_picture:Control
var enlarge_button:Button
var modal_host:Control
var expand_overlay:Control
var expand_panel:Panel
var expand_title:Label
var expand_note:Label
var expand_holder:Panel
var expand_close:Button
var expand_footer:Label
var previous_focus:Control
var expanded=false
var illustration:TextureRect
var current_key=[]
# Canonical authored identity is distinct from the shared model cache key.
var authored_identity={}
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
 compact_picture=Control.new();compact_picture.custom_minimum_size.y=48
 compact_picture.size_flags_vertical=Control.SIZE_EXPAND_FILL
 compact_picture.mouse_filter=Control.MOUSE_FILTER_IGNORE
 add_child(compact_picture)
 illustration=TextureRect.new();compact_picture.add_child(illustration)
 illustration.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 illustration.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
 illustration.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
 illustration.mouse_filter=Control.MOUSE_FILTER_IGNORE
 stage=Turntable.new();compact_picture.add_child(stage)
 stage.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 stage.mouse_filter=Control.MOUSE_FILTER_IGNORE
 # Keep the tech-tree antialiasing in this small, bounded preview target.
 stage.viewport.msaa_3d=Viewport.MSAA_4X
 enlarge_button=Button.new();enlarge_button.name="EnlargeScenarioModel"
 enlarge_button.flat=true;enlarge_button.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND
 enlarge_button.tooltip_text="Enlarge this rotating model (read-only)."
 enlarge_button.add_theme_stylebox_override("normal",StyleBoxEmpty.new())
 var hover=StyleBoxFlat.new();hover.bg_color=Color(.15,.24,.29,.12);hover.border_color=Color("a68c61");hover.set_border_width_all(1)
 for state in ["hover","pressed","focus"]:enlarge_button.add_theme_stylebox_override(state,hover)
 compact_picture.add_child(enlarge_button);enlarge_button.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 enlarge_button.pressed.connect(open_expanded)
 visibility_changed.connect(_sync_rendering)
 set_process_input(false)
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
 close_expanded(false)
 current_key=[];authored_identity={};shown_info={};source_view=null
 enlarge_button.hide();enlarge_button.disabled=true
 stage.clear()
 stage.set_process(false)
 illustration.texture=null
 hide()

# This can also be called for a future selected authored map object. Caller
# remains responsible for supplying its authoritative role, nation and color.
func show_authored_selection(source,role:String,civ:int,color:int,icon:Texture2D,title:String,identity:Dictionary)->bool:
 if identity.is_empty():clear_selection();return false
 if authored_identity!=identity:close_expanded(false)
 var shown=show_selection(source,role,civ,color,icon,title)
 authored_identity=identity.duplicate(true)
 return shown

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
 caption.text="Shared 3D ↗" if shared_fallback else "3D model ↗"
 caption.tooltip_text=title+" · Existing shared 3D model; this nation's art has no complete 3D model." if shared_fallback else title+" · Rotating existing game model."
 illustration.hide()
 enlarge_button.visible=is_instance_valid(modal_host);enlarge_button.disabled=not enlarge_button.visible
 _sync_rendering()
 return true

func set_modal_paused(value:bool):
 if modal_paused==value:return
 modal_paused=value;_sync_rendering()

func _sync_rendering():
 if not is_instance_valid(stage):return
 if expanded and (modal_paused or not is_visible_in_tree()):close_expanded(false)
 # Parent visibility may signal before a reparented child receives its
 # own visibility update. The turntable itself also checks visibility.
 var running=is_visible_in_tree() and stage.active and not modal_paused
 stage.set_process(running)
 stage.viewport.render_target_update_mode=SubViewport.UPDATE_ONCE if running else SubViewport.UPDATE_DISABLED
 if is_instance_valid(enlarge_button):enlarge_button.disabled=modal_paused or not enlarge_button.visible

# The editor supplies its root Control; the modal is a sibling of the compact
# inspector, never a second stage. Reparenting the existing stage preserves
# its animation angle, model meshes and material identity.
func configure_host(host:Control):
 if modal_host==host:return
 close_expanded(false)
 modal_host=host
 if is_instance_valid(enlarge_button):
  enlarge_button.visible=stage.active and is_instance_valid(modal_host)
  enlarge_button.disabled=not enlarge_button.visible

func preview_open()->bool:return expanded and is_instance_valid(expand_overlay)

func _panel_skin(bg:Color,edge:Color)->StyleBoxFlat:
 var box=StyleBoxFlat.new();box.bg_color=bg;box.border_color=edge;box.set_border_width_all(1);box.set_corner_radius_all(7);return box

func _modal_label(parent:Control,value:String,fs:int,color:Color)->Label:
 var l=Label.new();l.text=value;l.add_theme_font_size_override("font_size",fs);l.add_theme_color_override("font_color",color);l.clip_text=true;l.mouse_filter=Control.MOUSE_FILTER_IGNORE;parent.add_child(l);return l

func _modal_rect(control:Control,x:float,y:float,w:float,h:float):
 control.position=Vector2(x,y);control.size=Vector2(maxf(1.,w),maxf(1.,h))

func open_expanded()->bool:
 if modal_paused or preview_open() or not is_instance_valid(modal_host) or not is_visible_in_tree() or not stage.active or not modal_host.is_visible_in_tree():return false
 if modal_host.size.x<400 or modal_host.size.y<300:return false
 previous_focus=get_viewport().gui_get_focus_owner()
 expanded=true
 expand_overlay=Control.new();expand_overlay.name="ScenarioModelInspection";expand_overlay.mouse_filter=Control.MOUSE_FILTER_STOP;expand_overlay.z_index=100
 modal_host.add_child(expand_overlay);expand_overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 var shade=ColorRect.new();shade.color=Color(.025,.05,.075,.88);shade.mouse_filter=Control.MOUSE_FILTER_IGNORE
 expand_overlay.add_child(shade);shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 expand_panel=Panel.new();expand_panel.mouse_filter=Control.MOUSE_FILTER_STOP;expand_panel.add_theme_stylebox_override("panel",_panel_skin(Color("122631"),Color("a4895d")));expand_overlay.add_child(expand_panel)
 expand_title=_modal_label(expand_panel,"Model inspection · "+str(current_key[5]),24,Color("edc889"))
 expand_note=_modal_label(expand_panel,"Existing shared model · selected player color" if shown_info.get("shared_fallback",false) else "Existing game model · selected player color",14,Color("a2b7bf"))
 expand_close=Button.new();expand_close.name="CloseScenarioModel";expand_close.text="Close (Esc)";expand_close.tooltip_text="Return to the same catalog choice and placement mode."
 expand_close.pressed.connect(close_expanded);expand_panel.add_child(expand_close)
 expand_holder=Panel.new();expand_holder.mouse_filter=Control.MOUSE_FILTER_STOP;expand_holder.add_theme_stylebox_override("panel",_panel_skin(Color("0b1b22"),Color("526370")));expand_panel.add_child(expand_holder)
 expand_footer=_modal_label(expand_panel,"Read-only preview · your selected object and placement mode are unchanged.",13,Color("a2b7bf"))
 # The exact same SubViewport, World3D, mesh instances and angle are moved.
 stage.reparent(expand_holder,false);stage.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 expand_overlay.resized.connect(_arrange_expanded)
 _arrange_expanded()
 expand_close.grab_focus()
 set_process_input(true)
 _sync_rendering()
 return true

func _arrange_expanded():
 if not preview_open():return
 var room=expand_overlay.size
 var fit=Vector2(minf(room.x-34.,680.),minf(room.y-34.,590.))
 _modal_rect(expand_panel,(room.x-fit.x)*.5,(room.y-fit.y)*.5,fit.x,fit.y)
 _modal_rect(expand_title,18,13,fit.x-160.,34.)
 _modal_rect(expand_close,fit.x-131.,14.,114.,34.)
 _modal_rect(expand_note,18,50,fit.x-36.,21.)
 _modal_rect(expand_holder,18,78,fit.x-36.,fit.y-118.)
 _modal_rect(expand_footer,18,fit.y-32.,fit.x-36.,22.)
 stage.fit()

func close_expanded(restore_focus=true):
 if not expanded:return
 expanded=false;set_process_input(false)
 if is_instance_valid(stage) and is_instance_valid(compact_picture) and stage.get_parent()!=compact_picture:
  stage.reparent(compact_picture,false);stage.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);stage.fit()
 if is_instance_valid(expand_overlay):
  expand_overlay.hide();expand_overlay.queue_free()
 expand_overlay=null;expand_panel=null;expand_holder=null;expand_close=null
 if restore_focus and is_instance_valid(previous_focus) and previous_focus.is_visible_in_tree():previous_focus.grab_focus()
 previous_focus=null
 _sync_rendering()

func _input(event):
 if not preview_open():return
 # Trap keyboard focus while the read-only viewer covers the editor. Escape,
 # Enter and Space close it instead of reaching the armed placement/hotkeys.
 if event is InputEventKey:
  if event.pressed and not event.echo and event.keycode in [KEY_ESCAPE,KEY_ENTER,KEY_KP_ENTER,KEY_SPACE]:close_expanded()
  get_viewport().set_input_as_handled()

func _exit_tree():
 # If the editor itself is destroyed while the viewer is open, the sibling
 # overlay owns the stage and must be freed rather than reparented on exit.
 if expanded and is_instance_valid(expand_overlay):
  expand_overlay.hide();expand_overlay.queue_free()
 expanded=false
