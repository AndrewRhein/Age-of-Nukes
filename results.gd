extends Control

# A static overlay above the command panel. Rebuild only on tab or size
# changes. Nothing reads live units or uses the viewer's current seat.
const TABS=["Score","Military","Economy","Technology","Society","Timeline"]
const COLUMNS=[
 ["Result","Economy","Army","Total","Last active"],
 ["Ground","Aircraft","Navy","In service","Lost"],
 ["Food","Timber","Steel","Oil","Taxes"],
 ["Era","2000s","Modern Day","Researched","Known / total"],
 ["Population","Peak","Workers","Buildings","Last active"]]
const NOTES=[
 "Score uses standing assets at exit. The match objective decides the winner.",
 "Military units at exit include transported and hangared units. Losses exclude forces cleared on defeat.",
 "Gross income includes worker deliveries, fishing, trade, pumps and taxes. Starting supplies and market exchanges are excluded.",
 "Known includes starting upgrades. The total excludes national restrictions. Researched counts only upgrades completed during play.",
 "Population includes passengers and units in hangars. Buildings exclude unfinished sites, walls and surface tiles.",
 "Hover for population. Click or press Space to pin or release. Scroll or use Up and Down to step. Select a commander to highlight their line."]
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
  2:return r.income
  3:return [g.ERAS[int(r.era)],clock(r.industrial),clock(r.modern),r.researched,"%d / %d"%[r.known,r.possible] if r.has("possible") else r.known]
  _:return [r.pop,r.peak,r.workers,r.buildings,clock(r.end)]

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
 cell("%s    /    %s    /    %s"%[objective,g.db.maps[int(g.session.map)],clock(g.state.tick)],x+width-470,y+12,470,38,g.FADE,HORIZONTAL_ALIGNMENT_RIGHT)
 var span=(width+6)/TABS.size()
 for j in TABS.size():
  g.button(TABS[j],x+j*span,y+64,span-6,39,g.show_results.bind(j),j==tab)
 var area=Rect2(x,y+122,width,extent.y-216)
 if tab==5:timeline(area)
 else:table(area)
 var bottom=frame.end.y-66
 var note=cell(score_note() if tab==0 else NOTES[tab],x,bottom-7,width-330,56,g.FADE,HORIZONTAL_ALIGNMENT_LEFT,14)
 note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 g.button("Battlefield",x+width-310,bottom,146,40,g.show_results.bind(-1)).tooltip_text="Return to the map   ·   Esc"
 g.button("Leave match",x+width-154,bottom,154,40,g.end_match,true)

# Keep a separate ordering of seats; never reorder the report itself. The
# timeline, player palettes, team victory and exported standings all use
# the original seat indices. Sort choices are local UI preferences per tab.
func column_names():
 var names=["Commander","Nation"]+COLUMNS[tab]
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
   var index=COLUMNS[2].find(column)
   if index>=0:return r.income[index]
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

func order_rows():
 row_order.clear()
 for i in rows.size():row_order.append(i)
 var preference=g.get_meta("results_sort",{}).get(str(tab),{})
 sort_column=preference.get("column","")
 sort_descending=preference.get("descending",false)
 if sort_column in column_names():row_order.sort_custom(seat_before)
 else:sort_column=""

func choose_sort(column):
 var preferences=g.get_meta("results_sort",{}).duplicate()
 var default_direction=sort_default_descending(column)
 if sort_column!=column:
  preferences[str(tab)]={"column":column,"descending":default_direction}
 elif sort_descending==default_direction:
  preferences[str(tab)]={"column":column,"descending":not default_direction}
 else:
  preferences.erase(str(tab))
 g.set_meta("results_sort",preferences)
 g.show_results(tab)

func sort_header(text,x,y,w,h,align=HORIZONTAL_ALIGNMENT_RIGHT):
 var active=sort_column==text
 var display=("▼  " if sort_descending else "▲  ")+text if active else text
 var b=g.button(display,x,y,w,h,choose_sort.bind(text))
 # Leave focus on the results overlay so Left/Right still switch tabs.
 b.alignment=align
 b.add_theme_font_size_override("font_size",14 if w>=100 else 12)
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
 sort_headers[text]=b

