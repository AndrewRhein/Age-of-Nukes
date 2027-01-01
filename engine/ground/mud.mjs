// Mud: Slows soldiers and bogs down vehicles.
export default {code:1,key:'mud',name:'Mud',info:'Slows soldiers and bogs down vehicles.',
 foot:.75,vehicle:.6,hurtFoot:1,hurtVehicle:1,build:true,
 lay(ctx){
  for(let tries=0,placed=0;tries<40&&placed<2;tries++){
   const [x,y]=ctx.at(.2,.75)
   if(ctx.blob(1,x,y,3+ctx.rand()*3,2.5+ctx.rand()*2,ctx.rand()*Math.PI))placed++
  }
 }}
