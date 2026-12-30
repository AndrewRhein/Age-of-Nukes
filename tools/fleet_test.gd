extends SceneTree

# Run without a model bake. Exercise the real rig and effect code with
# two simple meshes in place of the hull and containers.
class Fleet extends "res://visuals.gd":
 func _init(parent):
  scene=parent
  roster=[{"civ":0}]
  meshes=[BoxMesh.new()]
  team_mats=[ShaderMaterial.new()]
  var hull={"kit":true,"s":1.,"footprint":[5.,1.],"turret":false,
   "frames":[[[0,0,0,0],[0,0,0,0]]],"keys":["body","freight"]}
  unit_defs={"cargo":{"size":1.,"sea":true},"ship":{"size":1.,"sea":true}}
  db={"catalog":{"cargo":hull,"ship":hull},"types":unit_defs,"nations":[]}

# Stand-ins only for this test; verify the real rig transform path, not a
# competing aircraft art source. Authored mesh/gear checks remain in kit_test.
class Airframes extends "res://visuals.gd":
 func _init(parent):
  scene=parent
  roster=[{"civ":0}]
  var mesh=BoxMesh.new()
  mesh.size=Vector3(4.,.4,4.)
  meshes=[mesh]
  team_mats=[ShaderMaterial.new()]
  shades=[StandardMaterial3D.new(),StandardMaterial3D.new()]
  var hull={"kit":true,"s":1.,"footprint":[4.,4.],"turret":false,
   "frames":[[[0,0,0,0]]],"keys":["body"]}
  unit_defs={"bomber":{"size":1.,"air":true,"facility":"airport"}}
  db={"catalog":{"bomber":hull,"airport":{"hangar_mouth":[-2.7,.14,0]}},"types":unit_defs,"nations":[]}
 func update_kit(_rig,_u,_d,_seat,_air,_time,_action):pass

class Selection extends "res://main.gd":
 func refresh():pass
 func band(u):return [Vector2(u[3],u[4]),0.]
 func flash(_text):pass

class Picker extends "res://main.gd":
 # Picking/framing exercises geometry, not menu widget generation.
 func refresh():pass
 func move_camera():pass
 var projections=0
 func band(u):
  projections+=1
  return super.band(u)

class PlaneMarkerInk:
 var circles=[]
 var lines=0
 func draw_line(_a,_b,_c,_w,_aa=false):lines+=1
 func draw_dashed_line(_a,_b,_c,_w,_dash):lines+=1
 func draw_circle(pos,r,_color):circles.append([pos,r])

class Tiles extends "res://visuals.gd":
 var updates=0
 func _init(parent):
  scene=parent
  roster=[{"civ":0}]
  palette=[Color.WHITE]
  textures={"stub":null}
  unit_defs={"road":{"b":true,"surface":true,"size":1.}}
  var still={"slot":0,"texture":"stub","cols":4,"rows":1,"span":1.,"anchor":.5}
  var moving=still.duplicate()
  moving.anim={"start":1,"fps":4.,"count":2}
  var road={"flat":true,"kit":true,"span":1.,"s":1.,"footprint":[1.,1.],"variants":[still,moving]}
  db={"catalog":{"road":road},"types":unit_defs,"nations":[]}
 func update_kit(rig,u,d,seat,air,time,action):
  updates+=1
  super.update_kit(rig,u,d,seat,air,time,action)

var failures=0
func check(ok,message):
 if not ok:
  printerr(message)
  failures+=1

func row(id,k):
 return [id,k,0,10.,10.,0.,0.,100,100,0,0.,0,false,false,0,"idle",-1]

