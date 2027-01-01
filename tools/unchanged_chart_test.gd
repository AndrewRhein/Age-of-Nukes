extends SceneTree
# Real native CanvasItem callback scheduling and actual ordered chart draw
# records, against generated local bridge snapshots. No GPU/FPS claim.
const Game=preload("res://main.gd")
const Deck=preload("res://command.gd")
const Intake=preload("res://intake.gd")
const Visuals=preload("res://visuals.gd")
const Terrain=preload("res://terrain.gd")
class Art:
 var mapn=0
 var textures={}
 var visibility
 var mini
 var shade
 var palette=[]
 var forest
 var objs={}
 func battlefield(info,_surface,_atmosphere):
  mapn=int(info.n)
  var raw=Marshalls.base64_to_raw(info.terrain)
  var img=Terrain.preview(raw,mapn,Terrain.style(info))
  forest=Visuals.Forest.new(img,info.nodes,false)
  mini=forest.texture
  visibility=Image.create_empty(mapn,mapn,false,Image.FORMAT_L8)
  shade=null
  palette.clear()
  for i in info.players.size():palette.append(Color.from_hsv(float(i)/info.players.size(),.8,.9))
 func set_fog(raw,mask):
  visibility=Image.create_from_data(mapn,mapn,false,Image.FORMAT_L8,Marshalls.base64_to_raw(raw))
  var image=Image.create_from_data(mapn,mapn,false,Image.FORMAT_LA8,Marshalls.base64_to_raw(mask))
  if shade:shade.update(image)
  else:shade=ImageTexture.create_from_image(image)
 func show_fog(sight,_light,veil):
  visibility=sight
  if shade:shade.update(veil)
  else:shade=ImageTexture.create_from_image(veil)
 func update_wells(_deposits,_god):pass
 func remove(id):objs.erase(id)
 func retire(_f):pass
 func plant(_n):pass
 func update(_u,_dt,_clock,_intel):pass

# Existing UI atlas assets only; world rigs remain mocked. The actual
# civilian native panel draws on its CanvasItem below.
class PanelArt extends Art:
 func _init():
  for k in ["flags","icons","people","town","armor","defense","fighters","fleet","planes","ships","tanks","warships","poses-aviation","poses-layers"]:
   if ResourceLoader.exists("res://art/"+k+".webp"):textures[k]=load("res://art/"+k+".webp")
 func model_for(_k,_civ,_seat=-1):return {}
 func seat_hero(_seat):return {"name":"Civilian fixture","heroModel":-1}

# Capture the actual static chart's ordered CanvasItem operations with the
# same texture object IDs. The real chart and lens also draw in native nodes.
class Ink:
 var ops=[]
 func draw_texture_rect(tex,rect,tiled):ops.append(["texture_rect",tex.get_instance_id(),rect,tiled])
 func draw_rect(r,c,fill=true,w=-1.):ops.append(["rect",r,c,fill,w])
 func draw_line(a,b,c,w=-1.,aa=false):ops.append(["line",a,b,c,w,aa])
 func draw_circle(p,r,c):ops.append(["circle",p,r,c])
 func draw_arc(p,r,a,b,count,c,w,aa):ops.append(["arc",p,r,a,b,count,c,w,aa])
 func draw_colored_polygon(p,c):ops.append(["polygon",p,c])
 func draw_polyline(p,c,w=-1.,aa=false):ops.append(["polyline",p,c,w,aa])
 func draw_set_transform_matrix(t):ops.append(["matrix",t])
 func draw_texture(tex,p):ops.append(["texture",tex.get_instance_id(),p])
 func draw_set_transform(p,rot=0.,scale=Vector2.ONE):ops.append(["transform",p,rot,scale])
 func draw_multiline_colors(p,c,w):ops.append(["multiline",p,c,w])
 func fingerprint():return var_to_bytes(ops).hex_encode().sha256_text()

class PanelInk extends Ink:
 func draw_string(font,pos,s,align,w,fs,c):ops.append(["string",font.get_instance_id(),pos,s,align,w,fs,c])
 func draw_texture_rect_region(tex,rect,source,tint=Color.WHITE,_transpose=false,_clip_uv=true):ops.append(["region",tex.get_instance_id(),rect,source,tint])
 func draw_dashed_line(a,b,c,w=-1.,dash=2.,aligned=true):ops.append(["dashed",a,b,c,w,dash,aligned])

