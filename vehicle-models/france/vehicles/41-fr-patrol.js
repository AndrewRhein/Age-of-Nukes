// French coastal patrol boat, 23 m. 1 unit = 1 m: 22.8 m long, 5.6 m beam, 1.5 m draft.
// Flared bow with a long foredeck, forward-raked bridge windows, 20 mm gun forward, two 12.7 mm guns behind the bridge, inflatable on a stern ramp.
registerVehicle({ id:'fr-patrol', nation:'France', name:'Vedette côtière Iroise', role:'Coastal patrol boat with a 20 mm gun, two machine guns and a fast inflatable', naval:true, draft:1.5,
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
const loft=(S,m,p=root,c=.35)=>{const o=[],R=S.map(([x,a,b,w])=>{const h=(b-a)*c,k=w*(1-c);return[[x,a,k],[x,a+h,w],[x,b-h,w],[x,b,k],[x,b,-k],[x,b-h,-w],[x,a+h,-w],[x,a,-k]]});
 for(let i=0;i<R.length-1;i++)for(let j=0;j<8;j++){const k=(j+1)%8;quad(o,R[i][j],R[i+1][j],R[i+1][k],R[i][k])}
 for(let j=1;j<7;j++){o.push(...R[0][0],...R[0][j],...R[0][j+1]);const e=R[R.length-1];o.push(...e[0],...e[j+1],...e[j])}return mesh(o,m,p)};
// Marine nationale: light cool grey sides and houses, dark grey weather decks, black boot-top
const hullM=paint(0x8b9599),sup=paint(0x949da1),deck=paint(0x3a4246),fd=paint(0x2f3538),low=paint(0x5c2a24),trim=paint(0x747e83),dkg=paint(0x434b50),lid=paint(0x646e73),can=paint(0x868f93),
 white=M(0xcfd1cd),blk0=M(0x1d2022),wire=M(0x7d878c),seam=M(0x79838a),gl=mats.glass,dome=M(0xb4b9b7,{flatShading:false}),steel=mats.steel,rub=M(0x24282a),
 glz=M(0x16242c,{roughness:.2,metalness:.3}),tubeM=M(0x3a4044),buoyM=M(0x9c5a34),pad=M(0x2c3133);
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.x1:b.x0)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
let rn=0;
// ---- hull stations: x, keel y, chine y, chine z, knuckle y, knuckle z, deck y, deck z. Straight runs between them keep the sides faceted
const ST=[[-11.2,.72,1.22,2.42,2.12,2.68,2.75,2.6],[-6,.3,1.14,2.56,2.12,2.8,2.75,2.72],[-1,.04,1.16,2.5,2.2,2.8,2.85,2.74],[3.4,0,1.42,2.12,2.38,2.64,3.12,2.7],[6.6,.22,1.86,1.42,2.7,2.12,3.48,2.44],[9,.86,2.44,.76,3.14,1.32,3.84,1.8],[10.6,1.94,3,.3,3.6,.62,4.12,.98],[11.5,3.02,3.44,.05,3.98,.12,4.3,.2]];
const X0=ST[0][0],X1=11.5,WL=1.5;
const L=x=>{x=Math.max(ST[0][0],Math.min(X1,x));let i=0;while(i<ST.length-2&&x>ST[i+1][0])i++;const a=ST[i],b=ST[i+1],t=(x-a[0])/(b[0]-a[0]);return a.map((v,k)=>lerp(v,b[k],t))};
const DY=x=>L(x)[6],DZ=x=>L(x)[7],ZY=(x,y)=>{const[,k,cy_,cz,ky,kz,dy,dz]=L(x);return y<=k?0:y<cy_?cz*(y-k)/(cy_-k):y<ky?lerp(cz,kz,(y-cy_)/(ky-cy_)):lerp(kz,dz,Math.min(1,(y-ky)/(dy-ky)))};
const XS=[...ST.map(s=>s[0])];
// strip of plating between two heights, both sides; heights may follow the lines
const fy=v=>typeof v=='function'?v:()=>v;
const strake=(x0,x1,ya,yb,m,off=0,only=0)=>{const A=fy(ya),B=fy(yb),X=[x0,...XS.filter(v=>v>x0+.01&&v<x1-.01),x1];for(const s of SD){if(only&&only!=s)continue;const o=[];
 for(let i=0;i<X.length-1;i++){const p=(x,y,d)=>[x,y,s*(ZY(x,y)+d)],a=X[i],b=X[i+1],q=[[a,A(a)],[b,A(b)],[b,B(b)],[a,B(a)]],f=(...r)=>s>0?quad(o,...r):quad(o,...r.reverse());
  f(...q.map(([x,y])=>p(x,y,off)));if(off){f(p(a,B(a),off),p(b,B(b),off),p(b,B(b),-.02),p(a,B(a),-.02));f(p(a,A(a),-.02),p(b,A(b),-.02),p(b,A(b),off),p(a,A(a),off))}}
 if(off)for(const[x,k]of[[x0,-1],[x1,1]]){const r=[[x,A(x),s*(ZY(x,A(x))-.02)],[x,A(x),s*(ZY(x,A(x))+off)],[x,B(x),s*(ZY(x,B(x))+off)],[x,B(x),s*(ZY(x,B(x))-.02)]];k*s<0?quad(o,...r):quad(o,...r.reverse())}
 mesh(o,m)}};
const at=k=>x=>L(x)[k];
strake(X0,X1,at(1),at(2),low);strake(X0,X1,at(2),at(4),hullM);strake(X0,X1,at(4),at(6),hullM);
strake(X0,9.2,x=>Math.min(L(x)[2],WL-.12),x=>Math.max(Math.min(L(x)[2]+.02,WL+.1),WL+.09),rub,.012);
strake(X0,X1,x=>DY(x)-.09,x=>DY(x)+.03,trim,.06);strake(X0,8.9,x=>L(x)[2]+.24,x=>L(x)[2]+.31,trim,.06);
// rubber belting along the knuckle, held by clamps
strake(X0,8.8,x=>L(x)[4]-.055,x=>L(x)[4]+.055,rub,.1);fuse(()=>range(-10.9,8.4,.92,x=>strake(x,x+.07,x=>L(x)[4]-.075,x=>L(x)[4]+.075,dkg,.12)));
strake(X0+.15,4.9,x=>DY(x)-.3,x=>DY(x)-.2,tm,.05);strake(7,11.2,x=>DY(x)-.3,x=>DY(x)-.2,tm,.05);
// ---- weather deck in facets that follow the sheer, open at the stern for the boat ramp
const RX=-5.9,RW=1.22,rampY=x=>lerp(1.36,2.5,(x-X0)/(RX-X0));
{const o=[],X=[...XS,RX].sort((a,b)=>a-b),f=(x,z)=>[x,DY(x),z];for(let i=0;i<X.length-1;i++){const a=X[i],b=X[i+1];(b<=RX?[[RW,1],[RW,-1]]:[[0,1],[0,-1]]).forEach(([w,s])=>{const q=[f(a,s*DZ(a)),f(b,s*DZ(b)),f(b,s*w),f(a,s*w)];quad(o,...(s>0?q:q.reverse()))})}mesh(o,deck)}
{const o=[],p=[];SD.forEach(s=>{const q=[[X0,rampY(X0),s*RW],[RX,rampY(RX),s*RW],[RX,DY(RX),s*RW],[X0,DY(X0),s*RW]];quad(o,...(s<0?q:q.reverse()))});quad(o,[RX,rampY(RX),-RW],[RX,DY(RX),-RW],[RX,DY(RX),RW],[RX,rampY(RX),RW]);mesh(o,hullM);
 quad(p,[X0,rampY(X0),RW],[RX,rampY(RX),RW],[RX,rampY(RX),-RW],[X0,rampY(X0),-RW]);mesh(p,fd);
 const t=[],s=ST[0];SD.forEach(k=>{const z=v=>v*k,A=[[X0,rampY(X0),z(RW)],[X0,s[6],z(RW)],[X0,s[6],z(s[7])],[X0,s[4],z(s[5])],[X0,s[2],z(s[3])],[X0,s[1]+.27,z(RW)]];for(let i=1;i<5;i++)t.push(...(k>0?[...A[0],...A[i+1],...A[i]]:[...A[0],...A[i],...A[i+1]]))});quad(t,[X0,s[1],0],[X0,s[1]+.27,RW],[X0,rampY(X0),RW],[X0,rampY(X0),0]);quad(t,[X0,s[1],0],[X0,rampY(X0),0],[X0,rampY(X0),-RW],[X0,s[1]+.27,-RW]);mesh(t,hullM)}
fuse(()=>{const a=Math.atan2(1.14,RX-X0);SD.forEach(s=>{const r=bx(5.3,.07,.12,steel,-8.55,rampY(-8.55)-.02,s*.62);r.rotation.z=a;for(let i=0;i<9;i++){const x=-11+i*.6,o=cy(.055,.055,.2,rub,x,0,s*.62,root,8);o.rotation.x=PI/2;o.position.y=rampY(x)+.09}
  bx(5.2,.07,.16,trim,-8.55,2.75,s*(RW+.04));bx(.12,1.35,.14,trim,-11.22,1.42,s*(RW+.06))});for(let i=0;i<8;i++)bx(.05,.03,2.3,dkg,-10.9+i*.62,rampY(-10.9+i*.62)+.005,0)});
const deckPad=(x0,x1,z0,z1,m,h=.02)=>{const o=[],X=[x0,...XS.filter(v=>v>x0+.01&&v<x1-.01),x1];for(let i=0;i<X.length-1;i++){const a=X[i],b=X[i+1],f=(x,z)=>[x,DY(x)+h,Math.max(-DZ(x)+.14,Math.min(DZ(x)-.14,z))];quad(o,f(a,z1),f(b,z1),f(b,z0),f(a,z0))}mesh(o,m)};
deckPad(5.1,9.6,-1.25,1.25,fd);deckPad(8.75,9.1,-2.4,2.4,tm,.03);SD.forEach(s=>{for(let i=0;i<9;i++){const x=-4.9+i*1.05;deckPad(x,x+.8,s>0?2.12:-2.52,s>0?2.52:-2.12,fd)}});
// solid bulwark round the bow, with a cap and inner stays
strake(7.4,X1,x=>DY(x),x=>DY(x)+.42*clamp((x-7.3)/1.4),sup,.02);{const X=[7.4,8.8,9,10.6,11.5],h=x=>.42*clamp((x-7.3)/1.4),o=[],c=[];SD.forEach(s=>{for(let i=0;i<4;i++){const f=(x,y,d=.06)=>[x,DY(x)+y,s*(DZ(x)-d)],r=[f(X[i],0),f(X[i+1],0),f(X[i+1],h(X[i+1])),f(X[i],h(X[i]))];s<0?quad(o,...r):quad(o,...r.reverse());const q=[f(X[i],h(X[i])+.015,-.05),f(X[i+1],h(X[i+1])+.015,-.05),f(X[i+1],h(X[i+1])+.015,.1),f(X[i],h(X[i])+.015,.1)];quad(c,...(s>0?q:q.reverse()))}
 fuse(()=>range(8.2,10.9,.55,x=>bar([x,DY(x),s*(DZ(x)-.28)],[x,DY(x)+h(x)-.02,s*(DZ(x)-.08)],.02,trim)))});mesh(o,trim);mesh(c,dkg)}
bx(.12,.75,.16,rub,11.55,3.55,0);
// ---- hull side: frames, scuppers, exhausts, discharge pipes, draught marks, anchor pocket, number
fuse(()=>{range(-10.6,8.2,1.02,x=>{strake(x,x+.03,x=>L(x)[2]+.33,x=>L(x)[4]-.1,seam,.01);strake(x+.4,x+.43,x=>L(x)[4]+.1,x=>DY(x)-.32,seam,.01)});for(let i=0;i<11;i++){const x=-9.8+i*1.6;strake(x,x+.2,x=>DY(x)-.17,x=>DY(x)-.12,blk0,.065)}
 for(const x of[-10.4,-9.5]){strake(x,x+.55,1.6,1.9,trim,.05);strake(x+.07,x+.48,1.65,1.85,blk0,.07)}for(const x of[-3.4,-2.9,.6,2.8])strake(x,x+.13,1.86,1.99,dkg,.04);
 for(let i=0;i<5;i++){strake(-11.1,-10.95,1.12+i*.13,1.17+i*.13,white,.014);strake(8.75,8.9,2.35+i*.12,2.4+i*.12,white,.014)}
 [-4.6,-3.6,3.2,4.4,5.4].forEach(x=>{strake(x,x+.34,x=>L(x)[4]-.55,x=>L(x)[4]-.26,trim,.03);strake(x+.05,x+.29,x=>L(x)[4]-.51,x=>L(x)[4]-.3,glz,.045)});
 strake(9.35,9.95,x=>L(x)[4]-.02,x=>L(x)[4]+.36,dkg,.03);strake(9.6,9.7,x=>L(x)[4]-.12,x=>L(x)[4]+.3,steel,.1);strake(9.42,9.88,x=>L(x)[4]-.12,x=>L(x)[4]-.03,steel,.09)});
const num=(str,x,y,h)=>SD.forEach(s=>{let W=0;segs(str,h,(a,b)=>W=Math.max(W,b));[[.035,-.035,blk0,.055],[0,0,white,.07]].forEach(([e,g,m,t])=>fuse(()=>segs(str,h,(a,b,c,d)=>{const X=(s>0?x+a:x+W-b)+e,Y=v=>q=>L(q)[4]+y+v+g;strake(X,X+b-a,Y(c),Y(d),m,t,s)})))});
num('623',5.25,.12,.5);
// ---- running gear under water: two shafts, brackets, propellers, rudders, bilge keels
SD.forEach(s=>{bar([-10.1,.42,s*1.25],[-6.2,.72,s*1.2],.06,steel);bar([-9.9,.44,s*1.25],[-9.8,1.0,s*1.5],.05,low);fuse(()=>{tube(.1,.13,.3,steel,-10.4,.41,s*1.25);for(let i=0;i<5;i++){const q=group(-10.25,.41,s*1.25);q.rotation.x=i*PI*.4;bx(.05,.36,.26,steel,0,.04,0,q).rotation.y=.5}});bx(.5,.85,.07,low,-10.8,.12,s*1.25)});
// ---- cabin trunk, wheelhouse and its forward-raked window band, roof with a visor
const D0=2.72,TR=blk(-5.2,4.9,1.98,D0,4.4,sup,.12,1.25,.14,[.6,.1]),WH=blk(-1.95,3.15,1.78,4.34,5.18,sup,.04,.36,.07,[.6,.08]),WB=blk(-1.9,2.72,1.7,5.14,5.98,sup,-.02,-.34,-.07,[.58,.08]);
roof(TR,fd,.03,.1);plate(WB.o(-2.2,3.42,1.98),5.96,6.1,sup,root,.03);plate(WB.o(-2.02,3.1,1.76),6.08,6.13,fd,root,0);
fuse(()=>{hang(WH,'F',0,5.02,2.5,.06,trim,.08);['S','P'].forEach(f=>hang(WH,f,.6,5.02,3.9,.06,trim,.06));bx(.06,.09,2.6,trim,3.42,5.98,0)});
const pane=F((b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,dkg,.035);hang(b,f,u,y+.045,w-.09,h-.09,glz,.055)});
[-.86,0,.86].forEach(z=>pane(WB,'F',z,5.2,.82,.7));SD.forEach(s=>{const q=wallAt(WB,1,s,5.55);fuse(()=>{bx(.045,.7,.62,dkg,0,-.35,0,q);bx(.065,.61,.53,glz,0,-.305,0,q)})});
['S','P'].forEach(f=>{const s=f=='S'?1:-1;[[1.62,.86],[.68,.86],[-1.2,.86]].forEach(([u,w])=>pane(WB,f,u,5.2,w,.7));
 // sliding bridge door on a rail, reached by steps from the side deck
 fuse(()=>{hang(WH,f,-.26,4.42,.84,.74,trim,.03);hang(WH,f,-.26,4.46,.76,.7,sup,.05);hang(WB,f,-.26,5.15,.84,.8,trim,.03);hang(WB,f,-.26,5.17,.76,.74,sup,.05);hang(WB,f,-.26,5.27,.6,.56,glz,.07);hang(WH,f,.06,4.86,.05,.16,steel,.1);hang(WB,f,-.7,5.9,1.8,.05,dkg,.09)});
 // trunk: portholes, door, louvres, handrails, frames, first-aid and fire lockers
 [2.75,1.75,.75,-.25].forEach(u=>fuse(()=>{hang(TR,f,u,3.42,.56,.42,trim,.035);hang(TR,f,u,3.47,.46,.32,glz,.055)}));
 fuse(()=>{hang(TR,f,-1.35,2.85,.8,1.42,trim,.03);hang(TR,f,-1.35,2.9,.72,1.32,sup,.05);hang(TR,f,-1.08,3.5,.05,.18,steel,.1);hang(TR,f,-1.35,3.75,.3,.3,glz,.07);for(const y of[3,3.9])hang(TR,f,-1.72,y,.1,.08,dkg,.09)});
 for(const u of[-3,-4.25])fuse(()=>{hang(TR,f,u,3.12,1,.95,trim,.03);for(let i=0;i<9;i++)hang(TR,f,u,3.17+i*.1,.92,.035,dkg,.07)});
 fuse(()=>{for(const x of[3.28,2.25,1.25,.25,-.82,-1.9,-3.62,-4.9])bar([x,2.8,s*(TR.Z(2.8)+.004)],[x,4.36,s*(TR.Z(4.36)+.004)],.013,seam);hang(TR,f,-.6,4.26,8.2,.05,trim,.05);hang(TR,f,-.6,3.98,8.2,.02,seam,.02)});
 fuse(()=>{hang(TR,f,-2.22,3.1,.32,.5,trim,.16);hang(TR,f,-2.22,3.14,.26,.42,lid,.18);hang(TR,f,3.55,3.3,.3,.3,trim,.14);hang(TR,f,.25,4.06,.16,.12,white,.12);hang(TR,f,-3.62,4.06,.16,.12,white,.12);tube(.05,.05,.5,buoyM,-.1,3.95,s*(TR.Z(3.95)+.1),root,8)});
 bar([-4.9,4.62,s*1.72],[-2.2,4.62,s*1.72],.018,wire);fuse(()=>range(-4.9,-2.2,.9,x=>bar([x,4.38,s*1.72],[x,4.62,s*1.72],.014,wire,root,4)));
 fuse(()=>{bar([.95,3.05,s*2.02],[.95,4.9,s*1.86],.018,wire);bar([.55,3.05,s*2.02],[.55,4.9,s*1.86],.018,wire);for(let i=0;i<5;i++)bar([.55,3.2+i*.33,s*(2-.03*i)],[.95,3.2+i*.33,s*(2-.03*i)],.014,wire)})});
