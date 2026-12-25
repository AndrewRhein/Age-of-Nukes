// Project 03160 Raptor patrol boat. 1 unit = 1 m: 16.9 m long, 4.1 m beam, 0.9 m draft.
// Hard-chined, slab-sided hull with a knuckle, glazed cabin set aft of middle, remote 14.5 mm mount on the foredeck, low stern platform.
registerVehicle({ id:'ru-raptor', nation:'Russia', name:'Raptor-class Patrol Boat', role:'Fast armoured patrol and assault boat with a remote 14.5 mm gun (Project 03160)', naval:true, draft:.9,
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
const bx=(w,h,d,m,x,y,z,p=root,ry=0)=>{const o=add(memo('b'+[w,h,d].map(v=>v.toFixed(2)),()=>new T.BoxGeometry(w,h,d)),m,x,y+h/2,z,p);o.rotation.y=ry;return o};
const cy=(a,b,h,m,x,y,z,p=root,n=10)=>add(memo('c'+[a,b,h.toFixed(2),n],()=>new T.CylinderGeometry(a,b,h,n)),m,x,y+h/2,z,p);
const tube=(r0,r1,L,m,x,y,z,p=root,n=10)=>{const o=add(memo('c'+[r1,r0,L,n],()=>new T.CylinderGeometry(r1,r0,L,n)),m,x+L/2,y,z,p);o.rotation.z=-PI/2;return o};
const bar=(a,b,r,m,p=root,n=5)=>{const A=V(...a),D=V(...b).sub(A),L=D.length(),o=add(memo('u'+n,()=>new T.CylinderGeometry(1,1,1,n,1,n<6)),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,p);o.scale.set(r,L,r);o.quaternion.setFromUnitVectors(V(0,1,0),D.normalize());return o};
const ball=(r,m,x,y,z,p=root,sy=1)=>{const o=add(memo('s'+r,()=>r<.7?new T.SphereGeometry(r,10,6):r<1.3?new T.SphereGeometry(r,14,9):new T.SphereGeometry(r,20,13)),m,x,y,z,p);o.scale.y=sy;return o};
const N=(g,n)=>{g.name=n;return g};
const mesh=(pos,m,p=root)=>{const g=new T.BufferGeometry(),uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]+pos[i+2]*.7,pos[i+1]+pos[i+2]*.7);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return add(g,m,0,0,0,p)};
const quad=(o,a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d);
const DG=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
const segs=(str,h,f)=>{const w=.58*h,t=.17*h,R={a:[0,w,h-t,h],d:[0,w,0,t],g:[0,w,(h-t)/2,(h+t)/2],f:[0,t,h/2,h],b:[w-t,w,h/2,h],e:[0,t,0,h/2],c:[w-t,w,0,h/2]};[...str].forEach((c,i)=>[...DG[+c]].forEach(k=>{const r=R[k];f(r[0]+i*h*.8,r[1]+i*h*.8,r[2],r[3])}))};
const rail=F((P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;{const X=lerp(a[0],b[0],t),Y=lerp(a[1],b[1],t),Z=lerp(a[2],b[2],t);bar([X,Y,Z],[X,Y+h,Z],r,m,root,3)}}}});
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const[n,r]=Array.isArray(ch)?ch:[ch,ch],o=(e,f,g)=>n?[[e,-g+r],[e+r*.85,-g],[f-n*.85,-g],[f,-g+n],[f,g-n],[f-n*.85,g],[e+r*.85,g],[e,g-r]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch:n,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.3)=>{if(w>=.8&&h>.5)(b.used=b.used||[]).push([f,u-w/2,u+w/2,y,y+h]);const c=y+h/2,k=b.y1-b.y0,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c,u),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else o.rotation.x=(f=='S'?-1:1)*Math.atan(b.c/k);return o};
const hullM=paint(0x5a6b78),sup=paint(0x657783),deck=paint(0x4c2e27),fd=paint(0x3f4648),low=paint(0x552824),trim=paint(0x505f69),dkg=paint(0x3f474c),lid=paint(0x59666c),can=paint(0x7b8b95),
 white=M(0xc9cbc8),blk0=M(0x1f2123),wire=M(0x7b878f),seam=M(0x51606a),gl=mats.glass,arr=M(0x3d484f),dome=M(0xa9b0b1,{flatShading:false}),steel=mats.steel,bul=paint(0x5a6b78,{side:T.DoubleSide}),net=M(0x4a555b,{side:T.DoubleSide});
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.x1:b.x0)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
let rn=0;
const glz=M(0x16242c,{roughness:.2,metalness:.3}),tubeM=M(0x3a4044),buoyM=M(0x9c5a34),pad=M(0x2c3133);
// ---- hull stations: x, keel y, chine y, chine z, knuckle y, knuckle z, deck y, deck z. Straight runs between them keep the sides faceted
const ST=[[-7.55,.22,.72,1.7,1.5,1.93,2.12,1.88],[-3.6,.06,.74,1.8,1.56,2,2.18,1.92],[.2,0,.82,1.76,1.68,2,2.32,1.9],[3.2,.04,1.02,1.45,1.86,1.86,2.52,1.72],[5.6,.3,1.36,.9,2.08,1.38,2.7,1.26],[7.2,.86,1.78,.42,2.3,.78,2.82,.76],[8.36,1.86,2.24,.05,2.5,.1,2.9,.12]];
const L=x=>{x=Math.max(ST[0][0],Math.min(8.36,x));let i=0;while(i<ST.length-2&&x>ST[i+1][0])i++;const a=ST[i],b=ST[i+1],t=(x-a[0])/(b[0]-a[0]);return a.map((v,k)=>lerp(v,b[k],t))};
const DY=x=>L(x)[6],DZ=x=>L(x)[7],ZY=(x,y)=>{const[,k,cy_,cz,ky,kz,dy,dz]=L(x);return y<=k?0:y<cy_?cz*(y-k)/(cy_-k):y<ky?lerp(cz,kz,(y-cy_)/(ky-cy_)):lerp(kz,dz,Math.min(1,(y-ky)/(dy-ky)))};
const XS=[...ST.map(s=>s[0])];
// strip of plating between two heights, both sides; heights may follow the lines
const fy=v=>typeof v=='function'?v:()=>v;
const strake=(x0,x1,ya,yb,m,off=0,only=0)=>{const A=fy(ya),B=fy(yb),X=[x0,...XS.filter(v=>v>x0+.01&&v<x1-.01),x1];for(const s of SD){if(only&&only!=s)continue;const o=[];
 for(let i=0;i<X.length-1;i++){const p=(x,y,d)=>[x,y,s*(ZY(x,y)+d)],a=X[i],b=X[i+1],q=[[a,A(a)],[b,A(b)],[b,B(b)],[a,B(a)]],f=(...r)=>s>0?quad(o,...r):quad(o,...r.reverse());
  f(...q.map(([x,y])=>p(x,y,off)));if(off){f(p(a,B(a),off),p(b,B(b),off),p(b,B(b),-.02),p(a,B(a),-.02));f(p(a,A(a),-.02),p(b,A(b),-.02),p(b,A(b),off),p(a,A(a),off))}}
 if(off)for(const[x,k]of[[x0,-1],[x1,1]]){const r=[[x,A(x),s*(ZY(x,A(x))-.02)],[x,A(x),s*(ZY(x,A(x))+off)],[x,B(x),s*(ZY(x,B(x))+off)],[x,B(x),s*(ZY(x,B(x))-.02)]];k*s<0?quad(o,...r):quad(o,...r.reverse())}
 mesh(o,m)}};
