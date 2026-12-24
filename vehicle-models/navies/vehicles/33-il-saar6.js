// Sa'ar 6-type corvette, true proportions. +X bow, keel y=0, waterline y=4.
registerVehicle({ id:'il-saar6', nation:'Israel', name:"Sa'ar 6 class", role:'Missile corvette', naval:true, draft:4, build(K){
  const cfg={d:4,dk:9,rise:1.7,xa:-45,x1:4,x2:-18,xk:-14,krise:2.6,bw:6.1,bd:6.6,taper:.07,step:2.2,xb:y=>y<4?38+3.4*Math.pow(y/4,.7):41.4+3.4*(y-4)/6.7};
  const Hc=K.paint(0x7f847d), Hc3=K.paint(0x878c84), Sp=K.paint(0x858a83), S2c=K.paint(0x6f746e), Dk=K.paint(0x373d3d), Rf=K.paint(0x424947), Bot=K.paint(0x55302a), Heli=K.paint(0x858b8a), Heli2=K.paint(0x616867);
  const Nu=K.M(0xe4e6e0), Rl=K.M(0x747a74), Bk=K.mats.dark, St=K.mats.steel, W=K.M(0xb4b6ae), Gl=K.M(0x1d2b31,{roughness:.3}), Y=K.M(0x958650), Or=K.M(0x5a5d59), Oa=K.M(0x96603d), R=K.M(0x7a4034), Br=K.M(0x80693c), Lid=K.M(0x565c57), Pn=K.M(0x4d5757), Pn2=K.M(0x5a6564);
  const {THREE,root,add,group,M,paint,mats}=K, V=(a,b,c)=>new THREE.Vector3(a,b,c), T=mats.team;
  const cl=(v,a,b)=>Math.max(a,Math.min(b,v)), S2=[-1,1];
  const UB=new THREE.BoxGeometry(1,1,1), UC={6:0,8:0,12:0}; for(const n in UC)UC[n]=new THREE.CylinderGeometry(1,1,1,+n);
  const DOME=new THREE.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2), BALL=new THREE.SphereGeometry(1,16,10), CONE=new THREE.CylinderGeometry(.12,1,1,8);
  // box / cylinder: y is the bottom; bar and rod run between two points
  const B=(w,h,d,m,x,y,z,p=root)=>{const o=add(UB,m,x,y+h/2,z,p);o.scale.set(w,h,d);return o};
  const C=(r,h,m,x,y,z,p=root,n=8)=>{const o=add(UC[n],m,x,y+h/2,z,p);o.scale.set(r,h,r);return o};
  const S=(g,rx,ry,rz,m,x,y,z,p=root)=>{const o=add(g,m,x,y,z,p);o.scale.set(rx,ry,rz);return o};
  const bar=(a,b,t,m,p=root,w=t)=>{const A=V(...a),D=V(...b).sub(A),l=D.length(),o=add(UB,m,...A.addScaledVector(D,.5).toArray(),p);o.scale.set(l,t,w);o.quaternion.setFromUnitVectors(V(1,0,0),D.normalize());return o};
  const rod=(a,b,r,m,p=root,n=8)=>{const A=V(...a),D=V(...b).sub(A),l=D.length(),o=add(UC[n],m,...A.addScaledVector(D,.5).toArray(),p);o.scale.set(r,l,r);o.quaternion.setFromUnitVectors(V(0,1,0),D.normalize());return o};
  const ring=(r,w,m,x,y,z,p=root)=>{const g=new THREE.TorusGeometry(r,w/2,4,28);g.rotateX(Math.PI/2);g.scale(1,.24/w,1);return add(g,m,x,y,z,p)};
  // skin over a list of closed rings, ends capped
  function loft(R,m,p=root){
    const n=R[0].length,P=[],t=(a,b,c)=>P.push(a,b,c);
    for(let i=0;i<R.length-1;i++)for(let j=0;j<n;j++){const k=(j+1)%n,a=R[i][j],b=R[i][k],c=R[i+1][k],d=R[i+1][j];t(a,b,c);t(a,c,d)}
    [[R[0],1],[R[R.length-1],0]].forEach(([r,f])=>{const q=r.reduce((s,v)=>[s[0]+v[0]/n,s[1]+v[1]/n,s[2]+v[2]/n],[0,0,0]);for(let j=0;j<n;j++){const k=(j+1)%n;f?t(q,r[k],r[j]):t(q,r[j],r[k])}});
    let v=0;const o=P[0];for(let i=0;i<P.length;i+=3){const[a,b,c]=[P[i],P[i+1],P[i+2]].map(e=>[e[0]-o[0],e[1]-o[1],e[2]-o[2]]);v+=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])}
    if(v<0)for(let i=0;i<P.length;i+=3)[P[i+1],P[i+2]]=[P[i+2],P[i+1]];
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P.flat(),3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(P.flatMap(e=>[e[0]*.3+e[2]*.2,e[1]*.3+e[2]*.2]),2));g.computeVertexNormals();return add(g,m,0,0,0,p)}
  // rounded body from [x, centre y, half width, half height] sections
  const body=(s,m,p=root,z=0)=>loft(s.map(([x,y,w,h])=>[[1,.45],[.55,1],[-.55,1],[-1,.45],[-1,-.45],[-.55,-1],[.55,-1],[1,-.45]].map(([a,b])=>[x,y+b*h,z+a*w])),m,p);
  // sloped block: bottom x0..x1 half width w0, top X0..X1 half width w1
  const blk=(x0,x1,w0,X0,X1,w1,y0,y1,m,p=root)=>K.frustum([[x0,-w0],[x1,-w0],[x1,w0],[x0,w0]],[[X0,-w1],[X1,-w1],[X1,w1],[X0,w1]],y0,y1,m,p);
  // ---- hull from formulas, so every surface detail can follow it exactly ----
  const H=cfg, sh=x=>H.dk+H.rise*Math.pow(cl((x-H.x1)/(H.xb(H.dk+H.rise)-H.x1),0,1),2);
  const kr=x=>x<H.xk?H.krise*Math.pow((H.xk-x)/(H.xk-H.xa),1.5):0;
  const hb=(x,y)=>{const s=cl((x-H.x1)/(H.xb(y)-H.x1),0,1),u=cl((y-H.d)/(H.dk-H.d),0,1.3),k=cl((y-kr(x))/(H.d-kr(x)),0,1);
    return Math.max(.12,(y<H.d?H.bw*(.2+.8*Math.sqrt(1-Math.pow(1-k,2.6))):H.bw+(H.bd-H.bw)*u)*(1-Math.pow(s,1.7+(H.pw||.9)*Math.min(1,u)))*(1-H.taper*Math.pow(cl((H.x2-x)/(H.x2-H.xa),0,1),2)))};
  const ST=[];for(let i=0;i<=10;i++)ST.push([H.xa+(H.x1-H.xa)*i/10,0]);for(let i=1;i<=14;i++)ST.push([0,1-Math.pow(1-i/14,1.35)]);
  const layer=(ya,yb,n,m,ins=0)=>loft(ST.map(([X,s])=>{const xt=s?H.x1+(H.xb(H.dk+H.rise)-H.x1)*s:X,a=ya(xt),b=yb(xt),r=[];
    for(let i=0;i<=n;i++){const y=a+(b-a)*i/n,x=s?H.x1+(H.xb(y)-H.x1)*s:X;r.push([x,y,Math.max(.06,hb(x,y)-ins)])}
    return r.concat(r.slice().reverse().map(([x,y,z])=>[x,y,-z]))}),m);
  // raised patch lying on the hull side; dk=true measures y down from the deck edge
  const patch=(x0,x1,ya,yb,off,m,s,dk)=>{const n=Math.max(1,Math.ceil((x1-x0)/H.step)),R=[];for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,o=dk?sh(x):0,a=dk?o-ya:ya,b=dk?o-yb:yb,za=hb(x,a),zb=hb(x,b);R.push([[x,a,s*(za-.15)],[x,a,s*(za+off)],[x,b,s*(zb+off)],[x,b,s*(zb-.15)]])}return loft(R,m)};
  // railing along a list of points [x,y,z]
  const rail=(P,h,gap,m,p=root,t=.09)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.max(1,Math.round(L/gap));
    for(const f of [.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],t,m,p);for(let j=i?1:0;j<=n;j++){const q=j/n;B(t,h+.1,t,m,a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q-.1,a[2]+(b[2]-a[2])*q,p)}}};
  // block digits: calls f(u0,u1,v0,v1) in a 0..1 wide, 0..2 high cell
  const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'},SR={a:[0,1,1.7,2],b:[.7,1,1,2],c:[.7,1,0,1],d:[0,1,0,.3],e:[0,.3,0,1],f:[0,.3,1,2],g:[0,1,.85,1.15]};
  const digits=(str,f)=>[...str].forEach((c,i)=>[...SEG[c]].forEach(s=>{const[a,b,v,w]=SR[s];f(a+i*1.4,b+i*1.4,v,w)}));
  const deckNum=(str,x,y,z,s,rot,m,h=.14)=>{const g=group(x,y,z);g.rotation.y=rot;const L=str.length*1.4-.4;digits(str,(a,b,v,w)=>B((b-a)*s,h,(w-v)*s,m,((a+b)/2-L/2)*s,-.05,(1-(v+w)/2)*s,g))};
  const sideNum=(str,x,y,s,off,m)=>S2.forEach(q=>{const L=(str.length*1.4-.4)*s;digits(str,(a,b,v,w)=>q>0?patch(x-L/2+a*s,x-L/2+b*s,y+v*s,y+w*s,off,m,1):patch(x+L/2-b*s,x+L/2-a*s,y+v*s,y+w*s,off,m,-1))});
  // screw: 5 slanted blades, axis along X
  let np=0;const prop=(x,y,z,r,m)=>{const g=group(x,y,z);g.name='propeller_'+(++np);rod([-r*.25,0,0],[r*.3,0,0],r*.2,m,g);for(let i=0;i<5;i++){const h=group(0,0,0,g);h.rotation.x=i*Math.PI*.4;const b=B(r*.1,r*.92,r*.42,m,0,r*.08,0,h);b.rotation.y=.6}return g};
  // helicopter, nose +X, wheels on y=0
  let nr=0,na=0;const heli=(x,y,z,ry,s,c,c2,fold)=>{const g=group(x,y,z);g.name='aircraft_'+(++na);g.rotation.y=ry;g.scale.setScalar(s);const D=mats.dark,G=Gl;
    body([[5.2,1.7,.35,.35],[4.6,1.75,.85,.75],[3.4,2.05,1.15,1.15],[1.5,2.15,1.2,1.25],[-1.8,2.15,1.2,1.25],[-3.2,2.5,.7,.8],[-7.6,2.9,.32,.4]],c,g);
    body([[2.4,3.5,.75,.4],[1.4,3.7,.95,.6],[-1.6,3.7,.95,.6],[-3,3.4,.5,.3]],c2,g);
    K.extrude([[-6.6,2.6],[-8,2.6],[-9.2,5.3],[-8.1,5.3]],.3,c,0,g);B(1.3,.16,4.4,c2,-8,2.9,0,g);B(.7,.35,.36,T,-8.6,4.6,0,g);
    S2.forEach(q=>{B(1.2,.8,.2,G,3.6,2.2,q*1.03,g);B(1.5,.75,.2,G,1.5,2.35,q*1.14,g);B(1.3,.75,.2,G,-.6,2.35,q*1.14,g);B(2,.2,.2,T,-1.2,1.55,q*1.13,g);B(1,.2,1,c2,.9,1,q*1.35,g);rod([1.2,.42,q*1.6],[1.2,.42,q*1.95],.42,D,g);B(.25,1,.25,D,1.2,.42,q*1.55,g);rod([-1.1,1.3,q*1.75],[1.4,1.3,q*1.75],.24,W,g);B(.5,.3,.9,c2,0,1.4,q*1.4,g);rod([-1.9,3.75,q*.7],[-3,3.75,q*.85],.3,D,g)});
    const w=B(.9,.75,1.5,G,4.15,2.15,0,g);w.rotation.z=-.5;B(.7,.16,.9,T,-4.6,2.95,0,g);rod([-6,.32,-.18],[-6,.32,.18],.32,D,g);B(.2,2.2,.2,D,-6,.4,0,g);C(.35,.5,D,4.2,.75,0,g);
    C(.28,.9,D,0,4.1,0,g);const r=group(0,5,0,g);r.name='rotor_'+(++nr);C(.55,.35,mats.steel,0,-.17,0,r);for(let i=0;i<4;i++){const h=group(0,0,0,r);h.rotation.y=fold?Math.PI+(i-1.5)*.16:Math.PI/4+i*Math.PI/2;B(7,.1,.42,D,3.8,-.06+i*(fold?.04:0),0,h);B(.3,.12,.44,Y,6.9,-.07+i*(fold?.04:0),0,h)}
    const t=group(-8.6,4.9,.3,g);t.name='rotor_'+(++nr);rod([0,0,-.2],[0,0,.15],.2,D,t);for(let i=0;i<4;i++){const h=group(0,0,.1,t);h.rotation.z=i*Math.PI/2+.4;B(.22,1.5,.1,D,0,.05,0,h)}return g};
  // rigid inflatable boat, bow +X, keel on y=0
  const boat=(x,y,z,L,c)=>{const g=group(x,y,z),w=L*.15;body([[L*.5,.8,.12,.25],[L*.36,.62,w*.6,.5],[L*.1,.55,w*.9,.55],[-L*.46,.55,w*.9,.5]],mats.steel,g);
    S2.forEach(q=>{rod([-L*.5,.95,q*w],[L*.24,.95,q*w],.34,c,g);rod([L*.22,.95,q*w],[L*.52,1.15,q*.1],.33,c,g);C(.24,1.1,mats.dark,-L*.47,.5,q*w*.4,g)});B(L*.72,.12,w*1.5,mats.dark,-L*.1,.98,0,g);B(L*.12,.95,w*.9,W,L*.04,1.05,0,g);B(.12,.5,w*.85,Gl,L*.1,1.8,0,g);
    for(let i=0;i<3;i++)B(.5,.5,w*.9,mats.dark,-L*(.08+i*.1),1.05,0,g);rod([-L*.42,1,-w*.8],[-L*.42,2.5,-w*.8],.08,mats.steel,g,6);rod([-L*.42,1,w*.8],[-L*.42,2.5,w*.8],.08,mats.steel,g,6);B(.16,.16,w*1.7,mats.steel,-L*.42,2.45,0,g);return g};
  // four-legged lattice mast with cross bracing
  const lattice=(x,z,y0,y1,r0,r1,n,m,t=.12,p=root)=>{const c=(k,i)=>{const f=k/n,q=r0+(r1-r0)*f,a=[[1,1],[1,-1],[-1,-1],[-1,1]][i%4];return[x+a[0]*q,y0+(y1-y0)*f,z+a[1]*q]};
    for(let i=0;i<4;i++){bar(c(0,i),c(n,i),t*1.4,m,p);for(let k=0;k<n;k++){bar(c(k+1,i),c(k+1,i+1),t,m,p);bar(c(k,i+k%2),c(k+1,i+1-k%2),t,m,p)}}};
  // ---- hull ----
  layer(x=>kr(x),()=>3.7,6,Bot);layer(()=>3.6,()=>4.35,1,Bk,-.03);layer(()=>4.25,sh,5,Hc);layer(x=>sh(x)-.1,x=>sh(x)+.1,1,Dk,.1);
  const D=x=>sh(x)+.1;
  body([[39.6,1.5,.15,.3],[38.6,1.5,.8,1.05],[36,1.5,1.1,1.3],[31,1.6,.6,1.1]],Bot);
  S2.forEach(s=>{
    patch(-44.6,40,.95,.55,.07,T,s,true);patch(-44.6,40,1.95,1.88,.05,S2c,s,true);patch(-44.6,40,.1,-.06,.1,S2c,s,true);
    for(let i=0;i<17;i++)patch(-42+i*4.8,-41.95+i*4.8,4.6,7.2,.045,S2c,s);
    for(let i=0;i<15;i++)patch(-41+i*4.4,-40.7+i*4.4,6.5,6.8,.06,i%3?Gl:Bk,s);
    for(const x of [-20,-9,7]){patch(x-1.1,x+1.1,5.4,6.7,.05,St,s);for(let i=0;i<4;i++)patch(x-1,x+1,5.52+i*.31,5.64+i*.31,.1,S2c,s)}
    patch(35.3,36.6,7.5,8.7,.05,Bk,s);const z=s*(hb(35.9,8)+.1);B(.18,1.1,.2,St,35.9,7.2,z);B(.9,.2,.22,St,35.9,7.1,z);
    bar([-14,1,s*5.2],[12,1,s*5.2],.1,Bk,root,.7);rod([-24,1.2,s*2.4],[-35,1.5,s*2.4],.18,St);bar([-33.6,1.5,s*2.4],[-33.6,3.5,s*2.4],.25,Bot);prop(-35.4,1.5,s*2.4,1.45,Br);
    K.extrude([[-37.2,.6],[-39.2,.6],[-39.6,3.5],[-36.8,3.5]],.3,Bot,s*2.4);
    for(let i=0;i<6;i++)patch(38.6,38.8,4.6+i*.55,4.75+i*.55,.05,W,s)});
  sideNum('62',30.12,5.42,1.05,.055,Bk);sideNum('62',30,5.5,1.05,.09,Nu);
  // transom: door, vents, towed gear hatch
  B(.16,2.4,4.2,S2c,-45.03,5,0);for(let i=0;i<5;i++)B(.24,.1,4,Hc3,-45.05,5.2+i*.45,0);S2.forEach(s=>{B(.16,.9,1.1,Bk,-45.03,6.4,s*4.3);B(.2,.4,2.4,T,-45.03,8,s*4.4);for(let i=0;i<4;i++)B(.3,.06,.5,Rl,-45.08,4.8+i*.5,s*5.4)});
  // ---- superstructure ----
  const six=(x0,x1,x2,w,wf,y0,y1,k,fs,m)=>K.frustum([[x0,-w],[x1,-w],[x2,-wf],[x2,wf],[x1,w],[x0,w]],[[x0,-w+k],[x1,-w+k],[x2-fs,-wf+k],[x2-fs,wf-k],[x1,w-k],[x0,w-k]],y0,y1,m);
  six(-2,10,19,6.3,5.5,D(0)-.1,12,.4,.9,Sp);blk(-14,-2,3.6,-14,-2,3.45,D(0)-.1,12,Sp);blk(-26,-14,6.3,-25.8,-14,5.8,D(0)-.1,13.9,Sp);
  six(-2,10,17.9,5.85,5.05,12,12.1,0,0,Rf);blk(-14,-2,3.4,-14,-2,3.4,12,12.1,Rf);blk(-25.6,-14.1,5.7,-25.6,-14.1,5.7,13.9,14,Rf);
  six(-1.5,11,16.4,5.1,4.3,12.1,15.3,.5,1.3,Sp);six(-1.2,10.8,14.8,4.5,3.7,15.3,15.4,0,0,Rf);
  // bridge windows with wipers sill and brow
  for(let i=0;i<8;i++){const w=B(.1,.85,.78,Gl,15.62,13.75,(i-3.5)*.93);w.rotation.z=.38;}
  B(.35,.14,7.7,S2c,15.35,14.75,0);
  S2.forEach(s=>{for(let i=0;i<6;i++){const w=B(.95,.8,.1,Gl,9.8-i*1.15,13.75,s*4.82);w.rotation.x=-s*.155}B(8,.12,.4,S2c,7,14.7,s*4.72);B(6,.22,.12,T,-.6+3.6,15.05,s*4.66);
    B(2.4,.14,1.3,Rf,8.2,12.95,s*5.35);bar([7.4,12.95,s*5.8],[7.4,12.1,s*5.2],.12,St);bar([9,12.95,s*5.8],[9,12.1,s*5.2],.12,St);rail([[7,13.09,s*5],[7,13.09,s*5.95],[9.4,13.09,s*5.95],[9.4,13.09,s*5]],.95,.8,Rl,root,.05);C(.18,.8,St,8.9,13.05,s*5.6);rod([8.9,14,s*5.6],[9.2,14,s*5.7],.26,S2c)});
  // deckhouse sides: doors, louvres, pipes, ladders, fittings
  S2.forEach(s=>{for(const x of [13.5,9,1.5,-15.6,-21,-24.6]){const z=s*(x>10?5.95:6.27);B(.8,1.8,.14,S2c,x,D(0)+.12,z);B(.6,.05,.3,St,x,D(0)+.05,z);B(.1,.1,.2,Bk,x+.25,D(0)+1,z)}
    for(const x of [4,6.5,-18.2,-22.8]){B(1.2,.8,.12,Bk,x,10.5,s*6.1);for(let i=0;i<4;i++)B(1.2,.07,.2,S2c,x,10.56+i*.2,s*6.1)}
    B(12,.08,.1,S2c,4,11.6,s*5.98);B(11.4,.08,.1,S2c,-20,12.7,s*5.95);B(11.4,.08,.1,S2c,-20,10.4,s*6.18);
    for(const x of [-.6,3,10.4,-17,-20,-23.6]){rod([x,9.1,s*6.27],[x,12-(x<-10?-1.5:0),s*(x<-10?5.86:5.95)],.06,S2c);B(.22,.3,.16,x%2?R:S2c,x+.5,9.9,s*6.2)}
    for(let i=0;i<6;i++){const x=i<3?12-i*4.4:-15.4-(i-3)*4;B(.2,.16,.2,W,x,11.45+(i>2?1.6:0),s*(i<1?5.65:i<3?6.02:5.95))}
    for(const [x,y0,n,z] of [[-2.6,9.2,8,3.62],[-13.6,12.2,5,0]])if(z)for(let i=0;i<n;i++)B(.5,.05,.16,Rl,x,y0+i*.36,s*z);
    for(let i=0;i<7;i++)rod([-12.8+i*1.35,10.9,s*3.9],[-11.75+i*1.35,10.9,s*3.9],.3,W);bar([-13.2,10.55,s*3.85],[-3.6,10.55,s*3.85],.1,St);});
  // ---- 76 mm gun ----
  {const x=31,y=D(x);C(1.75,.4,S2c,x,y-.22,0,root,12);const g=group(x,y+.17,0);g.name='turret_1';g.scale.setScalar(.72);
   K.frustum([[-2.6,-1.5],[-1.7,-2.1],[1.4,-2.1],[2.9,-.8],[2.9,.8],[1.4,2.1],[-1.7,2.1],[-2.6,1.5]],[[-1.9,-.9],[-1.3,-1.3],[.3,-1.3],[1,-.5],[1,.5],[.3,1.3],[-1.3,1.3],[-1.9,.9]],0,2.7,Sp,g);
   B(1.5,.1,1.1,T,-.7,2.67,0,g);S2.forEach(s=>{const b=B(1.2,.8,.12,S2c,-.5,.8,s*1.88,g);b.rotation.x=-s*.28;C(.12,.35,St,-1.5,2.65,s*.7,g)});
   const b=group(1.6,1.5,0,g);b.name='barrel_1';b.rotation.z=.14;B(1.5,.9,.8,St,.1,-.45,0,b);rod([.5,0,0],[6.6,0,0],.15,St,b);rod([1,0,0],[3,0,0],.24,St,b);rod([6.1,0,0],[6.7,0,0],.21,Bk,b)}
  // ---- vertical launchers ----
  let nh=0;const vls=(X,y,nx,nz,p,m)=>{B(nx*p+.4,.22,nz*p+.4,S2c,X,y-.05,0);B(nx*p+.15,.1,nz*p+.15,Bk,X,y+.13,0);
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=X+(i-(nx-1)/2)*p,z=(j-(nz-1)/2)*p,h=group(x-p*.42,y+.27,z);h.name='hatch_'+(++nh);
      B(p*.86,.1,p*.86,m,p*.43,-.04,0,h);B(p*.45,.07,p*.12,S2c,p*.43,.04,0,h);B(.14,.16,p*.4,St,0,-.06,0,h);}};
  K.frustum([[18.8,-4.9],[24.6,-4.5],[24.6,4.5],[18.8,4.9]],[[18.8,-4.7],[24.3,-4.3],[24.3,4.3],[18.8,4.7]],D(18)-.1,10.9,Sp);vls(21.5,10.9,4,7,1.18,Lid);
  vls(-17.6,14,3,8,1.0,Lid);
  // ---- main mast with four fixed radar faces ----
  const MX=6.4,dia=r=>[[MX+r,0],[MX,r],[MX-r,0],[MX,-r]];
  K.frustum(dia(4.2),dia(3.9),15.35,16.6,Sp);K.frustum(dia(3.9),dia(2.4),16.6,23,Sp);K.frustum(dia(2.7),dia(2.7),23,23.25,Rf);K.frustum(dia(2.2),dia(1.3),23.2,24.8,Sp);
  for(let i=0;i<4;i++){const g=group(MX,19.7,0);g.rotation.y=Math.PI/4+i*Math.PI/2;const f=group(2.24,0,0,g);f.rotation.z=.164;
    const p=(r,t,m,x)=>{const o=add(UC[8],m,x,0,0,f);o.scale.set(r,t,r);o.rotation.set(0,Math.PI/8,-Math.PI/2,'ZYX')};
    p(1.6,.16,S2c,.05);p(1.42,.16,Pn,.1);for(let a=0;a<4;a++)for(let b=0;b<4;b++)if((a%3)||(b%3))B(.05,.55,.55,Pn2,.19,-1.24+a*.63,-.945+b*.63,f);B(.08,.12,2.6,S2c,.04,-1.95,0,f);B(.08,.12,2.4,T,.05,2.15,0,f);
    for(let k=0;k<6;k++)B(.12,.05,.45,Rl,.02,-3+k*.32,1.6,f)}
  rail([...dia(2.6),dia(2.6)[0]].map(([x,z])=>[x,23.2,z]),.95,.9,Rl,root,.05);
  lattice(MX,0,24.7,29,.85,.4,5,S2c,.09);B(1.3,.12,1.3,Rf,MX,29,0);C(.1,2.6,St,MX-.3,29.1,0,root,6);
  for(const [y,l] of [[26.1,2.5],[27.7,1.8]]){B(.14,.14,l*2,St,MX,y,0);B(l*1.6,.14,.14,St,MX,y,0);S2.forEach(s=>{C(.27,.5,W,MX,y+.1,s*l*.95);C(.05,1.4,St,MX,y,s*l*.6,root,6);B(.3,.35,.3,S2c,MX+s*l*.75,y,0)})}
  {const g=group(MX+.3,29.1,0);g.name='radar_1';C(.22,.3,St,0,0,0,g);B(.22,.35,2.5,W,0,.28,0,g);B(.24,.08,2.5,S2c,0,.4,0,g)}
  // bridge roof: director, domes, decoys, lamps
  {const g=group(12.9,15.4,1.9);g.name='radar_2';C(.3,.6,St,0,0,0,g);B(.6,.75,.7,S2c,0,.5,0,g);rod([.3,.95,0],[.5,1.03,0],.55,W,g,12)}
  C(.4,.45,S2c,12.9,15.35,-1.9);S(BALL,.62,.62,.62,W,12.9,16.25,-1.9);
  S2.forEach(s=>{const g=group(1.2,15.35,s*3.3);C(.4,.3,St,0,0,0,g);for(let i=0;i<6;i++)rod([(i%3)*.32-.3,.25,(i>1.5+1?.3:0)*s],[(i%3)*.32-.3,1.2,(i>2.5?.3:0)*s+.6*s],.13,i%2?St:Bk,g);
    B(.5,.4,.5,S2c,10.4,15.4,s*3.6);C(.06,3.2,St,-.7,15.3,s*4.2,root,6);C(.2,.35,S2c,8,15.4,s*4);rail([[-1.1,15.4,s*4.42],[10.6,15.4,s*4.42],[14.5,15.4,s*3.6]],.85,1.5,Rl,root,.05)});
  // ---- canted anti-ship missile canisters ----
  for(let k=0;k<4;k++){const s=k%2?1:-1,x=-3-k*1.42,g=group(x,12.05,0);B(1.25,.16,2.8,St,0,0,0,g);for(let i=0;i<2;i++)for(let j=0;j<2;j++){const q=(i-.5)*.64,h=.5+j*.66,a=[q,h,-s*2.5],b=[q,h+1.15,s*2.5];rod(a,b,.29,Hc3,g);const P=f=>[q,h+1.15*f,-s*2.5+5*s*f];for(const f of [.02,.3,.7,.985])rod(P(f-.012),P(f+.022),.33,S2c,g);rod(P(1),P(1.012),.24,St,g)}
    S2.forEach(e=>{B(.09,1.95,.12,St,e*.66,.1,s*1.3,g);B(.09,1.1,.12,St,e*.66,.1,-s*1,g);bar([e*.66,.15,s*.5],[e*.66,1.9,s*1.3],.08,St,g)})}
  // ---- funnel ----
  blk(-13.4,-9,2.1,-13,-10,1.55,12.05,18.8,Sp);blk(-13.12,-9.72,1.75,-13.08,-9.8,1.7,17.1,17.8,T);blk(-13,-10,1.55,-12.9,-10.2,1.4,18.75,19.3,Bk);
  for(const x of [-12.3,-11])S2.forEach(s=>{rod([x,19.2,s*.65],[x-.35,20.2,s*.65],.36,St);rod([x-.34,20.17,s*.65],[x-.36,20.24,s*.65],.28,Bk)});
  S2.forEach(s=>{for(let i=0;i<6;i++){const b=B(2,.14,.12,Bk,-11.3,13.4+i*.36,s*(1.98-.03*i));b.rotation.x=-s*.08}B(.09,3,.09,S2c,-12.7,13,s*1.98);});
  for(let i=0;i<14;i++)B(.12,.05,.42,Rl,-13.4+i*.028,12.5+i*.4,0);
  rail([[-13.3,12.1,-3.35],[-8.9,12.1,-3.35]],.9,1.2,Rl,root,.05);rail([[-13.3,12.1,3.35],[-8.9,12.1,3.35]],.9,1.2,Rl,root,.05);
  // satcom domes, 25 mm mounts, torpedo tubes, vents on the hangar roof
  S2.forEach((s,k)=>{C(.45,.5,S2c,-15.2,13.95,s*4.9);S(BALL,.72,.72,.72,W,-15.2,15,s*4.9);
    const g=group(-23.4,13.95,s*4.3);g.name='turret_'+(k+2);C(.6,.3,St,0,0,0,g);B(1,.8,.95,Sp,-.1,.3,0,g);B(.5,.06,.5,T,-.2,1.08,0,g);S(BALL,.2,.2,.2,Gl,.2,1.25,s*-.3,g);const b=group(.35,.75,0,g);b.name='barrel_'+(k+2);b.rotation.z=.12;rod([0,0,0],[2.5,0,0],.07,St,b);rod([0,0,0],[.9,0,0],.14,Bk,b);g.rotation.y=-s*(Math.PI/2+.4);
    {const t=group(-20.4,13.95,s*5);B(1,.3,.6,St,0,0,0,t);for(const [q,h] of [[-.22,.5],[.22,.5],[0,.88]]){rod([-1.4,h,q],[1.4,h,q],.2,S2c,t);rod([1.38,h,q],[1.46,h,q],.16,Bk,t)}}
    rail([[-14.2,13.98,s*5.65],[-25.5,13.98,s*5.65]],.95,1.4,Rl,root,.05);rail([[-1.8,12.08,s*5.75],[6.6,12.08,s*5.75]],.95,1.4,Rl,root,.05);
    for(let i=0;i<3;i++){B(.6,.5,.6,S2c,5-i*2.2,12.08,s*5.35);B(.7,.08,.7,Rf,5-i*2.2,12.58,s*5.35)}
    C(.06,4.6,St,-25.3,13.9,s*1.2,root,6);C(.06,4,St,-1.8,12,s*5.2,root,6);
    // waist: boat, cradle, davit
    const y=D(0);boat(-7.6,y+.3,s*5.05,6.8,Or);B(.7,.1,.5,Oa,-5,y+1.35,s*5.05);for(const x of [-5.6,-9.4])B(.2,.6,1.6,St,x,y-.05,s*5.05);
    C(.24,3.3,S2c,-12.6,y-.1,s*4.8);bar([-12.6,y+3.1,s*4.8],[-7.6,y+3.7,s*5],.22,S2c);bar([-12.6,y+1.6,s*4.8],[-10.4,y+3.3,s*4.9],.12,St);B(.05,2.6,.05,Bk,-7.7,y+1.1,s*5);B(.3,.35,.3,Oa,-7.7,y+3.2,s*5);
    rail([[-2.3,y,s*6.35],[-13.8,y,s*6.35]],1,1.4,Rl,root,.05);
    rod([-3.2,9.5,s*3.95],[-3.2,9.5,s*4.4],.4,S2c);B(1.2,.7,.5,S2c,-11.4,9.1,s*3.9)});
  for(let i=0;i<4;i++){C(.24,.35,S2c,-21.6,13.95,(i-1.5)*1.5);C(.36,.12,Rf,-21.6,14.28,(i-1.5)*1.5)}B(1.2,.05,6,T,-23.9,13.98,0);
  rail([[-25.5,13.98,-5.6],[-25.5,13.98,5.6]],.95,1.4,Rl,root,.05);rail([[17.7,12.08,-4.9],[17.7,12.08,4.9]],.95,1.4,Rl,root,.05);
  B(1.4,.05,5.6,T,10.9,15.37,0);
  // ---- hangar face and flight deck ----
  const fy=D(-30);B(.16,3.9,5.2,S2c,-26,fy-.05,-.3);for(let i=0;i<11;i++)B(.24,.06,5.1,St,-26,fy+.25+i*.33,-.3);S2.forEach(s=>{B(.2,4,.2,Hc3,-26.02,fy-.05,-.3+s*2.7);B(.18,.2,.3,Oa,-25.92,13.4,s*4.6)});B(.2,.2,5.6,Hc3,-26.02,fy+3.85,-.3);B(.18,1.8,.8,S2c,-25.98,fy,4.4);B(.3,.6,1.1,Gl,-25.9,fy+3,4.2);B(.3,.1,1.3,S2c,-25.92,fy+3.65,4.2);
  ring(5.2,.32,T,-35.2,fy-.02,0);ring(3.6,.16,W,-35.2,fy-.02,0);B(18,.06,.16,W,-35.4,fy,0);B(.16,.06,11.6,W,-35.2,fy,0);B(.18,.06,11.6,W,-27.2,fy,0);B(.18,.06,11.4,W,-44.2,fy,0);
  S2.forEach(s=>{B(17,.06,.14,W,-35.7,fy,s*5.75);for(let i=0;i<9;i++)C(.1,.08,St,-43+i*1.9,fy-.01,s*4.4,root,6);
    for(let i=0;i<7;i++){const x=-43.2+i*2.45,z=s*(hb(x,8.9)-.05);for(const e of [-1.05,0,1.05])bar([x+e,fy-.12,z],[x+e,fy+.02,z+s*1],.06,St);for(const f of [.33,.66,1])bar([x-1.1,fy-.12+.14*f,z+s*f],[x+1.1,fy-.12+.14*f,z+s*f],.05,Rl)}});
  for(let i=0;i<4;i++){B(.9,.06,2.4,St,-45.4,fy-.15,(i-1.5)*2.8);B(.9,.08,.06,Rl,-45.4,fy-.13,(i-1.5)*2.8+1.2)}
  deckNum('62',-42.6,fy,-3.6,.6,-Math.PI/2,W,.11);
  heli(-34,fy,0,0,1,Heli,Heli2);
  // ---- foredeck ----
  S2.forEach(s=>{const P=[];for(let x=19.5;x<=43.8;x+=2.4)P.push([x,D(x)-.02,s*Math.max(.2,hb(x,sh(x))-.2)]);rail(P,1.05,1.5,Rl,root,.05);
    for(const x of [38,27.6,-43.8,-27.6]){const z=s*(hb(x,sh(x))-.6);for(const e of [-.28,.28])C(.13,.42,St,x+e,D(x)-.04,z);B(.9,.08,.32,St,x,D(x)-.04,z)}
    C(.36,.55,St,37.8,D(37.8)-.06,s*.75);C(.44,.1,S2c,37.8,D(37.8)+.48,s*.75);bar([38,D(38)+.06,s*.75],[41,D(41)+.06,s*.5],.13,Bk);
    B(.8,.3,.7,S2c,27.3,D(27.3)-.05,s*2.4);C(.22,.45,S2c,35.8,D(35.8)-.06,s*1.6);C(.32,.12,Rf,35.8,D(35.8)+.36,s*1.6);C(.2,.55,S2c,26,D(26)-.05,s*3.6);S(BALL,.24,.24,.24,S2c,26,D(26)+.55,s*3.6);
    bar([25.6,D(25.6)+.3,s*4.3],[28,D(28)+.3,0],.7,Sp,root,.1);for(let i=0;i<4;i++)bar([26+i*.55,D(26)+.0,s*(3.6-i*1)],[25.6+i*.55,D(26)+.0,s*(3.6-i*1)],.4,S2c,root,.08);
    C(.08,.8,St,16.3,12.1,s*3.6,root,6);rod([16.1,12.95,s*3.6],[17.6,13.05,s*3.6],.06,Bk);B(.4,.4,.06,S2c,16.5,12.75,s*3.6);
    for(let i=0;i<5;i++)B(.5,.5,.35,S2c,13-i*3,12.08,s*(i?5.05+.1:4.9))});
  
  C(.07,2.2,Rl,43.7,D(43.7)-.1,0,root,6);
}});
