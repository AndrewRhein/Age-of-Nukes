extends "res://tools/scenario_playability_native_tcp_qa.gd"
# Real local preview/lint for multiplayer authoring. No match start or relay.
func labels(node):
 var result=""
 if node is Label:result=node.text+"\n"
 for child in node.get_children():result+=labels(child)
 return result
func make_fixture(source,version):
 var d=source.duplicate(true);d.version=version
 for i in d.seats.size():d.seats[i].bot=false;d.seats[i].color=i;d.seats[i].team=0
 d.rules.level=0;d.rules.victory="conquest"
 for i in d.sites.size():
  d.sites[i]=d.sites[i].slice(0,4)
  if version>=4:d.sites[i].append(0)
 for i in d.units.size():
  d.units[i]=d.units[i].slice(0,4)
  if version>=3:d.units[i].append(null)
 if version>=4:d.berths=[]
 else:d.erase("berths")
 var seat=d.seats.size()-1
 d.triggers={"format":"age-of-nukes-scenario-triggers","version":3 if version==5 else 2,"objectives":[{"id":"survey","audience":"all","title":"Survey"},{"id":"housing","audience":seat,"title":"Housing"},{"id":"trade","audience":"all","title":"Trade"},{"id":"reserve","audience":0,"title":"Reserve"}],"triggers":[{"id":"housing","name":"Housing milestone","when":[{"kind":"objectiveComplete","objective":"survey"}],"effects":[{"kind":"complete","objective":"housing"}]},{"id":"trade","name":"Trade milestone","when":[{"kind":"objectiveComplete","objective":"housing"}],"effects":[{"kind":"complete","objective":"trade"}]},{"id":"grant","name":"Supply gift","when":[{"kind":"objectiveComplete","objective":"housing"}],"effects":[{"kind":"grant","seat":seat,"resource":"timber","amount":100}]},{"id":"alternative","name":"Blocked alternative","when":[{"kind":"objectiveComplete","objective":"survey"}],"effects":[{"kind":"complete","objective":"reserve"}]},{"id":"timer","name":"Other producer","when":[{"kind":"timer","ticks":5}],"effects":[{"kind":"complete","objective":"reserve"}]}]}
 if version==5:d.triggers.regions=[{"id":"yard","name":"Town yard","x":40,"y":44,"width":5,"height":5}]
 return d
func structural(report):return report.get("issues",[]).filter(func(i):return i.code in ["objective-no-completion","objective-dependency-blocked"])
func actual_import(g,e,d):
 e.import_text(JSON.stringify(d));var p=await packet(g,e.import_pending)
 check(p.get("ok",false) and e.is_valid() and not e.host_button.disabled,"Actual imported two+ human scenario could not host: "+str(p.get("error","")))
 return p
func check_document(g,e,d,version,dimensions):
 root.size=dimensions;g.size=Vector2(dimensions);e.arrange();await process_frame
 var p=await actual_import(g,e,d)
 if not p.get("ok",false):return
 var frozen=e.model.serialized();var revision=e.model.revision;var history=e.model.past.duplicate(true);var hash=p.hash
 await open_check(e)
 if e.lint_request:await packet(g,e.lint_request)
 check(await until(func():return is_instance_valid(e.lint_panel) and e.lint_panel.current,"actual dependency report"),"No current native structural report")
 if not is_instance_valid(e.lint_panel) or not e.lint_panel.current:return
 var findings=structural(e.lint_report);check(findings.size()==3 and e.lint_hash==hash,"Wrong actual native structural warnings")
 var text=labels(e.lint_panel.body)
 for word in ["Survey","Housing milestone","Blocked alternative","Trade milestone","Supply gift","Affected objectives","Other conditions have not been judged"]:check(word in text,"Missing native advisory detail: "+word)
 check("Other producer" not in text,"Valid alternative wrongly flagged")
 check(e.lint_shell.get_global_rect().end.x<=dimensions.x and e.lint_shell.get_global_rect().end.y<=dimensions.y and e.lint_panel.scroll.get_global_rect().end.y<=e.lint_shell.get_global_rect().end.y,"Native warning panel outside viewport")
 check(e.authoring_open() and e.draft_locked() and e.host_button.disabled,"Modal did not isolate editing/host")
 await button_click(e.lint_close)
 check(e.model.serialized()==frozen and e.model.revision==revision and e.model.past==history and e.validated.hash==hash and not e.host_button.disabled,"Advisory altered valid document/history/host")
 # Correct the actual document using existing valid import and verify clean
 # diagnostics; ordinary canonical preview/host behavior is unchanged.
 var fixed=d.duplicate(true);fixed.triggers.triggers.append({"id":"survey-ready","name":"Survey ready","when":[{"kind":"timer","ticks":1}],"effects":[{"kind":"complete","objective":"survey"}]})
 var good=await actual_import(g,e,fixed)
 if not good.get("ok",false):return
 await open_check(e)
 if e.lint_request:await packet(g,e.lint_request)
 check(await until(func():return is_instance_valid(e.lint_panel) and e.lint_panel.current,"corrected report"),"Corrected report absent")
 check(structural(e.lint_report).is_empty() and e.lint_hash==good.hash,"Valid alternative/root producer not resolved")
 await button_click(e.lint_close);check(not e.host_button.disabled and e.validated.hash==good.hash,"Corrected scenario host/digest changed")
 print("V%d %d human seats %s: actual blocked / corrected native advisory, unchanged draft/hash and host"%[version,d.seats.size(),str(dimensions)])
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","real TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 var profile=g.profile.duplicate(true);var writes=g.profile_writes
 for entry in [[2,2,Vector2i(1024,600)],[3,2,Vector2i(1600,900)],[4,2,Vector2i(1920,1080)],[5,12,Vector2i(1920,1080)]]:
  var id=e.send_packet("scenario_template","qa_template",{"id":"twelve-boroughs" if entry[1]==12 else "balanced-two-townships"},e.model.revision)
  var t=await packet(g,id)
  check(t.get("ok",false),"Actual template unavailable")
  if not t.get("ok",false):continue
  await check_document(g,e,make_fixture(JSON.parse_string(t.canonical),entry[0]),entry[0],entry[2])
 check(g.profile==profile and g.profile_writes==writes,"Read-only authoring report changed ordinary profile")
 g.queue_free();await process_frame
 if not failures:print("Pass: actual native objective reachability advisory V2–V5, 2/12 humans, three viewport sizes, corrected dependencies and unchanged valid canonical draft/Host eligibility")
 quit(1 if failures else 0)