fuse(()=>{for(const z of[-.8,0,.95]){const g=group(WB.F(5.9)+.07,5.86,z);g.rotation.z=-.37;bx(.02,.02,.05,dkg,0,0,0,g);bx(.02,.5,.025,blk0,0,-.5,.05,g)}});
// trunk front: forward hatch, tread strips, headlight boxes
fuse(()=>{const a=Math.atan(1.25/1.68),g=group(TR.F(3.85),3.85,0);g.rotation.z=a;bx(.05,.75,.75,trim,0,-.4,0,g);bx(.07,.65,.65,sup,0,-.35,0,g);bx(.09,.3,.3,glz,0,-.18,0,g);SD.forEach(s=>{for(let i=0;i<6;i++)bx(.05,.05,.55,pad,0,-.75+i*.25,s*.95,g)})});
// trunk back wall: door, ladder, lockers
fuse(()=>{hang(TR,'A',.75,2.85,.75,1.4,trim,.03);hang(TR,'A',.75,2.9,.67,1.3,sup,.05);hang(TR,'A',.75,3.7,.3,.3,glz,.07);hang(TR,'A',.48,3.5,.05,.18,steel,.1);bx(.4,.6,1.1,trim,-5.42,2.74,-.85);bx(.44,.05,1.14,sup,-5.42,3.33,-.85)});
fuse(()=>{for(const d of[-.2,.2])bar([-5.32,2.78,1.5+d],[-5.12,4.95,1.5+d],.02,wire);for(let i=0;i<5;i++)bx(.04,.03,.4,wire,-5.28+i*.03,3.05+i*.3,1.5)});
fuse(()=>{hang(WH,'A',0,4.44,.72,.74,trim,.03);hang(WB,'A',0,5.15,.72,.78,trim,.03);hang(WB,'A',0,5.2,.64,.7,sup,.05);hang(WB,'A',0,5.35,.36,.4,glz,.07)});SD.forEach(s=>pane(WB,'A',s*.9,5.24,.7,.62));
// ---- 20 mm gun in the foredeck: ring, pedestal, shield, cradle with twin ammunition boxes
{const x=7,y=DY(7);cy(.82,.86,.1,trim,x,y-.03,0,root,20);fuse(()=>{for(let i=0;i<12;i++){const a=i*PI/6;bx(.06,.05,.06,steel,x+.74*Math.cos(a),y+.06,.74*Math.sin(a))}cy(.36,.5,.34,sup,x,y+.05,0,root,14);for(let i=0;i<6;i++){const a=i*PI/3+.2;bx(.24,.26,.05,trim,x+.46*Math.cos(a),y+.06,.46*Math.sin(a),root,-a)}});
 const t=N(group(x,y+.4,0),'turret_1');t.userData.part='T';fuse(()=>{cy(.4,.42,.14,steel,0,-.03,0,t,16);cy(.22,.3,.3,sup,0,.1,0,t,12);bx(.6,.1,.74,trim,-.02,.34,0,t);
  SD.forEach(s=>{frustum([[-.26,s*.33-.045],[.26,s*.33-.045],[.26,s*.33+.045],[-.26,s*.33+.045]],[[-.12,s*.33-.045],[.12,s*.33-.045],[.12,s*.33+.045],[-.12,s*.33+.045]],.4,1.0,sup,t);const o=cy(.09,.09,.1,steel,0,0,0,t,10);o.rotation.x=PI/2;o.position.set(0,.9,s*.4);
   // two shield leaves, folded back at the sides
   const g=group(.42,.95,s*.52,t);g.rotation.set(0,-s*.35,.16);bx(.03,1.05,.68,sup,0,-.5,0,g);bx(.045,.04,.7,trim,0,.52,0,g);bx(.045,.04,.7,trim,0,-.5,0,g);bx(.045,1.02,.04,trim,0,-.48,s*.33,g);for(let i=0;i<4;i++)bx(.05,.05,.05,steel,0,-.35+i*.23,-s*.2,g);bx(.05,.14,.3,glz,.0,.22,0,g);
   bar([.05,.5,s*.36],[.42,.62,s*.5],.022,trim,t);bar([.05,.95,s*.36],[.38,1.2,s*.5],.02,trim,t)});
  // gunner's back rest, step and foot plate
  bar([-.3,.36,0],[-1.05,.02,0],.05,trim,t);bx(.55,.04,.75,fd,-1.05,-.03,0,t);bar([-1.28,0,.25],[-1.28,.75,.25],.025,trim,t);bar([-1.28,0,-.25],[-1.28,.75,-.25],.025,trim,t);bx(.07,.24,.56,pad,-1.27,.72,0,t)},t);
 const b=N(group(0,.9,0,t),'barrel_1');b.userData.part='GN';fuse(()=>{bx(1.15,.17,.24,tubeM,-.12,-.09,0,b);bx(.5,.1,.32,trim,.05,-.15,0,b);bx(.34,.13,.16,dkg,-.78,-.05,0,b);SD.forEach(s=>{bx(.44,.36,.18,can,-.06,-.12,s*.225,b);bx(.46,.03,.2,trim,-.06,.24,s*.225,b);bx(.02,.2,.12,dkg,.17,-.04,s*.225,b);bar([-.9,.02,s*.05],[-1.12,.12,s*.2],.02,dkg,b);bx(.06,.24,.1,pad,-1.13,.02,s*.22,b);bar([-.72,-.03,s*.08],[-.86,-.16,s*.2],.018,dkg,b)});
  tube(.07,.055,.42,dkg,.45,0,0,b,10);tube(.036,.028,1.42,tubeM,.85,0,0,b,10);tube(.05,.046,.2,dkg,2.26,0,0,b,10);tube(.02,.02,.02,blk0,2.455,0,0,b,8);tube(.026,.026,.75,steel,.42,-.095,0,b,8);for(let i=0;i<5;i++)tube(.07,.07,.02,trim,.47+i*.07,0,0,b,10);
  bx(.3,.13,.13,dkg,-.35,.12,.02,b);tube(.045,.045,.03,glz,-.2,.19,.02,b,8);bar([.2,.08,0],[.2,.3,0],.012,dkg,b);const o=add(new T.TorusGeometry(.07,.008,5,12),dkg,.2,.36,0,b);o.rotation.y=PI/2},b)}
