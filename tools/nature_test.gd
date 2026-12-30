extends SceneTree

# Use the checked-in nature sheet and a small stand-in fog texture.
class Field extends "res://visuals.gd":
 func _init():
  scene=Node3D.new()
  shadow_plane.size=Vector2.ONE
  shades=[null,null]
  palette=[Color.WHITE]
  var img=Image.create_empty(208,208,false,Image.FORMAT_L8)
  fog=ImageTexture.create_from_image(img)
  load_nature()

var failures=0

class Game extends "res://main.gd":
 var command={}
 func send(data):command=data.data

func check_clicks():
 var game=Game.new()
 for node in [game.camera,game.world,game.hud,game.chart,game.dash,game.lens,game.ui]:game.add_child(node)
 var field=Field.new()
 game.vis=field
 field.visibility=Image.create_empty(208,208,false,Image.FORMAT_L8)
 field.visibility.fill(Color.WHITE)
 var oak=[51,20.5,14.5,1,1.22,1]
 var pine=[52,20.5,13.5,6,.98,1]
 game.index_resources([oak,pine])
 field.plant(pine)
 field.plant(oak)
 var base=Vector2(oak[1],oak[2])
 game.focus=base+Vector2(1.25,-.75)
 # The oak extends left of its trunk. On the right the camera ray
 # crosses an oak branch before reaching the neighboring pine.
 for zoom in [1.4,2.5,6.]:
  game.zoom=zoom
  var left=game.screen(base)+Vector2(-30,-20)*zoom
  var overlap=game.screen(base)+Vector2(20,-25)*zoom
  check(game.pick(left)==51,"Wide oak branch missed")
  check(game.pick(overlap)==51,"Selected the pine through the nearer oak")
  field.visibility.set_pixel(20,14,Color8(108,108,108))
  check(not game.visible_resource(51),"Stale hover can highlight a resource in fog")
  check(game.pick(overlap)==52 and game.pick(left)==-1,"Hidden oak intercepted the click")
  field.visibility.set_pixel(20,14,Color.WHITE)
 game.session={"seat":0}
 game.units={7:[7,"worker",0,base.x-1.,base.y-1.],8:[8,"hq",0],9:[9,"tank",0]}
 # A unit under the canopy remains selectable through its outline.
 game.db={"types":{"worker":{}}}
 var person=Node3D.new()
 field.scene.add_child(person)
 person.position=Vector3(base.x-1.,0.,base.y-1.)
 field.objs[7]={"root":person,"body":Node3D.new()}
 person.add_child(field.objs[7].body)
 check(game.pick(game.proj(person.position+Vector3.UP*.35))==7,"Tree intercepted a worker selection")
 field.remove(7)
 game.state={"breaks":[]}
 game.sound=false
 var point=game.at(game.screen(base,1.5))
 for id in [7,8]:
  game.selected=[id]
  game.field_order(point,51)
  check(game.command.target==51 and game.command.x==2050 and game.command.y==1450,"Resource order missed its root")
  check(game.order_marks.back().point==base,"Resource feedback follows the cursor instead of the source")
 game.selected=[9]
 game.order(point,51)
 check(game.order_marks.back().point==point,"Military movement snapped to a tree")
 game.selected=[7,9]
 game.order(point,51)
 check(game.order_marks.back().point==point,"Mixed formation snapped to a tree")
 game.selected=[7]
 game.attack=true
 game.order(point,51)
 check(game.order_marks.back().point==point,"Attack-move snapped to a tree")
 game.state.breaks=[[float(floori(point.x)+208*floori(point.y))]]
 game.field_order(point,51)
 check(game.command.what=="patch","Tree intercepted an explicit pipeline repair")
 field.detailed_nature=false
 field.plant(oak)
 field.plant(pine)
 check(game.pick(game.screen(base,.5))==51,"Distant sprite lost its click target")
 # Sample opaque and clear regions of the contributor's sheet. At this
 # overlap the cursor is centered on the pine but the oak is in front.
 for zoom in [.45,.8,1.1]:
  game.zoom=zoom
  var crown=game.screen(base)+Vector2(-38,-38)*zoom
  var cross=game.screen(base)+Vector2(20,-43)*zoom
  check(game.pick(crown)==51,"Distant oak crown missed")
  check(game.pick(cross)==51,"Distant click went through the nearer oak")
  check(game.pick(game.screen(base)+Vector2(-50,-65)*zoom)==-1,"Clear atlas pixel intercepted a click")
  field.visibility.set_pixel(20,14,Color8(108,108,108))
  check(game.pick(cross)==52 and game.pick(crown)==-1,"Hidden sprite intercepted a click")
  field.visibility.set_pixel(20,14,Color.WHITE)
 field.remove(52)
 var log_tip=game.screen(base)+Vector2(-68,12)*game.zoom
 game.nodes[51]=oak+[1]
 field.plant(game.nodes[51])
 check(game.pick(log_tip)==51,"Fallen log beyond the crown missed")
 check(game.pick(game.screen(base)+Vector2(-38,-38)*game.zoom)==-1,"Cut tree retained its sprite crown")
 game.state.breaks=[]
 game.field_order(game.at(log_tip),game.pick(log_tip))
 check(game.command.target==51 and game.order_marks.back().point==base,"Gather order missed the log's original tile")
 game.nodes[51]=oak
 field.plant(oak)
 check(game.pick(log_tip)==-1,"Restored tree retained a fallen log")
 # Recycle the same sprite root for an ore deposit, then mine it.
 field.remove(51)
 var ore=[53,base.x,base.y,8,1.22,2]
 game.index_resources([ore])
 field.plant(ore)
 var ridge=game.screen(base)+Vector2(-20,-6)*game.zoom
 check(game.pick(ridge)==53,"Ore ridge missed after sprite reuse")
 game.nodes[53]=ore+[2]
 field.plant(game.nodes[53])
 check(game.pick(ridge)==-1,"Depleted ore retained its full silhouette")
 field.remove(53)
 var bush=[54,base.x,base.y,10,1.22,0]
 game.index_resources([bush])
 field.plant(bush)
 check(game.pick(game.screen(base)+Vector2(-15,-6)*game.zoom)==54,"Berry bush edge missed")
 field.remove(54)
 game.index_resources([oak])
 field.detailed_nature=true
 game.nodes[51]=oak+[1]
 field.plant(game.nodes[51])
 check(game.pick(game.screen(base,.1))==51 and game.pick(game.screen(base,1.5))==-1,"Felled tree kept its crown")
 # The real near geometry now has a recognizable long fallen crown.
 # Probe the interior of an actual leaf triangle beyond the standing
 # candidate strip; it must still select the original immutable root.
 game.zoom=1.4
 var rig=field.objs[51]
 var pose=rig.root.transform*rig.img.transform
 var data=rig.img.mesh.surface_get_arrays(0)
 var verts=data[Mesh.ARRAY_VERTEX]
 var uvs=data[Mesh.ARRAY_TEX_UV]
 var long_point=Vector2.ZERO
 var found_long=false
 for i in range(0,verts.size(),3):
  if uvs[i].x!=field.grove.LEAVES:continue
  var center=(verts[i]+verts[i+1]+verts[i+2])/3.
  if center.dot(field.grove.FALL_AXIS)<1.6:continue
  var click=game.proj(pose*center)
  if absf(click.x-game.screen(base).x)<=68.*game.zoom:continue
  if game.pick(click)!=51:continue
  long_point=click
  found_long=true
  break
 check(found_long,"Long fallen near crown no longer picks its root")
 if found_long:
  game.nodes[51]=oak
  field.plant(oak)
  check(game.pick(long_point)==-1,"Restored standing tree kept its long fallen hit region")
 field.scene.free()
 game.free()

