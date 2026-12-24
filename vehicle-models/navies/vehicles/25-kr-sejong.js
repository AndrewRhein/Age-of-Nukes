// Sejong the Great (KDX-III) Aegis destroyer. 1 unit = 1 m, true proportions: 165 m long, 21.4 m beam. Keel (sonar dome) y=0, waterline y=9.2.
registerVehicle({id:'kr-sejong',nation:'South Korea',name:'Sejong the Great',role:'Aegis destroyer with 128 missile cells',naval:true,draft:9.2,build(K){
  const WL=9.2, H={d:WL,B:9.9,fl:1.25,xs:y=>-82+cl((WL+6-y)/9)*4.6,xb:y=>y<WL?72.8-(WL-y)*.55:72.8+(y-WL)*.86,
    keel:t=>2.7+5.5*Math.pow(cl(1-t/.34),1.5)+1.2*Math.pow(cl((t-.86)/.14),2),dk:t=>WL+6.1+4.9*Math.pow(cl((t-.45)/.55),1.6),
    fw:t=>.012+.98*(t<.48?.82+.18*Math.sin(t/.96*Math.PI):1-Math.pow((t-.48)/.52,1.95)),fd:t=>.02+1.07*(t<.4?.93+.07*Math.sin(t/.8*Math.PI):1-Math.pow(cl((t-.56)/.44),2.35))};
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
  const HU=c(0x858e91), SU=c(0x8a9295), DE=c(0x353c39), PD=c(0x2b302e);
  // slide everything added since mark n (dx along the ship, dy up)
  const mv=(n,dx,dy=0)=>{for(const o of root.children.slice(n)){o.position.x+=dx;o.position.y+=dy;}}, mark=()=>root.children.length;let n0;
  hull(72,RB,BT,HU,DE);
  // ---- underwater: sonar dome, shafts, rudders, bilge keels
  n0=mark();loft([[70.5,.3,2,2.9,2],[69,1.5,.9,3.9,2],[66,2.3,.1,4.8,2],[62,2.45,0,5,2],[58,1.9,.5,5,2],[53,.7,2,5,2]],RB,root,18);mv(n0,4.6);
  SD.forEach((s,i)=>{prop(-65.5,3.3,s*4.9,2.6,i+1,[-41,4.9,s*4.3]);rudder(-71.8,7.4,s*4.8,i+1,5,3.6);
    for(let k=0;k<9;k++){const x=-20+k*4;bx(4.05,1,.14,RB,x,4.3,s*(hz(tx(x,4.4),4.4)+.3),root,0,s*-.75);}});
  // ---- hull sides
  for(const s of SD){
    strip(-81.4,79.2,1.0,1.75,.09,team,s);
    for(let x=-75;x<62;x+=8.4)strip(x,x+.1,2.1,5.3,.05,HU,s,1);
    for(const x of [-76,62])draught(x,s);
    {const f=onHull(71.4,16.6,s);cy(.55,.55,.3,16,DK,0,0,.02,f,PI/2);bx(.22,1.7,.26,BL,0,-.7,.24,f);bx(1.5,.26,.26,BL,0,-1.45,.24,f);for(const k of SD)bx(.22,.6,.24,BL,k*.66,-1.2,.24,f,0,0,k*.3);}
    for(let x=-64;x<44;x+=11){const f=onHull(x,12.6,s);bx(.5,.36,.1,DK,0,0,.02,f);}
    for(const x of [-30,-8,12]){const f=onHull(x,11.6,s);cy(.2,.2,.14,10,DK,0,0,.03,f,PI/2);}
    edgeRail(-57,68.6,s);
    // plated bulwark at the bow
    {const a=[],n=9;for(let i=0;i<n;i++){const u=lerp(68.6,81.4,i/n),w=lerp(68.6,81.4,(i+1)/n),p=(x,h,o)=>{const y=dky(x);return [x+h*.3,y+h,s*(edge(x)+h*.22+o)];},hh=x=>.3+.8*cl((x-68.6)/4);
        a.push([p(u,-.1,.04),p(w,-.1,.04),p(w,hh(w),.04),p(u,hh(u),.04),[0,0,s]],[p(u,-.1,-.1),p(w,-.1,-.1),p(w,hh(w),-.1),p(u,hh(u),-.1),[0,0,-s]],[p(u,hh(u),-.1),p(w,hh(w),-.1),p(w,hh(w),.04),p(u,hh(u),.04),[0,1,0]]);}quads(a,HU);
      for(let x=70;x<79.6;x+=1.5)bx(.07,.8,.3,HU,x,dky(x)+.35,s*(edge(x)-.12),root,0,s*.2);}
  }
  hullNum('991',62,15.4,2.9);
  bx(.5,1.2,.5,HU,82,20.6,0);rod([80.2,20,0],[80.2,24.2,0],.05,DK);sp(.12,OW,80.2,24.2,0);
  // ---- foredeck
  bx(1.4,.16,1.1,MG,75,dky(75)+.06,0);bx(.8,.3,.6,DK,79,dky(79)+.12,0);
  for(const s of SD){winch(68.2,dky(68.2),s*1.5);{const L=[];for(let k=0;k<22;k++){const x=68.8+k*.2;L.push([[x,dky(x)+.09,s*1.62],[x+.14,dky(x)+.09,s*(1.62+(k%2)*.02)],k%2?.09:.05]);}wires(L,BL);}
    bx(.7,.35,.5,DK,70.9,dky(70.9)+.15,s*1.62);cy(.22,.28,.3,10,DK,73.4,dky(73.4)+.12,s*1.7);
    for(const x of [76,69.6,60.6,33])boll(x,s*(edge(x)-1.15));for(const x of [77.2,71.4,62,34.5,-21,-50,-79])chock(x,s);
    // breakwater
    bx(.12,1.05,5.4,SU,59.6,dky(59.6)+.45,s*2.5,root,s*.42);for(let k=0;k<4;k++)bx(.8,.75,.07,SU,59.8-k*.5,dky(59.4)+.32,s*(1+k*1.15));
    for(const [x,z] of [[65,2.8],[56.6,5.4],[46.8,6.6],[37,7.6]]){hatch(x,s*z);}for(const [x,z] of [[63.6,1.2],[57.4,3.8],[45,6],[35.6,7]])mush(x,s*z);
    for(const x of [62.4,48,42])reel(x,dky(x),s*(edge(x)-1.6));locker(44,dky(44),s*(edge(44)-1.2));locker(36,dky(36),s*8);
    bx(5,.05,.42,team,64.9,dky(64.9)+.05,s*3.9,root,s*.3,0,.06);}
  // walkway of darker non-skid and safe-arc lines
  {const y=dky(53)-.1;ring(3.5,3.65,OW,53,y+.26,0);cy(2,2.15,.5,24,SU,53,y+.2,0);
    // 5-inch Mk 45 Mod 4, true size
    const t=group(53,y+.42,0);t.name='turret_1';const f=block(sym([[2.7,.75],[1.5,1.5],[-2.5,1.5]]),sym([[.9,.5],[.35,.95],[-2.1,1.05]]),0,2.75,SU,t);
    door(f[2],0,0);seam(f[1],1.4);seam(f[3],1.4);bx(.8,.1,.7,MG,-1.3,2.78,0,t);bx(.5,.3,.4,LG,-.2,2.86,.4,t);box(f[1],.9,.7);
    const b=group(1.5,1.45,0,t);b.name='barrel_1';b.rotation.z=.07;bx(1.2,.8,.72,DK,.1,0,0,b);cy(.21,.27,2,14,LG,1.6,0,0,b,0,-PI/2);cy(.1,.16,5,12,MG,4.9,0,0,b,0,-PI/2);cy(.14,.14,.3,12,DK,7.3,0,0,b,0,-PI/2);}
  // forward 48 missile cells: two rows of three closed modules
  {const y=dky(41.5)-.12;bx(8.4,.5,7.4,DE,41.5,y+.1,0,root,0,0,.032);const g=group(41.5,y+.33,0);g.rotation.z=.032;for(const x of [-1.95,1.95])for(let k=0;k<3;k++)mk41(x,0,(k-1)*2.2,g);
    for(const s of SD){locker(41,dky(41),s*5.4,1.4,.8,.6);reel(38.4,dky(38.4),s*5.6);}}
  // raised gun house ahead of the bridge with the 21-round close-in missile box
  {block(sym([[35.4,2.6],[33.6,4.2],[28,4.2]]),sym([[34.9,2.4],[33.2,3.9],[28,3.9]]),16,20.3,SU).forEach(f=>{if(f.W>4&&f.nx>-.9){door(f,-.9,1.3);vent(f,.9,2.9,1.2,.9);seam(f,3.9);}});bx(6.6,.1,7.4,DE,31.2,20.33,0);rail([[29.4,20.3,3.8],[33.1,20.3,3.8],[34.7,20.3,2.3],[34.7,20.3,-2.3],[33.1,20.3,-3.8],[29.4,20.3,-3.8]]);
    cy(.85,1,.7,18,DK,32.4,20.65,0);const t=group(32.4,20.95,0);t.name='turret_3';for(const s of SD)bx(1.1,1.7,.24,LG,0,.9,s*.98,t);bx(1.2,.3,2.1,LG,0,.2,0,t);const q=group(.1,1.55,0,t);q.name='barrel_3';q.rotation.z=.2;bx(2.7,1.25,1.65,SU,.1,0,0,q);bx(.08,1.15,1.55,DK,1.46,0,0,q);
    for(let i=0;i<5;i++)for(let j=0;j<4;j++)cy(.12,.12,.06,10,BL,1.52,(j-1.5)*.27,(i-2)*.29,q,0,PI/2);bx(.8,.3,.5,LG,-.4,.75,.3,q);}

  // ---- long lower deckhouse (01 level)
  const T1=18.2, low=block(sym([[12,8.4],[-42,8.4]]),sym([[12,8.2],[-42,8.2]]),14.9,T1,SU);
  low.forEach((f,i)=>{if(f.W<30)return;const k0=f.nz>0?1:-1;seam(f,3.1);for(let x=-25;x<=25;x+=5){door(f,x,.35);pipe(f,x+1.1,.3,3);box(f,x+1.7,1.5);lamp(f,x,2.85);}for(let x=-22.5;x<=25;x+=5){vent(f,x,1.9,1.4,1);box(f,x+1.2,1.1,.3,.7,LR);}});
  bx(53.8,.1,16.3,DE,-15,T1+.03,0);
  n0=mark();
  // ---- forward deckhouse
  const br=block(sym([[25.6,4.4],[20.4,9.7],[4,9.7],[-1.2,4.8]]),sym([[23.7,3.9],[18.8,8.5],[5,8.5],[.4,4.4]]),15.2,29.2,SU);
  br.forEach((f,i)=>{for(const y of [3.6,6.3,9])seam(f,y);if([0,2,4,6].includes(i)&&f.W<9&&f.nz){const fwd=f.nx>0,oy=fwd?8.6:9.9,g=group(oy*f.SH,oy,0,f);
      for(const [r,h,m] of [[2.35,.5,SU],[2.12,.62,DK],[1.98,.7,SPY]])cy(r,r,h,8,m,0,0,.04,g,PI/2,0,0).rotation.set(PI/2,PI/8,0);
      if(fwd){door(f,-.6,.9);box(f,1,1.9);pipe(f,2.6,.8,6);}else{door(f,0,3);vent(f,.4,5.4,1.6,1.1);}}});
  for(const f of br){if(Math.abs(f.nz)>.95){for(const x of [-5.2,-1,3.4]){door(f,x,3.7);door(f,x+1.6,9.1);lamp(f,x,6.1);}for(const [x,y] of [[-3,8],[1.4,7.8],[4.8,8],[-3,4.9],[5.4,5]])vent(f,x,y,1.3,1);for(const x of [-6,.2,6])pipe(f,x,.6,12);ladder(f,-4,3.6,12.6);
        for(let k=0;k<5;k++)box(f,-5+k*2.3,2,.5,.7);}
    if(f.nx>.95){door(f,-2,1);box(f,0,2);vent(f,1.4,4.8,1.6,1);for(const x of [-2.8,2.9])pipe(f,x,1,12);ladder(f,0,3.8,12.4);}}
  // walkways round the deckhouse
  for(const s of SD){bx(13.8,.14,1.15,DK,12.6,18.8,s*9.75);rail([[19.5,18.86,s*10.25],[5.8,18.86,s*10.25]]);for(let x=7;x<19.4;x+=2.6)rod([x,18.75,s*10.2],[x,17.5,s*9.5],.05,MG);
    bx(9,.14,1.1,DK,11,24.2,s*9.3);rail([[15.4,24.26,s*9.8],[6.6,24.26,s*9.8]]);for(let x=7;x<15.5;x+=2)rod([x,24.15,s*9.7],[x,23,s*9],.05,MG);
    stair([-5,18.2,s*6.6],[-1.2,21.6,s*5.6],.8,'x');}
  // bridge with wrap windows, wings, eyebrow
  mv(n0,4.6);n0=mark();
  const BR0=31;K.plate(sym([[24.6,4],[19.2,9],[11,9]]),27.9,28.06,DK);
  rail([[13,28.05,8.55],[19.1,28.05,8.55],[24.4,28.05,3.7],[24.4,28.05,-3.7],[19.1,28.05,-8.55],[13,28.05,-8.55]],1);
  const ph=block(sym([[23.4,3.6],[18.9,7.8],[8.6,7.8]]),sym([[23.7,3.7],[19.1,8],[8.6,8]]),28,BR0,SU);
  ph.forEach(f=>{if(f.nx<-.9)return;panes(f,1.95,.95,f.nx>.95?7:f.nx>.3?5:6,Math.abs(f.nz)>.95?6.6:f.W-.5,Math.abs(f.nz)>.95?0:0);if(f.nx>.3)for(const k of [-1.5,1.5])bx(.05,.7,.06,BL,k,1.95,.2,f,0,0,.5);});
  K.plate(sym([[24.2,3.9],[19.4,8.4],[8.3,8.4]]),BR0,BR0+.16,DE);
  for(const s of SD){bx(4.2,.14,2.6,DK,15.6,28.05,s*8.6);bx(4.2,1.15,.08,SU,15.6,28.65,s*9.9);for(const x of [13.5,17.7])bx(.08,1.15,2.3,SU,x,28.65,s*8.75);for(const x of [14,17.2])rod([x,28,s*9.7],[x,25.6,s*8.2],.09,MG);
    cy(.1,.12,1.1,10,LG,16.8,28.6,s*9.4);sp(.17,LG,16.8,29.25,s*9.4);cy(.26,.26,.36,12,LG,14.4,29.5,s*9.4,root,0,PI/2);cy(.08,.1,1.3,8,DK,14.4,28.75,s*9.4);
    dome(20.2,BR0+.1,s*5.6,.5,.5);cy(.22,.22,.4,12,LG,21.6,BR0+1,s*4,root,0,PI/2);cy(.07,.09,.9,8,DK,21.6,BR0+.5,s*4);}
  bx(2.6,.08,8,team,14,BR0+.2,0);K.plate([[18.6,8.4],[5.2,8.4],[.6,4.3],[.6,-4.3],[5.2,-8.4],[18.6,-8.4]],27.95,28.03,DE);
  const aft=block(sym([[8.8,6],[2.4,4.6]]),sym([[8.8,5.8],[2.8,4.4]]),27.9,30.6,SU);aft.forEach(f=>{if(f.W>5&&f.nx>-.9){door(f,-2);vent(f,1.6,1.7,1.6,1.1);pipe(f,3,0,2.6);}});
  bx(5.8,.08,8.6,DE,5.8,30.62,0);rail([[8.4,30.6,5.6],[3,30.6,4.3],[3,30.6,-4.3],[8.4,30.6,-5.6]]);rail([[8.6,BR0+.1,8.2],[19.2,BR0+.1,8.2],[24,BR0+.1,3.6],[24,BR0+.1,-3.6],[19.2,BR0+.1,-8.2],[8.6,BR0+.1,-8.2]],.95);
  // SPG-62 illuminators, 2.3 m dishes
  const illum=(x,y,z,ry,n,h=1.1)=>{cy(.5,.7,h,16,LG,x,y+h/2,z);const g=group(x,y+h,z);g.name='radar_'+n;g.rotation.y=ry;bx(.7,.9,1,LG,-.1,.45,0,g);for(const s of SD)bx(.5,1.2,.2,LG,0,.8,s*.62,g);const d=group(.2,1.2,0,g);d.rotation.z=.3;
    skin([[0,.12],[.08,.5],[.24,.88],[.42,1.14]].map(([u,r])=>Array.from({length:20},(_,i)=>[u,r*Math.cos(i*PI/10),r*Math.sin(i*PI/10)])),OW,d,true,[2,0,0]);cy(1.14,.35,.42,20,LG,.2,0,0,d,0,PI/2);wires([[[.3,.9,0],[1.2,0,0]],[[.3,-.5,.8],[1.2,0,0]],[[.3,-.5,-.8],[1.2,0,0]]],DK,.025,d);cy(.1,.1,.3,8,DK,1.2,0,0,d,0,PI/2);};
  illum(18.4,BR0+.1,0,.1,2,1.3);
  {cy(.35,.45,1.6,12,LG,21.8,BR0+.9,0);sp(.45,LG,21.8,BR0+2,0);cy(.2,.2,.3,12,GL,22.15,BR0+2.05,0,root,0,PI/2);}
  // ---- raked tripod mast
  const m1=[9.6,30.4,0],m2=[6.8,49.4,0],at=k=>[lerp(m1[0],m2[0],k),lerp(m1[1],m2[1],k)];
  rod(m1,m2,.6,SU,root,16,.32);const J=at(.62);for(const s of SD)rod([4.6,30.5,s*2.9],[J[0],J[1],0],.28,SU,root,12,.22);
  {const L=[];for(const k of [.12,.27,.42])for(const s of SD){const u=k/.62,q=[lerp(4.6,J[0],u),lerp(30.5,J[1],u),s*2.9*(1-u)];L.push([q,[...at(k),0],.09],[q,[...at(k+.12),0],.06]);}for(const k of [.12,.27,.42]){const u=k/.62,q=s=>[lerp(4.6,J[0],u),lerp(30.5,J[1],u),s*2.9*(1-u)];L.push([q(1),q(-1),.07]);}
    for(let y=.4;y<16.6;y+=.35){const [x,Y]=at(y/17);L.push([[x+.62,Y,-.2],[x+.62,Y,.2],.02]);}for(const s of SD)L.push([[10.2,30.5,s*.2],[7.3,48.8,s*.2],.025],[[9.9,30.5,s*.45],[7.15,48.8,s*.42],.05]);wires(L,MG);}
  [[.24,2.2,2.6],[.45,2,2.4],[.66,1.9,2.2],[.84,1.5,1.7]].forEach(([k,w,d])=>{const [x,y]=at(k);bx(w,.12,d,DK,x,y,0);rail(loop(x-w/2,x+w/2,-d/2,d/2,y+.05),.95,1);wires([[[x+w/2,y,d/2],[x+.3,y-1.2,0]],[[x+w/2,y,-d/2],[x+.3,y-1.2,0]],[[x-w/2,y,d/2],[x-.2,y-1.2,0]],[[x-w/2,y,-d/2],[x-.2,y-1.2,0]]],MG,.05);});
  // yards with aerials, and signal halyards
  {const L=[],HL=[];[[.36,5.2],[.55,6.4],[.75,4.6],[.92,2.6]].forEach(([k,w],n)=>{const [x,y]=at(k);for(const s of SD){rod([x,y,0],[x,y+.1,s*w],.15,LG,root,8,.07);L.push([[x,y+1.1,0],[x,y+.1,s*w*.7],.035],[[x,y-.9,0],[x,y+.05,s*w*.5],.05],[[x-.3,y+.42,s*.4],[x-.3,y+.5,s*w*.95],.02]);
      for(const j of [.4,.6,.8,.98]){const z=s*w*j;L.push([[x,y,z],[x,y+(j>.9?1.5:.8),z],.03]);if(j!=.6){cy(.09,.09,.32,8,OW,x,y+.6,z);}else bx(.24,.3,.24,LG,x,y-.2,z);}}
      if(n==1)for(const s of SD)for(let i=0;i<5;i++)HL.push([[x,y,s*(2+i*.9)],[11.5-i*.3,30.9,s*(4.6+i*.3)],.014]);});wires(L,MG);wires(HL,DK);}
  for(const [k,s] of [[.24,1],[.24,-1],[.66,1],[.66,-1]]){const [x,y]=at(k);bx(.5,.7,.5,LG,x+.6,y+.4,s*.8);cy(.18,.18,.5,10,OW,x-.6,y+.35,s*.8);}
  {const [x,y]=at(.45);cy(.18,.24,.6,12,LG,x+1.5,y+.3,0);bx(1.6,.12,1,DK,x+1.2,y,0);const r=group(x+1.5,y+.6,0);r.name='radar_1';r.rotation.y=.5;cy(.14,.16,.3,10,DK,0,.1,0,r);bx(.34,.6,3.4,LG,0,.5,0,r);bx(.06,.44,3.3,MG,.18,.5,0,r);}
  {const [x,y]=at(.66);const r=group(x+1.1,y+.1,0);r.name='radar_5';r.rotation.y=-.4;cy(.16,.2,.4,10,DK,0,.2,0,r);bx(.2,.2,2,OW,0,.5,0,r);}
  cy(.75,.6,.14,16,DK,6.8,49.4,0);cy(.55,.6,1,18,OW,6.8,49.95,0);cy(.5,.55,.14,18,LG,6.8,50.5,0);rod([6.8,50.5,0],[6.8,52.8,0],.045,DK);cy(.1,.1,.2,8,LR,6.8,52.8,0);
  for(const [x,y,z,h,a,b] of [[10.4,30.6,5,8,-1,.6],[10.4,30.6,-5,8,-1,-.6],[12.4,BR0+.1,6.9,7,-.6,.8],[12.4,BR0+.1,-6.9,7,-.6,-.8]])whip(x,y,z,h,a,b);
  mv(n0,4.6,1.2);
  // ---- funnels: chamfered casings, louvred intakes, sooty uptakes
  const ch=(a,b,z,k)=>sym([[a-k,z],[a,z-k]].reverse()).length&&[[a,z-k],[a-k,z],[b+k,z],[b,z-k],[b,-z+k],[b+k,-z],[a-k,-z],[a,-z+k]];
  [[1.6,-10.8,31.6],[-28.8,-40.4,30.6]].forEach(([a,b,h],n)=>{
    block(ch(a+.6,b-.6,5.6,.6),ch(a+.3,b-.3,5.3,.6),T1,T1+3.4,SU).forEach(f=>{if(f.W>7&&Math.abs(f.nz)>.9){for(const x of [-3.6,-1.2,1.2,3.6])vent(f,x,1.9,2,2.1);seam(f,3.3);}else if(f.W>5){door(f,-2);door(f,2.4);vent(f,.2,1.9,1.6,1.4);}});
    rail([[a,T1+3.4,5.1],[b,T1+3.4,5.1],[b,T1+3.4,-5.1],[a,T1+3.4,-5.1],[a,T1+3.4,5.1]],.95);
    const y0=T1+3.4,y1=h-1.05,A=ch(a-.4,b+.4,4.1,.9),B=ch(a-1.9,b+1,3.1,.8),cc=ch(a-2.1,b+1.1,2.95,.8);
    block(A,B,y0-.1,y1,SU).forEach(f=>{for(const y of [2.4,4.8])seam(f,y);if(f.W>4){if(Math.abs(f.nz)>.9){vent(f,-1.8,3.5,1.5,1.7);vent(f,1.8,3.5,1.5,1.7);pipe(f,0,.2,f.L-.4);ladder(f,.6,.2,f.L-.2);}else{ladder(f,1.2,.2,f.L);vent(f,-.8,2.6,1.6,1.3);for(const x of [-2,2])pipe(f,x,.2,f.L-.4);}}});
    {const u=(y1-.95-y0)/(y1-y0),L=(p,q,k)=>lerp(p,q,k),o=.09;block(ch(L(a-.4,a-1.9,u)+o,L(b+.4,b+1,u)-o,L(4.1,3.1,u)+o,L(.9,.8,u)),ch(a-1.9+o,b+1-o,3.1+o,.8),y1-.95,y1+.02,team);}
    bx(a-b-.7,.08,10.4,DE,(a+b)/2,y0+.03,0);block(B,cc,y1-.01,h,SOOT);
    const X=(a+b)/2-.4;for(const x of [-2,1.4])for(const s of SD){rod([X+x,h-.1,s*1.25],[X+x-.5,h+.85,s*1.25],.66,SOOT,root,18);rod([X+x-.46,h+.72,s*1.25],[X+x-.5,h+.88,s*1.25],.72,TUBE,root,18);}
    for(const s of SD)rod([X-.3,h-.1,s*.2],[X-.7,h+1.3,s*.2],.24,SOOT,root,12);
    for(const s of SD){dome(a-1,y0,s*4.6,.6,.5);whip(b+1.2,y0,s*4.7,8,-.8,s*.5);}});
  // ---- between the funnels: sixteen anti-ship canisters athwartships, boats, crane
  for(const [x,s] of [[-13.6,1],[-17.8,-1]]){const g=group(x,T1,s*-1.4);g.name='launcher_'+(s>0?1:2);g.rotation.y=-s*PI/2;for(const q of [-.95,.95]){bx(4.4,.25,.2,DK,.4,.14,q,g);rod([-1.6,.2,q],[-1.6,.9,q],.1,DK,g);rod([2.2,.2,q],[2.2,2.1,q],.1,DK,g);rod([.6,.2,q],[2.2,2,q],.07,DK,g);}
    const b=group(.3,1.75,0,g);b.rotation.z=.3;for(const e of [-1.7,0,1.7])bx(.16,1.75,3.1,DK,e,.35,0,b);for(let j=0;j<2;j++)for(let k=0;k<4;k++){cy(.35,.35,4.9,16,LG,0,j*.78,(k-1.5)*.76,b,0,PI/2);for(const e of [-2.42,2.42])cy(.385,.385,.12,16,TUBE,e,j*.78,(k-1.5)*.76,b,0,PI/2);}}
  for(const s of SD){rhib(-22.9,T1+.35,s*5.6);for(const x of [-24.7,-21.3])bx(.18,.45,1.7,DK,x,T1+.25,s*5.6);
    cy(.36,.5,2.4,14,LG,-27.2,T1+1.2,s*6.4);const g=group(-27.2,T1+2.4,s*6.4);g.name='crane_'+(s>0?1:2);g.rotation.y=s*.1;cy(.45,.45,.45,14,LG,0,.2,0,g);rod([0,.4,0],[5.8,2.4,0],.18,LG,g,10,.12);rod([.6,.2,0],[3.2,1.2,0],.08,DK,g);wires([[[5.6,2.3,0],[5.6,.9,0],.025]],BL,.03,g);bx(.2,.3,.2,DK,5.6,.8,0,g);
    locker(-19.8,T1,s*.8,1.3,.9);
    {const q=group(-24.8,dky(-24),s*9.4);q.rotation.y=s*.05;bx(.9,.8,.8,DK,0,.4,0,q);for(const [a,b] of [[1,-.22],[1,.22],[1.38,0]])cy(.2,.2,3.2,14,LG,.3,a,b,q,0,PI/2);for(const x of [-.9,.6])bx(.1,.9,.95,DK,x,1.12,0,q);}
    for(let i=0;i<7;i++)raft(-10+i*1.75,T1,s*7.4);for(let i=0;i<6;i++)raft(-39.6+i*1.75,T1,s*7.4);for(let i=0;i<4;i++)raft(-18.4+i*1.6,T1,s*7.5);
    rail([[2.6,T1,s*8.15],[-41.6,T1,s*8.15]]);
    stair([-16.4,15.4,s*9],[-11.6,18.2,s*9],.7,'x');for(const x of [-32,-7,0])reel(x,dky(x),s*9.4);for(const x of [-36,-13,4])locker(x,dky(x),s*9.3,1.2,.8,.5);boll(-44,s*10.35);boll(-5,s*10.1);boll(14,s*10.4);
    // decoy launchers on the 01 deck
    {const q=group(4.4,T1,s*7.2);bx(1.5,.5,1,DK,0,.25,0,q);for(let i=0;i<3;i++)for(const k of SD)rod([-.45+i*.45,.45,k*.2],[-.45+i*.45,1.35,k*.2+s*.55],.1,TUBE,q);}}
  // ---- hangar block with aft 64 cells between the two hangars
  const T2=21.2;block(sym([[-41,9.9],[-58,9.9]]),sym([[-41,9.5],[-58,9.5]]),14.9,T2,SU).forEach(f=>{seam(f,3.3);if(Math.abs(f.nz)>.9){for(const x of [-5.4,0,5.2])door(f,x,.4);for(const x of [-2.7,2.6])vent(f,x,4.5,1.7,1.2);for(const x of [-4,1.4,4])pipe(f,x,.4,6);for(const x of [-6.2,1])box(f,x,1.6);ladder(f,6.3,.4,6.2);lamp(f,0,3);}
    else if(f.nx<0){for(const x of [-6.4,6.4]){bx(4.9,5.1,.16,DK,x,2.9,.02,f);bx(4.5,4.9,.14,LG,x,2.8,.08,f);for(let k=1;k<8;k++)bx(4.5,.05,.1,DK,x,.4+k*.61,.13,f);bx(4.9,.2,.4,SU,x,5.55,.14,f);}
      door(f,-2.4,.4);door(f,2.4,.4);bx(2.6,1.5,.7,SU,0,4.6,.3,f);bx(2.3,.7,.1,GL,0,4.8,.66,f);vent(f,0,2,1.6,1);for(const x of [-3.6,3.6,-9,9])lamp(f,x,5.7);for(const x of [-3.4,3.4])pipe(f,x,.4,6);bx(.7,.7,.3,DK,0,5.75,.2,f);}});
  bx(16.7,.1,18.7,DE,-49.5,T2+.02,0);bx(12,.4,9.6,DE,-51.3,T2+.15,0);for(const x of [-47.4,-51.3])for(let k=0;k<4;k++)mk41(x,T2+.3,(k-1.5)*2.2);for(const k of [-1.65,1.65])mk41(-55.2,T2+.3,k);
  rail([[-41.4,T2,9.3],[-57.8,T2,9.3],[-57.8,T2,-9.3],[-41.4,T2,-9.3]]);bx(.55,.06,17.6,team,-57.3,T2+.09,0);
  for(const s of SD){for(const x of [-43,-47,-51,-55])mush(x,s*8.2,T2);hatch(-45.6,s*6.6,T2);hatch(-53,s*6.6,T2);locker(-49,T2,s*6.8);locker(-55.4,T2,s*6.4,1.2,1,.9);whip(-57.3,T2,s*8.8,9,-1.2,s*.6);dome(-42.6,T2,s*6.4,.55,.6);}
  n0=mark();
  block(sym([[-35.2,3.2],[-40,3.2]]),sym([[-35.2,3],[-39.8,3]]),T1,24,SU).forEach(f=>{if(f.W<8&&f.nx<.9){door(f,-1,3.1);vent(f,.9,4.6,1.2,1);}});rail([[-35.6,24,2.9],[-39.7,24,2.9],[-39.7,24,-2.9],[-35.6,24,-2.9]]);
  for(const s of SD)illum(-36.3,T1+6,s*4.6,PI-s*.35,s>0?3:4,.7),bx(2.2,6,2.2,SU,-36.3,T1+3,s*4.6);
  {const x=-38.6,y=24;cy(.75,.95,.5,18,DK,x,y+.22,0);const t=group(x,y+.46,0);t.name='turret_2';t.rotation.y=PI-.25;bx(1.1,1.1,1.5,LG,0,.55,0,t);for(const s of SD)bx(.9,1.5,.22,LG,.05,1.3,s*.64,t);cy(.46,.5,1.3,18,OW,-.1,2.2,0,t);sp(.46,OW,-.1,2.85,0,t);
    const b=group(.25,1.15,0,t);b.name='barrel_2';b.rotation.z=.12;cy(.3,.3,.8,14,DK,.35,0,0,b,0,PI/2);cy(.12,.14,1.5,10,BL,1.35,0,0,b,0,-PI/2);cy(.16,.16,.08,10,DK,1.8,0,0,b,0,PI/2);}
  mv(n0,-6);
  // ---- flight deck
  const FY=dky(-69)+.08;{const e=x=>edge(x)-.15;K.plate([[-58.1,e(-58.1)],[-69,e(-69)],[-81.4,e(-81.4)],[-81.4,-e(-81.4)],[-69,-e(-69)],[-58.1,-e(-58.1)]],FY-.15,FY,PD);}
  const P=FY+.06, bar=(w,d,m,x,z,r=0)=>bx(w,.06,d,m,x,P-.01,z,root,r);
  ring(4.7,5.15,team,-69.6,P+.05,0);ring(3.6,3.72,OW,-69.6,P+.05,0);bar(22.6,.14,OW,-69.6,0);bar(.14,17.4,OW,-59,0);bar(.14,17,OW,-80.8,0);for(const s of SD){bar(21.8,.14,OW,-69.9,s*9);bar(13,.14,OW,-66.6,0,s*.66);}
  bar(19,.32,BL,-68.4,1.1);bar(19,.32,BL,-68.4,-1.1);bar(.5,17.2,team,-79.9,0);
  for(let i=0;i<9;i++)for(let j=0;j<6;j++)tie(-60+i*-2.4,P,(j-2.5)*2.9);
  // deck-edge nets, folded out
  for(const s of SD)for(let k=0;k<10;k++){const x=-59.4-k*2.3,z=s*(edge(x)-.05),L=[],y=FY-.05,o=z+s*1.35;for(const d of [-1.05,1.05])L.push([[x+d,y,z],[x+d,y+.28,o],.04]);L.push([[x-1.05,y+.28,o],[x+1.05,y+.28,o],.035]);for(let i=1;i<5;i++)L.push([[x-1.05,y+.06*i,z+s*.27*i],[x+1.05,y+.06*i,z+s*.27*i],.014]);for(let i=1;i<7;i++)L.push([[x-1.05+i*.3,y,z],[x-1.05+i*.3,y+.28,o],.014]);wires(L,DK);}
  for(let k=0;k<7;k++){const z=(k-3)*2.5,L=[],x=-81.8,y=FY-.1;for(const d of [-1.1,1.1])L.push([[x,y,z+d],[x-1.2,y+.25,z+d],.04]);for(let i=1;i<6;i++)L.push([[x-i*.24,y+i*.05,z-1.1],[x-i*.24,y+i*.05,z+1.1],i==5?.035:.014]);for(let i=1;i<7;i++)L.push([[x,y,z-1.1+i*.31],[x-1.2,y+.25,z-1.1+i*.31],.014]);wires(L,DK);}
  seahawk(-68.6,FY,0,0);
  // transom fittings
  {const X=H.xs(13)-.02;for(const s of SD){bx(.2,1.3,1.6,DK,X,12.7,s*5.4);bx(.24,1.1,1.4,HU,X,12.7,s*5.4);bx(.2,.5,.8,BL,X,12.4,s*2.4);bx(.3,.3,1,DK,H.xs(14.6),14.5,s*7.6);}for(const y of [12,13.4])bx(.16,.08,16,HU,H.xs(y)-.02,y,0);}
}});