// splinter screen and ready-use lockers behind the gun
SD.forEach(s=>fuse(()=>{bx(.75,.5,.42,trim,5.35,DY(5.35)-.03,s*1.55);bx(.79,.04,.46,sup,5.35,DY(5.35)+.46,s*1.55);for(const d of[-.22,.22])bx(.07,.12,.02,dkg,5.35+d,DY(5.35)+.34,s*1.55+s*.22)}));
// ---- two 12.7 mm guns on pedestals at the back corners of the trunk roof, each behind a waist-high screen
SD.forEach((s,i)=>{const y=4.42,g=N(group(-3.05,y,s*1.28),'mg_'+(i+1));fuse(()=>{cy(.2,.24,.07,trim,0,0,0,g,12);cy(.06,.09,.85,sup,0,.05,0,g,10);const t=group(0,.92,0,g);t.rotation.y=-s*.42;SD.forEach(k=>bx(.12,.16,.03,trim,0,0,k*.08,t));bx(.62,.13,.11,dkg,-.12,.08,0,t);bx(.3,.05,.13,tubeM,-.18,.21,0,t);tube(.036,.034,.42,tubeM,.18,.145,0,t,8);tube(.02,.018,.66,tubeM,.58,.145,0,t,8);tube(.032,.032,.12,dkg,1.2,.145,0,t,8);
  bx(.24,.2,.13,can,-.08,.03,s*.18,t);bx(.03,.05,.26,blk0,-.5,.12,0,t);SD.forEach(k=>bar([-.48,.12,k*.1],[-.62,.06,k*.1],.016,blk0,t));const p=group(.3,-.1,0,t);SD.forEach(k=>{const q=group(0,0,k*.2,p);q.rotation.y=-k*.25;bx(.025,.62,.3,sup,0,0,0,q);bx(.035,.03,.32,trim,0,.6,0,q)});bar([0,.02,0],[.3,.12,.15],.018,trim,t);bar([0,.02,0],[.3,.12,-.15],.018,trim,t)},g)});
