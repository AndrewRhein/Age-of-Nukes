// Small stern trawler of the northern fleet. 1 unit = 1 m: 19.6 m long, 6.2 m beam, 2.1 m draft.
// Whaleback bow, white cabin forward, orange net drum and a portal gantry over the stern ramp.
registerVehicle({ id:'ru-trawler', nation:'Russia', name:'Northern Fleet Trawler', role:'Stern trawler that hauls in fish with a big net', naval:true, draft:2.1,
build(K){
const {THREE:T,root,group,mats,M,paint}=K, PI=Math.PI, tm=mats.team, SD=[1,-1], G={};
// small repeated parts are built one by one, then fused into one mesh per material
let cap=null;const cp=f=>(...a)=>{const o=f(...a);cap&&cap.push(o);return o},add=cp(K.add),plate=cp(K.plate),frustum=cp(K.frustum);
const fuse=(fn,into)=>{const old=cap,L=cap=[],r=fn(),B=new Map();cap=old;
 L.forEach(o=>{if(!o.parent)return;const p=into||o.parent,k=B.get(p)||B.set(p,new Map()).get(p);(k.get(o.material)||k.set(o.material,[]).get(o.material)).push(o)});
 B.forEach((k,p)=>k.forEach((l,m)=>{if(l.length<2){old&&old.push(l[0]);return}const P=[],Q=[],U=[],v=new T.Vector3(),n=new T.Matrix3();
  l.forEach(o=>{o.updateMatrix();const X=o.matrix.clone();for(let q=o.parent;q!==p;q=q.parent){q.updateMatrix();X.premultiply(q.matrix)}n.getNormalMatrix(X);const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,a=g.attributes;
   for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(X);P.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,i).applyMatrix3(n).normalize();Q.push(v.x,v.y,v.z);U.push(a.uv.getX(i),a.uv.getY(i))}o.parent.remove(o)});
  const g=new T.BufferGeometry();[['position',P,3],['normal',Q,3],['uv',U,2]].forEach(([k,a,s])=>g.setAttribute(k,new T.Float32BufferAttribute(a,s)));add(g,m,0,0,0,p)}));return r};
const F=f=>(...a)=>fuse(()=>f(...a));
const memo=(k,f)=>G[k]||(G[k]=f()), lerp=(a,b,t)=>a+(b-a)*t, clamp=v=>Math.max(0,Math.min(1,v)), V=(...a)=>new T.Vector3(...a);
const range=(a,b,st,f)=>{const n=Math.max(1,Math.round((b-a)/st));for(let i=0;i<=n;i++)f(a+(b-a)*i/n,i)};
// box / cylinder standing on y; tube along +X starting at x; bar between two points
const bx=(w,h,d,m,x,y,z,p=root,ry=0)=>{const o=add(memo('b'+[w,h,d].map(v=>v.toFixed(2)),()=>new T.BoxGeometry(w,h,d)),m,x,y+h/2,z,p);o.rotation.y=ry;return o};
const cy=(a,b,h,m,x,y,z,p=root,n=10)=>add(memo('c'+[a,b,h.toFixed(2),n],()=>new T.CylinderGeometry(a,b,h,n)),m,x,y+h/2,z,p);
const tube=(r0,r1,L,m,x,y,z,p=root,n=10)=>{const o=add(memo('c'+[r1,r0,L,n],()=>new T.CylinderGeometry(r1,r0,L,n)),m,x+L/2,y,z,p);o.rotation.z=-PI/2;return o};
const bar=(a,b,r,m,p=root,n=5)=>{const A=V(...a),D=V(...b).sub(A),L=D.length(),o=add(memo('u'+n,()=>new T.CylinderGeometry(1,1,1,n,1,n<6)),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,p);o.scale.set(r,L,r);o.quaternion.setFromUnitVectors(V(0,1,0),D.normalize());return o};
const ball=(r,m,x,y,z,p=root,sy=1)=>{const o=add(memo('s'+r,()=>r<.7?new T.SphereGeometry(r,10,6):r<1.3?new T.SphereGeometry(r,14,9):new T.SphereGeometry(r,20,13)),m,x,y,z,p);o.scale.y=sy;return o};
const N=(g,n)=>{g.name=n;return g};
const mesh=(pos,m,p=root)=>{const g=new T.BufferGeometry(),uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]+pos[i+2]*.7,pos[i+1]+pos[i+2]*.7);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return add(g,m,0,0,0,p)};
const quad=(o,a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d);
// loft through chamfered sections [x, yBottom, yTop, halfWidth]
const loft=(S,m,p=root,c=.35)=>{const o=[],R=S.map(([x,a,b,w])=>{const h=(b-a)*c,k=w*(1-c);return[[x,a,k],[x,a+h,w],[x,b-h,w],[x,b,k],[x,b,-k],[x,b-h,-w],[x,a+h,-w],[x,a,-k]]});
 for(let i=0;i<R.length-1;i++)for(let j=0;j<8;j++){const k=(j+1)%8;quad(o,R[i][j],R[i+1][j],R[i+1][k],R[i][k])}
 for(let j=1;j<7;j++){o.push(...R[0][0],...R[0][j],...R[0][j+1]);const e=R[R.length-1];o.push(...e[0],...e[j+1],...e[j])}return mesh(o,m,p)};
