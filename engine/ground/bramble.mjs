// Brambles: Thorns stop soldiers; vehicles crush through.
export default {code:11,key:'bramble',name:'Brambles',info:'Thorns stop soldiers; vehicles crush through.',
 foot:.6,vehicle:.95,hurtFoot:.8,hurtVehicle:1,build:true,
 lay(ctx){
  for(let tries=0,placed=0;tries<40&&placed<2;tries++){
   const [x,y]=ctx.at(.2,.75)
   if(ctx.blob(11,x,y,3+ctx.rand()*3,2.5+ctx.rand()*2,ctx.rand()*Math.PI))placed++
  }
 }}
