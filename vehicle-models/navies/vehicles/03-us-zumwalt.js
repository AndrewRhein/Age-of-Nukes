// Zumwalt stealth destroyer. 1 unit = 1 m, true proportions: 186 m long, 24.6 m beam, tumblehome sides and wave-piercing bow.
registerVehicle({id:'us-zumwalt',nation:'United States',name:'Zumwalt Stealth Destroyer',role:'Stealth land-attack destroyer with two long-range guns and edge-mounted missile cells',naval:true,draft:8.4,build(K){
  const WL=8.4, D=17.2, H={d:WL,B:12.3,fl:1,xs:y=>y>WL?-93+(y-WL)*.22:-93+(WL-y)*.5,xb:y=>y<WL?93-Math.pow(WL-y,1.3)*.22:93-(y-WL)*1.22,
    keel:t=>5.9*Math.pow(cl(1-t/.3),1.6)+.8*Math.pow(cl((t-.9)/.1),2),dk:t=>D,
    fw:t=>.006+.994*(t<.45?.86+.14*Math.sin(t/.9*Math.PI):1-Math.pow((t-.45)/.55,2.05)),fd:t=>.012+.865*(t<.45?.9+.1*Math.sin(t/.9*Math.PI):1-Math.pow((t-.45)/.55,2.35))};
  const {THREE,root,add,group,frustum,mats}=K, team=mats.team, V=(x,y,z)=>new THREE.Vector3(x,y,z), S0={flatShading:false};
  const c=h=>K.paint(h,S0), m0=(h,o)=>K.M(h,Object.assign({},S0,o)), lerp=(a,b,k)=>a+(b-a)*k, cl=v=>Math.max(0,Math.min(1,v)), gc={}, SD=[1,-1], PI=Math.PI;
  const RB=c(0x6a2f27), BT=m0(0x1b1d1f), LG=m0(0x7b8387), MG=m0(0x656d71), DK=m0(0x3a4044), LID=m0(0x4a5154), SPY=m0(0x5b6468), WALK=c(0x30363a), BL=m0(0x1d2022), SOOT=m0(0x161616,{roughness:.95}), OW=m0(0xa3a59e), WH=m0(0xc9cbc6), GL=m0(0x16242c,{roughness:.25}), HG=m0(0x656e73), TUBE=m0(0x4d5356), LR=m0(0x7e3a2c), BR=mats.brass;
  const G=(k,f)=>gc[k]||(gc[k]=f());
  // cached box / cylinder / sphere / rod-between-points
  const bx=(w,h,d,m,x,y,z,p=root,ry=0,rx=0,rz=0)=>{const o=add(G('b'+[w,h,d],()=>new THREE.BoxGeometry(w,h,d)),m,x,y,z,p);o.rotation.set(rx,ry,rz);return o;};
  const cy=(a,b,h,n,m,x,y,z,p=root,rx=0,rz=0,ry=0)=>{const o=add(G('c'+[a,b,h,n],()=>new THREE.CylinderGeometry(a,b,h,n)),m,x,y,z,p);o.rotation.set(rx,ry,rz);return o;};
  const sp=(r,m,x,y,z,p=root,sx=1,sy=1,sz=1)=>{const o=add(G('s'+r,()=>new THREE.SphereGeometry(r,16,12)),m,x,y,z,p);o.scale.set(sx,sy,sz);return o;};
  const UP=V(0,1,0), rod=(a,b,r,m,p=root,n=8,r2=r)=>{const A=V(...a),D=V(...b).sub(A),l=D.length(),o=add(G('r'+[n,(r2/r).toFixed(2)],()=>new THREE.CylinderGeometry(r2/r,1,1,n)),m,0,0,0,p);
    o.position.copy(A).addScaledVector(D,.5);o.scale.set(r,l,r);o.quaternion.setFromUnitVectors(UP,D.normalize());return o;};
  const ring=(r0,r1,m,x,y,z,p=root,n=48)=>{const o=add(G('g'+[r0,r1,n],()=>new THREE.RingGeometry(r0,r1,n)),m,x,y,z,p);o.rotation.x=-PI/2;return o;};
  const geo=(P,m,p=root,idx)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(P.flatMap((v,i)=>i%3?[]:[P[i]+P[i+2],P[i+1]+P[i+2]]),2));if(idx)g.setIndex(idx);g.computeVertexNormals();return add(g,m,0,0,0,p);};
  // many thin square bars as one mesh: rails, ladders, nets, wires
  const wires=(L,m,r=.04,p=root)=>{const P=[],u=V(),w=V();for(const [a,b,q=r] of L){const A=V(...a),B=V(...b),d=B.clone().sub(A).normalize();
      u.crossVectors(d,Math.abs(d.y)>.9?V(1,0,0):UP).normalize();w.crossVectors(u,d);const k=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>u.clone().multiplyScalar(i*q).addScaledVector(w,j*q));
      for(let i=0;i<4;i++){const e=k[i],f=k[(i+1)%4],a1=A.clone().add(e),a2=A.clone().add(f),b1=B.clone().add(e),b2=B.clone().add(f);for(const v of [a1,a2,b2,a1,b2,b1])P.push(v.x,v.y,v.z);}}
    return geo(P,m,p);};
  // quads wound to face a direction
  const quads=(q,m,p=root)=>{const P=[],n=V(),t2=V();q.forEach(([a,b,d,e,o])=>[[a,b,d],[a,d,e]].forEach(t=>{const [A,B,C]=t.map(v=>V(...v));n.copy(B).sub(A).cross(t2.copy(C).sub(A));
      P.push(...(n.dot(V(...o))<0?[t[0],t[2],t[1]]:t).flat());}));return geo(P,m,p);};
  // smooth skin over rows of points; faces turned away from the row centres
  const skin=(rows,m,p=root,closed=false,mid)=>{const n=rows[0].length,P=rows.flat(2),I=[],A=V(),B=V(),C=V();let s=0;
    const at=i=>[P[i*3],P[i*3+1],P[i*3+2]];
    for(let i=0;i<rows.length-1;i++){const M0=mid||rows[i].reduce((a,v)=>[a[0]+v[0]/n,a[1]+v[1]/n,a[2]+v[2]/n],[0,0,0]);
      for(let j=0;j<(closed?n:n-1);j++){const a=i*n+j,b=i*n+(j+1)%n,d=a+n,e=b+n;I.push(a,b,e,a,e,d);A.set(...at(a));B.set(...at(e));C.set(...at(d));const c0=V(...at(b)).sub(A).cross(B.clone().sub(A));s+=c0.dot(A.clone().sub(V(...M0)));}}
    if(s<0)for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t;}return geo(P,m,p,I);};
  // rounded body along x: sections [x, half width, bottom, top, squareness]
  const loft=(secs,m,p=root,n=16)=>{const row=([x,w,a,b,e=2.6])=>Array.from({length:n},(_,i)=>{const t=(i+.5)/n*PI*2,C=Math.cos(t),S=Math.sin(t),k=v=>Math.sign(v)*Math.pow(Math.abs(v),2/e);return [x,(a+b)/2+(b-a)/2*k(S),w*k(C)];});
    const f=secs[0],l=secs[secs.length-1],pt=s=>row([s[0],.001,(s[2]+s[3])/2-.001,(s[2]+s[3])/2+.001]);return skin([pt(f),...secs.map(row),pt(l)],m,p,true);};
  // ---- lofted hull: H gives xs(y), xb(y), d, B, keel(t), dk(t), fw(t), fd(t), fl
  const hz=(t,y)=>{const y0=H.keel(t),D=H.dk(t);if(y<=H.d)return H.B*H.fw(t)*Math.pow(cl((y-y0)/(H.d-y0)),.26+.5*cl((t-.55)/.45));
    return H.B*lerp(H.fw(t),H.fd(t),Math.pow(cl((y-H.d)/(D-H.d)),H.fl));};
  const hp=(t,y,s,o=0)=>[lerp(H.xs(y),H.xb(y),t),y,s*(hz(t,y)+o)];
  const tx=(x,y)=>cl((x-H.xs(y))/(H.xb(y)-H.xs(y))), dky=x=>{let y=H.dk(.5);for(let i=0;i<6;i++)y=H.dk(tx(x,y));return y;}, edge=x=>hz(tx(x,dky(x)),dky(x));
  const hull=(N,mb,mk,ms,md)=>{const d=H.d,T=Array.from({length:N+1},(_,i)=>i/N),band=(f,n)=>u=>Array.from({length:n+1},(_,i)=>f(u,i/n));
    const lo=u=>H.keel(u),b0=d-.7,b1=d+.65;
    skin(T.map(u=>{const r=band((u,k)=>lerp(lo(u),b0,k*k),9)(u);return [...r.slice().reverse().map(y=>hp(u,y,-1)),...r.map(y=>hp(u,y,1))];}),mb);
    for(const s of SD){skin(T.map(u=>[b0,d,b1].map(y=>hp(u,y,s))),mk,root,false,[0,d,0]);skin(T.map(u=>band((u,k)=>hp(u,lerp(b1,H.dk(u),k),s),9)(u)),ms,root,false,[0,d+3,0]);}
    quads(T.slice(1).map((u,i)=>{const a=hp(T[i],H.dk(T[i]),1),b=hp(u,H.dk(u),1),f=v=>[v[0],v[1],-v[2]];return [a,b,f(b),f(a),[0,1,0]];}),md);
    const tr=(ya,yb,n,m)=>quads(Array.from({length:n},(_,i)=>{const A=hp(0,lerp(ya,yb,i/n),1),C=hp(0,lerp(ya,yb,(i+1)/n),1),f=v=>[v[0],v[1],-v[2]];return [A,C,f(C),f(A),[-1,0,0]];}),m);
    tr(lo(0),b0,4,mb);tr(b0,b1,2,mk);tr(b1,H.dk(0),5,ms);};
  // painted strip that hugs the hull between two depths under the deck edge
  const strip=(x0,x1,a,b,o,m,s,n=Math.max(1,Math.round((x1-x0)/2)))=>{const q=[],at=(x,e,o)=>{const y=dky(x)-e;return hp(tx(x,y),y,s,o);};
    for(let i=0;i<n;i++){const u=lerp(x0,x1,i/n),w=lerp(x0,x1,(i+1)/n),A=at(u,b,o),B=at(w,b,o),C=at(w,a,o),D=at(u,a,o),a1=at(u,b,-.05),b1=at(w,b,-.05),c1=at(w,a,-.05),d1=at(u,a,-.05);
      q.push([A,B,C,D,[0,0,s]],[D,C,c1,d1,[0,1,0]],[A,B,b1,a1,[0,-1,0]]);if(!i)q.push([A,D,d1,a1,[-1,0,0]]);if(i==n-1)q.push([B,C,c1,b1,[1,0,0]]);}
    return quads(q,m);};
  const basis=(g,x,n)=>{const y=n.clone().cross(x);g.setRotationFromMatrix(new THREE.Matrix4().makeBasis(x,y,n));return g;};
  // frame on the hull skin: local x = right seen from outside, y = up, z = out
  const onHull=(x,y,s)=>{const f=(X,Y)=>V(...hp(tx(X,Y),Y,s)),p=f(x,y),r=f(x+.4,y).sub(f(x-.4,y)).normalize().multiplyScalar(s),u=f(x,y+.3).sub(f(x,y-.3)).normalize();
    return basis(group(p.x,p.y,p.z),r,r.clone().cross(u).normalize());};
  // block letters mapped through f(u,v,o) so they lie on curved plating
  const DG={9:[[.5,.5],[.12,.5],[0,.62],[0,.88],[.12,1],[.38,1],[.5,.88],[.5,.12],[.38,0],[.12,0],[0,.12]],4:[[.4,0],[.4,1],[0,.34],[.56,.34]],1:[[.25,0],[.25,1]],7:[[0,1],[.5,1],[.2,0]],2:[[0,.86],[.12,1],[.38,1],[.5,.88],[.5,.6],[0,0],[.52,0]],0:[[0,.12],[0,.88],[.12,1],[.38,1],[.5,.88],[.5,.12],[.38,0],[.12,0],[0,.12]]};
  const digits=(s,h,f,m,o,nrm)=>{const q=[],k=.085;[...s].forEach((ch,i)=>{const X=(i-(s.length-1)/2)*.78-.25,P=DG[ch];for(let j=0;j<P.length-1;j++){const [a,b]=[P[j],P[j+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/l,dy=(b[1]-a[1])/l,e=k*.8;
      const pt=(u,v)=>f((X+u)*h,(v-.5)*h,o),A=[a[0]-dx*e,a[1]-dy*e],B=[b[0]+dx*e,b[1]+dy*e];q.push([pt(A[0]-dy*k,A[1]+dx*k),pt(B[0]-dy*k,B[1]+dx*k),pt(B[0]+dy*k,B[1]-dx*k),pt(A[0]+dy*k,A[1]-dx*k),nrm]);}});return quads(q,m);};
  const hullNum=(s,x,y,h)=>{for(const k of SD){const f=(du,dv)=>(u,v,o)=>{const Y=y+v+dv,X=x+k*(u+du);return hp(tx(X,Y),Y,k,o);};digits(s,h,f(.16,-.14),BL,.07,[0,0,k]);digits(s,h,f(0,0),WH,.13,[0,0,k]);}};
  // sloped block; returns a frame per side face (origin mid-bottom, .W width at a height via .w(y), .L slant length, .SH shear)
  const block=(b,t,y0,y1,m,p=root)=>{frustum(b,t,y0,y1,m,p);const c=V(b.reduce((a,v)=>a+v[0],0)/b.length,(y0+y1)/2,b.reduce((a,v)=>a+v[1],0)/b.length);
    return b.map((v,i)=>{const j=(i+1)%b.length;let A=V(v[0],y0,v[1]),B=V(b[j][0],y0,b[j][1]),C=V(t[j][0],y1,t[j][1]),D=V(t[i][0],y1,t[i][1]);
      let q=A.clone().add(B).multiplyScalar(.5),w=C.clone().add(D).multiplyScalar(.5),r=B.clone().sub(A).normalize(),n=r.clone().cross(w.clone().sub(q)).normalize();
      if(n.dot(q.clone().sub(c))<0){r.negate();n.negate();}const g=basis(group(q.x,q.y,q.z,p),r,n),e=w.clone().sub(q),k=e.dot(r),W0=A.distanceTo(B),W1=C.distanceTo(D);g.W=(W0+W1)/2;g.L=Math.sqrt(e.lengthSq()-k*k);g.SH=k/g.L;g.w=y=>lerp(W0,W1,y/g.L);g.nz=n.z;g.nx=n.x;return g;});};
  const sym=a=>[...a,...a.slice().reverse().map(([x,z])=>[x,-z])];
  // rails: posts each ~1.5 m with three wires, one mesh per run
  const rail=(P,h=1.05,st=1.6,m=MG)=>{const L=[];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/st)),at=(k,y)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k)+y,lerp(a[2],b[2],k)];
      for(let j=i?1:0;j<=n;j++)L.push([at(j/n,-.05),at(j/n,h),.035]);for(const k of [.36,.68,1])L.push([at(0,h*k),at(1,h*k),k==1?.032:.022]);}return wires(L,m);};
  const span=(a,b,st)=>{const n=Math.max(1,Math.round(Math.abs(b-a)/st));return Array.from({length:n+1},(_,i)=>lerp(a,b,i/n));};
  const edgeRail=(x0,x1,s,inn=.25)=>rail(span(x0,x1,1.7).map(x=>[x,dky(x),s*(edge(x)-inn)]));
  const loop=(x0,x1,z0,z1,y)=>[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],[x0,y,z0]];
  const ladder=(f,x,y0,y1,z=.18,w=.22)=>{const L=[];for(const k of SD)L.push([[x+k*w,y0,z],[x+k*w,y1,z],.03]);for(let y=y0+.2;y<y1;y+=.32)L.push([[x-w,y,z],[x+w,y,z],.02]);for(const y of [y0+.3,y1-.2])for(const k of SD)L.push([[x+k*w,y,z],[x+k*w,y,0],.02]);return wires(L,DK,.03,f);};
  // inclined ship's stair
  const stair=(a,b,w,axis)=>{const L=[],o=k=>axis=='x'?[0,0,k*w/2]:[k*w/2,0,0],ad=(p,q,y=0)=>[p[0]+q[0],p[1]+q[1]+y,p[2]+q[2]];for(const k of SD){L.push([ad(a,o(k)),ad(b,o(k)),.06],[ad(a,o(k),.95),ad(b,o(k),.95),.03]);for(const t of [0,.5,1]){const q=[0,1,2].map(i=>lerp(a[i],b[i],t));L.push([ad(q,o(k)),ad(q,o(k),.95),.025]);}}
    for(let i=1;i<10;i++){const q=[0,1,2].map(j=>lerp(a[j],b[j],i/10));L.push([ad(q,o(1)),ad(q,o(-1)),.05]);}return wires(L,DK);};
  // ---- fittings on wall frames
  const door=(f,x,y=0)=>{bx(.98,2.05,.14,DK,x,y+1.2,.02,f);bx(.76,1.8,.2,SU,x,y+1.2,.04,f);bx(.08,.26,.1,BL,x+.24,y+1.2,.17,f);};
  const vent=(f,x,y,w=1.5,h=1.2)=>{bx(w,h,.18,BL,x,y,.02,f);const n=Math.max(3,Math.round(h/.3));for(let i=0;i<n;i++)bx(w-.12,h/n*.45,.12,MG,x,y+h*((i+.5)/n-.5),.12,f,0,.5);bx(w+.16,.08,.26,SU,x,y+h/2,.06,f);};
  const pipe=(f,x,y0,y1)=>bx(.09,y1-y0,.12,MG,x,(y0+y1)/2,.06,f);
  const seam=(f,y,k=.2)=>bx(f.w(y)-k,.07,.12,MG,y*f.SH,y,.02,f);
  const panes=(f,y,h,n,w=f.w(y)-.5,X=y*f.SH)=>{bx(w+.12,h+.24,.14,DK,X,y,.02,f);const k=w/n;for(let i=0;i<n;i++)bx(k-.16,h,.14,GL,X+(i-(n-1)/2)*k,y,.09,f);bx(w+.3,.09,.34,SU,X,y+h/2+.16,.12,f);};
  const box=(f,x,y,w=.45,h=.55,m=LG)=>bx(w,h,.36,m,x,y,.1,f);
  const lamp=(f,x,y)=>{bx(.18,.14,.42,DK,x,y+.08,.16,f);bx(.22,.18,.18,OW,x,y-.04,.34,f);};
  // ---- deck gear
  const raft=(x,y,z)=>{cy(.34,.34,1.35,14,OW,x,y+.5,z,root,0,PI/2);for(const d of [-.4,.4]){bx(.08,.34,.7,DK,x+d,y+.17,z);cy(.36,.36,.06,14,DK,x+d,y+.5,z,root,0,PI/2);}};
  const boll=(x,z,y=dky(x))=>{bx(1.15,.12,.45,DK,x,y+.05,z);for(const d of [-.34,.34]){cy(.15,.17,.5,10,DK,x+d,y+.32,z);cy(.2,.2,.08,10,DK,x+d,y+.6,z);}};
  const chock=(x,s)=>{const y=dky(x),z=s*(edge(x)-.18);bx(.75,.12,.4,DK,x,y+.05,z);for(const d of [-.3,.3])bx(.14,.36,.34,DK,x+d,y+.22,z);};
  const reel=(x,y,z,p=root)=>{cy(.32,.32,.7,12,TUBE,x,y+.45,z,p,PI/2);for(const d of [-.4,.4])cy(.45,.45,.06,12,LG,x,y+.45,z+d,p,PI/2);bx(.5,.2,.9,DK,x,y+.08,z,p);};
  const whip=(x,y,z,h=8,a=0,b=0)=>{cy(.13,.18,.6,8,LG,x,y+.28,z);rod([x,y+.5,z],[x+a,y+h,z+b],.045,DK,root,6,.015);};
  const locker=(x,y,z,w=1.3,h=.8,d=.7,m=LG)=>{bx(w,h,d,m,x,y+h/2,z);bx(w+.06,.07,d+.06,MG,x,y+h,z);};
  const hatch=(x,z,y=dky(x),w=.95)=>{bx(w,.22,w,DK,x,y+.08,z);bx(w-.14,.1,w-.14,MG,x,y+.22,z);bx(.1,.08,w*.6,DK,x-w*.3,y+.29,z);};
  const mush=(x,z,y=dky(x),r=.32)=>{cy(r*.6,r*.6,.5,10,LG,x,y+.22,z);cy(r*.7,r,.2,12,LG,x,y+.52,z);};
  const tie=(x,y,z)=>cy(.12,.12,.06,8,BL,x,y,z);
  const winch=(x,y,z,p=root)=>{cy(.42,.52,.55,14,DK,x,y+.27,z,p);cy(.56,.5,.12,14,DK,x,y+.58,z,p);cy(.3,.34,.4,14,MG,x,y+.8,z,p);};
  const dome=(x,y,z,r,h=.6,p=root)=>{cy(r*.55,r*.7,h,12,LG,x,y+h/2,z,p);cy(r*.98,r*.8,r*.5,16,OW,x,y+h+r*.2,z,p);sp(r,OW,x,y+h+r*.55,z,p);};
  let nr=0,na=0;
  // MH-60R, real size: rotor 16.4 m, fuselage 15.3 m
  const seahawk=(x,y,z,ry)=>{const g=group(x,y,z);g.name='aircraft_'+(++na);g.rotation.y=ry;
    loft([[4.95,.35,1.15,1.6],[4.6,.75,.85,1.95],[3.9,1.02,.68,2.35],[3.1,1.14,.6,2.8,3.4],[2.2,1.18,.58,3.0,4],[-1.6,1.18,.58,3.0,4],[-3,1.05,.8,2.95,3.4],[-4.4,.7,1.45,2.85],[-6.5,.44,1.85,2.72],[-8.9,.27,2.15,2.6]],HG,g);
    loft([[2.1,.4,2.85,3.25],[1.4,.95,2.85,3.6,3.2],[-1.2,.98,2.85,3.62,3.2],[-2.6,.7,2.8,3.4],[-3.8,.3,2.75,3.05]],HG,g,14);
    const fin=(P,w,z0=0)=>K.extrude(P,w,HG,z0,g,.05);fin([[-8.4,2.15],[-9.2,2.1],[-10.5,4.6],[-9.6,4.75]],.26);bx(1.15,.09,4.4,HG,-9.05,2.3,0,g);
    for(const s of SD){bx(1.15,.75,.05,GL,2.75,2.25,s*1.165,g);bx(.95,.7,.05,GL,.9,2.2,s*1.185,g);bx(1.7,1.55,.05,MG,-.6,1.6,s*1.185,g);bx(.7,.6,.06,GL,-.6,2.1,s*1.2,g);
      cy(.26,.3,.35,12,BL,2.05,3.2,s*.62,g,0,PI/2);cy(.24,.3,.7,12,SOOT,-2.7,3.15,s*.82,g,0,PI/2-.12,0);
      bx(.9,.12,.9,HG,-.1,1.05,s*1.55,g);cy(.16,.16,2.5,10,MG,-.1,.92,s*1.95,g,0,PI/2);rod([1.7,1,s*1.05],[1.7,.36,s*1.35],.09,DK,g);cy(.34,.34,.24,14,mats.rubber,1.7,.34,s*1.42,g,PI/2);bx(1.5,.42,.05,team,-6.1,2.3,s*.46,g,s*.06);}
    loft([[4.42,.55,1.7,1.95],[3.9,.85,1.95,2.42],[3.2,.95,2.3,2.86]],GL,g,12);sp(.3,BL,4.75,.95,0,g);cy(.6,.68,.25,16,LG,3,.52,0,g);
    rod([-7.2,2,0],[-7.3,.35,0],.07,DK,g);cy(.24,.24,.2,12,mats.rubber,-7.3,.24,0,g,PI/2);bx(1.6,.05,.5,team,-6,2.76,0,g,0,0,.03);
    const r=group(0,3.55,0,g);r.name='rotor_'+(++nr);r.rotation.y=.62;cy(.14,.2,.7,10,DK,0,.2,0,r);cy(.36,.4,.2,12,DK,0,.5,0,r);
    for(let i=0;i<4;i++){const b=group(0,.52,0,r);b.rotation.y=i*PI/2;b.rotation.z=0;bx(1,.1,.16,DK,.7,0,0,b);bx(6.9,.06,.5,TUBE,4.65,-.05,0,b,0,0,-.02);}
    const t=group(-9.95,4.35,.3,g);t.name='rotor_'+(++nr);for(let i=0;i<2;i++)bx(.2,3.3,.06,TUBE,0,0,.1,t,0,0,i*PI/2+.4);cy(.12,.12,.35,8,DK,0,0,0,t,PI/2);return g;};
  // 7 m grey RHIB
  const rhib=(x,y,z,ry=0,p=root)=>{const g=group(x,y,z,p);g.rotation.y=ry;loft([[-3.4,.8,.1,.75],[0,.82,.05,.75],[2.2,.55,.15,.85],[3.3,.12,.55,.95]],MG,g,12);
    for(const s of SD){rod([-3.5,.75,s*.95],[1.7,.78,s*.95],.27,TUBE,g,12);rod([1.7,.78,s*.95],[3.4,1,s*.12],.27,TUBE,g,12,.22);sp(.27,TUBE,1.7,.78,s*.95,g);}
    bx(4.6,.08,1.3,DK,-.6,.72,0,g);bx(.8,.85,.8,LG,.3,1.15,0,g);bx(.08,.4,.8,GL,.68,1.7,0,g);for(const k of [-.7,-1.5])bx(.5,.5,.6,BL,k,.98,0,g);bx(.7,.8,.8,BL,-3.2,1,0,g);
    wires([[[-2.4,.7,.7],[-2.4,2.3,.7]],[[-2.4,.7,-.7],[-2.4,2.3,-.7]],[[-2.4,2.3,-.7],[-2.4,2.3,.7]]],DK,.04,g);return g;};
  const prop=(x,y,z,r,n,hub)=>{const g=group(x,y,z);g.name='propeller_'+n;loft([[-1.1,.05,-.05,.05],[-.6,.36,-.36,.36,2],[.5,.48,-.48,.48,2],[.8,.42,-.42,.42,2]],BR,g,14);const s=new THREE.Shape();s.moveTo(-.3,.35);s.quadraticCurveTo(-.95,r*.6,-.45,r*.93);s.quadraticCurveTo(0,r*1.04,.35,r*.9);s.quadraticCurveTo(.8,r*.55,.3,.35);
    const q=new THREE.ExtrudeGeometry(s,{depth:.09,bevelEnabled:false});for(let i=0;i<5;i++){const b=group(0,0,0,g);b.rotation.x=i*PI*2/5;add(q,BR,0,0,0,b).rotation.y=.75;}
    rod([x+.7,y,z],hub,.26,DK,root,12);for(const k of SD)rod([x+1.4,y+.1,z],[x+1.8,H.d-1.2,z+k*1.1],.16,RB);};
  const rudder=(x,y,z,n,h,w)=>{const g=group(x,y,z);g.name='rudder_'+n;add(G('rd',()=>{const s=new THREE.Shape();[[-w*.55,-h],[w*.35,-h],[w*.5,.4],[-w*.55,.4]].forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));return new THREE.ExtrudeGeometry(s,{depth:.36,bevelEnabled:true,bevelSize:.06,bevelThickness:.08,bevelSegments:1}).translate(0,0,-.18);}),RB,0,0,0,g);};
  const draught=(x,s)=>{for(let i=0;i<9;i++){const f=onHull(x,H.d-.4+i*.32,s);bx(.2,.16,.06,OW,0,0,.04,f);}};
  // Mk 41 module: 4 x 2 closed cells with the exhaust hatch between
  const mk41=(x,y,z,p=root)=>{bx(3.5,.3,2.1,DK,x,y+.12,z,p);for(let i=0;i<4;i++)for(const s of SD){bx(.72,.12,.66,LID,x+(i-1.5)*.83,y+.3,z+s*.62,p);bx(.3,.06,.08,DK,x+(i-1.5)*.83,y+.38,z+s*.62,p);}bx(3.2,.1,.34,DK,x,y+.3,z,p);};
  const HU=c(0x687177), SU=c(0x6d767b), S2=m0(0x5a6368), DE=c(0x33393d), PD=c(0x2a2f32);
  hull(80,RB,BT,HU,DE);
  loft([[89.5,.4,1.6,3.2,2],[87,1.5,.7,4.2,2],[82,2,.25,4.6,2],[74,1.6,.6,4.4,2]],RB,root,18);
  SD.forEach((s,i)=>{prop(-78,3.2,s*5.2,2.8,i+1,[-52,4.4,s*4.6]);rudder(-85,7.2,s*5.2,i+1,5.6,4);for(let k=0;k<11;k++){const x=-24+k*4;bx(4.05,1.1,.16,RB,x,1.7,s*(hz(tx(x,1.8),1.8)+.3),root,0,s*-.75);}});
  // ---- hull sides: clean, with flush doors and faint panel lines
  for(const s of SD){
    strip(-90,77,1.0,1.8,.09,team,s);
    for(let x=-85;x<70;x+=7.6)strip(x,x+.08,2,8,.1,S2,s,1);
    draught(-86,s);draught(77,s);
    const door2=(x,y,w,h)=>{const f=onHull(x,y,s);bx(w+.18,h+.18,.1,DK,0,0,.0,f);bx(w,h,.16,HU,0,0,.01,f);return f;};
    door2(72,13.6,1.8,1.6);door2(66.5,13.8,1.3,1.1);door2(-84,13.8,2,1.3);door2(-79,13.8,1.2,1.1);const b=door2(-33,12.8,9,3.2);for(const x of [-3,0,3])bx(.07,3,.1,DK,x,0,.06,b);
    for(let x=-66;x<60;x+=13){const f=onHull(x,11.4,s);bx(.45,.3,.1,DK,0,0,.02,f);}for(const x of [-50,-14,8,24]){const f=onHull(x,10.5,s);cy(.2,.2,.14,10,DK,0,0,.02,f,PI/2);}
    edgeRail(18.5,79,s,.35);
    for(const x of [76,70,-88])boll(x,s*(edge(x)-1.15));for(const x of [77.4,72.6,-86])chock(x,s);
    for(const [x,z] of [[72,1.6],[64,3.4],[56,4.2],[38.5,5],[21.5,6.2]])hatch(x,s*z);
    for(const [x,z] of [[67.5,2.4],[59.5,2.2],[38.5,2.6],[21.5,3.8]]){bx(1.5,.1,1,DK,x,D+.05,s*z);bx(1.3,.1,.8,S2,x,D+.09,s*z);}
    for(const x of [62,38.4])bx(3.4,.06,.06,OW,x,D+.05,s*(edge(x)-3.4));
  }
  hullNum('1000',64,14,2.2);
  winch(73.4,D,0);bx(1.7,.18,1.2,S2,78.6,D+.06,0);rod([80.6,D,0],[80.6,D+3.4,0],.05,DK);sp(.11,OW,80.6,D+3.4,0);{const L=[];for(let k=0;k<16;k++)L.push([[74.2+k*.22,D+.08,0],[74.36+k*.22,D+.08,0],k%2?.09:.05]);wires(L,BL);}
  bx(.9,.06,7,team,61.6,D+.06,0);
  // ---- two 155 mm guns in faceted stealth housings
  [[49,.05],[31,.03]].forEach(([x,e],n)=>{K.plate(sym([[x+7,1.4],[x+3.4,3.4],[x-4.6,3.4],[x-5.6,2.2]]),D-.1,D+.14,PD);cy(2.7,2.8,.36,32,DK,x-.6,D+.2,0);
    const t=group(x,D+.38,0);t.name='turret_'+(n+1);const f=block(sym([[4.8,.75],[1.9,2.15],[-3.4,2.15],[-4.3,1.2]]),sym([[1.5,.42],[.5,.95],[-2.3,1.02],[-2.9,.65]]),0,3.3,SU,t);
    f.forEach(q=>{if(q.W>3){seam(q,1.6,.3);bx(.05,q.L-.3,.1,S2,0,q.L/2,.02,q);}});for(const q of f)if(q.nx<-.95)door(q,0,.1);
    bx(3,1.05,.62,BL,2.1,1.55,0,t);bx(1.5,.07,.9,S2,-1,3.33,0,t);
    const b=group(1.6,1.75,0,t);b.name='barrel_'+(n+1);b.rotation.z=e;bx(1.4,.7,.56,DK,.4,0,0,b);cy(.23,.27,2.6,16,LG,2.4,0,0,b,0,-PI/2);cy(.13,.19,5.2,14,MG,6.2,0,0,b,0,-PI/2);cy(.17,.17,.4,14,DK,8.7,0,0,b,0,-PI/2);});
  // ---- 80 closed edge cells: 4-cell modules along both deck edges
  const mod=(x,s)=>{const g=group(x,D,s*(edge(x)-1.35));g.rotation.y=Math.atan2(-s*(edge(x+2)-edge(x-2)),4);bx(5.4,.2,1.55,DK,0,.05,0,g);for(let i=0;i<4;i++){bx(1.12,.14,1.2,LID,(i-1.5)*1.27,.14,0,g);bx(.06,.05,1.1,DK,(i-1.5)*1.27,.22,0,g);bx(.3,.06,.1,DK,(i-1.5)*1.27+.3,.22,.35,g);}};
  for(const s of SD){for(let k=0;k<6;k++)mod(22+k*6.5,s);for(let k=0;k<4;k++)mod(-52+k*-7.4,s);}
  // ---- faceted deckhouse
  const TY=35.6, HY=25.2, YB=D-.1;
  const b=block(sym([[17,3.4],[9.4,10],[-20,10],[-25,7]]),sym([[10.2,1.7],[5.82,5.5],[-15,5.5],[-18.4,3.46]]),YB,TY,SU);
  // frame at height y on a leaning face, with its true width there
  b.forEach(f=>{const side=Math.abs(f.nz)>.9,front=f.nx>.9,back=f.nx<-.4,w=f.w;
    for(let y=2.6;y<f.L-.6;y+=2.6)seam(f,y,.3);
    // vertical tile joints follow the taper
    {const L=[],n=side?12:front?3:4;for(let i=1;i<n;i++){const u=i/n-.5;L.push([[u*w(.2),.2,.03],[f.L*f.SH+u*w(f.L-.2),f.L-.2,.03],.035]);}wires(L,S2,.035,f);}
    const flat=(x,y,W,h,m=SPY)=>{const X=y*f.SH+x;bx(W+.3,h+.3,.16,S2,X,y,.03,f);bx(W+.12,h+.12,.2,DK,X,y,.04,f);bx(W,h,.26,m,X,y,.05,f);};
    if(side){const k=f.nz>0?1:-1;panes(f,10.6,.9,9,11.5,k*6.4+10.6*f.SH*0);
      flat(k*4.4,14.4,2.7,2.7);flat(k*-2,14.6,1.6,2);flat(k*-6.2,14.2,2.2,1.4);for(const x of [.6,2])flat(k*x,16.6,.6,.6,GL);
      for(const x of [-11,-4.5,2,8.6])door(f,k*x,0);for(const x of [-8,-1.4,5.4]){flat(k*x,3.9,2.4,1.8,S2);}for(const x of [-6.8,-3.6])vent(f,k*x,8,1.9,1.5);flat(k*9.8,6.4,1.5,1.4,S2);
      for(const x of [-9,0,6.5])lamp(f,x,2.9);ladder(f,k*-9.6,2.6,9.4);}
    else if(!back){panes(f,10.6,.9,front?5:8,w(10.6)-.35);if(front){flat(0,14.7,1.9,2);flat(0,6.2,2.4,2.2,S2);door(f,0,0);}else{flat(0,14.7,3,2.8);flat(0,6.4,3.6,3,S2);door(f,-1.4,0);flat(-1.6,17.2,.55,.55,GL);flat(1.4,17.2,.8,.5,GL);}
      for(const q of [-1,1])bx(.05,.6,.05,BL,10.6*f.SH+q,10.55,.2,f,0,0,.5);}
    else{flat(0,14.8,2.6,2.6);if(f.nx<-.95){flat(0,12,3.4,1.2,S2);}}});
  // thin team cap round the roof edge, then roof with flush exhausts
  block(sym([[10.52,1.8],[6,5.72],[-15.1,5.72],[-18.72,3.55]]),sym([[10.32,1.75],[5.9,5.59],[-15.02,5.59],[-18.5,3.5]]),TY-.55,TY+.03,team);
  K.plate(sym([[9.9,1.6],[5.7,5.2],[-14.9,5.2],[-18,3.3]]),TY-.1,TY+.1,DE);
  for(const x of [-12.6,-6.4]){bx(4.6,.6,7.6,SU,x,TY+.35,0);for(const s of SD){bx(4.1,.16,3.3,SOOT,x,TY+.66,s*1.85);for(let k=0;k<7;k++)bx(.1,.2,3.3,TUBE,x-1.7+k*.56,TY+.72,s*1.85,root,0,0,.5);}}
  bx(2.4,.07,6.6,team,-2,TY+.13,0);
  {const y=TY+.1;for(const s of SD){dome(4.6,y,s*3.4,.75,.5);dome(1.2,y,s*4,.45,.4);cy(.35,.42,1.5,12,LG,-1.4+5.4,y+.7,s*1.2);sp(.36,LG,4,y+1.6,s*1.2);bx(.8,.9,.8,SU,7.2,y+.45,s*2.6);whip(-16.6,y,s*3.2,5,-.6,s*.3);whip(2.6,y,s*4.7,4.5,-.3,s*.3);hatch(-3.8+4.6,s*1.6,y,.8);}
    // slim enclosed mast with a yard
    block(sym([[8,.75],[6.4,.75]]),sym([[7.2,.32],[6.6,.32]]),y,y+4.6,SU);rod([6.9,y+4.5,0],[6.9,y+7.2,0],.05,DK,root,8,.02);bx(.18,.14,4,LG,6.9,y+3.5,0);{const L=[];for(const s of SD)for(const k of [.8,1.4,1.95])L.push([[6.9,y+3.5,s*k],[6.9,y+4.3,s*k],.03]);wires(L,MG);}for(const s of SD)cy(.09,.09,.3,8,OW,6.9,y+4.2,s*1.4);
    bx(1.1,.1,.9,DK,8.1,y+2.2,0);const r=group(8.3,y+2.25,0);r.name='radar_1';r.rotation.y=.4;cy(.13,.16,.3,10,DK,0,.12,0,r);bx(.26,.34,2.4,LG,0,.42,0,r);}
  // step and hangar
  const st=block(sym([[-20,7.6],[-28.6,7.6]]),sym([[-19,6.2],[-27.4,6.2]]),HY-.2,29.4,SU);st.forEach(f=>{seam(f,2.2,.3);if(Math.abs(f.nz)>.9){door(f,2);vent(f,-1.2,2.2,1.8,1.4);}else if(f.nx<0){door(f,-3,0);door(f,3,0);vent(f,0,2.4,3,1.5);}});
  bx(7.6,.08,11.8,DE,-23.4,29.42,0);rail([[-19.6,29.4,6],[-27.2,29.4,6],[-27.2,29.4,-6],[-19.6,29.4,-6]],1,2);
  for(const s of SD){dome(-24,29.44,s*3.8,1,.7);mush(-21.4,s*4.8,29.44);hatch(-26,s*1.5,29.44);}
  const hb=block(sym([[-19,9.95],[-45.4,9.95]]),sym([[-19,8.3],[-44,8.3]]),YB,HY,SU);
  hb.forEach(f=>{for(let y=2.6;y<8;y+=2.6)seam(f,y,.3);if(Math.abs(f.nz)>.9){const k=f.nz>0?1:-1;for(let i=1;i<9;i++)bx(.06,7.7,.1,S2,f.w(0)*(i/9-.5),4,.02,f);for(const x of [-9,-1,7])door(f,x,0);for(const x of [-6,3])vent(f,x,5,2.2,1.5);bx(4.2,2.6,.14,S2,k*9,4,.04,f);for(const x of [-5,5])lamp(f,x,2.9);}
    else if(f.nx<0){for(const x of [-4.3,4.3]){bx(6.6,5.9,.18,DK,x,3.05,.02,f);bx(6.2,5.7,.16,LG,x,2.95,.08,f);for(let k=1;k<10;k++)bx(6.2,.05,.1,DK,x,.2+k*.57,.14,f);bx(6.6,.18,.45,SU,x,6.05,.15,f);}bx(1.7,1.1,.6,SU,0,6.9,.25,f);bx(1.5,.6,.1,GL,0,7,.56,f);for(const x of [-7.6,-4.3,4.3,7.6])lamp(f,x,6.6);door(f,-8.6,0);door(f,8.6,0);}});
  bx(15.6,.08,16,DE,-36,HY+.02,0);bx(.5,.06,15.4,team,-43.1,HY+.08,0);
  rail([[-28.8,HY,8.1],[-43.8,HY,8.1],[-43.8,HY,-8.1],[-28.8,HY,-8.1]],1.05,1.9);
  // 30 mm gun mounts, domes and vents on the hangar roof
  SD.forEach((s,i)=>{cy(1.05,1.15,.4,20,DK,-39.4,HY+.24,s*4.4);const t=group(-39.4,HY+.44,s*4.4);t.name='turret_'+(i+3);t.rotation.y=PI-s*.5;block(sym([[1.45,.45],[.7,.95],[-1.3,.95]]),sym([[.55,.3],[.2,.6],[-.95,.6]]),0,1.5,SU,t);bx(.4,.35,.4,DK,-.4,1.6,.2,t);
    const g=group(.8,.8,0,t);g.name='barrel_'+(i+3);g.rotation.z=.08;bx(.7,.42,.38,DK,0,0,0,g);cy(.05,.08,2.2,10,BL,1.3,0,0,g,0,-PI/2);cy(.09,.09,.3,10,DK,2.3,0,0,g,0,-PI/2);
    for(const x of [-33.6,-36.2])mush(x,s*6.9,HY,.4);hatch(-31.4,s*3.4,HY);hatch(-35.4,s*2,HY);locker(-32.4,HY,s*6);whip(-43.4,HY,s*7.2,7,-1,s*.4);for(let k=0;k<4;k++)raft(-30.4-k*1.75,HY,s*7.3);});
  {bx(2.6,.7,2.2,SU,-34,HY+.35,0);for(let k=0;k<5;k++)bx(.12,.1,2,DK,-35+k*.5,HY+.72,0);reel(-37.4,HY,0);}
  // ---- flight deck
  {const e=x=>edge(x)-2.4;K.plate([[-45.6,e(-46)],[-90.2,e(-90)],[-90.2,-e(-90)],[-45.6,-e(-46)]],D-.1,D+.08,PD);}
  const P=D+.13, hx=-66, bar=(w,d,m,x,z,r=0)=>bx(w,.06,d,m,x,P-.01,z,root,r);
  ring(5.2,5.7,team,hx,P+.05,0);ring(4,4.13,OW,hx,P+.05,0);bar(43,.15,OW,-68,0);for(const s of SD){bar(43.4,.15,OW,-68.2,s*7.3);bar(15.5,.14,OW,-62.6,0,s*.62);bar(33,.3,BL,-62.4,s*1.1);}for(const x of [-46.6,-89.8])bar(.15,14.6,OW,x,0);bar(.6,14.4,team,-88.8,0);
  for(let i=0;i<14;i++)for(let j=0;j<6;j++)tie(-48.2-i*2.9,P,(j-2.5)*2.6);
  for(const s of SD)for(let k=0;k<18;k++){const x=-47.6-k*2.42,z=s*(edge(x)-.05),L=[],y=D-.02,o=z+s*1.2;for(const d of [-1.1,1.1])L.push([[x+d,y,z],[x+d,y+.22,o],.04]);L.push([[x-1.1,y+.22,o],[x+1.1,y+.22,o],.035]);for(let i=1;i<5;i++)L.push([[x-1.1,y+.045*i,z+s*.24*i],[x+1.1,y+.045*i,z+s*.24*i],.014]);for(let i=1;i<7;i++)L.push([[x-1.1+i*.31,y,z],[x-1.1+i*.31,y+.22,o],.014]);wires(L,DK);}
  seahawk(hx+.8,D+.08,0,0);
  // ---- stern: closed boat-bay door, hinged at its sill
  {const g=group(-93+.15,WL+.85,0);g.name='ramp';g.rotation.z=-Math.atan(.22);bx(.2,6.5,7.2,DK,-.02,3.3,0,g);bx(.3,6.3,7,HU,-.04,3.3,0,g);for(const y of [1.4,2.8,4.2,5.6])bx(.12,.08,6.8,S2,-.2,y,0,g);for(const s of SD)bx(.2,6.2,.16,S2,-.2,3.3,s*2.2,g);
    for(const s of SD){bx(.2,1.3,1.5,DK,H.xs(14)-.02,14,s*6.6);bx(.26,1.1,1.3,HU,H.xs(14)-.02,14,s*6.6);bx(.2,.5,.8,BL,H.xs(11.4)-.02,11.4,s*6.4);}}
}});
