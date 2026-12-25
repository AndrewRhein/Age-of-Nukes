// EDA-R fast landing catamaran (L-CAT). 1 unit = 1 m: 30 m long, 12.8 m beam, 1.5 m draft with the load deck raised for transit.
// Two slim hulls with a lifting drive-through platform between them, bow ramp, bridge on the starboard hull, engine-room house on the port hull.
registerVehicle({ id:'fr-edar', nation:'France', name:'EDA-R Landing Catamaran', role:'Fast landing catamaran with a lifting open load deck for armour and infantry', naval:true, draft:1.5,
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
const segs=(str,h,f)=>{const w=.58*h,t=.17*h,R={a:[0,w,h-t,h],d:[0,w,0,t],g:[0,w,(h-t)/2,(h+t)/2],f:[0,t,h/2,h],b:[w-t,w,h/2,h],e:[0,t,0,h/2],c:[w-t,w,0,h/2]};let q=0;[...str].forEach(c=>{const o=c=='1'?-.41*h:0;[...DG[+c]].forEach(k=>{const r=R[k];f(r[0]+q+o,r[1]+q+o,r[2],r[3])});q+=h*(c=='1'?.4:.8)})};
const rail=F((P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;{const X=lerp(a[0],b[0],t),Y=lerp(a[1],b[1],t),Z=lerp(a[2],b[2],t);bar([X,Y,Z],[X,Y+h,Z],r,m,root,3)}}}});
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const[n,r]=Array.isArray(ch)?ch:[ch,ch],o=(e,f,g)=>n?[[e,-g+r],[e+r*.85,-g],[f-n*.85,-g],[f,-g+n],[f,g-n],[f-n*.85,g],[e+r*.85,g],[e,g-r]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch:n,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.3)=>{if(w>=.8&&h>.5)(b.used=b.used||[]).push([f,u-w/2,u+w/2,y,y+h]);const c=y+h/2,k=b.y1-b.y0,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c,u),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else o.rotation.x=(f=='S'?-1:1)*Math.atan(b.c/k);return o};
// Marine nationale: light cool grey sides and houses, dark grey weather decks, black boot-top
const hullM=paint(0x8b9599),sup=paint(0x949da1),deck=paint(0x3a4246),fd=paint(0x2f3538),low=paint(0x5c2a24),trim=paint(0x747e83),dkg=paint(0x434b50),lid=paint(0x646e73),can=paint(0x868f93),
 white=M(0xcfd1cd),blk0=M(0x1d2022),wire=M(0x7d878c),seam=M(0x79838a),gl=mats.glass,dome=M(0xb4b9b7,{flatShading:false}),steel=mats.steel,rub=M(0x24282a),
 glz=M(0x16242c,{roughness:.2,metalness:.3}),tubeM=M(0x3a4044),buoyM=M(0x9c5a34),pad=M(0x2c3133);
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.x1:b.x0)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
let rn=0;
const WL=1.5,LD=2.62,IW=3.92,CZ=5.16;
// ---- one hull: stations x, keel y, chine y, then half widths below and above to the outside and to the inside, knuckle y, top y
const ST=[[-14.6,.42,1.05,.92,1.2,.92,1.24,3.55,4.6],[-13.6,.2,1.02,.98,1.22,1,1.24,3.55,4.6],[-4,0,1.06,1.02,1.22,1.02,1.24,3.55,4.6],[6,0,1.12,.98,1.22,.98,1.24,3.55,4.6],[9.6,.1,1.3,.78,1.18,.8,1.24,3.62,4.66],[12.2,.36,1.62,.44,.92,.46,.96,3.78,4.84],[14,.86,2.1,.16,.52,.16,.52,3.98,5.02],[14.72,1.5,2.6,.04,.16,.04,.16,4.12,5.12]];
const X0=-14.6,X1=14.72,XS=ST.map(s=>s[0]);
const L=x=>{x=Math.max(X0,Math.min(X1,x));let i=0;while(i<ST.length-2&&x>ST[i+1][0])i++;const a=ST[i],b=ST[i+1],t=(x-a[0])/(b[0]-a[0]);return a.map((v,k)=>lerp(v,b[k],t))};
const DY=x=>L(x)[8],at=k=>x=>L(x)[k];
// distance from the hull's own centre line on the outer (e=1) or inner (e=-1) side
const HW=(x,y,e)=>{const q=L(x),a=e>0?q[3]:q[5],b=e>0?q[4]:q[6];return y<=q[1]?0:y<q[2]?a*(y-q[1])/(q[2]-q[1]):y<q[7]?lerp(a,b,(y-q[2])/(q[7]-q[2])):b};
const fy=v=>typeof v=='function'?v:()=>v;
// strip of plating between two heights on both hulls; off lifts it clear of the side
const strake=(x0,x1,ya,yb,m,off=0,e=1,only=0)=>{const A=fy(ya),B=fy(yb),X=[x0,...XS.filter(v=>v>x0+.01&&v<x1-.01),x1];for(const s of SD){if(only&&only!=s)continue;const o=[],k=s*e,P=(x,y,d)=>[x,y,s*CZ+k*(HW(x,y,e)+d)],f=(...r)=>k>0?quad(o,...r):quad(o,...r.reverse());
 for(let i=0;i<X.length-1;i++){const a=X[i],b=X[i+1];f(P(a,A(a),off),P(b,A(b),off),P(b,B(b),off),P(a,B(a),off));if(off){f(P(a,B(a),off),P(b,B(b),off),P(b,B(b),-.02),P(a,B(a),-.02));f(P(a,A(a),-.02),P(b,A(b),-.02),P(b,A(b),off),P(a,A(a),off))}}
 if(off)for(const[x,j]of[[x0,-1],[x1,1]]){const r=[P(x,A(x),-.02),P(x,A(x),off),P(x,B(x),off),P(x,B(x),-.02)];j*k<0?quad(o,...r):quad(o,...r.reverse())}
 mesh(o,m)}};