# The distant sheet is real art, not an assumed rectangle. Verify opaque
# interior pixels from every actual imported slot at three camera scales,
# clear pixels outside the forgiving stem region, depletion-stage reuse, and
# a shared opaque pixel from two overlapping trees. These complement the
# original fixed close/far click regressions above and remain strict if a
# new source-backed atlas is eventually reviewed.
func pixel_screen(game,field,node,pixel:Vector2i)->Vector2:
 var rig=field.objs[int(node[0])]
 var uv=(Vector2(pixel)+Vector2(.5,.5))/Vector2(field.nature_frame)
 var base=game.screen(Vector2(node[1],node[2]))
 var span=float(rig.span if rig.has("span") else rig.img.scale.x)
 return base+(uv-Vector2(.5,field.nature.anchor))*span*(20./.7071067811865476)*game.zoom

func mask_points(field,rig)->Array:
 var frame=field.nature_frame
 var origin=rig.sprite_origin
 var result=[]
 # Interior samples, rather than threshold-edge pixels that can vary with
 # filtering. Select actual left/right/top/bottom alpha extrema.
 for y in range(2,frame.y-2,3):
  for x in range(2,frame.x-2,3):
   var p=Vector2i(x,y)
   var a=origin+p
   if not field.nature_mask.get_bitv(a):continue
   if not field.nature_mask.get_bitv(a+Vector2i.RIGHT) or not field.nature_mask.get_bitv(a+Vector2i.LEFT):continue
   if not field.nature_mask.get_bitv(a+Vector2i.UP) or not field.nature_mask.get_bitv(a+Vector2i.DOWN):continue
   if result.is_empty():result=[p,p,p,p]
   else:
    if p.x<result[0].x:result[0]=p
    if p.x>result[1].x:result[1]=p
    if p.y<result[2].y:result[2]=p
    if p.y>result[3].y:result[3]=p
 return result