func check_selection():
 var game=Selection.new()
 game.session={"seat":0}
 # Control-group inputs require a live match packet, not setup/loading.
 game.state={"win":-1,"dead":false,"tick":30}
 game.db={"types":{"ship":{},"hq":{"b":true}}}
 for i in range(1,501):
  var u=row(i,"ship")
  u[3]=i
  game.units[i]=u
 game.units[501]=row(501,"ship")
 game.units[501][2]=1
 game.units[502]=row(502,"hq")
 game.units[503]=row(503,"fpv")
 game.select_box(Rect2(200,0,301,20),false)
 game.select_box(Rect2(0,0,400,20),true)
 var expected=range(200,501)+range(1,200)
 check(game.selected==expected,"Shift-drag lost order or included an enemy, HQ or FPV")
 game.deck=game
 var active_state=game.state
 game.state={}
 game.control_group(KEY_1,true,false)
 check(game.groups.is_empty(),"Loading state incorrectly enables control groups")
 game.state=active_state
 game.control_group(KEY_1,true,false)
 game.selected=[1,2,501]
 game.control_group(KEY_1,true,true)
 check(game.groups.get(KEY_1,[])==expected,"Group assignment duplicated units or included an enemy")
 game.units.erase(450)
 game.selected=[2,1]
 game.control_group(KEY_1,false,true)
 expected.erase(450)
 expected.erase(1)
 expected.erase(2)
 check(game.selected==[2,1]+expected,"Recall moved existing members or retained a dead unit")
 game.select_box(Rect2(1,0,1,20),false)
 check(game.selected==[1],"Replacement drag kept a stale selection")
 for child in [game.camera,game.world,game.hud,game.chart,game.dash,game.lens,game.ui]:child.free()
 game.free()