for(const e of SD){strake(X0,X1,at(1),at(2),low,0,e);strake(X0,X1,at(2),at(7),hullM,0,e);strake(X0,X1,at(7),at(8),hullM,0,e);strake(X0,13.4,x=>Math.min(L(x)[2],WL-.1),x=>Math.max(L(x)[2]+.02,WL+.14),rub,.012,e);strake(X0,X1,x=>DY(x)-.1,x=>DY(x)+.03,trim,.05,e)}
strake(X0,13.9,x=>L(x)[7]-.09,x=>L(x)[7]+.09,rub,.1);fuse(()=>range(-14.4,13.4,1.16,x=>strake(x,x+.09,x=>L(x)[7]-.12,x=>L(x)[7]+.12,dkg,.115)));
strake(X0+.2,6.9,x=>DY(x)-.42,x=>DY(x)-.28,tm,.02);strake(10.1,14.2,x=>DY(x)-.42,x=>DY(x)-.28,tm,.02);
// transoms with twin water-jets, stems, side decks
{const o=[],d=[];SD.forEach(s=>{const q=ST[0],P=(z,y)=>[X0,y,s*CZ+z],A=[P(0,q[1]),P(-(s>0?q[5]:q[3]),q[2]),P(-(s>0?q[6]:q[4]),q[7]),P(-(s>0?q[6]:q[4]),q[8]),P(s>0?q[4]:q[6],q[8]),P(s>0?q[4]:q[6],q[7]),P(s>0?q[3]:q[5],q[2])];for(let i=1;i<A.length-1;i++)o.push(...A[0],...A[i+1],...A[i]);
 for(let i=0;i<XS.length-1;i++){const a=XS[i],b=XS[i+1],f=(x,z)=>[x,DY(x),s*(CZ+z)],p=[f(a,HW(a,4.5,1)),f(b,HW(b,4.5,1)),f(b,-HW(b,4.5,-1)),f(a,-HW(a,4.5,-1))];quad(d,...(s>0?p:p.reverse()))}
 bx(.1,2.5,.18,hullM,14.68,2.6,s*CZ);bx(.12,1.5,.24,rub,14.75,3.5,s*CZ);
 fuse(()=>{for(const z of[-.52,.52]){tube(.33,.38,.62,tubeM,-15.1,.98,s*CZ+z,root,14);tube(.25,.25,.05,blk0,-15.13,.98,s*CZ+z,root,12);bx(.42,.09,.74,tubeM,-14.95,1.34,s*CZ+z);bar([-14.6,1.5,s*CZ+z],[-15.05,1.38,s*CZ+z],.04,steel)}
  bx(.5,.08,2.3,trim,-14.8,1.72,s*CZ);for(const d2 of[-.95,.95])bar([-15.02,1.78,s*CZ+d2],[-14.62,2.5,s*CZ+d2],.03,wire);
  bx(.05,.95,.72,trim,-14.62,2.35,s*CZ);bx(.05,.85,.62,sup,-14.65,2.4,s*CZ);for(let i=0;i<6;i++)bx(.05,.035,.4,wire,-14.68,2.1+i*.38,s*(CZ+.72));bx(.05,.13,.13,mats.lamp,-14.66,4.2,s*(CZ+.9))})});mesh(o,hullM);mesh(d,deck)}
