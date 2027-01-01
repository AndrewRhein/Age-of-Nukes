// Ash field: Burnt ground. Nothing can be built on it.
export default {code:12,key:'ash',name:'Ash field',info:'Burnt ground. Nothing can be built on it.',
 foot:.95,vehicle:.9,hurtFoot:1,hurtVehicle:1,build:false,
 lay(ctx){
  for(let tries=0,placed=0;tries<40&&placed<2;tries++){
   const [x,y]=ctx.at(.2,.75)
   if(ctx.blob(12,x,y,3+ctx.rand()*3,2.5+ctx.rand()*2,ctx.rand()*Math.PI))placed++
  }
 }}