func check_picking():
 var game=Picker.new()
 game.session={"seat":0}
 # Camera shortcut test must also represent a live active match.
 game.state={"win":-1,"dead":false,"tick":30}
 game.vis={"crowd":null,"objs":{},"lengths":{"ship":true}}
 game.db={"types":{"ship":{"sea":true},"jet":{"air":true},"fpv":{},"gate":{"b":true}}}
 game.focus=Vector2(230.25,220.75)
 # A ship has already moved in the snapshot, but its displayed hull has
 # not caught up. A second ship behind it must not win an exact tie.
 for id in range(1,101):
  game.units[id]=row(id,"ship")
  var pos=Vector3(230.,0.,220.) if id<=2 else Vector3(210.,0.,230.)
  game.vis.objs[id]={"root":{"position":pos},"body":{"position":Vector3.ZERO}}
 for z in [.45,1.632,6.,32.]:
  game.zoom=z
  var center=game.screen(Vector2(230.,220.))-Vector2(0,1.05*24.49*z*.4)
  var edge=Vector2.RIGHT*maxf(11.,21.*z)
  game.projections=0
  check(game.pick(center+edge*.999)==1,"Missed the visible hull or changed tie order")
  check(game.projections==2,"Projected units in distant screen columns")
  check(game.pick(center-edge*1.001)==-1,"Expanded the hit radius")
 # The bigger live ship's selection range must reach beyond the old cull.
 game.vis.objs[1].length=7.2
 game.vis.objs[2].root.position.x=240.
 game.zoom=1.632
 var ship_center=game.screen(Vector2(230.,220.))-Vector2(0,1.05*24.49*game.zoom*.4)
 var ship_edge=game.zoom*preload("res://visuals.gd").naval_ring_radius(7.2)
 check(game.pick(ship_center+Vector2(ship_edge*.99,0.))==1,"Large ship ring cannot be clicked near its edge")
 check(game.pick(ship_center-Vector2(ship_edge*1.01,0.))==-1,"Large ship click extends beyond ring")
 game.vis.objs[1].erase("length")
 game.vis.objs[2].root.position.x=230.
 # The batched model may still have its old root until band() asks
 # the renderer to sync it. The movement filter must let it through.
 game.vis.objs[3].place={"a":[0,0,0,210.,230.],"b":[0,0,0,230.,220.]}
 game.projections=0
 game.pick(game.screen(Vector2(230.,220.)))
 check(game.projections==3,"Culled a moving batch using a stale root")
 game.zoom=1.
 game.vis.objs.clear()
 game.units.clear()
 var gate=row(7,"gate")
 gate[14]=1
 game.units[7]=gate
 game.vis.objs[7]={}
 check(game.pick(game.screen(Vector2(12.99,10.)))==7,"Missed a gate end")
 check(game.pick(game.screen(Vector2(13.01,10.)))==-1,"Picked beyond a gate")
 for slope in [-1,1]:
  gate[14]=13 if slope<0 else 12
  for i in 6:
   var pt=Vector2(10.,10.)+Vector2(slope,1)*(i-2.5)
   check(game.pick(game.screen(pt))==7,"Missed a diagonal gate cell")
   check(game.pick(game.screen(pt+Vector2.RIGHT))==-1,"Gate stole a neighboring cell")
 gate[14]=1
 game.units[8]=row(8,"jet")
 game.units[9]=row(9,"fpv")
 for id in [8,9]:game.vis.objs[id]={"root":{"position":Vector3(10.,0.,10.)},"body":{"position":Vector3.UP*2.5}}
 var air=game.screen(Vector2(10.,10.),2.5)-Vector2(0,.86*24.49*.4)
 check(game.pick(air)==8,"Missed an airborne target")
 game.vis.objs.erase(8)
 check(game.pick(air)==-1,"Picked a hidden plane or own FPV")
 game.units[9][2]=1
 check(game.pick(air)==9,"Enemy FPV is not targetable")
 # At high zoom the ground position is hundreds of pixels below the plane.
 # Select visible jets, including one over the lower edge. Exclude a jet
 # above the window even when its shadow is in view.
 game.sound=false
 game.units.clear()
 game.vis.objs.clear()
 game.db.types.jet.facility="airport"
 game.size=Vector2(1024,600)
 game.zoom=3.
 game.focus=Vector2(100,100)
 for id in [10,11,12,13]:
  var x={10:107.,11:105.,12:98.,13:100.}[id]
  var u=row(id,"jet")
  u[3]=x
  u[4]=x
  game.units[id]=u
  var alt=1. if id==13 else 6. # A low approach, still visible.
  game.vis.objs[id]={"root":{"position":Vector3(x,0.,x)},"body":{"position":Vector3.UP*alt}}
 var click=game.screen(Vector2(107.,107.),6.)-Vector2(0,.86*1.15*24.49*.4*game.zoom)
 game.choose(click,true)
 check(game.selected==[10,11,13],"Double click followed aircraft shadows: "+str(game.selected))
 game.select_box(Rect2(Vector2.ZERO,game.size),false)
 check(game.selected==[10,11,13],"Box missed a visible plane")
 # A click on the enlarged edge must survive the same fast column cull.
 game.vis.lengths.jet=true
 var plane_edge=21.*1.15*game.zoom
 check(game.pick(click+Vector2(plane_edge*.99,0.))==10,"Enlarged aircraft edge missed")
 check(game.pick(click+Vector2(plane_edge*1.01,0.))==-1,"Aircraft hit area exceeded enlarged size")
 # Camera shortcuts should frame the flying model and the point under it.
 var jet=game.units[10]
 var field=Rect2(0,32,game.size.x,game.size.y-game.panel_y-32)
 var mid=field.get_center()
 var rig=game.vis.objs[10]
 # Flight interpolation can put the aircraft ahead of the last snapshot.
 rig.root.position=Vector3(107.25,0.,106.5)
 game.zoom=1.632
 game.center_on(jet)
 var sky=game.band(jet)[0]
 var foot=game.proj(rig.root.position)
 check(game.plane_ground(jet).is_equal_approx(foot),"Marker used the latest packet instead of the rendered aircraft")
 check(field.has_point(sky) and field.has_point(foot),"Camera lost the aircraft or its ground point: "+str([sky,foot]))
 check(sky.lerp(foot,.5).is_equal_approx(mid),"Camera ignored the displayed flight position")
 check(game.pick(foot)!=10,"Ground indicator stole an aircraft click")
 var actual_hud=game.hud
 var ink=PlaneMarkerInk.new()
 game.hud=ink
 game.draw_plane_ground(sky,foot)
 check(ink.lines==0 and ink.circles.size()==2 and ink.circles[0][0]==foot,"Aircraft selection drew a tether or lost its subtle contact point")
 ink.circles.clear()
 game.draw_plane_ground(foot,foot)
 check(ink.lines==0 and ink.circles.is_empty(),"Landed plane still has a contact point")
 game.hud=actual_hud
 game.groups[KEY_3]=[10,11]
 game.last_group_key=KEY_3
 game.last_group_at=Time.get_ticks_msec()
 game.control_group(KEY_3,false,false)
 check(game.selected==[10,11],"Group recall did not select the deployed aircraft")
 var center=Vector2.ZERO
 for id in [10,11]:
  center+=game.band(game.units[id])[0]+game.proj(game.vis.objs[id].root.position)
 check((center/4.).is_equal_approx(mid),"Group recall centered on shadows alone")
 game.zoom=3.2
 game.center_on(jet)
 check(field.has_point(game.band(jet)[0]-Vector2(0,game.band(jet)[1])),"Clipped the selected plane's health bar")
 # Far from the camera the rig is absent. Approach poses still give
 # the displayed height for both a runway and an open-field landing.
 game.vis.objs.erase(10)
 game.zoom=1.632
 for pose in [.5,4.5]:
  jet[14]=pose
  game.center_on(jet)
  var base=Vector2(jet[3],jet[4])
  check(game.band(jet)[0].is_equal_approx(game.screen(base,3.07)),"Unrendered approach assumed cruise height")
  check(game.screen(base,3.07*.5).is_equal_approx(mid),"Offscreen approach lost its ground reference")
 jet[13]=true
 game.center_on(jet)
 check(game.screen(Vector2(jet[3],jet[4])).is_equal_approx(mid),"Lifted a landed jet")
 check(game.plane_ground(jet)==null,"Parked plane retained its altitude guide")
 game.db.types.apache={"air":true}
 var heli=row(22,"apache")
 check(game.plane_ground(heli)==null,"Fixed-wing guide appeared on a helicopter")
 for child in [game.camera,game.world,game.hud,game.chart,game.dash,game.lens,game.ui]:child.free()
 game.free()