func mask_at_screen(game,field,node,point:Vector2)->bool:
 var rig=field.objs[int(node[0])]
 var base=game.screen(Vector2(node[1],node[2]))
 var span=float(rig.span if rig.has("span") else rig.img.scale.x)*(20./.7071067811865476)*game.zoom
 var uv=(point-base)/span+Vector2(.5,field.nature.anchor)
 if not Rect2(0.,0.,1.,1.).has_point(uv):return false
 var p=Vector2i(uv*Vector2(field.nature_frame))
 return field.nature_mask.get_bitv(rig.sprite_origin+p)

func check_far_mask_contract(batched=false):
 var game=Game.new()
 for node in [game.camera,game.world,game.hud,game.chart,game.dash,game.lens,game.ui]:game.add_child(node)
 var field=Field.new()
 game.vis=field
 game.units={}
 field.visibility=Image.create_empty(208,208,false,Image.FORMAT_L8)
 field.visibility.fill(Color.WHITE)
 field.detailed_nature=false
 if batched:
  field.crowd=preload("res://crowd.gd").new(field)
  field.scene.add_child(field.crowd)
 game.focus=Vector2(20.5,20.5)
 var base=Vector2(20.5,20.5)
 var count=0
 for key in field.nature.kinds:
  var kind=int(key)
  var id=1000+kind
  for stage in field.nature.kinds[key].size():
   var node=[id,base.x,base.y,kind,1.22,2 if kind==8 else (0 if kind==10 else 1),stage]
   game.index_resources([node])
   field.plant(node)
   var rig=field.objs[id]
   var points=mask_points(field,rig)
   var label=("batched " if batched else "individual ")+str(kind)+"/"+str(stage)
   if batched:
    var leaves=field.crowd.leaves
    var slot=int(field.nature.kinds[key][stage])
    var cols=int(field.nature.cols)
    var scale=float(node[4])*(1. if node[5]==1 else .82)
    var row=leaves.slot(rig.spots[1][1])
    check(rig.at.is_equal_approx(Vector3(base.x,0.,base.y)) and is_equal_approx(float(rig.span),scale*float(field.nature.span)),"Batched rig has wrong root or span "+label)
    check(rig.spots[1][0]==leaves and leaves.used==1 and leaves.mesh.visible_instance_count==1 and row==0,"Batched stage leaked or duplicated an atlas row "+label)
    check(is_equal_approx(leaves.transforms[row].basis.x.z,float(slot%cols)*TAU/cols) and is_equal_approx(leaves.customs[row].r,floorf(float(slot)/cols)) and is_equal_approx(leaves.customs[row].a,scale),"Batched visible atlas frame disagrees with native alpha slot "+label)
   check(not points.is_empty(),"No opaque interior in far sprite "+label)
   if points.is_empty():continue
   count+=1
   for zoom in [.45,.8,1.1]:
    game.zoom=zoom
    for p in points:
     var pixel=pixel_screen(game,field,node,p)
     check(mask_at_screen(game,field,node,pixel),"Interior alpha coordinate was not projected precisely "+label)
     check(game.pick(pixel)==id,"Actual far alpha did not pick its own resource "+label+" zoom "+str(zoom))
    var clear=Vector2i(2,clampi(roundi(float(field.nature.anchor)*field.nature_frame.y),1,field.nature_frame.y-2))
    if field.nature_mask.get_bitv(rig.sprite_origin+clear):clear.x=field.nature_frame.x-3
    var clear_at=pixel_screen(game,field,node,clear)
    check(not mask_at_screen(game,field,node,clear_at),"No clear alpha outside forgiving stem "+label)
    check(game.pick(clear_at)==-1,"Clear distant pixel intercepted resource pick "+label)
    field.visibility.set_pixel(20,20,Color8(108,108,108))
    check(game.pick(pixel_screen(game,field,node,points[0]))==-1,"Fog leaked actual distant alpha "+label)
    field.visibility.set_pixel(20,20,Color.WHITE)
  field.remove(id)
 check(count==28,"Not all native distant sprite stages were exercised")
 if batched:
  check(field.crowd.leaves.used==0 and field.crowd.leaves.mesh.visible_instance_count==0 and field.crowd.shadows.used==0,"Pan leaked a batched far resource or shadow row")
 var back=[61,20.5,20.5,1,1.22,1]
 var front=[62,21.5,21.5,1,1.22,1]
 game.index_resources([back,front])
 field.plant(front)
 field.plant(back)
 game.zoom=1.1
 var front_rig=field.objs[62]
 var found=false
 var overlap=Vector2.ZERO
 for y in range(2,field.nature_frame.y-2,3):
  if found:break
  for x in range(2,field.nature_frame.x-2,3):
   var p=Vector2i(x,y)
   if not field.nature_mask.get_bitv(front_rig.sprite_origin+p):continue
   var click=pixel_screen(game,field,front,p)
   if mask_at_screen(game,field,front,click) and mask_at_screen(game,field,back,click):
    overlap=click
    found=true
    break
 check(found,"No actual overlapping two-tree alpha point")
 if found:
  # Equal model and scale, but front anchor is farther down the screen,
  # so at a shared opaque pixel its sprite height is strictly greater.
  check(game.pick(overlap)==62,"Far overlap selected the obscured tree")
  field.visibility.set_pixel(21,21,Color8(108,108,108))
  check(game.pick(overlap)==61,"Fogged near tree hid visible overlapping tree")
  if batched:
   field.remove(62)
   var back_rig=field.objs[61]
   check(field.crowd.leaves.slot(back_rig.spots[1][1])==0 and field.crowd.leaves.used==1 and game.pick(overlap)==61,"Compacting the visible atlas batch broke the remaining tree pick")
 field.scene.free()
 game.free()

