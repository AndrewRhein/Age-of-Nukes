extends Control

# A static overlay above the command panel. Rebuild only on tab or size
# changes. Nothing reads live units or uses the viewer's current seat.
const TABS=["Score","Military","Economy","Technology","Society","Timeline"]
const COLUMNS=[
 ["Result","Economy","Army","Total","Last active"],
 ["Ground","Aircraft","Navy","In service","Lost"],
 ["Food","Timber","Steel","Oil","Money"],
 ["Era","2000s","Modern Day","Researched","Known / total"],
 ["Population","Peak","Workers","Buildings","Last active"]]
const NOTES=[
 "Score uses standing assets at exit. The match objective decides the winner.",
 "Military units at exit include transported and hangared units. Losses exclude forces cleared on defeat.",
 "Recorded income includes gathering, fishing, returned freight, oil, taxes, commissions and civic relief. Starting supplies, gifts, refunds and market exchanges are excluded.",
 "Known includes starting upgrades. The total excludes national restrictions. Researched counts only upgrades completed during play.",
 "Population includes passengers and units in hangars. Buildings exclude unfinished sites, walls and surface tiles.",
 "Hover for population. Click or press Space to pin or release. Scroll or use Up and Down to step. Select a commander to highlight their line."]
const ECONOMY_VIEWS=["Income","Accounts","Stockpiles"]
const ACCOUNT_COLUMNS=["Income","Net spent","Workers","Freight jobs","Civic credits"]
const COMMODITIES=["Food","Timber","Steel","Oil","Money"]
var economy_view=0
const OBJECTIVE_COLUMNS={"regicide":"Status","hill":"Best hold","wonder":"Best build","defend":"Best attempt","prosperity":"Race %"}
var victory
var score_column=""
var g
var frame:Rect2
var rows:Array
var tab:int
var highlight=-1
var graph:Rect2
var paths=[]
var bars=[]
var legend=[]
var counts=[]
var ticks=PackedInt32Array()
var sample_index=-1
var pinned=false
var stamp:Label
var objective_label:Label
var stripes=[]
var stripe_seats=[]
var bar_seats=[]
var row_order=[]
var sort_headers={}
var sort_column=""
var sort_descending=false
const MIN_ROW=34.
const GUTTER=22.
var row_scroll:ScrollContainer
var row_body:Control
var row_origin=Vector2.ZERO
var row_step=MIN_ROW
var legend_scroll:ScrollContainer
var legend_body:Control
var legend_origin=Vector2.ZERO
var legend_step=MIN_ROW
var scroll_hint:Label

static func clock(t):
 if t<0:return "—"
 var seconds=int(t/10)
 return "%d:%02d"%[int(seconds/60),seconds%60]

func won(i):
 var winner=int(g.state.win)
 return winner>=0 and g.session.allies[i]==g.session.allies[winner]

static func side_value(value):
 return str(int(value)) if value==int(value) else "%.2f"%value

func objective_value(r):
 if score_column=="Side value":return side_value(r.timeValue) if r.has("timeValue") else "—"
 match victory:
  "prosperity":return "%d%%"%int(r.prosperityPercent) if r.has("prosperityPercent") else "—"
  "time":return side_value(r.timeValue) if r.has("timeValue") else "—"
  "regicide":
   return {"lost the command tank":"Tank lost","lost the last unit producer":"Base lost",
    "removed from power":"Deposed","resigned":"Resigned","":"Standing"}.get(r.reason,"Out")
  "hill":return clock(r.hillBest) if r.get("hillBest",0)>0 else "—"
  "wonder","defend":
   if not r.has("wonderTicks"):return "—"
   var plan=g.state.wonder
   var elapsed=int(r.wonderTicks)
   if elapsed<plan.duration:return "Build "+clock(elapsed)
   if not plan.hold:return "Built"
   if elapsed>=plan.duration+plan.hold:return "Defended"
   return "Held "+clock(elapsed-plan.duration)
 return "—"

static func deadline_note(game):
 var secondary=int(game.session.get("secondaryLimit",0))>0
 if (game.session.get("victory","")!="time" and not secondary) or not game.state.has("results"):return ""
 # Count allied rows once. A seat may lose its last producer on the
 # deadline, so use the first eligible seat instead of the final survivor.
 var sides={}
 var best=-1
 var seat=0
 var report=game.state.results.rows
 for i in report.size():
  if not report[i].has("timeValue"):continue
  var value=report[i].timeValue
  sides[game.session.allies[i]]=value
  if value>best:
   best=value
   seat=i+1
 if sides.size()<2:return ""
 if game.state.win==-2:return "No side survived the deadline."
 var totals=sides.values()
 totals.sort()
 if best==totals[-2]:return ("Secondary deadline tied at %s. Seat %d won." if secondary else "Tied at %s. Seat %d won the tiebreak.")%[side_value(best),seat]
 if secondary:return "Secondary deadline reached. Margin: %s."%side_value(best-totals[-2])
 return "Time limit reached. Winning margin of %s over the next side."%side_value(best-totals[-2])

