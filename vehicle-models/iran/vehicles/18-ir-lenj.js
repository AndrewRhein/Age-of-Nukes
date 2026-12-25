// Lenj, the wooden dhow of the Persian Gulf, fishing with nets and dome traps. 1 unit = 1 m: 21 m long, 6.1 m beam, 1.8 m draft.
// Oiled brown planking over a pale tallowed bottom, long raked stem with a painted post, high carved stern with a turquoise cabin, short raked mast with a furled lateen yard.
registerVehicle({ id:'ir-lenj', nation:'Iran', name:'Lenj', role:'Wooden Persian Gulf dhow that hauls in fish with nets and traps', naval:true, draft:1.8,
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
const rail=F((P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;{const X=lerp(a[0],b[0],t),Y=lerp(a[1],b[1],t),Z=lerp(a[2],b[2],t);bar([X,Y,Z],[X,Y+h,Z],r,m,root,3)}}}});
// superstructure block with sloped walls, and things hung on its walls
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const[n,r]=Array.isArray(ch)?ch:[ch,ch],o=(e,f,g)=>n?[[e,-g+r],[e+r*.85,-g],[f-n*.85,-g],[f,-g+n],[f,g-n],[f-n*.85,g],[e+r*.85,g],[e,g-r]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch:n,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.3)=>{if(w>=.8&&h>.5)(b.used=b.used||[]).push([f,u-w/2,u+w/2,y,y+h]);const c=y+h/2,k=b.y1-b.y0,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c,u),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else o.rotation.x=(f=='S'?-1:1)*Math.atan(b.c/k);return o};
// Persian lettering from joined outlines [width, [[outline, hole...]...]], 100 units high; cut into small triangles so it can follow the plating
const faTri=([w,G],h)=>{const k=h/100,o=[],cut=(a,b,c,n)=>{const q=[[a,b,c],[b,c,a],[c,a,b]].sort((x,y)=>Math.hypot(y[0][0]-y[1][0],y[0][1]-y[1][1])-Math.hypot(x[0][0]-x[1][0],x[0][1]-x[1][1]))[0];if(!n||Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1])<.9)return o.push([a,b,c]);const m=[(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2];cut(q[0],m,q[2],n-1);cut(m,q[1],q[2],n-1)};
 G.forEach(c=>{const v=p=>Array.from({length:p.length/2},(_,i)=>new T.Vector2((p[2*i]-w/2)*k,p[2*i+1]*k)),sh=new T.Shape(v(c[0]));c.slice(1).forEach(q=>sh.holes.push(new T.Path(v(q))));const g=new T.ShapeGeometry(sh),p=g.attributes.position,I=g.index.array,P=i=>[p.getX(I[i]),p.getY(I[i])];for(let i=0;i<I.length;i+=3)cut(P(i),P(i+1),P(i+2),6)});return o};
const faOn=(W,h,m,P,p=root)=>{const o=[];faTri(W,h).forEach(t=>t.forEach(q=>o.push(...P(q[0],q[1]))));return mesh(o,m,p)};
const hullFa=(W,x,y,h,m,out=.05)=>SD.forEach(sd=>faOn(W,h,m,(u,v)=>{const X=x+sd*u;return[X,y+v,sd*(zAt(X,y+v)+out)]}));
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
const rust=M(0x6b4630,{transparent:true,opacity:.22,depthWrite:false}),grime=M(0x2e3230,{transparent:true,opacity:.22,depthWrite:false});
const streaks=F((x0,x1,st,top,lo,o)=>SD.forEach(sd=>range(x0,x1,st,x=>{x+=R()*st*.7;const y=dk(x)-top-R()*.8,L=(y-lo)*(.25+R()*.6);patch(x,x+.1+R()*.22,y-L,y,R()<.6?rust:grime,sd,o)})));
const NUM=[183,[[[31,32,38,56,42,63,60,63,53,49,42,16,39,0,22,0,19,16,8,49,1,63,20,63]],[[88,41,91,20,91,0,74,0,74,18,69,47,62,63,80,63,83,56,87,52,94,51,99,52,102,56,103,63,121,63,119,52,111,42,99,39]],[[149,52,150,58,154,62,172,65,176,64,176,54,169,56,162,53,163,49,174,48,179,49,179,36,166,35,157,36,150,39,152,19,152,0,135,0,135,18,130,47,123,63,141,63,146,53]]]];
// oiled timber, turquoise and cream paintwork, tallow-white bottom, green and blue nets
const hullM=paint(0x7b4b29),hullD=paint(0x63391f),teal=paint(0x2b8286),teal2=paint(0x1f6468),sup=paint(0x2f8a8c),cream=paint(0xdacfae),deck=paint(0x8a6c47),low=paint(0xc3bba4),red=paint(0x8f3524),saff=paint(0xc08c30),trim=paint(0xb3a98c),dkg=paint(0x3f4446),bulM=paint(0x8c6a42,{side:T.DoubleSide}),wood=paint(0x5f3a20),pole=paint(0x7a5836),orange=paint(0xb85c28),
 white=M(0xe2e0d4),blk0=M(0x1a1c1d),wire=M(0x9b958a),seam=M(0x4d2c18),seamD=M(0x54391f),gl=mats.glass,steel=mats.steel,rustM=paint(0x6f4329),netG=M(0x35624c,{flatShading:false}),netD=M(0x27493a,{flatShading:false}),netB=M(0x2f5f78,{flatShading:false}),ropeY=M(0xb99a56),fishA=M(0x9fadb3),fishB=M(0x74858e),drum=paint(0x2c5f86),float=M(0xd9d4c2,{flatShading:false}),buoyO=M(0xb95a24,{flatShading:false}),sail=paint(0xc9b88f,{flatShading:false}),canvas=paint(0xb9a67d,{side:T.DoubleSide});