func check(ok,message):
 if not ok:
  failures+=1
  printerr(message)

func check_canopies():
 var field=Field.new()
 var grove=preload("res://nature.gd").new(field.fog)
 field.grove=grove
 field.crowd=preload("res://crowd.gd").new(field)
 field.scene.add_child(field.crowd)
 var masks=[]
 for kind in [1,5,11]:
  var mat=grove.canopy(kind)
  var img=mat.albedo_texture.get_image()
  check(img.has_mipmaps() and not img.get_data() in masks,"Missing or duplicate canopy mask")
  masks.append(img.get_data())
  var edge=0.
  var center=Vector2.ZERO
  var weight=0.
  for y in img.get_height():
   for x in img.get_width():
    var alpha=img.get_pixel(x,y).a
    if x==0 or y==0 or x==img.get_width()-1 or y==img.get_height()-1:edge=maxf(edge,alpha)
    weight+=alpha
    center+=Vector2(x+.5,y+.5)*alpha
  check(edge==0. and weight>0.,"Empty or clipped canopy shadow")
  var origin=grove.AWAY*grove.SHADOW_OFFSET
  var uv=Vector2(.5,.5)-origin/grove.SHADOW_SPAN
  check(img.get_pixelv(Vector2i(uv*Vector2(img.get_size()))).a>.4,"Shadow detached from trunk")
  var ground=origin+(center/maxf(weight,.001)/Vector2(img.get_size())-Vector2(.5,.5))*grove.SHADOW_SPAN
  check(ground.x<-.4 and ground.y>.1,"Shadow mass toward sun")
  var tree=[kind,11.5,14.5,kind,1.2,1]
  field.plant(tree)
  var spot=field.objs[kind].spots[0]
  var batch=spot[0]
  check(batch.paint==mat and batch.shape==field.shadow_plane,"Wrong canopy batch")
  field.plant(tree+[1])
  check(spot[1] in batch.free and field.objs[kind].spots[0][0]==field.crowd.shadows,"Stump leaked canopy")
  field.plant(tree)
  check(field.objs[kind].spots[0]==spot and batch.free.is_empty(),"Rollback lost canopy slot")
  field.detailed_nature=false
  field.plant(tree)
  check(spot[1] in batch.free and field.objs[kind].spots[0][0]==field.crowd.shadows,"Strategic tree retained canopy")
  field.detailed_nature=true
  field.plant(tree)
  field.remove(kind)
  check(batch.free.size()==1 and batch.used==0 and batch.mesh.visible_instance_count==0,"Pan leaked a shadow slot")
 for kind in [0,2,3,4,6,7,12,13]:grove.canopy(kind)
 check(grove.canopies.size()==3,"A tree variant allocated another shadow mask")
 field.scene.free()

