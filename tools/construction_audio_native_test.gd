extends SceneTree
# Actual native construction sound QA. Local TCP bridge only; no remote
# relay or combat effects. Source clips and real stereo mixer capture may
# optionally be exported to an isolated local path for release review.
const Cue=preload("res://field_sound.gd")
class Game extends "res://main.gd":
 func _ready():pass
 func _process(_dt):pass
class Art:
 var objs={}
var errors=0
var server=TCPServer.new()
var socket:StreamPeerTCP
var pid=-1
var bytes=PackedByteArray()
var inbox=[]
var serial=500000
func check(ok,why):
 if not ok:errors+=1;printerr("CONSTRUCTION AUDIO: "+why)
func _initialize():run.call_deferred()
func pump():
 if socket==null:
  if server.is_connection_available():socket=server.take_connection()
  return
 socket.poll()
 if socket.get_available_bytes()>0:
  var r=socket.get_data(socket.get_available_bytes())
  if r[0]==OK:bytes.append_array(r[1])
 while bytes.find(10)>=0:
  var split=bytes.find(10)
  var line=bytes.slice(0,split).get_string_from_utf8()
  bytes=bytes.slice(split+1)
  var p=JSON.parse_string(line)
  if p is Dictionary:inbox.append(p)
func read(predicate:Callable)->Dictionary:
 var until=Time.get_ticks_msec()+25000
 while Time.get_ticks_msec()<until:
  pump()
  while not inbox.is_empty():
   var p=inbox.pop_front()
   if p.has("error"):check(false,"Actual bridge: "+str(p.error));return {}
   if predicate.call(p):return p
  await process_frame
 check(false,"Actual bridge reply timed out")
 return {}
func request(packet):socket.put_data((JSON.stringify(packet)+"\n").to_utf8_buffer())
func rows(g,p)->Array:
 var a=p.get("units",[]).duplicate(true)
 if p.has("unitWidth"):check(g.expand_units(a,int(p.unitWidth)),"Actual unit row reconstruction")
 return a
func update(g,p):
 g.units={}
 for u in rows(g,p):g.units[int(u[0])]=u
 g.state=p.duplicate(true)
 g.update_units_in_view()
func builders(g,p,ids=[])->Array:
 return rows(g,p).filter(func(u):return u[1] in ["worker","engineer"] and u[2]==0 and u[11]==2 and not u[13] and u[15]=="build" and (ids.is_empty() or int(u[0]) in ids))
func find_home(hq:Vector2)->Dictionary:
 for radius in [8,10,12,14,16,18,20]:
  for i in 16:
   var pos=hq+Vector2(cos(i*TAU/16),sin(i*TAU/16))*radius
   serial+=1
   request({"op":"check","request":serial,"k":"home","x":pos.x,"y":pos.y})
   var p=await read(func(v):return v.get("check","")=="home" and int(v.get("request",-1))==serial)
   if p.get("valid",false) and not p.get("uncertain",true):return p
 check(false,"No genuine legal home lot")
 return {}
func playing(a):return a.voices.filter(func(v):return v.playing)
func fire(a,g):a.reset();a.scan=0;a.finish_frame(g,.18)
func setup_view(g,viewport):
 root.size=Vector2i(viewport);root.content_scale_size=Vector2i(viewport);g.size=viewport;g.update_units_in_view()
func capture_begin(a)->Array:
 var bus=AudioServer.get_bus_index(Cue.BUS)
 check(bus>=0,"Native Field effects bus missing")
 var capture=AudioEffectCapture.new();capture.buffer_length=10.
 var effect=AudioServer.get_bus_effect_count(bus)
 AudioServer.add_bus_effect(bus,capture)
 return [bus,effect,capture]
func capture_end(tap):AudioServer.remove_bus_effect(tap[0],tap[1])
func capture_frames(tap,seconds)->PackedVector2Array:
 var out=PackedVector2Array();var end=Time.get_ticks_msec()+roundi(seconds*1000.)
 while Time.get_ticks_msec()<end:
  var n=tap[2].get_frames_available()
  if n>0:out.append_array(tap[2].get_buffer(n))
  await create_timer(.016).timeout
 return out
func stereo_energy(samples):
 var e=Vector2.ZERO
 for p in samples:e+=p*p
 return e
func render_wav(samples,path):
 var pcm=PackedByteArray();pcm.resize(samples.size()*4)
 for i in samples.size():
  pcm.encode_s16(i*4,roundi(clampf(samples[i].x,-1.,1.)*32767.));pcm.encode_s16(i*4+2,roundi(clampf(samples[i].y,-1.,1.)*32767.))
 var wav=AudioStreamWAV.new();wav.format=AudioStreamWAV.FORMAT_16_BITS;wav.stereo=true;wav.mix_rate=int(AudioServer.get_mix_rate());wav.data=pcm
 check(wav.save_to_wav(path)==OK,"Native stereo mixer capture export")
