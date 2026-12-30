extends RefCounted

const FILTER_STATES=["All","Researched","Queued","Available","Needs building","Locked","Unavailable"]
const FILTER_LABELS=["All","Researched","Queued","Available","Needs site","Locked","Unavailable"]


# The bridge labels the existing followed-player report. An in-flight
# snapshot from the former seat may arrive after follow changes the UI
# seat, and an old bridge might not provide a label. Do not show either
# as the newly followed commander's research.
static func ready(deck):
 if not deck.g.session.get("watch",false):return true
 var seat=deck.g.state.get("researchSeat",null)
 return (seat is int or seat is float) and seat==int(deck.g.session.seat)

# Read the same baked doctrine, national prices and roster used by the
# production buttons. No separate nation list or knowledge of opposing seats.
static func roster(deck):
 if deck.nation_rosters.has(deck.faction):return deck.nation_rosters[deck.faction]
 var keys=[]
 for k in deck.db.types:
  var d=deck.db.types[k]
  if d.has("only_for") and not d.get("tech",false) and not d.get("b",false) and deck.offered(k):
   keys.append(k)
 var branches=[]
 for tab in deck.TREE_COLUMNS.size()-1:
  var tech=[]
  for cell in deck.tree_grid(tab).cells:
   if deck.db.types[cell.k].get("tech",false):tech.append(cell.k)
  if tech:branches.append({"title":deck.BRANCHES[tab],"tech":tech})
 var result={"special":keys,"branches":branches}
 deck.nation_rosters[deck.faction]=result
 return result

static func special_units(deck):
 return roster(deck).special

# Group upgrades by the branch where their producer is found. Do not count
# unit icons or count a technology twice if a producer has several orders.
static func research(deck,sites,queued):
 var groups=[]
 var done=0
 var total=0
 var pending=0
 var excluded=0
 var counts={}
 for state in FILTER_STATES:counts[state]=0
 for branch in roster(deck).branches:
  var entries=[]
  var completed=0
  var possible=0
  var branch_counts={}
  for state in FILTER_STATES:branch_counts[state]=0
  for k in branch.tech:
   var state=deck.tree_state(k,sites,queued)[0]
   entries.append([k,state])
   counts["All"]+=1
   counts[state]+=1
   branch_counts["All"]+=1
   branch_counts[state]+=1
   if state=="Unavailable":excluded+=1
   else:possible+=1
   if state=="Queued":pending+=1
   if state=="Researched":completed+=1
  groups.append({"title":branch.title,"items":entries,"done":completed,"total":possible,"counts":branch_counts})
  done+=completed
  total+=possible
 return {"groups":groups,"done":done,"total":total,"pending":pending,"excluded":excluded,"counts":counts}

static func progress(summary):
 var text="%d / %d complete   ·   %d queued"%[summary.done,summary.total,summary.pending]
 if summary.excluded:text+="   ·   %d unavailable"%summary.excluded
 return text

# The filter is only a read-only view. The count and tile states use the
# same live tree_state() as the full research grid, never estimated prices
# or a second set of rules. Keep the tiles in their original positions.
static func filters(deck,right,summary):
 var rect=Rect2(right.position+Vector2(12,42),Vector2(right.size.x-24,35))
 var width=floor((rect.size.x+4)/FILTER_STATES.size())
 for i in FILTER_STATES.size():
  var state=FILTER_STATES[i]
  var chip=Rect2(rect.position+Vector2(i*width,0),Vector2(width-4,rect.size.y))
  var hot=deck.pressable(chip,["nation_filter",state],[])
  var active=state==deck.nation_filter
  deck.frame(chip,hot,active)
  deck.center(FILTER_LABELS[i],chip.position.x+2,chip.position.y+14,chip.size.x-4,11,deck.GOLD if active else deck.IVORY)
  deck.txt(str(i+1),chip.position.x+7,chip.position.y+28,10,deck.FAINT,12)
  deck.right(str(summary.counts[state]),chip.position.x+20,chip.position.y+29,chip.size.x-29,13,deck.GOLD if active else deck.IVORY)