// hull surface: s 0 (stern) .. 1 (bow)
const half=(s,y)=>{s=clamp(s);const d=H.draft,k=H.yk(s);if(y>=d)return lerp(H.bw(s),H.bd(s),Math.pow(clamp((y-d)/(H.yd(s)-d)),.8));return H.bw(s)*Math.sqrt(1-Math.pow(1-clamp((y-k)/(d-k)),2.6))};
const hp=(s,y,o=0)=>[lerp(H.xs(y),H.xb(y),s),y,half(s,y)+o], sOf=(x,y)=>(x-H.xs(y))/(H.xb(y)-H.xs(y)), zAt=(x,y)=>half(sOf(x,y),y);
const dk=x=>{let y=H.yd(.5);for(let i=0;i<4;i++)y=H.yd(clamp(sOf(x,y)));return y};
const samp=(a,b,n)=>{const q=[];for(let i=0;i<=n;i++)q.push(lerp(a,b,i/n));if(H.brk&&H.brk>a&&H.brk<b)q.push(H.brk-.0006,H.brk+.0006);return q.sort((x,y)=>x-y)};
const skin=(lo,hi,m,rows,s0=0,s1=1,ns=44,pw=1)=>{const o=[],SV=samp(s0,s1,ns),P=(i,j)=>{const s=SV[i];return hp(s,lerp(lo(s),hi(s),Math.pow(j/rows,pw)))},f=a=>[a[0],a[1],-a[2]];
 for(let j=0;j<rows;j++){for(let i=0;i<SV.length-1;i++){const a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1);quad(o,a,b,c,d);quad(o,f(a),f(d),f(c),f(b))}if(!s0){const a=P(0,j),d=P(0,j+1);quad(o,f(a),a,d,f(d))}}return mesh(o,m)};
const deckCap=(m,ns=44)=>{const o=[],SV=samp(0,1,ns),P=i=>hp(SV[i],H.yd(SV[i]));for(let i=0;i<SV.length-1;i++){const a=P(i),b=P(i+1);quad(o,a,b,[b[0],b[1],-b[2]],[a[0],a[1],-a[2]])}return mesh(o,m)};
const fy=v=>typeof v=='function'?v:()=>v;
const patch=(x0,x1,ya,yb,m,sd,out,n=1)=>{const o=[],A=fy(ya),Bb=fy(yb),P=(i,j)=>{const x=lerp(x0,x1,i/n),y=j<2?A(x):Bb(x);return[x,y,sd*(zAt(x,y)+(j%3?out:0))]};
 for(let i=0;i<n;i++)for(let j=0;j<3;j++)sd>0?quad(o,P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)):quad(o,P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j));return mesh(o,m)};
const DG=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
const rail=F((P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;{const X=lerp(a[0],b[0],t),Y=lerp(a[1],b[1],t),Z=lerp(a[2],b[2],t);bar([X,Y,Z],[X,Y+h,Z],r,m,root,3)}}}});
const edge=(x0,x1,st,ins,sd)=>{const P=[];range(x0,x1,st,x=>{const y=dk(x);P.push([x,y-.03,sd*(zAt(x,y)-ins)])});return P};
// superstructure block with sloped walls, and things hung on its walls
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const[n,r]=Array.isArray(ch)?ch:[ch,ch],o=(e,f,g)=>n?[[e,-g+r],[e+r*.85,-g],[f-n*.85,-g],[f,-g+n],[f,g-n],[f-n*.85,g],[e+r*.85,g],[e,g-r]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch:n,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.3)=>{if(w>=.8&&h>.5)(b.used=b.used||[]).push([f,u-w/2,u+w/2,y,y+h]);const c=y+h/2,k=b.y1-b.y0,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c,u),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else o.rotation.x=(f=='S'?-1:1)*Math.atan(b.c/k);return o};
// painted lettering from straight strokes on a 4 x 6 grid; P maps (along, up) to a point on the plating
const AB={Н:'0006 4046 0343',Е:'0006 0040 0646 0333',В:'0006 0636 3645 4534 0334 3443 4341 4130 0030',И:'0006 0046 4046',Р:'0006 0636 3645 4544 4433 3303',Т:'2026 0646',Ы:'0006 0323 2332 3231 3120 0020 4046',Ш:'0006 2026 4046 0040',Л:'0014 1416 1646 4046',Д:'0040 1016 1646 4046',О:'0006 0646 4640 4000',М:'0006 0623 2346 4640',К:'0006 0346 0340',С:'0006 0646 0040','-':'1333','0':'0006 0646 4640 4000','1':'3036 1536','2':'0646 4643 4303 0300 0040','4':'0603 0343 4640'};
const word=(str,h,m,P)=>{const o=[],u=h/6,t=h*.085;[...str].forEach((c,i)=>{if(c=='А'){[[0,0,2,6],[2,6,4,0],[.7,2,3.3,2]].forEach(q=>line(i,q))}else (AB[c]||'').split(' ').forEach(s=>s&&line(i,[+s[0],+s[1],+s[2],+s[3]]))});
 function line(i,[a,b,c,d]){a+=i*5.6;c+=i*5.6;let x0=a*u,y0=b*u,x1=c*u,y1=d*u;const L=Math.hypot(x1-x0,y1-y0),ex=(x1-x0)/L*t,ey=(y1-y0)/L*t;x0-=ex;y0-=ey;x1+=ex;y1+=ey;const n=Math.ceil(L/u/1.5),f=(k,e)=>P(lerp(x0,x1,k/n)+e*ey,lerp(y0,y1,k/n)-e*ex);for(let k=0;k<n;k++)quad(o,f(k,1),f(k+1,1),f(k+1,-1),f(k,-1))}
 return mesh(o,m)};