const at=k=>x=>L(x)[k],X0=ST[0][0],X1=8.36,WL=.9;
strake(X0,X1,at(1),at(2),low);strake(X0,X1,at(2),at(4),hullM);strake(X0,X1,at(4),at(6),sup);
strake(X0,6.4,x=>Math.min(L(x)[2],WL-.1)+.0,x=>Math.max(L(x)[2]+.02,WL+.14),blk0,.012);
strake(X0,X1,x=>L(x)[4]-.035,x=>L(x)[4]+.035,trim,.05);strake(X0,X1,x=>DY(x)-.08,x=>DY(x)+.03,dkg,.07);strake(X0,6.6,x=>L(x)[2]+.02,x=>L(x)[2]+.08,trim,.07);
strake(X0+.1,8.25,x=>DY(x)-.26,x=>DY(x)-.17,tm,.02);
{const s=ST[0],o=[],P=[[s[1],0],[s[2],s[3]],[s[4],s[5]],[s[6],s[7]]];for(let i=0;i<3;i++){const[a,b]=[P[i],P[i+1]];quad(o,[X0,a[0],-a[1]],[X0,a[0],a[1]],[X0,b[0],b[1]],[X0,b[0],-b[1]])}mesh(o,hullM);
 bx(.1,1.1,.2,hullM,8.35,1.86,0);bx(.12,.72,.24,blk0,8.4,2.2,0)}
