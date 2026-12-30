extends SceneTree
const Painter=preload("res://unit_effect_paint.gd")
class Fixture:
 var state={"tick":100,"unitEffects":[]}
 var motion={"cursor":100.}
 var vis={"objs":{}}
 var units={}
 var db={"types":{"rifle":{},"tank":{"armor":true}}}
 var zoom=1.0
 var size=Vector2(1600,900)
 var hud
 var anchors={}
 func band(u):return [anchors[int(u[0])],21.]
class Native extends Control:
 var painter=Painter.new()
 var g=Fixture.new()
 var draws=0
 var build_ms=0.
 func _draw():
  var start=Time.get_ticks_usec()
  g.hud=self
  painter.draw(g)
  build_ms=(Time.get_ticks_usec()-start)/1000.
  draws+=1
var failures=0
func check(ok,reason):
 if not ok:failures+=1;printerr("UNIT EFFECT: "+reason)
func recipient(g,id,pos,k="rifle"):
 g.units[id]=[id,k,0,0.,0.,0.,0.,80,80,0]
 g.vis.objs[id]=true
 g.anchors[id]=pos
func redraw(n):
 n.queue_redraw()
 await process_frame
 await process_frame
func check_gpu(n):
 # Native crowd Batch uses the existing GPU motion basis; this fixture is
 # deliberately the same packed matrix as crowd.plot, not a second pose.
 var parent=Node3D.new()
 root.add_child(parent)
 n.g.vis.crowd=parent
 n.g.vis.quad=QuadMesh.new()
 n.g.state.tick=100
 n.g.motion.cursor=100.
 n.g.state.unitEffects=[]
 n.g.units.clear()
 n.g.vis.objs.clear()
 for id in range(10,2010):
  recipient(n.g,id,Vector2(100,100))
  var frame=Transform3D(Vector3(id%50,id%40,0.),Vector3(id%50+.25,id%40,0.),Vector3(99.,101.,.05),Vector3.ZERO)
  n.g.vis.objs[id]={"place":{"kind":1,"a":[id],"frame":frame}}
  n.g.state.unitEffects.append([id,31,98])
 var all_rows=n.g.state.unitEffects
 n.g.state.unitEffects=all_rows.slice(0,120)
 var t=Time.get_ticks_usec()
 n.painter.sync_crowd(n.g)
 var typical_first=(Time.get_ticks_usec()-t)/1000.
 t=Time.get_ticks_usec()
 for id in range(10,50):
  n.g.vis.objs[id].place.frame.basis.y.x+=.10
  n.painter.follow_crowd_pose(n.g,id)
 print("Crowd 120 affected targets: first cast ",typical_first," ms; moving third ",(Time.get_ticks_usec()-t)/1000.," ms (CPU only)")
 n.g.state.unitEffects=all_rows
 t=Time.get_ticks_usec()
 n.painter.sync_crowd(n.g)
 var first_ms=(Time.get_ticks_usec()-t)/1000.
 check(n.painter.gpu_batch.used==2000 and n.painter.gpu_batch.mesh.visible_instance_count==2000,"GPU native batch represents every crowd unit once")
 check(n.painter.gpu_batch.node.material_override.shader==Painter.GPU_SHADER,"actual native status shader")
 check(n.painter.gpu_batch.node.material_override.get_shader_parameter("magic_atlas")==Painter.Art.MAGIC,"existing authored organic atlas")
 var e=n.painter.gpu_entries[10]
 var slot=n.painter.gpu_batch.slot(e.slot)
 check(n.painter.gpu_batch.customs[slot]==Color(31,99,0,10),"authoritative status mask, heal tick and stable ID")
 check(n.painter.gpu_batch.transforms[slot].basis==n.g.vis.objs[10].place.frame.basis,"existing interpolation basis exactly preserved")
 t=Time.get_ticks_usec()
 for j in 10:n.painter.sync_crowd(n.g)
 var stable_ms=(Time.get_ticks_usec()-t)/10000.
 var copies=[]
 for j in 10:copies.append(all_rows.duplicate(true))
 t=Time.get_ticks_usec()
 for rows in copies:
  n.g.state.unitEffects=rows
  n.painter.sync_crowd(n.g)
 print("Crowd 2,000 identical new snapshot rows comparison ",(Time.get_ticks_usec()-t)/10000.," ms CPU")
 t=Time.get_ticks_usec()
 for id in range(10,677):
  n.g.vis.objs[id].place.frame.basis.y.x+=.25
  n.painter.follow_crowd_pose(n.g,id)
 print("Crowd 2,000 affected targets native CPU: first allocation ",first_ms," ms; unchanged frame ",stable_ms," ms; moving third (667) ",(Time.get_ticks_usec()-t)/1000.," ms (CPU only, no GPU timing)")
 # Actual changed step only updates once, while the shader carries the rest.
 n.g.vis.objs[10].place.frame.basis.y.x+=1.
 n.painter.follow_crowd_pose(n.g,10)
 check(n.painter.gpu_batch.transforms[slot].basis==n.g.vis.objs[10].place.frame.basis,"tracks the existing next interpolated step")
 await redraw(n)
 check(n.painter.mend.used==0 and n.painter.glow.used==0,"crowd path never duplicates fallback art")
 # Normal cast size: a local squad plus nearby support troops.
 n.g.state.unitEffects=n.g.state.unitEffects.slice(0,120)
 t=Time.get_ticks_usec()
 n.painter.sync_crowd(n.g)
 var change_ms=(Time.get_ticks_usec()-t)/1000.
 t=Time.get_ticks_usec()
 for j in 30:n.painter.sync_crowd(n.g)
 print("Crowd 120 affected targets native CPU: transition ",change_ms," ms; unchanged frame ",(Time.get_ticks_usec()-t)/30000.," ms")
 check(n.painter.gpu_batch.used==120,"expired authoritative rows release native slots")
 n.g.vis.objs.erase(10)
 n.g.units[11][7]=0
 n.painter.sync_crowd(n.g,true,true)
 check(n.painter.gpu_batch.used==118 and not n.painter.gpu_ids.has(10) and not n.painter.gpu_ids.has(11),"fog and death immediately release native GPU cues")
 n.painter.sync_crowd(n.g,false)
 var visible=n.painter.gpu_batch.customs[0]
 check(visible.r==0 and visible.g==99,"clean watch omits informational rings but retains actual heal feedback")
 n.g.state.unitEffects=[[12,1,65535]]
 n.painter.sync_crowd(n.g)
 var wrap_slot=n.painter.gpu_batch.slot(n.painter.gpu_entries[12].slot)
 check(n.painter.gpu_batch.customs[wrap_slot].g==1024.,"GPU heal clock packs exact wrapping tick even in long matches")
 n.g.state.unitEffects=[]
 n.painter.sync_crowd(n.g)
 check(n.painter.gpu_batch.used==0,"no state means no GPU effects")
 parent.queue_free()
 await process_frame