const wlen=(s,h)=>(s.length*5.6-1.6)*h/6;
const hullWord=(s,x,y,h,m,out=.09)=>SD.forEach(sd=>{const w=wlen(s,h);word(s,h,m,(u,v)=>{const X=x+sd*(u-w/2);return[X,y+v,sd*(zAt(X,y+v)+out)]})});
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
const rust=M(0x6b4630,{transparent:true,opacity:.22,depthWrite:false}),grime=M(0x2e3230,{transparent:true,opacity:.22,depthWrite:false});
const streaks=F((x0,x1,st,top,lo,o)=>SD.forEach(sd=>range(x0,x1,st,x=>{x+=R()*st*.7;const y=dk(x)-top-R()*.8,L=(y-lo)*(.25+R()*.6);patch(x,x+.1+R()*.22,y-L,y,R()<.6?rust:grime,sd,o)})));
// navy blue plating worn to rust, white cabin, plank work deck, orange and ochre fishing gear
const hullM=paint(0x263748),sup=paint(0xd8d7cd),deck=paint(0x63352b),plank=paint(0x7d6347),low=paint(0x74301f),trim=paint(0xb3b3a8),dkg=paint(0x3f4446),bulM=paint(0xc3c2b7,{side:T.DoubleSide}),orange=paint(0xc0561f),ochre=paint(0xb3812e),green=paint(0x3f5b50),
 white=M(0xd9d9d2),blk0=M(0x1a1c1d),wire=M(0xc6c8c2),seam=M(0x5a4733),gl=mats.glass,dome=M(0xd3d4cf,{flatShading:false}),steel=mats.steel,rustM=paint(0x7a4224),netG=M(0x2f5a49,{flatShading:false}),rope=M(0xbd6a2a),ropeY=M(0xb99a56),fishA=M(0x9fadb3),fishB=M(0x74858e),yel=paint(0xc09a36),float=M(0xc2571f,{flatShading:false});
let sd1=77;const R1=()=>(sd1=sd1*48271%2147483647)/2147483647;
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.x1:b.x0)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const Zc=(r,l,m,x,y,z,p=root,n=12)=>{const o=cy(r,r,l,m,x,0,z,p,n);o.rotation.x=PI/2;o.position.y=y;return o};
const tor=(r,t,m,x,y,z,p=root,n=14,k=5)=>add(memo('t'+[r,t,n,k],()=>new T.TorusGeometry(r,t,k,n)),m,x,y,z,p);
// ---- hull: long low work deck, raised whaleback from x = 1.6
const WL=2.1,DY=3.25,H={draft:WL,brk:.592,xs:y=>-9.8+Math.max(0,WL+.3-y)*.55,xb:y=>y>WL?8.05+(y-WL)*.41:8.05-(WL-y)*.35,yd:s=>s<H.brk?DY+.25*Math.pow(clamp((.35-s)/.35),2):4.65+.85*Math.pow((s-.59)/.41,1.6),
 bw:s=>2.95*(s<.35?lerp(.72,1,Math.sin(s/.35*PI/2)):1-Math.pow((s-.35)/.65,2.3)),bd:s=>3.1*(s<.2?lerp(.9,1,s/.2):s<.45?1:1-Math.pow((s-.45)/.55,2.9)),yk:s=>s<.3?1.25*Math.pow((.3-s)/.3,1.2):0};