class NativeChart extends Game:
 var chart_calls=0
 var dash_calls=0
 var lens_calls=0
 var chart_usec=0
 var capture=false
 var last_chart_hash=""
 var last_lens_hash=""
 func _ready():set_process(false)
 func _process(_dt):pass
 func refresh():pass
 func move_camera():pass
 func record_chart():
  var ink=Ink.new()
  var old=deck.h
  deck.h=ink;deck.draw_chart();deck.h=old
  return ink.fingerprint()
 func reference_chart():
  # Rebuild independently so comparing to a stale retained cache cannot
  # mask missed invalidation. Restore the production cache afterwards.
  var prior=[deck.marker_batches,deck.marker_center,deck.marker_mode,deck.marker_edge,deck.supply_lines,deck.supply_colors,deck.supply_center,deck.supply_edge,deck.supply_revision,deck.supply_sight_id]
  var supply_prior=[deck.supply_tiles,deck.supply_known]
  var marker_prior=[deck.marker_source,deck.marker_seat,deck.marker_palette,deck.marker_reusable]
  deck.marker_batches=[];deck.marker_center=null
  deck.supply_tiles=PackedInt32Array();deck.supply_known=PackedByteArray()
  deck.supply_lines=PackedVector2Array();deck.supply_colors=PackedColorArray();deck.supply_center=null
  var result=record_chart()
  deck.marker_batches=prior[0];deck.marker_center=prior[1];deck.marker_mode=prior[2];deck.marker_edge=prior[3]
  deck.marker_source=marker_prior[0];deck.marker_seat=marker_prior[1];deck.marker_palette=marker_prior[2];deck.marker_reusable=marker_prior[3]
  deck.supply_tiles=supply_prior[0];deck.supply_known=supply_prior[1]
  deck.supply_lines=prior[4];deck.supply_colors=prior[5];deck.supply_center=prior[6];deck.supply_edge=prior[7];deck.supply_revision=prior[8];deck.supply_sight_id=prior[9]
  return result
 func record_lens():
  var ink=Ink.new()
  var old=deck.h
  deck.h=ink;deck.draw_lens();deck.h=old
  return ink.fingerprint()
 func chart_sample():
  if page!="game" or not state or not deck:return
  var t=Time.get_ticks_usec()
  on_canvas(chart,deck.draw_chart)
  chart_usec+=Time.get_ticks_usec()-t
  chart_calls+=1
  if capture:last_chart_hash=record_chart()
 func lens_sample():
  lens_calls+=1
  if page=="game" and state:on_canvas(lens,deck.draw_lens)
  if capture and page=="game" and state:last_lens_hash=record_lens()
 func dash_sample():dash_calls+=1
 func setup_fixture(info,news,panel=false):
  vis=PanelArt.new() if panel else Art.new()
  db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json")) if panel else {"types":{"hq":{"b":true,"category":"Civil"},"home":{"b":true,"category":"Civil"},"worker":{"category":"Civil"}}}
  add_child(world);add_child(camera)
  var layer=CanvasLayer.new();add_child(layer)
  glass=SubViewport.new();glass.transparent_bg=true;glass.disable_3d=true;glass.gui_disable_input=true
  glass.render_target_update_mode=SubViewport.UPDATE_DISABLED
  add_child(glass);glass.add_child(chart);glass.add_child(dash)
  pane=TextureRect.new();pane.texture=glass.get_texture()
  layer.add_child(pane);layer.add_child(lens);layer.add_child(hud);layer.add_child(ui)
  for c in [hud,chart,dash,lens,ui]:c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
  deck=Deck.new(self)
  chart.draw.connect(chart_sample)
  dash.draw.connect(dash_sample)
  lens.draw.connect(lens_sample)
  # Production init and snapshot entry points, not a fake dirty flag.
  receive(info.duplicate(true))
  var packet=news.duplicate(true);packet.pause=true
  receive(packet);deck.mode=2

 # Exact pre-change scheduler, used only for paired native callback timings.
 func legacy_refresh(dt):
  if not glass:return
  var clean=page=="game" and watch.clean()
  pane.visible=not clean
  lens.visible=not clean
  if monitor:monitor.visible=not clean
  if clean:
   dash_age=1.;chart_age=1.
   return
  var fit=Vector2i(size.ceil())
  if glass.size!=fit:
   glass.size=fit;dash_age=1.;chart_age=1.
  dash_age+=dt;chart_age+=dt
  # Both synthetic timing arms share the current selection signature, so
  # switching schedulers is not itself a neutral-selection change.
  var now=[page,size,showing_menu,deck.tree_open,place,intent,attack,selected.duplicate(),survey,neutral_selection.duplicate(),battle_book.opened]
  if now!=dash_view:
   dash_view=now;dash_age=1.;chart_age=1.
  if chart_age>=.1:
   chart_age=0.;chart.queue_redraw()
   glass.render_target_update_mode=SubViewport.UPDATE_ONCE
  if dash_age>=.1:
   dash_age=0.;dash.queue_redraw()
   glass.render_target_update_mode=SubViewport.UPDATE_ONCE
  lens.queue_redraw()

