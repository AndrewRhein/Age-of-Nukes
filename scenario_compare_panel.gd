extends Control
## Explicit, read-only two-revision review. No scenario replacement, save,
## undo or automatic file reads. Parent owns the exact current revision.
const MapView=preload("res://scenario_compare_map.gd")
const MAX_BYTES=524288
const GOLD=Color("edc889")
const FADE=Color("a2b7bf")
const GOOD=Color("9cda98")
const WARN=Color("f1ae70")
const KEYS=["summary","metadata","template","rules","seats","terrain","resources","removals","sites","units","berths","objectives","triggers","regions","actualStarts","actualTerrain","actualNeutral","surfaces","counters"]
const NAMES=["Overview","Metadata","Map template","Match rules","Player seats","Authored terrain","Authored resource additions","Generated deposit removals","Authored sites","Authored units","Ready facility rows","Objectives","Triggers","Named regions","Actual HQ starts","Actual terrain / land","Actual neutral deposits","Authored ground appearance","Named counters"]
signal compare_requested(raw:String,expected_hash:String,local_revision:int)
signal closed
var shell:PanelContainer
var base_label:Label
var after_sha:Button
var before_sha:Button
var saved_button:Button
var file_button:Button
var compare_button:Button
var close_button:Button
var section:OptionButton
var details:RichTextLabel
var viewer:Control
var legend:Label
var cursor_label:Label
var focus_button:Button
var fit_button:Button
var status:Label
var dialog:FileDialog
var report={}
var baseline=""
var baseline_source=""
var expected_before=""
var saved_raw=""
var saved_hash=""
var current_hash=""
var current_edge=0
var revision=0
var pending=-1
var built=false
func _ready():build();resized.connect(arrange)
func label(parent,value,fs=13,color=FADE):
 var l=Label.new();l.text=value;l.add_theme_font_size_override("font_size",fs);l.add_theme_color_override("font_color",color);l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;parent.add_child(l);return l
func button(parent,value,action):
 var b=Button.new();b.text=value;b.custom_minimum_size.y=31;b.pressed.connect(action);parent.add_child(b);return b