// ---- hull sides: frames, scuppers, freeing ports, intake grilles, anchor, number, draught marks
fuse(()=>{range(-14,12.4,1.32,x=>{strake(x,x+.035,x=>L(x)[2]+.2,x=>L(x)[7]-.1,seam,.01);strake(x+.6,x+.635,x=>L(x)[7]+.1,x=>DY(x)-.44,seam,.01)});for(let i=0;i<17;i++){const x=-13.9+i*1.6;strake(x,x+.24,x=>DY(x)-.2,x=>DY(x)-.14,blk0,.065)}
 for(const x of[-12.6,-11.4,-10.2]){strake(x,x+.85,2.35,3.15,trim,.04);for(let i=0;i<7;i++)strake(x+.05,x+.8,2.41+i*.1,2.45+i*.1,dkg,.07)}
 for(const x of[-8.4,-7.7,-2.1,1.4,4.6])strake(x,x+.15,1.95,2.1,dkg,.05);for(const x of[-6.4,-3.8,2.6,5.4]){strake(x,x+.42,2.7,3.02,trim,.03);strake(x+.06,x+.36,2.75,2.97,glz,.045)}
 for(let i=0;i<6;i++){strake(-14.45,-14.28,1+i*.15,1.06+i*.15,white,.014);strake(12.6,12.77,1.95+i*.15,2.01+i*.15,white,.014)}
 strake(12.1,12.75,x=>L(x)[7]+.2,x=>L(x)[7]+.72,dkg,.03);strake(12.38,12.47,x=>L(x)[7]+.05,x=>L(x)[7]+.66,steel,.1);strake(12.15,12.7,x=>L(x)[7]+.02,x=>L(x)[7]+.12,steel,.09)});
{const num=(str,x,y,h)=>SD.forEach(s=>{let W=0;segs(str,h,(a,b)=>W=Math.max(W,b));[[.05,-.05,blk0,.05],[0,0,white,.065]].forEach(([e,g,m,t])=>fuse(()=>segs(str,h,(a,b,c,d)=>{const X=(s>0?x+a:x+W-b)+e;strake(X,X+b-a,y+c+g,y+d+g,m,t,1,s)})))});num('931',7.35,2.36,.98)}
// ---- lifting load platform: box girder, dark deck, tread bars, lashing sockets in rows, lane marks
bx(26,.62,IW*2-.1,hullM,-1.2,LD-.64,0);bx(25.9,.03,IW*2-.16,fd,-1.2,LD-.02,0);
fuse(()=>{for(let i=0;i<=20;i++)bx(.05,.025,IW*2-.3,dkg,-13.8+i*1.27,LD+.005,0);for(const z of[-3.1,3.1])for(let i=0;i<12;i++)bx(1.2,.02,.1,white,-12.8+i*2.1,LD+.012,z)});
fuse(()=>{for(let i=0;i<17;i++)for(const z of[-2.6,-1.3,0,1.3,2.6]){const x=-13+i*1.45;cy(.13,.13,.03,trim,x,LD+.005,z,root,8);bx(.2,.012,.045,blk0,x,LD+.035,z);bx(.045,.012,.2,blk0,x,LD+.035,z)}});
bx(.75,.025,5.4,tm,-9.9,LD+.03,0);
// ramp hinge apron at the bow, stern gate
fuse(()=>{for(let i=0;i<4;i++)bx(.09,.05,7.3,trim,10.4+i*.4,LD,0);SD.forEach(s=>{bx(1.6,.32,.16,trim,11,LD,s*3.72);bx(1.6,.32,.16,trim,-13.3,LD,s*3.72)})});
{const g=group(-14.25,LD-.1,0);g.rotation.z=.12;fuse(()=>{bx(.16,1.75,7.5,hullM,0,0,0,g);for(let i=0;i<=8;i++)bx(.14,1.65,.1,trim,-.13,.05,-3.6+i*.9,g);for(const y of[.06,.85,1.62])bx(.16,.1,7.5,trim,-.13,y,0,g);bx(.04,1.5,6.9,fd,.09,.1,0,g);for(let i=0;i<6;i++)bx(.05,.05,6.6,dkg,.12,.2+i*.24,0,g);for(let i=0;i<6;i++){const o=cy(.12,.12,.5,steel,0,0,-3+i*1.2,g,8);o.rotation.x=PI/2;o.position.y=0}},g);
 fuse(()=>SD.forEach(s=>{bar([-14.4,4.2,s*3.75],[-12.7,4.75,s*3.95],.04,steel);bx(.4,.4,.35,trim,-12.6,4.58,s*4.1)}))}