class NativePanel extends NativeChart:
 var full_reference=false
 var last_panel=[]
 # The reference feeds the exact original full token stream to the same
 # native display `.front`. No network order is issued by this test.
 func display_command_prefix(ids):
  return command_ids(ids) if full_reference else super.display_command_prefix(ids)
 func record_panel():
  var ink=PanelInk.new();var old=deck.h
  deck.h=ink;deck.draw_panel();deck.h=old
  return [ink.ops,deck.buttons.duplicate(true),deck.shortcuts.duplicate(true),deck.hover.duplicate(true),deck.selection_tag,deck.roster_page,deck.page,deck.group.duplicate(),deck.producers.duplicate(),deck.squad_totals.duplicate(true),deck.shape]
 func dash_sample():
  dash_calls+=1
  if page=="game" and state:
   on_canvas(dash,deck.draw_panel)
   last_panel=record_panel()

var failures=0
func check(v,why):
 if not v:failures+=1;printerr("CHART QA: "+why)

func frame(g,dt=.105,old=false):
 if old:g.legacy_refresh(dt)
 else:g.refresh_canvases(dt)
 await process_frame
 await process_frame

func assert_current(g,why):
 check(g.last_chart_hash==g.reference_chart(),why+" ordered chart draw commands")

func changed(g,why,prior):
 await frame(g)
 check(g.chart_calls>prior,why+" must redraw native chart")
 assert_current(g,why)

# The independent forced original chart rebuild above also protects the
# accepted marker-source cache from false reuse on same-tick packets.
func marker_delta(news,rows=[],gone=[]):
 var p=news.duplicate(true)
 p.full=false;p.units=rows.duplicate(true);p.gone=gone.duplicate();p.lost=[];p.drain=[];p.fog="";p.shade=""
 return p

func marker_packet(g,p,why,reuse):
 var batch=g.deck.marker_batches.front()
 var before=g.chart_calls
 g.receive(p)
 if g.deck_due:g.refresh_deck_data();g.deck_due=false
 await changed(g,why,before)
 check(is_same(batch,g.deck.marker_batches.front())==reuse,why+" ordered batch reused only when eligible")
 check(g.deck.marker_source_matches() and not g.deck.marker_reusable,why+" current source and consumed permission")

