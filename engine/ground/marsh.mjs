// Marsh: Reeds hide soldiers; vehicles wallow. No building.
export default {code:7,key:'marsh',name:'Marsh',info:'Reeds hide soldiers; vehicles wallow. No building.',
 foot:.7,vehicle:.5,hurtFoot:.85,hurtVehicle:1.1,build:false,
 lay(ctx){
  for(let tries=0,placed=0;tries<40&&placed<2;tries++){
   const [x,y]=ctx.at(.2,.75)
   if(ctx.blob(7,x,y,3+ctx.rand()*3,2.5+ctx.rand()*2,ctx.rand()*Math.PI))placed++
  }
 }}
