export default ({w,p,hero,add,cast,run,assert})=>{
 const a=add(0,'rifle',1,1),b=add(0,'rifle',20,1)
 a.hp=a.max*.5
 assert.equal(cast(),true)
 assert(a.battleFury>w.tick&&a.hp>a.max*.6,'troops nearby rally')
 assert(!(b.battleFury>w.tick),'troops far away do not')
 assert.equal(cast(),false,'recharging')
}
