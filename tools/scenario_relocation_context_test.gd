extends SceneTree
# Actual legal authored civilian World scenarios, preserved prior editor and
# native Objects controls. Pose/model rendering deliberately not present.
# CIVS=none node tools/scenario_relocation_context_fixture.mjs /tmp/aon-relocation.json
# AON_SCENARIO_RELOCATION_FIXTURE=/tmp/aon-relocation.json godot --headless --audio-driver Dummy --script tools/scenario_relocation_context_test.gd
# Optional AON_SCENARIO_RELOCATION_BENCH=1 repeats 360 paired calls/case.
var bench=OS.get_environment("AON_SCENARIO_RELOCATION_BENCH")=="1"
const Editor=preload("res://scenario_editor.gd")
const Move=preload("res://scenario_object_move.gd")
class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true))
class BeforeEditor extends Editor:
 func relocation_context()->Dictionary:
  var editable=relocation_token_current()
  var face_supported=editable and move_inspected.is_empty() and Relocate.can_face(validated.scenario,move_selection)
  var facing=Relocate.heading(move_selection) if face_supported else -1
  var has_object=editable or not move_inspected.is_empty()
  var details="Select a currently validated authored civilian site or worker."
  if editable:
   var row=move_selection.row;var seat=int(row[0])
   details="%s · Seat %d\nAuthored anchor %d,%d · Owner unchanged\n%s"%[str(g.db.types.get(str(row[1]),{}).get("name",row[1])),seat+1,int(row[2]),int(row[3]),"Initial facing: "+["Default","East","South","West","North"][facing+1] if face_supported else "Rotation: unavailable for this authored item."]
  elif not move_inspected.is_empty():
   details="%s · Seat %d\nGenerated opening · read-only\nMove the player start in Players."%[str(g.db.types.get(move_inspected.kind,{}).get("name",move_inspected.kind)),int(move_inspected.owner)+1]
  # Display-only identity: use the exact selected canonical authored row,
  # never the unrelated placement palette owner or an inferred generated ID.
  var preview={}
  if model.v3() and move_mode=="select" and relocation_source_current() and relocation_can_select() and move_inspected.is_empty():
   var row=move_selection.row;var seat=int(row[0]);var owners=validated.scenario.get("seats",[])
   if seat>=0 and seat<owners.size():
    var owner=owners[seat];var role=str(row[1]);var civ=nation_keys().find(str(owner.civ));var color=int(owner.color)
    if civ>=0 and color>=0 and color<12:
     preview={"identity":move_selection.duplicate(true),"seat":seat,"role":role,"civ":civ,"color":color,"title":str(g.db.types.get(role,{}).get("name",role)),"icon_key":str(move_selection.layer)+":"+role}
  return {"mode":move_mode,"can_select":relocation_can_select(),"can_move":move_mode=="select" and editable and relocation_can_select(),"has_object":has_object,"details":details,"notice":move_notice,"rotate_reason":"Generated opening is read-only." if not move_inspected.is_empty() else "Civilian sites and workers have no supported saved scenario rotation.","model_preview":preview,"face_supported":face_supported,"can_face":face_supported and move_mode=="select" and relocation_source_current() and relocation_can_select(),"facing":facing}

func setup(f,variant):
 var g=Game.new()
 for node in [g.world,g.camera,g.hud,g.lens,g.ui,g.dash,g.chart]:g.add_child(node)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1600,900);g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"));g.page="scenario"
 var e=Editor.new(g) if variant else BeforeEditor.new(g)
 g.scenario_editor=e
 e.model.load_canonical(f.scenario,int(f.preview.n))
 e.model.set_masks(Marshalls.base64_to_raw(f.preview.editMask),Marshalls.base64_to_raw(f.preview.resourceMask),Marshalls.base64_to_raw(f.preview.removalMask))
 e.validated={"rev":e.model.revision,"canonical":f.canonical,"hash":f.hash,"scenario":f.scenario.duplicate(true)}
 e.preview_geometry=e.geometry();e.preview_raster_key=e.raster_key()
 e.catalog_scope=e.current_catalog_scope();e.catalog_entries=f.catalog.duplicate(true);e.catalog_limits=f.limitations
 g.ui.add_child(e);e.set_process(false);g.set_process(false)
 e.preview_due=-1.
 var preview=f.preview.duplicate(true);preview.hash=f.hash
 e.map_canvas.load_preview(preview,Marshalls.base64_to_raw(f.preview.preview))
 e.select_workspace("objects",false)
 e.refresh_controls()
 return [g,e]
func choose(arm,index,layer="unit"):
 var e=arm[1]
 var rows=e.validated.scenario.units if layer=="unit" else e.validated.scenario.sites
 var row=rows[index]
 e.move_mode="select";e.move_selection=Move.make_token(e.validated.scenario,layer,Move.anchor(row),e.model.revision,e.validated.hash);e.move_inspected={}
 e.refresh_controls()
 return e.move_selection
