// Salt flat: Fast open ground with nowhere to hide.
export default {code:10,key:'salt',name:'Salt flat',info:'Fast open ground with nowhere to hide.',
 foot:1.05,vehicle:1.25,hurtFoot:1.15,hurtVehicle:1.05,build:true,
 lay(ctx){
  for(let tries=0,placed=0;tries<40&&placed<2;tries++){
   const [x,y]=ctx.at(.2,.75)
   if(ctx.blob(10,x,y,3+ctx.rand()*3,2.5+ctx.rand()*2,ctx.rand()*Math.PI))placed++
  }
 }}
