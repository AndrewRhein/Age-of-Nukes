extends SceneTree
# Native presentation event checks; this does not execute changes to the
# simulation or add any effect assets.
const Blast=preload("res://blast.gd")
class DrawRecorder:
 extends RefCounted
 var arcs=0
 var sprites=0
 func draw_set_transform(_at,_angle=0.,_scale=Vector2.ONE):pass
 func draw_arc(_at,_radius,_start,_end,_segments,_color,_width=-1.,_aa=false):arcs+=1
 func draw_texture_rect_region(_texture,_dst,_src,_color=Color.WHITE):sprites+=1
 func draw_line(_a,_b,_color,_width=-1.,_aa=false):pass
var failures=0
func check(ok,message):
 if not ok:
  failures+=1
  printerr(message)
func _init():
 call_deferred("run")
func run():
 var world=Node3D.new()
 root.add_child(world)
 var vis=preload("res://visuals.gd").new(world)
 var at=Vector3(10.,0.,10.)
 vis.fx.blast(at,"missileSub",1.)
 check(not vis.fx.flashes.is_empty(),"Existing impact flash missing")
 check(vis.fx.puffs.any(func(p):return p[7]==-2),"Existing fire/smoke particles missing")
 check(not vis.fx.puffs.any(func(p):return p[7]==-3),"Decorative submarine impact ring retained")
 vis.fx.clear()
 vis.fx.blast(at,"generic",1.)
 check(vis.fx.puffs.any(func(p):return p[7]==-3),"Unrelated existing generic ring changed")
 vis.fx.clear()
 for kind in ["sub","missileSub","ship"]:
  var painter=DrawRecorder.new()
  var g={"hud":painter,"vis":vis,"db":vis.db,"zoom":1.,"effects":[]}
  Blast.explosion(g,[at,at,0.,"blast",kind,.17,1.12,10],Vector2(100.,100.),.1)
  check(painter.sprites>0,"Existing painted explosion cells missing for "+kind)
  check((painter.arcs==0 if kind in ["sub","missileSub"] else painter.arcs>0),"Decorative HUD circle wrong for "+kind)
 if failures==0:print("Pass: native submarine presentation retains existing particles and omits only decorative rings")
 quit(0 if failures==0 else 1)