// ---- between the guns: rafts, vents, hatch, search-light platform
SD.forEach(s=>fuse(()=>{tube(.26,.26,1.05,white,-5.05,4.86,s*.52,root,12);for(const d of[.12,.52,.92]){tube(.27,.27,.04,dkg,-5.07+d,4.86,s*.52,root,12);bx(.05,.3,.5,trim,-5.05+d,4.42,s*.52)}}));
fuse(()=>{bx(.8,.14,.8,trim,-3.15,4.4,0);bx(.7,.05,.7,lid,-3.15,4.54,0);bx(.05,.05,.4,steel,-3.4,4.59,0);cy(.09,.1,.35,trim,-2.4,4.4,.55,root,10);cy(.17,.15,.1,trim,-2.4,4.72,.55,root,10);cy(.09,.1,.35,trim,-2.4,4.4,-.55,root,10);cy(.17,.15,.1,trim,-2.4,4.72,-.55,root,10)});
bx(1.15,.03,2.1,tm,.75,6.12,0);
// ---- mast on the bridge roof: raked tripod, radar arms, domes, lights, whips
{fuse(()=>{SD.forEach(s=>{bar([-1.55,6.08,s*.7],[-1.35,7.75,s*.28],.055,sup,root,6);bar([-.35,6.08,s*.62],[-1.02,7.75,s*.26],.045,sup,root,6);bar([-1.46,6.85,s*.5],[-.66,6.85,s*.44],.028,trim)});bar([-1.46,6.85,-.5],[-1.46,6.85,.5],.028,trim);bar([-.66,6.85,-.44],[-.66,6.85,.44],.028,trim);bx(.95,.06,.95,trim,-1.15,7.73,0);bx(.7,.05,.5,trim,-.42,7.02,0);bar([-.95,6.95,0],[-.1,7.0,0],.04,trim)});
 {const g=N(group(-.98,7.79,0),'radar_1');g.rotation.y=.4;fuse(()=>{cy(.13,.17,.24,sup,0,0,0,g,12);bx(.14,.15,1.75,white,0,.24,0,g);bx(.05,.1,1.7,trim,-.09,.265,0,g)},g)}{const g=N(group(-.28,7.07,0),'radar_2');g.rotation.y=-.5;fuse(()=>{cy(.1,.13,.16,sup,0,0,0,g,12);bx(.11,.12,1.05,white,0,.16,0,g)},g)}
 fuse(()=>{bar([-1.4,7.75,0],[-1.52,9.55,0],.04,trim,root,6);bar([-1.45,8.6,-.85],[-1.45,8.6,.85],.028,trim);bar([-1.49,9.1,-.42],[-1.49,9.1,.42],.022,trim);cy(.05,.05,.12,white,-1.52,9.53,0,root,8);SD.forEach(s=>{cy(.018,.018,.6,dkg,-1.45,8.6,s*.82,root,5);cy(.05,.05,.12,dkg,-1.45,8.42,s*.55,root,6);cy(.05,.055,.15,mats.lamp,-1.49,9.1,s*.4,root,8);bar([-1.45,8.6,s*.82],[-1.5,9.1,s*.42],.01,wire,root,4)});for(const y of[8.05,8.3])cy(.055,.055,.12,mats.lamp,-1.34,y,0,root,8)});
 SD.forEach(s=>{fuse(()=>{cy(.12,.15,.16,trim,-1.65,6.12,s*1.3,root,10);cy(.18,.16,.05,trim,-1.65,6.26,s*1.3,root,12)});ball(.21,dome,-1.65,6.46,s*1.3);bar([1.9,6.1,s*1.55],[1.6,8.4,s*1.75],.013,dkg);cy(.04,.05,.18,trim,1.9,6.1,s*1.55,root,6);bar([-4.95,4.4,s*1.6],[-5.5,7.6,s*1.75],.014,dkg);cy(.05,.06,.25,trim,-4.95,4.4,s*1.6,root,6)});
 // stabilised day and night camera, searchlights, horn, side lights
 fuse(()=>{cy(.13,.17,.22,trim,2.15,6.1,0,root,12);bx(.12,.34,.46,trim,2.15,6.3,0)});ball(.19,sup,2.18,6.52,0);bx(.04,.15,.2,glz,2.36,6.45,0);
 SD.forEach(s=>fuse(()=>{const z=s*1.05;cy(.035,.045,.16,trim,2.5,6.1,z,root,6);const o=cy(.14,.14,.2,trim,2.5,0,z,root,12);o.rotation.z=PI/2;o.position.y=6.4;bx(.02,.2,.2,mats.lamp,2.6,6.3,z);bx(.32,.14,.42,trim,-.9,6.11,s*1.4);bx(.28,.03,.36,dkg,-.9,6.24,s*1.4);const h=tube(.03,.09,.28,steel,2.0,6.28,s*.55,root,8);bx(.05,.12,.05,trim,2.1,6.1,s*.55)}));
 bx(.22,.12,.07,M(0x2d6a48),1.35,6.12,1.86);bx(.22,.12,.07,M(0x7a2d27),1.35,6.12,-1.86);
 rail([[-2.05,6.1,-1.7],[-2.05,6.1,1.7]],.45,wire,.85,.014);SD.forEach(s=>rail([[-2.05,6.1,s*1.75],[.6,6.1,s*1.75]],.45,wire,.9,.014))}