// deck in facets that follow the sheer
{const o=[];for(let i=0;i<XS.length-1;i++){const a=XS[i],b=XS[i+1];quad(o,[a,DY(a),DZ(a)],[b,DY(b),DZ(b)],[b,DY(b),-DZ(b)],[a,DY(a),-DZ(a)])}mesh(o,deck)}
const deckPad=(x0,x1,z0,z1,m,h=.02)=>{const o=[],X=[x0,...XS.filter(v=>v>x0+.01&&v<x1-.01),x1];for(let i=0;i<X.length-1;i++){const a=X[i],b=X[i+1],f=(x,z)=>[x,DY(x)+h,Math.max(-DZ(x)+.12,Math.min(DZ(x)-.12,z))];quad(o,f(a,z1),f(b,z1),f(b,z0),f(a,z0))}mesh(o,m)};
deckPad(3.9,7.6,-.75,.75,fd);deckPad(6.35,6.6,-2,2,tm,.035);
// low bulwark round the bow
strake(5.3,X1,x=>DY(x),x=>DY(x)+.2,sup,.02);{const o=[],X=[5.3,5.6,7.2,8.36];SD.forEach(s=>{for(let i=0;i<3;i++){const f=(x,y)=>[x,DY(x)+y,s*(DZ(x)-.05)],r=[f(X[i],0),f(X[i+1],0),f(X[i+1],.2),f(X[i],.2)];s<0?quad(o,...r):quad(o,...r.reverse())}});mesh(o,trim)}
// side fittings: frames, scuppers, exhausts, armour panels, hull number
fuse(()=>{for(let i=0;i<12;i++){const x=-6.9+i*1.05;strake(x,x+.035,x=>L(x)[2]+.1,x=>L(x)[4]-.03,seam,.012)}for(let i=0;i<9;i++){const x=-6.4+i*1.3;strake(x,x+.16,x=>DY(x)-.14,x=>DY(x)-.1,blk0,.015)}
 for(const x of[-6.6,-5.75]){strake(x,x+.42,1.12,1.36,trim,.05);strake(x+.05,x+.37,1.16,1.32,blk0,.07)}
 for(let i=0;i<4;i++){strake(-7.35,-7.2,1.02+i*.12,1.06+i*.12,white,.012);strake(6.3,6.45,1.75+i*.11,1.79+i*.11,white,.012)}});
