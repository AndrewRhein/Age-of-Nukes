// Horses, cows, sheep and wolves: sculpted bodies on simple joints, painted per
// vertex and baked to the same kind of sheet as the scout dog (tools/kit.mjs).
// Metres, +X forward, +Y up, ground at 0. Every animal has the same joints:
//   body > neck > head, tail; fl fr bl br > (name)2 > (name)3
// and the same clips. `den` is their cave. `rest` is the lying pose of the remains that workers gather.
export const wildClips={idle:0,graze:1,grazeFrames:4,walk:5,walkFrames:8,run:13,runFrames:8,bite:21,biteFrames:4,rest:25,poses:26}
export const wildScale={horse:.56,cow:.58,sheep:.42,wolf:.80}
// Metres of ground covered by one cycle of each gait.
export const wildStride={horse:[1.7,3.4],cow:[1.4,2.4],sheep:[1.1,2.0],wolf:[1.15,2.3]}

export function wildlife(THREE){
 const lin=c=>new THREE.Color(c).convertSRGBToLinear()
 const mix=(a,b,t)=>a.clone().lerp(b,Math.max(0,Math.min(1,t)))
 const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
 // Repeatable soft noise for patches and brindle.
 const hash=(i,j,k)=>{const s=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return s-Math.floor(s)}
 const noise=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=x-i,g=y-j,h=z-k,s=t=>t*t*(3-2*t);let v=0
  for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++)v+=hash(i+a,j+b,k+c)*(a?s(f):1-s(f))*(b?s(g):1-s(g))*(c?s(h):1-s(h));return v}
 const mat=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide})
 const group=(parent,name,x,y,z)=>{const g=new THREE.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g}
 const mesh=(parent,geo,paint)=>{
  const p=geo.attributes.position,c=new Float32Array(p.count*3);geo.computeVertexNormals();const n=geo.attributes.normal
  for(let i=0;i<p.count;i++){const k=typeof paint==='function'?paint(p.getX(i),p.getY(i),p.getZ(i),n.getY(i)):paint;c[3*i]=k.r;c[3*i+1]=k.g;c[3*i+2]=k.b}
  geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));const m=new THREE.Mesh(geo,mat);parent.add(m);return m}
 // Skin over a row of ribs: [x, y, up, down, half width, z]. The ribs stand
 // square to the line through their centres and are smoothed between stations.
 const loft=(parent,rows,paint,{seg=16,sub=4,square=1}={})=>{
  const at=(k,t)=>{const a=rows[Math.max(0,k-1)],b=rows[k],c=rows[Math.min(rows.length-1,k+1)],d=rows[Math.min(rows.length-1,k+2)]
   return [0,1,2,3,4,5].map(i=>{const A=a[i]||0,B=b[i]||0,C=c[i]||0,D=d[i]||0,v=.5*(2*B+(C-A)*t+(2*A-5*B+4*C-D)*t*t+(3*B-A-3*C+D)*t*t*t);return i>1&&i<5?Math.max(.002,v):v})}
  const ribs=[];for(let k=0;k<rows.length-1;k++)for(let j=0;j<sub;j++)ribs.push(at(k,j/sub));ribs.push(at(rows.length-2,1))
  const v=[],ix=[]
  ribs.forEach((r,k)=>{const a=ribs[Math.max(0,k-1)],b=ribs[Math.min(ribs.length-1,k+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/L,ny=(b[0]-a[0])/L
   for(let j=0;j<seg;j++){const t=j/seg*Math.PI*2,s=Math.sin(t),c=Math.cos(t),S=Math.sign(s)*Math.abs(s)**square,C=Math.sign(c)*Math.abs(c)**square,h=S*(s>0?r[2]:r[3]);v.push(r[0]+nx*h,r[1]+ny*h,(r[5]||0)+C*r[4])}
   if(k)for(let j=0;j<seg;j++){const p=(k-1)*seg+j,q=(k-1)*seg+(j+1)%seg;ix.push(p,q,p+seg,q,q+seg,p+seg)}})
  for(const [k,flip] of [[0,1],[ribs.length-1,0]]){const c=v.length/3,r=ribs[k];v.push(r[0],r[1],r[5]||0);for(let j=0;j<seg;j++){const p=k*seg+j,q=k*seg+(j+1)%seg;flip?ix.push(c,q,p):ix.push(c,p,q)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);return mesh(parent,g,paint)}
 const ball=(parent,paint,x,y,z,a,b,c,rz=0)=>{const m=mesh(parent,new THREE.SphereGeometry(1,20,14).scale(a,b,c).rotateZ(rz),paint);m.position.set(x,y,z);return m}
 // A tapered tuft of hair through points [x,y,z].
 const lock=(parent,paint,pts,r,flat=.6)=>{const path=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),g=new THREE.TubeGeometry(path,8,1,6,false),p=g.attributes.position,c=new THREE.Vector3(),q=new THREE.Vector3()
  for(let i=0;i<p.count;i++){const t=Math.floor(i/7)/8,k=r*Math.max(.06,Math.sin(Math.PI*(.16+.84*t))**.7);path.getPointAt(t,c);q.fromBufferAttribute(p,i).sub(c);p.setXYZ(i,c.x+q.x*k,c.y+q.y*k,c.z+q.z*k*flat)}
  return mesh(parent,g,paint)}

 function horse(v){
  const P=[{coat:0x5c3420,low:0x452616,point:0x1c1614,mane:0x17120f,star:true},{coat:0x2b2523,low:0x1d1918,point:0x141110,mane:0x0f0d0c},{coat:0xa17c4c,low:0x86643a,point:0xb58e57,mane:0xcfc3a6,star:true,socks:true},{coat:0x9a958d,low:0x7d7973,point:0x4a4643,mane:0xd8d4cb,dapple:true}][v%4]
  const coat=lin(P.coat),low=lin(P.low),point=lin(P.point),mane=lin(P.mane),white=lin(0xe9e4da),dark=lin(0x15110f),hoof=lin(0x3a322c),pink=lin(0x5c4a44)
  const skin=(x,y,z,n)=>{let c=mix(coat,low,smooth(.2,-.8,n)*.8);c=mix(c,coat.clone().multiplyScalar(1.22),smooth(.35,1,n)*.55);if(P.dapple)c=mix(c,white,smooth(.52,.72,noise(x*11,y*11,z*11))*.42);return mix(c,low,.22*noise(x*5+3,y*5,z*5))}
  const root=new THREE.Group(),body=group(root,'body',0,1.14,0)
  loft(body,[[-.84,.02,.05,.08,.06],[-.80,.05,.15,.20,.15],[-.64,.06,.235,.30,.255],[-.42,.06,.225,.27,.265],[-.16,.03,.225,.28,.275],[.12,.01,.235,.31,.285],[.36,.03,.265,.31,.265],[.54,.05,.255,.28,.225],[.70,.05,.18,.22,.165],[.80,.04,.07,.11,.085]],skin,{seg:40,sub:8})
  // muscles of the haunch, shoulder and chest
  for(const s of [-1,1]){ball(body,skin,-.56,-.05,s*.150,.30,.33,.115,.3);ball(body,skin,.45,-.02,s*.150,.23,.33,.105,-.35);ball(body,skin,.68,-.04,s*.065,.12,.16,.09)}
  const neck=group(body,'neck',.60,.14,0)
  loft(neck,[[-.16,-.10,.17,.25,.155],[.02,.05,.19,.23,.14],[.17,.23,.16,.185,.108],[.30,.42,.13,.145,.086],[.40,.57,.105,.11,.074],[.46,.65,.07,.08,.06]],skin,{seg:30,sub:6})
  neck.scale.set(.86,.76,1.14)
  const head=group(neck,'head',.43,.62,0);head.scale.set(1.26,1.42,1.0)
  const face=(x,y,z,n)=>{let c=skin(x,y,z,n);c=mix(c,point,smooth(.30,.46,x)*(P.socks?.35:.85));if(P.star&&Math.abs(z)<.022+.012*Math.sin(x*22)&&n>.1&&x>.03&&x<.42)c=white;return c}
  loft(head,[[-.07,.045,.05,.07,.055],[0,.035,.085,.115,.082],[.11,-.035,.095,.135,.086],[.24,-.135,.078,.092,.062],[.36,-.235,.064,.066,.052],[.45,-.305,.060,.064,.056],[.51,-.352,.036,.042,.040]],face,{seg:16})
  for(const s of [-1,1]){
   ball(head,face,.105,.022,s*.071,.040,.030,.018,-.6);ball(head,dark,.112,.018,s*.083,.022,.019,.012)
   ball(head,dark,.475,-.292,s*.040,.018,.013,.010,-.7)
   const ear=loft(head,[[-.02,.10,.02,.02,.026,s*.052],[-.005,.155,.028,.026,.030,s*.060],[.012,.215,.018,.018,.017,s*.062],[.024,.252,.004,.004,.004,s*.058]],(x,y,z,n)=>mix(coat,dark,smooth(.20,.25,y)*.7),{seg:8,sub:3})
   ball(head,pink,.012,.165,s*.060,.010,.036,.016,-.2)
  }
  for(let i=0;i<4;i++)lock(head,mane,[[-.02,.10,(i-1.5)*.02],[.06,.105,(i-1.5)*.03],[.13,.045,(i-1.5)*.034]],.022)
  for(let i=0;i<27;i++){const t=i/26,x=-.13+.52*t,y=.13+.58*t-.05*Math.sin(t*3.1),k=.02+.012*Math.sin(i*5);lock(neck,i%3?mane:mix(mane,coat,.25),[[x-.035,y+.03,0],[x-.03,y+.045,.055],[x-.02+k,y-.07,.118-.03*t],[x+k*2,y-.21+.05*Math.sin(i*3),.128-.035*t]],.052,.6)}
  const tail=group(body,'tail',-.81,.15,0)
  for(let i=0;i<13;i++){const a=i*2.4,r=.020+.022*Math.sqrt(i/13);lock(tail,i%4?mane:mix(mane,coat,.3),[[.02,.01,0],[-.075,-.02,r*.5*Math.sin(a)],[-.125+r*Math.cos(a),-.30,r*1.3*Math.sin(a)],[-.10+r*1.2*Math.cos(a),-.70+.10*Math.sin(i*4),r*1.2*Math.sin(a)]],.036,.9)}
  const leg=(name,x,y,z,hind)=>{
   const shade=(X,Y,Z,n)=>mix(skin(X,Y,Z,n),point,P.socks?0:smooth(-.20,-.44,Y)),cannon=(X,Y)=>P.socks?mix(coat,white,smooth(-.12,-.22,Y)):point
   const a=group(body,name,x,y,z)
   if(hind)loft(a,[[.05,.14,.12,.16,.105],[.04,-.02,.155,.17,.105],[.02,-.20,.105,.105,.076],[-.07,-.38,.060,.066,.050],[-.135,-.50,.052,.058,.044],[-.145,-.545,.044,.05,.040]],shade,{seg:14})
   else loft(a,[[0,.12,.11,.12,.085],[0,-.03,.095,.10,.076],[.005,-.18,.066,.066,.058],[.01,-.34,.045,.047,.044],[.01,-.41,.052,.046,.047],[.008,-.45,.043,.040,.040]],shade,{seg:14})
   const k=group(a,name+'2',hind?-.14:.008,hind?-.53:-.43,0),L=hind?.36:.30
   loft(k,[[0,.03,.044,.046,.040],[0,-.08,.031,.034,.029],[0,-L*.7,.029,.032,.028],[.0,-L+.01,.038,.042,.036],[.012,-L-.03,.032,.034,.031]],cannon,{seg:12})
   const f=group(k,name+'3',.006,-L,0),D=1.14+y-(hind?.53:.43)-L
   loft(f,[[0,.01,.033,.036,.031],[.028,-D*.42,.029,.031,.029],[.045,-D*.60,.038,.038,.037]],cannon,{seg:12,sub:3})
   loft(f,[[.044,-D*.56,.042,.040,.042],[.060,-D+.012,.058,.050,.052],[.060,-D,.058,.050,.052]],hoof,{seg:14,sub:2})
  }
  leg('fl',.47,-.17,.125,false);leg('fr',.47,-.17,-.125,false);leg('bl',-.55,-.09,.125,true);leg('br',-.55,-.09,-.125,true)
  return root
 }

 function cow(v,S){
  const P=S||[{coat:0xc9c3b7,patch:0x1d1a19,muzzle:0xb98b80,horn:false},{coat:0x5f2d1b,patch:0xcdc6b8,face:true,muzzle:0xcfa392,horn:true},{coat:0x8f6943,patch:0xbca888,soft:true,muzzle:0x3a302c,horn:true}][v%3]
  const coat=lin(P.coat),patch=lin(P.patch),muzzle=lin(P.muzzle),dark=lin(0x181412),hoof=lin(0x2e2723),horn=lin(0xd9cba4),tip=lin(0x4b3f33),udder=lin(0xd6a698)
  const hide=(ox=0,oy=0,oz=0,k=1)=>(x,y,z,n)=>{x+=ox;y+=oy;z+=oz
   let c=coat
   if(P.face)c=mix(coat,patch,Math.max(smooth(-.22,-.40,y)*smooth(-.75,-.2,x),smooth(.98,1.06,x)*.9)*k)
   else if(P.soft)c=mix(coat,patch,smooth(-.12,-.42,y)*.75*k)
   else{const f=Math.sin(4.4*x+.9+1.5*Math.sin(3.7*z+2.2*y))+.9*Math.sin(5.3*z-3.1*y+1.7*Math.sin(2.9*x+.4)+.6)+.35*Math.sin(9*x+7*y+5*z);c=f>.22?patch:coat}
   c=mix(c,c.clone().multiplyScalar(.62),smooth(.15,-.8,n)*.7);return mix(c,c.clone().multiplyScalar(1.12),smooth(.4,1,n)*.5)}
  const root=new THREE.Group(),body=group(root,'body',0,1.0,0)
  loft(body,[[-.93,.12,.06,.12,.09],[-.88,.12,.17,.26,.20],[-.72,.10,.245,.34,.295],[-.50,.07,.255,.36,.335],[-.20,.02,.265,.43,.375],[.10,.01,.265,.44,.375],[.38,.04,.275,.42,.325],[.60,.06,.265,.38,.265],[.76,.06,.20,.30,.195],[.86,.04,.08,.15,.10]],hide(),{seg:54,sub:12,square:.9})
  for(const s of [-1,1]){ball(body,hide(-.70,.22,s*.19),-.70,.215,s*.19,.17,.085,.085,.1);ball(body,hide(-.66,-.05,s*.19),-.66,-.05,s*.195,.29,.34,.115,.25);ball(body,hide(.50,-.02,s*.19),.50,-.02,s*.185,.25,.35,.11,-.25)}
  if(!P.horn||P.soft){ball(body,udder,-.46,-.40,0,.19,.13,.16);for(const s of [-1,1])for(const x of [-.54,-.40])ball(body,udder,x,-.52,s*.07,.02,.05,.02)}
  const neck=group(body,'neck',.70,.12,0)
  loft(neck,[[-.14,-.06,.20,.33,.20],[.05,.0,.19,.30,.17],[.22,.08,.165,.225,.135],[.36,.16,.135,.165,.115],[.44,.20,.09,.11,.09]],hide(.7,.12),{seg:36,sub:9})
  loft(neck,[[-.10,-.33,.05,.10,.028],[.08,-.27,.06,.11,.028],[.24,-.13,.05,.08,.024],[.34,-.02,.02,.03,.018]],hide(.7,.12),{seg:8})
  const head=group(neck,'head',.42,.20,0)
  const face=(x,y,z,n)=>{let c=P.face?patch:P.soft?mix(coat,dark,.25*smooth(.1,.4,x)):Math.abs(z)<.030&&n>-.2?coat:patch;c=mix(c,c.clone().multiplyScalar(.7),smooth(.1,-.8,n)*.6);return mix(c,muzzle,smooth(.335,.37,x))}
  loft(head,[[-.08,.06,.05,.08,.085],[0,.05,.085,.13,.125],[.10,-.01,.09,.145,.118],[.22,-.10,.08,.115,.090],[.33,-.185,.074,.085,.082],[.42,-.255,.072,.076,.088],[.475,-.30,.045,.048,.062]],face,{seg:18,square:.9})
  for(const s of [-1,1]){
   ball(head,dark,.115,.028,s*.107,.024,.024,.014);ball(head,face,.108,.050,s*.102,.036,.014,.018,-.4);ball(head,dark,.448,-.232,s*.045,.017,.014,.012,-.7)
   const ear=lock(head,(x,y,z)=>mix(P.face?coat:patch,udder,.15),[[-.03,.06,s*.11],[-.05,.075,s*.19],[-.055,.045,s*.265],[-.05,.01,s*.30]],.055,.9)
   if(P.horn)lock(head,(x,y,z)=>mix(horn,tip,smooth(.20,.27,Math.abs(z))),[[-.02,.11,s*.075],[-.02,.15,s*.17],[.02,.21,s*.225],[.05,.285,s*.215]],.030,1)
  }
  for(let i=0;i<6;i++)lock(head,P.face?patch:P.soft?coat:patch,[[-.03,.12,(i-2.5)*.025],[.04,.125,(i-2.5)*.032],[.085,.075,(i-2.5)*.03]],.024)
  const tail=group(body,'tail',-.91,.27,0)
  loft(tail,[[.03,.0,.035,.035,.035],[-.04,-.05,.026,.026,.026],[-.065,-.35,.018,.018,.018],[-.06,-.68,.015,.015,.015]],hide(-.9,.2),{seg:8})
  for(let i=0;i<7;i++){const a=i*2.4;lock(tail,P.face?patch:dark,[[-.06,-.64,0],[-.06+.03*Math.cos(a),-.76,.03*Math.sin(a)],[-.055+.02*Math.cos(a),-.90,.02*Math.sin(a)]],.028,1)}
  const leg=(name,x,y,z,hind)=>{
   const a=group(body,name,x,y,z),low=(X,Y,Z,n)=>P.soft?mix(coat,dark,.55):P.face?mix(coat,patch,smooth(-.02,-.10,Y)):coat
   if(hind)loft(a,[[.05,.16,.14,.17,.12],[.04,-.02,.165,.17,.115],[0,-.20,.105,.11,.082],[-.08,-.36,.066,.072,.056],[-.12,-.44,.055,.06,.05]],hide(x,y,z),{seg:14})
   else loft(a,[[0,.14,.12,.13,.10],[0,-.02,.105,.11,.088],[0,-.18,.072,.072,.066],[.005,-.32,.054,.054,.054],[.005,-.37,.052,.048,.050]],hide(x,y,z),{seg:14})
   const k=group(a,name+'2',hind?-.115:.004,hind?-.42:-.35,0),L=.25
   loft(k,[[0,.03,.052,.054,.050],[0,-.08,.039,.042,.038],[0,-L*.75,.038,.040,.038],[.004,-L,.046,.048,.046]],low,{seg:12})
   const f=group(k,name+'3',.004,-L,0),D=1.0+y-(hind?.42:.35)-L
   loft(f,[[0,.01,.042,.044,.042],[.018,-D*.5,.044,.044,.044]],low,{seg:12,sub:3})
   for(const s of [-1,1])loft(f,[[.020,-D*.45,.044,.040,.023,s*.021],[.032,-D+.01,.060,.044,.027,s*.027],[.032,-D,.060,.044,.027,s*.027]],hoof,{seg:10,sub:2})
  }
  leg('fl',.52,-.23,.17,false);leg('fr',.52,-.23,-.17,false);leg('bl',-.64,-.16,.17,true);leg('br',-.64,-.16,-.17,true)
  return root
 }

 function wolf(v){
  const P=[{back:0x3a3836,side:0x6f6a62,pale:0xa39a8a,mask:0x3b3734},{back:0x453422,side:0x826845,pale:0xad9c7c,mask:0x4a3626},{back:0x1c1b1d,side:0x34312f,pale:0x5b554e,mask:0x141315}][v%3]
  const back=lin(P.back),side=lin(P.side),pale=lin(P.pale),mask=lin(P.mask),dark=lin(0x100e0d),amber=lin(0xd19a2e)
  const fur=(ox=0,oy=0)=>(x,y,z,n)=>{const g=noise((x+ox)*16,(y+oy)*30,z*20);let c=mix(side,back,smooth(-.05,.62,n+.35*(g-.5)));c=mix(c,pale,smooth(-.15,-.75,n)*.85);return mix(c,c.clone().multiplyScalar(.72),.55*g*g)}
  const root=new THREE.Group(),body=group(root,'body',0,.62,0)
  loft(body,[[-.50,.05,.03,.05,.04],[-.46,.05,.09,.12,.085],[-.34,.05,.125,.15,.125],[-.16,.035,.12,.12,.115],[.02,.02,.13,.16,.125],[.18,.02,.155,.205,.145],[.32,.045,.165,.20,.14],[.43,.06,.13,.16,.11],[.50,.06,.05,.08,.06]],fur(),{seg:36,sub:8})
  for(const s of [-1,1]){ball(body,fur(-.3),-.33,-.01,s*.072,.155,.165,.058,.35);ball(body,fur(.3),.26,.01,s*.082,.14,.185,.056,-.3)}
  const neck=group(body,'neck',.36,.11,0)
  loft(neck,[[-.12,-.03,.13,.20,.145],[.02,.03,.14,.19,.145],[.14,.10,.125,.155,.125],[.24,.16,.095,.115,.098],[.29,.19,.06,.07,.07]],fur(.4,.1),{seg:18})
  // ruff: pointed tufts round the neck and along the spine
  for(let i=0;i<22;i++){const a=i/22*Math.PI*2,s=Math.sin(a),c=Math.cos(a),u=i%2*.05;lock(neck,(x,y,z,n)=>mix(s>.3?back:s<-.4?pale:side,mask,.12*(i%3)),[[.14-u,.10+.105*s,.105*c],[.05-u,.045+.165*s,.155*c],[-.07-u,-.01+.205*s,.165*c]],.046,.8)}
  for(let i=0;i<9;i++)lock(body,i%2?back:mask,[[.30-i*.08,.19-.006*i,0],[.22-i*.08,.205-.007*i,.012*(i%3-1)],[.13-i*.08,.185-.006*i,.02*(i%3-1)]],.034,1.1)
  const head=group(neck,'head',.27,.18,0)
  const face=(x,y,z,n)=>{let c=mix(side,back,smooth(.1,.7,n)*smooth(.24,.02,x));c=mix(c,pale,Math.max(smooth(.05,-.45,n)*.9,smooth(.05,.075,Math.abs(z))*smooth(.15,.05,Math.abs(x-.07))*.55));if(n>.45&&x>.13)c=mix(c,mask,.55);return c}
  loft(head,[[-.08,.01,.05,.06,.06],[-.02,.02,.082,.088,.092],[.06,.005,.076,.082,.082],[.125,-.022,.050,.058,.052],[.20,-.040,.037,.043,.037],[.265,-.052,.031,.035,.031],[.30,-.056,.020,.024,.022]],face,{seg:16})
  ball(head,dark,.302,-.040,0,.018,.015,.019)
  lock(head,dark,[[.10,-.082,.028],[.19,-.083,.030],[.275,-.080,.016]],.006,1);lock(head,dark,[[.10,-.082,-.028],[.19,-.083,-.030],[.275,-.080,-.016]],.006,1)
  for(const s of [-1,1]){
   ball(head,dark,.095,.028,s*.052,.020,.013,.012,-.35);ball(head,amber,.102,.029,s*.058,.010,.009,.007)
   loft(head,[[-.035,.065,.030,.026,.036,s*.052],[-.030,.115,.026,.020,.030,s*.060],[-.022,.165,.012,.010,.014,s*.062],[-.018,.190,.003,.003,.003,s*.061]],(x,y)=>mix(side,mask,smooth(.10,.18,y)),{seg:8,sub:3})
   ball(head,pale,-.012,.110,s*.062,.007,.034,.016,-.05)
   for(let i=0;i<4;i++)lock(head,i%2?pale:side,[[.02,-.02-.018*i,s*.082],[-.035,-.03-.024*i,s*.112],[-.10,-.05-.026*i,s*.112]],.026,.8)
  }
  const tail=group(body,'tail',-.47,.10,0)
  loft(tail,[[.03,.01,.03,.035,.03],[-.07,-.04,.048,.052,.048],[-.15,-.16,.066,.066,.064],[-.19,-.30,.062,.062,.060],[-.20,-.42,.032,.032,.032],[-.20,-.48,.005,.005,.005]],(x,y,z,n)=>mix(mix(side,back,smooth(-.2,.6,-x*2+n*.4-.2)),mask,smooth(-.33,-.42,y)),{seg:12})
  for(let i=0;i<9;i++){const a=i*2.4;lock(tail,i%3?side:back,[[-.12+.04*Math.cos(a),-.12,.045*Math.sin(a)],[-.185+.06*Math.cos(a),-.24,.062*Math.sin(a)],[-.20+.045*Math.cos(a),-.37,.045*Math.sin(a)]],.026,1)}
  const leg=(name,x,y,z,hind)=>{
   const a=group(body,name,x,y,z),limb=(X,Y,Z,n)=>mix(mix(side,pale,smooth(-.05,-.2,Y)*.7),back,.12*noise(X*30,Y*30,Z*30))
   if(hind)loft(a,[[.02,.07,.08,.09,.055],[.02,-.03,.082,.085,.052],[0,-.12,.052,.058,.038],[-.055,-.215,.030,.034,.026],[-.075,-.255,.026,.030,.024]],fur(x,y),{seg:12})
   else loft(a,[[0,.07,.06,.065,.048],[0,-.02,.052,.056,.042],[0,-.12,.036,.036,.032],[.004,-.21,.028,.028,.027],[.004,-.25,.028,.027,.026]],limb,{seg:12})
   const k=group(a,name+'2',hind?-.072:.004,hind?-.245:-.235,0),L=hind?.215:.20
   loft(k,[[0,.02,.027,.029,.025],[0,-.07,.021,.023,.021],[0,-L+.02,.021,.022,.022],[.006,-L,.025,.025,.026]],(X,Y)=>mix(side,pale,.7),{seg:10})
   const f=group(k,name+'3',.004,-L,0),D=.62+y-(hind?.245:.235)-L
   loft(f,[[-.018,-D*.35,.022,.022,.026],[.018,-D*.5,.026,.030,.034],[.058,-D*.62,.020,.022,.032],[.078,-D*.72,.010,.014,.022]],mix(side,pale,.6),{seg:10,sub:3})
   for(const s of [-1,0,1])ball(f,dark,.080,-D+.012,s*.017,.010,.007,.005)
  }
  leg('fl',.26,-.08,.075,false);leg('fr',.26,-.08,-.075,false);leg('bl',-.33,-.05,.075,true);leg('br',-.33,-.05,-.075,true)
  return root
 }
 // A wolf den: split boulders leaning round a dark hollow, with a lintel slab,
 // worn earth at the mouth, moss, roots and loose stones. In tiles, facing the
 // camera, about 2.6 wide and 1.5 high.
 function den(v){
  let seed=911+v*577;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
  const root=new THREE.Group(),g=group(root,'body',0,0,0);g.rotation.y=-Math.PI/4+[0,.16,-.18][v]
  const flip=v===1?-1:1,stone=[lin(0x6b675f),lin(0x5e5a54),lin(0x777166)],warm=lin(0x7d6b54),deep=lin(0x2d2a27),moss=lin(0x4d5c2c),lichen=lin(0x9a9a83)
  const rock=(x,y,z,a,b,c,turn=0,lean=0)=>{
   const geo=new THREE.IcosahedronGeometry(1,7),p=geo.attributes.position,q=new THREE.Vector3(),cuts=[]
   for(let i=0;i<15;i++){const t=R()*Math.PI*2,h=R()*1.7-.75,r=Math.sqrt(Math.max(0,1-h*h));cuts.push([new THREE.Vector3(r*Math.cos(t),h,r*Math.sin(t)).normalize(),.66+.24*R()])}
   const o=R()*40,k=stone[Math.floor(R()*3)]
   for(let i=0;i<p.count;i++){
    q.fromBufferAttribute(p,i)
    for(const [n,d] of cuts){const over=q.dot(n)-d;if(over>0)q.addScaledVector(n,-over*.93)}
    const w=noise(q.x*4+o,q.y*4,q.z*4)-.5,f=noise(q.x*11+o,q.y*11,q.z*11)-.5;q.multiplyScalar(1+.10*w+.045*f)
    p.setXYZ(i,q.x*a,q.y*b,q.z*c)
   }
   geo.rotateZ(lean);geo.rotateY(turn);z*=flip;geo.translate(x,y,z)
   return mesh(g,geo,(X,Y,Z,n)=>{
    const t=noise(X*3+o,Y*5,Z*3),s=noise(X*22+o,Y*22,Z*22)
    let c=mix(k,warm,smooth(.45,.75,t)*.6);c=mix(c,lichen,smooth(.72,.86,s)*.5);c=c.clone().multiplyScalar(.80+.36*s)
    c=mix(c,moss,smooth(.45,.85,n)*smooth(.42,.62,noise(X*2.6+o,Y,Z*2.6))*.85)
    return mix(c,deep,smooth(.28,-.04,Y)*.55)
   })
  }
  // worn ground, then the back, shoulders, lintel and jambs
  const pad=new THREE.CircleGeometry(1,44),pp=pad.attributes.position;pad.rotateX(-Math.PI/2)
  for(let i=1;i<pp.count;i++){const a=Math.atan2(pp.getZ(i),pp.getX(i)),r=.74+.42*noise(Math.cos(a)*3+5+v,Math.sin(a)*3+5,1);pp.setXYZ(i,.42+Math.cos(a)*r*1.02,.006,Math.sin(a)*r*1.18)}
  mesh(g,pad,(X,Y,Z)=>mix(lin(0x5a4a34),lin(0x413626),noise(X*6+9,1,Z*6+9)))
  rock(-.46,.44,0,.80,1.02,1.12,.3);rock(-.12,.34,-.86,.60,.74,.50,.5,.10);rock(-.10,.30,.88,.58,.66,.48,-.4,-.08)
  rock(.14,1.05,.03,.56,.30,.84,.08,-.16);rock(.46,.32,-.60,.33,.60,.27,.2,.12);rock(.44,.28,.62,.34,.52,.27,-.3,.10)
  rock(-.55,1.02,.34,.42,.40,.46,1);rock(.02,.12,-1.22,.27,.25,.23,1);rock(.34,.09,1.12,.22,.20,.20,2)
  for(let i=0;i<13;i++){const s=i%2?1:-1,r=.05+.08*R();rock(.55+.55*R(),r*.5,s*(.55+.62*R()),r*1.2,r*.8,r,R()*6)}
  ball(g,lin(0x070605),.16,.36,0,.42,.62,.60)
  // roots hanging over the mouth, a fallen trunk on one of them
  const bark=lin(0x4a3524)
  for(let i=0;i<4;i++){const z=-.30+.19*i+.06*R();lock(g,lin(0x35271b),[[.40,.90,z],[.50,.80,z+.03],[.52,.66-.12*R(),z-.02]],.016,1)}
  if(v===2){const L=[[-.75,.42,-1.30],[-.25,.92,-.72],[.10,1.33,-.05],[.30,1.48,.60]];loft(g,L.map(p=>[p[0],p[1],.10,.10,.10,p[2]]),(X,Y,Z)=>mix(bark,lin(0x6d553a),noise(X*20,Y*20,Z*5)),{seg:10,sub:5})}
  // grass, bracken and two gnawed bones at the doorway
  const blade=[lin(0x5f7a2c),lin(0x4b6424),lin(0x7a8a3a)]
  const spots=[[.62,-1.0],[.75,.95],[-.35,-1.32],[-.3,1.32],[1.02,-.62],[.20,-1.28],[.30,1.36],[-.95,-.7],[1.12,.52]]
  spots.forEach(([x,z],j)=>{for(let i=0;i<15;i++){const a=R()*6.3,r=.03+.10*R(),h=.12+.16*R(),X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;lock(g,blade[i%3],[[X,0,Z],[X+Math.cos(a)*.03,h*.6,Z+Math.sin(a)*.03],[X+Math.cos(a)*.10,h,Z+Math.sin(a)*.10]],.013,.5)}})
  const top=[[-.35,1.30,.30],[-.62,1.34,-.2],[-.05,1.02,-.92]];top.forEach(([x,y,z])=>{for(let i=0;i<10;i++){const a=R()*6.3,h=.10+.10*R();lock(g,blade[i%3],[[x,y-.08,z*flip],[x+Math.cos(a)*.05,y+h*.5,z*flip+Math.sin(a)*.05],[x+Math.cos(a)*.12,y+h,z*flip+Math.sin(a)*.12]],.013,.5)}})
  const bone=lin(0xc9bfa6);lock(g,bone,[[.92,.025,-.22],[1.02,.03,-.16],[1.12,.025,-.12]],.017,1);lock(g,bone,[[1.00,.025,.24],[1.05,.03,.15],[1.13,.025,.08]],.014,1)
  root.updateMatrixWorld(true);return root
 }
 // A sheep is a hornless cow body with a dark face and legs under a deep
 // fleece, baked smaller.
 function sheep(v){
  const P=[{coat:0xe9e2d0,patch:0x2b2420,face:true,muzzle:0x3a302c,horn:false},{coat:0xd8cdb4,patch:0x1c1816,face:true,muzzle:0x2e2723,horn:false},{coat:0x6b5a4a,patch:0x2b2420,face:true,muzzle:0x3a302c,horn:false}][v%3]
  const root=cow(v,P),body=root.getObjectByName('body'),wool=lin(P.coat),shade=lin(P.coat).multiplyScalar(.82)
  const fleece=(x,y,z)=>mix(wool,shade,.5+.5*Math.sin(23*x+17*y+11*z))
  for(const [x,y,z,r] of [[-.55,.18,0,.40],[-.15,.22,0,.46],[.25,.20,0,.44],[.55,.14,0,.34],[-.30,.05,.20,.30],[-.30,.05,-.20,.30],[.20,.05,.22,.30],[.20,.05,-.22,.30]])ball(body,fleece,x,y,z,r,r*.92,r*.9)
  return root
 }
 return {horse,cow,sheep,wolf,den,variants:{horse:3,cow:3,sheep:3,wolf:3,cave:3}}
}

// Put a freshly built animal into clip frame i.
export function poseWild(THREE,root,k,i){
 const c=wildClips,n=name=>root.getObjectByName(name),TAU=Math.PI*2,wolf=k==='wolf',cow=k==='cow'||k==='sheep',body=n('body'),h=body.position.y
 // Horses carry the neck forward at rest and reach it out at speed.
 if(k==='horse')n('neck').rotation.z=-.38
 const swing=(name,a,b,d=0)=>{n(name).rotation.z+=a;n(name+'2').rotation.z+=b;n(name+'3').rotation.z+=d}
 if(i>=c.graze&&i<c.graze+c.grazeFrames){
  // Head to the grass, weight on the front, with a small chewing nod.
  const a=(i-c.graze)/c.grazeFrames*TAU
  if(wolf){n('neck').rotation.z=-.95+.05*Math.sin(a);n('head').rotation.z=.35+.06*Math.cos(a)}
  else if(cow){n('neck').rotation.z=-1.12+.03*Math.sin(a);n('head').rotation.z=.18+.05*Math.cos(a)}
  else{n('neck').rotation.z=-1.92+.03*Math.sin(a);n('head').rotation.z=.62+.05*Math.cos(a)}
  swing('fl',.13,0);swing('fr',-.10,-.03)
  n('tail').rotation.x=.25*Math.sin(a)
 }else if(i>=c.walk&&i<c.run){
  // Four-beat walk: hind, then the front of the same side.
  const t=(i-c.walk)/c.walkFrames*TAU,reach=wolf?.42:cow?.30:.34
  for(const [name,phase] of [['bl',0],['fl',.25],['br',.5],['fr',.75]]){
   const a=t+phase*TAU,lift=Math.max(0,-Math.sin(a)),front=name[0]==='f'
   swing(name,reach*Math.cos(a)+(front?.10:.05)*lift,front?-.75*lift:.0-.42*lift,front?-.3*lift:.35*lift)
  }
  body.position.y=h-.012+.012*Math.cos(2*t)
  n('neck').rotation.z=(wolf?-.22:cow?-.10:-.42)+.05*Math.sin(2*t);n('head').rotation.z=wolf?.10:0
  n('tail').rotation.x=.12*Math.sin(t)
 }else if(i>=c.run&&i<c.bite){
  // Rotary gallop with a flexing back.
  const t=(i-c.run)/c.runFrames*TAU,reach=wolf?.80:cow?.52:.66
  for(const [name,phase] of [['bl',0],['br',.10],['fl',.48],['fr',.60]]){
   const a=t+phase*TAU,lift=Math.max(0,-Math.sin(a)),front=name[0]==='f'
   swing(name,reach*Math.cos(a)+(front?.12:.10)*lift,front?-1.25*lift:-.70*lift,front?-.5*lift:.55*lift)
  }
  body.position.y=h-.03+.055*(wolf?.7:1)*Math.sin(t+1.2)
  body.rotation.z=.07*Math.sin(t+.3)
  n('neck').rotation.z=(wolf?-.38:cow?-.18:-.60)-.09*Math.sin(t+.3);n('head').rotation.z=wolf?.26:.16
  n('tail').rotation.z=(wolf?-.95:-.75)+.12*Math.sin(t)
 }else if(i>=c.bite&&i<c.rest){
  // Crouch, spring, snap, recover. Horses and cows toss their heads instead.
  const f=i-c.bite,push=[-.4,.9,1,.3][f]
  body.rotation.z=(wolf?.10:.04)*push;body.position.x=(wolf?.11:.03)*push;body.position.y=h-(wolf?[.07,.0,.01,.03][f]:0)
  n('neck').rotation.z=(wolf?[.25,-.10,-.42,-.2]:[.1,-.2,-.3,-.1])[f];n('head').rotation.z=(wolf?[.1,.42,-.10,0]:[0,.1,.1,0])[f]
  for(const name of ['bl','br'])swing(name,-.22*push,.05*push)
  for(const name of ['fl','fr'])swing(name,(name==='fl'?.42:.25)*push,-.18*Math.max(0,push))
  n('tail').rotation.z=-.5
 }else if(i===c.rest){
  // Lying on its side, legs relaxed, head on the ground.
  for(const [name,a,b] of [['fl',.42,-.50],['fr',.18,-.22],['bl',-.12,.18],['br',.16,.05]])swing(name,a,b,name[0]==='f'?-.25:.2)
  n('neck').rotation.z=wolf?-.42:cow?-.38:-.60;n('head').rotation.z=.12
  n('tail').rotation.z=-.7
  body.rotation.order='YXZ';body.rotation.x=Math.PI/2*.955
 }
 root.updateMatrixWorld(true)
 // Hooves stay on the grass whatever the pose does to the joints.
 const low=new THREE.Box3().setFromObject(root,true).min.y
 const air=i>=c.run&&i<c.bite?.03+.05*Math.max(0,Math.sin((i-c.run)/c.runFrames*TAU+1.2)):0
 body.position.y-=low-air*(wolf?.7:1)
 root.updateMatrixWorld(true)
}