// ---- inflatable boat, bow up the ramp: grey rigid hull, black tubes, console, outboard
{const g=N(group(-8.62,rampY(-8.62)+.1,0),'rib');g.rotation.z=Math.atan2(1.14,RX-X0);const B=loft,tb=M(0x5a6266,{flatShading:false});
 fuse(()=>{B([[-2.1,.12,.5,.62],[.5,.06,.5,.64],[1.6,.2,.55,.42],[2.35,.5,.62,.08]],can,g,.3);SD.forEach(s=>{bar([-2.35,.55,s*.78],[1.1,.57,s*.78],.22,tb,g,10);bar([1.1,.57,s*.78],[1.95,.64,s*.5],.21,tb,g,10);bar([1.95,.64,s*.5],[2.42,.74,s*.08],.2,tb,g,10);tube(.05,.22,.2,rub,-2.55,.55,s*.78,g,10);for(let i=0;i<5;i++)tube(.226,.226,.05,trim,-2+i*.72,.55,s*.78,g,10);bar([-1.9,.8,s*.78],[1,.82,s*.78],.012,white,g,4)});ball(.2,tb,2.42,.74,0,g);
  bx(3.3,.05,1.1,fd,-.5,.48,0,g);bx(.55,.72,.62,sup,.15,.5,0,g);bx(.05,.32,.6,glz,.34,1.2,0,g).rotation.z=.3;const w=add(new T.TorusGeometry(.14,.018,5,14),blk0,-.17,1.12,0,g);w.rotation.y=PI/2-.3;for(const u of[-.55,-1.15]){bx(.5,.36,.34,trim,u,.5,0,g);bx(.52,.1,.38,blk0,u,.86,0,g);bx(.07,.3,.34,blk0,u-.24,.9,0,g)}
  SD.forEach(s=>{bar([-1.75,.5,s*.5],[-1.75,1.75,s*.42],.028,wire,g);bar([-1.75,1.2,s*.46],[-1.45,.5,s*.5],.02,wire,g)});bar([-1.75,1.75,-.42],[-1.75,1.75,.42],.028,wire,g);cy(.05,.05,.1,mats.lamp,-1.75,1.76,0,g,8);bx(.12,.5,.6,trim,-2.12,.35,0,g);bx(.42,.42,.36,blk0,-2.42,.82,0,g);bx(.3,.14,.3,tubeM,-2.42,1.22,0,g);bx(.16,.95,.12,dkg,-2.4,-.05,0,g);bx(.4,.05,.2,dkg,-2.42,.12,0,g)},g);bx(.5,.03,.5,tm,1.02,.6,0,g)}