func build():
 if built:return
 built=true;mouse_filter=Control.MOUSE_FILTER_STOP
 var shade=ColorRect.new();shade.color=Color(.02,.05,.08,.92);add_child(shade);shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 shell=PanelContainer.new();add_child(shell);shell.minimum_size_changed.connect(func():arrange.call_deferred())
 var skin=StyleBoxFlat.new();skin.bg_color=Color("122631");skin.border_color=Color("a4895d");skin.set_border_width_all(1);skin.set_corner_radius_all(10);skin.content_margin_left=14;skin.content_margin_right=14;skin.content_margin_top=11;skin.content_margin_bottom=11;shell.add_theme_stylebox_override("panel",skin)
 var box=VBoxContainer.new();shell.add_child(box);box.add_theme_constant_override("separation",7)
 var header=HBoxContainer.new();box.add_child(header)
 var title=label(header,"Compare scenario revisions",24,GOLD);title.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 close_button=button(header,"Close",func():if not dialog.visible:closed.emit())
 var intro=label(box,"Read-only review • current validated draft vs an explicitly chosen baseline. No files or draft are changed.",13);intro.custom_minimum_size.y=22
 var actions=HBoxContainer.new();box.add_child(actions)
 saved_button=button(actions,"Use last saved / opened",use_saved);saved_button.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 file_button=button(actions,"Choose baseline JSON…",choose_file);file_button.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 compare_button=button(actions,"Compare revisions",request_compare);compare_button.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 base_label=label(box,"Baseline: none selected.",13);base_label.max_lines_visible=1;base_label.clip_text=true
 var hashes=HBoxContainer.new();box.add_child(hashes)
 before_sha=button(hashes,"Baseline SHA —",func():if not report.is_empty():DisplayServer.clipboard_set(report.before.hash));before_sha.disabled=true;before_sha.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 after_sha=button(hashes,"Current SHA —",func():if not current_hash.is_empty():DisplayServer.clipboard_set(current_hash));after_sha.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 var split=HBoxContainer.new();split.size_flags_vertical=Control.SIZE_EXPAND_FILL;split.add_theme_constant_override("separation",12);box.add_child(split)
 var left=VBoxContainer.new();left.size_flags_horizontal=Control.SIZE_EXPAND_FILL;left.size_flags_stretch_ratio=1.;split.add_child(left)
 section=OptionButton.new();section.name="CompareSection";section.fit_to_longest_item=false;section.custom_minimum_size.y=31;left.add_child(section);section.item_selected.connect(show_section)
 details=RichTextLabel.new();details.bbcode_enabled=false;details.add_theme_font_size_override("normal_font_size",14);details.size_flags_vertical=Control.SIZE_EXPAND_FILL;details.scroll_active=true;details.selection_enabled=true;details.custom_minimum_size.y=120;left.add_child(details)
 var right=VBoxContainer.new();right.size_flags_horizontal=Control.SIZE_EXPAND_FILL;right.size_flags_stretch_ratio=1.15;split.add_child(right)
 legend=label(right,"Current validated map. Gold = exact changed tiles for selected layer.",12,GOLD);legend.custom_minimum_size.y=30;legend.max_lines_visible=2
 viewer=MapView.new();viewer.custom_minimum_size.y=135;viewer.size_flags_vertical=Control.SIZE_EXPAND_FILL;right.add_child(viewer)
 viewer.cursor_changed.connect(func(tile,changed):
  if Rect2i(0,0,viewer.frame_edge,viewer.frame_edge).has_point(tile):cursor_label.text="Tile %d,%d  ·  %s"%[tile.x,tile.y,"changed" if changed else "not highlighted"]
  else:cursor_label.text="Wheel zoom · drag to pan")
 cursor_label=label(right,"Wheel zoom · drag to pan",12);cursor_label.custom_minimum_size.y=22
 var maps=HBoxContainer.new();right.add_child(maps);fit_button=button(maps,"Fit map",func():viewer.fit());fit_button.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 focus_button=button(maps,"Focus changed area",func():viewer.focus_changes());focus_button.size_flags_horizontal=Control.SIZE_EXPAND_FILL;focus_button.disabled=true
 status=label(box,"Choose a baseline first.",13);status.custom_minimum_size.y=33;status.max_lines_visible=2
 dialog=FileDialog.new();dialog.access=FileDialog.ACCESS_FILESYSTEM;dialog.file_mode=FileDialog.FILE_MODE_OPEN_FILE;dialog.filters=PackedStringArray(["*.json ; Scenario JSON"]);dialog.title="Choose read-only comparison baseline";add_child(dialog);dialog.file_selected.connect(read_baseline)
 refresh_empty()
 arrange();arrange.call_deferred()
func arrange():
 if not built or size.x<100 or size.y<100:return
 var fit=Vector2(minf(size.x-30.,1210.),minf(size.y-26.,790.))
 shell.position=(size-fit)*.5;shell.size=fit
func hash_valid(value)->bool:
 if not value is String or value.length()!=64:return false
 for character in value:
  if not character in "0123456789abcdef":return false
 return true
func setup(raw:PackedByteArray,edge:int,hash_value:String,last_raw:String,last_hash:String,appearance=PackedByteArray())->bool:
 build()
 if not hash_valid(hash_value) or not viewer.set_current(raw,edge,appearance):return false
 current_hash=hash_value;current_edge=edge
 saved_hash=last_hash if hash_valid(last_hash) and last_raw.sha256_text()==last_hash and last_raw.to_utf8_buffer().size()<=MAX_BYTES else ""
 saved_raw=last_raw if not saved_hash.is_empty() else ""
 saved_button.disabled=saved_raw.is_empty()
 saved_button.tooltip_text="Use the last exact saved/opened revision already in memory." if not saved_raw.is_empty() else "Save or open a validated scenario first, or choose a baseline JSON file."
 after_sha.text="Current SHA "+current_hash.left(16)+"…";after_sha.tooltip_text=current_hash+"\nClick to copy full current digest."
 refresh_empty();return true