const num=(str,x,y,h)=>SD.forEach(s=>{const W=str.length*.8*h-.2*h;fuse(()=>segs(str,h,(a,b,c,d)=>s>0?strake(x+a,x+b,y+c,y+d,white,.014,1):strake(x+W-b,x+W-a,y+c,y+d,white,.014,-1)))});
num('702',1.55,1.85,.33);
// ---- cabin: troop trunk, wheelhouse with raked glass, sloped engine casing aft
const D0=2.12,TR=blk(-4.9,2.75,1.52,D0,3.12,sup,.12,1.35,.14,[.45,.06]),WH=blk(-3.7,1.42,1.36,3.08,4.22,sup,.35,1.02,.24,[.3,.08]),EC=blk(-6.75,-4.75,1.3,D0-.05,2.78,sup,.5,0,.14,[.05,.2]);
roof(WH,fd,.04,.08);
plate([[-3.3,-1.12],[.1,-1.12],[.42,-.84],[.42,.84],[.1,1.12],[-3.3,1.12]],4.2,4.27,sup,root,0);
// framed panes hung on the walls; glazing runs almost unbroken round the wheelhouse
const pane=F((b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,dkg,.035);hang(b,f,u,y+.05,w-.09,h-.1,glz,.055)});
[-.56,0,.56].forEach(z=>pane(WH,'F',z,3.28,.53,.72));
{const b=WH;SD.forEach(s=>{const q=wallAt(b,1,s,3.64);fuse(()=>{bx(.04,.7,.4,dkg,0,-.35,0,q);bx(.055,.6,.31,glz,0,-.3,0,q)})})}
['S','P'].forEach(f=>{const s=f=='S'?1:-1;[[-.1,.78],[-.98,.8],[-1.86,.8],[-2.74,.72]].forEach(([u,w])=>pane(WH,f,u,3.32,w,.62));
 [[.9,.66],[.12,.66],[-.66,.66],[-1.44,.66]].forEach(([u,w])=>pane(TR,f,u,2.5,w,.4));
 fuse(()=>{hang(TR,f,-2.75,2.2,.82,.86,trim,.03);hang(TR,f,-2.75,2.24,.74,.79,sup,.05);hang(TR,f,-2.46,2.6,.05,.14,steel,.1);hang(TR,f,-2.85,2.62,.3,.28,glz,.07);for(const y of[2.32,2.86])hang(TR,f,-3.13,y,.1,.06,dkg,.09)});
 fuse(()=>{hang(TR,f,-4.05,2.35,.95,.55,trim,.03);for(let i=0;i<6;i++)hang(TR,f,-4.05,2.39+i*.085,.87,.035,dkg,.07)});
 fuse(()=>{for(const x of[.51,-.27,-1.05,-1.85,-3.4,-4.7])bar([x,2.14,s*(TR.Z(2.14)+.004)],[x,3.08,s*(TR.Z(3.08)+.004)],.014,seam);hang(TR,f,-1.95,2.98,5.5,.04,trim,.05);hang(WH,f,-1.6,4.06,3.3,.05,trim,.07);
  // hand rails on stand-offs
  bar([-4.6,3.2,s*1.3],[.65,3.2,s*1.3],.018,wire,root,5);for(let i=0;i<8;i++)bar([-4.6+i*.75,3.08,s*1.3],[-4.6+i*.75,3.2,s*1.3],.014,wire,root,4);
  bar([-3.1,4.36,s*1.02],[-.1,4.36,s*1.02],.018,wire,root,5);for(let i=0;i<5;i++)bar([-3.1+i*.75,4.2,s*1.02],[-3.1+i*.75,4.36,s*1.02],.014,wire,root,4)})});