func check_reuse():
 var field=Field.new()
 var oak=[51,20.5,14.5,1,1.22,1]
 var ore=[52,84.5,83.5,8,.91,2,2]
 var grid=preload("res://resource_grid.gd").new([oak,ore])
 var size=Vector2(1280,720)
 var center=size*.5
 grid.sync(field,grid.original,center-grid.positions[51]*1.632,size,1.632)
 var tree=field.objs[51]
 var canopy=tree.img.mesh
 var pose=tree.img.transform
 var shade=tree.shadow.transform
 check(tree.shadow.material_override==field.grove.canopy(1),"Standing oak missing shade")
 # Harvest and rollback must update an existing root even at fixed zoom.
 field.plant(oak+[1])
 check(field.objs[51].img==tree.img and tree.img.mesh==field.grove.model(1,1),"Felling replaced the tree instance or kept its canopy")
 check(tree.shadow.material_override==field.shades[0] and tree.shadow.scale.x<shade.basis.get_scale().x,"Stump kept full crown shadow")
 field.plant(oak)
 check(tree.img.mesh==canopy and tree.shadow.transform==shade,"Restored tree kept its stump")
 # Reuse the same two children for a distant, partly mined deposit.
 grid.sync(field,grid.original,center-grid.positions[52],size,1.)
 var rock=field.objs[52]
 check(not field.objs.has(51) and rock.root==tree.root and rock.root.visible,"Pan left a stale tree or allocated another root")
 check(rock.root.position==Vector3(ore[1],0.,ore[2]) and rock.img.mesh==field.quad and rock.img.rotation.y==0.,"Distant ore retained tree pose")
 check(rock.shadow.material_override==field.shades[0],"Ore inherited tree shade")
 var frame=rock.img.material_override
 field.plant(ore.slice(0,6))
 check(rock.img.material_override!=frame,"Restored ore kept depleted sprite")
 grid.sync(field,grid.original,center-grid.positions[51]*1.632,size,1.632)
 check(tree.img.mesh==canopy and tree.img.material_override==field.grove.material and tree.img.transform.is_equal_approx(pose),"Return pan retained sprite or wrong tree scale")
 check(tree.shadow.transform==shade and field.scene.get_child_count()==1,"Pan changed the tree shadow or leaked roots")
 field.remove(51)
 check(not tree.root.visible and not field.objs.has(51),"Removed resource still visible or selectable")
 # A large camera jump cannot leave a map's worth of hidden nodes.
 for id in field.SPARE_PLANT_LIMIT+1:field.plant([id,1.5+id,3.5,1,1.,1])
 var excess=field.objs[field.SPARE_PLANT_LIMIT].root
 for id in field.SPARE_PLANT_LIMIT+1:field.remove(id)
 check(field.spare_plants.size()==field.SPARE_PLANT_LIMIT and excess.is_queued_for_deletion(),"Resource cache did not release excess roots")
 field.fx=[]
 field.reset()
 check(field.spare_plants.is_empty() and tree.root.is_queued_for_deletion(),"Old map retained cached resources")
 field.scene.free()

func check_wells(field):
 var tile=Vector2i(17,22)
 field.visibility=Image.create_empty(208,208,false,Image.FORMAT_L8)
 field.visibility.set_pixelv(tile,Color.WHITE)
 var deposit=[17.5,22.5,4800.,4800.]
 field.update_wells([deposit])
 var rig=field.wells[tile]
 check(rig.root.position.is_equal_approx(Vector3(17.5,.009,22.5)),"Misaligned oil field")
 check(rig.body.layers==1 and rig.body.material_override==field.grove.material,"Oil outline or fog")
 var full=rig.body.mesh
 var stages={}
 for pair in [[4800,3],[3201,3],[3200,2],[1601,2],[1600,1],[1,1],[0,0]]:
  deposit[2]=pair[0]
  field.update_wells([deposit])
  check(field.wells[tile].body==rig.body and rig.level==pair[1],"Reserve gauge threshold")
  var mesh=rig.body.mesh
  stages[mesh]=true
  var bounds=mesh.get_aabb()
  check(bounds.position.x>=-1.5 and bounds.position.z>=-1.5 and bounds.end.x<=1.5 and bounds.end.z<=1.5,"Oil pad overflow")
  var data=mesh.surface_get_arrays(0)
  check(mesh.get_surface_count()==1 and data[Mesh.ARRAY_VERTEX].size()<=1800,"Oil geometry budget")
  var gold=0
  for c in data[Mesh.ARRAY_COLOR]:
   if c.a!=0.:
    check(false,"Wellhead bends in the wind")
    break
   if c.r>.95 and c.g>.6 and c.b<.3:gold+=1
  check(gold==36*pair[1],"Gauge does not match stock")
 check(stages.size()==4 and rig.body.mesh.get_aabb().end.y<.3,"Missing sealed well")
 field.visibility.set_pixelv(tile,Color8(108,108,108))
 field.update_wells([])
 check(field.wells.has(tile) and rig.level==0,"Forgot last observed well under fog")
 field.visibility.set_pixelv(tile,Color.WHITE)
 deposit[2]=4800
 field.update_wells([deposit])
 check(rig.body.mesh==full,"Replay failed to restore full well")
 field.update_wells([])
 check(field.wells.is_empty() and rig.root.is_queued_for_deletion(),"Wellhead overlaps visible pump")
 field.update_wells([deposit])
 field.visibility.fill(Color.WHITE)
 field.update_wells([[17.5,22.5,0.,4800.],[7.5,8.5,1200.,4800.]],true)
 check(field.wells[tile].level==0 and field.wells.size()==2,"Missing full vision wells")
 field.update_wells([[7.5,8.5,1200.,4800.]],true)
 field.visibility.fill(Color.BLACK)
 field.update_wells([])
 check(field.wells.keys()==[tile] and field.wells[tile].level==3,"Did not restore scouted gauge after full vision")
 field.visibility.fill(Color.WHITE)
 field.update_wells([[17.5,22.5,0.,4800.]],true)
 field.update_wells([])
 check(field.wells.is_empty(),"Restored an obsolete well in current sight")