const BH=s=>H.yd(s)+(s<H.brk?1.02:.72);
skin(H.yk,()=>WL-.2,low,7,0,1,54,1.8);skin(()=>WL-.2,()=>WL+.22,low,1,0,1,54);skin(()=>WL+.22,H.yd,hullM,4,0,1,54);
deckCap(plank,54);
skin(H.yd,s=>BH(s),hullM,1,.002,1,54);
// inside of the bulwark, a hand below the deck edge and slightly inboard
{const o=[],SV=samp(.004,.985,50),P=(s,k)=>{const y=k?BH(s)-.02:H.yd(s)-.02,q=hp(s,H.yd(s));return[q[0]+(k?.12*s:0),y,Math.max(.02,half(s,y)-.07)]};for(let i=0;i<SV.length-1;i++)[1,-1].forEach(d=>{const f=a=>[a[0],a[1],a[2]*d],a=f(P(SV[i],0)),b=f(P(SV[i+1],0)),c=f(P(SV[i+1],1)),e=f(P(SV[i],1));quad(o,a,b,c,e)});mesh(o,bulM)}
const top=x=>BH(clamp(sOf(x,dk(x)+.7)));
SD.forEach(s=>{
 // cap rail, thin team line under it, stays, rubbing strakes, freeing ports
 fuse(()=>{[[-9.75,1.5],[1.68,9.72]].forEach(([a,b])=>{const P=[];range(a,b,.75,x=>P.push([x,top(x)+.02,s*Math.max(.05,zAt(x,top(x))-.03)]));for(let i=0;i<P.length-1;i++)bar(P[i],P[i+1],.075,white,root,6)})});
 [[-9.7,1.5],[1.75,8.5]].forEach(([a,b])=>patch(a,b,x=>top(x)-.3,x=>top(x)-.17,tm,s,.03,16));
 fuse(()=>{range(-9.2,1.1,.86,x=>{const y=dk(x);bx(.06,.95,.2,bulM,x,y-.02,s*(zAt(x,y)-.16))});range(2.4,7.4,.9,x=>{const y=dk(x);bx(.06,.62,.18,bulM,x,y-.02,s*(zAt(x,y)-.15))})});
 patch(-9.75,8.2,x=>x<1.6?DY-.22:lerp(DY-.22,DY+.35,(x-1.6)/6.6),x=>x<1.6?DY-.08:lerp(DY-.08,DY+.5,(x-1.6)/6.6),rustM,s,.08,26);
 fuse(()=>{[-8.6,-6.7,-4.8,-2.9,-1].forEach(x=>{const y=dk(x);patch(x,x+.62,y+.1,y+.32,blk0,s,.02)});for(let i=0;i<4;i++)[-9.1,6.4].forEach(x=>patch(x,x+.17,WL+.3+i*.22,WL+.37+i*.22,white,s,.025));range(2.05,2.75,.7,x=>{const y=dk(x)-.7;Zc(.17,.1,trim,x,y,s*zAt(x,y),root,12);Zc(.125,.14,gl,x,y,s*zAt(x,y),root,12)})});
 // rust weeping from the freeing ports and hawse
 fuse(()=>{[-8.3,-6.4,-4.5,-2.6,-.7,1.2].forEach(x=>{const y=dk(x)+.1,l=.55+R()*.7;patch(x-.1,x+.08+R()*.16,y-l,y,rust,s,.092,1);patch(x+.12,x+.2,y-l*.6,y,rust,s,.096,1)})});
 // anchor in its hawse
 fuse(()=>{const x=7.55,y=4.15,z=s*zAt(x,y);patch(x-.34,x+.32,y+.02,y+.62,rustM,s,.03,2);bx(.1,.75,.1,steel,x,y-.3,z+s*.09);bx(.62,.13,.14,steel,x,y-.32,z+s*.08);SD.forEach(k=>bx(.1,.3,.12,steel,x+k*.27,y-.28,z+s*.09))});
 // tyre fenders on ropes
 fuse(()=>[-7.6,-3.9,-.2].forEach(x=>{const y=2.95,z=s*(zAt(x,y)+.13);tor(.29,.105,mats.rubber,x,y,z,root,16,7);bar([x,y+.3,z],[x,top(x),s*(zAt(x,top(x))+.02)],.02,ropeY,root,4)}));
 // floats strung along the rail
 fuse(()=>[[-2.7,float],[-2.2,yel],[-1.7,float],[.45,float],[.95,yel],[-6,float],[-5.5,float]].forEach(([x,m])=>{const y=top(x)-.36,z=s*(zAt(x,y)+.2);ball(.2,m,x,y,z);cy(.05,.07,.1,blk0,x,y+.18,z,root,6);bar([x,y+.2,z],[x,top(x),s*zAt(x,top(x))],.015,ropeY,root,4)}));
});
streaks(-9,6.6,.95,.35,WL+.25,.03);
hullWord('МК-0412',5.05,3.86,.56,white,.05);
// stern: bulwark halves, ramp mouth with roller, sill wear
fuse(()=>{SD.forEach(s=>{bx(.09,1.02,1.35,hullM,-9.76,DY+.22,s*2.05);bx(.05,.96,1.3,bulM,-9.68,DY+.22,s*2.02);bx(.14,.09,1.4,white,-9.76,DY+1.2,s*2.05);bx(.13,.13,1.3,tm,-9.79,DY+.92,s*2.05)})});
fuse(()=>{const y=DY+.2;bx(.08,1.35,2.3,dkg,-9.82,y-1.38,0);bx(.12,1.35,.12,rustM,-9.84,y-1.38,1.2);bx(.12,1.35,.12,rustM,-9.84,y-1.38,-1.2);for(let i=0;i<5;i++)bx(.13,.05,2.2,rustM,-9.83,y-1.3+i*.27,0);Zc(.13,2.5,steel,-9.8,y+.05,0);SD.forEach(s=>bx(.34,.4,.12,dkg,-9.74,y-.05,s*1.3))});