func clip_audit(a):
 var fingerprints={};var used=0
 for id in Cue.TAKES.hammer:
  var sample=a.bank[id]
  check(sample is AudioStreamWAV and sample.loop_mode==AudioStreamWAV.LOOP_DISABLED,"Hammer clip must be finite WAV: "+id)
  var pcm=sample.data;var peak=0;var sum=0.
  var path="res://data/hammer_"+id+".bin"
  check(FileAccess.file_exists(path) and pcm==FileAccess.get_file_as_bytes(path),"Actual packaged hammer PCM must be loaded, not fallback: "+id)
  var generated=Cue.hammer_impact(id).data
  check(generated.size()==pcm.size(),"Reproducible original PCM length: "+id)
  var error=0
  if generated.size()==pcm.size():
   for i in range(0,pcm.size(),2):error=maxi(error,absi(generated.decode_s16(i)-pcm.decode_s16(i)))
  # Allow one 16-bit quantization unit on platforms with different libm.
  check(error<=1,"Baked original PCM diverged from generator: "+id)
  print("Hammer bake parity ",id,": maximum PCM difference ",error)
  for i in range(0,pcm.size(),2):
   var q=pcm.decode_s16(i);peak=maxi(peak,absi(q));sum+=float(q)*q
  var h=HashingContext.new();h.start(HashingContext.HASH_SHA256);h.update(pcm);var fingerprint=h.finish().hex_encode()
  check(not fingerprints.has(fingerprint),"Identical hammer take: "+id);fingerprints[fingerprint]=true
  check(peak>=8000 and peak<28000 and pcm.decode_s16(0)==0 and pcm.decode_s16(pcm.size()-2)==0,"Hammer take clipping/DC boundary: "+id)
  check(sample.mix_rate==44100,"Hammer take is not audio-rate PCM: "+id)
  check(sample.get_length()>=.15 and sample.get_length()<=.30,"Hammer tail excessive: "+id)
  used+=pcm.size()
  var rms=linear_to_db(sqrt(sum/(pcm.size()/2.))/32768.)
  print("Hammer source ",id,", ",sample.mix_rate,"Hz, ",sample.get_length(),"s, peak ",peak,", RMS ",rms,"dBFS")
  var prefix=OS.get_environment("AON_HAMMER_CLIPS")
  if not prefix.is_empty():check(sample.save_to_wav(prefix+id+".wav")==OK,"Source clip export")
 check(Cue.TAKES.hammer.size()==6 and fingerprints.size()==6,"Six genuinely different original hammer takes")
 check(used<=150000,"Hammer bank exceeds bounded memory")