# The cut should leave each trunk where it grew, including both date palms.
func check_timber(grove,kind):
 var feet={}
 for stage in 2:
  var data=grove.model(kind,stage).surface_get_arrays(0)
  var foliage=0
  var reach=0.
  var bark={}
  for i in data[Mesh.ARRAY_VERTEX].size():
   var p=data[Mesh.ARRAY_VERTEX][i]
   var surface=data[Mesh.ARRAY_TEX_UV][i].x
   if surface==grove.BARK_GRAIN and absf(p.y)<.01:
    # Shortening the leaning palm can change the last bit of its axis.
    bark[p.snapped(Vector3.ONE*.0001)]=true
   if stage and surface==grove.LEAVES:
    foliage+=1
    reach=maxf(reach,p.dot(grove.FALL_AXIS))
    if p.y<-.02 or p.y>.32:
     check(false,"Floating or buried cut branches "+str(kind))
     break
  if not stage:
   feet=bark
   check(feet.size()>=(12 if kind==13 else 6),"Missing trunk base "+str(kind))
  else:
   check(bark.has_all(feet.keys()),"Moved trunk or roots after felling "+str(kind))
   check(foliage>0,"No fallen foliage "+str(kind))
   check(reach>1.5 and reach<2.95,"Fallen crown does not read as a long grounded stem "+str(kind))

func check_harvest(grove):
 var grain=grove.material.get_shader_parameter("grain")
 check(grain is ImageTexture and grain.get_image().has_mipmaps(),"Missing filtered surface grain")
 var shrub=PackedVector3Array()
 var previous={}
 var full_fruit_count=0
 var previous_veins=INF
 var gravel=PackedVector3Array()
 for stage in 3:
  var data=grove.model(10,stage).surface_get_arrays(0)
  var leaves=PackedVector3Array()
  var fruit={}
  for i in data[Mesh.ARRAY_VERTEX].size():
   var v=data[Mesh.ARRAY_VERTEX][i]
   if data[Mesh.ARRAY_TEX_UV][i].x==grove.LEAVES:leaves.append(v)
   elif data[Mesh.ARRAY_COLOR][i].a>0.:fruit[v]=true
  if stage==0:
   shrub=leaves
   full_fruit_count=fruit.size()
  if stage==2:check(fruit.size()<full_fruit_count*.16,"Last berry stage still looks full")
  check(leaves==shrub and leaves.size()>0,"Picking moved the shrub")
  check(not fruit.is_empty() and (stage==0 or previous.has_all(fruit.keys()) and previous.size()>fruit.size()),"Picking moved or added fruit")
  previous=fruit
  var ore=grove.model(8,stage).surface_get_arrays(0)
  var chips=PackedVector3Array()
  var veins=0
  for i in ore[Mesh.ARRAY_VERTEX].size():
   var uv=ore[Mesh.ARRAY_TEX_UV][i]
   if uv.x!=grove.STONE or ore[Mesh.ARRAY_COLOR][i].a!=0.:
    check(false,"Ore changed material or bends in the wind")
    break
   if uv.y>.4:veins+=1
   var point=ore[Mesh.ARRAY_VERTEX][i]
   if Vector2(point.x,point.z).length()>.84:chips.append(point)
  if stage==0:gravel=chips
  check(veins>0 and veins<previous_veins and chips==gravel and not chips.is_empty(),"Missing or unchanged seams, or displaced outer gravel")
  previous_veins=veins