func score_note():
 if score_column=="Side value":
  return deadline_note(g)+" Side value combines allies' unit and building costs. The lowest active seat breaks ties."
 if victory=="prosperity":
  return g.result_note()+" Team race progress includes earned contributions from all original members."
 if victory=="regicide":return "Status shows how each commander left the battle. A surviving ally can still win for the team."
 if victory not in ["hill","wonder","defend"]:return NOTES[0]
 var finish="No side survived." if g.state.win==-2 else "The last surviving side won."
 if victory=="hill":
  if g.state.hill.held>=g.state.hill.goal:finish=g.result_note()
  return finish+" Best hold is the longest run by a side. Contested time is excluded."
 if g.state.wonder.get("decided",false):finish=g.result_note()
 return finish+" Each row shows the furthest stage of one attempt. Held time starts after construction."

func values(i):
 var r=rows[i]
 match tab:
  0:
   var scores=["Draw" if g.state.win==-2 else "Won" if won(i) else "Lost",r.economy,r.army,r.total,clock(r.end)]
   if score_column:scores.append(objective_value(r))
   return scores
  1:return [r.land,r.air,r.navy,r.land+r.air+r.navy,r.lost]
  2:return economy_values(i)
  3:return [g.ERAS[int(r.era)],clock(r.industrial),clock(r.modern),r.researched,"%d / %d"%[r.known,r.possible] if r.has("possible") else r.known]
  _:return [r.pop,r.peak,r.workers,r.buildings,clock(r.end)]

# The new views read frozen recorder rows. Missing legacy values are
# unknown, not zero; raw numbers stay numeric for sorting.
static func finite_number(v):
 return v if (v is int or v is float) and is_finite(v) else null

func resources_or_unknown(value):
 if value is Array and value.size()==5:return value.map(finite_number)
 return [null,null,null,null,null]

func civilian(i):
 var value=rows[i].get("civilian",{})
 return value if value is Dictionary else {}

func income_total(i):
 var values=resources_or_unknown(rows[i].get("income"))
 if values.has(null):return null
 return values.reduce(func(total,value):return total+value,0.)

func legacy_spend(i):
 var report=g.state.get("report",[])
 if report is Array and i<report.size() and report[i] is Dictionary:return finite_number(report[i].get("spent"))
 return null

func recorded_spend(i):
 var value=finite_number(civilian(i).get("spent"))
 return value if value!=null else legacy_spend(i)

func freight_count(i):
 var data=civilian(i)
 var assigned=finite_number(data.get("assignedFreight"))
 var total=finite_number(data.get("freight"))
 if assigned==null or total==null or assigned<0 or total<assigned or assigned!=floor(assigned) or total!=floor(total):return null
 return "%d / %d"%[assigned,total]

func economy_values(i):
 var r=rows[i]
 var data=civilian(i)
 match economy_view:
  1:return [income_total(i),recorded_spend(i),finite_number(r.get("workers")),freight_count(i),finite_number(data.get("civicCredits"))]
  2:return resources_or_unknown(data.get("stock")) if not data.get("god",false) else resources_or_unknown(null)
 return resources_or_unknown(r.get("income"))

func data_columns():
 if tab==2 and economy_view==1:return ACCOUNT_COLUMNS.duplicate()
 return COLUMNS[tab].duplicate()

func economy_note():
 if economy_view==1:return "Income totals credited resource units, not Money or profit. Net spent is recorded costs after refunds, excluding gifts and market trades. Workforce, freight jobs and civic credits are at exit."
 if economy_view==2:return "Balances at each commander's own exit, before assets are cleared. Not a common end-time snapshot. God-mode artificial reserves and unrecorded legacy data are unavailable."
 return NOTES[2]

func market_readout():
 var data=g.state.results.get("marketLots",{})
 if not data is Dictionary:return {}
 var bought=data.get("bought",[])
 var sold=data.get("sold",[])
 var lot=finite_number(data.get("lot"))
 if not bought is Array or not sold is Array or bought.size()!=4 or sold.size()!=4 or lot==null or lot<=0 or lot!=floor(lot):return {}
 if bought.any(func(v):return finite_number(v)==null or v<0 or v!=floor(v)) or sold.any(func(v):return finite_number(v)==null or v<0 or v!=floor(v)):return {}
 var total_b=bought.reduce(func(a,b):return a+b,0)
 var total_s=sold.reduce(func(a,b):return a+b,0)
 var details=[]
 for i in 4:details.append("%s: %d bought / %d sold"%[COMMODITIES[i],bought[i],sold[i]])
 return {"text":"All markets: %d bought · %d sold (%d-unit lots)"%[total_b,total_s,lot],
  "tip":"Match-wide totals across all seats, not per player. "+"; ".join(details)+"."}

