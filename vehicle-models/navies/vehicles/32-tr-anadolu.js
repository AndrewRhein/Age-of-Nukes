// Anadolu-type drone carrier, true proportions. +X bow, keel y=0, waterline y=7.
registerVehicle({ id:'tr-anadolu', nation:'Turkey', name:'Anadolu', role:'Drone carrier and assault ship', naval:true, draft:7, build(K){
  const cfg={d:7,dk:25.4,rise:0,xa:-115.5,x1:44,x2:-60,xk:-55,krise:4.8,bw:14.8,bd:15.7,taper:.04,step:5,pw:5.2,xb:y=>y<7?96+6*Math.pow(y/7,.7):102+11.5*(y-7)/18.4};
  const Hc=K.paint(0x6d777d), Sp=K.paint(0x737d83), Tr=K.paint(0x59636a), Dk=K.paint(0x2e3335), Rmp=K.paint(0x33383a), Lf=K.paint(0x3b4144), Bot=K.paint(0x4c2a26), Dr=K.paint(0x7e8587), Dr2=K.paint(0x626b70), Hel=K.paint(0x646b64), Hel2=K.paint(0x474d49), Ol=K.paint(0x5a5f50);
  const Bk=K.mats.dark, St=K.mats.steel, W=K.M(0xb2b5b0), Nu=K.M(0xe4e6e2), Gl=K.M(0x1b282f,{roughness:.3}), Rl=K.M(0x66706f), Y=K.M(0x8f7f45), Or=K.M(0x565b5c), Oa=K.M(0x8a5a3a), R=K.M(0x6f3a30), Br=K.M(0x80693c);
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
  layer(x=>kr(x),()=>6.7,6,Bot);layer(()=>6.6,()=>8,1,Bk,-.05);layer(()=>7.9,sh,6,Hc);
  body([[104,2.6,.3,.6],[102,2.6,1.7,2.1],[96,2.7,2.3,2.5],[82,3,1.2,2]],Bot);
  const DY=27, IZ=11.6, RZ=-5.6, rampH=x=>x>67?5.2*Math.pow((x-67)/48.5,1.8):0, onR=(x,z)=>DY+(z>-14.2&&z<3?rampH(x):0);
  K.plate([[-115.5,-15.4],[-115.5,15.4],[-100,16],[84,16],[104,13],[112,8.4],[114.6,3],[114.6,-14.2],[98,-15.8],[84,-16],[-100,-16]],25.2,DY,Dk,root,.2);
  // ski-jump with ribbed overhanging lip
  const R0=[];for(let i=0;i<=16;i++){const x=67+i*48.5/16,h=DY+.1+rampH(x);R0.push([[x,25.5,-14.2],[x,h,-14.2],[x,h,3],[x,25.5,3]])}loft(R0,Rmp);
  B(.4,.7,17.3,T,115.5,DY+4.5,-5.6);for(let i=0;i<10;i++)B(.4,3.6,.35,Tr,115.55,DY+.7,-13.5+i*1.76);
  const line=(x0,x1,z,w,m)=>{const X=[];if(x0<67)X.push(x0);if(x1>67){const s=Math.max(x0,67),k=Math.ceil((x1-s)/5);for(let i=0;i<=k;i++)X.push(s+(x1-s)*i/k)}else X.push(x1);
    for(let i=0;i<X.length-1;i++)bar([X[i],onR(X[i],z)+.08,z],[X[i+1],onR(X[i+1],z)+.08,z],.3,m,root,w)};
  line(-112,115,RZ-5.4,.3,W);line(-112,115,RZ+5.4,.3,W);for(let i=0;i<22;i++)if(i<2||i>4)line(-108+i*10,-103+i*10,RZ,.28,W);line(-112,66,2.6,.25,Y);
  S2.forEach(s=>line(68,114.5,RZ+s*8,.8,T));B(1.2,.2,29,T,-113.6,DY-.03,0);
  // hull sides: one continuous stripe, plating strakes, ports, louvres, boat bays
  S2.forEach(s=>{
    patch(-115,103,4.2,3.1,.2,T,s,true);patch(-115,100,.35,-.05,.25,Tr,s,true);patch(-115,96,15.2,15.4,.16,Tr,s);patch(-115,90,10.8,10.95,.15,Tr,s);
    for(let i=0;i<20;i++)patch(-108+i*10,-107.85+i*10,8.6,22.4,.14,Tr,s);
    for(let i=0;i<34;i++){const x=-104+i*5.6;patch(x,x+.55,19.2,19.75,.18,i%5?Gl:Bk,s);if(i%2)patch(x+2,x+2.5,16.8,17.3,.18,Bk,s)}
    for(const x of [-92,-72,64,78]){patch(x-2.6,x+2.6,12,14.6,.15,St,s);for(let i=0;i<6;i++)patch(x-2.4,x+2.4,12.25+i*.4,12.4+i*.4,.25,Tr,s)}
    for(const x of [-50,-24,14,42]){patch(x-6.6,x+6.6,12.6,18,.15,Bk,s);patch(x-6.9,x+6.9,17.9,18.2,.4,Hc,s);patch(x-6.9,x+6.9,12.4,12.7,.7,Hc,s);const z=s*(hb(x,14)+.9);
      boat(x,13,z,10,x%4?Or:W);for(const e of [-3,3]){bar([x+e,13,s*(hb(x,13)-.4)],[x+e,13,z+s*1],.25,St);bar([x+e,17.6,s*(hb(x,17)-.4)],[x+e,17.6,z],.3,Hc);B(.1,3.4,.1,Bk,x+e,14,z)}
      for(let i=0;i<4;i++)rod([x-5.8+i*3,16.2,s*(hb(x,16)+.1)],[x-4.4+i*3,16.2,s*(hb(x,16)+.1)],.35,W)}
    for(const x of [-60,-37,-5,28,55]){patch(x-.6,x+.6,12.2,14.4,.17,Tr,s);patch(x-1,x+1,11.95,12.15,.8,St,s)}
    patch(94,96.6,18.4,20.8,.16,Bk,s);const az=s*(hb(95.3,18)+.3);B(.45,2.4,.5,St,95.3,16.6,az);B(2.2,.45,.5,St,95.3,16.4,az);
    for(let i=0;i<8;i++)patch(100,100.35,8.4+i*1,8.7+i*1,.17,W,s);
    bar([-55,1.5,s*12.6],[45,1.5,s*12.6],.3,Bk,root,1.5);
    B(3,3.4,1,Bot,-98,2.9,s*7);body([[-93.4,2.8,.35,.35],[-95,2.8,1.1,1.1],[-100,2.8,1.1,1.1],[-102.6,2.8,.6,.6]],Bot,root,s*7);prop(-103,2.8,s*7,2.4,Br)});
  sideNum('400',84,14.65,1.9,.2,Bk);sideNum('400',84.15,14.8,1.9,.28,Nu);
  // deck edge: knees, walkways with rafts, railings, nets
  S2.forEach(s=>{for(let i=0;i<34;i++){const x=-112+i*5.6,z=hb(x,23);if(z<14.4)bar([x,22.6,s*(z-.2)],[x,25.3,s*15.3],.25,Tr)}
    for(const [a,b] of [[-98,-58],[-54,-22],[-16,24],[30,62]]){B(b-a,.2,1.3,Tr,(a+b)/2,25,s*16.55);rail([[a,25.2,s*17.1],[b,25.2,s*17.1]],1.1,3.4,Rl,root,.1);
      for(let x=a+1.5;x<b-2;x+=3.4)rod([x,25.75,s*16.4],[x+1.5,25.75,s*16.4],.34,W);
      for(let x=a;x<=b;x+=6)bar([x,25.1,s*17],[x,25.5,s*18.3],.12,St);for(const f of [.5,1])bar([a,25.1+.4*f,s*(17+1.3*f)],[b,25.1+.4*f,s*(17+1.3*f)],.1,Rl)}});
  // ---- stern: well dock with ramp lowered, landing craft on it ----
  B(.5,9,15.6,Bk,-115.5,7.6,0);S2.forEach(s=>{B(.9,10,.7,Tr,-115.6,7.2,s*8.1);B(.6,2,2.6,St,-115.5,18.4,s*11.4);for(let i=0;i<5;i++)B(.75,.14,2.5,Tr,-115.55,18.6+i*.36,s*11.4);B(.6,2.2,2,Bk,-115.5,10.4,s*11);B(.6,.7,9,T,-115.55,23.2,s*8.2);B(.5,1.9,.8,Tr,-115.6,13.6,s*10.6);for(let i=0;i<8;i++)B(.5,.08,.6,Rl,-115.65,9+i*.6,s*13)});
  B(.9,.7,17,Tr,-115.6,16.7,0);for(let i=0;i<7;i++)B(.7,.25,.5,W,-115.7,16.3,(i-3)*2.1);B(1.6,.2,15,Tr,-116.1,20.8,0);rail([[-116.8,21,-7.4],[-116.8,21,7.4]],1.1,1.8,Rl,root,.1);
  {const g=group(-115.6,7.5,0);g.name='ramp';g.rotation.z=.06;B(13,.6,15.2,Tr,-6.5,-.3,0,g);for(let i=0;i<14;i++)B(.2,.16,14.6,St,-1+i*-.88,.28,0,g);S2.forEach(s=>{B(13,.4,.4,Hc,-6.5,.3,s*7.3,g);bar([-12,.5,s*7.6],[-.1,8.4,s*7.6],.14,Bk,g);B(1.2,.2,.6,Y,-12.2,.28,s*6,g)});
   const c=group(-5.6,.4,0,g);body([[8,.9,2.1,.7],[6.6,.7,2.5,.75],[-8,.7,2.5,.75]],Tr,c);S2.forEach(s=>{B(13.6,1.4,.45,Tr,-.4,1.3,s*2.3,c);rail([[-7,2.7,s*2.3],[6,2.7,s*2.3]],.8,1.6,Rl,c,.07);for(let i=0;i<5;i++)rod([-4.6+i*2.4,1,s*2.45],[-4.6+i*2.4,1,s*2.7],.4,Bk,c)});B(2.8,2.4,2.4,Tr,-5.8,1.3,1.1,c);B(.12,.7,2,Gl,-4.36,2.7,1.1,c);B(3,.16,2.6,Hc,-5.8,3.7,1.1,c);C(.06,2.4,St,-6.4,3.8,1.1,c,6);const f=B(.3,2.3,4.2,Hc,7.9,.8,0,c);f.rotation.z=-.25;
   B(5,.9,2.4,Ol,1.6,1.5,0,c);blk(-.6,3.6,1.2,-.1,2.8,.95,2.4,3.1,Ol,c);C(.7,.45,Ol,1.3,3.05,0,c,12);rod([1.6,3.3,0],[4.2,3.5,0],.09,Bk,c)}
  // ---- island ----
  const ib=(x0,x1,w0,X0,X1,w1,y0,y1,m)=>{const o=blk(x0,x1,w0,X0,X1,w1,y0,y1,m);o.position.z=IZ;return o}, roof=(x0,x1,w,y)=>B(x1-x0,.16,w*2,Lf,(x0+x1)/2,y-.02,IZ);
  ib(-25,28,4,-25,27.6,3.9,DY-.1,30.4,Sp);ib(-22,26,3.7,-22,25.4,3.6,30.4,33.6,Sp);ib(-18,25,3.6,-17.6,24,3.4,33.6,36.8,Sp);ib(9,23.6,3.6,9.2,22.6,3.4,36.8,39.8,Sp);ib(-17,-6,3,-16.8,-6.4,2.8,36.8,39.2,Sp);
  roof(-24.8,27.4,3.85,30.4);roof(-21.8,25.2,3.5,33.6);roof(-17.4,23.8,3.3,36.8);roof(9.3,22.5,3.3,39.8);roof(-16.7,-6.5,2.7,39.2);
  B(3.4,.08,4.8,T,15,39.92,IZ);
  for(let i=0;i<8;i++){const w=B(.2,1.05,.7,Gl,23.12,38,IZ+(i-3.5)*.82);w.rotation.z=.32;const v=B(.2,1,.7,Gl,24.55,34.9,IZ+(i-3.5)*.82);v.rotation.z=.3}
  B(.6,.16,7,Tr,23.1,39.3,IZ);
  S2.forEach(s=>{const z=IZ+s*3.5;for(let i=0;i<11;i++)B(.85,1.05,.2,Gl,21.8-i*1.15,38,z);B(13,.14,.5,Tr,15.6,39.25,z);for(let i=0;i<14;i++)B(.6,.6,.2,i%4?Gl:Bk,21-i*2.7,35.2,z);for(let i=0;i<12;i++)B(.6,.6,.2,i%3?Gl:Bk,23-i*3.7,32.1,IZ+s*3.68);
    for(let i=0;i<8;i++){B(.95,2,.18,Tr,25-i*6.6,DY+.1,IZ+s*3.98);B(.12,.12,.3,Bk,25.3-i*6.6,DY+1.1,IZ+s*4);B(1.7,1.1,.2,Bk,22-i*6.6,28.3,IZ+s*3.96);for(let k=0;k<4;k++)B(1.7,.08,.3,Tr,22-i*6.6,28.4+k*.27,IZ+s*3.98);B(.3,.5,.25,i%3?Tr:R,23.7-i*6.6,28.2,IZ+s*4.02);rod([20.2-i*6.6,DY,IZ+s*4.05],[20.2-i*6.6,33.4,IZ+s*3.75],.1,Tr);B(.4,.25,.3,W,21-i*6.6,29.9,IZ+s*4)}
    for(let i=0;i<6;i++){B(.8,1.9,.18,Tr,18-i*7,30.6,IZ+s*3.7);B(1.3,.8,.18,Bk,14-i*6,34.2,z)}
    B(52,.12,.16,Tr,1.4,29.7,IZ+s*3.98);B(40,.12,.16,Tr,3,33.2,IZ+s*3.66);
    rail([[-24.6,30.5,IZ+s*3.8],[27.2,30.5,IZ+s*3.8]],1.05,2.1,Rl,root,.09);rail([[-21.6,33.7,IZ+s*3.5],[25,33.7,IZ+s*3.5]],1.05,2.1,Rl,root,.09);rail([[-17.3,36.9,IZ+s*3.25],[9,36.9,IZ+s*3.25]],1.05,2.1,Rl,root,.09);rail([[9.4,39.9,IZ+s*3.2],[22.3,39.9,IZ+s*3.2]],1.05,1.8,Rl,root,.09);
    // bridge wing
    B(3,.2,1.7,Lf,20.6,36.7,IZ+s*4.1);rail([[19.2,36.9,IZ+s*3.4],[19.2,36.9,IZ+s*4.9],[22,36.9,IZ+s*4.9],[22,36.9,IZ+s*3.4]],1,1,Rl,root,.09);bar([20.6,36.7,IZ+s*4.7],[20.6,35,IZ+s*3.4],.2,Tr);C(.25,.9,St,21.5,36.8,IZ+s*4.5);});
  for(const [x,y,w] of [[25.2,33.7,3.4],[27.2,30.5,3.7]])rail([[x,y,IZ-w],[x,y,IZ+w]],1.05,1.8,Rl,root,.09);
  // flight control bay facing the deck
  B(6,1.9,1.5,Sp,1,33.8,IZ-4.1);B(6.3,.16,1.8,Tr,1,35.7,IZ-4.1);for(let i=0;i<6;i++)B(.8,.95,.16,Gl,1+(i-2.5)*.95,34.5,IZ-4.9);B(6.2,.16,1.6,Tr,1,33.65,IZ-4.1);
  // twin funnels: louvres, team band, sooty uptakes
  for(const [x,h] of [[3.4,45.2],[-11.6,44.4]]){const y=x>0?36.7:39.1;ib(x-3,x+2.8,2.4,x-2.8,x+1.6,1.9,y,h,Sp);ib(x-2.92,x+1.95,2.07,x-2.88,x+1.84,2,h-2,h-1.1,T);ib(x-2.8,x+1.6,1.9,x-2.7,x+1.4,1.8,h-.05,h+.7,Bk);for(const e of [-1.9,-.6,.7])S2.forEach(s=>{rod([x+e,h+.5,IZ+s*.8],[x+e-.45,h+1.7,IZ+s*.8],.42,St);rod([x+e-.44,h+1.67,IZ+s*.8],[x+e-.47,h+1.75,IZ+s*.8],.32,Bk)});
    for(let i=0;i<7;i++)S2.forEach(s=>{const b=B(2.8,.16,.2,Bk,x-.3,y+1+i*.42,IZ+s*(2.33-i*.026));b.rotation.x=-s*.07});for(let i=0;i<9;i++)B(.2,.08,.6,Rl,x-3.02+i*.02,y+.4+i*.5,IZ)}
  // masts
  let nrd=0;const gal=(x,y,r)=>{B(r*2,.2,r*2,Lf,x,y,IZ);rail([[x-r,y+.2,IZ-r],[x+r,y+.2,IZ-r],[x+r,y+.2,IZ+r],[x-r,y+.2,IZ+r],[x-r,y+.2,IZ-r]],1,1.2,Rl,root,.08)};
  const bq=(x,e)=>[[x-e,IZ-e],[x+e,IZ-e],[x+e,IZ+e],[x-e,IZ+e]];
  K.frustum(bq(15,1.7),bq(15,1.2),39.8,44.4,Sp);gal(15,44.3,1.9);lattice(15,IZ,44.5,48.6,1,.7,3,Tr,.13);gal(15,48.5,1.2);
  K.frustum(bq(-3.8,1.5),bq(-3.8,1),36.8,44,Sp);gal(-3.8,43.9,1.6);lattice(-3.8,IZ,44.1,52.5,.95,.45,6,Tr,.13);gal(-3.8,52.4,.8);C(.16,4.6,St,-3.8,52.5,IZ,root,6);
  // air-search radar: open lattice reflector on its pedestal
  {const g=group(15,48.7,IZ);g.name='radar_'+(++nrd);C(.45,1.1,St,0,0,0,g);const t=group(0,2.1,0,g);t.rotation.z=.18;for(let i=0;i<5;i++)B(.12,.09,7,W,.25+Math.abs(i-2)*.09,-1+i*.55,0,t);for(let i=0;i<11;i++)B(.12,2.4,.09,W,.3,-1.05,(i-5)*.68,t);B(.35,.3,5,St,0,-.1,0,t);bar([.1,-1.1,0],[2.1,-.7,0],.14,St,t);B(.35,.4,1.5,St,2.1,-.9,0,t)}
  {const g=group(-2.9,50.1,IZ);bar([-.6,0,0],[1.8,0,0],.3,Tr,g);const q=group(1.7,.1,0,g);q.name='radar_'+(++nrd);C(.25,.4,St,0,0,0,q);B(.3,.4,3.4,W,0,.35,0,q)}
  for(const [y,l] of [[46.4,3.6],[48.8,3]]){B(.2,.2,l*2,St,-3.8,y,IZ);S2.forEach(s=>{C(.35,.7,W,-3.8,y+.15,IZ+s*l*.95);C(.07,2,St,-3.8,y,IZ+s*l*.6,root,6);B(.4,.5,.4,Tr,-3.8,y-.4,IZ+s*l*.8);bar([-3.8,y,IZ+s*l*.9],[-3.8,y-1.6,IZ+s*.7],.1,St)})}
  for(const [x,y,z,r] of [[20.6,39.9,IZ-1.7,1.15],[20.6,39.9,IZ+1.7,.9],[-15,39.3,IZ+1.2,1.2],[-20,33.7,IZ+1.8,1.1],[-20,33.7,IZ-1.8,.8]]){C(r*.6,.7,Tr,x,y-.08,z);S(BALL,r,r,r,W,x,y+r*1.3,z)}
  for(const [x,y,z] of [[10.4,39.8,-2.6],[10.4,39.8,2.6],[-21,33.6,-3],[25.8,30.4,3],[-24.4,30.4,-3.2],[-24.4,30.4,3.2]])C(.09,6.5,St,x,y,IZ+z,root,6);
  B(1,.7,1,Tr,-19.6,30.5,IZ);for(let i=0;i<4;i++)C(.35,.6,Tr,5.8+i*.9,36.8,IZ+2.4);B(1.1,.7,.9,Tr,6.8,36.9,IZ-2.2);
  // deck crane, folded aft
  {const g=group(-29.5,DY-.1,13);g.name='crane';C(.9,3.4,Tr,0,0,0,g,12);B(2.4,1.7,2,Tr,0,3.3,0,g);B(.2,.8,1.2,Gl,1.2,3.9,0,g);S2.forEach(s=>bar([.6,4.7,s*.6],[-13.5,6.2,s*.3],.3,Y,g));for(let i=0;i<9;i++)bar([-.6-i*1.4,4.85+i*.15,-.55],[-1.3-i*1.4,4.9+i*.15,.55],.14,Y,g);B(.1,2.6,.1,Bk,-13.2,3.6,0,g);B(.5,.6,.5,St,-13.2,3.2,0,g);B(1.6,1,2.1,St,-1.5,3.5,0,g)}
  // ---- close-in guns and missile launchers on corner sponsons ----
  let nt=0;const spon=(x,s)=>{const o=blk(x-2.4,x+2.4,1.6,x-3.2,x+3.2,2.6,21,24.4,Hc);o.position.z=s*16.4;B(6.6,.2,5.4,Lf,x,24.35,s*16.5);rail([[x-3.2,24.5,s*16.2],[x-3.2,24.5,s*19],[x+3.2,24.5,s*19],[x+3.2,24.5,s*16.2]],1,1.5,Rl,root,.09)};
  const ciws=(x,s,a)=>{spon(x,s);const g=group(x,24.5,s*17.4);g.name='turret_'+(++nt);g.rotation.y=a;g.scale.setScalar(.68);C(1.6,.8,St,0,0,0,g,12);B(2,1.8,2.2,W,-.3,.8,0,g);C(1,2.6,W,-.3,2.6,0,g,12);S(DOME,1,1,1,W,-.3,5.2,0,g);const b=group(.6,2.1,0,g);b.name='barrel_'+nt;b.rotation.z=.12;rod([0,0,0],[2.6,0,0],.2,St,b);rod([0,0,0],[1.1,0,0],.36,Bk,b)};
  const ram=(x,s,a)=>{spon(x,s);const g=group(x,24.5,s*17.4);g.name='turret_'+(++nt);g.rotation.y=a;g.scale.setScalar(.68);C(1.6,1,St,0,0,0,g,12);S2.forEach(q=>B(1.2,2.6,.35,Hc,0,.9,q*1.6,g));const b=group(0,2.8,0,g);b.name='barrel_'+nt;b.rotation.z=.2;B(4.2,2.2,2.8,Hc,.2,-1,0,b);B(2,.1,1.4,T,-.2,1.17,0,b);for(let i=0;i<21;i++)rod([2.2,-.8+(i%3)*.75,(Math.floor(i/3)-3)*.38],[2.38,-.8+(i%3)*.75,(Math.floor(i/3)-3)*.38],.15,Bk,b)};
  ciws(-107,-1,2.4);ram(-107,1,-2.4);ram(72,-1,.7);ciws(72,1,-.7);
  // ---- drones, real size ----
  const mir=(P,y0,y1,m,g)=>S2.map(s=>K.plate(P.map(([x,z])=>[x,z*s]),y0,y1,m,g,.02));
  const fin=(P,x,y,z,a,m,g)=>{const h=group(x,y,z,g);h.rotation.x=a;K.extrude(P,.16,m,0,h,.02);return h};
  const gear=(g,L)=>L.forEach(([x,z,h])=>{B(.12,h,.12,St,x,.25,z,g);rod([x,.3,z-.12],[x,.3,z+.12],.3,Bk,g)});
  const air=(x,z,a,s)=>{const on=x>67&&z<3&&z>-14.2,g=group(x,onR(x,z)+(on?.1:0)-.01,z);g.name='aircraft_'+(++na);g.rotation.set(0,a,on?Math.atan((rampH(x+3)-rampH(x-3))/6):0,'ZYX');g.scale.setScalar(s);return g};
  const fan=(x,y,z,r,n,g)=>{const p=group(x,y,z,g);p.name='rotor_'+(++nr);rod([-.2,0,0],[.35,0,0],.18,Bk,p);for(let i=0;i<n;i++){const h=group(0,0,0,p);h.rotation.x=i*Math.PI*2/n+.3;B(.08,r,.2,Bk,0,0,0,h)}};
  const jet=(x,z,a,s=1.08)=>{const g=air(x,z,a,s);body([[7.6,1.9,.06,.06],[6.6,1.92,.36,.3],[5.2,1.97,.66,.52],[2.4,2.1,1,.8],[-2,2.1,1.25,.8],[-6,2.1,1,.66],[-7,2.1,.72,.56]],Dr2,g);
    mir([[2,.9],[-3.2,5],[-4.4,5],[-5,.9]],2,2.18,Dr2,g);mir([[4.7,.5],[3,2.4],[2.3,2.4],[3,.5]],2.1,2.24,Dr2,g);mir([[-3,4.7],[-3.3,5.04],[-4.45,5.04],[-4.5,4.7]],1.96,2.22,T,g);
    S2.forEach(q=>{const h=fin([[-3.8,0],[-6,0],[-6.7,2.4],[-5.6,2.4]],0,2.6,q*.8,q*.45,Dr2,g);B(1,.35,.2,T,-6.05,1.9,0,h);B(1.6,.65,.4,Bk,1.7,1.75,q*.92,g)});
    B(4,.1,.14,Bk,-1,2.88,0,g);B(1.4,.14,.5,Bk,4.6,2.37,0,g);rod([-6.9,2.1,0],[-7.5,2.1,0],.52,St,g,12);rod([-7.4,2.1,0],[-7.55,2.1,0],.38,Bk,g,12);gear(g,[[4.4,0,1.4],[-2.6,1.4,1.6],[-2.6,-1.4,1.6]])};
  const big=(x,z,a,s=1)=>{const g=air(x,z,a,s);body([[6.2,2,.25,.25],[5.6,2.15,.75,.7],[4.6,2.25,.95,.95],[2,2.3,1,1.05],[-1.5,2.3,.95,.95],[-6,2.6,.4,.45]],Dr,g);mir([[1.5,.4],[.6,10],[-.4,10],[-1.1,.4]],3.12,3.35,Dr,g);mir([[.7,9.1],[.62,10.05],[-.42,10.05],[-.5,9.1]],3.08,3.4,T,g);
    S2.forEach(q=>{body([[2.9,3.05,.35,.35],[1.6,3.05,.5,.5],[-1.4,3.1,.32,.32]],Dr2,g,q*3.4);fan(3.05,3.05,q*3.4,1.4,4,g);const h=fin([[-4.7,0],[-6.2,0],[-6.8,3],[-5.9,3]],0,2.8,q*.2,q*.8,Dr,g);B(.9,.35,.2,T,-6.35,2.5,0,h);for(const w of [5,6.6]){B(.5,.55,.14,St,.2,2.62,q*w,g);rod([-1,2.45,q*w],[1.2,2.45,q*w],.16,Hel2,g)}});
    S(BALL,.42,.42,.42,Bk,4.4,1.15,0,g);B(1.4,.16,.8,Dr2,3.2,3.3,0,g);gear(g,[[4.2,.3,1.2],[-.8,1.4,1.7],[-.8,-1.4,1.7]]);S2.forEach(q=>bar([-.8,1.8,q*1.4],[-.8,2.2,q*.7],.18,St,g))};
  const tb=(x,z,a,f,s=1.1)=>{const g=air(x,z,a,s);body([[3.5,1.7,.22,.2],[2.8,1.75,.5,.5],[.3,1.85,.6,.55],[-1.7,1.9,.42,.42]],Dr,g);
    if(f){mir([[.6,.4],[.6,2.4],[-.6,2.4],[-.6,.4]],2.1,2.28,Dr,g);S2.forEach(q=>{const w=group(0,2.2,q*2.35,g);w.rotation.x=q*.12;B(1.1,4.4,.16,Dr,0,-.05,0,w);B(1.14,.6,.2,T,0,3.8,0,w)})}
    else{mir([[.6,.4],[.4,7],[-.45,7],[-.6,.4]],2.1,2.28,Dr,g);mir([[.45,6.3],[.42,7.04],[-.48,7.04],[-.5,6.3]],2.06,2.32,T,g)}
    S2.forEach(q=>{rod([.2,2.05,q*1.6],[-4.7,2.2,q*1.6],.13,Dr2,g);bar([-4.2,2.2,q*1.6],[-4.6,3.5,0],.14,Dr,g,.9);rod([-.8,1.95,q*2.1],[.8,1.95,q*2.1],.17,Hel2,g)});fan(-1.95,1.9,0,1.1,3,g);S(BALL,.3,.3,.3,Bk,2.3,1.05,0,g);gear(g,[[2.6,0,1.1],[-.6,.8,1.5],[-.6,-.8,1.5]])};
  const mini=(x,z,a)=>{const g=air(x,z,a,1);mir([[1.9,0],[-1.2,1.7],[-1.8,1.7],[-1.5,0]],1,1.18,Dr2,g);body([[2.1,1.1,.1,.1],[1.2,1.12,.28,.26],[-1.6,1.12,.28,.26]],Dr,g);S2.forEach(q=>B(.8,.7,.1,Dr,-1.4,1,q*1.65,g));B(.5,.1,.2,T,-.6,1.36,0,g);fan(-1.85,1.12,0,.5,2,g);B(2,.2,1,Hel2,-.1,.5,0,g);B(.2,.35,.7,Hel2,.6,.65,0,g);B(.2,.35,.7,Hel2,-.8,.65,0,g);for(const e of [-.7,.7])rod([e,.25,-.6],[e,.25,.6],.25,Bk,g)};
  // launch queue on the runway, park along the island side and forward
  jet(76,RZ,0);tb(50,RZ,0);big(26,RZ+.1,0);
  big(-100,7.2,Math.PI/2);for(let i=0;i<4;i++)jet(-82+i*12.6,7.6,1.3);
  for(let i=0;i<4;i++)tb(36.5+i*8.4,9.6,1.1,true);jet(76,9.4,.35);for(let i=0;i<3;i++)for(let j=0;j<2;j++)mini(88+i*5,6+j*4-(i>1&&j?.6:0),.2);
  for(let i=0;i<4;i++)mini(4-i*5.4,-13.8,.5);
  // helicopter spots
  for(const x of [-28,-92]){ring(6.4,.35,x<-50?T:W,x,DY+.06,RZ);ring(3.6,.22,W,x,DY+.06,RZ);B(9,.22,.25,W,x,DY-.02,RZ)}
  heli(-27.4,DY-.01,RZ,.12,1,Hel,Hel2);heli(-91.4,DY-.01,RZ,.12,1,Hel,Hel2);heli(-49,DY-.01,-9.6,.35,1,Hel,Hel2,true);
  // lifts
  {let k=0;for(const [x,z,w,d] of [[-100,7.2,15,14],[44.8,9.6,16,11]]){const g=group(x,DY,z);g.name='elevator_'+(++k);B(w,.16,d,Lf,0,-.02,0,g);S2.forEach(s=>{B(w+.3,.24,.3,Y,0,-.02,s*d/2,g);B(.3,.24,d,Y,s*w/2,-.02,0,g)})}}
  // deck vehicles
  const tug=(x,z,a,c)=>{const g=group(x,DY-.01,z);g.rotation.y=a;B(3.4,.8,1.8,c,0,.35,0,g);B(1.1,.7,1.5,Gl,-.7,1.15,0,g);B(1.2,.12,1.6,c,-.7,1.85,0,g);B(.2,.2,.2,Oa,-.7,1.95,0,g);for(const e of [-1.1,1.1])rod([e,.38,-1],[e,.38,1],.38,Bk,g)};
  tug(-33.6,4.4,.3,Tr);tug(68.4,14.4,0,Y);tug(-112,12.6,1.4,Tr);tug(31.4,4.8,-.2,Y);tug(65.6,5,.4,W);tug(-20,6,.1,Tr);
  {const g=group(9,DY-.01,5.8);B(7,1.1,2.2,Tr,0,.5,0,g);B(1.7,1.2,2.1,R,2.6,1.5,0,g);B(.12,.7,1.8,Gl,3.46,1.8,0,g);B(4.4,.7,1.9,W,-1.1,1.6,0,g);rod([-3,2.38,0],[1.4,2.42,0],.12,St,g);for(const e of [-2.4,0,2.4])rod([e,.42,-1.15],[e,.42,1.15],.42,Bk,g)}
  // jet blast deflector raised behind the launch spot
  {const g=group(64,DY,RZ);g.name='deflector_1';g.rotation.z=.7;for(let i=0;i<5;i++)B(2.6,.22,1.7,i%2?Tr:Lf,1.3,-.08,(i-2)*1.8,g)}
  // deck plating, tie-downs, edge lights, hatches, numbers
  for(let i=0;i<18;i++)B(.16,.07,31,Lf,-108+i*10.4,DY-.02,0);for(const z of [-13,-.2,5])B(176,.07,.16,Lf,-24,DY-.02,z);
  for(let i=0;i<17;i++)for(const z of [-9,-2.4,4])B(.4,.2,.4,Lf,-110+i*10.4,DY-.03,z);
  S2.forEach(s=>{for(let i=0;i<30;i++)B(.35,.35,.35,W,-112+i*6.6,DY-.05,s*15.5);for(let i=0;i<9;i++)B(1.2,.3,.9,Tr,-104+i*20,DY-.05,s*14.9);
    for(const x of [-113,-60,20,60])for(const e of [-.5,.5])C(.22,.6,St,x+e,DY-.05,s*14.4)});
  deckNum('400',-70,DY,RZ,2.4,-Math.PI/2,W,.22);
  rail([[114,DY,4.4],[111.6,DY,8.2],[103.8,DY,12.7],[84,DY,15.7]],1.1,2.2,Rl,root,.09);for(const s of S2)rail([[-115.2,DY,s*15],[-115.2,DY,s*3]],1.1,2.2,Rl,root,.09);
  C(.1,3.4,Rl,113.4,DY-.1,5.4,root,6);
}});
