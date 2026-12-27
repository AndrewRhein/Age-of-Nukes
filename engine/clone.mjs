// A deep copy of a whole match, classes and shared references included, so
// an online client can return to a recent moment instead of replaying the
// match from its first tick. Functions are shared, not copied, unless
// they carry state and a copy() of their own, like the match's dice.
export function clone(root){
 const seen=new Map()
 const copy=v=>{
  if(typeof v==='function'){
   // A function that carries its own state knows how to copy itself.
   if(!v.copy)return v
   const done=seen.get(v)
   if(done!==undefined)return done
   const out=v.copy();seen.set(v,out);return out
  }
  if(v===null||typeof v!=='object')return v
  const done=seen.get(v)
  if(done!==undefined)return done
  let out
  if(Array.isArray(v)){
   out=new Array(v.length);seen.set(v,out)
   for(let i=0;i<v.length;i++)out[i]=copy(v[i])
   return out
  }
  if(ArrayBuffer.isView(v)){out=v.slice();seen.set(v,out);return out}
  if(v instanceof Map){
   out=new Map();seen.set(v,out)
   for(const [k,x] of v)out.set(copy(k),copy(x))
   return out
  }
  if(v instanceof Set){
   out=new Set();seen.set(v,out)
   for(const x of v)out.add(copy(x))
   return out
  }
  if(v instanceof Date){out=new Date(v.getTime());seen.set(v,out);return out}
  out=Object.create(Object.getPrototypeOf(v));seen.set(v,out)
  for(const k of Object.keys(v))out[k]=copy(v[k])
  return out
 }
 return copy(root)
}