func select_economy(view):
 g.set_meta("results_economy_view",view)
 g.show_results(2)

func economy_toolbar(area):
 var x=area.position.x
 var y=area.position.y
 for i in ECONOMY_VIEWS.size():
  var b=g.button(ECONOMY_VIEWS[i],x+i*112,y,106,25,select_economy.bind(i),economy_view==i)
  b.add_theme_font_size_override("font_size",13)
  b.tooltip_text=["Recorded income by resource","Credited resources, recorded spending and services at exit","Actual resource balances frozen at each seat's exit"][i]
 var market=market_readout()
 var label=cell(market.get("text","Match-wide market totals unavailable"),x+348,y,area.size.x-348,25,g.FADE,HORIZONTAL_ALIGNMENT_RIGHT,12)
 label.mouse_filter=Control.MOUSE_FILTER_STOP
 label.tooltip_text=market.get("tip","Older match data did not include final market activity.")
 return Rect2(area.position+Vector2(0,30),area.size-Vector2(0,30))

func economy_tooltip(i,j,value):
 var data=civilian(i)
 var amount=str(value)
 if economy_view==2:
  if data.get("god",false):return "Artificial God-mode reserves are omitted."
  if value==null:return "Exit stockpile was not recorded in this older match."
  return COMMODITIES[j]+": "+amount+" at this commander's exit, before the defeat sweep."
 if economy_view==1:
  match j:
   0:return "Total recorded resource units credited: "+amount+". Includes civic relief; not Money or profit." if value!=null else "Recorded income unavailable."
   1:
    if value==null:return "Recorded spending unavailable."
    var basis="Net recorded project and production costs: "+amount+". After refunds; market exchanges and transfers excluded."
    return basis if finite_number(data.get("spent"))!=null else basis+" Legacy final match record; no frozen exit snapshot."
   2:return "Surviving workers at this commander's exit, including passengers."
   3:return "Assigned freight jobs / surviving trucks and container vessels at exit (including blocked or recalled routes). Not completed trips or freight earnings." if value!=null else "Freight state at exit was not recorded."
   4:
    if value==null:return "Civic state at exit was not recorded."
    var homes=finite_number(data.get("residential"))
    var exchange=finite_number(data.get("exchange"))
    var wings=" Completed wings: %d residential, %d exchange."%[homes,exchange] if homes!=null and exchange!=null else ""
    return "Unspent civic credits at exit, not total earned or used."+wings
 if value==null:return "Recorded "+COMMODITIES[j]+" income unavailable."
 if j==2:return "Recorded Steel: "+amount+". Includes returned freight deliveries; freight income is not separately recorded."
 if j==4:return "Recorded Money: "+amount+". Includes taxes and exchange commissions, not market sales."
 return "Recorded "+COMMODITIES[j]+": "+amount+" credited by exit; not starting resources or transfers."

func commander(i):
 var team=int(g.session.players[i].team)
 return ("%d   "%[i+1])+("T%d   "%team if team else "")+g.session.players[i].name

func cell(text,x,y,w,h,colour,align=HORIZONTAL_ALIGNMENT_LEFT,fs=15):
 var n=g.label(text,x,y,w,h,fs,colour)
 n.horizontal_alignment=align
 n.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
 return n

