extends SceneTree
# Reproduce the six original hand-tool PCM clips. The runtime loads these
# assets directly; the procedural source remains in field_sound.gd.
const Cue=preload("res://field_sound.gd")
func _initialize():
 var bytes=0
 for id in Cue.TAKES.hammer:
  var sample=Cue.hammer_impact(id)
  var file=FileAccess.open("res://data/hammer_"+id+".bin",FileAccess.WRITE)
  if not file:
   printerr("Could not write original hammer clip: "+id);quit(1);return
  file.store_buffer(sample.data)
  file.close()
  bytes+=sample.data.size()
 print("Pass: baked ",Cue.TAKES.hammer.size()," original hammer impacts (",bytes," PCM bytes)")
 quit()