let sd1=77;const R1=()=>(sd1=sd1*48271%2147483647)/2147483647;
const Zc=(r,l,m,x,y,z,p=root,n=12)=>{const o=cy(r,r,l,m,x,0,z,p,n);o.rotation.x=PI/2;o.position.y=y;return o};
const tor=(r,t,m,x,y,z,p=root,n=14,k=5)=>add(memo('t'+[r,t,n,k],()=>new T.TorusGeometry(r,t,k,n)),m,x,y,z,p);
// ---- hull: long straight raked stem, broad raked transom, low waist between a high bow and a higher stern
const WL=1.8,DY=2.7,H={draft:WL,xs:y=>y>WL?-8.8-(y-WL)*.30:-8.8+(WL-y)*.75,xb:y=>y>WL?6.7+(y-WL)*1.18:6.7-(WL-y)*1.3,yd:s=>DY+.60*Math.pow(clamp((.42-s)/.42),1.7)+1.62*Math.pow(clamp((s-.40)/.60),2.2),
 bw:s=>2.8*(s<.34?lerp(.50,1,Math.sin(s/.34*PI/2)):s<.48?1:1-Math.pow((s-.48)/.52,1.75)),bd:s=>3.05*(s<.26?lerp(.80,1,Math.sin(s/.26*PI/2)):s<.52?1:1-Math.pow((s-.52)/.48,2.25)),yk:s=>s<.3?1.0*Math.pow((.3-s)/.3,1.3):0};