# The source swatches retain distinct texture relief at game resolution.
# Every mesh still uses the original geometry, material surface and wind
# data: UV2 simply chooses the new paint detail for an existing face.
func check_painted(grove,field):
 var bank=grove.material.get_shader_parameter("painted_detail")
 check(grove.material.get_shader_parameter("paint_ready")==true,"Paint bank did not import")
 check(bank is Texture2DArray,"Missing shared texture array")
 if bank is Texture2DArray:
  check(bank.get_layers()==grove.PAINT_LAYERS and bank.get_width()==grove.PAINT_SIDE and bank.get_height()==grove.PAINT_SIDE,"Paint layer dimensions")
  check(grove.make_paint()==bank and field.grove.make_paint()==bank,"Paint array duplicated between groves")
 var source=load(grove.PAINT_SOURCE) as Texture2D
 check(source!=null,"Missing original paint atlas")
 if source:
  var layers=grove.prepare_paint_images(source.get_image())
  check(layers.size()==grove.PAINT_LAYERS,"Wrong number of source swatches")
  var signatures=[]
  for image in layers:
   check(image.has_mipmaps() and image.get_size()==Vector2i.ONE*grove.PAINT_SIDE,"Paint layer mipmaps or size")
   var data=image.get_data()
   var total=Vector3.ZERO
   var lo=255
   var hi=0
   for i in range(0,grove.PAINT_SIDE*grove.PAINT_SIDE*3,3):
    total+=Vector3(data[i],data[i+1],data[i+2])
    lo=mini(lo,mini(data[i],mini(data[i+1],data[i+2])))
    hi=maxi(hi,maxi(data[i],maxi(data[i+1],data[i+2])))
   var mean=total/float(grove.PAINT_SIDE*grove.PAINT_SIDE)
   check(mean.x>=100. and mean.y>=100. and mean.z>=100. and mean.x<=155. and mean.y<=155. and mean.z<=155.,"Paint swatch shifts base palette")
   check(hi-lo>=40,"Paint swatch lacks texture contrast")
   var fingerprint=data.hex_encode().sha256_text()
   check(not fingerprint in signatures,"Duplicate paint swatches")
   signatures.append(fingerprint)
 var foliage_layers={0:0,1:1,2:2,3:0,4:4,5:5,6:4,7:3,10:7,11:6,12:6,13:6}
 for kind in range(14):
  if kind==9:continue
  if kind==8 or kind==10:
   for stage in 3:check_paint_faces(grove,kind,stage,foliage_layers)
  else:
   for stage in 2:check_paint_faces(grove,kind,stage,foliage_layers)
 # Oil casing remains the previous painted-metal palette and exact reserve
 # gauge, never sampling leaves or bark.
 for stage in 4:
  var data=grove.model(grove.WELL,stage).surface_get_arrays(0)
  for uv in data[Mesh.ARRAY_TEX_UV2]:
   check(uv==Vector2.ZERO,"Oil gauge inherited resource paint")

func check_paint_faces(grove,kind,stage,foliage_layers):
 var data=grove.model(kind,stage).surface_get_arrays(0)
 var layer_uv=data[Mesh.ARRAY_TEX_UV2]
 var surfaces=data[Mesh.ARRAY_TEX_UV]
 var colors=data[Mesh.ARRAY_COLOR]
 check(layer_uv.size()==surfaces.size() and layer_uv.size()==data[Mesh.ARRAY_VERTEX].size(),"Paint UV does not match mesh")
 if layer_uv.size()!=surfaces.size():return
 var bark_layer=10 if kind>=11 else (9 if kind in [4,5,6] else 8)
 var bark=0
 var leaves=0
 var ore_seams=0
 var berries=0
 var cut_wood=0
 for i in layer_uv.size():
  var paint=int(layer_uv[i].x)-1
  check(layer_uv[i].x==float(paint+1) and paint>=-1 and paint<grove.PAINT_LAYERS,"Invalid paint layer")
  if i%3!=0:check(layer_uv[i]==layer_uv[i-i%3],"Paint layer varies within face")
  if surfaces[i].x==grove.LEAVES:
   leaves+=1
   check(paint==foliage_layers.get(kind,-2),"Wrong foliage species")
  elif surfaces[i].x==grove.BARK_GRAIN:
   bark+=1
   check(paint==bark_layer,"Wrong bark species")
  elif surfaces[i].x==grove.STONE:
   if surfaces[i].y>.4:
    ore_seams+=1
    check(paint==13,"Steel seam not textured")
   else:check(paint in [12,15],"Rock face has plant material")
  elif kind==10 and colors[i].a>0.:
   berries+=1
   check(paint==14,"Fruit lost its skin texture")
  elif paint==11:cut_wood+=1
 if kind==8:
  check(ore_seams>0,"No painted mineral veins")
 elif kind==10:
  check(bark>0 and leaves>0 and berries>0,"Fruit bush paint missing")
 else:
  check(bark>0 and leaves>0,"Tree paint missing")
  if stage:check(cut_wood>0,"Cut end grain missing")