func notice(text:String,color=FADE):
 status.text=text.left(380);status.tooltip_text=text.left(1000);status.add_theme_color_override("font_color",color);arrange.call_deferred()
func refresh_empty():
 report={};section.clear();section.add_item("Overview");section.disabled=true
 details.text="Choose a saved/opened revision or a JSON file explicitly, then compare. The current draft stays unchanged."
 before_sha.disabled=true;before_sha.text="Baseline SHA —";before_sha.tooltip_text=""
 focus_button.disabled=true
 if current_edge>0:viewer.set_frame(current_edge)
 viewer.clear_mask();viewer.fit()
 legend.text="Current validated map • no comparison overlay yet."
 compare_button.disabled=baseline.is_empty() or pending==revision
func set_baseline(raw:String,expected_hash:String,source:String):
 revision+=1;pending=-1;baseline="";expected_before="";baseline_source=""
 refresh_empty()
 if raw.is_empty() or raw.to_utf8_buffer().size()>MAX_BYTES or (not expected_hash.is_empty() and (not hash_valid(expected_hash) or raw.sha256_text()!=expected_hash)):
  base_label.text="Baseline: none selected.";notice("Cannot use empty, oversized or mismatched baseline. Current draft unchanged.",WARN);return false
 baseline=raw;expected_before=expected_hash;baseline_source=source
 base_label.text="Baseline: "+source.left(110);base_label.tooltip_text=source
 compare_button.disabled=false;notice("Ready. Compare the exact selected baseline against the current validated draft.");return true
func use_saved():
 if not saved_raw.is_empty():set_baseline(saved_raw,saved_hash,"Last saved / opened exact revision")
func choose_file():dialog.popup_centered_ratio(.75)
func read_baseline(path:String):
 var file=FileAccess.open(path,FileAccess.READ)
 if not file:
  notice("Cannot read selected JSON file. Previous selection unchanged.",WARN);return
 if file.get_length()>MAX_BYTES:
  file.close();notice("Selected baseline exceeds 512 KiB. Previous selection unchanged.",WARN);return
 var raw=file.get_as_text();file.close();set_baseline(raw,"",path.get_file())
func request_compare():
 if compare_button.disabled or baseline.is_empty() or pending==revision:return
 pending=revision;refresh_empty()
 notice("Validating both actual scenario openings and calculating exact differences…")
 compare_requested.emit(baseline,expected_before,revision)
func reject(local_revision:int,error:String):
 if local_revision!=revision:return
 pending=-1;refresh_empty();notice(error,WARN)
