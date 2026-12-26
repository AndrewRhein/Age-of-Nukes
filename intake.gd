extends RefCounted
# Reads the engine's messages on a thread of its own: the JSON, the maps of
# what is in sight and the index of changed units. The game picks up finished
# packets, so a big battle never holds up a frame while its news is read.
var thread:=Thread.new()
var lock:=Mutex.new()
var news:=Semaphore.new()
var waiting:Array[PackedByteArray]=[]
var ready:Array=[]
var closing:=false

# Started with the first message, so a scene without an engine has no thread.
func give(line:PackedByteArray):
 if not thread.is_started():thread.start(work)
 lock.lock()
 waiting.append(line)
 lock.unlock()
 news.post()

func take()->Array:
 lock.lock()
 var out=ready
 ready=[]
 lock.unlock()
 return out

# The match a packet belongs to is over: forget what is still queued.
func drop():
 lock.lock()
 waiting.clear()
 ready.clear()
 lock.unlock()

func close():
 if not thread.is_started():return
 lock.lock()
 closing=true
 lock.unlock()
 news.post()
 thread.wait_to_finish()

func work():
 while true:
  news.wait()
  lock.lock()
  var stop=closing
  var line=waiting.pop_front() if waiting else null
  lock.unlock()
  if stop:return
  if line==null:continue
  var packet=JSON.parse_string(line.get_string_from_utf8())
  if packet is Dictionary and packet.has("tick"):prepare(packet)
  lock.lock()
  ready.append(packet)
  lock.unlock()

static func new_rows(packet)->Dictionary:
 var rows={}
 for u in packet.units:rows[int(u[0])]=u
 return rows

static func prepare(packet):
 packet.rows=new_rows(packet)
 if packet.get("fog","")!="":
  var light=Marshalls.base64_to_raw(packet.fog)
  var n=int(round(sqrt(light.size())))
  var sight=Image.create_from_data(n,n,false,Image.FORMAT_L8,light)
  packet.sight=sight
  packet.light=sight.duplicate()
  packet.light.generate_mipmaps()
  packet.veil=Image.create_from_data(n,n,false,Image.FORMAT_LA8,Marshalls.base64_to_raw(packet.shade))