const sm=t=>{t=clamp(t);return t*t*(3-2*t)},BH=s=>H.yd(s)+lerp(1.42,.62,sm((s-.285)/.055))+.28*clamp((s-.6)/.4),bot=()=>WL-.02,lt=()=>WL+.36;
skin(H.yk,bot,low,8,0,1,60,1.8);skin(bot,lt,low,1,0,1,60);skin(lt,s=>lt()+.10,red,1,0,1,60);skin(s=>lt()+.10,s=>H.yd(s)-.30,hullM,5,0,1,60);skin(s=>H.yd(s)-.30,s=>H.yd(s)-.04,teal,1,0,1,60);skin(s=>H.yd(s)-.04,H.yd,hullM,1,0,1,60);deckCap(deck,60);skin(H.yd,BH,hullM,3,.002,1,90);
{const o=[],SV=samp(.004,.985,90),P=(s,k)=>{const y=k?BH(s)-.02:H.yd(s)-.02;return[lerp(H.xs(y),H.xb(y),s),y,Math.max(.02,half(s,y)-.08)]};for(let i=0;i<SV.length-1;i++)[1,-1].forEach(d=>{const f=a=>[a[0],a[1],a[2]*d];quad(o,f(P(SV[i],0)),f(P(SV[i+1],0)),f(P(SV[i+1],1)),f(P(SV[i],1)))});mesh(o,bulM)}
const top=x=>{let y=dk(x)+.6;for(let i=0;i<8;i++)y=BH(clamp(sOf(x,y)));return y},in1=(x,d)=>zAt(x,dk(x))-d;
SD.forEach(s=>{
 // cap rail over the whole sheer, carved up at the poop; rubbing strakes; cream line and slim team line
 fuse(()=>{const P=[];for(let i=0;i<=70;i++){const q=i/70*.995,y=BH(q);P.push([lerp(H.xs(y),H.xb(y),q),y+.02,s*Math.max(.05,half(q,y)-.03)])}for(let i=0;i<P.length-1;i++)bar(P[i],P[i+1],.085,wood,root,6)});
 patch(-8.9,8.2,x=>dk(x)-.38,x=>dk(x)-.29,cream,s,.05,34);patch(-8.9,8.4,x=>dk(x)-.05,x=>dk(x)+.05,wood,s,.08,34);patch(-8.7,5.6,x=>lerp(WL+.3,dk(x)-.38,.42),x=>lerp(WL+.3,dk(x)-.38,.42)+.09,wood,s,.07,24);
 patch(-3.2,5.8,x=>dk(x)+.22,x=>dk(x)+.33,tm,s,.025,24);patch(-9.1,-4.0,x=>dk(x)+.98,x=>dk(x)+1.10,tm,s,.03,12);
 fuse(()=>{[.2,.7,.88].forEach(t=>patch(-8.6,6.2,x=>lerp(WL+.3,dk(x)-.38,t),x=>lerp(WL+.3,dk(x)-.38,t)+.018,seam,s,.022,20));[.45,.8].forEach(t=>patch(-9,-4,x=>dk(x)+.1+t*.8,x=>dk(x)+.118+t*.8,seam,s,.022,8))});
 // ends of the deck beams standing through the planking, ribs inside, scuppers
 fuse(()=>range(-8.2,6.2,1.2,x=>{const y=dk(x)-.52,z=zAt(x,y);bx(.17,.15,.26,wood,x,y-.08,s*(z+.05))}));
 fuse(()=>{range(-2.8,8.2,.74,x=>{const y=dk(x);bx(.09,.56,.13,wood,x,y-.02,s*(zAt(x,y+.2)-.13))});[-2.4,-.6,1.2,3].forEach(x=>{const y=dk(x);patch(x,x+.42,y+.07,y+.15,blk0,s,.02)})});
 // poop side: turquoise panel framed in cream with paired arches and a star, painted eye-line along the bow
 patch(-8.85,-4.55,x=>dk(x)+.16,x=>dk(x)+.88,teal,s,.035,10);fuse(()=>{[.14,.86].forEach(q=>patch(-8.9,-4.5,x=>dk(x)+q,x=>dk(x)+q+.055,cream,s,.055,10));for(const x of[-8.85,-7.8,-6.75,-5.7,-4.6])patch(x,x+.06,x=>dk(x)+.16,x=>dk(x)+.88,cream,s,.055)});
 fuse(()=>{for(let i=0;i<4;i++){const c=-8.3+i*1.05,y=dk(c)+.50,n=8,pt=[];for(let k=0;k<n*2;k++){const a=k*PI/n,r=k%2?.18:.29;pt.push([Math.cos(a)*r,Math.sin(a)*r])}const o=[];pt.forEach((p,k)=>{const q=pt[(k+1)%pt.length],f=(u,v)=>[c+u*s,y+v,s*(zAt(c+u*s,y+v)+.06)];o.push(...f(0,0),...f(...p),...f(...q))});mesh(o,i%2?cream:saff)}});
 // tyre fenders and rope, floats
 fuse(()=>[-6.6,-2.2,.9,3.9].forEach(x=>{const y=dk(x)-.62,z=s*(zAt(x,y)+.15);tor(.29,.10,mats.rubber,x,y,z,root,16,7);bar([x,y+.29,z],[x,top(x),s*(zAt(x,top(x))+.03)],.018,ropeY,root,4)}));
 fuse(()=>[[-1.4,buoyO],[-1.0,float],[2.0,buoyO],[2.4,float]].forEach(([x,m])=>{const y=top(x)-.20,z=s*(zAt(x,y)+.17);ball(.16,m,x,y,z);bar([x,y+.14,z],[x,top(x)+.02,s*zAt(x,top(x))],.013,ropeY,root,4)}));
});
streaks(-8,5,1.2,.5,WL+.35,.03);SD.forEach(s=>faOn(NUM,.50,cream,(u,v)=>{const x=6.7+s*u,y=dk(x)+.15+v;return[x,y,s*(zAt(x,y)+.035)]}));
fuse(()=>range(-2.7,2.7,.27,z=>{const o=[];range(-3.2,7.2,2.6,x=>{if(Math.abs(z)<in1(x,.1))o.push(x)});for(let i=0;i<o.length-1;i++)bar([o[i],dk(o[i])+.008,z],[o[i+1],dk(o[i+1])+.008,z],.012,seamD,root,4)}));
// stem post: heavy squared timber up the whole bow, painted bands and a carved head
{const P=y=>[H.xb(y)+.02,y,0],yt=BH(1);fuse(()=>{bar(P(.15),P(yt+.05),.15,wood,root,8);bar([H.xb(yt)-.02,yt,0],[H.xb(yt)+.95,yt+.86,0],.15,wood,root,8);const D=[.74,.67],q=(t)=>[H.xb(yt)+D[0]*t,yt+D[1]*t,0];[[.22,.34,cream,.18],[.36,.62,teal,.19],[.64,.76,cream,.18],[.78,.94,red,.19],[.96,1.06,cream,.18]].forEach(([a,b,m,r])=>bar(q(a),q(b),r,m,root,10));const e=q(1.24);ball(.21,saff,e[0],e[1],0);ball(.10,cream,e[0]+.14,e[1]+.13,0)});bx(10.6,.26,.2,wood,-1.6,-.03,0)}
bar([-7.6,.8,0],[-5,.95,0],.09,steel);{const g=N(group(-7.7,.8,0),'propeller');fuse(()=>{tube(.13,.09,.36,mats.brass,-.22,0,0,g);for(let i=0;i<4;i++){const q=group(0,0,0,g);q.rotation.x=i*PI/2;bx(.05,.5,.3,mats.brass,-.04,.06,0,q).rotation.y=.6}},g)}
fuse(()=>{const o=bx(.7,2.4,.12,wood,-8.95,.1,0);bar([-9.25,2.4,0],[-9.55,4.0,0],.07,wood,root,6)});
// ---- the carved stern: raked transom board with three arched windows, rosettes and a scrolled crown
const shp=(p,d)=>memo('sh'+d+p.map(q=>q.map(v=>v.toFixed(3))),()=>{const g=new T.ExtrudeGeometry(new T.Shape(p.map(q=>new T.Vector2(q[0],q[1]))),{depth:d,bevelEnabled:false});g.rotateY(-PI/2);return g});
const arch=(w,h,n=5)=>{const p=[[-w/2,0],[w/2,0],[w/2,h*.55]];for(let i=1;i<n;i++){const t=i/n;p.push([w/2*Math.cos(t*PI/2)**.8,h*(.55+.45*Math.sin(t*PI/2)**1.15)])}p.push([0,h]);for(let i=n-1;i>0;i--){const t=i/n;p.push([-w/2*Math.cos(t*PI/2)**.8,h*(.55+.45*Math.sin(t*PI/2)**1.15)])}p.push([-w/2,h*.55]);return p};
const star=(r,n=8,q=.62,y=0,x=0)=>Array.from({length:n*2},(_,i)=>{const a=i*PI/n+PI/n/2;return[x+Math.cos(a)*r*(i%2?q:1),y+Math.sin(a)*r*(i%2?q:1)]});
const boteh=(r,k=1)=>{const p=[];for(let i=0;i<=12;i++){const a=PI*1.06+i/12*PI*1.02;p.push([Math.cos(a)*r*.62,Math.sin(a)*r*.62-r*.35])}p.push([r*.60,r*.12],[r*.40,r*.52],[r*.52,r*.86],[r*.80,r*.80],[r*.56,r*1.10],[r*.12,r*1.0],[-r*.18,r*.62],[-r*.50,r*.10]);return k>0?p:p.map(([x,y])=>[-x,y]).reverse()};
{const Y0=2.36,g=group(H.xs(Y0),Y0,0);g.rotation.z=Math.atan(.30);const hw=v=>half(0,Y0+v*.958),V1=(BH(0)-Y0)/.958,D=(p,y,z,m,k=0,d=.05)=>add(shp(p,d),m,-.03-k*.045,y,z,g);
 const board=(a,b,ins,m,k)=>{const p=[];for(let i=0;i<=6;i++)p.push([hw(lerp(a,b,i/6))-ins,lerp(a,b,i/6)]);D([...p,...p.slice().reverse().map(([z,y])=>[-z,y])],0,0,m,k,.045)};
 board(.02,V1-.02,.02,hullD,-.4);board(.30,1.42,.16,teal,.4);board(1.52,V1-.10,.14,teal2,.4);
 fuse(()=>{for(const y of[.20,1.42,V1-.10])bx(.10,.10,2*hw(y)-.16,cream,-.09,y,0,g);SD.forEach(s=>{const a=[-.08,.24,s*(hw(.24)-.12)],b=[-.08,V1-.06,s*(hw(V1)-.12)];bar(a,b,.06,cream,g,6)})},g);
 fuse(()=>{[-1,0,1].forEach(i=>{D(arch(.66,.98),.36,i*.98,cream,1);D(arch(.50,.82),.42,i*.98,wood,1.6);D(arch(.40,.70),.47,i*.98,gl,2.2);SD.forEach(q=>bx(.03,.58,.03,cream,-.21,.47,i*.98+q*.07,g));[.62,.84].forEach(q=>bx(.03,.03,.38,cream,-.21,q,i*.98,g))});
  [-1.62,-.49,.49,1.62].forEach(z=>{if(Math.abs(z)<hw(.9)-.2){D(star(.17),.86,z,saff,1);D(star(.09),.86,z,cream,1.6)}});},g);
 const ym=(1.52+V1)/2+.01;fuse(()=>{D(star(.30,8,.70),ym,0,cream,1);D(star(.20,8,.70),ym,0,red,1.7);D(star(.09,8,.70),ym,0,saff,2.4);SD.forEach(s=>{[.62,1.12,1.62].forEach((z,i)=>{D(boteh(.24,s),ym-.02,s*z,i%2?saff:cream,1);D(boteh(.12,s),ym-.06,s*z,i%2?red:teal,1.7)})})},g);
 // scrolled crown over the rail
 fuse(()=>{const w=hw(V1),p=[[-w-.10,0]];for(let i=0;i<=24;i++){const z=-1+i/12;p.push([z*(w+.10),.16+.42*Math.pow(Math.cos(z*PI/2),1.4)+.07*Math.cos(z*PI*6)])}p.push([w+.10,0]);D(p.reverse(),V1,0,wood,-1,.12);D(p.map(([z,y])=>[z*.93,.05+y*.72]),V1,0,cream,.6,.03);D(p.map(([z,y])=>[z*.88,.09+y*.56]),V1,0,teal,1.1,.03);D(star(.13),V1+.28,0,saff,1.8);SD.forEach(s=>{D(boteh(.13,s),V1+.22,s*.42,cream,1.8);D(boteh(.10,s),V1+.18,s*.86,cream,1.8);const o=ball(.13,saff,-.02,V1+.20,s*(w+.06),g)})},g);
 bx(.05,.10,2*hw(.10)-.5,tm,-.10,.06,0,g)}
