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
 check(Deck.field_maintenance_text(rows.depleted)=="Depleted. The assigned worker will return and pay to replant.","Actual empty field owner text")
 check(Deck.field_maintenance_text(rows.waiting)=="Waiting for supplies to pay for field replanting.","Actual waiting worker reason")
 var plant=rows.planted.duplicate(true)
 plant[9]=160;plant[34].field.capacity=0;plant[34].field.remaining=0
 check(Deck.field_maintenance_text(plant)=="Planting. Food becomes available when construction finishes.","Paid construction presentation")
 if not fails:print("Pass: exact local TCP owner finite field/worker report, legacy and enemy text isolation, paid construction label")
 quit(int(fails>0))