func _initialize():call_deferred("run")
func run():
 var n=Native.new()
 root.add_child(n)
 recipient(n.g,1,Vector2(100,100))
 recipient(n.g,2,Vector2(200,100))
 recipient(n.g,3,Vector2(300,100))
 recipient(n.g,4,Vector2(400,100))
 recipient(n.g,5,Vector2(-500,-500))
 n.g.vis.objs.erase(3)
 n.g.units[4][7]=0
 n.g.state.unitEffects=[[1,1,95],[2,7,95],[3,1,95],[4,1,95],[5,1,95]]
 await redraw(n)
 check(n.draws>0,"real native draw callback")
 check(n.painter.glow.used==2 and n.painter.mend.used==2,"each actual visible healed member gets its own stamps; fog/death/offscreen suppressed")
 check(n.painter.rings[3].used==1 and n.painter.rings[21].used==1,"independent overlaps and color slots")
 check(n.painter.glow.mesh.visible_instance_count==2 and n.painter.mend.mesh.visible_instance_count==2,"native visible instance counts")
 var raw=n.painter.mend.raw
 check(raw[3]==100. and raw[15]==200.,"instances anchored per member, not spell center")
 check(raw[7]<100. and raw[19]<100.,"healing core rises along each body")
 var uvs=n.painter.mend.mesh.mesh.surface_get_arrays(0)[Mesh.ARRAY_TEX_UV]
 check(uvs[0].x>0. and uvs[0].y>.5 and uvs[3].x<.25 and uvs[3].y<.75,"actual authored magic atlas cell 8")
 # Rewind before initial heal: no premature flash. New snapshot without the
 # marker clears native instances. Marker follows moving/interpolated anchor.
 n.g.motion.cursor=94.
 await redraw(n)
 check(n.painter.mend.used==0,"no flash before confirmed tick")
 n.g.motion.cursor=102.
 n.g.state.tick=102
 n.g.anchors[1]=Vector2(90,220)
 await redraw(n)
 check(n.painter.mend.raw[3]==90. and n.painter.mend.raw[7]>190.,"follows updated unit position")
 n.g.state.tick=110
 n.g.motion.cursor=110.
 n.g.state.unitEffects=[[1,1],[2,2]]
 await redraw(n)
 check(n.painter.mend.used==0 and n.painter.mend.mesh.visible_instance_count==0,"heal expiry")
 check(n.painter.glow.used==2 and n.painter.rings[3].used==1 and n.painter.rings[6].used==1,"persistent cue survives after heal ends")
 n.g.state.unitEffects=[]
 await redraw(n)
 check(n.painter.glow.mesh.visible_instance_count==0 and n.painter.rings[3].mesh.visible_instance_count==0,"new snapshot removes expired/corrected/fogged effects")
 # When provided, consume the actual restored-member snapshot from
 # the desktop TCP regression instead of synthesizing its cue.
 var fixture=OS.get_environment("AON_SQUAD_REPLENISH_FIXTURE")
 if not fixture.is_empty():
  var data=JSON.parse_string(FileAccess.get_file_as_string(fixture))
  check(data is Dictionary,"Missing real Second Wind snapshot")
  if data is Dictionary:
   n.g.units.clear()
   n.g.vis.objs.clear()
   for row in data.after:
    recipient(n.g,int(row[0]),Vector2(row[3]*5.,row[4]*5.))
    n.g.units[int(row[0])]=row
   n.g.state.tick=int(data.tick)
   n.g.motion.cursor=float(data.tick)+2.
   n.g.state.unitEffects=data.effects
   await redraw(n)
   check(n.painter.mend.used==1 and n.painter.rings[12].used==3,"Actual restored member's healing stamp plus every survivor's shield")
   print("Verified native status painter with real TCP Second Wind recipient rows")
   n.g.units.clear()
   n.g.vis.objs.clear()
   n.g.state.tick=110
   n.g.motion.cursor=110.
 # Full unit-count test: no arbitrary target cap; each of 2,000 recipients
 # gets an organic heal stamp and every active status ring segment.
 # Large/distant fallback groups omit only the secondary wash.
 n.g.zoom=.25
 n.g.state.unitEffects=[]
 for id in range(10,2010):
  recipient(n.g,id,Vector2(50.+(id%50)*29.,80.+(id%40)*19.))
  n.g.state.unitEffects.append([id,31,108])
 var start=Time.get_ticks_usec()
 await redraw(n)
 print("Native 2,000-recipient batch CPU ",n.build_ms," ms; two idle frames ",(Time.get_ticks_usec()-start)/1000.," ms (CPU only, not GPU FPS)")
 check(n.painter.glow.used==0 and n.painter.mend.used==2000 and n.painter.rings[93].used==2000,"all 2,000 targets represented, all five overlapping effects")
 var colors=n.painter.rings[93].mesh.mesh.surface_get_arrays(0)[Mesh.ARRAY_COLOR]
 for c in Painter.COLORS:check(c in colors,"ring contains each overlapping status color")
 check(n.painter.rings.size()<=93,"bounded segment batch variants")
 n.g.zoom=4.
 await redraw(n)
 check(n.painter.rings[95].used==2000,"near zoom native rings keep every target")
 await check_gpu(n)
 n.queue_free()
 await process_frame
 if failures:quit(1)
 else:
  print("Pass: native per-target authored atlas instances, expiry/rewind/fog/death, moving anchors, zoom tiers, overlaps and bounded 2,000-recipient batches")
  quit()
