extends SceneTree
# Actual CanvasItem drawing, same native pointer and shortcut handlers, and
# ordinary queue cancel, using the fixture's actual World-generated offers.
const Base=preload("res://tools/command_card_test.gd")
const Art=preload("res://tools/initiatives_panel_test.gd")
const Card=preload("res://command_card.gd")
const Keys=preload("res://hotkeys.gd")
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func _init():run.call_deferred()
func make_game():
 var g=Base.Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.sound=false;g.vis=Art.Art.new();g.panel_y=174
 for name in ["town","people","armor","planes","tanks","defense","warships","fighters","ships","fleet","poses-layers","poses-aviation"]:g.vis.textures[name]=g.vis.textures.shared
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var players=[]
 for i in 12:players.append({"name":"Nation %d"%i,"civ":3})
 g.session={"seat":0,"online":false,"watch":false,"players":players,"stress":false,"popLimit":500,"municipalWorks":true,"freightResearch":true}
 g.key_bindings=Keys.defaults();g.deck=Base.MeasureDeck.new(g)
 return g
func load_frame(g,f,annex,other={}):
 var u=f.row.duplicate(true)
 # A retained old report must not revive the retired UI in a normal session.
 g.session.civicReview=false
 g.session.depotAnnex=annex and f.annex
 if not g.session.depotAnnex:u[34]=null
 g.state=f.state.duplicate(true)
 g.state.gathering={"load":17.5,"ticks":[480,480,480]};g.state.finances={"gain":{}}
 g.units={int(u[0]):u};g.selected=[int(u[0])]
 if other:g.units[int(other.row[0])]=other.row.duplicate(true)
 g.deck.update_data()
 g.mouse=Vector2(-1,-1)
 await draw_(g)
 check(not g.deck.civic_review() and g.deck.site_annex(u).is_empty(),"Retired annex payload revived civic review")
 check(not controls(g).any(func(k):return k.begins_with("annex")),"Retired annex action exposed")
func draw_(g):
 g.deck.lines.clear();g.deck.panels.clear();g.hud.queue_redraw();await process_frame;await process_frame
func action(g,k,kind="do"):
 for b in g.deck.buttons:
  if b[1]==[kind,k]:return b
 return []
func controls(g):
 return g.deck.buttons.filter(func(b):return b[1][0]=="do").map(func(b):return b[1][1])
func click(g,b):
 if b.is_empty():return
 var e=InputEventMouseButton.new();e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=b[0].get_center();g.deck.press(e)
func hot(g,key):
 if key=="":return
 var e=InputEventKey.new();e.pressed=true;e.keycode=key.unicode_at(0);g.deck.hotkey(e)
func no_order(g,b,label):
 var n=g.sent.size();click(g,b)
 if b:hot(g,b[2][2])
 check(g.sent.size()==n,label+" sent an order")
func order_(g,b,k,label):
 if b.is_empty():return
 var n=g.sent.size();click(g,b);hot(g,b[2][2])
 var u=g.units[g.selected[0]]
 var packet={"op":"command","data":{"kind":"train","what":k,"ids":[int(u[0])],"x":0,"y":0,"target":0,"queue":false,"attack":false}}
 check(g.sent.size()==n+2 and g.sent[-1]==packet and g.sent[-2]==packet,label+" exact current mouse/keyboard research request")
func tip(g,b,fragment):
 if not b:return
 g.mouse=b[0].get_center();await draw_(g)
 var text=" ".join(g.deck.lines.map(func(row):return row.text))
 check(fragment in text,"Tooltip lost "+fragment)
 check(not g.deck.panels.is_empty(),"Missing tooltip")
 if g.deck.panels.is_empty():return
 var panel=g.deck.panels.back()
 check(Rect2(Vector2.ZERO,g.size).encloses(panel),"Tooltip outside viewport")
 for row in g.deck.lines:
  if row.x<panel.position.x+15 or row.x>panel.end.x or row.y<panel.position.y or row.y>panel.end.y:continue
  check(row.width<=0 or row.font.get_string_size(row.text,HORIZONTAL_ALIGNMENT_LEFT,-1,row.size).x<=row.width+.1,"Clipped tooltip text: "+row.text)
