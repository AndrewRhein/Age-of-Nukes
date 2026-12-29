extends RefCounted
# Pure read-only discovery helpers. Dependency links only include actual
# visible civilian technologies from the current local/followed-seat roster.
static func terms(query):
 var clean=str(query).to_lower().replace("\n"," ").replace("\t"," ").strip_edges()
 return clean.split(" ",false)
static func matches(text,query):
 var source=str(text).to_lower()
 for term in terms(query):
  if not term in source:return false
 return true
static func dependencies(key,d):
 var list=[]
 var age=int(d.get("age",0))
 if key!="ind" and age>0:list.append("avi" if age>=2 else "ind")
 var study=str(d.get("study",""))
 if study!="" and not study in list:list.append(study)
 return list
static func links(key,choices,types,groups):
 var result=[]
 var seen=[key]
 var prior=dependencies(key,types[key])
 for k in prior:
  if k in choices and not k in seen:result.append([k,"Prior"]);seen.append(k)
 for k in choices:
  if not k in seen and key in dependencies(k,types[k]):result.append([k,"Next"]);seen.append(k)
 var group=int(groups.get(key,-1))
 if group>1:
  for k in choices:
   if not k in seen and int(groups.get(k,-1))==group:result.append([k,"Related"]);seen.append(k)
 return result