func check_tiles():
 var vis=Tiles.new(root)
 var u=row(10,"road")
 for tick in 6:vis.update(u,.016,tick*.016)
 check(vis.updates==1,"Static road redrawn between snapshots")
 u=u.duplicate()
 vis.update(u,.016,.1)
 check(vis.updates==2,"New snapshot skipped")
 u[14]=1
 vis.update(u,.016,.25,true)
 var frame=vis.objs[10].frame
 vis.update(u,.016,.5)
 check(vis.updates==4 and frame!=vis.objs[10].frame,"Animated variant frozen")
 u=u.duplicate()
 u[14]=0
 vis.update(u,.016,.6)
 check(vis.objs[10].frame==0,"Replay did not restore the road")
 vis.remove(10)
 vis.update(u,.016,.7)
 check(vis.updates==6,"Camera return skipped a rebuilt rig")
 vis.objs[10].root.free()

func check_diagonals():
 var vis=Tiles.new(root)
 vis.shades=[null,null]
 var paint=ShaderMaterial.new()
 paint.shader=vis.HULL_PAINT
 vis.team_mats=[paint]
 vis.burnt=paint
 for k in ["gate","reinforced"]:
  vis.unit_defs[k]={"b":true,"size":1.,"time":6}
  vis.db.catalog[k]=vis.db.catalog.road.duplicate()
  vis.db.catalog[k].ruin={}
 var g=row(21,"gate")
 for frame in range(8,16):
  g[14]=frame
  vis.update(g,.016,0.,true)
  var rig=vis.objs[21]
  var mesh=rig.sprite.mesh
  vis.update(g.duplicate(),.016,.1)
  check(is_equal_approx(absf(rig.shadow.rotation.y),PI*.25),"Diagonal shadow drifted on next snapshot")
  check(mesh==vis.diagonals.mesh(frame),"Uncached diagonal geometry")
  var v=mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]
  var slope=-1 if frame&1 else 1
  var middle=false
  for p in v:
   check(absf(p.x-slope*p.z)<.69,"Wrong diagonal gate rotation")
   if absf(p.z)<1.5 and p.y<1.2:middle=true
  check(middle==not bool(frame&2),"Diagonal gate door disagrees with frame")
  check(vis.damage_point(rig,frame,0).x==10.+slope*2.5,"Damage missed tower")
 var w=row(22,"reinforced")
 w[14]=160 # Opposite diagonal arms
 w[9]=60
 vis.update(w,.016,0.,true)
 var wall=vis.objs[22]
 check(wall.sprite.material_override.get_shader_parameter("blueprint")==true,"Missing diagonal plan")
 w[9]=30
 vis.update(w,.016,0.,true)
 check(wall.sprite.scale.y<1.,"Missing diagonal construction")
 w[9]=0
 w[7]=24
 vis.update(w,.016,0.,true)
 check(wall.damage==3 and wall.sprite.scale.y==1.,"Missing diagonal damage")
 w[14]=0
 w[7]=100
 vis.update(w,.016,0.,true)
 check(wall.sprite.mesh==vis.quad and not wall.angled,"Lost cardinal art after demolition")
 vis.retire({"from":21,"k":"gate","t":0,"seat":0})
 vis.advance_remains(50)
 check(vis.remains.size()==1 and vis.remains[0].sprite.scale.y<.2,"Missing angled rubble")
 vis.clear_ground(12.5,12.5,1.,1.)
 check(vis.remains.size()==1,"Unrelated construction erased gate rubble")
 vis.clear_ground(7.5,12.5,1.,1.)
 check(vis.remains.is_empty(),"Rebuild did not erase gate rubble")
 wall.root.free()