func valid_report(result:Dictionary,before_hash:String,after_hash:String)->bool:
 if not hash_valid(before_hash) or after_hash!=current_hash or not viewer.whole(result.get("version"),1,1) or not result.get("before") is Dictionary or not result.get("after") is Dictionary or not result.get("summary") is Dictionary or not result.get("alignment") is Dictionary or not result.get("actual") is Dictionary or not result.get("fields") is Dictionary or not result.get("sameHash") is bool or not result.get("validation") is Dictionary:return false
 var b=result.before;var a=result.after
 for info in [b,a]:
  if not viewer.whole(info.get("version"),1,7) or not viewer.whole(info.get("seatCount"),2,12) or not viewer.whole(info.get("humanCount"),1,int(info.seatCount)):return false
 if b.get("hash")!=before_hash or a.get("hash")!=after_hash or not viewer.whole(b.get("edge"),184,448) or int(b.edge)%8!=0 or not viewer.whole(a.get("edge"),184,448) or int(a.edge)!=current_edge:return false
 if not viewer.whole(result.alignment.get("authoredEdge"),184,448) or int(result.alignment.authoredEdge)!=maxi(int(b.edge),current_edge) or not result.alignment.get("actualComparable") is bool or result.alignment.actualComparable!=(int(b.edge)==current_edge):return false
 if result.sameHash!=(before_hash==after_hash) or not viewer.whole(result.validation.get("worlds"),1 if result.sameHash else 2,1 if result.sameHash else 2):return false
 for key in ["terrain","resources","removals","sites","units","berths","objectives","triggers","regions","triggerDocument","objectiveOrder","triggerOrder"]:
  if not result.get(key) is Dictionary:return false
 for key in ["metadata","template","rules"]:
  if not result.fields.get(key) is Array:return false
 for k in ["metadataFields","templateFields","ruleFields","seatChanges","authoredTerrainTiles","resourceChanges","removalChanges","siteChanges","unitChanges","berthRowsAdded","berthRowsRemoved","objectiveChanges","triggerChanges","regionChanges","actualStartChanges"]:
  if not viewer.whole(result.summary.get(k),0,1000000):return false
 for k in ["actualTerrainTiles","actualNeutralChanges"]:
  if result.alignment.actualComparable and not viewer.whole(result.summary.get(k),0,1000000) or not result.alignment.actualComparable and result.summary.get(k)!=null:return false
 var includes_surface=int(b.version)>=6 or int(a.version)>=6
 if includes_surface!=result.has("surfaces"):return false
 if includes_surface and (not result.surfaces is Dictionary or not viewer.whole(result.summary.get("authoredSurfaceTiles"),0,1000000)):return false
 if result.has("counters"):
  if maxi(int(b.version),int(a.version))!=7 or not result.counters is Dictionary or not viewer.whole(result.summary.get("counterChanges"),0,32) or not viewer.whole(result.counters.get("changeRecords"),0,32) or result.summary.counterChanges!=result.counters.changeRecords:return false
 elif result.summary.has("counterChanges"):return false
 if not result.get("seats") is Array or not result.actual.get("starts") is Array or not result.actual.get("terrain") is Dictionary or not result.actual.get("neutralResources") is Dictionary:return false
 return result.actual.terrain.get("comparable")==result.alignment.actualComparable and result.actual.neutralResources.get("comparable")==result.alignment.actualComparable
func show_result(local_revision:int,before_hash:String,after_hash:String,result:Dictionary)->bool:
 if local_revision!=revision or pending!=revision:return false
 if not valid_report(result,before_hash,after_hash) or (not expected_before.is_empty() and before_hash!=expected_before):
  reject(local_revision,"Comparison response does not match the exact selected revisions.");return false
 pending=-1;report=result.duplicate(true)
 before_sha.disabled=false;before_sha.text="Baseline SHA "+before_hash.left(16)+"…";before_sha.tooltip_text=before_hash+"\nClick to copy full canonical baseline digest."
 section.clear()
 for i in KEYS.size():
  if not KEYS[i] in ["surfaces","counters"] or report.has(KEYS[i]):section.add_item(NAMES[i]+section_count(KEYS[i]))
 section.disabled=false;section.select(0);compare_button.disabled=false
 show_section(0)
 notice("Exact canonical files are identical." if report.sameHash else "Both actual openings validated. Select a layer to review exact changes.",GOOD)
 return true
