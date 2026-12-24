extends Node3D
# Share the live world and pose data. Only drawable units have layer two,
# so an unseen contact or a last-seen building cannot create a silhouette.
var mask=SubViewport.new()
var eye=Camera3D.new()
var overlay=MeshInstance3D.new()

func _ready():
 mask.transparent_bg=true
 mask.render_target_update_mode=SubViewport.UPDATE_WHEN_VISIBLE
 add_child(mask)
 eye.cull_mask=2
 eye.projection=Camera3D.PROJECTION_ORTHOGONAL
 mask.add_child(eye)
 var material=ShaderMaterial.new()
 material.shader=preload("res://outlines.gdshader")
 material.set_shader_parameter("units",mask.get_texture())
 material.render_priority=8
 overlay.layers=1
 overlay.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 overlay.mesh=QuadMesh.new()
 overlay.material_override=material
 overlay.ignore_occlusion_culling=true
 add_child(overlay)

func sync(camera,size):
 mask.size=Vector2i((size*minf(1.,1920./size.x)).round())
 eye.global_transform=camera.global_transform
 eye.size=camera.size
 eye.near=camera.near
 eye.far=camera.far
 overlay.global_position=camera.global_position-camera.global_basis.z*2.