static func draw(deck,area,sites,queued):
 var width=floor(area.size.x*.40)
 var left=Rect2(area.position,Vector2(width,area.size.y))
 var right=Rect2(area.position+Vector2(width+14,0),area.size-Vector2(width+14,0))
 var selected=profile(deck,left,sites,queued)
 var summary=research(deck,sites,queued)
 deck.box(right,Color("142126"))
 deck.txt("Research",right.position.x+14,right.position.y+29,22,deck.GOLD,153,deck.TITLE)
 deck.right(progress(summary),right.end.x-366,right.position.y+27,350,14,deck.IVORY)
 deck.bar(Rect2(right.position.x+162,right.position.y+17,right.size.x-534,8),float(summary.done)/maxi(1,summary.total),deck.BLACK)
 filters(deck,right,summary)
 var head=83.
 var row_h=floor((right.size.y-head-3.)/maxi(1,summary.groups.size()))
 var longest=1
 for group in summary.groups:longest=maxi(longest,group.items.size())
 var pitch=floor(minf(66.,minf(row_h-3,(right.size.x-132.)/longest)))
 for i in summary.groups.size():
  var group=summary.groups[i]
  var pos=right.position+Vector2(0,head+row_h*i)
  deck.box(Rect2(pos,Vector2(right.size.x,row_h-2)),Color("223337") if i%2==0 else Color("1b2a2e"))
  deck.txt(group.title,pos.x+14,pos.y+row_h*.5-3,14,deck.IVORY,100)
  var all=deck.nation_filter=="All"
  var detail="%d / %d"%[group.done,group.total] if all else "%d match%s"%[group.counts[deck.nation_filter],"es" if group.counts[deck.nation_filter]!=1 else ""]
  deck.txt(detail,pos.x+14,pos.y+row_h*.5+16,13,deck.GOLD if (group.done==group.total if all else group.counts[deck.nation_filter]>0) else Color("b4c4c2"),98)
  for j in group.items.size():
   var item=group.items[j]
   if not all and item[1]!=deck.nation_filter:continue
   var tile=Rect2(pos+Vector2(122+j*pitch,floor((row_h-pitch)*.5)+2),Vector2.ONE*(pitch-7))
   if deck.tree_tile(item[0],tile,sites,queued,item[1]):selected=item[0]
 if summary.counts[deck.nation_filter]==0:
  deck.center("No technologies match this state.",right.position.x+122,right.get_center().y+24,right.size.x-136,15,deck.IVORY)
  deck.center("Choose All or another filter.",right.position.x+122,right.get_center().y+46,right.size.x-136,13,deck.FAINT)
 return selected

static func profile(deck,r,sites,queued):
 var doctrine=deck.db.doctrines[deck.faction]
 var special=special_units(deck)
 var x=r.position.x+16
 var y=r.position.y
 var width=r.size.x-32
 var compact=r.size.y<480 or width<400
 var flag=44 if compact else 58
 var head=52 if compact else 66
 deck.box(r,Color("19272b"))
 deck.h.draw_texture_rect_region(deck.tex.flags,Rect2(x,y+5,flag,flag),Rect2(0,deck.faction*160,160,160))
 deck.txt(deck.db.nations[deck.faction][0],x+flag+12,y+head-(30 if compact else 35),20 if compact else 24,deck.GOLD,width-flag-12,deck.TITLE)
 deck.txt(doctrine.title,x+flag+12,y+head-(12 if compact else 14),14,deck.IVORY,width-flag-12)
 deck.line(x,y+head,r.end.x-16,y+head,deck.BRASS)
 var bonuses=doctrine.text if doctrine.text else ["Standard costs, equipment and research apply."]
 y+=head+(7 if compact else 14)
 var fs=12 if compact else (14 if r.size.y>=550 else 13)
 var wrap=TextServer.BREAK_MANDATORY|TextServer.BREAK_WORD_BOUND
 for bonus in bonuses:
  var lines=deck.TEXT.get_multiline_string_size(bonus,HORIZONTAL_ALIGNMENT_LEFT,width-18,fs,-1,wrap)
  deck.rect(x,y+6,5,5,deck.GOLD)
  deck.h.draw_multiline_string(deck.TEXT,Vector2(x+16,y+fs),bonus,HORIZONTAL_ALIGNMENT_LEFT,width-18,fs,-1,deck.IVORY,wrap)
  y+=ceil(lines.y)+(2 if compact else 5)
 y+=19 if compact else 25
 deck.txt("Unique units and equipment",x,y,16 if compact else 19,deck.GOLD,width,deck.TITLE)
 if not special:
  deck.txt("This nation uses the shared roster.",x,y+27,14,deck.IVORY,width,deck.TEXT)
  return ""
 var selected=""
 y+=9 if compact else 12
 var height=minf(78.,floor((r.end.y-y-(3 if compact else 7))/special.size()))
 for k in special:
  var d=deck.spec(k)
  var card=Rect2(x,y,width,height-5)
  var source=deck.tree_name(d.facility)
  var action=["site",queued.get(k,sites.get(d.facility,0)),d.facility]
  if k=="seaMine":
   # A naval order, never a shipyard production slot.
   source="Lay sea mine"
   var layer=deck.g.units.values().filter(func(u):return deck.g.own(u) and u[1] in deck.LAYERS)
   action=["site",int(layer[0][0]),""] if layer else ["info"]
  var hot=deck.pressable(card,action,[])
  if hot:selected=k
  deck.frame(card,hot)
  var side=card.size.y-12
  deck.icon(k,Rect2(x+6,y+6,side,side),deck.faction)
  var tx=x+side+16
  var w=card.end.x-tx-10
  var mid=card.get_center().y
  deck.txt(deck.tree_name(k),tx,mid-4,16,deck.IVORY,w-106)
  deck.right(deck.db.ages[int(d.age)],card.end.x-112,mid-4,102,12,deck.GOLD)
  var costs=deck.prices(d)
  var cursor=card.end.x-10
  for j in range(costs.size()-1,-1,-1):
   if not costs[j]:continue
   cursor-=53 if width<400 else 61
   deck.symbol(j if j<4 else 25,Rect2(cursor,mid+2,17,17))
   deck.txt(int(costs[j]),cursor+19,mid+16,12,deck.IVORY,42)
  deck.txt(source,tx,mid+16,13,Color("c4d3cd"),cursor-tx-4)
  y+=height
 return selected