func section_count(key:String)->String:
 var s=report.summary
 var values={"surfaces":s.get("authoredSurfaceTiles"),"metadata":s.get("metadataFields"),"template":s.get("templateFields"),"rules":s.get("ruleFields"),"seats":s.get("seatChanges"),"terrain":s.get("authoredTerrainTiles"),"resources":s.get("resourceChanges"),"removals":s.get("removalChanges"),"sites":s.get("siteChanges"),"units":s.get("unitChanges"),"berths":int(s.get("berthRowsAdded",0))+int(s.get("berthRowsRemoved",0)),"objectives":s.get("objectiveChanges"),"triggers":s.get("triggerChanges"),"regions":s.get("regionChanges"),"counters":s.get("counterChanges"),"actualStarts":s.get("actualStartChanges"),"actualTerrain":s.get("actualTerrainTiles"),"actualNeutral":s.get("actualNeutralChanges")}
 if key=="summary":return ""
 return " · %d"%int(values[key]) if values.get(key)!=null else " · not aligned"
func fmt(value)->String:
 if value==null:return "none"
 if value is String:return value.left(400)+("…" if value.length()>400 else "")
 var raw=JSON.stringify(value)
 return raw.left(460)+("…" if raw.length()>460 else "")
func diff_rows(rows:Array)->Array:
 var lines=[]
 for row in rows.slice(0,32):
  if not row is Dictionary:continue
  var title=""
  if row.has("field"):title=str(row.field)
  elif row.has("seat"):title="Seat %d"%(int(row.seat)+1)
  elif row.has("id"):title=str(row.id)
  elif row.has("tile"):title="Tile "+fmt(row.tile)
  elif row.has("x"):title="Tile (%d, %d) · run %d"%[int(row.x),int(row.y),int(row.get("length",1))]
  else:title="Record"
  if row.get("change") is String:title+=" · "+str(row.change).capitalize()
  if row.has("beforeTerrain"):lines.append(title+"\nTerrain "+str(row.beforeTerrain)+" → "+str(row.afterTerrain)+"; land "+str(row.beforeLand)+" → "+str(row.afterLand))
  elif row.has("beforeCount"):lines.append(title+"\n"+fmt(row.get("row"))+"  |  "+str(row.beforeCount)+" → "+str(row.afterCount))
  else:lines.append(title+"\n"+fmt(row.get("before"))+" → "+fmt(row.get("after")))
 return lines