func marker_behavior(g,news):
 var workers=g.units.values().filter(func(row):return row[1]=="worker")
 var row=workers[0].duplicate(true);var id=int(row[0])
 var stable=0
 for key in g.units:stable=maxi(stable,int(key))
 await marker_packet(g,marker_delta(news),"actual accepted empty marker delta",true)
 # A direct panel refresh without a newly accepted transition remains the
 # original invalidation, despite an unchanged dictionary identity.
 var batch=g.deck.marker_batches.front();var before=g.chart_calls
 g.refresh_deck_data();await changed(g,"direct marker refresh",before)
 check(not is_same(batch,g.deck.marker_batches.front()),"direct refresh must rebuild markers")
 batch=g.deck.marker_batches.front();before=g.chart_calls
 g.deck.update_data();g.chart_dirty=true;await changed(g,"direct legacy deck marker refresh",before)
 check(not is_same(batch,g.deck.marker_batches.front()),"direct deck refresh must rebuild markers")
 var point=g.deck.map_point(Vector2(row[3],row[4])).round()
 var within=row.duplicate(true)
 for dx in [.001,-.001,.002,-.002]:
  within[3]=float(row[3])+dx
  if g.deck.map_point(Vector2(within[3],within[4])).round()==point:break
 check(within[3]!=row[3] and g.deck.map_point(Vector2(within[3],within[4])).round()==point,"actual worker within original rounded point")
 await marker_packet(g,marker_delta(news,[within]),"civilian within-pixel marker delta",true)
 # Existing supply geometry and fog update independently of unit markers.
 var p=marker_delta(news);p.fog=news.fog;p.shade=news.shade
 await marker_packet(g,p,"independent fog replacement with unchanged dots",true)
 var crossing=within.duplicate(true);crossing[3]=float(within[3])+20.
 await marker_packet(g,marker_delta(news,[crossing]),"civilian marker pixel changes",false)
 var owner=crossing.duplicate(true);owner[2]=(int(owner[2])+1)%g.session.players.size()
 await marker_packet(g,marker_delta(news,[owner]),"marker owner changes",false)
 var new_row=owner.duplicate(true);new_row[0]=stable+1
 await marker_packet(g,marker_delta(news,[new_row]),"new marker row",false)
 await marker_packet(g,marker_delta(news,[],[stable+1]),"gone marker row",false)
 var home=g.units.values().filter(func(u):return u[1]=="home")[0].duplicate(true);home[7]=maxf(1.,home[7]-1.)
 await marker_packet(g,marker_delta(news,[home]),"nonworker marker fallback",false)
 var dense=[]
 for u in workers.slice(1,18):
  var changed_row=g.units[int(u[0])].duplicate(true);changed_row[10]=float(changed_row[10])+.01;dense.append(changed_row)
 await marker_packet(g,marker_delta(news,dense),"dense changed marker fallback",false)
 # Eligible coalesced transitions cannot lose source identity; a changed
 # marker followed by an empty delta must never recover an obsolete cache.
 var keep=owner.duplicate(true);keep[10]=float(keep[10])+.03
 batch=g.deck.marker_batches.front();before=g.chart_calls
 g.deck_due=true;g.deck_frame=Engine.get_process_frames();g.receive(marker_delta(news,[keep]));g.receive(marker_delta(news))
 if g.deck_due:g.refresh_deck_data();g.deck_due=false
 await changed(g,"coalesced eligible marker source",before)
 check(is_same(batch,g.deck.marker_batches.front()),"coalesced eligible source lost cache")
 var moved=keep.duplicate(true);moved[4]=float(moved[4])+20.
 batch=g.deck.marker_batches.front();before=g.chart_calls
 g.deck_due=true;g.deck_frame=Engine.get_process_frames();g.receive(marker_delta(news,[moved]));g.receive(marker_delta(news))
 if g.deck_due:g.refresh_deck_data();g.deck_due=false
 await changed(g,"coalesced changed marker then empty",before)
 check(not is_same(batch,g.deck.marker_batches.front()),"empty packet recovered obsolete dots")
 g.units=g.units.duplicate()
 await marker_packet(g,marker_delta(news),"mismatched accepted source fallback",false)
 # Match the existing local native registry writers: explicit invalidation
 # before an in-place row mutation, then an actual empty accepted packet.
 var direct=moved.duplicate(true);direct[3]=float(direct[3])+20.
 g.deck.invalidate_marker_source();g.units[id]=direct
 await marker_packet(g,marker_delta(news),"explicit in-place source invalidation",false)
 var reset=news.duplicate(true);reset.full=true
 await marker_packet(g,reset,"full marker reset",false)
 print("Pass: actual ordered civilian marker reuse, direct refresh, fog and coalesced source fallback")

