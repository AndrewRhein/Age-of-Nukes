// Deep snow: Soldiers wade through it slowly.
export default {code:5,key:'deepsnow',name:'Deep snow',info:'Soldiers wade through it slowly.',
 foot:.65,vehicle:.8,hurtFoot:1,hurtVehicle:1,build:true,
 lay(ctx){
  for(let tries=0,placed=0;tries<40&&placed<2;tries++){
   const [x,y]=ctx.at(.2,.75)
   if(ctx.blob(5,x,y,3+ctx.rand()*3,2.5+ctx.rand()*2,ctx.rand()*Math.PI))placed++
  }
 }}
