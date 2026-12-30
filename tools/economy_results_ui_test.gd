extends SceneTree
# Actual results controls and real fonts at the supported compact and
# larger resolutions. No new live reports or commands.
class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(data):sent.append(data.duplicate(true))
 func move_camera():pass

var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1
func panel(g):return g.ui.get_child(0)
func button(g,text):
 for n in g.ui.get_children():
  if n is Button and n.text==text:return n
 return null
func select(g,text):
 var b=button(g,text)
 check(b!=null,"Missing "+text+" control")
 if b:b.pressed.emit()

func click(g,text):
 var b=button(g,text)
 check(b!=null,"Missing native "+text+" control")
 if not b:return
 var pt=b.get_global_rect().get_center()
 var motion=InputEventMouseMotion.new()
 motion.position=pt;motion.global_position=pt
 root.push_input(motion,true)
 var e=InputEventMouseButton.new()
 e.position=pt;e.global_position=pt;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=true
 root.push_input(e,true)
 e.pressed=false
 root.push_input(e,true)

func fits(n):
 return n.get_theme_font("font").get_string_size(n.text,HORIZONTAL_ALIGNMENT_LEFT,-1,n.get_theme_font_size("font_size")).x<=n.size.x

func layout(g):
 var p=panel(g)
 check(p.stripes.size()==12,"Missing rows in comparative table")
 for i in p.stripes.size():
  check(p.frame.encloses(p.stripes[i]),"Row outside results frame")
  if i:check(not p.stripes[i].intersects(p.stripes[i-1]),"Comparative rows overlap")
 for n in g.ui.get_children():
  if n==p:continue
  check(p.frame.encloses(n.get_rect()),"Control outside results frame: "+str(n.text if n is Label or n is Button else n))
  if n is Label and n.mouse_filter==Control.MOUSE_FILTER_STOP and (n.tooltip_text.begins_with("Match-wide") or n.tooltip_text.begins_with("Exit stockpile") or n.tooltip_text.begins_with("Artificial")):
   check(fits(n),"Market or unavailable label clipped")
 for name in ["Income","Accounts","Stockpiles","Freight","Market"]:
  var b=button(g,name)
  if b:check(fits(b) and b.get_rect().end.y<=p.sort_headers["Commander"].position.y,"Subview overlaps sortable table")
 var cells=g.ui.get_children().filter(func(n):return n is Label and n.mouse_filter==Control.MOUSE_FILTER_STOP and (n.tooltip_text.begins_with("Total recorded") or n.tooltip_text.begins_with("Net recorded") or n.tooltip_text.begins_with("Assigned freight") or n.tooltip_text.begins_with("Unspent civic") or n.tooltip_text.begins_with("Loaded truck") or n.tooltip_text.begins_with("Loaded ship") or n.tooltip_text.begins_with("Steel credited") or n.tooltip_text.begins_with("Total Steel credited") or n.tooltip_text.begins_with("Complete freight delivery") or n.tooltip_text.begins_with("Completed bought") or n.tooltip_text.begins_with("Completed sold") or n.tooltip_text.begins_with("Money actually") or n.tooltip_text.begins_with("Net market Money") or n.tooltip_text.begins_with("Complete market exchange") or "at this commander's exit" in n.tooltip_text))
 for n in cells:check(fits(n),"Numeric economic label clipped: "+n.text)