func one_chain(g,site,f,annex):
 var pair=Card.RESOURCE_PAIRS[site];var first=pair[0];var next=pair[1]
 var label="%s %s %s"%[site,"stale retired annex report" if annex else "normal",g.size]
 await load_frame(g,f.initial,annex)
 var a=action(g,first);check(a.size()==4 and action(g,next).is_empty(),label+" initial duplicate or missing step")
 if a.is_empty():return
 var pos=a[0];var key=a[2][2];var old_other=controls(g).filter(func(k):return k!=first)
 check(key!="" and g.deck.shortcuts.get(key)==first,label+" missing initial keyboard mapping")
 check(Card.caption(first,g.deck.BOLD,46.)!="",label+" missing measured compact caption")
 await tip(g,a,"Research step 1 of 2.");order_(g,a,first,label)
 await load_frame(g,f.early,annex);var early=action(g,first)
 check(early and early[0]==pos and early[2][1]!="" and action(g,next).is_empty(),label+" initial age lock")
 no_order(g,early,label+" first age blocked")
 await load_frame(g,f.pending,annex)
 var pending=action(g,first);check(pending and pending[0]==pos and pending[2][1]=="Already researching" and action(g,next).is_empty(),label+" pending first visible in slot")
 await tip(g,pending,"Already researching");no_order(g,pending,label+" pending predecessor")
 var cancel=g.deck.buttons.filter(func(b):return b[1][0]=="cancel")
 check(cancel.size()==1,label+" exact queued order remains cancellable")
 if cancel:
  var n=g.sent.size();click(g,cancel[0]);check(g.sent.size()==n+1 and g.sent[-1].data.kind=="cancel" and g.sent[-1].data.target==int(f.pending.row[18][0][2]),label+" exact cancel serial")
 await load_frame(g,f.pendingOther,annex,f.pending)
 check(action(g,first) and action(g,first)[2][1]=="Already researching",label+" nation-wide pending respected at other facility")
 no_order(g,action(g,first),label+" other facility queued")
 await load_frame(g,f.canceled,annex);check(action(g,first) and action(g,first)[0]==pos and action(g,first)[2][1]=="",label+" cancel restores first offer")
 await load_frame(g,f.nextLocked,annex)
 var later=action(g,next);check(later and later[0]==pos and later[2][2]==key and action(g,first).is_empty(),label+" locked next not in same slot")
 check(controls(g).filter(func(k):return k!=next)==old_other,label+" unrelated actions shifted")
 await tip(g,later,"Advance to Modern Day");no_order(g,later,label+" next age blocked")
 await load_frame(g,f.nextReady,annex);later=action(g,next)
 check(later and later[0]==pos and later[2][2]==key and later[2][1]=="" and action(g,first).is_empty(),label+" ready next slot mismatch")
 await tip(g,later,"Research step 2 of 2.");order_(g,later,next,label)
 await load_frame(g,f.nextShort,annex);later=action(g,next)
 check(later and later[0]==pos and "Need" in later[2][1],label+" unaffordable successor")
 no_order(g,later,label+" successor unaffordable")
 await load_frame(g,f.nextPending,annex);later=action(g,next);check(later and later[0]==pos and later[2][1]=="Already researching",label+" next pending")
 no_order(g,later,label+" queued successor")
 await load_frame(g,f.done,annex);check(action(g,first).is_empty() and action(g,next).is_empty() and not first in g.deck.shortcuts.values() and not next in g.deck.shortcuts.values(),label+" completed research retained")
 await load_frame(g,f.rewind,annex);pending=action(g,first);check(pending and pending[0]==pos and pending[2][1]=="Already researching" and action(g,next).is_empty(),label+" actual saved rollback")
 # A foreign selection and Watch must not expose even these normally legal cards.
 g.session.watch=true;await draw_(g);check(action(g,first).is_empty() and action(g,next).is_empty(),label+" Watch leak")
 g.session.watch=false;g.units[g.selected[0]][2]=1;await draw_(g);check(action(g,first).is_empty() and action(g,next).is_empty(),label+" foreign leak")
func run():
 var path=OS.get_environment("AON_RESOURCE_RESEARCH_FIXTURE")
 if path=="" or not FileAccess.file_exists(path):printerr("Missing actual World research fixture");quit(1);return
 var f=JSON.parse_string(FileAccess.get_file_as_string(path))
 var g=make_game();root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var draw=func():
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.selection_rows();g.deck.actions()
  if g.deck.unit and g.own(g.deck.unit) and not g.watch.on():g.deck.queue_panel(g.deck.unit,298,g.deck.top,g.size.x-650)
  if g.deck.hover:g.deck.tooltip(g.deck.hover[2])
 g.hud.draw.connect(draw)
 # The live main's broader production_slots is authoritative. Exercise
 # these same regression cases through its actual current roster and offers,
 # not a second, obsolete civilian-only slot implementation.
 g.state={"tech":{},"dead":false,"win":-1}
 g.deck.layout()
 var production=func(site,offers,completed={}):
  var row=[];row.resize(18);row[1]=site;row[17]=offers
  g.state.tech=completed
  return g.deck.production_slots(row)
 for site in f.auxiliary:check(production.call(site,f.auxiliary[site])==f.auxiliary[site],"Unrelated/branching research changed: "+site)
 # A future real two-successor branch must retain both available successors;
 # an ambiguous or incomplete metadata branch must not claim a two-step tooltip.
 var sample=Card.RESOURCE_PAIRS.refinery
 var original=g.db.types
 var roster=original.duplicate(true)
 roster.refinery.train.append("newCivilianBranch")
 roster.newCivilianBranch={"study":sample[0]}
 check(Card.research_pair("refinery",roster).is_empty(),"Incomplete branch claimed a direct-pair tooltip")
 roster.newCivilianBranch.merge({"tech":true,"facility":"refinery"},true)
 g.db.types=roster;g.deck.specs.clear()
 var branched=sample+["newCivilianBranch"]
 check(production.call("refinery",branched)==branched and Card.research_pair("refinery",roster).is_empty(),"Real branch was collapsed or mislabeled")
 g.db.types=original;g.deck.specs.clear()
 check(production.call("refinery",[sample[1]]).is_empty(),"Later-only stale offer was exposed")
 check(production.call("refinery",[sample[0]],{sample[0]:true}).is_empty(),"Completed stale offer was exposed")
 for size_ in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(size_);g.size=size_
  for site in f.fixtures:
   await one_chain(g,site,f.fixtures[site],false)
   if f.fixtures[site].initial.annex:await one_chain(g,site,f.fixtures[site],true)
   print("Verified native ",size_," ",site," normal; retired annex payload ignored if applicable")
 g.hud.draw.disconnect(draw);g.queue_free();await process_frame
 if failures:quit(1)
 else:print("Pass: three native sizes, four paid civilian resource research chains, exact same slot/keyboard and current packet, locked/queued/cancel/completed/rollback, branch preservation, retired annex isolation and ownership/Watch");quit(0)
