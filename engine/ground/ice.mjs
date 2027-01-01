// Ice sheet: Fast and bare. Nothing can be built on it.
export default {code:4,key:'ice',name:'Ice sheet',info:'Fast and bare. Nothing can be built on it.',
 foot:1.1,vehicle:1.15,hurtFoot:1.2,hurtVehicle:1.1,build:false,
 lay(ctx){
  for(let tries=0,placed=0;tries<40&&placed<2;tries++){
   const [x,y]=ctx.at(.2,.75)
   if(ctx.blob(4,x,y,3+ctx.rand()*3,2.5+ctx.rand()*2,ctx.rand()*Math.PI))placed++
  }
 }}