func _init():
 var book=JSON.parse_string(FileAccess.get_file_as_string("res://data/nature-derived-sprites.json"))
 var field=Field.new()
 check(book.texture=="nature-derived" and field.nature==book and field.textures.nature.resource_path=="res://art/nature-derived.png","Runtime did not load the checked-in derived nature atlas")
 check(field.nature_frame==Vector2i(int(book.side),int(book.side)),"Runtime derived atlas cell dimensions changed")
 var fog=field.fog
 var grove=preload("res://nature.gd").new(fog)
 var start=Time.get_ticks_usec()
 var peak=0
 var count=0
 for key in book.kinds:
  var kind=int(key)
  if kind!=8 and kind!=10:check_timber(grove,kind)
  var previous=INF
  for stage in book.kinds[key].size():
   var label=book.names[key]+" "+str(kind)+" stage "+str(stage)
   var mesh=grove.model(kind,stage)
   var bounds=mesh.get_aabb()
   var data=mesh.surface_get_arrays(0)
   var verts=data[Mesh.ARRAY_VERTEX]
   var triangles=verts.size()/3
   peak=maxi(triangles,peak)
   count+=1
   check(triangles>0 and triangles<=1800 and mesh.get_surface_count()==1,label+" geometry budget")
   var node=[count,11.5,12.5,kind,1.,0 if kind==10 else (2 if kind==8 else 1),stage]
   field.plant(node)
   var rig=field.objs[count]
   var body=rig.img
   var original=body.transform
   var shadow=rig.root.get_child(0)
   check(shadow.position.x<0. and shadow.position.z>0.,label+" shadow falls toward the sun")
   check(verts==body.mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX],label+" seed changed")
   check(body.layers==1 and body.material_override==field.grove.material,label+" silhouette or shader")
   field.detailed_nature=false
   field.plant(node)
   var rect=body.material_override.get_shader_parameter("rect")
   var slot=roundi(rect.x*book.cols)+roundi(rect.y*book.rows)*int(book.cols)
   check(body.mesh==field.quad and slot==int(book.kinds[key][stage]),label+" distant frame")
   field.detailed_nature=true
   field.plant(node)
   check(body.mesh==field.grove.model(kind,stage) and body.transform.is_equal_approx(original),label+" zoom changed pose")
   check(rig.root.position==Vector3(11.5,0.,12.5) and rig.root.get_child_count()==2,label+" placement")
   check(mesh==grove.model(kind,stage),label+" cache miss")
   check(bounds.position.y>=-.21 and bounds.position.y<.01 and bounds.end.y<=3.,label+" off ground")
   check(bounds.size.x<3. and bounds.size.z<3.,label+" too wide")
   for normal in data[Mesh.ARRAY_NORMAL]:
    if not normal.is_finite() or normal.length_squared()<.98:
     check(false,label+" invalid normal")
     break
   if kind==10:
    var fruit=0
    for c in data[Mesh.ARRAY_COLOR]:
     if c.r>.75 and c.g<.35:fruit+=1
    check(fruit>0 and fruit<previous,label+" fruit count")
    previous=fruit
   else:
    check(bounds.end.y<previous,label+" did not shrink")
    if stage and kind!=8:check(bounds.end.y<.35,label+" standing after cut")
    previous=bounds.end.y
 check(grove.models.size()==count,"Missing nature stages")
 check(grove.material.get_shader_parameter("sight")==fog,"Lost battlefield visibility")
 print("Built ",count," shared nature meshes twice in ",(Time.get_ticks_usec()-start)/1000," ms, peak ",peak," triangles")
 check_harvest(grove)
 check_painted(grove,field)
 check_wells(field)
 check_clicks()
 check_far_mask_contract()
 check_far_mask_contract(true)
 check_reuse()
 check_canopies()
 field.scene.free()
 if not failures:print("Pass: resource reuse, harvest continuity, 16 shared painted material layers, rock veins, grain, canopy masks and batches, oil gauges, dry caps, fog memory, replay, mesh and all 28 native alpha-mask stage picks in individual and production batches, resource orders")
 quit(1 if failures else 0)