func table(area):
 var x=area.position.x
 var y=area.position.y
 var step=minf(48.,floor((area.size.y-34.)/rows.size()))
 var columns=COLUMNS[tab]
 if tab==0 and score_column:columns=columns+[score_column]
 var span=(area.size.x-392.)/columns.size()
 order_rows()
 sort_header("Commander",x+10,y,226,28,HORIZONTAL_ALIGNMENT_LEFT)
 sort_header("Nation",x+238,y,144,28,HORIZONTAL_ALIGNMENT_LEFT)
 for j in columns.size():
  sort_header(columns[j],x+384+j*span,y,span-8,28)
 var top=1.
 for r in rows:top=maxf(top,r.total)
 for display_index in row_order.size():
  var i=row_order[display_index]
  var player=g.session.players[i]
  var pos=y+34+display_index*step
  var stripe=Rect2(x,pos,area.size.x,step-2)
  stripes.append(stripe)
  stripe_seats.append(i)
  var name_label=cell(commander(i),x+18,pos,218,step-2,g.GOLD if won(i) else g.LIGHT)
  name_label.mouse_filter=Control.MOUSE_FILTER_STOP
  name_label.tooltip_text=commander(i)+("   ·   "+rows[i].reason if rows[i].reason else "")
  cell(g.db.nations[int(player.civ)][0],x+244,pos,142,step-2,g.FADE)
  var entries=values(i)
  for j in entries.size():
   var entry=entries[j]
   var left=x+384+j*span
   var value=entry if entry is String else str(int(entry))
   var timed=tab==0 and j==5 and score_column=="Side value"
   var race=tab==0 and j==5 and score_column=="Race %"
   var key=timed or race or (tab==0 and j in [0,3])
   var label=cell(value,left,pos,span-8,step-2,g.GOLD if key and won(i) else g.LIGHT,HORIZONTAL_ALIGNMENT_RIGHT)
   if timed:
    label.mouse_filter=Control.MOUSE_FILTER_STOP
    label.tooltip_text="Out before scoring at the time limit."
    if rows[i].has("investment"):
     label.tooltip_text="This commander contributed %s of %s at the deadline. Unspent resources are excluded."%[side_value(rows[i].investment),value]
   if race and rows[i].has("prosperityEarned"):
    label.mouse_filter=Control.MOUSE_FILTER_STOP
    label.tooltip_text="This commander earned %s. Team earned %s of %s."%[side_value(rows[i].prosperityEarned),side_value(rows[i].prosperitySide),side_value(rows[i].prosperityGoal)]
   if tab==0 and j==3:
    bars.append(Rect2(left+6,pos+step-6,(span-14)*rows[i].total/top,2))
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
 for i in rows.size():
  var row=rows[i]
  counts[i].text="Out" if tick>row.end else str(int(row.pop if tick==row.end else sample[i+1]))
 queue_redraw()

func pin_sample(index):
 pinned=true
 inspect_sample(clampi(index,0,ticks.size()-1))

func _unhandled_key_input(event):
 if tab!=5 or ticks.is_empty() or not event.pressed:return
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

func timeline(area):
 var step=minf(46.,floor(area.size.y/rows.size()))
 var peak=1
 for i in rows.size():
  peak=maxi(peak,int(rows[i].peak))
  var pos=area.position+Vector2(16,step*i)
  var b=g.button(commander(i),pos.x,pos.y,188,step-4,select_line.bind(i))
  b.alignment=HORIZONTAL_ALIGNMENT_LEFT
  b.toggle_mode=true
  b.tooltip_text="%s   ·   Peak %d   ·   Last active %s"%[commander(i),rows[i].peak,clock(rows[i].end)]
  if rows[i].reason:b.tooltip_text+="   ·   "+rows[i].reason
  legend.append(b)
  counts.append(cell("",pos.x+190,pos.y,46,step-4,g.LIGHT,HORIZONTAL_ALIGNMENT_RIGHT,14))
 graph=Rect2(area.position+Vector2(316,40),area.size-Vector2(352,82))
 stamp=cell("",graph.position.x,area.position.y,232,26,g.GOLD,HORIZONTAL_ALIGNMENT_LEFT,14)
 objective_label=cell("",graph.position.x+236,area.position.y,graph.size.x-236,26,g.LIGHT,HORIZONTAL_ALIGNMENT_RIGHT,14)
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
 for i in stripes.size():
  var r=stripes[i]
  draw_rect(r,Color("1e3440") if i%2==0 else Color("152835"))
  draw_rect(Rect2(r.position,Vector2(5,r.size.y)),g.vis.palette[stripe_seats[i]])
 for i in bars.size():draw_rect(bars[i],g.vis.palette[bar_seats[i]])
 if tab!=5:return
 draw_rect(graph,Color("091621"))
 for j in 5:
  var y=graph.end.y-j*graph.size.y/4.
  draw_line(Vector2(graph.position.x,y),Vector2(graph.end.x,y),Color("334854"))
 for i in paths.size():
  var colour=g.vis.palette[i].lightened(.12)
  draw_rect(Rect2(legend[i].position-Vector2(14,0),Vector2(7,legend[i].size.y)),colour)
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