// ---- bow ramp, raised: grid of beams outside, tread bars on the drive side
{const g=N(group(12.05,LD-.02,0),'ramp');g.rotation.z=-.3;const h=4.5,w=3.62;
 fuse(()=>{bx(.16,h,w*2,hullM,0,0,0,g);bx(.05,h-.25,w*2-.4,fd,-.1,.12,0,g);for(let i=0;i<16;i++)for(const z of[-1.75,1.75])bx(.07,.06,2.9,dkg,-.13,.25+i*.27,z,g);
  for(let i=0;i<=8;i++)bx(.2,h-.1,.11,hullM,.16,.05,lerp(-w+.06,w-.06,i/8),g);for(let i=0;i<=5;i++)bx(.17,.11,w*2,hullM,.16,lerp(.03,h-.14,i/5),0,g);
  bx(.3,.14,w*2+.1,steel,.02,h-.04,0,g);SD.forEach(s=>bx(.3,h-.3,.09,trim,-.05,.1,s*(w+.02),g));for(let i=0;i<8;i++){const o=cy(.15,.15,.5,steel,0,0,lerp(-w+.4,w-.4,i/7),g,8);o.rotation.x=PI/2;o.position.y=0}
  // folding tip flaps
  for(const z of[-2.4,0,2.4])bx(.1,.55,2.2,trim,.1,h+.08,z,g)},g);
 bx(.03,.32,4.6,tm,.275,h-.72,0,g);
 // hydraulic rams and hoist wires from the hull heads
 SD.forEach(s=>fuse(()=>{const a=[9.6,4.95,s*3.98],b=[13.05,6.05,s*3.68];bar(a,[11.4,5.52,s*3.82],.1,trim,root,8);bar([11.4,5.52,s*3.82],b,.055,steel,root,8);bx(.55,.6,.45,trim,9.5,4.6,s*4.08);bx(.25,.25,.25,dkg,13.02,5.92,s*3.64)}))}
