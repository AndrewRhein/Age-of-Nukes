// Soft sand: Wheels and tracks sink in.
export default {code:6,key:'softsand',name:'Soft sand',info:'Wheels and tracks sink in.',
 foot:.9,vehicle:.65,hurtFoot:1,hurtVehicle:1,build:true,
 lay(ctx){
  for(let tries=0,placed=0;tries<40&&placed<2;tries++){
   const [x,y]=ctx.at(.2,.75)
   if(ctx.blob(6,x,y,3+ctx.rand()*3,2.5+ctx.rand()*2,ctx.rand()*Math.PI))placed++
  }
 }}