// plank seams, break bulkhead, whaleback plating
fuse(()=>{range(-2.7,2.7,.27,z=>bx(11,.02,.022,seam,-4,DY+.004,z))});
{const o=[],P=i=>{const s=lerp(.596,.985,i/16);const q=hp(s,H.yd(s));return[q[0],q[1]+.015,q[2]-.08]};for(let i=0;i<16;i++){const a=P(i),b=P(i+1);a[2]=Math.max(.01,a[2]);b[2]=Math.max(.01,b[2]);quad(o,a,b,[b[0],b[1],-b[2]],[a[0],a[1],-a[2]])}mesh(o,deck)}
bx(.42,1.43,5.75,sup,1.19,DY-.02,0);
// ---- shaft, propeller, rudder
bar([-8.3,.95,0],[-5.5,1.1,0],.12,steel);{const g=N(group(-8.35,.95,0),'propeller');fuse(()=>{tube(.17,.12,.45,mats.brass,-.3,0,0,g);for(let i=0;i<4;i++){const q=group(0,0,0,g);q.rotation.x=i*PI/2;bx(.06,.62,.36,mats.brass,-.05,.08,0,q).rotation.y=.6}},g)}bx(.75,1.9,.12,low,-9.05,.25,0);
bx(12,.35,.16,low,-1,-.02,0);
// ---- cabin: long lower house with a raked wheelhouse on top
const A=blk(-1.5,5,2.05,DY-.05,6.3,sup,.05,.12,.05,[.55,.08]);roof(A,deck,.05,-.12);
const W=blk(.75,4.65,1.82,6.3,8.55,sup,.05,-.3,-.02,[.4,.05]);roof(W,sup,.12,-.22);
const pane=F((b,f,u,y,w,h)=>{hang(b,f,u,y-.05,w+.1,h+.1,trim,.05);hang(b,f,u,y,w,h,gl,.08)});
[-1.05,-.35,.35,1.05].forEach(z=>pane(W,'F',z,7.25,.58,.86));SD.forEach(s=>{const q=wallAt(W,1,s,7.68);bx(.07,.96,.5,trim,0,-.48,0,q);bx(.1,.86,.4,gl,0,-.43,0,q)});
['S','P'].forEach((f,k)=>{const s=k?-1:1;[3.75,2.95].forEach(x=>pane(W,f,x,7.25,.62,.86));fuse(()=>{hang(W,f,1.45,6.38,.72,1.85,trim,.05);hang(W,f,1.45,6.44,.62,1.72,green,.08);hang(W,f,1.45,7.45,.36,.5,gl,.11);hang(W,f,1.68,7.1,.05,.14,steel,.14)});
 fuse(()=>{[-.7,.35,1.4].forEach(x=>{const y=5.35,z=s*(A.Z(y)+.02);Zc(.23,.07,trim,x,y,z,root,14);Zc(.165,.11,gl,x,y,z,root,14)});[2.6,3.6].forEach(x=>{hang(A,f,x,5.2,.62,.5,trim,.05);hang(A,f,x,5.25,.52,.4,gl,.08)})});
 // lifebuoys, side lamps in their boxes, handrail
 {const o=tor(.27,.075,float,.4,7.45,s*(W.Z(7.45)+.06));for(let i=0;i<4;i++){const a=i*PI/2+.78;bx(.13,.13,.17,white,.4+Math.cos(a)*.27,7.45+Math.sin(a)*.27-.065,s*(W.Z(7.45)+.06))}o.position.x=.4}
 fuse(()=>{bx(.5,.34,.05,blk0,4.2,8.7,s*1.86);bx(.3,.2,.16,s>0?M(0x2b7a4a):mats.red,4.2,8.72,s*1.98);bar([1,7.2-.35,s*(W.Z(7)+.09)],[4.3,7.2-.35,s*(W.Z(7)+.09)],.02,wire,root,5);range(1.1,4.2,1,x=>bx(.03,.03,.12,wire,x,6.83,s*(W.Z(7)+.05)))});
 rail([[.6,6.36,s*2.08],[-1.4,6.36,s*2.08],...(s>0?[[-1.45,6.36,s*.75]]:[[-1.45,6.36,s*.2]])],.95,wire,.75,.026);
 rail([[4.95,6.36,s*1.7],[2.9,6.36,s*2.12],[.6,6.36,s*2.08]],.5,wire,1.1,.022)});