func pct(v):
 v.sort()
 return [v[v.size()/2],v[ceili(v.size()*.95)-1],v.reduce(func(a,b):return a+b,0)]
func ui_state(e):
 if not is_instance_valid(e.object_panel):return [e.v2_move_button.disabled,e.v2_rotate_button.disabled,e.v2_cancel_button.disabled,e.v2_move_details.text,e.move_mode,e.move_selection,e.model.revision,e.validated.hash]
 return [e.object_panel.context,e.object_panel.select_button.disabled,e.object_panel.place_button.disabled,e.object_panel.cancel_button.disabled,e.object_panel.rotation_picker.disabled,e.move_mode,e.move_selection,e.model.revision,e.validated.hash,e.object_panel.catalog_preview.authored_identity]
func exact_context(arms,label):
 var a=arms[0][1].relocation_context();var b=arms[1][1].relocation_context()
 if a!=b:
  printerr("Context mismatch "+label+" "+str(a)+" / "+str(b));quit(1);return false
 return true
func controls(f):
 var arms=[setup(f,false),setup(f,true)]
 for a in arms:
  var e=a[1];e.begin_relocation_select()
  var tile=Move.anchor(e.validated.scenario.units[-1]);e.map_canvas.center_on_tile(tile);e.map_canvas.cursor=e.map_canvas.point_at(tile)
  e.relocation_click(tile)
  if e.move_selection.get("anchor")!=tile or not e.relocation_source_current():
   printerr("Actual native authored pick failed ",e.move_selection);quit(1);return false
 if not exact_context(arms,"actual click"):return false
 var original=arms[0][1].move_selection.duplicate(true)
 if original!=arms[1][1].move_selection or not arms[1][1].relocation_context().can_face:
  printerr("Exact worker token/face unavailable");quit(1);return false
 for mode in ["target","pending","select"]:
  for a in arms:a[1].move_mode=mode
  if not exact_context(arms,mode):return false
 for a in arms:a[1].move_request=99
 if not exact_context(arms,"draft locked"):return false
 if arms[1][1].relocation_context().can_face:printerr("Locked face permitted");quit(1);return false
 for a in arms:a[1].move_request=0;a[1].latest_preview=100;a[1].pending[100]={"kind":"preview","at":Time.get_ticks_msec()}
 if not exact_context(arms,"pending preview"):return false
 if arms[1][1].relocation_context().can_select:printerr("Pending preview selectable");quit(1);return false
 var modal_contexts=[]
 for a in arms:
  a[1].pending.clear();a[1].confirmation.visible=true
  modal_contexts.append(a[1].relocation_context())
  a[1].confirmation.hide()
 if modal_contexts[0]!=modal_contexts[1] or modal_contexts[1].can_select:
  printerr("Covered modal context mismatch or selectable");quit(1);return false
 for a in arms:a[1].preview_geometry=[]
 if not exact_context(arms,"stale geometry"):return false
 for a in arms:a[1].preview_geometry=a[1].geometry();a[1].move_selection.hash="stale"
 if not exact_context(arms,"stale hash"):return false
 for a in arms:a[1].move_selection=original.duplicate(true);a[1].move_selection.rev=-1
 if not exact_context(arms,"stale revision"):return false
 for a in arms:
  var e=a[1]
  e.move_selection=original.duplicate(true)
  # Same accepted object identity/hash: the exact current canonical row is
  # still independently checked; a malformed local mutation cannot reuse
  # a prior validation result.
  e.validated.scenario.units[-1][5]=1.
 if not exact_context(arms,"mutated accepted row"):return false
 for a in arms:
  if a[1].relocation_context().can_face or not a[1].relocation_context().model_preview.is_empty():
   printerr("Changed canonical row retained face/preview");quit(1);return false
  var old_sent=a[0].sent.size()
  a[1].begin_relocation_move()
  if a[1].move_mode!="select" or a[0].sent.size()!=old_sent:
   printerr("Changed exact row armed Move");quit(1);return false
  a[1].validated.scenario.units[-1]=original.row.duplicate(true)
 for a in arms:a[1].move_mode="select";a[1].move_selection={};a[1].move_inspected={"kind":"hq","layer":"site","owner":0,"center":Vector2(10,10),"generated":true}
 if not exact_context(arms,"generated inspect only"):return false
 if arms[1][1].relocation_context().can_move or arms[1][1].relocation_context().can_face:
  printerr("Generated opening granted authored action");quit(1);return false
 for a in arms:
  a[1].move_inspected={};a[1].move_selection=original.duplicate(true);a[1].move_mode="select"
  a[0].sent.clear()
  a[1].begin_relocation_facing(2)
  if a[0].sent.size()!=1 or a[0].sent[0].op!="scenario_apply":printerr("Native face authority packet missing");quit(1);return false
 var req0=arms[0][0].sent[0].duplicate(true);var req1=arms[1][0].sent[0].duplicate(true);req0.erase("requestId");req1.erase("requestId")
 if req0!=req1 or not exact_context(arms,"pending facing command"):
  printerr("Native exact face packet mismatch");quit(1);return false
 for a in arms:
  a[1].clear_relocation(false);a[1].move_mode="select";a[1].move_selection=original.duplicate(true);a[0].sent.clear()
  a[1].begin_relocation_move();a[1].relocation_click(Vector2i(100,100))
  if a[0].sent.size()!=1 or a[0].sent[0].op!="scenario_apply":printerr("Native move authority packet missing");quit(1);return false
 req0=arms[0][0].sent[0].duplicate(true);req1=arms[1][0].sent[0].duplicate(true);req0.erase("requestId");req1.erase("requestId")
 if req0!=req1 or not exact_context(arms,"pending move command"):
  printerr("Native exact move packet mismatch");quit(1);return false
 for a in arms:a[0].free()
 print("PASS exact native relocation source/preview/lock/modal/stale/inspect/authority packet controls")
 return true