func sample(file):
 var fixture=JSON.parse_string(FileAccess.get_file_as_string(file))
 var info=fixture.init;var news=fixture.news
 var g=NativeChart.new()
 root.add_child(g);g.setup_fixture(info,news)
 g.capture=true
 await frame(g)
 check(g.chart_calls>0,"actual native CanvasItem chart draw")
 assert_current(g,"opening")
 var original=g.last_chart_hash
 var before=g.chart_calls;var lens_hash=g.last_lens_hash;var lens_before=g.lens_calls
 # Pure camera movement must repaint the dynamic lens, not the chart.
 g.focus+=Vector2(20,16)
 await frame(g)
 check(g.chart_calls==before,"camera changed chart although its static geometry is unchanged")
 check(g.lens_calls>lens_before and g.last_lens_hash!=lens_hash,"camera lens did not update")
 assert_current(g,"camera")
 # Map filter, selection, research browser, layout and cinematic restoration.
 before=g.chart_calls;g.deck.mode=0
 await changed(g,"map filter",before)
 check(g.last_chart_hash!=original,"map mode failed to alter resource chart")
 before=g.chart_calls;g.deck.mode=2
 await changed(g,"restore map filter",before)
 check(g.last_chart_hash==original,"map filter restored different chart")
 before=g.chart_calls;g.size=Vector2(1024,600)
 await changed(g,"resize",before)
 before=g.chart_calls;g.size=Vector2(1920,1080)
 await changed(g,"second resize",before)
 before=g.chart_calls;g.selected=[int(news.units[0][0])]
 await changed(g,"selection view",before)
 before=g.chart_calls;g.deck.tree_open=true
 await changed(g,"open research view",before)
 before=g.chart_calls;g.deck.tree_open=false
 await changed(g,"close research view",before)
 before=g.chart_calls;g.watch.cinematic=true
 await frame(g)
 await frame(g)
 check(g.chart_calls==before,"cinematic presentation repainted hidden chart")
 check(not g.pane.visible and not g.lens.visible,"cinematic visibility changed")
 g.watch.cinematic=false
 await changed(g,"return from cinematic view",before)
 # Actual same-tick packets: changed explored visibility, owner row,
 # lost and restored resource. No invented target selection or orders.
 var packet=news.duplicate(true);packet.pause=true
 var i=packet.units.find_custom(func(u):return u[1]=="worker")
 packet.units[i][2]=(int(packet.units[i][2])+1)%info.players.size()
 packet.units[i][3]+=4.
 var partial=Image.create_empty(info.n,info.n,false,Image.FORMAT_L8)
 partial.fill_rect(Rect2i(0,0,int(info.n)/2,int(info.n)/2),Color8(108,108,108))
 packet.fog=Marshalls.raw_to_base64(partial.get_data())
 var resource=info.nodes.filter(func(n):return n[5]!=1)[0]
 packet.lost=[resource[0]]
 var old_hash=g.last_chart_hash;before=g.chart_calls
 g.receive(packet)
 # First actual queued deck rebuild may be delayed by source's frame
 # coalescing; run the existing one-frame update path before assertion.
 if g.deck_due:
  g.refresh_deck_data();g.deck_due=false
 await changed(g,"same-tick actual fog/ownership/loss packet",before)
 check(g.last_chart_hash!=old_hash,"changed actual visibility/owner marker absent")
 check(not g.nodes.has(int(resource[0])),"lost resource was not removed")
 # Same tick correction restores original supply in the existing registry.
 packet=news.duplicate(true);packet.pause=true;packet.correction={"restored":[resource[0]]}
 before=g.chart_calls;g.receive(packet)
 if g.deck_due:g.refresh_deck_data();g.deck_due=false
 await changed(g,"same-tick actual replay restoration",before)
 check(g.nodes.has(int(resource[0])),"replayed supply was not restored")
 # A delayed deck data rebuild invalidates the chart after its previous
 # repaint, even when no new packet arrives in the frame.
 before=g.chart_calls;g.refresh_deck_data()
 await changed(g,"deferred panel-cache rebuild",before)
 # Actual packet for unpause and then unchanged paused/postgame phase.
 packet=news.duplicate(true);packet.pause=false
 before=g.chart_calls;g.receive(packet)
 if g.deck_due:g.refresh_deck_data();g.deck_due=false
 await changed(g,"actual unpaused packet",before)
 for step in range(1,6):
  packet=news.duplicate(true);packet.pause=false;packet.tick=int(news.tick)+step
  packet.units[i][3]+=step
  before=g.chart_calls;g.receive(packet)
  if g.deck_due:g.refresh_deck_data();g.deck_due=false
  await changed(g,"running successive actual snapshot "+str(step),before)
 packet=news.duplicate(true);packet.pause=true;packet.tick=int(news.tick)+6
 before=g.chart_calls;g.receive(packet)
 if g.deck_due:g.refresh_deck_data();g.deck_due=false
 await changed(g,"actual paused packet",before)
 var ended=packet.duplicate(true);ended.win=0
 before=g.chart_calls;g.receive(ended)
 if g.deck_due:g.refresh_deck_data();g.deck_due=false
 await changed(g,"actual match-ended packet",before)
 before=g.chart_calls
 for n in 5:await frame(g)
 check(g.chart_calls==before,"unchanged ended match keeps chart static")
 assert_current(g,"unchanged ended view")
 # Exact rejoin/new initialization even when page remains game.
 before=g.chart_calls;g.receive(info.duplicate(true));g.receive(packet)
 if g.deck_due:g.refresh_deck_data();g.deck_due=false
 await changed(g,"actual new/rejoin initialization",before)
 before=g.chart_calls;g.deck.mode=2
 await changed(g,"economy chart before paired timings",before)
 if info.n>200:await marker_behavior(g,news)
 g.capture=false
 # The old scheduler and new scheduler both drive real native callbacks.
 # Run alternating 30 redraw intervals, no other changes, repeat 3 times.
 for trial in 3:
  for old in ([true,false] if trial%2==0 else [false,true]):
   var c=g.chart_calls;var d=g.dash_calls;var l=g.lens_calls;var time=g.chart_usec
   for n in 30:await frame(g,.105,old)
   var draws=g.chart_calls-c
   check(draws==(30 if old else 0),"unchanged chart callback count")
   check(g.dash_calls-d==30 and g.lens_calls-l==30,"dynamic panel/lens cadence changed")
   print(JSON.stringify({"map":info.n,"seats":info.players.size(),"workers":news.units.filter(func(u):return u[1]=="worker").size(),"trial":trial+1,"previous":old,"unchangedIntervals":30,"chartDraws":draws,"dashDraws":g.dash_calls-d,"lensDraws":g.lens_calls-l,"chartCpuUsec":g.chart_usec-time}))
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.queue_free()
 await process_frame