[-1.1,0,1.1].forEach(z=>pane(A,'F',z,5.2,.6,.52));
fuse(()=>{const f='A';hang(A,f,.95,DY+.1,.8,1.9,trim,.05);hang(A,f,.95,DY+.17,.68,1.76,green,.08);hang(A,f,.95,DY+1.2,.36,.4,gl,.11);[-1.2,-.4].forEach(z=>{const q=group(-1.47,5.1,z);q.rotation.y=PI/2;Zc(.2,.08,trim,0,0,0,q,12);Zc(.14,.14,gl,0,0,0,q,12)});SD.forEach(d=>bar([-1.56,DY,-1.72+d*.2],[-1.56,7.1,-1.72+d*.2],.024,wire));for(let i=0;i<10;i++)bar([-1.56,DY+.3+i*.33,-1.92],[-1.56,DY+.3+i*.33,-1.52],.017,wire)});
pane(W,'A',-.9,7.3,.6,.6);pane(W,'A',.9,7.3,.6,.6);
// roof: team panel, tripod mast, radar, search light, horn, dome
bx(1.5,.05,.7,tm,2.2,8.66,1.15);bx(1.5,.05,.7,tm,2.2,8.66,-1.15);
fuse(()=>{bar([1.7,8.6,0],[1.55,12.6,0],.09,sup,root,10);SD.forEach(s=>bar([.95,8.6,s*.8],[1.6,11.2,0],.05,sup,root,6));bar([1.6,11.4,-1.1],[1.6,11.4,1.1],.035,sup,root,6);bx(.75,.06,.6,trim,2,10.1,0);bx(.6,.05,.5,trim,1.75,11.75,0);bar([1.65,10.05,0],[2.3,10.05,0],.04,sup);SD.forEach(s=>{bar([1.6,11.4,s*1],[1.6,12.7,s*1],.016,dkg);bar([1.6,11.4,s*.5],[1.6,11.9,s*.5],.02,dkg);bx(.14,.18,.14,mats.lamp,1.6,11.18,s*.7);bar([3.9,8.6,s*1.5],[3.75,10.9,s*1.62],.016,dkg)});cy(.07,.07,.16,mats.lamp,1.55,12.55,0,root,8)});
{const g=N(group(2.15,10.32,0),'radar');fuse(()=>{cy(.14,.17,.2,trim,0,-.2,0,g,12);bx(.15,.14,1.9,white,0,0,0,g);bx(.03,.07,1.7,orange,.085,.035,0,g)},g);g.rotation.y=.35}
fuse(()=>{cy(.17,.2,.2,trim,3.9,8.64,-.7,root,12);ball(.27,dome,3.9,8.98,-.7);cy(.06,.08,.3,trim,3.95,8.63,.6,root,8);const g=tube(.17,.13,.24,trim,3.88,9.05,.6);tube(.14,.14,.02,mats.lamp,4.12,9.05,.6);tube(.1,.03,.42,mats.brass,4.05,8.78,0);bx(.12,.12,.12,trim,4.05,8.64,0);cy(.12,.14,.3,trim,.98,8.64,-1.1,root,10);cy(.2,.2,.1,trim,.98,8.92,-1.1,root,10)});
// funnel, raft canister, vents on the after house top
{const FN=blk(-1.1,.1,.42,6.33,8.2,sup,.1,.1,.03,.12,group(0,0,-1.1));fuse(()=>{bx(1.12,.34,.86,orange,-.5,7.35,0,FN.p);bx(1.13,.1,.87,tm,-.5,7.47,0,FN.p);bx(1.08,.24,.8,blk0,-.5,8.05,0,FN.p);bar([-.35,8.2,0],[-.62,8.85,0],.1,blk0,FN.p,10);bar([-.75,8.2,.15],[-.85,8.6,.15],.045,dkg,FN.p,8);for(let i=0;i<4;i++)bx(.6,.05,.9,dkg,-.5,6.6+i*.13,0,FN.p)},FN.p)}
fuse(()=>{tube(.27,.27,1.1,white,-1.05,6.75,1.25,root,14);[-.8,-.2].forEach(x=>{tube(.285,.285,.05,dkg,x-.02,6.75,1.25,root,14);bx(.07,.24,.6,steel,x,6.36,1.25)});cy(.09,.09,.5,sup,.42,6.33,.2,root,8);cy(.19,.17,.14,sup,.42,6.8,.2,root,10)});
// ---- foredeck: windlass, chain, bitts, vents, rails, jackstaff
fuse(()=>{const x=6.5,y=dk(x);bx(.6,.14,1.7,dkg,x,y,0);Zc(.24,.8,green,x,y+.42,0,root,14);SD.forEach(s=>{Zc(.32,.05,green,x,y+.42,s*.42,root,14);Zc(.16,.3,steel,x,y+.42,s*.72,root,12);bx(.36,.5,.08,green,x,y+.08,s*.56)});for(let i=0;i<7;i++){const u=x+.35+i*.17;bx(.14,.05,i%2?.1:.05,dkg,u,dk(u)+.02,.2)}});
SD.forEach(s=>fuse(()=>{[[5.7,1.5],[7.6,.55]].forEach(([x,z])=>{const y=dk(x);bx(.6,.06,.24,dkg,x,y,s*z);for(const d of[-.17,.17]){cy(.07,.08,.34,steel,x+d,y+.03,s*z,root,8);cy(.1,.1,.04,steel,x+d,y+.35,s*z,root,8)}});const x=5.55,y=dk(x);cy(.08,.08,.5,sup,x,y,s*.75,root,8);cy(.16,.14,.12,sup,x,y+.46,s*.75,root,10)}));
SD.forEach(s=>{const P=[];range(5.4,9.1,.75,x=>P.push([x,top(x),s*Math.max(.04,zAt(x,top(x))-.04)]));rail(P,.42,wire,.75,.024)});
fuse(()=>{const x=9.05,y=top(8.9);bar([x,y-.1,0],[x+.1,y+1.5,0],.03,white);for(let i=0;i<4;i++)tor(.2-.01*i,.03,ropeY,4.6+.95,dk(5.5)+.05+i*.045,0).rotation.x=PI/2});
// ---- work deck: trawl winch, fish hatch, crates, spare net
{const g=N(group(-2.45,DY+.62,0),'winch');fuse(()=>{SD.forEach(s=>{Zc(.36,.7,steel,0,0,s*.55,g,16);for(let i=0;i<7;i++){const t=tor(.37,.035,i%3?steel:rustM,0,0,s*(.26+i*.1),g,14,4)}[.17,.94].forEach(z=>Zc(.52,.06,green,0,0,s*z,g,18));bx(.62,.72,.1,green,0,-.64,s*1.06,g);Zc(.15,.34,steel,0,0,s*1.26,g,10)});bx(.9,.1,2.3,dkg,0,-.64,0,g);bx(.4,.5,.4,green,.52,-.6,0,g)},g)}
fuse(()=>{bx(1.35,.34,1.5,sup,-4.15,DY-.02,0);bx(1.45,.1,1.6,green,-4.15,DY+.3,0);SD.forEach(s=>bx(.3,.06,.08,steel,-4.15,DY+.4,s*.5));[-.45,.45].forEach(x=>bx(.05,.04,1.6,dkg,-4.15+x,DY+.4,0))});
const crate=(x,z,n,m,ry)=>{const g=group(x,DY,z);g.rotation.y=ry;fuse(()=>{for(let k=0;k<n;k++){const y=k*.3;bx(.78,.05,.52,m,0,y,0,g);SD.forEach(d=>{bx(.78,.27,.035,m,0,y,d*.25,g);bx(.035,.27,.5,m,d*.37,y,0,g)})}for(let i=0;i<11;i++){const f=add(memo('f',()=>new T.SphereGeometry(1,6,4)),R1()<.6?fishA:fishB,(R1()-.5)*.5,n*.3-.05+R1()*.04,(R1()-.5)*.32,g);f.scale.set(.17,.045,.065);f.rotation.y=R1()*6}},g)};
crate(-3.4,1.75,2,yel,.05);crate(-4.3,1.8,1,orange,-.1);crate(-3.5,-1.85,1,orange,.1);crate(-4.4,-1.8,2,yel,0);crate(-5.2,-1.85,1,yel,.06);
fuse(()=>{[[-1.95,1.95,.24,float],[-2.3,2.25,.2,yel],[-1.85,-2.3,.2,float]].forEach(([x,z,r,m])=>ball(r,m,x,DY+r-.02,z));for(let i=0;i<5;i++){const t=tor(.34-.02*(i%2),.045,ropeY,-5.35,DY+.05+i*.07,1.95);t.rotation.x=PI/2}});
// ---- orange net drum
{const g=N(group(-6.55,DY+.95,0),'netdrum');fuse(()=>{Zc(.52,2.5,netG,0,0,0,g,16);for(let i=0;i<10;i++){const t=tor(.53+R1()*.05,.085,i%4==1?rope:netG,0,0,-1.12+i*.25,g,16,5);t.rotation.y=(R1()-.5)*.08}SD.forEach(s=>{Zc(.86,.07,orange,0,0,s*1.32,g,22);Zc(.3,.1,ochre,0,0,s*1.36,g,14);for(let i=0;i<6;i++){const q=group(0,0,s*1.38,g);q.rotation.z=i*PI/3;bx(.07,.8,.05,orange,0,.03,0,q)}Zc(.09,.5,steel,0,0,s*1.55,g,10);frustum([[-.42,s*1.6-.08],[.42,s*1.6-.08],[.42,s*1.6+.08],[-.42,s*1.6+.08]],[[-.14,s*1.6-.08],[.14,s*1.6-.08],[.14,s*1.6+.08],[-.14,s*1.6+.08]],-.96,.16,orange,g)});bx(.45,.45,.3,green,.05,-.5,1.86,g);
  for(let i=0;i<9;i++){const a=R1()*4-.4;ball(.1,i%3?float:yel,Math.cos(a)*.62,Math.sin(a)*.62,-1+i*.25,g)}},g)}
