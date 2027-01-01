// Tall grass: Soldiers in it take 20% less damage.
export default {code:2,key:'tallgrass',name:'Tall grass',info:'Soldiers in it take 20% less damage.',
 foot:.95,vehicle:1,hurtFoot:.8,hurtVehicle:1,build:true,
 lay(ctx){
  for(let tries=0,placed=0;tries<40&&placed<2;tries++){
   const [x,y]=ctx.at(.2,.75)
   if(ctx.blob(2,x,y,3+ctx.rand()*3,2.5+ctx.rand()*2,ctx.rand()*Math.PI))placed++
  }
 }}
