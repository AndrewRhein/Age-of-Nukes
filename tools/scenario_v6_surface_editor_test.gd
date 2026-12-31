extends SceneTree
const Draft=preload("res://scenario_draft.gd")
const Ground=preload("res://terrain.gd")
var errors=[]
func check(ok,message):
 if not ok:errors.append(message);printerr("V6: "+message)
func _initialize():call_deferred("run")
func run():
 var model=Draft.new();model.load_canonical(Draft.blank(5),184)
 var legacy=model.serialized()
 check(not legacy.has("surfaces") and model.upgrade(6),"explicit version upgrade")
 check(model.serialized().surfaces.is_empty() and model.undo() and model.serialized()==legacy,"V5 unchanged after undo")
 check(model.redo() and model.v6(),"redo upgrade")
 var raw=PackedByteArray();raw.resize(184*184);raw.fill(173)
 model.set_masks(raw,raw)
 model.begin_stroke();model.stamp(Vector2i(10,10),"surface-grass",3);check(model.finish_stroke(),"surface brush")
 var first=model.serialized()
 check(first.terrain.is_empty() and first.surfaces.size()==3 and model.surfaces.size()==9,"separate painted layer")
 check(model.apply_shape("rectangle",Vector2i(9,9),Vector2i(11,11),"surface-snow",1),"appearance rectangle")
 check(model.fill(Vector2i(10,10),"surface-desert",raw) and model.surfaces.size()==9,"connected appearance fill")
 check(model.undo() and model.surfaces[Vector2i(10,10)]=="snow","undo fill")
 check(model.undo() and model.serialized()==first,"undo shape")
 model.begin_stroke();model.stamp(Vector2i(10,10),"water",1);check(model.finish_stroke(),"ordinary terrain paint independent")
 check(model.surfaces[Vector2i(10,10)]=="grass" and model.effective(Vector2i(10,10),raw)=="water","latent water appearance")
 model.begin_stroke();model.stamp(Vector2i(10,10),"erase-surface",1);check(model.finish_stroke(),"erase only appearance")
 check(model.terrain[Vector2i(10,10)]=="water" and not model.surfaces.has(Vector2i(10,10)),"erase preserves terrain")
 check(model.undo() and model.surfaces.has(Vector2i(10,10)),"undo erase")
 check(model.clear_edits() and model.surfaces.is_empty() and model.terrain.is_empty(),"clear all")
 check(model.undo() and model.surfaces.size()==9 and model.terrain.size()==1,"undo clear")
 var doc=model.serialized();var mask=PackedByteArray();mask.resize(184*184)
 for r in doc.surfaces:
  for x in range(r[0],r[0]+r[2]):mask[x+r[1]*184]=1
 var packet={"surfaceMask":Marshalls.raw_to_base64(mask)}
 check(Ground.valid_surface_packet(packet,doc,184),"strict accepted raster identity")
 mask[0]=4;check(not Ground.valid_surface_packet({"surfaceMask":Marshalls.raw_to_base64(mask)},doc,184),"reject mismatched effect raster")
 check(Ground.valid_surface_packet({},legacy,184),"legacy no packet")
 check(not Ground.valid_surface_packet(packet,legacy,184),"legacy reject new layer")
 print("Pass: V6 native surface model independent paint/shape/fill/erase/undo/clear/packet: ",errors.size()," failures")
 quit(0 if errors.is_empty() else 1)