// quarter galleries: small painted closets hung out over both quarters
SD.forEach(s=>{const x=-8.55,y=3.55,z=s*(zAt(x,4)+.30);fuse(()=>{const b=blk(x-.52,x+.52,.34,y,y+1.35,teal,.06,.06,.0,.08,group(0,0,z));loft([[x-.5,y-.42,y+.02,.10],[x,y-.55,y+.04,.30],[x+.5,y-.42,y+.02,.10]],wood,group(0,0,z),.3);[y-.02,y+1.28].forEach(q=>bx(1.16,.09,.80,cream,x,q,z));frustum([[x-.6,z-.42],[x+.6,z-.42],[x+.6,z+.42],[x-.6,z+.42]],[[x-.2,z-.12],[x+.2,z-.12],[x+.2,z+.12],[x-.2,z+.12]],y+1.36,y+1.66,red);[-.26,.26].forEach(d=>{const g=group(x+d,y+.32,z+s*.345);g.rotation.y=s>0?PI/2:-PI/2;add(shp(arch(.34,.72),.04),cream,0,0,0,g);add(shp(arch(.22,.54),.07),blk0,0,.07,0,g)})})});
// ---- raised poop deck, its front wall with door and steps
const PD=dk(-6)+.64;{const p=[],q=[];range(-9.15,-3.7,.6,x=>{const z=Math.min(zAt(x,PD),zAt(x,PD-.1))-.07;p.push([x,z]);q.unshift([x,-z])});plate([...p,...q],PD-.09,PD,deck,root,0)}
{const x=-3.72,y=dk(x),w=in1(x,.1);bx(.14,PD-y+.04,w*2,cream,x,y-.04,0);fuse(()=>{[-1.9,1.9].forEach(z=>{bx(.06,.66,.92,wood,x+.08,y+.04,z);bx(.08,.54,.36,teal,x+.09,y+.10,z-.21);bx(.08,.54,.36,teal,x+.09,y+.10,z+.21)});bx(.22,.10,w*2+.1,wood,x+.02,PD-.06,0)});SD.forEach(s=>fuse(()=>{for(let i=0;i<4;i++)bx(.24,.05,.62,wood,x+.72-i*.2,y+.14+i*.2,s*.75);for(const d of[-.33,.33])bar([x+.86,y,s*.75+d],[x+.06,PD,s*.75+d],.035,wood,root,5)}))}
rail([[-3.72,PD,-2.5],[-3.72,PD,-1.15]],.72,cream,.30,.035);rail([[-3.72,PD,1.15],[-3.72,PD,2.5]],.72,cream,.30,.035);rail([[-3.72,PD,-.36],[-3.72,PD,.36]],.72,cream,.24,.035);
// ---- turquoise cabin on the poop: arched cream window frames, shutters, painted cornice, balustrade on the roof
const wn=F((b,f,u,y,w,h,m=gl)=>{const c=f=='F'?b.F(y):f=='A'?b.A(y):0,s=f=='S'?1:-1,g=f=='F'?group(c+.02,y,u,b.p):f=='A'?group(c-.02,y,u,b.p):group(u,y,s*(b.Z(y)+.02),b.p);g.rotation.y=f=='A'?0:f=='F'?PI:s>0?PI/2:-PI/2;add(shp(arch(w+.20,h+.18),.05),cream,0,-.08,0,g);add(shp(arch(w,h),.08),m,0,0,0,g);if(m==gl){SD.forEach(q=>bx(.05,h*.76,.03,cream,-.07,0,q*w*.17,g));[.26,.56].forEach(q=>bx(.05,.03,w,cream,-.07,h*q,0,g))}});
const A=blk(-8.35,-4.45,1.78,PD-.02,PD+2.06,sup,.04,.08,.05,.10);
fuse(()=>{const f=(y0,y1,o,m)=>{const x0=A.A(y0)-o,x1=A.F(y0)+o,w=A.Z(y0)+o;plate([[x0,-w],[x1,-w],[x1,w],[x0,w]],y0,y1,m,root,0)};f(PD,PD+.16,.05,wood);f(PD+.40,PD+.47,.035,cream);f(PD+1.80,PD+1.90,.05,cream);f(PD+1.90,PD+1.98,.10,saff);f(PD+2.03,PD+2.13,.34,cream);f(PD+2.13,PD+2.17,.30,wood)});
['S','P'].forEach((f,k)=>{const s=k?-1:1;[-7.75,-6.85,-5.95,-5.05].forEach((x,i)=>wn(A,f,x,PD+.66,.50,.88,i==1?wood:gl));fuse(()=>{for(let i=0;i<8;i++){const x=-8.15+i*.50,g=group(x,PD+1.98,s*(A.Z(PD+2)+.32));g.rotation.y=s>0?PI/2:-PI/2;add(shp([[-.23,.05],[0,-.22],[.23,.05]],.03),i%2?cream:teal2,0,0,0,g)}})});
[-1.05,0,1.05].forEach(z=>wn(A,'F',z,PD+.66,.52,.88));wn(A,'A',0,PD+.12,.66,1.55,wood);[-1.05,1.05].forEach(z=>wn(A,'A',z,PD+.66,.50,.88));fuse(()=>{for(const x of[A.x0-.34,A.x1+.28])for(let i=0;i<7;i++){const g=group(x,PD+1.98,-1.62+i*.54);g.rotation.y=x<-6?0:PI;add(shp([[-.23,.05],[0,-.22],[.23,.05]],.03),i%2?cream:teal2,0,0,0,g)}});
const RY=PD+2.16;fuse(()=>{const x0=-8.55,x1=-4.2,w=1.98,E=[[[x0,-w],[x1,-w]],[[x0,w],[x1,w]],[[x0,-w],[x0,w]]];E.forEach(([a,b])=>{bar([a[0],RY+.52,a[1]],[b[0],RY+.52,b[1]],.05,wood,root,6);const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(L/.26);for(let i=0;i<=n;i++){const x=lerp(a[0],b[0],i/n),z=lerp(a[1],b[1],i/n);cy(.030,.045,.50,i%4?cream:teal,x,RY,z,root,6)}})});
// wheelhouse on the front half of the roof
const W=blk(-6.35,-4.55,1.22,RY-.03,RY+1.72,cream,.03,-.10,.0,.08);fuse(()=>{const f=(y0,y1,o,m)=>{const x0=W.A(y0)-o,x1=W.F(y0)+o,w=W.Z(y0)+o;plate([[x0,-w],[x1,-w],[x1,w],[x0,w]],y0,y1,m,root,0)};f(RY+.04,RY+.56,.03,teal);f(RY+.56,RY+.63,.05,saff);f(RY+1.70,RY+1.80,.28,teal);f(RY+1.80,RY+1.84,.24,cream)});
fuse(()=>{[-.76,0,.76].forEach(z=>{hang(W,'F',z,RY+.74,.66,.82,wood,.05);hang(W,'F',z,RY+.79,.56,.72,gl,.09)});['S','P'].forEach(f=>{hang(W,f,-5.05,RY+.74,.62,.82,wood,.05);hang(W,f,-5.05,RY+.79,.52,.72,gl,.09);hang(W,f,-5.88,RY+.06,.62,1.52,wood,.09);hang(W,f,-5.88,RY+.12,.50,.62,teal,.13);hang(W,f,-5.88,RY+.86,.44,.58,gl,.13)});hang(W,'A',0,RY+.80,.9,.62,wood,.05);hang(W,'A',0,RY+.85,.8,.52,gl,.09)});
{const y=RY+1.84;bx(1.0,.04,1.3,tm,-5.35,y,-.30);fuse(()=>{bar([-6.0,y,.2],[-6.0,y+1.55,.2],.05,pole,root,8);bx(.13,.16,.13,mats.lamp,-5.88,y+.95,.14);bx(.13,.16,.13,mats.lamp,-5.88,y+1.25,.14);cy(.06,.06,.14,mats.lamp,-6.0,y+1.53,.2,root,8);cy(.1,.12,.2,trim,-4.75,y,.75,root,10);Zc(.16,.18,trim,-4.74,y+.33,.75,root,14);bar([-6.1,y,-1.0],[-6.3,y+2.4,-1.0],.013,dkg);bar([-5.0,y,1.05],[-5.05,y+1.9,1.05],.011,dkg)});
 const g=N(group(-5.75,y+.50,.2),'radar');fuse(()=>{cy(.10,.14,.42,trim,0,-.52,0,g,12);bx(.11,.11,1.1,white,0,-.08,0,g)},g);g.rotation.y=.5}