func display_prefix_behavior(file):
 var fixture=JSON.parse_string(FileAccess.get_file_as_string(file))
 var info=fixture.init.duplicate(true);info.watch=false
 var g=NativePanel.new();root.add_child(g);g.setup_fixture(info,fixture.news,true);g.mouse=Vector2(-100,-100)
 if not (g.vis.textures.get("flags") is Texture2D):
  check(false,"Import art/flags.webp before comparing native panel draws")
  g.queue_free()
  return
 if g.deck_due:g.refresh_deck_data();g.deck_due=false
 var own_ids=g.units.values().filter(func(u):return g.own(u) and u[1]=="worker").map(func(u):return int(u[0]))
 var foreign=g.units.values().filter(func(u):return not g.own(u)).map(func(u):return int(u[0]))
 var reverse=own_ids.duplicate();reverse.reverse()
 var cases=[[],[99999999],foreign.slice(0,3),own_ids,reverse,foreign.slice(0,2)+[99999999]+own_ids+own_ids.slice(0,2)]
 for ids in cases:
  check(g.display_command_prefix(ids)==g.command_ids(ids).slice(0,1),"display prefix exact original full token ordering/filter")
  g.selected=ids.duplicate();g.dash_age=1.
  var before=g.dash_calls;await frame(g)
  check(g.dash_calls>before,"actual native civilian panel callback")
  var current=g.last_panel
  g.full_reference=true;var original=g.record_panel();g.full_reference=false
  check(current==original and g.selected==ids,"prefix exact native ordered text/draw/button and selection/page identity")
 # The stable negative squad token is covered using isolated copies of
 # actual civilian rows; never modify the live fixture or issue an order.
 var probe=Game.new();probe.session={"seat":g.session.seat}
 for id in own_ids.slice(0,3):probe.units[id]=g.units[id].duplicate(true)
 var a=probe.units[own_ids[0]];var b=probe.units[own_ids[1]]
 a.resize(maxi(a.size(),37));b.resize(maxi(b.size(),37));a[36]=77;b[36]=77
 var staged=[99999999,own_ids[1],own_ids[0],own_ids[2],own_ids[1]]
 check(probe.display_command_prefix(staged)==[-77] and probe.display_command_prefix(staged)==probe.command_ids(staged).slice(0,1),"display squad prefix exact without changing actual dedup stream")
 for node in [probe.camera,probe.world,probe.hud,probe.chart,probe.dash,probe.lens,probe.ui]:node.free()
 if is_instance_valid(probe.civ_files):probe.civ_files.free()
 probe.free()
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.queue_free();await process_frame
 print("Pass: actual native civilian panel ordered draw/selection and empty/stale/foreign/mixed/reverse/duplicate/squad prefix parity")

func _initialize():call_deferred("run")
func run():
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 await sample(dir.path_join("small.json"))
 await sample(dir.path_join("colossal.json"))
 await display_prefix_behavior(dir.path_join("colossal.json"))
 if failures:quit(1)
 else:
  print("Pass: actual static chart redraw scheduling, ordered geometry, same-tick packet/replay/init/resize/filter/selection/cinematic and unchanged dynamic canvases")
  quit()