// ---- portal gantry over the ramp with a second light goalpost forward of the drum
const GX=-8.75,GY=8.35;{const g=N(group(0,0,0),'gantry');fuse(()=>{SD.forEach(s=>{bx(.34,GY-DY,.34,ochre,GX,DY-.02,s*2.35,g);bx(.6,.08,.6,steel,GX,DY,s*2.35,g);bar([-7.1,DY,s*2.35],[GX,7.1,s*2.35],.1,ochre,g,8);bx(.4,.07,.4,steel,-7.1,DY,s*2.35,g);bar([GX,GY-1.1,s*2.3],[GX,GY,s*1.3],.09,ochre,g,6);[4.6,5.9,7.2].forEach(y=>bx(.36,.1,.36,rustM,GX,y,s*2.35,g));
  for(let i=0;i<9;i++)bar([GX+.18,DY+.5+i*.42,s*2.35-.12],[GX+.3,DY+.5+i*.42,s*2.35],.018,steel,g,4);
  // hanging blocks and warps to the winch
  bar([GX,GY+.1,s*1.7],[GX,GY-.35,s*1.7],.03,steel,g);Zc(.2,.1,steel,GX,GY-.5,s*1.7,g,14);bx(.12,.5,.16,orange,GX,GY-.72,s*1.7,g);bar([GX+.1,GY-.32,s*1.7],[-2.45,DY+1.15,s*.55],.02,blk0,g,4);bar([GX,GY-.6,s*1.7],[GX-.75,DY+1,s*2.75],.02,blk0,g,4);
  bar([GX,GY+.35,s*1.2],[1.6,11.35,s*.05],.02,blk0,g,4);bx(.16,.24,.34,mats.lamp,GX+.24,GY-.05,s*1,g);
  bx(.2,2.6,.2,sup,-5.1,DY,s*2.5,g)});
  bx(.42,.42,5.1,ochre,GX,GY,0,g);bx(.44,.05,2.6,tm,GX,GY+.4,0,g);[-1.35,1.35].forEach(z=>bx(.45,.46,.09,rustM,GX,GY-.02,z,g));bx(.2,.2,5.2,sup,-5.1,DY+2.6,0,g);bar([GX,GY+.4,0],[GX,GY+1.35,0],.04,ochre,g,6);cy(.08,.08,.16,orange,GX,GY+1.3,0,g,10);bx(.16,.2,.3,mats.lamp,-5.22,DY+2.42,1,g);bx(.16,.2,.3,mats.lamp,-5.22,DY+2.42,-1,g)},g);
 // oval trawl doors hung outboard on the quarters
 SD.forEach(s=>{const q=group(GX-.05,DY+.62,s*(zAt(-8.8,DY)+.16),g);q.rotation.x=s*.04;fuse(()=>{const S=new T.Shape();S.absellipse(0,0,.98,.62,0,PI*2);const k=new T.ExtrudeGeometry(S,{depth:.1,bevelEnabled:false,curveSegments:10});k.translate(0,0,-.05);add(k,rustM,0,0,0,q);[-.3,.3].forEach(y=>bx(1.6,.07,.16,dkg,0,y-.03,0,q));bx(.07,1.1,.16,dkg,.1,-.55,0,q);bx(.4,.06,.2,steel,-.1,-.03,s*.05,q);bar([0,.5,0],[0,.75,-s*.3],.04,steel,q)},q)})}