// ---- inner walls: lift guide columns with their rams, wheel guards, ladders, chain racks, hose stations, lamps
strake(-13.9,11.6,LD+.25,LD+.45,rub,.09,-1);
fuse(()=>range(-13.4,11.2,1.37,x=>strake(x,x+.09,LD+.05,4.5,trim,.05,-1)));
SD.forEach(s=>{[-10.9,-4.4,2.6,8.7].forEach(x=>fuse(()=>{const z=s*(IW-.1);bx(.75,2.5,.2,trim,x,LD-.1,z);for(const d of[-.24,.24])bx(.1,2.6,.14,steel,x+d,LD-.05,s*(IW-.25));cy(.1,.1,2.1,steel,x,LD,s*(IW-.27),root,10);cy(.16,.16,.75,dkg,x,4.3,s*(IW-.27),root,10);bx(.95,.42,.62,sup,x,4.62,s*(IW+.02));bx(1.0,.05,.68,trim,x,5.03,s*(IW+.02));bx(.35,.1,.3,lid,x,5.08,s*(IW+.05))}));
 [-7.4,5.7].forEach(x=>fuse(()=>{for(const d of[-.2,.2])bar([x+d,LD,s*(IW-.1)],[x+d,5.5,s*(IW-.1)],.022,wire);for(let i=0;i<7;i++)bx(.4,.03,.03,wire,x,LD+.3+i*.3,s*(IW-.1))}));
 [-12.4,-8.6,-1.1,4.3].forEach(x=>fuse(()=>{bx(.8,.06,.12,trim,x,4.15,s*(IW-.08));for(let i=0;i<5;i++){bar([x-.3+i*.15,4.15,s*(IW-.12)],[x-.3+i*.15,3.35+(i%2)*.12,s*(IW-.12)],.022,steel);bx(.06,.09,.05,dkg,x-.3+i*.15,3.3+(i%2)*.12,s*(IW-.12))}}));
 [-6.1,1,7].forEach(x=>fuse(()=>{bx(.42,.5,.14,trim,x,3.5,s*(IW-.07));bx(.34,.4,.16,buoyM,x,3.55,s*(IW-.08));bx(.24,.12,.12,white,x+.6,4.3,s*(IW-.08))}));
});
// ---- walkways on the hull tops: bulwark at the bow, rails, bollards, hatches, vents, lockers, fenders
strake(10.6,X1,x=>DY(x),x=>DY(x)+.6*clamp((x-10.5)/1.2),sup,.02);{const o=[],c=[],X=[10.6,11.7,12.2,14,14.72],h=x=>.6*clamp((x-10.5)/1.2);SD.forEach(s=>{for(let i=0;i<4;i++){const f=(x,y,d=.05)=>[x,DY(x)+y,s*(CZ+Math.max(0,HW(x,4.9,1)-d))],r=[f(X[i],0),f(X[i+1],0),f(X[i+1],h(X[i+1])),f(X[i],h(X[i]))];s<0?quad(o,...r):quad(o,...r.reverse());const q=[f(X[i],h(X[i])+.01,-.05),f(X[i+1],h(X[i+1])+.01,-.05),f(X[i+1],h(X[i+1])+.01,.1),f(X[i],h(X[i])+.01,.1)];quad(c,...(s>0?q:q.reverse()))}});mesh(o,trim);mesh(c,dkg)}
SD.forEach(s=>{const run=(a,b,e,n=3,h=1)=>rail(Array.from({length:n+1},(_,i)=>{const x=lerp(a,b,i/n);return[x,DY(x)-.01,s*(CZ+e*(HW(x,4.55,e)-.08))]}),h,wire,1.4,.022);
 run(-14.4,10.4,1,8);run(-14.4,-11.5,-1,2);run(-10.3,-7.8,-1,2);run(5.9,8.1,-1,2);run(10.4,12.4,-1,2);rail([[-14.45,4.6,s*(CZ-1.1)],[-14.45,4.6,s*(CZ+1.1)]],1,wire,1.1,.022);
 for(const x of[-13.5,-8.8,4.2,10.2]){fuse(()=>{const z=s*(CZ+.72),y=DY(x);bx(.8,.05,.32,dkg,x,y,z);for(const d of[-.22,.22]){cy(.1,.11,.32,steel,x+d,y+.03,z,root,8);cy(.14,.14,.05,steel,x+d,y+.34,z,root,8)}})}
 for(const[x,z]of[[-12.6,-.3],[7.2,.1],[11.4,0]])fuse(()=>{const y=DY(x);bx(.85,.14,.8,trim,x,y-.02,s*CZ+z);bx(.72,.06,.67,lid,x,y+.12,s*CZ+z);bx(.05,.05,.42,steel,x-.26,y+.18,s*CZ+z)});
 for(const x of[-11.2,5.6,9.2])fuse(()=>{const y=DY(x),z=s*(CZ+.2);cy(.13,.15,.55,trim,x,y-.02,z,root,8);cy(.26,.23,.16,trim,x,y+.5,z,root,10)});
 for(const x of[-9.7,8.2])fuse(()=>{const z=s*(CZ+.25);bx(1.15,.5,.5,trim,x,4.58,z);bx(1.2,.05,.55,sup,x,5.07,z);for(const d of[-.38,.38])bx(.08,.12,.02,dkg,x+d,4.94,z+s*.26)});
 fuse(()=>[-12,-7,-1.5,3.4].forEach(x=>{const z=s*(CZ+HW(x,2.5,1)+.05);cy(.1,.1,.95,blk0,x,2.15,z,root,8);cy(.05,.1,.15,blk0,x,3.1,z,root,8);cy(.1,.05,.15,blk0,x,2,z,root,8);bar([x,3.2,z],[x,4.62,s*(CZ+1.28)],.016,wire,root,4)}));
 fuse(()=>{const x=12.95,y=DY(x);cy(.2,.24,.3,trim,x,y-.02,s*CZ,root,10);cy(.28,.28,.08,steel,x,y+.26,s*CZ,root,12);bar([x+.2,y+.1,s*CZ],[14.2,DY(14.2)+.05,s*CZ],.03,steel);bar([14.3,DY(14.3),s*CZ],[14.35,DY(14.3)+1.5,s*CZ],.025,wire);cy(.05,.05,.12,mats.lamp,14.35,DY(14.3)+1.5,s*CZ,root,8)})});