func build(game):
 g=game
 rows=g.state.results.rows
 tab=g.results_tab
 economy_view=clampi(int(g.get_meta("results_economy_view",0)),0,ECONOMY_VIEWS.size()-1)
 g.mount(self,0,0,g.size.x,g.size.y)
 var extent=(g.size-Vector2(64,48)).min(Vector2(1340,820))
 frame=Rect2((g.size-extent)*.5,extent)
 var x=frame.position.x+26
 var y=frame.position.y
 var width=extent.x-52
 var title=cell(g.result_title(),x,y+8,width-470,46,g.GOLD,HORIZONTAL_ALIGNMENT_LEFT,31)
 title.add_theme_font_override("font",g.SERIF)
 victory=g.session.get("victory","conquest")
 score_column=OBJECTIVE_COLUMNS.get(victory,"")
 if deadline_note(g):score_column="Side value"
 var objective=g.result_objective()
 var caption=cell("%s    /    %s    /    %s"%[objective,g.db.maps[int(g.session.map)],clock(g.state.tick)],x+width-470,y+12,470,38,g.FADE,HORIZONTAL_ALIGNMENT_RIGHT)
 caption.mouse_filter=Control.MOUSE_FILTER_STOP
 caption.tooltip_text=caption.text
 var span=(width+6)/TABS.size()
 for j in TABS.size():
  g.button(TABS[j],x+j*span,y+64,span-6,39,g.show_results.bind(j),j==tab)
 var area=Rect2(x,y+122,width,extent.y-216)
 if tab==5:timeline(area)
 else:table(economy_toolbar(area) if tab==2 else area)
 var bottom=frame.end.y-66
 var note=cell(score_note() if tab==0 else economy_note() if tab==2 else NOTES[tab],x,bottom-7,width-330,56,g.FADE,HORIZONTAL_ALIGNMENT_LEFT,14)
 note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 if extent.x<1100:note.add_theme_font_size_override("font_size",12)
 note.mouse_filter=Control.MOUSE_FILTER_STOP
 note.tooltip_text=note.text
 g.button("Battlefield",x+width-310,bottom,146,40,g.show_results.bind(-1)).tooltip_text="Return to the map   ·   Esc"
 g.button("Return to editor" if g.has_method("can_return_to_scenario_editor") and g.can_return_to_scenario_editor() else "Leave match",x+width-154,bottom,154,40,g.end_match,true)

# Keep a separate ordering of seats; never reorder the report itself. The
# timeline, player palettes, team victory and exported standings all use
# the original seat indices. Sort choices are local UI preferences per tab.
func column_names():
 var names=["Commander","Nation"]+data_columns()
 if tab==0 and score_column:names.append(score_column)
 return names

func sort_default_descending(column):
 return column not in ["Commander","Nation","Status"]

func sort_value(i,column):
 var r=rows[i]
 if column=="Commander":return g.session.players[i].name
 if column=="Nation":return g.db.nations[int(g.session.players[i].civ)][0]
 if column=="Last active":return r.end if r.end>=0 else null
 match tab:
  0:
   match column:
    "Result":return 1 if g.state.win==-2 else 2 if won(i) else 0
    "Economy":return r.economy
    "Army":return r.army
    "Total":return r.total
    "Side value":return r.get("timeValue")
    "Race %":return r.get("prosperityPercent")
    "Status":return objective_value(r)
    "Best hold":return r.hillBest if r.get("hillBest",0)>0 else null
    "Best build","Best attempt":return r.get("wonderTicks")
  1:
   match column:
    "Ground":return r.land
    "Aircraft":return r.air
    "Navy":return r.navy
    "In service":return r.land+r.air+r.navy
    "Lost":return r.lost
  2:
   var index=data_columns().find(column)
   if index>=0:
    if economy_view==1 and index==3:
     return finite_number(civilian(i).get("assignedFreight")) if freight_count(i)!=null else null
    return economy_values(i)[index]
  3:
   match column:
    "Era":return r.era
    "2000s":return r.industrial if r.industrial>=0 else null
    "Modern Day":return r.modern if r.modern>=0 else null
    "Researched":return r.researched
    "Known / total":return r.known
  4:
   match column:
    "Population":return r.pop
    "Peak":return r.peak
    "Workers":return r.workers
    "Buildings":return r.buildings
 return null

func seat_before(a,b):
 var left=sort_value(a,sort_column)
 var right=sort_value(b,sort_column)
 # Unknown/missing data stays at the end in either direction, and ties
 # remain in lobby seat order. Compare times and fractional values in
 # their original numeric form, never as their formatted strings.
 if left==null:return right==null and a<b
 if right==null:return true
 var order=0
 if left is String:
  order=left.naturalnocasecmp_to(right)
 elif left<right:order=-1
 elif left>right:order=1
 if order==0:return a<b
 return order>0 if sort_descending else order<0

func sort_key():return str(tab)+":"+str(economy_view) if tab==2 and economy_view else str(tab)

func order_rows():
 row_order.clear()
 for i in rows.size():row_order.append(i)
 var preference=g.get_meta("results_sort",{}).get(sort_key(),{})
 sort_column=preference.get("column","")
 sort_descending=preference.get("descending",false)
 if sort_column in column_names():row_order.sort_custom(seat_before)
 else:sort_column=""

func choose_sort(column):
 var preferences=g.get_meta("results_sort",{}).duplicate()
 var default_direction=sort_default_descending(column)
 if sort_column!=column:
  preferences[sort_key()]={"column":column,"descending":default_direction}
 elif sort_descending==default_direction:
  preferences[sort_key()]={"column":column,"descending":not default_direction}
 else:
  preferences.erase(sort_key())
 g.set_meta("results_sort",preferences)
 g.show_results(tab)

