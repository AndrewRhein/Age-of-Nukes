// Crater field: Shell holes give soldiers the best cover.
export default {code:9,key:'craters',name:'Crater field',info:'Shell holes give soldiers the best cover.',
 foot:.9,vehicle:.75,hurtFoot:.7,hurtVehicle:.95,build:true,
 lay(ctx){
  for(let tries=0,placed=0;tries<40&&placed<2;tries++){
   const [x,y]=ctx.at(.2,.75)
   if(ctx.blob(9,x,y,3+ctx.rand()*3,2.5+ctx.rand()*2,ctx.rand()*Math.PI))placed++
  }
 }}