// winch and tow post at the head of the ramp, light crane on the port quarter, stern lights
fuse(()=>{bx(.35,.3,.7,trim,-5.72,2.74,.25);const o=cy(.12,.12,.5,steel,-5.72,0,.25,root,10);o.rotation.x=PI/2;o.position.y=3.12;bar([-5.8,3.12,.1],[-6.35,2.86,0],.014,steel);
 cy(.17,.22,.5,sup,-6.7,2.7,-1.95,root,12);cy(.12,.14,1.15,sup,-6.7,3.15,-1.95,root,10);bar([-6.7,4.2,-1.95],[-8.35,5.0,-1.75],.09,sup,root,6);bar([-8.35,5.0,-1.75],[-9.4,4.75,-1.3],.065,trim,root,6);bar([-6.72,3.55,-1.95],[-7.6,4.62,-1.84],.045,steel);bar([-9.4,4.75,-1.3],[-9.4,3.9,-1.3],.012,dkg);bx(.12,.16,.08,dkg,-9.4,3.76,-1.3)});
// ---- deck gear: cleats, windlass, chain, hatches, vents, lockers, buoys, rails, fenders
const cleat=F((x,z)=>{const y=DY(x);bx(.46,.03,.17,dkg,x,y,z);for(const d of[-.13,.13]){cy(.05,.055,.2,steel,x+d,y+.02,z,root,8);cy(.075,.075,.03,steel,x+d,y+.21,z,root,8)}});
SD.forEach(s=>{for(const x of[-10.7,-6.2,-.2,4.9,9.3])cleat(x,s*(DZ(x)-.24));
 const run=(a,b,n)=>rail(Array.from({length:n+1},(_,i)=>{const x=lerp(a,b,i/n);return[x,DY(x)-.01,s*(DZ(x)-.06)]}),.92,wire,1.1,.016);run(-10.9,-6,2);run(-5.1,-1.6,2);run(-.7,3.4,2);run(3.4,8.6,3);
 fuse(()=>[-7.6,-3,.9,4.3].forEach(x=>{const y=DY(x)-1.15,z=s*(ZY(x,y+.3)+.24);cy(.13,.13,.62,blk0,x,y,z,root,8);cy(.05,.13,.1,blk0,x,y+.62,z,root,8);cy(.13,.05,.1,blk0,x,y-.1,z,root,8);bar([x,y+.7,z],[x,DY(x)+.03,s*(DZ(x)+.05)],.012,wire,root,4)}));
 fuse(()=>{bx(.95,.42,.4,trim,-9.1,2.73,s*2.25);bx(.99,.04,.44,sup,-9.1,3.14,s*2.25);for(const d of[-.3,.3])bx(.07,.1,.02,dkg,-9.1+d,3.02,s*2.04)});
 const o=add(new T.TorusGeometry(.3,.062,6,16),buoyM,-5.62,3.75,s*1.75);o.rotation.y=PI/2;bx(.1,.12,.14,trim,-5.3,3.98,s*1.75);bar([-5.18,4.02,s*1.75],[-5.6,4.02,s*1.75],.03,trim);
 {const q=add(new T.TorusGeometry(.28,.058,6,16),buoyM,4.0,3.72,s*1.62);q.rotation.set(0,s*.72,0);bar([3.85,3.72,s*1.75],[4.02,3.95,s*1.6],.02,trim)}
 fuse(()=>{const x=5.9,y=DY(5.9);cy(.08,.1,.32,trim,x,y-.02,s*1.9,root,8);cy(.16,.14,.1,trim,x,y+.28,s*1.9,root,10);bx(.06,.12,.12,mats.lamp,-11.18,2.9,s*2.3);bar([-11.05,2.75,s*2.3],[-11.05,3.1,s*2.3],.02,trim)})});
fuse(()=>{const x=9.45,y=DY(x);bx(.5,.2,.42,trim,x,y-.02,0);const o=cy(.14,.14,.62,steel,x,0,0,root,12);o.rotation.x=PI/2;o.position.y=y+.34;for(const d of[-.3,.3]){const q=cy(.19,.19,.05,trim,x,0,d,root,12);q.rotation.x=PI/2;q.position.y=y+.34}bar([9.6,y+.3,.12],[10.7,DY(10.7)+.05,.12],.03,steel);bx(.3,.14,.3,trim,10.7,DY(10.7)-.02,0);cy(.06,.07,.5,trim,10.15,DY(10.15)-.02,0,root,8)});
fuse(()=>{const x=8.35,y=DY(x);bx(.75,.1,.75,trim,x,y-.02,-.0);bx(.65,.05,.65,lid,x,y+.08,0);bx(.05,.05,.4,steel,x-.22,y+.13,0)});
bar([11.15,DY(11.15)+.4,0],[11.2,DY(11.15)+1.5,0],.02,wire);cy(.045,.045,.1,mats.lamp,11.2,DY(11.15)+1.5,0,root,8);bar([-11,2.75,2.1],[-11.25,4.2,2.1],.018,wire);
}});
