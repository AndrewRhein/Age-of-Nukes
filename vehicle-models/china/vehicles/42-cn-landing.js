registerVehicle({ id:'cn-landing', nation:'China', name:'Type 726 (Yuyi class)', role:'Landing craft: hovercraft that carries a tank over the beach', naval:true, draft:.2,
build(K){
const {THREE:T,root,add,plate,frustum,group,mats,M,paint}=K, PI=Math.PI, tm=mats.team, SD=[1,-1], G={};
const memo=(k,f)=>G[k]||(G[k]=f()), lerp=(a,b,t)=>a+(b-a)*t, V=(...a)=>new T.Vector3(...a);
const range=(a,b,st,f)=>{const n=Math.max(1,Math.round((b-a)/st));for(let i=0;i<=n;i++)f(a+(b-a)*i/n,i)};
const bx=(w,h,d,m,x,y,z,p=root,ry=0)=>{const o=add(memo('b'+[w,h,d].map(v=>v.toFixed(2)),()=>new T.BoxGeometry(w,h,d)),m,x,y+h/2,z,p);o.rotation.y=ry;return o};
const cy=(a,b,h,m,x,y,z,p=root,n=16)=>add(memo('c'+[a,b,h.toFixed(2),n],()=>new T.CylinderGeometry(a,b,h,n)),m,x,y+h/2,z,p);
const tube=(r0,r1,L,m,x,y,z,p=root,n=16)=>{const o=add(memo('c'+[r1,r0,L,n],()=>new T.CylinderGeometry(r1,r0,L,n)),m,x+L/2,y,z,p);o.rotation.z=-PI/2;return o};
const across=(r,L,m,x,y,z,p=root,n=16)=>{const o=add(memo('c'+[r,r,L,n],()=>new T.CylinderGeometry(r,r,L,n)),m,x,y,z,p);o.rotation.x=PI/2;return o};
const bar=(a,b,r,m,p=root,n=5)=>{const A=V(...a),D=V(...b).sub(A),L=D.length(),o=add(memo('u'+n,()=>new T.CylinderGeometry(1,1,1,n)),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,p);o.scale.set(r,L,r);o.quaternion.setFromUnitVectors(V(0,1,0),D.normalize());return o};
const mk=(pos,m,p=root)=>{const g=new T.BufferGeometry(),uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]+pos[i+2]*.7,pos[i+1]+pos[i+2]*.7);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return m?add(g,m,0,0,0,p):g};
const quad=(o,a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d);
const rail=(P,h,m,st=1.3,r=.022)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.5,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,5);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;bx(r*2,h+.04,r*2,m,lerp(a[0],b[0],t),lerp(a[1],b[1],t)-.04,lerp(a[2],b[2],t))}}};
// house with sloped walls in a side group; hang() sets things on its walls: F front, A aft, S +z, P -z
const blk=(x0,x1,w,y0,y1,m,a,b,c,ch,p)=>{const o=(e,f,g)=>[[e,-g+ch],[e+ch,-g],[f-ch,-g],[f,-g+ch],[f,g-ch],[f-ch,g],[e+ch,g],[e,g-ch]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.07,ins=.12)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.12)=>{const c=y+h/2,k=b.y1-b.y0,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else o.rotation.x=(f=='S'?-1:1)*Math.atan(b.c/k);return o};
const louv=(b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,blk0,.08);const n=Math.round(h/.14);for(let i=0;i<n;i++)hang(b,f,u,y+.02+i*h/n,w,.05,trim,.14);for(const e of[-1,1])hang(b,f,u+e*w/2,y-.03,.06,h+.06,trim,.17)};
const door=(b,f,u,y)=>{hang(b,f,u,y,.82,1.75,trim,.1);hang(b,f,u,y+.08,.68,1.58,sup,.15);hang(b,f,u+.24,y+.8,.05,.22,steel,.24);for(const h of[.25,1.4])hang(b,f,u-.36,y+h,.1,.12,steel,.2)};
const hullM=paint(0x8f9aa0),sup=paint(0x9da7ac),deck=paint(0x474c4d),trim=paint(0x7f898e),dkg=paint(0x4b5256),blk0=M(0x1f2123),wire=M(0x858d91),gl=M(0x17262e,{roughness:.3}),steel=mats.steel,white=M(0xb9bcb8),
 skirt=M(0x24272a,{side:T.DoubleSide,flatShading:false,roughness:.85}),cuff=M(0x2f3336,{side:T.DoubleSide}),worn=M(0x5b5a55),grime=M(0x2b2e2e,{transparent:true,opacity:.3,depthWrite:false}),rust=M(0x6b4630,{transparent:true,opacity:.25,depthWrite:false}),can=M(0xb7bab6),dull=M(0x5f573a);