func show_section(index:int):
 if report.is_empty() or index<0 or index>=KEYS.size() or KEYS[index] in ["surfaces","counters"] and not report.has(KEYS[index]):return
 var key=KEYS[index];var lines=[NAMES[index]];var mask={};var edge=current_edge
 if key=="summary":
  var b=report.before;var a=report.after
  lines.append("Baseline V%d · %d × %d · %d seats (%d human)"%[int(b.version),int(b.edge),int(b.edge),int(b.seatCount),int(b.humanCount)])
  lines.append("Current V%d · %d × %d · %d seats (%d human)"%[int(a.version),int(a.edge),int(a.edge),int(a.seatCount),int(a.humanCount)])
  lines.append("Identical canonical files." if report.sameHash else "Different canonical files. Both actual openings validated.")
  lines.append("Exact authored changes")
  for k in KEYS.slice(1,14):lines.append("  "+NAMES[KEYS.find(k)]+section_count(k))
  if report.has("surfaces"):lines.append("  Authored ground appearance"+section_count("surfaces"))
  if report.has("counters"):lines.append("  Named counters"+section_count("counters"))
  lines.append("Actual opening changes")
  for k in KEYS.slice(14,17):lines.append("  "+NAMES[KEYS.find(k)]+section_count(k))
  lines.append("Actual coordinate frames match." if report.alignment.actualComparable else "Different map dimensions: no actual terrain/deposit tile comparison. Authored coordinates use the larger frame; actual resource totals remain available.")
  if report.summary.get("versionChanged",false):lines.append("Portable format version changed.")
  if report.summary.get("triggerVersionChanged",false):lines.append("Nested trigger format changed.")
  if report.summary.get("objectiveOrderChanged",false) or report.summary.get("triggerOrderChanged",false):lines.append("Objective / trigger order changed; inspect those sections.")
 elif key in ["metadata","template","rules"]:lines.append_array(diff_rows(report.fields[key]))
 elif key=="seats":lines.append_array(diff_rows(report.seats))
 elif key=="actualStarts":lines.append_array(diff_rows(report.actual.starts))
 else:
  var item:Dictionary=report.actual.terrain if key=="actualTerrain" else report.actual.neutralResources if key=="actualNeutral" else report[key]
  if key=="actualNeutral":
   for row in item.get("resourceTotals",[]):
    lines.append("%s: %d → %d deposits; stock %d → %d"%[str(row.kind).capitalize(),int(row.beforeCount),int(row.afterCount),int(row.beforeStock),int(row.afterStock)])
  if key in ["actualTerrain","actualNeutral"] and not report.alignment.actualComparable:
   lines.append("Different actual map dimensions — no coordinate-level comparison or overlay.")
  else:
   if key in ["terrain","surfaces"]:
    lines.append("%d → %d painted cells · %d added, %d removed, %d modified"%[int(item.beforeCells),int(item.afterCells),int(item.added),int(item.removed),int(item.modified)])
    for transition in item.transitions:lines.append("%s → %s: %d tiles"%[fmt(transition.before),fmt(transition.after),int(transition.cells)])
   elif key=="actualTerrain":lines.append("%d numerical terrain changes · %d land-grid changes (%d land→water, %d water→land)"%[int(item.terrainChanged),int(item.landChanged),int(item.landToWater),int(item.waterToLand)])
   elif key=="berths":lines.append("%d → %d ready rows · %d added, %d removed (%d distinct changed keys)"%[int(item.beforeCount),int(item.afterCount),int(item.addedRows),int(item.removedRows),int(item.changeRecords)])
   else:lines.append("%d → %d records · %d added, %d removed, %d modified"%[int(item.get("beforeCount",0)),int(item.get("afterCount",0)),int(item.get("added",0)),int(item.get("removed",0)),int(item.get("modified",0))])
   if key=="objectives" or key=="triggers":
    var order=report.objectiveOrder if key=="objectives" else report.triggerOrder
    if order.changed:lines.append("Order: "+fmt(order.before)+" → "+fmt(order.after)+("\nCommon IDs reordered." if order.relativeOrderChanged else "\nCommon ID relative order unchanged."))
   lines.append_array(diff_rows(item.get("details",[])))
   if int(item.get("omitted",0))>0:lines.append("%d additional change records omitted from readable samples. Exact counts and map mask unaffected."%int(item.omitted))
   var returned_mask=item.get("affectedRegionMask",{}) if key=="regions" else item.get("mask",{})
   if not returned_mask is Dictionary:
    lines.append("Invalid returned tile mask; no overlay available.")
   else:mask=returned_mask
   if not mask.is_empty():edge=int(report.alignment.authoredEdge) if key not in ["actualTerrain","actualNeutral"] else current_edge
 if lines.size()==1:lines.append("No changes in this section.")
 if report.get("detailsTruncatedForBudget",false):lines.append("Some readable samples omitted by report budget; exact totals and bitsets remain.")
 details.text="\n\n".join(lines)
 viewer.set_frame(edge);viewer.clear_mask()
 if not mask.is_empty():
  if viewer.set_mask(mask,edge):
   legend.text="Gold: %d %s tiles in exact %d × %d coordinate frame."%[viewer.changed_tiles,"affected region" if key=="regions" else "changed",edge,edge]
   if edge!=current_edge:legend.text+=" Dark area is outside the current map."
  else:legend.text="Invalid returned tile mask. No overlay shown."
 else:
  legend.text="Current actual map only • no tile mask for this section." if key not in ["actualTerrain","actualNeutral"] or report.alignment.actualComparable else "Actual dimensions differ. No aligned actual tile overlay."
 focus_button.disabled=viewer.changed_tiles==0;viewer.fit();arrange.call_deferred()
