extends RefCounted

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
 for branch in roster(deck).branches:
  var entries=[]
  var completed=0
  var possible=0
  for k in branch.tech:
   var state=deck.tree_state(k,sites,queued)[0]
   entries.append([k,state])
   if state=="Unavailable":excluded+=1
   else:possible+=1
   if state=="Queued":pending+=1
   if state=="Researched":completed+=1
  groups.append({"title":branch.title,"items":entries,"done":completed,"total":possible})
  done+=completed
  total+=possible
 return {"groups":groups,"done":done,"total":total,"pending":pending,"excluded":excluded}

static func progress(summary):
 var text="%d / %d complete   ·   %d queued"%[summary.done,summary.total,summary.pending]
 if summary.excluded:text+="   ·   %d unavailable"%summary.excluded
 return text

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
 var row_h=floor((right.size.y-50.)/maxi(1,summary.groups.size()))
 var longest=1
 for group in summary.groups:longest=maxi(longest,group.items.size())
 var pitch=floor(minf(66.,minf(row_h-3,(right.size.x-132.)/longest)))
 for i in summary.groups.size():
  var group=summary.groups[i]
  var pos=right.position+Vector2(0,43+row_h*i)
  deck.box(Rect2(pos,Vector2(right.size.x,row_h-2)),Color("223337") if i%2==0 else Color("1b2a2e"))
  deck.txt(group.title,pos.x+14,pos.y+row_h*.5-3,14,deck.IVORY,100)
  deck.txt("%d / %d"%[group.done,group.total],pos.x+14,pos.y+row_h*.5+16,13,deck.GOLD if group.done==group.total else Color("b4c4c2"),98)
  for j in group.items.size():
   var item=group.items[j]
   var tile=Rect2(pos+Vector2(122+j*pitch,floor((row_h-pitch)*.5)+2),Vector2.ONE*(pitch-7))
   if deck.tree_tile(item[0],tile,sites,queued,item[1]):selected=item[0]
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
 # The setup screen names the nation's units in a line; here their cards follow.
 var bonuses=doctrine.text.filter(func(line):return not line.begins_with("Own units"))
 if not bonuses:bonuses= ["Standard costs, equipment and research apply."]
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
 # Small windows put a long list in two columns, with the price under the name.
 var pairs=special.size()>3 and (r.end.y-y)/special.size()<56.
 var rows=ceili(special.size()*.5) if pairs else special.size()
 var height=minf(78.,floor((r.end.y-y-(3 if compact else 7))/rows))
 for n in special.size():
  var k=special[n]
  var d=deck.spec(k)
  var card=Rect2(x,y,width,height-5)
  if pairs:
   card=Rect2(x+(n%2)*(width+6)*.5,y,(width-6)*.5,height-5)
   if n%2:y+=height
  var source=deck.tree_name(d.facility)
  var action=["site",queued.get(k,sites.get(d.facility,0)),d.facility]
  if k=="seaMine":
   # A naval order, never a shipyard production slot.
   source="Lay sea mine"
   var layer=deck.own.filter(func(u):return u[1] in deck.LAYERS)
   action=["site",int(layer[0][0]),""] if layer else ["info"]
  var hot=deck.pressable(card,action,[])
  if hot:selected=k
  deck.frame(card,hot)
  var side=card.size.y-12
  if not pairs:deck.icon(k,Rect2(x+6,card.position.y+6,side,side),deck.faction)
  var tx=card.position.x+side+16
  var w=card.end.x-tx-10
  var mid=card.get_center().y
  if pairs:
   side=minf(side,46.)
   tx=card.position.x+side+12
   deck.icon(k,Rect2(card.position.x+6,mid-side*.5,side,side),deck.faction)
   deck.txt(deck.tree_name(k),tx,mid-1,13,deck.IVORY,card.end.x-tx-4)
   deck.txt(source,tx,mid+14,11,Color("c4d3cd"),card.end.x-tx-4)
   continue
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