const D=2.9;
// ---- plan outline as points with outward normals
const PL=[];{const A=13.9,B0=7.1,rf=3.4,ra=2.2,st=.125,push=(x,z,nx,nz)=>PL.push([x,z,nx,nz]);
 const line=(x0,z0,x1,z1,nx,nz)=>{const n=Math.round(Math.hypot(x1-x0,z1-z0)/st);for(let i=0;i<n;i++)push(lerp(x0,x1,i/n),lerp(z0,z1,i/n),nx,nz)},arc=(cx,cz,r,a0)=>{const n=Math.round((r+.6)*PI/2/st);for(let i=0;i<n;i++){const a=a0+PI/2*i/n,c=Math.cos(a),s=Math.sin(a);push(cx+c*r,cz+s*r,c,s)}};
 line(-A+ra,-B0,A-rf,-B0,0,-1);arc(A-rf,-B0+rf,rf,-PI/2);line(A,-B0+rf,A,B0-rf,1,0);arc(A-rf,B0-rf,rf,0);line(A-rf,B0,-A+ra,B0,0,1);arc(-A+ra,B0-ra,ra,PI/2);line(-A,B0-ra,-A,-B0+ra,-1,0);arc(-A+ra,-B0+ra,ra,PI)}
const NP=PL.length,at=(i,o,y)=>{const q=PL[(i+NP)%NP];return[q[0]+q[2]*o,y,q[1]+q[3]*o]};
// band following the outline; profile [offset, height], i0..i1 of the outline, optional scallop
const band=(prof,m,i0=0,i1=NP,f=()=>0)=>{const o=[];for(let i=i0;i<i1;i++)for(let j=0;j<prof.length-1;j++){const P=(k,q)=>at(k,prof[q][0]+f(k,q),prof[q][1]);quad(o,P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1))}return mk(o,m)};
// skirt: inflated bag, then a fringe of separate fingers
const bag=[[-.05,2.32],[.3,2.4],[.62,2.22],[.84,1.88],[.9,1.5],[.84,1.14],[.66,.86]];
band(bag,skirt,0,NP,(i,j)=>j>0&&j<6?-.045*Math.pow(Math.abs(Math.cos(i*PI/16)),6):0);
band([[.7,.95],[.8,.5],[.7,0]],skirt,0,NP,(i,j)=>(j?.1:.03)*Math.abs(Math.sin(i*PI/4))-(j?.05:0));
band([[.71,.99],[.8,.95],[.72,.9]],worn);
for(let i=0;i<NP;i+=16)band(bag.map(q=>[q[0]+.012,q[1]]),cuff,i,i+1);
band([[.0,2.28],[.1,2.36],[0,2.44]],steel);
// buoyancy box, deck edge, team stripe
plate(PL.filter((q,i)=>i%4==0).map(q=>[q[0],q[1]]),1.3,D-.02,hullM,root,0);plate(PL.filter((q,i)=>i%4==0).map(q=>[q[0]-q[2]*.1,q[1]-q[3]*.1]),D-.05,D,deck,root,0);
band([[.03,D-.03],[.06,D-.09],[.03,D-.15]],trim);
{const a=PL.findIndex(q=>q[0]>-9.7),s0=a,s1=PL.findIndex(q=>q[2]>.6),m0=PL.findIndex(q=>q[3]>.8),m1=PL.findIndex((q,i)=>i>m0&&q[0]<-9.7);
 [[s0,s1],[m0,m1]].forEach(q=>band([[.0,2.74],[.05,2.73],[.05,2.5],[.0,2.49]],tm,...q))}
