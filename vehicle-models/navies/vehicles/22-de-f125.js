// Baden-Wuerttemberg class (F125) stabilisation frigate. 1 unit = 1 m, true proportions: 149.5 m long, 18.8 m beam.
registerVehicle({id:'de-f125',nation:'Germany',name:'Baden-Württemberg class (F125)',role:'Long-range stabilisation frigate with four fast boats',naval:true,draft:5.4,build(K){
  const WL=5.4, H={d:WL,B:9.4,fl:1.1,xs:y=>-74.7+cl((WL+4.5-y)/7.5)*4.2,xb:y=>y<WL?66.4-(WL-y)*.5:66.4+(y-WL)*.83,
    keel:t=>4.3*Math.pow(cl(1-t/.36),1.4)+1.3*Math.pow(cl((t-.88)/.12),2),dk:t=>WL+6.8+3.1*Math.pow(cl((t-.55)/.45),1.7),
    fw:t=>.012+.96*(t<.48?.84+.16*Math.sin(t/.96*Math.PI):1-Math.pow((t-.48)/.52,2)),fd:t=>.02+.98*(t<.4?.95+.05*Math.sin(t/.8*Math.PI):1-Math.pow(cl((t-.55)/.45),2.5))};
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
  const DG={9:[[.5,.5],[.12,.5],[0,.62],[0,.88],[.12,1],[.38,1],[.5,.88],[.5,.12],[.38,0],[.12,0],[0,.12]],F:[[.5,1],[0,1],[0,0],[0,.52],[.42,.52]],4:[[.4,0],[.4,1],[0,.34],[.56,.34]],1:[[.25,0],[.25,1]],7:[[0,1],[.5,1],[.2,0]],2:[[0,.86],[.12,1],[.38,1],[.5,.88],[.5,.6],[0,0],[.52,0]],0:[[0,.12],[0,.88],[.12,1],[.38,1],[.5,.88],[.5,.12],[.38,0],[.12,0],[0,.12]]};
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
  const vent=(f,x,y,w=1.5,h=1.2)=>{bx(w,h,.18,DK,x,y,.02,f);const n=Math.max(3,Math.round(h/.3));for(let i=0;i<n;i++)bx(w-.12,h/n*.45,.12,MG,x,y+h*((i+.5)/n-.5),.12,f,0,.5);bx(w+.16,.08,.26,SU,x,y+h/2,.06,f);};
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
  // Naval helicopter, real size: rotor 16.4 m, fuselage 15.3 m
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
  const HU=c(0x7a8489), SU=c(0x808a8f), DE=c(0x353b3b), PD=c(0x2a2f30), WS=c(0x828c91);
  const lx=(f,X)=>(X-f.position.x)*(f.nz>0?1:-1), side=f=>Math.abs(f.nz)>.9, oct=(a,b,z,k)=>[[a,z-k],[a-k,z],[b+k,z],[b,z-k],[b,-z+k],[b+k,-z],[a-k,-z],[a,-z+k]];
  hull(72,RB,BT,HU,DE);
  SD.forEach((s,i)=>{prop(-59.5,2.3,s*4.3,2,i+1,[-37,3.1,s*3.7]);rudder(-65.2,4.7,s*4.3,i+1,3.7,3);
    for(let k=0;k<9;k++){const x=-18+k*4;bx(4.05,.9,.14,RB,x,1.6,s*(hz(tx(x,1.7),1.7)+.25),root,0,s*-.8);}});
  // ---- hull sides
  for(const s of SD){
    strip(-74.2,71.6,1.0,1.65,.08,team,s);
    for(let x=-68;x<56;x+=8.4)strip(x,x+.1,2.0,5.4,.05,HU,s,1);strip(-73,64,3.9,4,.05,HU,s);
    for(const x of [-66,56])draught(x,s);
    {const f=onHull(64.6,12,s);bx(1.7,1.9,.16,DK,0,.1,.0,f);bx(.2,1.5,.24,BL,0,0,.18,f);bx(1.2,.22,.24,BL,0,-.6,.18,f);for(const k of SD)bx(.18,.5,.22,BL,k*.5,-.4,.18,f,0,0,k*.3);}
    for(let x=-58;x<46;x+=10.5){const f=onHull(x,9.3,s);bx(.5,.36,.1,DK,0,0,.02,f);}
    for(const x of [-40,-24,-3,14,30]){const f=onHull(x,7.9,s);cy(.2,.2,.14,10,DK,0,0,.03,f,PI/2);}
    for(const x of [-36,24]){const f=onHull(x,9.6,s);bx(1.5,2.3,.1,DK,0,0,.0,f);bx(1.34,2.14,.12,HU,0,0,.02,f);}
    edgeRail(45,61.5,s);
    {const a=[],n=9,X0=61.5,X1=73.6;for(let i=0;i<n;i++){const u=lerp(X0,X1,i/n),w=lerp(X0,X1,(i+1)/n),p=(x,h,o)=>[x+h*.3,dky(x)+h,s*(edge(x)+h*.2+o)],hh=x=>.3+.75*cl((x-X0)/4);
        a.push([p(u,-.1,.04),p(w,-.1,.04),p(w,hh(w),.04),p(u,hh(u),.04),[0,0,s]],[p(u,-.1,-.1),p(w,-.1,-.1),p(w,hh(w),-.1),p(u,hh(u),-.1),[0,0,-s]],[p(u,hh(u),-.1),p(w,hh(w),-.1),p(w,hh(w),.04),p(u,hh(u),.04),[0,1,0]]);}quads(a,HU);
      for(let x=63;x<72;x+=1.5)bx(.07,.75,.3,HU,x,dky(x)+.33,s*(edge(x)-.12),root,0,s*.2);}
  }
  hullNum('F222',54,10.7,2.5);
  bx(.4,1.1,.4,HU,74.2,15.6,0);rod([72.6,15,0],[72.6,18.6,0],.05,DK);sp(.12,OW,72.6,18.6,0);
  // ---- foredeck
  bx(1.4,.16,1.1,MG,68,dky(68)+.06,0);bx(.8,.3,.6,DK,71.4,dky(71.4)+.12,0);
  for(const s of SD){winch(61.4,dky(61.4),s*1.4);{const L=[];for(let k=0;k<20;k++){const x=62+k*.2;L.push([[x,dky(x)+.09,s*1.5],[x+.14,dky(x)+.09,s*(1.5+(k%2)*.02)],k%2?.09:.05]);}wires(L,BL);}
    bx(.7,.35,.5,DK,64.4,dky(64.4)+.15,s*1.5);cy(.22,.28,.3,10,DK,66.6,dky(66.6)+.12,s*1.5);
    for(const x of [69,62.8,50])boll(x,s*(edge(x)-1.1));for(const x of [70,64.6,56])chock(x,s);
    bx(.12,.95,4.6,SU,59.2,dky(59.2)+.42,s*2.1,root,s*.42);for(let k=0;k<4;k++)bx(.7,.7,.07,SU,59.4-k*.42,dky(59)+.3,s*(.9+k*.95));
    for(const [x,z] of [[57.4,3.4],[49.2,5.2]])hatch(x,s*z);for(const [x,z] of [[56.4,1.6],[48.4,3.6],[62.8,2.6]])mush(x,s*z);
    reel(48,dky(48),s*(edge(48)-1.3));locker(46.6,dky(46.6),s*(edge(46.6)-1.1));}
  {const y=dky(53.2);cy(2.3,2.45,.55,28,SU,53.2,y+.15,0);ring(3.7,3.84,OW,53.2,y+.2,0);
    // 127 mm / 64 lightweight gun, faceted housing
    const t=group(53.2,y+.42,0);t.name='turret_1';const f=block(sym([[2.9,.6],[1.6,1.7],[-1.9,1.7],[-2.7,1.2]]),sym([[.7,.4],[.1,.95],[-1.7,.95],[-2.2,.7]]),0,2.9,SU,t);
    for(const q of f)if(q.W>2){seam(q,1.3);}door(f[4]&&f[3],0,.1);bx(.9,.1,.8,MG,-1.1,2.93,0,t);bx(.4,.25,.4,LG,-.2,3,.35,t);
    const b=group(1.5,1.6,0,t);b.name='barrel_1';b.rotation.z=.07;bx(1.3,.8,.75,DK,.1,0,0,b);cy(.22,.28,1.8,14,LG,1.5,0,0,b,0,-PI/2);cy(.1,.16,5.2,12,MG,4.9,0,0,b,0,-PI/2);cy(.17,.17,.7,12,DK,7.4,0,0,b,0,-PI/2);}
  // ---- forward house
  const T1=18, Tm=17.6, F0=12;
  const dressSide=(f,y0,xs,vs,ps,o=1.3)=>{for(const X of xs){const x=lx(f,X);door(f,x,y0);lamp(f,x,y0+2.45);box(f,x+o,y0+1.3);box(f,x-o*.8,y0+1.2,.3,.6,LR);}for(const X of vs)vent(f,lx(f,X),y0+1.7,1.5,1);for(const X of ps)pipe(f,lx(f,X),.3,f.L-.3);};
  const fwdL=block(sym([46.4,41,31,15.5].map(x=>[x,x>46?4.2:hz(tx(x,F0),F0)-.18])),sym([[44,3.7],[39.4,6.3],[30.4,8.05],[15.5,8.45]]),F0,T1,SU);
  fwdL.forEach(f=>{if(f.nx<-.9)return;seam(f,3);if(side(f)&&f.W>13){dressSide(f,.5,[19,27.6],[23.2],[17,25.4,30]);for(const X of [17.4,25])vent(f,lx(f,X),4.4,1.6,1);ladder(f,lx(f,22),.4,f.L);}
    else if(side(f)){vent(f,0,4.3,1.8,1.1);door(f,-2,1.4);pipe(f,2.6,1,5.6);}else if(f.W>5){door(f,-2.4,1.6);vent(f,1,4.2,1.6,1);pipe(f,3,1.5,5.6);box(f,0,2.5);}else{pipe(f,-1.4,1.4,5.6);box(f,0,3,.6,.7);}});
  K.plate(sym([[43.7,3.6],[39.2,6.2],[30.3,7.95],[15.6,8.35]]),T1-.04,T1+.06,DE);
  rail([[37.6,T1,6.5],[39.2,T1,6.05],[43.7,T1,3.5],[43.7,T1,-3.5],[39.2,T1,-6.05],[37.6,T1,-6.5]]);
  // rolling airframe launcher, real size
  let tn=1,bn=1;const ram=(x,y,ry)=>{cy(1.25,1.4,.7,20,SU,x,y+.33,0);cy(1.05,1.05,.2,20,DK,x,y+.75,0);const t=group(x,y+.8,0);t.name='turret_'+(++tn);t.rotation.y=ry;bx(1.5,.5,1.7,LG,0,.3,0,t);for(const s of SD)bx(1.1,1.7,.24,LG,-.05,1.1,s*.86,t);
    const b=group(0,1.55,0,t);b.name='barrel_'+(++bn);b.rotation.z=.18;bx(2.7,1.25,1.42,LG,.1,0,0,b);bx(.1,1.32,1.5,DK,1.44,0,0,b);bx(.1,1.32,1.5,DK,-1.24,0,0,b);for(let i=0;i<7;i++)for(let j=0;j<3;j++)cy(.085,.085,.05,8,MG,1.5,(j-1)*.36,(i-3)*.19,b,0,PI/2);bx(.8,.35,.5,MG,.3,.78,.3,b);for(const k of [-.5,.7])bx(.08,1.32,1.5,MG,k,0,0,b);return t;};
  ram(41,T1,0);locker(38.9,T1,3.4);locker(38.9,T1,-3.4);for(const s of SD)mush(40.4,s*4.6,T1);
  const B1=23.7, brB=sym([[38,4.2],[34.6,7.6],[17,8.3]]), brT=sym([[36.2,3.9],[33.2,7],[17.4,7.7]]);
  const br=block(brB,brT,T1-.05,B1,SU);
  br.forEach(f=>{seam(f,2.75);if(side(f)){panes(f,4.45,.95,7,9.4,lx(f,28.4));dressSide(f,.1,[20,31],[25.5],[18.4,23,28.5]);vent(f,lx(f,19.6),4.4,1.8,1.2);ladder(f,lx(f,22.4),.2,f.L);bx(2.4,.9,.3,LG,lx(f,24.6),3,.1,f);}
    else if(f.nx>.3){panes(f,4.45,.95,f.nx>.95?6:4);if(f.nx>.95){door(f,-2.2,.1);vent(f,1.4,1.7,1.7,1);for(const k of [-2.5,0,2.5])bx(.05,.7,.06,BL,k,4.45,.2,f,0,0,.5);}else{vent(f,0,1.6,1.7,1);pipe(f,1.7,.2,2.8);}}
    else{door(f,-4,.1);door(f,3.4,2.9);for(const k of [-1.2,1.2])vent(f,k,4.2,1.8,1.4);for(const k of [-6,5.4])pipe(f,k,.2,5);}});
  K.plate(sym([[36.6,4],[33.4,7.25],[17.2,7.95]]),B1-.02,B1+.14,DE);
  bx(3.2,.07,7,team,32.8,B1+.18,0);
  rail([[17.6,B1+.1,7.6],[33.2,B1+.1,6.95],[36.2,B1+.1,3.8],[36.2,B1+.1,-3.8],[33.2,B1+.1,-6.95],[17.6,B1+.1,-7.6]],1);
  for(const s of SD){// bridge wings and side walkway
    bx(3.6,.14,2.5,DK,32.2,T1+2.75,s*8.35);bx(3.6,1.1,.08,SU,32.2,T1+3.3,s*9.55);for(const x of [30.4,34])bx(.08,1.1,2,SU,x,T1+3.3,s*8.6);for(const x of [30.8,33.6])rod([x,T1+2.7,s*9.4],[x,T1+.4,s*8],.08,MG);
    cy(.1,.12,1,10,LG,33.2,T1+3.3,s*9.1);sp(.17,LG,33.2,T1+3.9,s*9.1);cy(.24,.24,.36,12,LG,31.2,T1+4.3,s*9.1,root,0,PI/2);cy(.08,.1,1.2,8,DK,31.2,T1+3.4,s*9.1);
    dome(18.9,B1+.1,s*6,.95,.7);dome(34.4,B1+.1,s*4.6,.35,.4);cy(.2,.2,.4,12,LG,35.4,B1+1,s*2.6,root,0,PI/2);cy(.07,.09,.9,8,DK,35.4,B1+.55,s*2.6);
    whip(29.8,B1+.1,s*6.9,7,-.6,s*.8);mush(22.6,s*6.4,B1+.1);locker(25.6,B1+.1,s*6.3,1.4,.8);}
  // ---- enclosed pyramid masts with fixed radar faces
  let rn=0;const pyr=(a,b,z,k,a1,b1,z1,k1,y0,y1,fwd)=>{
    block(oct(a,b,z,k),oct(a1,b1,z1,k1),y0,y1,WS).forEach(f=>{const L=f.L,diag=Math.abs(f.nx)>.4&&Math.abs(f.nz)>.4;for(const y of [2.6,5.2,7.6])if(y<L-1)seam(f,y);
      if(diag&&(f.nx>0)==fwd){const y=L*.54,x=y*f.SH;bx(2.75,2.75,.22,SU,x,y,.05,f);bx(2.45,2.45,.26,DK,x,y,.07,f);bx(2.3,2.3,.3,SPY,x,y,.08,f);bx(1.1,.7,.16,MG,x,y-2.2,.04,f);}
      else if(diag){vent(f,0,2,1.1,.9);pipe(f,.8,.2,L-1.2);}
      else{door(f,side(f)?-.9:.9,.1);vent(f,side(f)?1.1:-1,1.6,1.1,1);ladder(f,.1+(L/2)*f.SH,2.7,L-.2,.2,.2);vent(f,0,L*.58,.9,.8);for(const q of [-1.3,1.3])box(f,q*.7,L*.4,.4,.5);bx(1.3,.5,.3,DK,0,L-1,.02,f);}});
    {const u=.9,o=.07,l=(p,q)=>lerp(p,q,u);block(oct(l(a,a1)+o,l(b,b1)-o,l(z,z1)+o,l(k,k1)),oct(a1+o,b1-o,z1+o,k1),lerp(y0,y1,u),y1+.01,team);}
    const x=(a1+b1)/2;K.plate(oct(a1+.7,b1-.7,z1+.7,k1),y1,y1+.16,DK);rail([...oct(a1+.6,b1-.6,z1+.6,k1),oct(a1+.6,b1-.6,z1+.6,k1)[0]].map(([X,Z])=>[X,y1+.12,Z]),1,1.1);return x;};
  const mastTop=(x,y,h,two)=>{rod([x,y,0],[x,y+h,0],.36,SU,root,16,.17);const L=[];
    [[.36,3.6],[.62,2.7],[.86,1.5]].forEach(([k,w],n)=>{const Y=y+h*k;for(const s of SD){rod([x,Y,0],[x,Y+.12,s*w],.11,LG,root,8,.05);L.push([[x,Y-.9,0],[x,Y,s*w*.6],.035],[[x-.25,Y+.4,s*.3],[x-.25,Y+.45,s*w*.95],.018]);for(const j of [.45,.72,.98]){const z=s*w*j;L.push([[x,Y,z],[x,Y+(j>.9?1.3:.7),z],.028]);if(n<2)cy(.08,.08,.3,8,OW,x,Y+.55,z);}}
      for(const q of [-1,1])L.push([[x,Y,0],[x+q*.9,Y,0],.05],[[x+q*.9,Y,0],[x+q*.9,Y+.7,0],.03]);});
    for(let q=.4;q<h;q+=.35)L.push([[x-.42,y+q,-.18],[x-.42,y+q,.18],.02]);for(const s of SD)L.push([[x-.42,y,s*.18],[x-.3,y+h,s*.18],.025]);wires(L,MG);
    cy(.42,.36,.12,16,DK,x,y+h,0);cy(.3,.34,.8,16,OW,x,y+h+.45,0);rod([x,y+h+.8,0],[x,y+h+2.6,0],.035,DK);cy(.09,.09,.18,8,LR,x,y+h+2.6,0);
    for(const s of SD){cy(.17,.2,.8,10,LG,x+.9,y+.5,s*1.4);bx(.5,.7,.5,LG,x-1.1,y+.45,s*1.2);}};
  const spin=(x,y,z,w,ry)=>{cy(.17,.22,.7,12,LG,x,y+.35,z);const r=group(x,y+.7,z);r.name='radar_'+(++rn);r.rotation.y=ry;cy(.13,.15,.3,10,DK,0,.1,0,r);bx(.3,.4,w,LG,0,.42,0,r);bx(.06,.28,w-.1,MG,.16,.42,0,r);};
  const M1=33.4,xa=pyr(31.2,19.6,5,2.9,28,23.8,1.95,1.15,B1+.05,M1,true);mastTop(xa,M1+.1,7.2);
  spin(xa+2,M1+.1,0,2.6,.5);
  // optical director ahead of the forward mast
  {const g=group(33.6,B1+.2,0);g.name='radar_'+(++rn);cy(.3,.42,1.2,14,LG,0,.55,0,g);sp(.48,LG,0,1.5,0,g);for(const s of SD)cy(.15,.15,.24,10,GL,.42,1.5,s*.18,g,0,PI/2);}
  {// diesel uptake behind the forward mast
    const f0=block(oct(19.4,15.9,2.2,.5),oct(18.6,15.9,1.9,.5),B1-6,B1+3.2,SU);bx(2.8,.35,3.8,SOOT,17.3,B1+3.25,0);for(const s of SD)rod([17.3,B1+3.2,s*.9],[17,B1+4.1,s*.9],.42,SOOT,root,16);}
  // ---- midships: boat bays under a covered deck, missile deck above
  bx(24.8,5.3,8.8,SU,3.4,14.75,0);bx(24.9,.5,16.8,SU,3.4,Tm-.2,0);bx(24.7,.1,16.7,DE,3.4,Tm+.08,0);
  let bo=0,hn=0;for(const s of SD){
    for(const x of [-8.6,3.2,15]){bx(1,5.6,4.5,SU,x,14.9,s*6.6);bx(.1,5,.16,DK,x+.4,14.9,s*8.86);}
    bx(24.8,.12,4.2,PD,3.4,12.22,s*6.6);bx(24.8,.55,.16,SU,3.4,Tm-.45,s*8.5);bx(24.8,1,.12,SU,3.4,Tm+.55,s*8.36);bx(24.8,.07,.24,MG,3.4,Tm+1.07,s*8.36);
    const wf=group(3.4,12.2,s*4.4);if(s<0)wf.rotation.y=PI;for(const x of [-9.6,-2.2,2.4,9])door(wf,x,.1);for(const x of [-7.4,-5,5,7.2])vent(wf,x,2.6,1.6,1.2);for(const x of [-3.6,3.8,10.4])pipe(wf,x,.1,5);
    for(const x of [-2.7,9.1]){bo++;const open=!(s<0&&x>0);
      // roller door: raised under the overhang, or shut
      const h=group(x,Tm-.35,s*8.62);h.name='hatch_'+(++hn);if(open){bx(10.6,.5,.3,LG,0,.05,-s*.1,h);for(let k=0;k<3;k++)bx(10.6,.05,.34,DK,0,-.1+k*.14,-s*.1,h);}else{bx(10.8,4.9,.16,SU,0,-2.45,0,h);for(let k=1;k<11;k++)bx(10.8,.06,.22,MG,0,-k*.45,0,h);for(const k of [-5.3,0,5.3])bx(.16,4.9,.26,MG,k,-2.45,0,h);}
      const g=group(x,12.75,s*7);g.name='boat_'+bo;const r=rhib(0,0,0,0,g);r.scale.setScalar(1.38);
      for(const k of [-2.8,2.2])bx(.25,.75,2.2,DK,x+k,12.6,s*7);
      for(const k of [-3.6,3.6]){bx(.22,.3,3.9,LG,x+k,16.95,s*6.6);if(open)wires([[[x+k*.95,16.9,s*7],[x+k*.95,14,s*7],.03]],BL);bx(.4,.5,.4,DK,x+k*.95,16.68,s*7);}
      if(open)rail([[x-5,12.25,s*8.9],[x-3,12.25,s*8.9]],1);}
    for(const x of [-7.4,-5.7,-4])raft(x,Tm+.1,s*7.4);for(const x of [12.8,11.1])raft(x,Tm+.1,s*7.4);reel(8.6,Tm+.1,s*7.2);reel(0,Tm+.1,s*7.3);hatch(3.4,s*6.4,Tm+.1);mush(6,s*6.6,Tm+.1);}
  // two quad missile launchers, closed canisters firing to either beam
  for(const s of SD){const X=4.9+s*1.6,g=group(X,Tm+.1,0);bx(2,.3,5,DK,0,.12,0,g);for(const k of [-1.6,1.5])bx(1.8,k*s>0?2.2:1,.2,DK,0,k*s>0?1.1:.5,k,g);
    const r=group(0,1.55,0,g);r.rotation.x=-s*.45;for(let i=0;i<2;i++)for(let j=0;j<2;j++){const x=(i-.5)*.82,y=(j-.5)*.8+.35;cy(.35,.35,4.7,16,TUBE,x,y,0,r,PI/2);for(const e of SD)cy(.39,.39,.14,16,LG,x,y,e*2.3,r,PI/2);for(const k of [-1.2,1.2])cy(.38,.38,.1,16,MG,x,y,k,r,PI/2);}
    for(const k of [-1.2,1.2]){bx(1.8,.12,.16,DK,0,-.12,k,r);}}
  // grey mission containers with corrugated sides
  for(const [x,z,m] of [[11.4,2.6,LG],[11.4,-2.6,MG]]){bx(6.06,2.44,2.44,m,x-.4,Tm+1.35,z);for(let k=0;k<14;k++)for(const s of SD)bx(.16,2.1,.1,m,x-3.2+k*.43,Tm+1.35,z+s*1.24);for(const k of [-3.38,2.58])for(const s of SD)bx(.18,2.5,.18,MG,x+k,Tm+1.35,z+s*1.16);}
  {const x=-3.2,y=Tm;cy(.5,.65,2,16,LG,x,y+1,0);const g=group(x,y+2,0);g.name='crane_1';g.rotation.y=.08;cy(.62,.62,.5,16,LG,0,.2,0,g);bx(1.2,.8,.9,LG,-.4,.6,0,g);rod([0,.7,0],[-4.6,2.4,0],.24,LG,g,10,.18);rod([-4.6,2.4,0],[-1,2.5,.36],.15,LG,g,10);rod([.4,.3,0],[-2.4,1.5,0],.09,DK,g);bx(.3,.4,.3,DK,-1,2.3,.36,g);}
  // ---- aft tower
  const T3=21.2;
  block(sym([[-9,9.1],[-28,9.1]]),sym([[-9.3,8.3],[-28,8.3]]),F0,T3,SU).forEach(f=>{seam(f,2.9);seam(f,6);if(side(f)){dressSide(f,.4,[-12,-20],[-16],[-10.4,-18,-26]);for(const X of [-14,-23.6])vent(f,lx(f,X),4.5,1.8,1.2);for(let k=0;k<3;k++)vent(f,lx(f,-12.4-k*2.4),7.5,2,1.7);door(f,lx(f,-22),6.2);vent(f,lx(f,-25.4),1.9,2.4,2);ladder(f,lx(f,-19),.4,f.L);box(f,lx(f,-24),7.4);}
    else if(f.nx>0){door(f,-3,6.1);door(f,3.4,6.1);vent(f,0,7.3,2,1.2);for(const k of [-6,6])pipe(f,k,5.6,9);}else{door(f,-5,6.9);vent(f,4,8,1.6,1);}});
  bx(18.5,.1,16.4,DE,-18.6,T3+.03,0);rail([[-9.5,T3,8.1],[-27.8,T3,8.1],[-27.8,T3,-8.1],[-9.5,T3,-8.1],[-9.5,T3,8.1]]);
  const M2=30.6,xb=pyr(-15.6,-27.2,5,2.9,-19.4,-23.4,1.9,1.1,T3,M2,false);mastTop(xb,M2+.1,5.6);spin(xb-2,M2+.1,0,2,-.4);
  for(const s of SD){dome(-13,T3,s*6.5,1.15,.8);mush(-25.6,s*6.8,T3);locker(-17,T3,s*7);whip(-10,T3,s*7.7,8,.4,s*.7);whip(-27.2,T3,s*7.7,8,-.8,s*.5);}
  {// funnel: twin-uptake casing
    block(oct(-9.8,-15,3.5,.8),oct(-10.8,-14.8,2.9,.7),T3,T3+4.8,SU).forEach(f=>{seam(f,2.2);if(f.W>2){for(const k of f.W>4?[-1.3,1.3]:[0])vent(f,k,3,1.5,1.4);ladder(f,.05,.1,f.L);}});
    block(oct(-10.6,-14.75,3.02,.7),oct(-10.75,-14.75,2.95,.7),T3+4.05,T3+4.82,team);block(oct(-10.8,-14.8,2.88,.7),oct(-11,-14.7,2.7,.7),T3+4.8,T3+5.6,SOOT);
    for(const s of SD){rod([-12.4,T3+5.5,s*1.3],[-12.9,T3+6.4,s*1.3],.7,SOOT,root,18);rod([-14,T3+5.5,s*.9],[-14.3,T3+6.2,s*.9],.3,SOOT,root,14);}}
  // ---- hangar
  const T2=18.8;block(sym([[-28,9.1],[-47,9.1]]),sym([[-28,8.5],[-46.6,8.5]]),F0,T2,SU).forEach(f=>{seam(f,3.2);if(side(f)){dressSide(f,.4,[-31,-42],[-36.4],[-33.4,-39,-45.4]);for(const X of [-30.6,-39.8])vent(f,lx(f,X),4.8,1.7,1.1);ladder(f,lx(f,-37.8),.4,f.L);box(f,lx(f,-34.4),1.8);}
    else if(f.nx<0){for(const x of [-4.7,4.7]){bx(6.4,5.3,.16,DK,x,3,.02,f);bx(6,5.1,.14,LG,x,2.9,.08,f);for(let k=1;k<9;k++)bx(6,.05,.1,DK,x,.4+k*.57,.13,f);bx(6.4,.18,.4,SU,x,5.78,.12,f);lamp(f,x,6.2);}
      door(f,0,.3);bx(1.9,1.4,.7,SU,0,4.3,.3,f);bx(1.6,.7,.1,GL,0,4.5,.66,f);for(const k of [-1.2,1.2,8.5,-8.5])pipe(f,k,.4,6.2);}});
  bx(18.4,.1,16.8,DE,-37.4,T2+.02,0);rail([[-28.2,T2,8.3],[-46.4,T2,8.3],[-46.4,T2,-8.3],[-28.2,T2,-8.3]]);bx(.7,.07,15.6,team,-45.3,T2+.09,0);
  ram(-38.6,T2,PI);
  for(const s of SD){for(let i=0;i<7;i++)raft(-31+i*-1.75,T2,s*7.4);hatch(-33,s*4,T2);hatch(-43,s*4.6,T2);mush(-35.6,s*5.2,T2);mush(-42.6,s*6.2,T2);locker(-30,T2,s*2.4);dome(-44,T2,s*2.4,.45,.5);whip(-46,T2,s*7.9,8,-1.2,s*.6);cy(.08,.1,.9,8,DK,-46.2,T2+.4,s*5);bx(.4,.35,.5,LG,-46.2,T2+.95,s*5);}
  // ---- 27 mm and remote 12.7 mm mounts
  const small=(x,y,z,ry,k)=>{cy(.45,.55,.6,14,SU,x,y+.28,z);const t=group(x,y+.58,z);t.name='turret_'+(++tn);t.rotation.y=ry;t.scale.setScalar(k);bx(1.1,.5,.9,LG,0,.3,0,t);for(const s of SD)bx(.7,.7,.14,LG,0,.75,s*.4,t);bx(.4,.4,.3,DK,.1,.75,.62,t);const b=group(.1,.85,0,t);b.name='barrel_'+(++bn);b.rotation.z=.1;bx(1,.36,.4,DK,0,0,0,b);cy(.05,.06,2,10,BL,1.4,0,0,b,0,-PI/2);cy(.08,.08,.2,10,BL,2.35,0,0,b,0,-PI/2);};
  for(const s of SD){small(36.8,T1+.02,s*6,-s*.8,1);small(-29,T3-2.4,s*6.3,-s*2.2,.01+.79);small(14.2,Tm+.1,s*7.3,-s*1.5,.7);}
  // ---- flight deck
  const FY=dky(-60)+.08;{const e=x=>edge(x)-.15;K.plate([[-47.1,e(-47.1)],[-60,e(-60)],[-74.5,e(-74.5)],[-74.5,-e(-74.5)],[-60,-e(-60)],[-47.1,-e(-47.1)]],FY-.15,FY,PD);}
  const P=FY+.06, bar=(w,d,m,x,z,r=0)=>bx(w,.06,d,m,x,P-.01,z,root,r);
  ring(4.6,5.05,team,-61.2,P+.05,0);ring(3.4,3.52,OW,-61.2,P+.05,0);bar(26,.14,OW,-60.9,0);bar(.14,17,OW,-48.4,0);bar(.14,16.6,OW,-73.9,0);for(const s of SD){bar(25.2,.14,OW,-61.2,s*8.2);bar(14,.14,OW,-58.6,0,s*.62);}
  bar(20,.3,BL,-58.6,1.1);bar(20,.3,BL,-58.6,-1.1);
  for(let i=0;i<9;i++)for(let j=0;j<6;j++)tie(-50-i*2.7,P,(j-2.5)*2.8);
  for(const s of SD)for(let k=0;k<11;k++){const x=-48.6-k*2.35,z=s*(edge(x)-.05),L=[],y=FY-.05,o=z+s*1.35;for(const d of [-1.05,1.05])L.push([[x+d,y,z],[x+d,y+.28,o],.04]);L.push([[x-1.05,y+.28,o],[x+1.05,y+.28,o],.035]);for(let i=1;i<5;i++)L.push([[x-1.05,y+.06*i,z+s*.27*i],[x+1.05,y+.06*i,z+s*.27*i],.014]);for(let i=1;i<7;i++)L.push([[x-1.05+i*.3,y,z],[x-1.05+i*.3,y+.28,o],.014]);wires(L,DK);}
  for(let k=0;k<7;k++){const z=(k-3)*2.4,L=[],x=-74.55,y=FY-.1;for(const d of [-1.05,1.05])L.push([[x,y,z+d],[x-1.1,y+.25,z+d],.04]);for(let i=1;i<6;i++)L.push([[x-i*.22,y+i*.05,z-1.05],[x-i*.22,y+i*.05,z+1.05],i==5?.035:.014]);for(let i=1;i<7;i++)L.push([[x,y,z-1.05+i*.3],[x-1.1,y+.25,z-1.05+i*.3],.014]);wires(L,DK);}
  seahawk(-60.6,FY,0,0);
  {for(const s of SD){const X=H.xs(9.2)-.02;bx(.2,1.3,1.6,DK,X,9.2,s*5.4);bx(.24,1.1,1.4,HU,X,9.2,s*5.4);bx(.2,.5,.8,BL,X,8.9,s*2.4);bx(.3,.3,1,DK,H.xs(10.9),10.8,s*7);}for(const y of [8.4,10])bx(.16,.08,15,HU,H.xs(y)-.02,y,0);}
}});