// ---- the full cod-end, hung from the gantry
{const net=N(group(GX,GY-.1,0),'net'),pf=[[.07,-.1],[.13,-.55],[.36,-.95],[.66,-1.45],[.82,-2.1],[.86,-2.8],[.78,-3.4],[.52,-3.85],[.12,-4.05]],NN=12,rad=(k,a)=>pf[k][0]*(1+.05*Math.sin(a*3+k)),pt=(k,a,f=1)=>[f*rad(k,a)*Math.cos(a),pf[k][1],f*rad(k,a)*Math.sin(a)];
 fuse(()=>{bar([0,.15,0],[0,-.2,0],.045,blk0,net);const o=[];for(let k=0;k<8;k++)for(let i=0;i<NN;i++){const a=i/NN*2*PI,b=(i+1)/NN*2*PI;quad(o,pt(k+1,a,.94),pt(k,a,.94),pt(k,b,.94),pt(k+1,b,.94))}mesh(o,fishB,net);
  for(let i=0;i<NN;i++)for(const d of[1,-1])for(let k=0;k<8;k++)bar(pt(k,(i+d*k*.5)/NN*2*PI),pt(k+1,(i+d*(k+1)*.5)/NN*2*PI),.021,i%4?netG:rope,net,3);
  for(let i=0;i<110;i++){const t=2+R1()*4.9,k=Math.floor(t),f=t-k,a=i*2.399,r=lerp(pf[k][0],pf[k+1][0],f)*.94,m=add(memo('f',()=>0),i%3?fishA:fishB,r*Math.cos(a),lerp(pf[k][1],pf[k+1][1],f),r*Math.sin(a),net);m.scale.set(.2,.055,.08);m.rotation.order='YXZ';m.rotation.set(PI/2,-a+PI/2,R1()*2.4-1.2)}
  [2,4,6].forEach(k=>{const t=tor(+(pf[k][0]*1.03).toFixed(2),.035,rope,0,pf[k][1],0,net,20,5);t.rotation.x=PI/2})},net)}
}});