for(let i=6;i<NP;i+=14){const a=at(i,.02,2.42),o=bx(.09,.3,.09,trim,a[0],a[1],a[2]);o.rotation.y=.0}
// ---- vehicle deck: planks, sockets, lanes
range(-12.6,12.6,1.26,x=>bx(.035,.02,8.1,dkg,x,D-.005,0));for(const z of[-2.7,0,2.7])bx(25.4,.02,.035,dkg,0,D-.005,z);
range(-11.4,11.4,1.9,x=>{for(let k=-3;k<=3;k++)cy(.1,.1,.03,steel,x,D-.01,k*1.12,root,10)});
SD.forEach(s=>{for(let x=-11;x<11.5;x+=2)bx(1.25,.025,.1,white,x,D-.004,s*1.72);bx(24.6,.13,.1,trim,0,D-.01,s*3.98);for(let x=-10;x<8;x+=.62)bx(.4,.03,.34,dkg,x,D-.008,s*1.25)});
[[4,.6,5,1.6],[-3,-1,6,1.2],[-8.4,.8,3.2,2]].forEach(q=>bx(q[2],.012,q[3],grime,q[0],D+.022,q[1]));
// ---- bow ramp raised, stern ramp raised
{const r=group(13.35,D,0);r.name='ramp_bow';r.rotation.z=-.13;bx(.2,3.05,8.3,sup,0,0,0,r);for(let i=0;i<=10;i++)bx(.24,2.95,.11,trim,.14,.05,-4+i*.8,r);[.08,.95,1.9,2.85].forEach(y=>bx(.26,.13,8.2,trim,.13,y,0,r));for(let i=0;i<14;i++)bx(.05,.05,6.6,dkg,-.12,.2+i*.2,0,r);bx(.06,.34,8.1,tm,.28,2.42,0,r);
 [-3.1,-1.1,1.1,3.1].forEach(z=>across(.13,.6,steel,0,.02,z,r,12));SD.forEach(s=>{bx(.3,.9,.12,trim,-.02,2.1,s*4.18,r);bar([13.55,D+2.5,s*4.22],[10.6,D+1.2,s*4.35],.06,steel);cy(.14,.2,.5,trim,10.6,D-.02,s*4.35);bar([10.6,D+.2,s*4.35],[10.6,D+1.25,s*4.35],.09,trim,root,10)})}
{const r=group(-13.45,D,0);r.name='ramp_stern';r.rotation.z=.1;bx(.16,1.75,5,sup,0,0,0,r);for(let i=0;i<=6;i++)bx(.2,1.65,.09,trim,-.1,.05,-2.4+i*.8,r);[.05,.8,1.6].forEach(y=>bx(.22,.1,4.9,trim,-.1,y,0,r));bx(.06,.24,4.8,tm,-.2,1.28,0,r);[-1.8,0,1.8].forEach(z=>across(.11,.5,steel,0,.02,z,r,12));SD.forEach(s=>bar([-13.55,D+1.5,s*2.55],[-12,D+.05,s*2.7],.04,steel))}
// ---- propeller blade: tapered and twisted
const blade=(()=>{const o=[],S=[[.2,.2,1.1],[.7,.3,.85],[1.3,.32,.62],[1.8,.26,.48],[1.92,.12,.45]].map(([r,c,a])=>{const k=Math.cos(a),s=Math.sin(a),t=.035;return[[-c*s,r,-c*k],[t*k,r,-t*s],[c*s,r,c*k],[-t*k,r,t*s]]});for(let i=0;i<4;i++)for(let j=0;j<4;j++){const k=(j+1)%4;quad(o,S[i][j],S[i+1][j],S[i+1][k],S[i][k])}quad(o,S[4][0],S[4][1],S[4][2],S[4][3]);return mk(o)})();
const bladeM=M(0x35393b,{side:T.DoubleSide}),lathe=(P)=>new T.LatheGeometry(P.map(q=>new T.Vector2(q[0],q[1])),48),
 ductG=lathe([[2.06,-.75],[2.0,-.2],[2.0,.35],[2.1,.72],[2.2,.84],[2.31,.74],[2.33,.3],[2.27,-.4],[2.15,-.78],[2.06,-.75]]),duM=paint(0x9da7ac,{side:T.DoubleSide,flatShading:false}),ringG=lathe([[2.33,-.13],[2.36,-.12],[2.36,.12],[2.34,.13]]),hoopG=lathe([[2.29,-.04],[2.37,-.03],[2.37,.03],[2.33,.04]]),tmr=tm;
