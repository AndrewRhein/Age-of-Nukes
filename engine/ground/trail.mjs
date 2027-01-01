// Dirt trail: Packed earth. Everyone moves faster.
export default {code:8,key:'trail',name:'Dirt trail',info:'Packed earth. Everyone moves faster.',
 foot:1.15,vehicle:1.2,hurtFoot:1,hurtVehicle:1,build:true,
 lay(ctx){
  for(let tries=0,placed=0;tries<40&&placed<2;tries++){
   const [x,y]=ctx.at(.2,.75)
   if(ctx.blob(8,x,y,3+ctx.rand()*3,2.5+ctx.rand()*2,ctx.rand()*Math.PI))placed++
  }
 }}