func sort_header(text,x,y,w,h,align=HORIZONTAL_ALIGNMENT_RIGHT):
 var active=sort_column==text
 var display=("▼  " if sort_descending else "▲  ")+text if active else text
 var b=g.button(display,x,y,w,h,choose_sort.bind(text))
 # Leave focus on the results overlay so Left/Right still switch tabs.
 b.alignment=align
 b.add_theme_font_size_override("font_size",14 if w>=112 else 12)
 b.add_theme_color_override("font_color",g.GOLD if active else g.FADE)
 var styles={"normal":g.skin(Color("293d46") if active else Color("132630"),Color("b49b68") if active else Color("344957")),
  "hover":g.skin(Color("385468"),g.GOLD),"pressed":g.skin(Color("142535"),g.GOLD)}
 for key in styles:
  styles[key].content_margin_left=5
  styles[key].content_margin_right=5
  b.add_theme_stylebox_override(key,styles[key])
 b.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
 var action="Sort descending" if sort_default_descending(text) else "Sort ascending"
 if active:
  action="Reverse sort" if sort_descending==sort_default_descending(text) else "Return to seat order"
 b.tooltip_text=text+"  ·  "+action
 if text=="Known / total":b.tooltip_text+=" by known technology count"
 if text in ["2000s","Modern Day","Last active"]:b.tooltip_text+=" by match time"
 if tab==2 and economy_view==1:
  var descriptions={"Income":"credited resource units, not profit","Net spent":"recorded payments minus refunds","Workers":"surviving workers at exit","Freight jobs":"assigned / live freight vehicles, sorted by assigned","Civic credits":"unspent credits at exit"}
  if descriptions.has(text):b.tooltip_text+=" · "+descriptions[text]
 elif tab==2 and economy_view==2 and text in COMMODITIES:b.tooltip_text+=" · actual balance at own exit"
 sort_headers[text]=b

# Native clipping keeps the table and timeline legend independently usable
# with twelve seats on short windows. Headers and the graph never scroll.
func scroll_body(rect,height):
 var pane=g.mount(ScrollContainer.new(),rect.position.x,rect.position.y,rect.size.x,rect.size.y)
 pane.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 pane.vertical_scroll_mode=ScrollContainer.SCROLL_MODE_AUTO
 pane.mouse_filter=Control.MOUSE_FILTER_STOP
 var body=Control.new()
 body.mouse_filter=Control.MOUSE_FILTER_PASS
 body.custom_minimum_size=Vector2(maxf(1.,rect.size.x-GUTTER),maxf(rect.size.y,height))
 pane.add_child(body)
 return [pane,body]

func in_body(n,body,origin):
 var pos=n.position-origin
 n.reparent(body,false)
 n.position=pos
 return n

func draw_rows():
 for i in stripes.size():
  var r=Rect2(stripes[i].position-row_origin,stripes[i].size)
  row_body.draw_rect(r,Color("1e3440") if i%2==0 else Color("152835"))
  row_body.draw_rect(Rect2(r.position,Vector2(5,r.size.y)),g.vis.palette[stripe_seats[i]])
 for i in bars.size():
  row_body.draw_rect(Rect2(bars[i].position-row_origin,bars[i].size),g.vis.palette[bar_seats[i]])

func update_scroll_hint(_value=0.):
 if not is_instance_valid(scroll_hint):return
 var pane=legend_scroll if tab==5 else row_scroll
 if not is_instance_valid(pane):return
 var bar=pane.get_v_scroll_bar()
 var step=legend_step if tab==5 else row_step
 if bar.max_value<=bar.page:
  scroll_hint.text="%d commanders"%rows.size()
 else:
  var first=clampi(floori(bar.value/step)+1,1,rows.size())
  var last=clampi(ceili((bar.value+bar.page)/step),first,rows.size())
  scroll_hint.text="%d–%d / %d commanders  ·  PgUp/PgDn"%[first,last,rows.size()]

func attach_scroll_hint(pane,rect):
 scroll_hint=cell("",rect.position.x,rect.position.y,rect.size.x,rect.size.y,g.FADE,HORIZONTAL_ALIGNMENT_RIGHT,12)
 pane.get_v_scroll_bar().value_changed.connect(update_scroll_hint)
 pane.get_v_scroll_bar().changed.connect(update_scroll_hint)
 update_scroll_hint.call_deferred()

