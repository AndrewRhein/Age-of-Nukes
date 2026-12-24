// Kolkata class destroyer. 1 unit = 1 m, true proportions: 163 m long, 17.4 m beam.
registerVehicle({id:'in-kolkata',nation:'India',name:'Kolkata class',role:'Guided-missile destroyer',naval:true,draft:6.5,build(K){
  const WL=6.5, H={d:WL,B:8.6,fl:1.25,xs:y=>-81.2+cl((WL+5.4-y)/7)*3.6,xb:y=>y<WL?72.2-(WL-y)*.5:72.2+(y-WL)*.97,
    keel:t=>.55+4.2*Math.pow(cl(1-t/.32),1.5)+1*Math.pow(cl((t-.86)/.14),2),dk:t=>WL+5.5+4*Math.pow(cl((t-.5)/.5),1.6),
    fw:t=>.012+.98*(t<.48?.84+.16*Math.sin(t/.96*Math.PI):1-Math.pow((t-.48)/.52,1.95)),fd:t=>.02+1*(t<.4?.95+.05*Math.sin(t/.8*Math.PI):1-Math.pow(cl((t-.56)/.44),2.7))};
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
  const DG={6:[[.5,.88],[.38,1],[.12,1],[0,.88],[0,.12],[.12,0],[.38,0],[.5,.12],[.5,.42],[.38,.54],[.12,.54],[0,.42]],3:[[0,.88],[.12,1],[.38,1],[.5,.88],[.5,.64],[.36,.53],[.16,.53],[.36,.53],[.5,.42],[.5,.12],[.38,0],[.12,0],[0,.12]],9:[[.5,.5],[.12,.5],[0,.62],[0,.88],[.12,1],[.38,1],[.5,.88],[.5,.12],[.38,0],[.12,0],[0,.12]],4:[[.4,0],[.4,1],[0,.34],[.56,.34]],1:[[.25,0],[.25,1]],7:[[0,1],[.5,1],[.2,0]],2:[[0,.86],[.12,1],[.38,1],[.5,.88],[.5,.6],[0,0],[.52,0]],0:[[0,.12],[0,.88],[.12,1],[.38,1],[.5,.88],[.5,.12],[.38,0],[.12,0],[0,.12]]};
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
  const HU=c(0x7f898e), SU=c(0x858f94), DE=c(0x33383b), PD=c(0x2a2f32), CAN=m0(0x565e60);
  hull(72,RB,BT,HU,DE);
  // ---- underwater: sonar dome, shafts, rudders, bilge keels
  loft([[74,.3,1.6,2.4,2],[72.4,1.2,.7,3.2,2],[69.5,1.75,.1,3.8,2],[66,1.8,0,4,2],[62,1.4,.4,4,2],[57,.6,1.4,4,2]],RB,root,18);
  SD.forEach((s,i)=>{prop(-63.5,2.3,s*4.1,2.1,i+1,[-42,3.4,s*3.6]);rudder(-69.5,5.4,s*4,i+1,4.4,3);for(let k=0;k<9;k++){const x=-18+k*4;bx(4.05,.8,.14,RB,x,2.9,s*(hz(tx(x,3),3)+.25),root,0,s*-.75);}});
  // ---- hull sides
  for(const s of SD){
    strip(-80.4,79,.95,1.6,.09,team,s);
    for(let x=-74;x<62;x+=8.4)strip(x,x+.1,1.9,4.9,.05,HU,s,1);
    for(const x of [-75,64])draught(x,s);
    {const f=onHull(70.5,12.6,s);cy(.5,.5,.3,16,DK,0,0,.02,f,PI/2);bx(.2,1.5,.24,BL,0,-.6,.24,f);bx(1.3,.24,.24,BL,0,-1.3,.24,f);}
    for(let x=-70;x<54;x+=5.5){const f=onHull(x,9.6,s);cy(.2,.2,.12,12,DK,0,0,.03,f,PI/2);}
    for(let x=-64;x<44;x+=14){const f=onHull(x,8.3,s);bx(.45,.32,.1,DK,0,0,.02,f);bx(.12,1.2,.05,LR,0,-.7,.01,f);}
    {const f=onHull(-20,8.9,s);bx(2.6,1.9,.1,DK,0,0,.01,f);bx(2.4,1.7,.12,HU,0,0,.03,f);}
    edgeRail(39,72,s);edgeRail(-56,-6,s);
    {const a=[],n=9;for(let i=0;i<n;i++){const u=lerp(71,80.8,i/n),w=lerp(71,80.8,(i+1)/n),p=(x,h,o)=>{const y=dky(x);return [x+h*.3,y+h,s*(edge(x)+h*.22+o)];},hh=x=>.3+.7*cl((x-71)/4);
        a.push([p(u,-.1,.04),p(w,-.1,.04),p(w,hh(w),.04),p(u,hh(u),.04),[0,0,s]],[p(u,-.1,-.1),p(w,-.1,-.1),p(w,hh(w),-.1),p(u,hh(u),-.1),[0,0,-s]],[p(u,hh(u),-.1),p(w,hh(w),-.1),p(w,hh(w),.04),p(u,hh(u),.04),[0,1,0]]);}quads(a,HU);}
  }
  hullNum('63',60,12.6,2.6);
  rod([79.4,dky(79.4)-.1,0],[79.4,dky(79.4)+3.6,0],.05,DK);
  // ---- foredeck
  bx(1.2,.16,1,MG,74,dky(74)+.06,0);bx(.8,.3,.6,DK,77.6,dky(77.6)+.12,0);
  for(const s of SD){winch(67.4,dky(67.4),s*1.4);{const L=[];for(let k=0;k<20;k++){const x=68+k*.2;L.push([[x,dky(x)+.09,s*1.5],[x+.14,dky(x)+.09,s*(1.5+(k%2)*.02)],k%2?.09:.05]);}wires(L,BL);}
    bx(.6,.3,.45,DK,70,dky(70)+.13,s*1.5);
    for(const x of [75,69,60,41])boll(x,s*(edge(x)-1.1));for(const x of [76,70.5,61.5,42.5,-14,-46,-78])chock(x,s);
    bx(.12,.95,4.6,SU,61.6,dky(61.6)+.4,s*2.2,root,s*.42);for(let k=0;k<4;k++)bx(.7,.65,.07,SU,61.8-k*.45,dky(61.4)+.28,s*(.8+k*1));
    for(const [x,z] of [[64.5,2.6],[57,4.4],[47,5.8]])hatch(x,s*z);for(const [x,z] of [[63,1],[58.8,3],[40.6,6.2]])mush(x,s*z);
    for(const x of [62.6,49])reel(x,dky(x),s*(edge(x)-1.4));locker(45,dky(45),s*(edge(45)-1.1));bx(4.6,.05,.4,team,65.4,dky(65.4)+.05,s*3.1,root,s*.3,0,.06);}
  // 76 mm gun, true size, rounded faceted house
  {const y=dky(53.5);ring(3,3.13,OW,53.5,y+.22,0);cy(1.7,1.8,.5,24,SU,53.5,y+.15,0);const t=group(53.5,y+.38,0);t.name='turret_1';
    const f=block(sym([[2,.6],[1.1,1.4],[-1.4,1.4],[-1.9,.9]]),sym([[.7,.35],[.2,.85],[-1.1,.95],[-1.5,.6]]),0,2.25,SU,t);seam(f[1],1.1);bx(.7,.1,.6,MG,-.5,2.28,0,t);box(f[1],-.4,.6);
    const b=group(1,1.2,0,t);b.name='barrel_1';b.rotation.z=.07;bx(1,.7,.55,DK,.1,0,0,b);cy(.14,.2,1.5,14,LG,1.2,0,0,b,0,-PI/2);cy(.07,.11,3.4,12,MG,3.4,0,0,b,0,-PI/2);cy(.1,.1,.3,12,DK,5,0,0,b,0,-PI/2);}
  // closed cells: a raised coaming with paired lids
  let nh=0;const cells=(x,y,z,nx,nz,px,pz,p=root)=>{bx(nx*px+.5,.36,nz*pz+.5,DK,x,y+.12,z,p);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const g=group(x+(i-(nx-1)/2)*px,y+.36,z+(j-(nz-1)/2)*pz,p);g.name='hatch_'+(++nh);bx(px-.16,.14,pz-.16,LID,0,0,0,g);bx(px*.36,.07,.1,DK,0,.1,0,g);bx(.1,.08,pz*.5,DK,-px*.36,.08,0,g);}};
  {const y=dky(46)-.06,g=group(46,y,0);g.rotation.z=.03;cells(-1.9,0,0,2,4,1.05,1.05,g);cells(1.4,0,0,2,4,1.05,1.05,g);}
  // ---- raised missile deck ahead of the bridge
  const A=15.3, rd=block(sym([[38.6,5.2],[36.6,7.2],[20,7.9]]),sym([[37.9,4.8],[36.2,6.8],[20,7.5]]),12,A,SU);
  rd.forEach(f=>{if(f.nx>.3){door(f,0,.7);vent(f,1.8,1.9,1.2,.9);}else if(Math.abs(f.nz)>.9)for(const x of [-6,-2,2,6]){if(x==-6||x==2)door(f,x,.55);else vent(f,x+.6,1.9,1.5,.9);pipe(f,x-1,.5,3);lamp(f,x,2.9);}});
  K.plate(sym([[37.8,4.7],[36.1,6.7],[20,7.4]]),A,A+.06,DE);
  for(const s of SD){rail([[37.7,A,0],[37.7,A,s*4.6],[36,A,s*6.6],[21,A,s*7.3]]);}
  for(const x of [31.6,27.4])cells(x,A+.05,0,2,4,1.75,1.55);
  // twelve-tube rocket launchers, horseshoe of tubes, loaded ends capped
  for(const s of SD){cy(.95,1.1,.5,18,DK,35.2,A+.25,s*3.7);const t=group(35.2,A+.5,s*3.7);t.name='turret_'+(s>0?2:3);t.rotation.y=-s*.06;cy(.5,.7,.6,14,LG,0,.3,0,t);const b=group(0,1.15,0,t);b.name='barrel_'+(s>0?2:3);b.rotation.z=.1;bx(1.1,.6,1,DK,-.1,-.1,0,b);
    for(let i=0;i<12;i++){const a=-.95+i*(PI+1.9)/11,z=Math.cos(a)*.86,y=Math.sin(a)*.78+.12;cy(.15,.15,1.8,12,CAN,.1,y,z,b,0,PI/2);cy(.11,.11,.06,10,BL,1.01,y,z,b,0,PI/2);}for(const x of [-.6,.6])wires(Array.from({length:11},(_,i)=>{const q=k=>{const a=-.95+k*(PI+1.9)/11;return [x,Math.sin(a)*.95+.12,Math.cos(a)*1.03];};return [q(i),q(i+1)];}),DK,.04,b);}
  for(const s of SD){locker(23.4,A,s*5.8);mush(29.5,s*6,A);mush(25.2,s*6,A);reel(33,A,s*5.8);bx(3.4,.05,.5,team,24.4,A+.1,s*4.4);}
  // ---- long lower deckhouse
  const T1=15.6, low=block(sym([[21,8.2],[-37,8.2]]),sym([[21,7.9],[-37,7.9]]),11.8,T1,SU);
  low.forEach(f=>{if(f.W<30)return;seam(f,3);for(let x=-26,i=0;x<=26;x+=5.2,i++){if([0,2,5,7,10].includes(i)){door(f,x,.4);lamp(f,x,2.9);}else if(i%3)box(f,x,1.5,1.2,.7);pipe(f,x+1.1,.3,3.4);if(i%2)box(f,x+1.7,1.6);if(x<24){if([1,2,4,6,9].includes(i))vent(f,x+2.8,2.1,1.4,1);cy(.19,.19,.12,12,GL,x-1.2,2.1,.05,f,PI/2);}}});
  bx(58,.1,15.7,DE,-8,T1+.03,0);
  // ---- bridge block
  const B1=20.6,br=block(sym([[20.8,3.6],[17.4,7.9],[1,7.9]]),sym([[19.2,3.3],[16.4,7],[1.8,7]]),T1-.6,B1,SU);
  br.forEach(f=>{for(const y of [2.6,4.9])if(f.nx>-.9)seam(f,y);if(Math.abs(f.nz)>.9){for(const x of [-6,-2,2.4,6]){door(f,x,.65);vent(f,x+1.7,4,1.2,.9);box(f,x+1.6,1.6);}for(const x of [-4,0,4.6])pipe(f,x,.6,5.4);for(let k=0;k<7;k++)cy(.19,.19,.12,12,GL,-6.6+k*2.1,3.3,.05,f,PI/2);ladder(f,-7,.6,5.4);}
    else if(f.nx>.9){door(f,-1.6,.65);vent(f,1.4,1.9,1.5,1);panes(f,4,.7,4,4.4);}else if(f.nx>.3){door(f,0,.65);cy(.19,.19,.12,12,GL,-1.4,3.8,.05,f,PI/2);cy(.19,.19,.12,12,GL,1.4,3.8,.05,f,PI/2);}});
  const P1=sym([[20,3.6],[17,7.8],[1.6,7.8]]);K.plate(P1,B1-.05,B1+.1,DK);
  rail([[8,B1+.1,7.7],[16.9,B1+.1,7.7],[19.9,B1+.1,3.5],[19.9,B1+.1,-3.5],[16.9,B1+.1,-7.7],[8,B1+.1,-7.7]],1);
  const BR0=23.5,ph=block(sym([[18.9,3.2],[16.2,6.5],[6.8,6.5]]),sym([[19.3,3.3],[16.5,6.7],[6.8,6.7]]),B1,BR0,SU);
  ph.forEach(f=>{if(f.nx<-.9){door(f,-3);door(f,3);return;}const sd=Math.abs(f.nz)>.95;panes(f,1.9,.95,sd?6:f.nx>.95?6:4,sd?7:f.W-.4,0);if(f.nx>.3)for(const k of [-1.3,1.3])bx(.05,.7,.06,BL,k,1.9,.2,f,0,0,.5);});
  const RF=sym([[19.8,3.5],[16.8,7.1],[6.4,7.1]]);K.plate(RF,BR0,BR0+.16,DE);rail([[6.6,BR0+.1,6.9],[16.6,BR0+.1,6.9],[19.6,BR0+.1,3.4],[19.6,BR0+.1,-3.4],[16.6,BR0+.1,-6.9],[6.6,BR0+.1,-6.9]],.95);
  for(const s of SD){bx(3.8,.14,2,DK,13.4,B1+.05,s*8.2);bx(3.8,1.1,.08,SU,13.4,B1+.6,s*9.2);for(const x of [11.5,15.3])bx(.08,1.1,1.6,SU,x,B1+.6,s*8.4);for(const x of [12,14.8])rod([x,B1,s*9],[x,B1-2.2,s*7.4],.08,MG);cy(.1,.12,1.1,10,LG,14.4,B1+.6,s*8.8);sp(.17,LG,14.4,B1+1.25,s*8.8);cy(.24,.24,.34,12,LG,12.2,B1+1.5,s*8.8,root,0,PI/2);cy(.08,.1,1.3,8,DK,12.2,B1+.75,s*8.8);
    dome(16.4,BR0+.1,s*5.2,.6,.5);whip(8,BR0+.1,s*6.2,7,-.6,s*.8);cy(.2,.2,.4,12,LG,18.2,BR0+1,s*3,root,0,PI/2);cy(.07,.09,.9,8,DK,18.2,BR0+.5,s*3);
    stair([-2.6,T1,s*6.2],[1.6,18.6,s*6.2],.8,'x');for(let i=0;i<3;i++)raft(2.8+i*1.7,B1+.05,s*7.1);}
  bx(1.9,.08,6.6,team,17.6,BR0+.2,0);bx(5,.12,15,DK,4,B1+.02,0);
  // director on the bridge roof
  {cy(.45,.6,1,16,LG,15.2,BR0+.6,0);const g=group(15.2,BR0+1.1,0);g.name='radar_2';bx(.7,.8,.9,LG,-.1,.4,0,g);for(const s of SD)bx(.5,1,.18,LG,0,.75,s*.55,g);cy(.8,.3,.35,20,LG,.45,1.1,0,g,0,PI/2);cy(.76,.76,.08,20,OW,.66,1.1,0,g,0,PI/2);cy(.08,.08,.5,8,DK,.9,1.1,0,g,0,PI/2);}
  // ---- tower mast with four fixed radar faces
  const M0=B1,M1=34,mt=block(sym([[11.4,3.9],[10.4,4.6],[2.6,4.6],[1.8,3.9]]),sym([[8.9,1.9],[8.5,2.3],[4.7,2.3],[4.3,1.9]]),M0,M1,SU);
  mt.forEach(f=>{if(f.W<2)return;for(const y of [4.4,7,12.4])bx(f.w(y)-.2,.07,.12,MG,0,y,.02,f);bx(3.3,3.3,.3,SU,0,9.7,.05,f);bx(3,3,.4,DK,0,9.7,.05,f);bx(2.8,2.8,.44,SPY,0,9.7,.05,f);bx(.7,.5,.4,LG,0,12.9,.05,f);door(f,-1.6,3.2);vent(f,1.3,5.8,1.4,1);vent(f,-1,6.1,1.1,.8);if(f.nx<-.9){ladder(f,2.4,3,7);}pipe(f,2.2,3,7.6);});
  K.plate(sym([[9.6,2.3],[8.9,3],[4.3,3],[3.6,2.3]]),M1-.05,M1+.12,DK);rail([[9.5,M1+.1,-2.2],[9.5,M1+.1,2.2],[8.8,M1+.1,2.9],[4.4,M1+.1,2.9],[3.7,M1+.1,2.2],[3.7,M1+.1,-2.2],[4.4,M1+.1,-2.9],[8.8,M1+.1,-2.9],[9.5,M1+.1,-2.2]],.95,1.1);
  rod([6.4,M1,0],[6.4,M1+7.2,0],.42,SU,root,14,.2);{const L=[];for(let y=.4;y<7;y+=.35)L.push([[5.95,M1+y,-.2],[5.95,M1+y,.2],.02]);for(const [y,w] of [[1.6,5.4],[3.5,4.4],[5.3,2.8]])for(const s of SD){rod([6.4,M1+y,0],[6.4,M1+y+.1,s*w],.13,LG,root,8,.06);L.push([[6.4,M1+y+1.1,0],[6.4,M1+y+.1,s*w*.7],.03],[[6.4,M1+y-.9,0],[6.4,M1+y+.05,s*w*.5],.045]);for(const j of [.4,.6,.8,.98]){const z=s*w*j;L.push([[6.4,M1+y,z],[6.4,M1+y+(j>.9?1.5:.8),z],.03]);if(j!=.6)cy(.09,.09,.32,8,OW,6.4,M1+y+.6,z);else bx(.24,.3,.24,LG,6.4,M1+y-.2,z);}}
    for(const s of SD)for(let i=0;i<4;i++)L.push([[6.4,M1+1.65,s*(2+i*.8)],[7.6-i*.3,BR0+.3,s*(5+i*.4)],.014]);wires(L,MG);}
  cy(.5,.4,.12,16,DK,6.4,M1+7.2,0);cy(.4,.45,.8,18,OW,6.4,M1+7.65,0);rod([6.4,M1+8,0],[6.4,M1+10,0],.04,DK);cy(.09,.09,.18,8,LR,6.4,M1+10,0);
  {cy(.16,.22,.6,12,LG,8.6,M1+.3,0);const r=group(8.6,M1+.6,0);r.name='radar_1';r.rotation.y=.5;cy(.14,.16,.3,10,DK,0,.1,0,r);bx(.3,.5,3,LG,0,.45,0,r);bx(.06,.38,2.9,MG,.16,.45,0,r);}
  for(const s of SD)for(const [x,y] of [[8.7,1],[4.6,1]]){cy(.3,.3,.7,12,OW,x,M1+.45,s*2.1);}
  // ---- funnels
  const ch=(a,b,z,k)=>[[a,z-k],[a-k,z],[b+k,z],[b,z-k],[b,-z+k],[b+k,-z],[a-k,-z],[a,-z+k]];
  [[-5,-14.6,25.6],[-24.6,-34.2,25]].forEach(([a,b,h],n)=>{
    block(ch(a+1.2,b-1.2,5.6,.6),ch(a+.9,b-.9,5.3,.6),T1,T1+2.8,SU).forEach(f=>{if(f.W>7&&Math.abs(f.nz)>.9){for(const x of [-4,-1.4,1.4,4])vent(f,x,1.5,1.9,1.7);}else if(f.W>5){door(f,-2);door(f,2.4);vent(f,.2,1.6,1.5,1.2);}});
    const y0=T1+2.8,y1=h-1,A1=ch(a-.4,b+.4,3.9,.8),B2=ch(a-1.7,b+1,2.9,.7),cc=ch(a-1.9,b+1.1,2.8,.7);rail([[a+.8,y0,5.1],[b-.8,y0,5.1],[b-.8,y0,-5.1],[a+.8,y0,-5.1],[a+.8,y0,5.1]],.95);bx(a-b+1.6,.08,10.4,DE,(a+b)/2,y0+.03,0);
    block(A1,B2,y0-.1,y1,SU).forEach(f=>{for(const y of [1.8,3.8])seam(f,y);if(f.W>4){if(Math.abs(f.nz)>.9){vent(f,-1.7,2.6,1.5,1.5);vent(f,1.7,2.6,1.5,1.5);pipe(f,0,.2,f.L-.4);ladder(f,.6,.2,f.L-.2);}else{ladder(f,1.2,.2,f.L);vent(f,-.8,2,1.5,1.2);for(const x of [-2,2])pipe(f,x,.2,f.L-.4);}}});
    {const u=(y1-.9-y0)/(y1-y0),L=(p,q)=>lerp(p,q,u),o=.09;block(ch(L(a-.4,a-1.7)+o,L(b+.4,b+1)-o,L(3.9,2.9)+o,L(.8,.7)),ch(a-1.7+o,b+1-o,2.9+o,.7),y1-.9,y1+.02,team);}
    block(B2,cc,y1-.01,h,SOOT);const X=(a+b)/2-.4;for(const x of [-1.8,1.3])for(const s of SD){rod([X+x,h-.1,s*1.2],[X+x-.4,h+.75,s*1.2],.58,SOOT,root,18);rod([X+x-.36,h+.62,s*1.2],[X+x-.4,h+.78,s*1.2],.64,TUBE,root,18);}
    for(const s of SD)whip(b-.2,y0,s*4.7,7,-.8,s*.5);});
  // ---- boats, davits, tubes, rafts amidships
  for(const s of SD){rhib(-19.6,T1+.35,s*5.8);for(const x of [-21.4,-18])bx(.18,.45,1.7,DK,x,T1+.25,s*5.8);
    for(const x of [-22.4,-17]){rod([x,T1,s*4.2],[x,T1+3,s*4.6],.16,LG,root,10);rod([x,T1+3,s*4.6],[x,T1+3.3,s*7.2],.14,LG,root,10);wires([[[x,T1+3.2,s*6],[x,T1+1.2,s*6]]],BL,.03);}
    for(let i=0;i<6;i++)raft(-14.6+i*1.75,T1,s*7);for(let i=0;i<5;i++)raft(-33.4+i*1.75,T1,s*7);
    rail([[1,T1,s*7.75],[-16.4,T1,s*7.75]]);rail([[-16.4,T1,s*7.75],[-36,T1,s*7.75]]);}
  {bx(2.4,2.2,3.4,SU,-19.6,T1+1.1,0);locker(-22.2,T1,0,1.4,1,2);door(group(-18.38,T1,0).rotateY(PI/2),0,-.1);}
  // ---- close-in guns: two abreast the fore funnel, two on the hangar
  let tn=3;const ak=(x,y,z,r)=>{const n=++tn;cy(.85,1,.4,18,DK,x,y+.18,z);const g=group(x,y+.36,z);g.name='turret_'+n;g.rotation.y=r;cy(.72,.82,1,18,SU,-.1,.5,0,g);cy(.45,.72,.3,18,SU,-.1,1.14,0,g);bx(.8,.6,.4,LG,-.6,.45,0,g);const b=group(.4,.65,0,g);b.name='barrel_'+n;b.rotation.z=.1;bx(.6,.5,.5,DK,.1,0,0,b);cy(.14,.16,1.6,12,BL,1,0,0,b,0,-PI/2);cy(.18,.18,.1,12,DK,1.7,0,0,b,0,-PI/2);};
  for(const s of SD){block([[-.6,s*4.9],[1.6,s*4.9],[1.6,s*7.6],[-.6,s*7.6]],[[-.5,s*5],[1.5,s*5],[1.5,s*7.5],[-.5,s*7.5]],T1,T1+2.4,SU);ak(.5,T1+2.4,s*6.3,-s*1.1);}
  // ---- aft tower and long-range radar
  const T2=18.4;
  {const f0=block(sym([[-35.4,2.6],[-40.4,2.6]]),sym([[-36.4,1.5],[-39.6,1.5]]),T1,25.4,SU);f0.forEach(f=>{door(f,0,3);if(f.W>1){vent(f,.2,6.4,1.2,1);pipe(f,1.1,3,9);seam(f,5.4);}});K.plate(sym([[-35.9,2],[-40.1,2]]),25.35,25.5,DK);rail([[-36,25.5,-1.9],[-36,25.5,1.9],[-40,25.5,1.9],[-40,25.5,-1.9],[-36,25.5,-1.9]],.95,1.1);
    cy(.6,.8,1,16,LG,-38,26,0);const r=group(-38,26.5,0);r.name='radar_3';r.rotation.y=-.75;cy(.5,.55,.4,14,DK,0,.1,0,r);bx(1,.8,1.4,LG,-.2,.6,0,r);
    // curved mesh reflector, 8.2 m by 4.6 m, with a feed on a boom
    const L=[],q=(z,y)=>[.35+z*z*.055+y*y*.05,3+y,z],hh=z=>2.3*Math.sqrt(Math.max(.12,1-(z/4.35)**2*.72));for(let i=-8;i<=8;i++){const z=i*.51,H0=hh(z);for(let k=0;k<6;k++)L.push([q(z,lerp(-H0,H0,k/6)),q(z,lerp(-H0,H0,(k+1)/6)),i%4?.03:.055]);}
    for(let j=-5;j<=5;j++){const y=j*.42;for(let i=-8;i<8;i++){const a=i*.51,b=a+.51;if(Math.abs(y)<=Math.min(hh(a),hh(b))+.05)L.push([q(a,y),q(b,y),.028]);}}for(const s of SD)for(let i=-8;i<8;i++){const a=i*.51,b=a+.51;L.push([q(a,s*hh(a)),q(b,s*hh(b)),.07]);}wires(L,LG,.03,r);
    wires([[[-.2,1,.6],[.6,3,2.6],.09],[[-.2,1,-.6],[.6,3,-2.6],.09],[[-.2,1,0],[.3,3,0],.12],[[0,.7,0],[3,1.2,0],.1],[[3,1.2,0],[3.1,2.3,0],.08],[[-.1,2.2,0],[.4,4.8,0],.08]],DK,.06,r);bx(.4,.5,1.2,LG,3.1,2.4,0,r);}
  // ---- twin hangar, missile cells let into its roof
  const hg=block(sym([[-37,8.3],[-55,8.3]]),sym([[-37,8],[-54.7,8]]),11.8,T2,SU);hg.forEach(f=>{if(Math.abs(f.nz)>.9){seam(f,3.3);for(const x of [-7.4,-2.4,2.6,7.2])door(f,x,.4);for(const x of [-5,0,5])vent(f,x,4.6,1.7,1.1);for(const x of [-3.8,1.4,4.2])pipe(f,x,.4,6);for(const x of [-6.2,1])box(f,x,1.6);ladder(f,8.4,.4,6.2);lamp(f,0,3);}
    else if(f.nx<0){for(const x of [-3.9,3.9]){bx(6.1,5.2,.16,DK,x,2.95,.02,f);bx(5.7,5,.14,LG,x,2.85,.08,f);for(let k=1;k<9;k++)bx(5.7,.05,.1,DK,x,.4+k*.55,.13,f);bx(6.1,.2,.4,SU,x,5.65,.14,f);}for(const x of [-7.4,0,7.4])pipe(f,x,.4,6);for(const x of [-6,-2,2,6])lamp(f,x,6);}});
  bx(17.4,.1,15.8,DE,-46,T2+.02,0);cells(-42.6,T2+.05,0,2,4,1.05,1.05);cells(-45.4,T2+.05,0,2,4,1.05,1.05);
  rail([[-40.6,T2,7.8],[-54.5,T2,7.8],[-54.5,T2,-7.8],[-40.6,T2,-7.8]]);bx(.6,.06,14.6,team,-53.6,T2+.09,0);
  for(const s of SD){ak(-49.4,T2,s*5.6,PI-s*.6+(s>0?0:0));for(const x of [-42,-46])mush(x,s*6.8,T2);hatch(-45,s*5.2,T2);hatch(-51.6,s*2.6,T2);locker(-41,T2,s*5);whip(-54,T2,s*7.3,8,-1.2,s*.6);dome(-39.6,T2,s*5.4,.7,.6);
    // decoy launchers
    for(const [x,y,z] of [[3,B1+.1,5.8],[-47.6,T2,3.2]]){bx(1,.3,1.1,DK,x,y+.12,s*z);for(let i=0;i<6;i++)rod([x-.35+(i%3)*.35,y+.25,s*(z-.25+(i>2?.4:0))],[x-.35+(i%3)*.35,y+1.2,s*(z+.25+(i>2?.4:0))],.12,CAN,root,10);}}
  {const x=-52.4;bx(1.8,1.5,2.6,SU,x,T2+.75,0);bx(.12,.7,2.3,GL,x-.92,T2+.95,0);bx(2.1,.1,2.9,DK,x,T2+1.55,0);}
  // ---- flight deck
  const FY=dky(-68)+.08;{const e=x=>edge(x)-.15;K.plate([[-55.1,e(-55.1)],[-68,e(-68)],[-80.4,e(-80.4)],[-80.4,-e(-80.4)],[-68,-e(-68)],[-55.1,-e(-55.1)]],FY-.15,FY,PD);}
  const P=FY+.06, bar=(w,d,m,x,z,r=0)=>bx(w,.06,d,m,x,P-.01,z,root,r);
  ring(4.4,4.8,team,-67.6,P+.05,0);ring(3.3,3.42,OW,-67.6,P+.05,0);bar(24.4,.14,OW,-67.6,0);bar(.14,14.8,OW,-56.2,0);bar(.14,13.6,OW,-79.6,0);for(const s of SD){bar(23.4,.14,OW,-67.9,s*(edge(-68)-1.4),0);bar(14,.14,OW,-64.6,0,s*.55);}
  bar(.5,13.4,team,-78.8,0);for(const s of SD)bar(20,.3,BL,-66,s*1);for(let i=0;i<9;i++)for(let j=0;j<6;j++)if((i+j)%2)tie(-57-i*2.6,P,(j-2.5)*2.5);
  for(const s of SD)for(let k=0;k<10;k++){const x=-57.2-k*2.35,z=s*(edge(x)-.05),L=[],y=FY-.05,o=z+s*1.25;for(const d of [-1.05,1.05])L.push([[x+d,y,z],[x+d,y+.28,o],.04]);L.push([[x-1.05,y+.28,o],[x+1.05,y+.28,o],.035]);for(let i=1;i<5;i++)L.push([[x-1.05,y+.06*i,z+s*.25*i],[x+1.05,y+.06*i,z+s*.25*i],.014]);for(let i=1;i<7;i++)L.push([[x-1.05+i*.3,y,z],[x-1.05+i*.3,y+.28,o],.014]);wires(L,DK);}
  seahawk(-66.6,FY,0,0);
  // weather-deck fittings along the sides
  for(const s of SD){for(const x of [-44,-26,-8]){reel(x,dky(x),s*(edge(x)-.55-.35));}for(const x of [-50,-33,-12])boll(x,s*(edge(x)-.6));}
  {const X=H.xs(10.4)-.02;for(const s of SD){bx(.2,1.2,1.5,DK,X,10,s*4.4);bx(.24,1,1.3,HU,X,10,s*4.4);bx(.2,.5,.8,BL,X,9.4,s*2);}bx(.16,.08,13,HU,H.xs(8.9)-.02,8.9,0);}
}});