func check_ships():
 var vis=Fleet.new(root)
 for id in [1,2]:
  var u=row(id,"cargo" if id==1 else "ship")
  vis.update(u,.016,0.)
  var rig=vis.objs[id]
  check(is_equal_approx(rig.body.scale.x,vis.CARGO_SCALE if id==1 else 1.20) and vis.db.catalog.cargo.s==1.,"Hull scale leaked")
  check(is_equal_approx(rig.length,5.*(vis.CARGO_SCALE if id==1 else 1.20)),"Displayed hull length was not updated")
  check(vis.naval_ring_radius(rig.length)*2./28.284>=rig.length*.5,"Selection ring covers less than half the displayed hull")
  check(not rig.has("shadow"),"Dark waterline shadow")
  for j in range(1,61):
   var before=rig.root.position.x
   u[3]=10.+.8*j/60.
   u[5]=.25 if (j/6)%2 else -.25
   if id==2 and j==6:u[16]=1
   vis.update(u,1./60.,j/60.)
   check(rig.root.position.x>before and rig.root.position.x<=u[3]+.00001,"Reverse or overshoot")
   check(absf(rig.yaw)<.2,"Abrupt heading change")
  if id==2:check(rig.last==1 and rig.fire<1.,"Ship lost its firing frame while turning")
  check(u[3]-rig.root.position.x<.07,"Too far behind at cruise")
  check(rig.has("trail") and rig.trail.visible and rig.trail.position.x<0. and rig.trail is MeshInstance3D and rig.trail.emitting,"Missing stern foam")
  check(rig.trail.mesh==vis.objs[1].trail.mesh,"Duplicate wake mesh")
  rig.prog=1.
  vis.update(u,.016,1.016)
  check(not rig.trail.visible,"Underwater wake")
  rig.prog=0.
  vis.throttle=true
  vis.update(u,.016,1.032)
  check(not rig.trail.visible and not rig.trail.emitting,"Distant wake left active")
  vis.throttle=false
  vis.update(u,0.,1.032)
  check(is_equal_approx(rig.root.position.x,u[3]),"Paused short of destination")
  u[3]=42.
  vis.update(u,.016,1.048)
  check(rig.root.position.x==42. and not rig.trail.visible,"Motion trail across replay correction")
  for j in 24:
   u[3]+=.02
   vis.update(u,1./60.,1.05+j/60.)
  check(rig.trail.visible,"Wake did not resume")
  for j in 120:vis.update(u,1./60.,1.45+j/60.)
  check(not rig.trail.visible,"Wake did not settle")
 for rig in vis.objs.values():rig.root.free()

func check_airframes():
 var vis=Airframes.new(root)
 var u=row(1,"bomber")
 u[13]=true
 vis.update(u,.016,0.,true)
 var rig=vis.objs[1]
 var scale=rig.body.scale.x
 check(is_equal_approx(rig.body.position.y,.14),"Parked aircraft moved off the apron")
 check(scale*2.<=1.171,"Larger bomber clips the runway opening")
 u[13]=false
 vis.update(u,.016,1.,true)
 check(absf(rig.body.position.y-6.)<=.05,"Cruising rig did not rise to new height")
 check(is_equal_approx(rig.body.scale.x,vis.air_size("bomber")/4.),"Larger bomber did not reach full cruise scale")
 check(rig.body.scale.x>scale,"Larger model never left taxi scale")
 u[14]=.98
 vis.update(u,.016,2.,true)
 check(rig.body.position.y<.18 and is_equal_approx(rig.body.scale.x,scale),"Approaching bomber does not settle into the existing taxi clearance")
 u[14]=2.
 u[13]=true
 vis.update(u,.016,3.,true)
 check(is_equal_approx(rig.body.position.y,0.) and is_equal_approx(rig.body.scale.x,vis.air_size("bomber")/4.),"Open-ground landing lost full model scale")
 check(vis.db.catalog.bomber.s==1. and vis.db.catalog.bomber.footprint==[4.,4.],"Shared source model was mutated")
 rig.root.free()

func _init():
 call_deferred("run")

func run():
 check_selection()
 check_picking()
 check_tiles()
 check_diagonals()
 check_ships()
 check_airframes()
 if not failures:print("Pass: pointer hits, flight framing, diagonal gates and walls, ordered selections, static and animated tiles, ship motion, cargo scale and shared wakes")
 quit(1 if failures else 0)