fuse(()=>{for(const z of[-.6,0,.6]){const g=group(WH.F(3.3)+.06,3.3,z);g.rotation.z=.735;bx(.02,.5,.025,blk0,0,0,.08,g)}hang(WH,'F',0,4.04,1.8,.05,trim,.1)});
fuse(()=>{hang(WH,'A',0,3.12,.7,.98,trim,.03);hang(WH,'A',0,3.16,.62,.88,sup,.05);hang(WH,'A',0,3.6,.34,.34,glz,.07)});SD.forEach(s=>pane(WH,'A',s*.75,3.4,.5,.5));
// trunk front: hatch, tread strips, headlights
fuse(()=>{for(const z of[-.8,.8]){const g=group(TR.F(2.5)-.02,2.5,z);g.rotation.z=.93;bx(.04,.5,.55,trim,0,-.2,0,g);bx(.05,.42,.47,sup,.01,-.16,0,g)}const g=group(TR.F(2.5)-.02,2.5,0);g.rotation.z=.93;for(let i=0;i<5;i++)bx(.05,.05,.7,pad,0,-.35+i*.2,0,g)});
SD.forEach(s=>fuse(()=>{cy(.02,.03,.12,trim,1.28,3.1,s*1.05,root,6);const o=cy(.085,.085,.13,trim,1.34,0,s*1.05,root,10);o.rotation.z=PI/2;o.position.y=3.26;bx(.02,.12,.12,mats.lamp,1.41,3.2,s*1.05)}));
// engine casing: grilles, hatches, raft canister
fuse(()=>{SD.forEach(s=>{const f=s>0?'S':'P';hang(EC,f,-5.65,2.25,1.1,.4,trim,.03);for(let i=0;i<5;i++)hang(EC,f,-5.65,2.28+i*.075,1.02,.03,dkg,.06);bx(.85,.05,.8,trim,-5.45,2.77,s*.52);for(let i=0;i<6;i++)bx(.05,.04,.68,dkg,-5.79+i*.135,2.81,s*.52)});bx(.12,.1,1.9,trim,-4.95,2.76,0)});
SD.forEach(s=>{fuse(()=>{tube(.2,.2,.8,white,-4.75,3.4,s*.62,root,12);for(const d of[.2,.6]){tube(.21,.21,.04,dkg,-4.77+d,3.4,s*.62,root,12);bx(.05,.24,.42,trim,-4.75+d,3.1,s*.62)}});
 const o=add(new T.TorusGeometry(.24,.05,6,16),buoyM,-3.62,3.52,s*1.2);o.rotation.x=-s*.2;bx(.1,.1,.12,trim,-3.62,3.24,s*1.16)});
bx(.62,.03,1.7,tm,-2.85,4.265,0);
// ---- stern: boarding platform just above the water, water-jet nozzles, ladder, ensign staff
{const y=1.12;bx(.95,.1,3.5,trim,-7.97,y,0);bx(.85,.03,3.3,fd,-7.97,y+.095,0);fuse(()=>{for(let i=0;i<6;i++)bx(.03,.02,3.2,dkg,-7.68-i*.13,y+.12,0);bx(.08,.16,3.6,blk0,-8.43,y-.03,0);
  SD.forEach(s=>{bar([-8.3,y+.02,s*1.4],[-7.5,.66,s*1.4],.05,trim);bx(.7,.05,.5,dkg,-7.9,y+.12,s*1.3);
   tube(.24,.27,.55,tubeM,-8.05,.52,s*.72,root,12);tube(.18,.18,.08,blk0,-8.09,.52,s*.72,root,10);bx(.3,.08,.6,tubeM,-7.95,.78,s*.72);
   bar([-8.3,y+.1,s*1.62],[-8.3,y+.95,s*1.62],.022,wire);bar([-7.6,y+.1,s*1.62],[-7.6,y+1.3,s*1.62],.022,wire);bar([-8.3,y+.95,s*1.62],[-7.5,y+1.55,s*1.62],.022,wire);bar([-8.3,y+.52,s*1.62],[-7.5,y+.95,s*1.62],.016,wire);
   bx(.05,.6,.62,trim,-7.57,1.3,s*.95);bx(.05,.5,.52,sup,-7.6,1.35,s*.95)});
  for(const d of[-.2,.2])bar([-7.62,y+.05,d],[-7.62,2.35,d],.02,wire);for(let i=0;i<4;i++)bx(.05,.03,.42,wire,-7.62,1.34+i*.24,0)});
 bar([-7.4,2.1,-1.5],[-7.65,3.4,-1.5],.02,wire);bar([-7.4,2.1,1.5],[-7.7,5,1.55],.014,dkg)}