// ---- helpers for the two houses, built in the hull's own frame
const pane=F((b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,dkg,.04);hang(b,f,u,y+.05,w-.1,h-.1,glz,.065)});
const door=F((b,f,u,y)=>{hang(b,f,u,y,.8,1.75,trim,.05);hang(b,f,u,y+.06,.7,1.63,sup,.08);hang(b,f,u+.26,y+.8,.05,.2,steel,.13);hang(b,f,u,y+1.15,.3,.3,glz,.1)});
const louv=F((b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,trim,.05);const n=Math.round(h/.13);for(let i=0;i<n;i++)hang(b,f,u,y+.05+i*(h-.08)/n,w-.12,.045,dkg,.09)});
const ribs=F((b,x0,x1,n)=>SD.forEach(s=>{for(let i=0;i<=n;i++){const x=lerp(x0,x1,i/n);bar([x,b.y0+.05,s*(b.Z(b.y0+.05)+.004)],[x,b.y1-.05,s*(b.Z(b.y1-.05)+.004)],.016,seam,b.p)}}));
const mg=(x,y,z,s,n)=>{const g=N(group(x,y,z),'mg_'+n);fuse(()=>{cy(.2,.24,.07,trim,0,0,0,g,12);cy(.06,.09,.9,sup,0,.05,0,g,10);const t=group(0,.97,0,g);t.rotation.y=-s*.35;SD.forEach(k=>bx(.12,.16,.03,trim,0,0,k*.08,t));bx(.62,.13,.11,dkg,-.12,.08,0,t);tube(.036,.034,.42,tubeM,.18,.145,0,t,8);tube(.02,.018,.66,tubeM,.58,.145,0,t,8);tube(.032,.032,.12,dkg,1.2,.145,0,t,8);bx(.24,.2,.13,can,-.08,.03,.18,t);bx(.03,.05,.26,blk0,-.5,.12,0,t);SD.forEach(k=>{bar([-.48,.12,k*.1],[-.62,.06,k*.1],.016,blk0,t);const q=group(.3,-.1,k*.2,t);q.rotation.y=-k*.25;bx(.025,.62,.32,sup,0,0,0,q);bx(.035,.03,.34,trim,0,.6,0,q);bar([0,.02,0],[.3,.1,k*.15],.018,trim,t)})},g)};
// ---- starboard: bridge house, glazed wheelhouse on top that looks over the load deck
{const g=group(0,0,CZ-.2),A=blk(-4.9,2.5,1.1,4.56,6.62,sup,.1,.7,.06,[.35,.08],g),B=blk(-3.3,1.85,1.32,6.58,7.32,sup,-.05,-.08,-.03,[.35,.1],g),W=blk(-3.35,1.93,1.35,7.28,8.42,sup,-.04,-.3,-.08,[.35,.1],g);
 roof(A,fd,.04,.08);bx(5.2,.12,2.6,trim,-.7,6.52,0,g);plate(W.o(-3.62,2.72,1.62),8.4,8.56,sup,g,.03);plate(W.o(-3.45,2.4,1.42),8.54,8.6,fd,g,0);ribs(A,-4.4,1.4,6);
 for(const z of[-.52,.52])pane(W,'F',z,7.34,.98,.98);SD.forEach(s=>{const q=wallAt(W,1,s,7.84);g.add(q.parent);fuse(()=>{bx(.05,.98,.34,dkg,0,-.49,0,q);bx(.075,.86,.25,glz,0,-.43,0,q)})});
 for(const f of'SP')for(const[u,w]of[[1.05,1.05],[-.1,1.05],[-1.25,1.05],[-2.45,1.05]])pane(W,f,u,7.34,w,.98);for(const z of[-.6,.6])pane(W,'A',z,7.4,1,.85);
 fuse(()=>{for(const z of[-.52,.52]){const q=group(W.F(8.2)+.08,8.2,z,g);q.rotation.z=-.26;bx(.025,.65,.03,blk0,0,-.6,.08,q)}for(const f of'SP'){hang(A,f,-1.2,6.3,6.6,.06,trim,.06);hang(B,f,-.7,6.72,4.6,.05,trim,.05)}hang(B,'F',0,6.75,2,.05,trim,.05)});
 door(A,'S',-3.7,4.66);door(A,'P',.4,4.66);door(A,'A',0,4.66);louv(A,'S',-2.2,5.1,1.2,.95);louv(A,'P',-3.6,5.1,1.2,.95);for(const u of[-.6,.5])fuse(()=>{for(const f of'SP'){if(f=='P')continue;hang(A,f,u,5.45,.5,.5,trim,.04);hang(A,f,u,5.5,.4,.4,glz,.06)}});pane(A,'F',0,5.35,.9,.55);
 fuse(()=>{for(const d of[-.2,.2])bar([-5.0,4.6,.62+d],[-4.85,7.45,.62+d],.022,wire,g);for(let i=0;i<8;i++)bx(.04,.03,.4,wire,-4.96+i*.015,4.9+i*.3,.62,g);hang(A,'S',1.3,4.9,.4,.5,trim,.18);hang(A,'S',1.3,4.95,.3,.4,buoyM,.2);hang(A,'P',-1.4,5.7,.3,.12,white,.12);hang(A,'S',-3.0,6.0,.2,.14,white,.14)});
 rail([[-3.5,6.64,1.0],[-4.72,6.64,1.0],[-4.72,6.64,-1.0],[-3.5,6.64,-1.0]].map(([x,y,z])=>[x,y,z+CZ-.2]),.85,wire,.62,.02);
 bx(1.7,.03,1.7,tm,1.2,8.6,0,g);
 // mast: raked pole tower, navigation radars, dome, whips
 fuse(()=>{SD.forEach(s=>{bar([-3.2,8.55,s*.62],[-2.75,10.3,s*.22],.06,sup,g,6);bar([-1.7,8.55,s*.55],[-2.35,10.3,s*.22],.05,sup,g,6);bar([-3,9.35,s*.45],[-2.02,9.35,s*.41],.03,trim,g)});bx(1,.07,.95,trim,-2.5,10.28,0,g);bx(.75,.05,.5,trim,-1.75,9.55,0,g);bar([-2.3,9.45,0],[-1.45,9.53,0],.04,trim,g);bar([-2.8,10.3,0],[-2.9,12.4,0],.045,trim,g,6);bar([-2.85,11.4,-.85],[-2.85,11.4,.85],.03,trim,g);bar([-2.88,12,-.4],[-2.88,12,.4],.024,trim,g);
  SD.forEach(s=>{cy(.02,.02,.7,dkg,-2.85,11.4,s*.82,g,5);cy(.055,.06,.16,mats.lamp,-2.88,12,s*.38,g,8);cy(.05,.05,.12,dkg,-2.85,11.2,s*.5,g,6)});for(const y of[10.6,10.9])cy(.06,.06,.13,mats.lamp,-2.72,y,0,g,8);cy(.055,.055,.12,white,-2.9,12.38,0,g,8)});
 {const r=N(group(-2.35,10.35,0,g),'radar_1');r.rotation.y=.5;fuse(()=>{cy(.14,.18,.24,sup,0,0,0,r,12);bx(.14,.15,1.9,white,0,.24,0,r);bx(.05,.1,1.8,trim,-.09,.265,0,r)},r)}{const r=N(group(-1.6,9.6,0,g),'radar_2');r.rotation.y=-.4;fuse(()=>{cy(.1,.13,.16,sup,0,0,0,r,12);bx(.11,.12,1.1,white,0,.16,0,r)},r)}
 SD.forEach(s=>{fuse(()=>{cy(.13,.16,.18,trim,-.6,8.58,s*1.1,g,10)});ball(.24,dome,-.6,8.96,s*1.1,g);bar([-3.3,8.55,s*1.2],[-3.7,12,s*1.35],.016,dkg,g);const h=group(2.1,8.58,s*1.05,g);fuse(()=>{cy(.04,.05,.16,trim,0,0,0,h,6);const o=cy(.15,.15,.22,trim,0,0,0,h,12);o.rotation.z=PI/2;o.position.y=.32;bx(.02,.22,.22,mats.lamp,.115,.21,0,h)})});
 fuse(()=>{cy(.14,.18,.22,trim,.6,8.58,0,g,12);bx(.12,.34,.46,trim,.6,8.78,0,g)});ball(.2,sup,.64,9.02,0,g);bx(.04,.15,.2,glz,.83,8.95,0,g);bx(.24,.13,.08,M(0x2d6a48),1.2,8.56,1.6,g)}