func table(area):
 var x=area.position.x
 var y=area.position.y
 var columns=data_columns()
 if tab==0 and score_column:columns=columns+[score_column]
 # Reserve the same scrollbar gutter in the header and the body and
 # favour the numerical comparison on compact widths.
 var available=area.size.x-GUTTER
 var commander_width=clampf(available*.205,146.,226.)
 var nation_width=clampf(available*.135,104.,144.)
 var first_value=x+commander_width+nation_width+12
 var span=(x+available-first_value)/columns.size()
 order_rows()
 sort_header("Commander",x+10,y,commander_width-4,28,HORIZONTAL_ALIGNMENT_LEFT)
 sort_header("Nation",x+commander_width+12,y,nation_width-4,28,HORIZONTAL_ALIGNMENT_LEFT)
 for j in columns.size():
  sort_header(columns[j],first_value+j*span,y,span-6,28)
 var body_rect=Rect2(x,y+34,area.size.x,area.size.y-54)
 row_origin=body_rect.position
 row_step=clampf(floor(body_rect.size.y/maxi(1,rows.size())),MIN_ROW,48.)
 var parts=scroll_body(body_rect,row_step*rows.size())
 row_scroll=parts[0]
 row_body=parts[1]
 row_body.draw.connect(draw_rows)
 attach_scroll_hint(row_scroll,Rect2(x,area.end.y-19,area.size.x-GUTTER,19))
 var top=1.
 for r in rows:top=maxf(top,r.total)
 for display_index in row_order.size():
  var i=row_order[display_index]
  var player=g.session.players[i]
  var pos=row_origin.y+display_index*row_step
  var stripe=Rect2(x,pos,available,row_step-2)
  stripes.append(stripe)
  stripe_seats.append(i)
  var name_label=in_body(cell(commander(i),x+18,pos,commander_width-12,row_step-2,g.GOLD if won(i) else g.LIGHT),row_body,row_origin)
  name_label.mouse_filter=Control.MOUSE_FILTER_STOP
  name_label.tooltip_text=commander(i)+("   ·   "+rows[i].reason if rows[i].reason else "")
  var nation_name=g.db.nations[int(player.civ)][0]
  var nation_label=in_body(cell(nation_name,x+commander_width+14,pos,nation_width-6,row_step-2,g.FADE),row_body,row_origin)
  nation_label.mouse_filter=Control.MOUSE_FILTER_STOP
  nation_label.tooltip_text=nation_name
  var entries=values(i)
  for j in entries.size():
   var entry=entries[j]
   var left=first_value+j*span
   var value="—" if entry==null else entry if entry is String else side_value(entry) if tab==2 else str(int(entry))
   var timed=tab==0 and j==5 and score_column=="Side value"
   var race=tab==0 and j==5 and score_column=="Race %"
   var key=timed or race or (tab==0 and j in [0,3])
   var label=in_body(cell(value,left,pos,span-6,row_step-2,g.GOLD if key and won(i) else g.LIGHT,HORIZONTAL_ALIGNMENT_RIGHT),row_body,row_origin)
   label.mouse_filter=Control.MOUSE_FILTER_STOP
   label.tooltip_text=columns[j]+": "+value
   if tab==2:label.tooltip_text=economy_tooltip(i,j,entry)
   if timed:
    label.tooltip_text="Out before scoring at the time limit."
    if rows[i].has("investment"):
     label.tooltip_text="This commander contributed %s of %s at the deadline. Unspent resources are excluded."%[side_value(rows[i].investment),value]
   if race and rows[i].has("prosperityEarned"):
    label.tooltip_text="This commander earned %s. Team earned %s of %s."%[side_value(rows[i].prosperityEarned),side_value(rows[i].prosperitySide),side_value(rows[i].prosperityGoal)]
   if tab==0 and j==3:
    bars.append(Rect2(left+6,pos+row_step-6,(span-14)*rows[i].total/top,2))
    bar_seats.append(i)

func select_line(i):
 highlight=-1 if highlight==i else i
 g.timeline_highlight=highlight
 for j in legend.size():legend[j].button_pressed=j==highlight
 queue_redraw()