// ---- mast: raked arch, radar bar, domes, camera ball, aerials
{fuse(()=>{SD.forEach(s=>{bar([-3.15,4.2,s*.85],[-2.6,5.35,s*.4],.06,sup,root,6);bar([-2.2,4.22,s*.72],[-2.42,5.35,s*.36],.045,sup,root,6);bar([-2.9,4.72,s*.65],[-2.3,4.72,s*.58],.03,trim)});bar([-2.88,4.75,-.62],[-2.88,4.75,.62],.03,trim);bx(.75,.06,1.3,trim,-2.45,5.33,0)});
 {const g=N(group(-2.3,5.38,0),'radar_1');g.rotation.y=.45;fuse(()=>{cy(.13,.16,.2,sup,0,0,0,g,12);bx(.12,.13,1.25,white,0,.2,0,g)},g)}
 fuse(()=>{bar([-2.75,5.35,0],[-2.85,6.75,0],.035,trim,root,6);bar([-2.8,6.1,-.65],[-2.8,6.1,.65],.025,trim);bar([-2.83,6.45,-.35],[-2.83,6.45,.35],.02,trim);cy(.045,.045,.1,white,-2.85,6.73,0,root,8);SD.forEach(s=>{cy(.018,.018,.5,dkg,-2.8,6.1,s*.62,root,5);cy(.045,.05,.14,mats.lamp,-2.83,6.45,s*.33,root,8);bar([-3.2,4.2,s*.95],[-3.75,6.5,s*1.1],.013,dkg);bar([.05,4.2,s*.95],[-.1,5.5,s*1.0],.012,dkg)})});
 SD.forEach(s=>{cy(.12,.14,.14,trim,-2.35,5.36,s*.5,root,10);ball(.17,dome,-2.35,5.6,s*.5)});
 fuse(()=>{cy(.12,.15,.2,trim,-.55,4.24,0,root,12);bx(.12,.3,.44,trim,-.55,4.42,0);});ball(.18,sup,-.5,4.64,0);bx(.04,.14,.18,glz,-.32,4.57,0);
 SD.forEach(s=>fuse(()=>{const z=s*.62;cy(.03,.04,.12,trim,.1,4.24,z,root,6);const o=cy(.1,.1,.14,trim,.1,0,z,root,10);o.rotation.z=PI/2;o.position.y=4.44;bx(.02,.14,.14,mats.lamp,.175,4.37,z);bx(.3,.13,.4,trim,-1.35,4.25,z);bx(.26,.03,.34,dkg,-1.35,4.37,z);cy(.09,.09,.06,trim,-1.9,4.27,z,root,10)}));
 bx(.16,.09,.06,M(0x2d6a48),.35,4.24,.86);bx(.16,.09,.06,M(0x7a2d27),.35,4.24,-.86)}