func legacy_controls(f):
 for version in [2,6]:
  var arms=[setup(f["v"+str(version)],false),setup(f["v"+str(version)],true)]
  for a in arms:choose(a,-1)
  if not exact_context(arms,"legacy V"+str(version)) or ui_state(arms[0][1])!=ui_state(arms[1][1]):
   printerr("Legacy native control parity failed V",version);quit(1);return false
  var c=arms[1][1].relocation_context()
  if not c.can_move or c.can_face or c.face_supported or c.model_preview.is_empty()!=(version==2):
   printerr("Legacy native availability changed V",version,c);quit(1);return false
  for a in arms:
   var e=a[1];var sent=a[0].sent.size()
   e.begin_relocation_move();e.relocation_click(e.move_selection.anchor)
   if e.move_mode!="select" or a[0].sent.size()!=sent:
    printerr("Legacy same-anchor move emitted command V",version);quit(1);return false
  if not exact_context(arms,"legacy same anchor V"+str(version)):return false
  for a in arms:a[0].free()
 print("PASS exact legacy V2/V6 native move and preview availability")
 return true
func _initialize():call_deferred("run")
func run():
 root.size=Vector2i(1600,900)
 var path=OS.get_environment("AON_SCENARIO_RELOCATION_FIXTURE")
 if path.is_empty() or not FileAccess.file_exists(path):printerr("Actual civilian relocation fixture missing");quit(1);return
 var f=JSON.parse_string(FileAccess.get_file_as_string(path))
 if not f or f.large.scenario.units.size()!=4096 or int(f.large.preview.n)!=448:printerr("Large actual civilian scenario missing");quit(1);return
 if not controls(f.large):return
 if not legacy_controls(f):return
 for label in ["small","large"]:
  var arms=[setup(f[label],false),setup(f[label],true)]
  var n=f[label].scenario.units.size()
  for selection in ["first","middle","last","site","none"]:
   for a in arms:
    if selection=="none":a[1].clear_relocation(false);a[1].refresh_controls()
    elif selection=="site":choose(a,-1,"site")
    else:choose(a,0 if selection=="first" else n/2 if selection=="middle" else n-1)
   var expected=arms[0][1].relocation_context()
   if selection=="last" and (not expected.can_face or not expected.can_select or expected.model_preview.is_empty()):
    printerr("actual worker selection not ready ",expected);quit(1);return
   if expected!=arms[1][1].relocation_context() or ui_state(arms[0][1])!=ui_state(arms[1][1]):
    printerr("Initial native context mismatch ",label,selection);quit(1);return
   var direct=[[],[]];var full=[[],[]]
   for r in (4 if bench else 2):
    for i in 120:
     var values=[null,null]
     for k in ([0,1] if (r+i)%2==0 else [1,0]):
      var e=arms[k][1]
      var t=Time.get_ticks_usec();values[k]=e.relocation_context()
      if r>0:direct[k].append(Time.get_ticks_usec()-t)
      t=Time.get_ticks_usec();e.refresh_controls()
      if r>0:full[k].append(Time.get_ticks_usec()-t)
     if values[0]!=values[1] or ui_state(arms[0][1])!=ui_state(arms[1][1]):
      printerr("Native context/control mismatch ",label,selection,i);quit(1);return
   print(JSON.stringify({"map":label,"selection":selection,"rows":n,"calls":direct[0].size(),"direct_prior":pct(direct[0]),"direct_candidate":pct(direct[1]),"full_prior":pct(full[0]),"full_candidate":pct(full[1])}))
  for a in arms:a[0].free()
 print("Pass: native relocation context exact accepted selection, controls, stale authority and civilian command packet parity")
 quit(0)