# Use only facts known at the sampled tick, including after a project
# changes hands or disappears. Older reports contain only populations.
func sample_objective(sample):
 var tick=int(sample[0])
 if victory=="regicide":
  var lost=0
  for r in rows:
   if r.end<=tick and r.reason=="lost the command tank":lost+=1
  return "Command tanks lost   %d"%lost
 if victory=="time" and g.session.get("limit",0)>0:
  var left=ceili(maxf(0,g.session.limit-tick)/10.)
  return "Time limit   ·   %d:%02d left"%[int(left/60),left%60]
 var secondary=int(g.session.get("secondaryLimit",0))
 var countdown=""
 if secondary>0:
  if tick>=secondary and deadline_note(g):return "Secondary deadline · assets scored"
  var left=ceili(maxf(0,secondary-tick)/10.)
  countdown="Deadline %d:%02d"%[int(left/60),left%60]
 if sample.size()<=rows.size()+1:return countdown
 var status=sample.back()
 if victory=="prosperity":
  if countdown:
   return ("Race %d%% · "%int(status.percent) if status.leader>=0 else "")+countdown
  return "Race lead   ·   Seat %d   ·   %d%%"%[int(status.leader)+1,int(status.percent)] if status.leader>=0 else "No surviving side"
 if victory=="hill":
  var side=int(status.side)
  var owner="Neutral" if side<0 else "Team %d"%(side-100) if side>=100 else "Seat %d"%(side+1)
  return "Hill   ·   %s   ·   %s held"%[owner,clock(status.held)]+("   ·   Contested" if status.contested else "")
 if victory in ["wonder","defend"]:
  if status.leader<0:return "No active Wonder"
  var lead="Joint lead" if status.tied else "Seat %d"%(int(status.leader)+1)
  return "Wonder   ·   %s   ·   %s"%[lead,g.wonder_clock(status,tick)]
 return ""

func inspect_sample(index):
 sample_index=index
 g.timeline_pin=index if pinned else -1
 var sample=g.state.results.history[index]
 var tick=ticks[index]
 stamp.text="Population   ·   %s.%d"%[clock(tick),tick%10]+("   ·   Pinned" if pinned else "")
 objective_label.text=sample_objective(sample)
 objective_label.tooltip_text=objective_label.text
 stamp.tooltip_text=stamp.text
 for i in rows.size():
  var row=rows[i]
  counts[i].text="Out" if tick>row.end else str(int(row.pop if tick==row.end else sample[i+1]))
 queue_redraw()

func pin_sample(index):
 pinned=true
 inspect_sample(clampi(index,0,ticks.size()-1))

func _unhandled_key_input(event):
 if not event.pressed:return
 if event.keycode in [KEY_PAGEUP,KEY_PAGEDOWN]:
  var pane=legend_scroll if tab==5 else row_scroll
  if is_instance_valid(pane):
   var bar=pane.get_v_scroll_bar()
   bar.value+=(-1 if event.keycode==KEY_PAGEUP else 1)*maxf(1.,bar.page-MIN_ROW)
   get_viewport().set_input_as_handled()
  return
 if tab!=5 or ticks.is_empty():return
 match event.keycode:
  KEY_UP:pin_sample(sample_index-1)
  KEY_DOWN:pin_sample(sample_index+1)
  KEY_HOME:pin_sample(0)
  KEY_END:pin_sample(ticks.size()-1)
  KEY_SPACE:
   if not event.echo:
    pinned=not pinned
    inspect_sample(sample_index)
  _:return
 get_viewport().set_input_as_handled()

func _gui_input(event):
 if tab!=5 or ticks.is_empty() or not event is InputEventMouse or not graph.has_point(event.position):return
 var click=event is InputEventMouseButton and event.pressed
 if click and event.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN]:
  pin_sample(sample_index+(-1 if event.button_index==MOUSE_BUTTON_WHEEL_UP else 1))
  accept_event()
  return
 if click and event.button_index==MOUSE_BUTTON_LEFT:pinned=not pinned
 elif pinned or not event is InputEventMouseMotion:return
 # The last interval can be shorter and long matches thin old samples.
 var at=(event.position.x-graph.position.x)/graph.size.x*g.state.tick
 var index=mini(ticks.bsearch(ceili(at)),ticks.size()-1)
 if index>0 and at-ticks[index-1]<=ticks[index]-at:index-=1
 if click or index!=sample_index:inspect_sample(index)

func draw_legend():
 for i in legend.size():
  var colour=g.vis.palette[i].lightened(.12)
  legend_body.draw_rect(Rect2(legend[i].position-Vector2(14,0),Vector2(7,legend[i].size.y)),colour)