func _init():run.call_deferred()
func run():
 root.size=Vector2i(1024,600)
 var g=Game.new()
 for n in [g.world,g.camera,g.hud,g.chart,g.dash,g.ui,g.lens]:g.add_child(n)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 g.ui.mouse_filter=Control.MOUSE_FILTER_IGNORE
 g.size=Vector2(1024,600)
 g.db={"maps":["Heartland"],"nations":[["A"],["B"],["C"]]}
 g.vis={"palette":[]}
 g.page="game"
 g.session={"seat":0,"online":true,"watch":false,"map":0,"victory":"prosperity","secondaryLimit":9000,"allies":[],"players":[]}
 var report={"rows":[],"history":[[0],[9000]],"marketLots":{"lot":100,"bought":[1,2,3,4],"sold":[4,3,2,1]}}
 var raw=[]
 for i in 12:
  g.vis.palette.append(Color.from_hsv(float(i)/12.,.8,.95))
  g.session.players.append({"name":"Commander "+str(i+1),"team":i%2+1,"civ":i%3})
  g.session.allies.append(i%2+101)
  var income=[12.5,100,200.75,0,20] if i==0 else [i*2.,10,20,0,10]
  var data={"stock":[float(i)*10.+.125,200,300,25,440],"god":false,"spent":float(i),"freight":5,"assignedFreight":0,"civicCredits":i%8,"residential":2,"exchange":1}
  report.rows.append({"end":9000 if i!=2 else 200,"reason":"resigned" if i==2 else "",
   "economy":80+i,"army":60,"total":140+i,"pop":15,"workers":8+i,"peak":19,"buildings":4,
   "land":4,"air":0,"navy":1,"lost":2,"income":income,
   "industrial":0,"modern":-1,"era":1,"known":7,"possible":12,"researched":2,
   "timeValue":25000.25 if i%2==0 else 24500.5,"investment":100.25,"civilian":data})
  raw.append({"spent":70}) # Existing final dispatch record for legacy worlds.
  for sample in report.history:sample.append(15)
 for i in 12:
  report.rows[i].freightDelivered={"truckTrips":0,"truckSteel":0,"shipTrips":0,"shipSteel":0}
 report.rows[0].freightDelivered={"truckTrips":2,"truckSteel":22,"shipTrips":1,"shipSteel":46}
 report.rows[1].freightDelivered={"truckTrips":1,"truckSteel":31,"shipTrips":2,"shipSteel":100}
 report.rows[2].erase("freightDelivered") # Legacy complete match is unknown.
 report.rows[3].freightDelivered={"truckTrips":1,"truckSteel":11,"shipTrips":0,"shipSteel":0} # God stock remains unavailable, actual recorder credit is known.
 report.rows[6].freightDelivered={"truckTrips":0,"truckSteel":7,"shipTrips":0,"shipSteel":0} # Invalid record must not masquerade as completed deliveries.
 for i in 12:report.rows[i].marketExchange={"bought":[0,0,0,0],"sold":[0,0,0,0],"moneySpent":0,"moneyReceived":0}
 report.rows[0].marketExchange={"bought":[0,0,5,0],"sold":[1,0,0,0],"moneySpent":856,"moneyReceived":85}
 report.rows[1].marketExchange={"bought":[0,0,1,0],"sold":[0,0,5,0],"moneySpent":161,"moneyReceived":648}
 report.rows[2].erase("marketExchange")
 report.rows[3].marketExchange={"bought":[0,1,0,0],"sold":[0,0,0,0],"moneySpent":115,"moneyReceived":0}
 report.rows[6].marketExchange={"bought":[0,0,0,0],"sold":[0,0,0,0],"moneySpent":5,"moneyReceived":0}
 report.rows[0].civilian.spent=120.121
 report.rows[1].civilian.spent=120.124
 report.rows[0].civilian.assignedFreight=2
 report.rows[1].civilian.freight=100;report.rows[1].civilian.assignedFreight=1
 report.rows[2].erase("civilian")
 report.rows[3].civilian.god=true;report.rows[3].civilian.stock=[999999,999999,999999,999999,999999]
 report.rows[6].erase("civilian");raw[6].erase("spent")
 report.rows[0].civilian.stock[0]=12.121
 report.rows[1].civilian.stock[0]=12.124
 g.state={"win":-1,"dead":true,"tick":200,"era":1,"pause":false,"speed":1,"results":report,"report":raw}
 g.show_results(2)
 check(g.results_tab==-1,"An eliminated player could open results before match end")
 g.state.win=0;g.state.tick=9000;g.state.dead=false
 g.show_results(0)
 await process_frame
 check(panel(g).score_column=="Side value","Secondary deadline Score column changed")
 g.show_results(2)
 await process_frame
 layout(g)
 var p=panel(g)
 check(p.economy_view==0 and p.values(0)==report.rows[0].income and p.column_names().has("Money") and not p.column_names().has("Taxes"),"Income by resource changed or mislabeled Money")
 check("civic relief" in p.economy_note() and "market exchanges" in p.economy_note(),"Income description incorrectly claims all gathered")
 var market=p.market_readout()
 check(market.text=="All markets: 10 bought · 10 sold (100-unit lots)" and "not per player" in market.tip and "Steel: 3 bought / 2 sold" in market.tip,"Market-wide exact totals mislabeled")
 p.sort_headers["Food"].pressed.emit()
 await process_frame
 check(panel(g).sort_column=="Food","Income sort failed")
 click(g,"Accounts")
 await process_frame
 p=panel(g)
 layout(g)
 check(p.economy_view==1 and p.sort_column=="","Accounts inherited unrelated resource sort")
 check(p.values(0)==[333.25,120.121,8,"2 / 5",0],"Exact account values not displayed")
 check(p.values(1)[3]=="1 / 100","Assigned/total freight ratio incorrect")
 check(p.values(2)[1]==70 and p.values(2)[3]==null and p.values(2)[4]==null,"Legacy spend fallback or unknown freight/civic misreported")
 check(p.values(6)[1]==null,"Unrecorded spend converted into zero")
 check("Legacy final match record" in p.economy_tooltip(2,1,70),"Legacy spend basis not disclosed")
 check("2 residential, 1 exchange" in p.economy_tooltip(0,4,0),"Completed civic wings missing")
 check("not Money or profit" in p.economy_note() and "after refunds" in p.economy_note(),"Account totals overclaim profit or exact full spending")
 p.sort_headers["Net spent"].pressed.emit()
 await process_frame
 p=panel(g)
 check(p.row_order[0]==1 and p.row_order[1]==0 and p.row_order[-1]==6,"Net spending must sort by raw fractional values with unknown last")
 p.sort_headers["Freight jobs"].pressed.emit()
 await process_frame
 p=panel(g)
 check(p.row_order[0]==0 and p.row_order[1]==1 and p.row_order[-2]==2 and p.row_order[-1]==6,"Freight sorted by ratio string or included unrecorded rows")
 select(g,"Stockpiles")
 await process_frame
 p=panel(g)
 layout(g)
 check(p.economy_view==2 and p.sort_column=="","Stockpiles inherited account sort")
 check(p.values(0)==[12.121,200,300,25,440],"Exact exit reserves not displayed")
 for i in [2,3,6]:check(p.values(i)==[null,null,null,null,null],"God or legacy stockpile shown as actual")
 check("God-mode" in p.economy_tooltip(3,0,null) and "older match" in p.economy_tooltip(2,0,null),"Unknown balances not explained")
 check("own exit" in p.economy_note() and "Not a common end-time" in p.economy_note(),"Stockpile basis is not clearly labeled exit-time")
 p.sort_headers["Food"].pressed.emit()
 await process_frame
 p=panel(g)
 check(p.row_order.find(1)<p.row_order.find(0) and p.row_order.slice(-3)==[2,3,6],"Stockpile sort lost raw precision or put unknown before actual")
 click(g,"Freight")
 await process_frame
 p=panel(g)
 layout(g)
 check(p.economy_view==3 and p.sort_column=="" and p.column_names().has("Truck trips") and p.column_names().has("Total Steel"),"Freight view or independent column names missing")
 check(p.values(0)==[2,22,1,46,68] and p.values(1)==[1,31,2,100,131],"Freight mode-specific and total values wrong")
 check(p.values(3)==[1,11,0,0,11] and p.values(4)==[0,0,0,0,0],"God recorded credit or genuine zero lost")
 for i in [2,6]:check(p.values(i)==[null,null,null,null,null] and "not recorded" in p.economy_tooltip(i,0,null),"Legacy/invalid unknown converted to zero")
 check("not remaining stock or profit" in p.economy_note(),"Freight credit description overstates profit")
 p.sort_headers["Total Steel"].pressed.emit()
 await process_frame
 p=panel(g)
 check(p.row_order[0]==1 and p.row_order[1]==0 and p.row_order[-2]==2 and p.row_order[-1]==6,"Total credited steel sorting or unknown handling incorrect")
 click(g,"Market")
 await process_frame
 p=panel(g)
 layout(g)
 check(p.economy_view==4 and p.sort_column=="" and p.column_names().has("Lots bought") and p.column_names().has("Net Money"),"Market view or separate columns missing")
 check(p.values(0)==[5,1,856,85,-771] and p.values(1)==[1,5,161,648,487],"Actual per-seat exchange counts and negative cash flow wrong")
 check(p.values(3)==[1,0,115,0,-115] and p.values(4)==[0,0,0,0,0],"God actual market events and known zero lost")
 for i in [2,6]:check(p.values(i)==[null,null,null,null,null] and "not recorded" in p.economy_tooltip(i,0,null),"Missing or invalid market record converted to zero")
 check("Steel: 5" in p.economy_tooltip(0,0,5) and "Food: 1" in p.economy_tooltip(0,1,1),"Commodity counts absent")
 check("not profit" in p.economy_note(),"Net Money mislabeled profit")
 p.sort_headers["Net Money"].pressed.emit()
 await process_frame
 p=panel(g)
 check(p.row_order[0]==1 and p.row_order.find(0)>p.row_order.find(3) and p.row_order[-2]==2 and p.row_order[-1]==6,"Market sort lost negative numeric values or unknown handling")
 # Preserve per-view preferences through tabs/resize, and do not alter
 # the underlying rows or issue gameplay orders.
 var saved=report.duplicate(true)
 select(g,"Income")
 await process_frame
 check(panel(g).sort_column=="Food","Income sort lost after comparing accounts")
 select(g,"Accounts")
 await process_frame
 check(panel(g).sort_column=="Freight jobs","Account sort lost")
 g.show_results(4)
 g.show_results(2)
 await process_frame
 check(panel(g).economy_view==1 and panel(g).sort_column=="Freight jobs","Subview lost on tab switch")
 g.size=Vector2(1600,900);g.ui.size=g.size;root.size=Vector2i(g.size)
 g.show_results(2)
 await process_frame
 layout(g)
 select(g,"Stockpiles")
 await process_frame
 layout(g)
 check(panel(g).sort_column=="Food","Stockpile sort lost on larger viewport")
 click(g,"Freight")
 await process_frame
 layout(g)
 check(panel(g).sort_column=="Total Steel","Freight sort lost on larger viewport")
 click(g,"Market")
 await process_frame
 layout(g)
 check(panel(g).sort_column=="Net Money","Market sort lost on larger viewport")
 check(report==saved and g.sent.is_empty(),"Browsing mutated results or sent an order")
 report.erase("marketLots")
 g.show_results(2);await process_frame
 check(panel(g).market_readout().is_empty(),"Missing historical market total fabricated as zero")
 if not failures:print("Pass: 12-seat sortable Income/Accounts/Stockpiles/Freight/Market, real native clicks, exact raw values, independent sorts, frozen/God/legacy data, market privacy and compact/larger layouts")
 g.free()
 quit(1 if failures else 0)