// aft part of the roof: water tank, bedding, folded nets under a rope
fuse(()=>{const o=tube(.34,.34,1.15,drum,-8.0,RY+.40,-1.05,root,16);[-7.75,-7.15].forEach(x=>{bx(.08,.2,.66,wood,x,RY,-1.05);tube(.352,.352,.04,dkg,x-.02,RY+.40,-1.05,root,16)});for(let i=0;i<3;i++)Zc(.13,1.0,[canvas,red,saff][i],-7.9+i*.27,RY+.15,.95,root,12)});
// ---- cooking canopy over the after waist: cream cloth sagging between poles, coloured edge
{const o=[],X0=-3.9,X1=-1.35,w=2.25,P=(i,j)=>{const u=i/8,v=j/10;return[lerp(X0,X1,u),5.36-.22*u-.12*Math.sin(u*PI)-.16*Math.sin((v*2%1)*PI)+.0,lerp(-w,w,v)]};for(let i=0;i<8;i++)for(let j=0;j<10;j++)quad(o,P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j));mesh(o,canvas);const e=[];for(let j=0;j<20;j++){const a=P(8,j/2),b=P(8,(j+1)/2);e.push(...a,...b,a[0],(a[1]+b[1])/2-.26,(a[2]+b[2])/2)}mesh(e,paint(0x8f3524,{side:T.DoubleSide}));fuse(()=>{for(const z of[-w,0,w]){if(z)bar([X1,dk(X1)-.02,z],[X1,5.2,z],.045,pole,root,8);bar([X0,5.32,z],[X1,5.12,z],.04,pole,root,6)}bar([X1,5.12,-w-.1],[X1,5.12,w+.1],.045,pole,root,6);bar([X0+.05,5.30,-w-.1],[X0+.05,5.30,w+.1],.04,pole,root,6)})}
// ---- short mast raked forward, long lateen yard with the sail furled on it
const MX=1.35,MY=dk(MX),MT=[1.95,8.75,0];fuse(()=>{bar([MX,MY-.05,0],MT,.15,pole,root,12);const f=t=>[lerp(MX,MT[0],t),lerp(MY,MT[1],t),0];[[.10,.16,wood],[.60,.63,teal],[.63,.66,cream],[.90,.93,teal],[.93,.96,cream]].forEach(([a,b,m])=>bar(f(a),f(b),.175,m,root,12));bx(.62,.34,.62,wood,MX,MY-.03,0);ball(.15,saff,MT[0],MT[1]+.08,0);Zc(.15,.14,wood,MT[0]+.02,MT[1]-.34,.0,root,12)});
{const a=[6.05,5.35,.30],b=[-2.55,9.55,.30],L=(t,d=0)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)+d,a[2]];fuse(()=>{for(let i=0;i<8;i++)bar(L(i/8),L((i+1)/8),lerp(.11,.06,i/8),pole,root,8);const n=16;for(let i=0;i<n;i++){const t=lerp(.05,.95,i/n),u=lerp(.05,.95,(i+1)/n),r=.10+.13*Math.sin((t+u)/2*PI)+.018*Math.sin(i*2.1);bar(L(t,-.17),L(u,-.17),r,sail,root,9)}});
 fuse(()=>{for(let i=1;i<14;i++){const t=lerp(.05,.95,i/14),r=.13+.13*Math.sin(t*PI),p=L(t,-.13),o=tor(+r.toFixed(2),.022,ropeY,p[0],p[1],p[2],root,12,4);o.rotation.y=PI/2;o.rotation.order='ZYX';o.rotation.z=-Math.atan2(b[1]-a[1],a[0]-b[0])}
  bar([MT[0],MT[1]-.35,.05],L(.50),.022,ropeY,root,4);bar([MT[0],MT[1]-.2,0],[9.6,BH(1)-.1,0],.02,blk0,root,4);bar(L(.98),[-4.5,RY+.6,1.7],.014,ropeY,root,4);bar(L(.03),[7.2,top(7.2),.8],.016,ropeY,root,4);SD.forEach(s=>[-.9,.5].forEach(d=>bar([MT[0],MT[1]-.3,0],[MX+d,top(MX+d),s*(zAt(MX+d,3.4)-.02)],.02,blk0,root,4)));bar([MT[0],MT[1]-.3,0],[-4.75,RY+1.9,0],.016,blk0,root,4)})}