func timeline(area):
 var peak=1
 var legend_rect=Rect2(area.position,Vector2(270,area.size.y-20))
 legend_origin=legend_rect.position
 legend_step=clampf(floor(legend_rect.size.y/maxi(1,rows.size())),MIN_ROW,46.)
 var parts=scroll_body(legend_rect,legend_step*rows.size())
 legend_scroll=parts[0]
 legend_body=parts[1]
 legend_body.draw.connect(draw_legend)
 attach_scroll_hint(legend_scroll,Rect2(area.position+Vector2(0,area.size.y-19),Vector2(270,19)))
 for i in rows.size():
  peak=maxi(peak,int(rows[i].peak))
  var pos=legend_origin+Vector2(16,legend_step*i)
  var b=in_body(g.button(commander(i),pos.x,pos.y,175,legend_step-4,select_line.bind(i)),legend_body,legend_origin)
  b.alignment=HORIZONTAL_ALIGNMENT_LEFT
  b.toggle_mode=true
  b.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
  b.tooltip_text="%s   ·   Peak %d   ·   Last active %s"%[commander(i),rows[i].peak,clock(rows[i].end)]
  if rows[i].reason:b.tooltip_text+="   ·   "+rows[i].reason
  legend.append(b)
  counts.append(in_body(cell("",pos.x+177,pos.y,46,legend_step-4,g.LIGHT,HORIZONTAL_ALIGNMENT_RIGHT,14),legend_body,legend_origin))
 graph=Rect2(area.position+Vector2(316,40),area.size-Vector2(352,82))
 stamp=cell("",graph.position.x,area.position.y,232,26,g.GOLD,HORIZONTAL_ALIGNMENT_LEFT,14)
 objective_label=cell("",graph.position.x+236,area.position.y,graph.size.x-236,26,g.LIGHT,HORIZONTAL_ALIGNMENT_RIGHT,14)
 for heading in [stamp,objective_label]:heading.mouse_filter=Control.MOUSE_FILTER_STOP
 for sample in g.state.results.history:ticks.append(int(sample[0]))
 var ceiling=maxi(4,ceili(peak/4.)*4)
 var duration=maxf(1.,g.state.tick)
 for k in 5:
  var fraction=k/4.
  cell(str(int(ceiling*fraction)),graph.position.x-57,graph.end.y-fraction*graph.size.y-13,46,26,g.FADE,HORIZONTAL_ALIGNMENT_RIGHT,14)
  var time_label=clock(duration*fraction) if duration>=40 else "%.2f s"%(duration*fraction*.1)
  cell(time_label,graph.position.x+fraction*graph.size.x-35,graph.end.y+9,70,24,g.FADE,HORIZONTAL_ALIGNMENT_CENTER,14)
 for i in rows.size():
  var points=PackedVector2Array()
  for sample in g.state.results.history:
   if sample[0]>=rows[i].end:break
   points.append(Vector2(graph.position.x+sample[0]/duration*graph.size.x,graph.end.y-float(sample[i+1])/ceiling*graph.size.y))
  # End at the actual exit, even between samples. Do not interpolate a
  # defeated player's line all the way to zero at the end of the game.
  points.append(Vector2(graph.position.x+rows[i].end/duration*graph.size.x,graph.end.y-float(rows[i].pop)/ceiling*graph.size.y))
  paths.append(points)
 if g.timeline_highlight>=0 and g.timeline_highlight<legend.size():select_line(g.timeline_highlight)
 if not ticks.is_empty():
  if g.timeline_pin>=0:pin_sample(g.timeline_pin)
  else:inspect_sample(ticks.size()-1)

func plot(i,colour):
 var points=paths[i]
 if points.size()>1:draw_polyline(points,colour,3. if i==highlight else 2.,true)
 draw_circle(points[-1],4.,colour)

func _draw():
 draw_rect(Rect2(Vector2.ZERO,size),Color("030a11c4"))
 draw_rect(frame,Color("0c1b27"))
 draw_rect(frame,g.GOLD,false,1.5)
 draw_line(frame.position+Vector2(26,frame.size.y-80),frame.end-Vector2(26,80),Color("344957"))
 if tab!=5:return
 draw_rect(graph,Color("091621"))
 for j in 5:
  var y=graph.end.y-j*graph.size.y/4.
  draw_line(Vector2(graph.position.x,y),Vector2(graph.end.x,y),Color("334854"))
 for i in paths.size():
  var colour=g.vis.palette[i].lightened(.12)
  if i!=highlight:plot(i,Color(colour,.2 if highlight>=0 else 1.))
 if highlight>=0:plot(highlight,g.vis.palette[highlight].lightened(.25))
 if sample_index<0:return
 var tick=ticks[sample_index]
 var x=graph.position.x+graph.size.x*tick/maxf(1.,g.state.tick)
 draw_line(Vector2(x,graph.position.y),Vector2(x,graph.end.y),g.GOLD if pinned else g.FADE,1.5)
 for i in rows.size():
  if tick>rows[i].end or (highlight>=0 and highlight!=i):continue
  var point=paths[i][sample_index]
  draw_circle(point,5.,Color("091621"))
  draw_circle(point,3.5,g.vis.palette[i].lightened(.25))
