// Rocky ground: Cover for soldiers, slow for vehicles.
export default {code:3,key:'rough',name:'Rocky ground',info:'Cover for soldiers, slow for vehicles.',
 foot:.9,vehicle:.7,hurtFoot:.75,hurtVehicle:1,build:true,
 lay(ctx){
  for(let tries=0,placed=0;tries<40&&placed<2;tries++){
   const [x,y]=ctx.at(.2,.75)
   if(ctx.blob(3,x,y,3+ctx.rand()*3,2.5+ctx.rand()*2,ctx.rand()*Math.PI))placed++
  }
 }}
