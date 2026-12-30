extends SceneTree
const Deck=preload("res://command.gd")
var fails=0
func check(ok:bool,label:String):
 if not ok:fails+=1;printerr(label)
func _initialize():
 var fixture=OS.get_environment("AON_FINITE_FARM_NATIVE_FIXTURE")
 var rows=JSON.parse_string(FileAccess.get_file_as_string(fixture))
 if not rows is Dictionary:
  printerr("Actual TCP finite field fixture unavailable");quit(1);return
 check(Deck.field_maintenance_text(rows.legacy).is_empty(),"Legacy field text must remain unmodified")
 check(Deck.field_maintenance_text(rows.enemy).is_empty(),"No enemy-owned finite field information")
 check(Deck.field_maintenance_text(rows.scenario).is_empty(),"Immutable authored scenario stays legacy")
 check(Deck.field_maintenance_text(rows.planted)=="300 / 300 food remaining · paid replanting","Actual planted field owner text")
 check(Deck.field_maintenance_text(rows.depleted)=="Depleted. The assigned worker will return and pay to replant.","Direct actual empty field before last deposit")
 check(Deck.field_maintenance_text(rows.waitingField)=="Depleted. Assigned worker is waiting for replanting supplies.","Direct actual supply-waiting depleted field")
 check(Deck.field_maintenance_text(rows.abandoned)=="Depleted. Assign a worker to pay and replant.","Direct actual abandoned field must not promise an assigned farmer")
 check(Deck.field_maintenance_text(rows.waiting)=="Waiting for supplies to pay for field replanting.","Direct actual waiting worker reason")
 check(Deck.field_maintenance_text(rows.planting)=="Planting. Food becomes available when construction finishes.","Actual TCP paid construction presentation")
 check(Deck.field_maintenance_text(rows.newlyBuilt)=="300 / 300 food remaining · paid replanting","Actual TCP completed paid field presentation")
 if not fails:print("Pass: exact local TCP planted/paid field report, legacy and enemy text isolation, direct actual waiting/depleted/abandoned labels")
 quit(int(fails>0))