// ---- port: engine-room house with intakes, exhaust stack and a light crane
{const g=group(0,0,-CZ+.02),A=blk(-7.4,.9,1.1,4.56,6.5,sup,.12,.5,.06,[.35,.08],g),C=blk(-5.6,-3.4,.78,6.46,7.7,sup,.15,.35,.08,[.25,.08],g);roof(A,fd,.04,.08);ribs(A,-6.8,.2,7);
 for(const f of'SP'){louv(A,f,-6.4,5.05,1.3,1.05);louv(A,f,-4.9,5.05,1.3,1.05);louv(C,f,-4.5,6.75,1.3,.65);fuse(()=>{hang(A,f,-3.4,6.2,7,.06,trim,.06);hang(A,f,.1,5.3,.45,.45,trim,.04);hang(A,f,.1,5.35,.35,.35,glz,.06)})}door(A,'P',-2.2,4.66);door(A,'S',-1.2,4.66);door(A,'F',0,4.66);door(A,'A',0,4.66);louv(A,'P',-.95,5.05,1,.95);
 fuse(()=>{bx(1.75,.08,1.25,trim,-4.45,7.68,0,g);for(const z of[-.32,.32])for(const x of[-4.9,-4.15]){const o=tube(.17,.17,.7,tubeM,x-.35,7.98,z,g,12);o.rotation.z=-PI/2+.7;cy(.14,.14,.02,blk0,x-.27,8.19,z,g,10).rotation.z=.7}bx(1.5,.12,1.4,trim,-2.3,6.5,0,g);for(let i=0;i<8;i++)bx(.1,.05,1.25,dkg,-2.9+i*.17,6.62,0,g);bx(.8,.42,.9,sup,-6.6,6.5,0,g);bx(.86,.05,.96,trim,-6.6,6.92,0,g)});
 bx(1.1,.03,1.6,tm,-.55,6.55,0,g);rail([[.2,6.52,-6.1],[-7.1,6.52,-6.1],[-7.1,6.52,-4.2]],.85,wire,1.2,.02);
 fuse(()=>{for(const x of[-1.4,-.0]){cy(.16,.18,.4,trim,x,6.5,-.8,g,8);cy(.27,.24,.14,trim,x,6.86,-.8,g,10)}cy(.26,.32,.6,sup,2.3,4.58,.1,g,12);cy(.17,.2,1.5,sup,2.3,5.15,.1,g,10);bar([2.3,6.55,.1],[4.9,7.35,.35],.12,sup,g,6);bar([4.9,7.35,.35],[6.6,7.05,.75],.08,trim,g,6);bar([2.35,5.6,.1],[3.7,6.9,.22],.055,steel,g);bar([6.6,7.05,.75],[6.6,5.9,.75],.014,dkg,g);bx(.14,.2,.1,dkg,6.6,5.74,.75,g);bx(.4,.5,.3,trim,2.2,5.2,-.3,g)});
 bx(.24,.13,.08,M(0x7a2d27),.5,6.5,-1.0,g)}
