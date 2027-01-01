extends RefCounted
# A national special names the shared class whose handling, sounds and effects
# it uses (`like` in engine/roster.mjs). Lists here ask for that class.
static var table={}
static func fill(types):
 table={}
 for k in types:
  if types[k].has("like"):table[k]=types[k].like
static func of(k):
 return table.get(k,k)