let pn=0;
SD.forEach(s=>{const f=s>0?'S':'P',q=s>0?'P':'S',cz=5.68,star=s>0,g=group(0,0,s*cz);
 // engine and lift-fan casing
 const E=blk(-8.4,4.3,1.36,D-.02,5,sup,.55,.35,.22,.3,g);roof(E,deck,.05,.1);hang(E,f,-2.1,D+1.95,11.4,.07,trim,.12);hang(E,q,-2.1,D+1.95,11.4,.07,trim,.12);
 range(-7.6,3.4,1.1,x=>{hang(E,f,x,D+.02,.035,1.95,trim,.06);hang(E,q,x,D+.02,.035,1.95,trim,.06)});
 louv(E,f,2.3,D+.55,2.2,1.1);louv(E,f,-.6,D+.75,1.7,.9);louv(E,f,-6.9,D+.9,1,.75);louv(E,q,1.4,D+1,1.5,.7);louv(E,q,-5.2,D+1,1.5,.7);door(E,q,-1.9,D+.03);door(E,q,-7.2,D+.03);door(E,f,-5.3,D+.03);
 // roof: intake screens, fan casings, hatches
 [-6.6,-4.5].forEach(x=>{bx(1.8,.24,1.9,trim,x,5.02,0,g);bx(1.62,.05,1.72,blk0,x,5.24,0,g);for(let i=0;i<9;i++)bx(.05,.08,1.72,trim,x-.72+i*.18,5.24,0,g)});
 bx(2.2,.05,1.95,tmr,-1.9,5.03,0,g);[-.62,.62].forEach(z=>[-2.6,-1.2].forEach(x=>bx(.12,.05,.3,steel,x,5.06,z,g)));bx(.03,.02,1.95,dkg,-1.9,5.075,0,g);
 cy(.72,.8,.24,trim,.5,5.02,0,g,24);cy(.6,.6,.04,blk0,.5,5.25,0,g,24);for(let i=-3;i<=3;i++)bx(1.1-Math.abs(i)*.09,.03,.03,trim,.5,5.28,i*.17,g);
 // steerable bow thruster nozzle
 {const n=group(2.7,5.02,0,g);cy(.62,.68,.18,dkg,0,0,0,n,24);cy(.5,.55,.55,sup,0,.15,0,n,20);frustum([[-.5,-.45],[.5,-.45],[.5,.45],[-.5,.45]],[[-.3,-.4],[.5,-.4],[.5,.4],[-.3,.4]],.62,1.15,sup,n);tube(.44,.36,.95,sup,.35,.8,0,n,20);tube(.38,.38,.06,trim,1.26,.8,0,n,20);tube(.31,.31,.04,blk0,1.3,.8,0,n,20);bar([-.45,.2,.3],[-.3,1,.3],.03,steel,n);n.rotation.y=-s*.12}
 // exhaust stubs out of the ship's side
 [-3.1,-1.75].forEach(x=>{hang(E,f,x,D+.85,1.05,.95,trim,.16);across(.36,.5,dkg,x,D+1.33,s*1.4,g,20);across(.29,.03,blk0,x,D+1.33,s*1.65,g,20);hang(E,f,x-.1,D+.2,.9,.6,grime,.1)});
 // cabin: windows round three sides
 const H1=star?6.35:5.75,C=blk(4.6,9.1,1.32,D-.02,H1,sup,.2,.55,.2,.34,g),wy=H1-1.15;roof(C,deck,.06,.1);
 hang(C,'F',0,wy,1.7,.72,gl,.08);[-.86,-.29,.29,.86].forEach(z=>hang(C,'F',z,wy-.05,.08,.82,trim,.15));[wy-.07,wy+.7].forEach(y=>hang(C,'F',0,y,1.8,.07,trim,.16));
 [f,q].forEach(e=>{hang(C,e,6.85,wy,2.5,.72,gl,.08);[5.6,6.43,7.27,8.1].forEach(x=>hang(C,e,x,wy-.05,.08,.82,trim,.15));[wy-.07,wy+.7].forEach(y=>hang(C,e,6.85,y,2.6,.07,trim,.16))});
 {const w=C.ch*1.3;SD.forEach(k=>{const c=group(C.F(wy)-C.ch*.62,wy,k*(C.Z(wy)-C.ch*.55),g);c.rotation.y=-k*PI/4;c.rotation.z=.1;bx(.12,.72,.3,gl,.05,0,0,c)})}
 [-.5,.5].forEach(z=>{const w=hang(C,'F',z+.1,wy+.05,.03,.5,steel,.2);w.rotation.x=.4});
 door(C,q,5.3,D+.03);hang(C,f,7.4,D+.2,1.3,.7,trim,.1);hang(C,f,7.4,D+.25,1.2,.6,sup,.15);hang(C,'F',0,D+.35,1.5,.9,trim,.08);hang(C,'F',0,D+.42,1.38,.76,sup,.13);hang(C,'F',.8,D+1.45,.2,.2,can,.2);hang(C,'F',-.8,D+1.45,.2,.2,can,.2);
 bx(.42,.05,2.05,tmr,8.1,H1+.05,0,g);cy(.3,.33,.09,trim,6.9,H1+.05,.4,g,18);bar([7.05,H1+.16,.4],[7.05,H1+.16,.62],.02,steel,g);bx(.5,.34,.42,trim,5.5,H1+.04,-.6,g);
 tube(.15,.17,.3,dkg,8,H1+.3,s*.75,g);cy(.04,.05,.26,dkg,8.1,H1+.05,s*.75,g,8);tube(.13,.13,.03,can,8.29,H1+.3,s*.75,g);
 cy(.05,.07,.25,dkg,5.2,H1+.03,.75,g,10);cy(.012,.022,star?3:2.2,dkg,5.2,H1+.25,.75,g,6);cy(.05,.07,.2,dkg,5.2,H1+.03,-.85,g,10);cy(.012,.022,2,dkg,5.2,H1+.2,-.85,g,6);
 if(star){// radar mast
  SD.forEach(k=>bar([6,H1,k*.35],[6.1,H1+1.05,k*.12],.04,trim,g));bar([5.6,H1,0],[6.1,H1+1.05,0],.04,trim,g);bx(.42,.08,.42,trim,6.1,H1+1,0,g);const r=group(6.1,H1+1.08,0,g);r.name='radar_1';cy(.1,.13,.16,dkg,0,0,0,r,12);bx(.14,.14,1.5,can,0,.14,0,r);r.rotation.y=.5;cy(.03,.03,.7,dkg,5.95,H1+1.05,.12,g,6);cy(.07,.07,.12,can,5.95,H1+1.7,.12,g,10)}
 else{cy(.36,.4,.16,trim,6.1,H1+.04,-.2,g,20);const t=group(6.1,H1+.2,-.2,g);t.name='turret_1';bar([0,0,0],[0,.5,0],.06,steel,t,8);const b=group(0,.55,0,t);b.name='barrel_1';bx(.7,.18,.14,steel,-.1,-.09,0,b);tube(.03,.025,.95,steel,.25,0,0,b,10);tube(.045,.045,.12,steel,1.15,0,0,b,10);bx(.24,.2,.16,dkg,0,-.14,.17,b);bx(.04,.6,.7,sup,.22,-.3,0,b)}
 // side deck fore and aft of the houses
 cy(.13,.16,.36,steel,10.6,D-.02,s*.9,g);cy(.13,.16,.36,steel,11.1,D-.02,s*.75,g);cy(.13,.16,.36,steel,-9.4,D-.02,s*1.05,g);bx(.9,.5,.6,trim,9.95,D-.02,-.4,g);bx(.96,.05,.66,dkg,9.95,D+.47,-.4,g);
 // life rafts on the outer roof edge
 // tall air duct, aft
 const y0=D+2.31,px=-11.35;[[ductG,duM,0],[ringG,tmr,.12],[hoopG,trim,-.45],[hoopG,trim,.62]].forEach(([a,m,o])=>{const k=add(a,m,px+o,y0,0,g);k.rotation.z=-PI/2});
 SD.forEach(k=>{frustum([[px-.6,k*1.1-.3],[px+.6,k*1.1-.3],[px+.6,k*1.1+.3],[px-.6,k*1.1+.3]],[[px-.45,k*1.55-.16],[px+.5,k*1.55-.16],[px+.5,k*1.55+.16],[px-.45,k*1.55+.16]],D-.02,D+.72,sup,g)});bx(1.3,.2,2.2,trim,px,D-.03,0,g);
 for(let i=0;i<5;i++){const a=PI/2+i*PI*2/5,o=bar([px+.55,y0,0],[px+.5,y0+Math.sin(a)*2.05,Math.cos(a)*2.05],.055,trim,g,8)}
 tube(.36,.3,2.6,sup,-10.95,y0,0,g,20);tube(.42,.42,.14,trim,-9.1,y0,0,g,20);bx(1.3,1,.5,sup,-8.9,y0-1.05,0,g);
 bar([-8.2,5.1,.7],[-10.75,y0+1.95,.75],.05,trim,g,8);bar([-8.2,5.1,-.7],[-10.75,y0+1.95,-.75],.05,trim,g,8);
 const pr=group(px,y0,0,g);pr.name='propeller_'+(++pn);tube(.33,.33,.5,dkg,-.2,0,0,pr,20);tube(.05,.33,.45,dkg,-.62,0,0,pr,20);for(let i=0;i<6;i++){const b=add(blade,bladeM,0,0,0,pr);b.rotation.x=i*PI/3}
 // twin rudders in the slipstream
 [-.82,.82].forEach(z=>{const r=group(-12.55,D,z,g);r.name='rudder';frustum([[-1.15,-.02],[-.7,-.07],[0,-.07],[.12,0],[0,.07],[-.7,.07],[-1.15,.02]],[[-1.15,-.02],[-.7,-.07],[0,-.07],[.12,0],[0,.07],[-.7,.07],[-1.15,.02]],.22,4.2,sup,r);bar([-.1,-.03,0],[-.1,4.4,0],.055,steel,r,8);[1.2,2.3,3.3].forEach(y=>bx(1.05,.04,.17,trim,-.55,y,0,r))});
 bx(.5,.12,2.2,trim,-12.65,D+4.26,0,g);bx(.7,.16,2.3,trim,-12.7,D-.03,0,g);SD.forEach(k=>bar([-12.65,D+4.32,k*.9],[-11.8,D+4.2,k*.95],.05,trim,g,8));bx(.2,.14,.2,dkg,-12.65,D+4.36,0,g);
 // rails, ladder, streaks, number, lamps
 const zo=s*(cz+1.03),zi=s*(cz-1.03);rail([[4,5.05,zo],[-7.7,5.05,zo]],.85,wire);rail([[-.2,5.05,zi],[-7.7,5.05,zi]],.85,wire);rail([[-7.7,5.05,zo],[-7.7,5.05,zi]],.85,wire);rail([[9.6,D,s*6.75],[11,D,s*6.45],[12.4,D,s*5.5]],.95,wire);
 for(const d of[-.2,.2])bar([3.4+d,D,s*(cz-1.4)],[3.4+d,5.9,s*(cz-1.16)],.022,wire);for(let y=D+.25;y<5;y+=.28)bx(.4,.03,.03,wire,3.4,y,s*(cz-1.4+(y-D)*.08));
 for(let x=-7.4;x<4;x+=1.3)hang(E,f,x+.3*Math.sin(x*9),D+.3+.4*Math.abs(Math.sin(x*5)),.1+.07*Math.abs(Math.sin(x)),1.1,Math.sin(x*3)>0?rust:grime,.05);
 [5.2,8.6].forEach(x=>hang(C,f,x,D+.2,.1,1.3,grime,.05));
 const seg={3:'abgcd',2:'abged',6:'afgedc'},sg=(str,x,y,h)=>[...str].forEach((c,i)=>{const R={a:[.29,.92],d:[.29,0],g:[.29,.46],f:[0,.5],b:[.5,.5],e:[0,.04],c:[.5,.04]};[...seg[c]].forEach(k=>{const v='adg'.includes(k),[u,w]=R[k],X=(s>0?1:-1)*(i*h*.85+(v?.29:u+.04)*h-h*str.length*.42);hang(C,f,x+X,y+w*h,v?.55*h:.1*h,v?.1*h:.46*h,blk0,.05)})});
 sg('326',6.8,D+1.12,.42);
});
// life raft canisters and lockers beside the well
SD.forEach(s=>{for(let i=0;i<2;i++){const z=s*(4.7+i*.75);tube(.27,.27,1.05,can,10.9,D+.36,z,root,16);[-.3,.3].forEach(d=>{tube(.285,.285,.05,dkg,11.4+d,D+.36,z,root,16);bx(.07,.2,.6,trim,11.42+d,D-.02,z)})}
 bx(1.2,.45,.5,trim,-9.6,D-.02,s*3.75);bx(1.26,.05,.56,dkg,-9.6,D+.42,s*3.75);[0,1,2].forEach(i=>across(.34-.08*i,.12,i==2?steel:dkg,-10.9,D+.32,s*(3.6+.1*i),root,18));bx(.7,.12,.5,trim,-10.9,D-.02,s*3.65);
 // chocks and chains lashed along the coaming
 range(-6,8,2.8,x=>{bx(.45,.22,.25,dull,x,D-.01,s*3.72);bx(.5,.1,.22,steel,x+1.1,D-.01,s*3.76)})});
} });