// rafts, ring buoys, floodlights over the deck, whips and the two 12.7 mm guns
fuse(()=>[[-6.3,1],[-7.8,1],[3.9,-1.0],[-9.0,-1]].forEach(([x,s])=>{const z=s*(CZ-.45);tube(.3,.3,1.2,white,x-.6,5.05,z,root,12);for(const d of[.15,.6,1.05]){tube(.31,.31,.05,dkg,x-.62+d,5.05,z,root,12);bx(.06,.35,.6,trim,x-.6+d,4.57,z)}}));
SD.forEach((s,i)=>{mg(6.7,DY(6.7),s*(CZ+.55),s,i+1);const x=s>0?3.35:-10.6,o=add(new T.TorusGeometry(.32,.065,6,16),buoyM,x,5.25,s*(CZ+1.2));bx(.12,.16,.1,trim,x,5.52,s*(CZ+1.16));bar([x,4.6,s*(CZ+1.16)],[x,5.6,s*(CZ+1.16)],.022,wire);
 for(const x2 of[-11.6,9.9])fuse(()=>{bar([x2,DY(x2),s*(CZ-1)],[x2,DY(x2)+2.3,s*(CZ-1)],.05,trim,root,6);const q=group(x2,DY(x2)+2.3,s*(CZ-1.05));q.rotation.x=s*.5;bx(.4,.26,.2,trim,0,-.05,0,q);bx(.34,.2,.03,mats.lamp,0,-.02,-s*.11,q)});
 bar([-13.9,4.6,s*(CZ+.9)],[-14.5,8.2,s*(CZ+1)],.016,dkg)});
}});