// ---- waist: fish hatch, nets, oil drums, crates
fuse(()=>{const x=-.55,y=dk(x);bx(1.5,.42,1.7,wood,x,y-.05,0);bx(1.62,.08,1.82,deck,x,y+.36,0);[-.5,0,.5].forEach(d=>bx(.07,.05,1.82,wood,x+d,y+.44,0));SD.forEach(s=>bx(.2,.06,.07,steel,x,y+.48,s*.55))});
const crate=(x,z,n,m,ry)=>{const y0=dk(x),g=group(x,y0,z);g.rotation.y=ry;fuse(()=>{for(let k=0;k<n;k++){const y=k*.24;bx(.66,.04,.44,m,0,y,0,g);SD.forEach(d=>{bx(.66,.22,.03,m,0,y,d*.21,g);bx(.03,.22,.42,m,d*.315,y,0,g)})}for(let i=0;i<10;i++){const f=add(memo('f',()=>new T.SphereGeometry(1,6,4)),R1()<.6?fishA:fishB,(R1()-.5)*.42,n*.24-.04+R1()*.03,(R1()-.5)*.26,g);f.scale.set(.15,.04,.055);f.rotation.y=R1()*6}},g)};
crate(-2.6,-1.9,3,saff,.05);crate(-1.85,-2.0,2,teal,-.08);crate(-2.6,1.9,2,teal,0);crate(.75,-2.1,2,saff,.1);crate(.9,2.05,1,white,-.1);
fuse(()=>[[-1.85,2.1,drum],[-1.22,2.15,drum],[2.35,2.25,drum],[2.95,2.12,rustM]].forEach(([x,z,m])=>{const y=dk(x)-.02;cy(.28,.28,.86,m,x,y,z,root,16);[.0,.29,.57,.84].forEach(q=>cy(.295,.295,.035,m,x,y+q,z,root,16));cy(.05,.05,.03,dkg,x+.15,y+.86,z,root,8)}));
// nets heaped to port on the foredeck, floats strung through them
const heap=(cx,cz,rx,rz,h,m,m2,sd2)=>{const n=9,k=16,o=[],y0=dk(cx)-.03,P=(i,j)=>{const t=i/n,a=j/k*PI*2,q=1+.07*Math.sin(a*3+sd2)+.05*Math.sin(a*5+t*7+sd2);return[cx+Math.cos(a)*rx*(1-t)*q,y0+h*Math.sin(Math.min(1,t*1.5+.04)*PI/2)*(1+.12*Math.sin(a*2+t*6+sd2)*(1-t)),cz+Math.sin(a)*rz*(1-t)*q]};for(let i=0;i<n;i++)for(let j=0;j<k;j++)quad(o,P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1));mesh(o,m);fuse(()=>{for(let j=0;j<k;j+=2)for(let i=0;i<n-1;i++){const a=P(i,j),b=P(i+1,j+(i%2?1:0));bar([a[0],a[1]+.02,a[2]],[b[0],b[1]+.02,b[2]],.026,m2,root,4)}for(let q=0;q<9;q++){const c=P(2+q%4,(q*5)%k);ball(.08,q%3?float:buoyO,c[0],c[1]+.05,c[2])}})};
heap(2.9,-1.25,1.25,1.0,.95,netG,netD,1);heap(5.1,-.95,.95,.75,.70,netB,netD,3);
// dome-shaped wire fish traps (gargoor) stacked to starboard and one on the hatch
const trap=(x,y,z,r,ry=0)=>{const g=group(x,y,z);g.rotation.y=ry;fuse(()=>{const h=r*.86,n=16,q=t=>[r*Math.cos(t*PI/2),h*Math.sin(t*PI/2)];const o=[];for(let j=0;j<n;j++)for(let i=0;i<5;i++){const a=j/n*2*PI,b=(j+1)/n*2*PI,[r0,y0]=q(i/5),[r1,y1]=q((i+1)/5),f=.965,p=(u,v,w)=>[u*Math.cos(w)*f,v*f,u*Math.sin(w)*f];if(!(i<2&&(j<2)))quad(o,p(r0,y0,a),p(r1,y1,a),p(r1,y1,b),p(r0,y0,b))}mesh(o,trapM,g);for(let j=0;j<n;j++){const a=j/n*2*PI;for(let i=0;i<5;i++){const [r0,y0]=q(i/5),[r1,y1]=q((i+1)/5);bar([r0*Math.cos(a),y0,r0*Math.sin(a)],[r1*Math.cos(a+(i%2?.2:-.2)),y1,r1*Math.sin(a+(i%2?.2:-.2))],.017,wire,g,4)}}for(let i=0;i<5;i++){const [r0,y0]=q(i/5),t=tor(+r0.toFixed(2),i?.018:.034,i?wire:rustM,0,y0+.02,0,g,20,4);t.rotation.x=PI/2}tor(.10,.02,ropeY,0,h+.08,0,g,10,4)},g)},trapM=M(0x5c574c,{side:T.DoubleSide});
trap(4.15,dk(4.15)+.01,1.25,.86,1.2);trap(4.18,dk(4.15)+.30,1.23,.84,2.2);trap(4.13,dk(4.15)+.59,1.27,.82,.4);trap(5.75,dk(5.75)+.02,.72,.72,2.8);trap(-.55,dk(-.55)+.46,.0,.70,.9);
// ---- bow: windlass, bitts, grapnel anchor over the rail, coils
fuse(()=>{const x=7.15,y=dk(x);Zc(.17,1.15,wood,x,y+.42,0,root,10);SD.forEach(s=>{bx(.26,.72,.12,wood,x,y-.04,s*.58);for(let i=0;i<4;i++){const q=group(x,y+.42,s*.40);q.rotation.z=i*PI/4;bar([-.34,0,0],[.34,0,0],.025,pole,q,5)}});for(let i=0;i<5;i++)tor(.19,.03,ropeY,x,y+.42,-.14+i*.07,root,14,5);const u=8.1;bx(.14,.62,.14,wood,u,dk(u)-.04,0);bx(.12,.10,.62,wood,u,dk(u)+.36,0)});
SD.forEach(s=>fuse(()=>{const x=7.9,y=3.5,z=s*(zAt(x,y)+.14);bar([x,y+.95,z],[x-.10,y-.42,z],.045,steel,root,6);for(let i=0;i<4;i++){const a=i*PI/2+.6;bar([x-.10,y-.40,z],[x-.10+Math.cos(a)*.34,y-.20,z+Math.abs(Math.sin(a))*s*.26],.035,steel,root,5)}tor(.09,.02,steel,x,y+1.0,z,root,10,4);bar([x,y+1.05,z],[7.2,dk(7.2)+.5,s*.2],.02,ropeY,root,4)}));
fuse(()=>{for(let i=0;i<4;i++)tor(.24-.015*i,.032,ropeY,6.35,dk(6.35)+.04+i*.05,-.55).rotation.x=PI/2;for(let i=0;i<4;i++)tor(.24-.015*i,.032,ropeY,.3,dk(.3)+.04+i*.05,1.55).rotation.x=PI/2});
}});