// ---- remote 14.5 mm mount on the foredeck
{const x=4.75,y=DY(4.75);cy(.5,.58,.16,trim,x,y-.03,0,root,20);fuse(()=>{for(let i=0;i<10;i++){const a=i*PI/5;bx(.05,.05,.05,steel,x+.54*Math.cos(a),y+.02,.54*Math.sin(a))}});
 const t=N(group(x,y+.12,0),'turret_1');t.userData.part='T';fuse(()=>{cy(.4,.45,.12,steel,0,0,0,t,18);frustum([[-.45,-.3],[.3,-.3],[.3,.3],[-.45,.3]],[[-.38,-.24],[.18,-.24],[.18,.24],[-.38,.24]],.1,.38,sup,t);
  SD.forEach(s=>{frustum([[-.42,s*.27-.05],[.32,s*.27-.05],[.32,s*.27+.05],[-.42,s*.27+.05]],[[-.32,s*.27-.05],[.12,s*.27-.05],[.12,s*.27+.05],[-.32,s*.27+.05]],.3,.82,sup,t);cy(.07,.07,.08,steel,0,0,0,t,10).position.set(0,.6,s*.34);t.children[t.children.length-1].rotation.x=PI/2});
  bx(.52,.34,.3,trim,-.18,.38,-.48,t);bx(.54,.04,.32,dkg,-.18,.72,-.48,t);bx(.3,.05,.1,steel,.02,.56,-.33,t);
  bx(.14,.3,.1,trim,-.05,.62,.4,t);bx(.34,.26,.26,sup,.02,.82,.42,t);bx(.03,.12,.1,glz,.2,.92,.48,t);bx(.03,.1,.08,glz,.2,.92,.36,t);bx(.4,.03,.3,trim,.03,1.08,.42,t)},t);
 const b=N(group(0,.6,0,t),'barrel_1');b.userData.part='GN';fuse(()=>{bx(.85,.17,.2,steel,-.05,-.09,0,b);bx(.26,.12,.14,dkg,-.5,-.06,0,b);tube(.055,.05,.5,tubeM,.36,0,0,b,10);tube(.028,.024,.95,dkg,.8,0,0,b,8);tube(.045,.055,.18,dkg,1.7,0,0,b,10);tube(.018,.018,.02,blk0,1.875,0,0,b,8);tube(.02,.02,.6,steel,.3,-.085,0,b,6);for(let i=0;i<4;i++)tube(.062,.062,.03,dkg,.42+i*.11,0,0,b,10)},b)}
// ---- deck gear: cleats, hatch, anchor, windlass, vents, rails, fenders
const cleat=F((x,z)=>{const y=DY(x);bx(.34,.03,.12,dkg,x,y,z);for(const d of[-.09,.09]){cy(.035,.04,.15,steel,x+d,y+.02,z,root,8);cy(.055,.055,.025,steel,x+d,y+.17,z,root,8)}});
SD.forEach(s=>{for(const x of[-7.2,-1,3.4,6.9])cleat(x,s*(DZ(x)-.16));
 const run=(a,b,n)=>rail(Array.from({length:n+1},(_,i)=>{const x=lerp(a,b,i/n);return[x,DY(x)-.01,s*(DZ(x)-.05)]}),.62,wire,.95,.014);run(-7.4,-5,2);run(2.9,5.2,2);run(5.7,7.9,2);
 fuse(()=>{cy(.05,.06,.18,trim,3.25,DY(3.25)-.02,s*1.15,root,8);cy(.1,.1,.06,trim,3.25,DY(3.25)+.15,s*1.15,root,10);bx(.5,.2,.28,trim,-6.4,DY(-6.4)-.01,s*1.6);bx(.54,.03,.32,sup,-6.4,DY(-6.4)+.18,s*1.6)});
 fuse(()=>[-5.2,-2.1,1].forEach(x=>{const y=DY(x)-.62,z=s*(ZY(x,y)+.13);cy(.1,.1,.5,blk0,x,y-.2,z,root,8);bar([x,y+.3,z],[x,DY(x)+.03,s*(DZ(x)-.02)],.012,wire,root,4)}))});
fuse(()=>{const x=5.95,y=DY(x);bx(.55,.06,.55,trim,x,y,0);bx(.47,.05,.47,sup,x,y+.05,0);bx(.04,.04,.3,steel,x-.15,y+.1,0)});
fuse(()=>{const x=7.15,y=DY(x);bx(.3,.16,.3,trim,x,y,0);const o=cy(.09,.09,.34,steel,x,0,0,root,10);o.rotation.x=PI/2;o.position.y=y+.22;bx(.75,.05,.07,steel,x+.55,y+.02,0);bx(.08,.06,.42,steel,x+.85,y+.03,0);bx(.5,.03,.03,dkg,x+.35,y+.09,0)});
bar([8.15,DY(8.15)+.1,0],[8.2,DY(8.15)+1,0],.018,wire);
}});