func run():
 var g=Game.new();g.page="game";g.sound=true;g.zoom=1.;g.size=Vector2(1600,900);g.vis=Art.new()
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var a=g.desk.cue;a.enabled=true;a.load_bank();clip_audit(a)
 if server.listen(0,"127.0.0.1")!=OK:check(false,"Local TCP listen");finish(g,a);return
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 var token="civilian-construction-audio-qa"
 var deny="globalThis.fetch=async()=>{throw Error('Remote fetch disabled by construction audio QA')}"
 pid=OS.create_process(node,["--import","data:text/javascript,"+deny.uri_encode(),ProjectSettings.globalize_path("res://engine/bridge.mjs"),str(server.get_local_port()),token],false)
 var end=Time.get_ticks_msec()+20000
 while socket==null and Time.get_ticks_msec()<end:pump();await process_frame
 if socket==null:check(false,"Bridge connection");finish(g,a);return
 await read(func(p):return p.get("token","")==token)
 var options={"op":"solo","name":"Workshop QA","civ":0,"map":0,"size":2,"count":2,"seed":194,"level":0,"resources":1,"era":0,"speed":1,"reveal":0,"pop":200,"victory":"conquest","minutes":30}
 request(options);await read(func(p):return p.has("init"))
 request({"op":"speed","speed":1,"pause":true})
 var opening=await read(func(p):return p.has("units") and p.get("pause",false))
 if opening.is_empty():finish(g,a);return
 update(g,opening)
 var hq=Vector2.ZERO;var ids=[]
 for u in g.units.values():
  if u[1]=="hq" and u[2]==0:hq=Vector2(u[3],u[4])
  if u[1]=="worker" and u[2]==0:ids.append(int(u[0]))
 if hq==Vector2.ZERO or ids.size()<4:check(false,"Actual starting HQ/workers");finish(g,a);return
 g.focus=hq;g.update_units_in_view()
 check(g.units.values().filter(func(u):return u[1]=="worker" and u[2]!=0).is_empty(),"Unseen enemy worker leaked into real fog-hidden snapshot")
 g.state.pause=false;fire(a,g);check(playing(a).is_empty() and a.last_heard.is_empty(),"Idle actual workers emitted hammer")
 var site=await find_home(hq)
 if site.is_empty():finish(g,a);return
 ids=ids.slice(0,4)
 request({"op":"command","data":{"kind":"build","what":"home","ids":ids,"target":0,"x":roundi(site.x*100),"y":roundi(site.y*100)}})
 var queued=await read(func(p):return p.has("units") and rows(g,p).any(func(u):return u[1]=="home" and u[2]==0 and Vector2(u[3],u[4]).distance_to(Vector2(site.x,site.y))<.01))
 if queued.is_empty():finish(g,a);return
 update(g,queued);g.state.pause=false;g.focus=Vector2(site.x,site.y);g.update_units_in_view();fire(a,g);check(playing(a).is_empty(),"Queued/not-working foundation emitted hammer")
 request({"op":"speed","speed":1,"pause":false})
 var working=await read(func(p):return p.has("units") and not p.get("pause",true) and builders(g,p,ids).size()>=2)
 if working.is_empty():finish(g,a);return
 var crew=builders(g,working,ids)
 var worker=crew[0]
 print("Actual paid working packet: tick ",working.tick,", ",crew.size()," active builders")
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.focus=Vector2(worker[3],worker[4]);update(g,working);setup_view(g,viewport);fire(a,g)
  check(playing(a).size()==1,"Actual crew did not share one audible cue at "+str(viewport))
  var near=a.voices[0].volume_db;check(near>=-18. and near<=-10.,"Near gain unexpected")
  var dx=.34*viewport.x/(20.*g.zoom)
  g.focus+=Vector2(-dx*.5,dx*.5);g.update_units_in_view();fire(a,g)
  check(a.voices[0].playing and a.voices[0].position.x>viewport.x*.5 and a.voices[0].volume_db<near,"Actual right pan/distance at "+str(viewport))
  g.focus+=Vector2(-viewport.x/(20.*g.zoom),viewport.x/(20.*g.zoom));g.update_units_in_view();fire(a,g);check(playing(a).is_empty(),"Offscreen crew leaked sound")
  print("Native camera ",viewport,", center ",near,"dB")
 # While the real crew is working, exercise pause and Stop before holding
 # the captured work rows for a sustained mixer-only replay.
 g.focus=Vector2(worker[3],worker[4]);update(g,working);fire(a,g);g.sound=false;a.reset();a.finish_frame(g,.18);check(playing(a).is_empty(),"Native mute/reset leaked sound")
 g.sound=true;request({"op":"speed","speed":1,"pause":true})
 var paused=await read(func(p):return p.has("units") and p.get("pause",false))
 check(not paused.is_empty() and builders(g,paused,ids).size()>0,"Pause fixture did not hold live builders")
 update(g,paused);fire(a,g);check(playing(a).is_empty(),"Actual paused builders emitted hammer")
 request({"op":"command","data":{"kind":"stop","ids":ids,"target":0,"x":0,"y":0}});request({"op":"speed","speed":1,"pause":false})
 var stopped=await read(func(p):return p.has("units") and not p.get("pause",true) and builders(g,p,ids).is_empty() and int(p.tick)>int(paused.tick))
 update(g,stopped);fire(a,g);check(playing(a).is_empty(),"Actual Stop emitted hammer")
 # Replay the real visible work snapshot solely in the native mixer. No
 # simulation or newly invented event, just sustained audio observation.
 g.focus=Vector2(worker[3],worker[4]);update(g,working);setup_view(g,Vector2(1600,900));a.reset();a.rng.seed=731;a.hammer_rng.seed=731
 var tap=capture_begin(a);var samples=PackedVector2Array();var onsets=[];var takes=[];var scheduled=[];var last_next=0;var began=Time.get_ticks_msec()
 while Time.get_ticks_msec()-began<6200:
  a.finish_frame(g,.016)
  if a.next.get("hammer",0)!=last_next:
   last_next=a.next.hammer;onsets.append(Time.get_ticks_msec()-began)
   scheduled.append(last_next-Time.get_ticks_msec())
   var voice=playing(a)
   check(voice.size()==1,"Sustained crew exceeded one cue")
   if voice.size()==1:
    for id in Cue.TAKES.hammer:
     if voice[0].stream==a.bank[id]:takes.append(id);break
  var n=tap[2].get_frames_available()
  if n>0:samples.append_array(tap[2].get_buffer(n))
  await create_timer(.016).timeout
 a.reset();capture_end(tap)
 var energy=stereo_energy(samples);check(samples.size()>AudioServer.get_mix_rate()*5 and energy.length()>0.1,"Native real stereo bus capture empty")
 var prefix=OS.get_environment("AON_HAMMER_CAPTURE")
 if not prefix.is_empty():render_wav(samples,prefix)
 print("Native stereo sustained work onsets ",onsets," takes ",takes," captured ",samples.size()," real frames, channel energy ",energy)
 check(onsets.size()>=7 and onsets.size()<=18 and takes.size()==onsets.size(),"Bounded sustained construction activity")
 var intervals=[]
 for i in range(1,onsets.size()):
  intervals.append(onsets[i]-onsets[i-1]);check(intervals[-1]>=330,"Actual hammer onset flood")
  check(takes[i]!=takes[i-1],"Adjacent repeated take at a shuffle boundary")
 check(intervals.max()-intervals.min()>=100,"Fixed machine-like hammer cadence returned")
 # The timer deadline is independent of a busy release runner's frame
 # scheduler; prove the requested interval as well as actual no-flood.
 check(scheduled.min()>=350 and scheduled.max()<=740 and scheduled.max()-scheduled.min()>=100,"Native scheduled hammer envelope or variation")
 var first_bag={}
 for id in takes.slice(0,6):first_bag[id]=true
 check(first_bag.size()==6,"All six takes before cycling")
 # A deterministic local seed proves timing envelopes independently of
 # scheduler jitter. No RNG access or change in the simulation.
 a.rng.seed=411;a.hammer_rng.seed=411
 var ordinary_rng_state=a.rng.state
 var minimum=9999;var maximum=0
 for crew_count in [1,2,100]:
  for i in 256:
   var duration=a.hammer_delay(crew_count)
   minimum=mini(minimum,duration);maximum=maxi(maximum,duration)
   check(duration>=360 and duration<=740,"Local seeded hammer interval out of bounds")
 check(maximum-minimum>250 and Cue.hammer_gain(1)==0. and Cue.hammer_gain(100)<=2. and a.rng.state==ordinary_rng_state,"Crew timing/gain envelope and isolation from other cue RNG")
 # Left/right pan is tested through actual samples, not just coordinates.
 for side in [-1.,1.]:
  g.focus=Vector2(worker[3],worker[4]);update(g,working)
  var dx=side*.34*g.size.x/(20.*g.zoom);g.focus+=Vector2(-dx*.5,dx*.5);g.update_units_in_view();a.reset()
  var pan_tap=capture_begin(a);a.finish_frame(g,.18)
  var pan_samples=await capture_frames(pan_tap,.42);capture_end(pan_tap);a.reset()
  var e=stereo_energy(pan_samples)
  print("Native actual ","left" if side<0 else "right"," hammer channel energy ",e)
  check((e.x>e.y*1.15 if side<0 else e.y>e.x*1.15),"Actual stereo pan reversed or inaudible")
 # Real packet reused for a deliberately synthetic worst-case 100-row
 # presentation stress; does not invent a game or reveal any hidden row.
 g.focus=Vector2(worker[3],worker[4]);update(g,working);g.units_in_view=[worker];fire(a,g);var single=a.voices[0].volume_db
 g.units_in_view=[]
 for i in 100:g.units_in_view.append(worker)
 fire(a,g);check(playing(a).size()==1 and a.voices[0].volume_db<=single+2.5,"100-row stress exceeded one bounded construction cue")
 a.reset();check(playing(a).is_empty() and a.pending.is_empty() and a.next.is_empty() and a.take.is_empty(),"Session/replay reset retained stale strikes")
 request(options);await read(func(p):return p.has("init"))
 request({"op":"speed","speed":1,"pause":true})
 var replay=await read(func(p):return p.has("units") and p.get("pause",false))
 update(g,replay);g.state.pause=false;fire(a,g);check(playing(a).is_empty(),"New real session replay inherited hammer audio")
 finish(g,a)
func finish(g,a):
 a.reset()
 if socket:socket.disconnect_from_host()
 if pid>0:OS.kill(pid)
 server.stop()
 for node in [g.camera,g.world,g.hud,g.chart,g.dash,g.lens,g.ui]:
  if is_instance_valid(node) and not node.is_inside_tree():node.free()
 g.queue_free();await process_frame
 if not errors:print("Pass: actual paid construction TCP work rows, native three viewport and stereo audio, bounded crew, fog/idle/queue/pause/mute/Stop/replay isolation")
 quit(int(errors>0))
