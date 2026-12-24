// Aquitaine class (FREMM) frigate. 1 unit = 1 m, true proportions: 142 m long, 20 m beam.
registerVehicle({id:'fr-fremm',nation:'France',name:'Aquitaine class (FREMM)',role:'Multi-mission stealth frigate',naval:true,draft:7.4,build(K){
  const WL=7.4, H={d:WL,B:9.3,fl:1.1,xs:y=>-70.7+cl((WL+5-y)/8)*3.6,xb:y=>y<WL?62.5-(WL-y)*.5:62.5+(y-WL)*.82,
    keel:t=>2+3.9*Math.pow(cl(1-t/.34),1.5)+1*Math.pow(cl((t-.86)/.14),2),dk:t=>WL+6.3+3.5*Math.pow(cl((t-.55)/.45),1.7),
    fw:t=>.012+.98*(t<.48?.84+.16*Math.sin(t/.96*Math.PI):1-Math.pow((t-.48)/.52,1.95)),fd:t=>.02+1.05*(t<.4?.94+.06*Math.sin(t/.8*Math.PI):1-Math.pow(cl((t-.58)/.42),2.4))};
  const {THREE,root,add,group,frustum,mats}=K, team=mats.team, V=(x,y,z)=>new THREE.Vector3(x,y,z), S0={flatShading:false};
  const c=h=>K.paint(h,S0), m0=(h,o)=>K.M(h,Object.assign({},S0,o)), lerp=(a,b,k)=>a+(b-a)*k, cl=v=>Math.max(0,Math.min(1,v)), gc={}, SD=[1,-1], PI=Math.PI;
  const RB=c(0x6a2f27), BT=m0(0x1b1d1f), LG=m0(0x7b8387), MG=m0(0x656d71), DK=m0(0x3a4044), LID=m0(0x4a5154), SPY=m0(0x5b6468), WALK=c(0x30363a), BL=m0(0x1d2022), SOOT=m0(0x161616,{roughness:.95}), OW=m0(0x999d9a), WH=m0(0xc9cbc6), GL=m0(0x16242c,{roughness:.25}), HG=m0(0x656e73), TUBE=m0(0x4d5356), LR=m0(0x7e3a2c), BR=mats.brass;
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
  const DG={D:[[0,0],[0,1],[.32,1],[.5,.82],[.5,.18],[.32,0],[0,0]],6:[[.5,.88],[.38,1],[.12,1],[0,.88],[0,.12],[.12,0],[.38,0],[.5,.12],[.5,.42],[.38,.54],[0,.54]],5:[[.5,1],[0,1],[0,.55],[.38,.58],[.5,.46],[.5,.12],[.38,0],[.12,0],[0,.12]],9:[[.5,.5],[.12,.5],[0,.62],[0,.88],[.12,1],[.38,1],[.5,.88],[.5,.12],[.38,0],[.12,0],[0,.12]],4:[[.4,0],[.4,1],[0,.34],[.56,.34]],1:[[.25,0],[.25,1]],7:[[0,1],[.5,1],[.2,0]],2:[[0,.86],[.12,1],[.38,1],[.5,.88],[.5,.6],[0,0],[.52,0]],0:[[0,.12],[0,.88],[.12,1],[.38,1],[.5,.88],[.5,.12],[.38,0],[.12,0],[0,.12]]};
  const digits=(s,h,f,m,o,nrm)=>{const q=[],k=.1;[...s].forEach((ch,i)=>{const X=(i-(s.length-1)/2)*.78-.25,P=DG[ch];for(let j=0;j<P.length-1;j++){const [a,b]=[P[j],P[j+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/l,dy=(b[1]-a[1])/l,e=k*.8;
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
  const HU=c(0x949da1), SU=c(0x8a9397), DE=c(0x384044), PD=c(0x2c3235);
  hull(72,RB,BT,HU,DE);
  // ---- underwater: bow sonar, shafts, rudders, bilge keels, fins
  loft([[65,.3,1.8,2.8,2],[63.8,1.3,.8,3.6,2],[61,2,.1,4.4,2],[57.5,2.05,0,4.6,2],[54,1.5,.6,4.4,2],[49.5,.5,1.8,4,2]],RB,root,18);
  SD.forEach((s,i)=>{prop(-56.5,2.45,s*4.1,1.95,i+1,[-36,3.6,s*3.3]);rudder(-62,5.7,s*4,i+1,4,2.9);
    for(let k=0;k<9;k++){const x=-18+k*4;bx(4.05,.9,.13,RB,x,3.1,s*(hz(tx(x,3.2),3.2)+.25),root,0,s*-.75);}
    bx(2.4,.2,2.6,RB,14,3.1,s*(hz(tx(14,3.2),3.2)+.7),root,0,s*.5);});
  // ---- hull sides
  const T1=19.9, TB=23.9, TG=16.3, TH=20.4;
  for(const s of SD){
    strip(-70.2,68.6,.95,1.5,.08,team,s);
    strip(-70,60,2.55,2.63,.05,HU,s,40);
    for(let x=-64;x<56;x+=8)strip(x,x+.1,1.9,5.2,.05,HU,s,1);
    for(const x of [-65,53])draught(x,s);
    {const f=onHull(61.4,13.6,s);cy(.5,.5,.3,16,DK,0,0,.02,f,PI/2);bx(.2,1.5,.24,BL,0,-.6,.22,f);bx(1.3,.24,.24,BL,0,-1.3,.22,f);for(const k of SD)bx(.2,.5,.22,BL,k*.56,-1.08,.22,f,0,0,k*.3);}
    for(let x=-60;x<40;x+=9){const f=onHull(x,10.6,s);bx(.45,.32,.1,DK,0,0,.02,f);}
    for(const x of [-33,-24,4,16]){const f=onHull(x,9.7,s);cy(.18,.18,.14,10,DK,0,0,.03,f,PI/2);}
    // closed torpedo port, side doors, mooring ports
    for(const [x,w,h] of [[-34,3.4,1.3],[10,2.2,1.9],[-16,1.6,1.9]]){const f=onHull(x,11,s);bx(w+.16,h+.16,.1,DK,0,0,.02,f);bx(w,h,.12,HU,0,0,.05,f);}
    for(const x of [-52,-66,50]){const f=onHull(x,x>0?13.4:11.9,s);bx(1.1,.7,.12,DK,0,0,.02,f);bx(.8,.45,.12,BL,0,0,.05,f);}
    edgeRail(25,57,s);
    {const a=[],n=9;for(let i=0;i<n;i++){const u=lerp(57,69.9,i/n),w=lerp(57,69.9,(i+1)/n),p=(x,h,o)=>{const y=dky(x);return [x+h*.3,y+h,s*(edge(x)+h*.18+o)];},hh=x=>.35+.75*cl((x-57)/4);
        a.push([p(u,-.1,.04),p(w,-.1,.04),p(w,hh(w),.04),p(u,hh(u),.04),[0,0,s]],[p(u,-.1,-.1),p(w,-.1,-.1),p(w,hh(w),-.1),p(u,hh(u),-.1),[0,0,-s]],[p(u,hh(u),-.1),p(w,hh(w),-.1),p(w,hh(w),.04),p(u,hh(u),.04),[0,1,0]]);}quads(a,HU);
      for(let x=58.5;x<68.5;x+=1.5)bx(.07,.8,.3,HU,x,dky(x)+.35,s*(edge(x)-.12),root,0,s*.2);}
  }
  hullNum('D650',49.6,12.6,2.6);hullNum('D650',-62.5,10.4,1.3);
  bx(.45,1.1,.4,HU,70.45,17.6,0);rod([69,17,0],[69,20.6,0],.045,DK);sp(.1,OW,69,20.6,0);
  // ---- foredeck
  bx(1.3,.16,1,MG,64.4,dky(64.4)+.06,0);bx(.8,.3,.6,DK,67.8,dky(67.8)+.12,0);
  for(const s of SD){winch(57.4,dky(57.4),s*1.35);{const L=[];for(let k=0;k<20;k++){const x=58+k*.2;L.push([[x,dky(x)+.09,s*1.47],[x+.14,dky(x)+.09,s*(1.47+(k%2)*.02)],k%2?.085:.045]);}wires(L,BL);}
    bx(.7,.35,.5,DK,60,dky(60)+.15,s*1.47);cy(.2,.26,.3,10,DK,62.4,dky(62.4)+.12,s*1.5);
    for(const x of [65,59.4,50.8,41,27])boll(x,s*(edge(x)-1.1));for(const x of [66.4,60.6,52,42.4,-47.6,-68.6])chock(x,s);
    bx(.12,.95,4.9,SU,50.2,dky(50.2)+.4,s*2.25,root,s*.42);for(let k=0;k<4;k++)bx(.8,.7,.07,SU,50.3-k*.45,dky(50)+.3,s*(.9+k*1.05));
    for(const [x,z] of [[54.6,2.6],[47.4,5],[39.6,6.4],[30,7.6]])hatch(x,s*z);for(const [x,z] of [[53.4,1.1],[48.6,3.3],[41.4,4.6],[26.6,8.2]])mush(x,s*z);
    for(const x of [53.4,40.4])reel(x,dky(x),s*(edge(x)-1.5));locker(36.6,dky(36.6),s*(edge(36.6)-1),1.2,.7,.55);locker(33,dky(33),s*(edge(33)-1),1.2,.7,.55);
    bx(4.2,.05,.36,team,54.2,dky(54.2)+.06,s*3.9,root,s*.3,0,.055);}
  // 76 mm gun in its faceted low-signature cupola
  {const y=dky(44.6);ring(2.9,3.02,OW,44.6,y+.3,0);cy(1.6,1.75,.4,24,SU,44.6,y+.15,0);
    const t=group(44.6,y+.33,0);t.name='turret_1';const f=block(sym([[2.2,.6],[1.2,1.45],[-1.7,1.45],[-2.1,.95]]),sym([[1.05,.5],[.5,1.05],[-1.35,1.05],[-1.65,.7]]),0,2,SU,t);
    seam(f[1],1.1);f.forEach(q=>{if(Math.abs(q.nz)>.9){bx(.8,1,.12,LG,-.2,.8,.01,q);box(q,.8,.6,.3,.3);}});bx(.5,.1,.5,MG,-.5,2.03,0,t);
    const b=group(1.45,1.15,0,t);b.name='barrel_1';b.rotation.z=.06;bx(1.1,.62,.5,DK,.1,0,0,b);cy(.14,.19,1.1,14,LG,1.1,0,0,b,0,-PI/2);cy(.065,.1,3.4,12,MG,3.2,0,0,b,0,-PI/2);cy(.1,.1,.35,12,DK,4.9,0,0,b,0,-PI/2);}
  // vertical launchers: four closed eight-cell modules on a low raised house
  {const y=dky(33.6)+.68;block(sym([[39.3,4.7],[28.2,5.5]]),sym([[38.7,4.2],[28.5,5]]),y-1.2,y,SU).forEach(f=>{if(Math.abs(f.nz)>.9)for(const x of [-3.6,-1.2,1.2,3.6])vent(f,x,.95,1.1,.28);});
    bx(10.1,.08,9,DE,33.7,y+.02,0);for(const x of [31.4,35.9])for(const s of SD)mk41(x,y+.04,s*1.75);for(const s of SD){bx(8.8,.12,.1,MG,33.7,y+.1,s*3.4);tie(29.2,y+.09,s*3.9);tie(38,y+.09,s*3.8);}}
  // ---- forward deckhouse, sides flush with the hull
  const fh=block(sym([[24.6,5],[20.8,9.2],[-3,9.75]]),sym([[22.4,4.7],[18.9,8.35],[-2.6,8.8]]),13.5,T1,SU);
  fh.forEach(f=>{for(const y of [2.9,5.9])seam(f,y,.3);
    if(Math.abs(f.nz)>.95){for(const x of [-8.6,1.2,8.4]){door(f,x,.3);lamp(f,x,2.7);}for(const [x,y,w,h] of [[-5.4,4.5,2.2,1.5],[-2.4,4.5,2.2,1.5],[5,4.4,1.5,1.2],[9,4.4,1.2,1]])vent(f,x,y,w,h);for(const x of [-10.4,-.2,6.8])pipe(f,x,.3,6);for(const x of [-6.4,3.4,10])box(f,x,1.5);box(f,-3.4,1.2,.3,.7,LR);ladder(f,3,.3,6.2);}
    else if(f.nx>.9){door(f,-2.6,.4);door(f,2.6,.4);vent(f,0,4.5,1.7,1);box(f,-.8,1.5);box(f,.7,1.5,.5,.8);for(const x of [-4,4])pipe(f,x,.4,6);}
    else if(f.nx>.3){ladder(f,0,.4,6.2);box(f,1.4,1.7);lamp(f,-1.4,4.7);}});
  bx(4.6,.1,17,DE,-.4,T1+.03,0);
  // bridge level, sloped front carried on up
  const bh=block(sym([[22.4,4.7],[18.9,8.35],[2,8.7]]),sym([[21,4.45],[17.7,7.8],[2.4,8.1]]),T1,TB,SU);
  bh.forEach(f=>{seam(f,.9,.3);if(f.nx<-.9){for(const x of [-5,5])door(f,x,.2);vent(f,-2.4,2,1.8,1.4);vent(f,2.4,2,1.8,1.4);for(const x of [-6.6,0,6.6])pipe(f,x,.2,3.7);ladder(f,7.3,.2,3.9);return;}
    if(f.nx>.3)panes(f,2.35,1.05,f.nx>.9?7:4);else{const k=f.nz>0?1:-1;panes(f,2.35,1.05,4,5.6,k*4.6+2.35*f.SH);door(f,k*.2,.2);vent(f,k*-3.4,2.1,1.6,1.2);box(f,k*-1.4,1.3);pipe(f,k*-5.6,.2,3.6);}
    if(f.nx>.3)for(const k of f.nx>.9?[-2.6,0,2.6]:[0])bx(.05,.75,.06,BL,k,2.35,.2,f,0,0,.5);});
  K.plate(sym([[21.3,4.6],[17.9,8.05],[2.2,8.35]]),TB-.02,TB+.14,DE);const RF=TB+.14;
  rail([[2.5,RF,8],[17.5,RF,7.75],[20.7,RF,4.4],[20.7,RF,-4.4],[17.5,RF,-7.75],[2.5,RF,-8],[2.5,RF,8]],.95);
  bx(1.8,.06,7.6,team,17.2,RF+.05,0);
  for(const s of SD){ // open wings let into the deckhouse roof edge, lookout gear
    bx(2.8,.14,1.5,DK,14.6,T1+1.05,s*8.75);bx(2.8,1,.08,SU,14.6,T1+1.6,s*9.45);for(const x of [13.2,16])bx(.08,1,1.3,SU,x,T1+1.6,s*8.8);cy(.09,.11,1,10,LG,15.4,T1+1.6,s*9.1);sp(.16,LG,15.4,T1+2.2,s*9.1);
    cy(.24,.24,.34,12,LG,18.4,RF+.95,s*5.6,root,0,PI/2);cy(.07,.09,.8,8,DK,18.4,RF+.45,s*5.6);dome(4.6,RF,s*6.2,1.15,.7);dome(13.8,RF,s*6.4,.42,.5);locker(10.6,RF,s*6.7,1.1,.7,.55);mush(8,s*6.9,RF);
    // decoy launchers, tubes covered
    const g=group(-.6,T1+.08,s*6.6);cy(.6,.75,.4,16,DK,0,.2,0,g);const q=group(0,.9,0,g);q.rotation.set(s*.6,0,0);bx(1.5,.9,1,LG,0,0,0,q);for(let i=0;i<4;i++)for(const k of SD)cy(.13,.13,.12,10,DK,-.5+i*.33,.48,k*.24,q);
    rail([[-2.5,T1+.06,s*8.6],[2,T1+.06,s*8.5]],.95);}
  // optical director on the bridge roof
  {cy(.45,.6,.9,16,LG,14.6,RF+.45,0);const r=group(14.6,RF+.9,0);r.name='radar_3';r.rotation.y=.3;bx(.7,.8,1.1,LG,0,.45,0,r);for(const s of SD)cy(.24,.24,.8,14,LG,.1,.5,s*.72,r,0,PI/2);cy(.2,.2,.1,14,GL,.52,.5,.72,r,0,PI/2);cy(.2,.2,.1,14,GL,.52,.5,-.72,r,0,PI/2);}
  // ---- enclosed pyramid mast with the big rotating radar in its radome
  const oc=(x,l,w,k)=>[[x+l,w-k],[x+l-k,w],[x-l+k,w],[x-l,w-k],[x-l,-w+k],[x-l+k,-w],[x+l-k,-w],[x+l,-w+k]];
  const MX=9, MT=33.6;
  block(oc(MX,3.9,3.7,1.3),oc(MX-.2,1.95,1.95,.75),RF-.05,MT,SU).forEach((f,i)=>{for(const y of [2.6,5.2,7.6])seam(f,y,.25);
    if(f.W>2.4){if(Math.abs(f.nz)>.9||f.nx>.9){vent(f,-.9,1.4,1.1,.8);door(f,.9,.1);bx(1.5,1.1,.14,DK,0,6.4,.02,f);bx(1.25,.85,.16,LG,0,6.4,.05,f);for(const x of [-.7,.7])box(f,x,3.7,.4,.5);}
      if(f.nx<-.9){door(f,0,.1);ladder(f,1.1,.1,9.2);for(const x of [-1,-.8])pipe(f,x,2.4,9.2);}
      if(Math.abs(f.nz)>.9){ladder(f,1.7,2,5);bx(.7,.5,.3,OW,0,8.2,.1,f);}}
    else{box(f,0,4.4,.6,.8);cy(.28,.28,.2,14,OW,0,7.7,.06,f,PI/2);}});
  K.plate(oc(MX-.2,2.75,2.75,1),MT-2.35,MT-2.2,DK);{const P=oc(MX-.2,2.65,2.65,1).map(([x,z])=>[x,MT-2.2,z]);rail([...P,P[0]],.95,1);}
  for(const s of SD)for(const x of [MX-1.6,MX+1.2]){wires([[[x,MT-2.3,s*2.6],[x,MT-3.6,s*2.1]]],MG,.05);cy(.16,.16,.5,10,OW,x,MT-1.9,s*2.45);}
  K.plate(oc(MX-.2,2.35,2.35,.85),MT-.02,MT+.16,DK);
  {const r=group(MX-.2,MT+.16,0);r.name='radar_1';cy(1.95,1.8,.35,28,LG,0,.17,0,r);cy(1.42,1.95,2.5,28,OW,0,1.6,0,r);sp(1.42,OW,0,2.82,0,r,1,.85,1);cy(1.97,1.97,.1,28,DK,0,.36,0,r);cy(.05,.05,.9,6,DK,0,4.3,0,r);}
  // tall pole mast right behind
  {const x=4,L=[],HL=[];block(oc(x,1.1,1,.4),oc(x,.6,.55,.22),RF-.05,33,SU).forEach(f=>{seam(f,3);seam(f,6);});rod([x,33,0],[x,40.8,0],.34,SU,root,16,.2);ring(.6,.75,DK,x,33.05,0);cy(.75,.7,.12,16,DK,x,33,0);
    [[34.4,4.2],[36.8,5],[39,3.1]].forEach(([y,w],n)=>{for(const s of SD){rod([x,y,0],[x,y+.12,s*w],.13,LG,root,8,.06);L.push([[x,y+1,0],[x,y+.1,s*w*.7],.03],[[x,y-.8,0],[x,y+.05,s*w*.5],.045]);for(const j of [.45,.7,.97]){const z=s*w*j;L.push([[x,y,z],[x,y+(j>.9?1.3:.7),z],.028]);if(j!=.7)cy(.09,.09,.32,8,OW,x,y+.55,z);else bx(.22,.28,.22,LG,x,y-.18,z);}
        if(n==0)for(let i=0;i<5;i++)HL.push([[x,y,s*(1.4+i*.6)],[x-1-i*.1,RF+.05,s*(4+i*.35)],.014]);}});
    for(let y=.4;y<15.8;y+=.36)L.push([[x-1.05+y*.045,RF+y,-.2],[x-1.05+y*.045,RF+y,.2],.02]);for(const s of SD)L.push([[x-1.05,RF,s*.2],[x-.35,RF+15.8,s*.2],.025]);wires(L,MG);wires(HL,DK);
    cy(.62,.5,.14,16,DK,x,40.8,0);cy(.5,.55,1.1,18,OW,x,41.4,0);sp(.5,OW,x,41.95,0,root,1,.6,1);rod([x,42.2,0],[x,44,0],.04,DK);cy(.09,.09,.18,8,LR,x,44,0);
    bx(1.3,.12,1,DK,x-1,30.4,0);const r=group(x-1.2,30.45,0);r.name='radar_2';r.rotation.y=.6;cy(.14,.18,.4,10,DK,0,.2,0,r);bx(.26,.4,2.6,LG,0,.55,0,r);bx(.06,.3,2.5,MG,.14,.55,0,r);}
  // ---- amidships gap: missile canisters, boats, davits
  block(sym([[-2.8,9.75],[-15.2,9.75]]),sym([[-2.8,9.4],[-15.2,9.4]]),13.5,TG,SU).forEach(f=>{if(Math.abs(f.nz)<.9)return;seam(f,2.5);for(const x of [-3.6,3.6])door(f,x,.3);for(const x of [-1.4,1])vent(f,x,1.5,1.4,.9);box(f,5.2,1.3);pipe(f,2.4,.3,2.6);});
  bx(12.6,.1,18.6,DE,-9,TG+.03,0);
  [[-5.4,1],[-10.6,-1]].forEach(([x,s],i)=>{const g=group(x,TG+.06,0);g.name='launcher_'+(i+1);for(const k of [-1.7,1.7])bx(2.7,.5,.3,DK,0,.25,k,g);wires([[[-1.1,.3,s*1.7],[-1.1,1.5,s*1.7],.07],[[1.1,.3,s*1.7],[1.1,1.5,s*1.7],.07],[[-1.1,1.3,s*1.7],[1.1,1.3,s*1.7],.06],[[-1.1,.3,-s*1.7],[1.1,1.3,s*1.7],.04],[[1.1,.3,-s*1.7],[-1.1,1.3,s*1.7],.04]],DK,.05,g);
    const t=group(0,1.05,0,g);t.rotation.x=-s*.2;for(const a of [-.6,.6])for(const b of [0,1.1]){bx(1,.98,5.8,LG,a,b,0,t);for(const k of [-2.86,-1.6,0,1.6,2.86])bx(1.1,1.07,.12,MG,a,b,k,t);bx(.8,.78,.08,DK,a,b,s*2.92,t);bx(.8,.78,.08,TUBE,a,b,-s*2.92,t);}});
  for(const s of SD){const x=-9;rhib(x,TG+.45,s*7.4,s>0?0:0);for(const k of [-1.7,1.7])bx(.18,.5,1.6,DK,x+k,TG+.3,s*7.4);
    for(const k of [-4,4]){bx(.5,3.2,.5,LG,x+k,TG+1.6,s*5.9);wires([[[x+k,TG+3.1,s*5.7],[x+k,TG+3.5,s*8.2],.13],[[x+k,TG+1.9,s*5.9],[x+k,TG+3.3,s*7.3],.07]],LG);}wires([[[x-4,TG+3.45,s*8.1],[x+4,TG+3.45,s*8.1],.09],[[x-2,TG+3.4,s*8.1],[x-2,TG+1.6,s*7.4],.02],[[x+2,TG+3.4,s*8.1],[x+2,TG+1.6,s*7.4],.02]],DK);
    rail([[-3,TG+.05,s*9.25],[-5,TG+.05,s*9.25]],1);rail([[-13,TG+.05,s*9.25],[-15,TG+.05,s*9.25]],1);locker(-13.8,TG+.05,s*6.6,1,.8,.6);
    stair([-6.2+2.9,TG+.05,s*4.9],[-3.3+.7,T1,s*4.9],.7,'x');}
  // ---- after deckhouse and hangar
  const ah=block(sym([[-15.2,9.75],[-46,9.6]]),sym([[-15.6,8.85],[-45.5,8.75]]),13.5,TH,SU);
  ah.forEach(f=>{if(Math.abs(f.nz)>.9){for(const y of [3,6.4])seam(f,y,.3);const k=f.nz>0?1:-1;for(const x of [-12.4,-4.2,4.4,12]){door(f,k*x,.3);lamp(f,k*x,2.7);}for(const x of [6.4,9,11.6])vent(f,k*x,4.8,2.1,1.7);for(const x of [-1.6,1])vent(f,k*x,4.7,1.5,1.1);for(const x of [-13.8,-8,2.6,13.6])pipe(f,k*x,.3,6.6);for(const x of [-10.6,-2.4,7])box(f,k*x,1.5);box(f,k*-6,1.2,.3,.7,LR);ladder(f,k*-9.4,.3,6.6);ladder(f,k*2,.3,6.6);}
    else if(f.nx>0){for(const x of [-6.6,6.6]){door(f,x,2.9);lamp(f,x,5.3);}for(const x of [-3.2,0,3.2])vent(f,x,4.9,2.2,1.5);for(const x of [-5,5])pipe(f,x,2.9,6.6);}
    else{bx(7.1,5.5,.16,DK,0,2.95,.02,f);bx(6.7,5.2,.14,LG,0,2.85,.08,f);for(let k=1;k<10;k++)bx(6.7,.05,.1,DK,0,.3+k*.52,.13,f);bx(7.2,.2,.45,SU,0,5.85,.14,f);
      for(const s of SD){door(f,s*4.7,.3);door(f,s*7.6,.3);vent(f,s*6.2,4.6,1.5,1.1);box(f,s*6.2,1.5,.5,.8);pipe(f,s*5.5,.3,6.4);ladder(f,s*8.4,.3,6.6,.18,.2);lamp(f,s*3,6.3);lamp(f,s*6.4,6.1);}
      bx(2.2,.6,.6,SU,5.7,3.2,.25,f);bx(1.9,.42,.1,GL,5.7,3.24,.56,f);bx(.9,.25,.3,DK,0,6.3,.16,f);}});
  bx(29.6,.1,17.3,DE,-30.5,TH+.03,0);
  for(const s of SD)rail([[-15.8,TH+.05,s*8.6],[-45.3,TH+.05,s*8.55]],.95);rail([[-45.3,TH+.05,8.55],[-45.3,TH+.05,-8.55]],.95);rail([[-15.8,TH+.05,8.6],[-15.8,TH+.05,-8.6]],.95);
  // funnel: one broad casing, louvred intakes in front, soot-black top
  const ch=(a,b,z,k)=>[[a,z-k],[a-k,z],[b+k,z],[b,z-k],[b,-z+k],[b+k,-z],[a-k,-z],[a,-z+k]];
  block(ch(-17,-30.6,5.6,.5),ch(-17.3,-30.3,5.35,.5),TH-.05,TH+2.6,SU).forEach(f=>{seam(f,2.4);if(f.W>8){const n=Math.abs(f.nz)>.9?5:3;for(let i=0;i<n;i++)vent(f,(i-(n-1)/2)*2.35,1.35,1.9,1.5);}});
  bx(12.6,.08,10.4,DE,-23.8,TH+2.62,0);rail([[-17.4,TH+2.6,5.2],[-30.2,TH+2.6,5.2],[-30.2,TH+2.6,-5.2],[-17.4,TH+2.6,-5.2],[-17.4,TH+2.6,5.2]],.95);
  {const y0=TH+2.6,y1=26.4,h=27.2,A=[-19.4,-29.4,4.1,.9],Bt=[-20.6,-28.6,3.3,.8],Lp=k=>A.map((v,i)=>lerp(v,Bt[i],k));
    block(ch(...A),ch(...Bt),y0-.1,y1,SU).forEach(f=>{seam(f,1.7);if(f.W>4){if(Math.abs(f.nz)>.9){for(const x of [-2.6,0,2.6])vent(f,x,1.4,1.6,1.1);ladder(f,3.7,.1,3.6,.18,.2);}else{vent(f,-1.2,1.4,1.5,1.1);ladder(f,1.2,.1,3.6);for(const x of [-2.4,2.2])pipe(f,x,.1,3.5);}}});
    const o=.09,q=Lp((y1-.85-y0)/(y1-y0));block(ch(q[0]+o,q[1]-o,q[2]+o,q[3]),ch(Bt[0]+o,Bt[1]-o,Bt[2]+o,Bt[3]),y1-.85,y1+.02,team);block(ch(...Bt),ch(-20.8,-28.4,3.15,.8),y1-.01,h,SOOT);
    for(const x of [-22.7,-26.2])for(const s of SD){rod([x,h-.1,s*1.45],[x-.5,h+.85,s*1.45],x<-24?.6:.78,SOOT,root,18);rod([x-.46,h+.72,s*1.45],[x-.5,h+.88,s*1.45],x<-24?.66:.84,BL,root,18);}for(const s of SD)rod([-24.5,h-.1,s*.3],[-24.9,h+1.2,s*.3],.22,SOOT,root,12);}
  // short after mast with a navigation radar and link aerials
  {const x=-32.6;block(oc(x,1.1,1.2,.4),oc(x,.6,.7,.25),TH-.05,27.6,SU).forEach(f=>{seam(f,3);if(f.nx<-.9)ladder(f,0,.2,7);});cy(1,.9,.14,16,DK,x,27.6,0);rail(oc(x,.95,.95,.3).concat([oc(x,.95,.95,.3)[0]]).map(([a,b])=>[a,27.66,b]),.9,1);rod([x,27.6,0],[x,32.6,0],.16,LG,root,10,.07);
    const L=[];for(const s of SD){rod([x,29.4,0],[x,29.5,s*2.4],.09,LG,root,8,.05);for(const j of [.5,.97])L.push([[x,29.4,s*2.4*j],[x,30.4,s*2.4*j],.028]);}wires(L,MG);const r=group(x-.6,27.7,0);r.name='radar_4';r.rotation.y=-.5;cy(.12,.15,.5,10,DK,0,.25,0,r);bx(.2,.24,1.9,OW,0,.6,0,r);sp(.32,OW,x,31,0);}
  // hangar roof gear: remote 20 mm guns, rafts, vents, domes
  bx(.9,.06,14.4,team,-44,TH+.11,0);
  SD.forEach((s,i)=>{const g=group(-41.8,TH+.08,s*7.3);g.name='turret_'+(i+2);g.rotation.y=-s*2.3;cy(.55,.7,.45,16,DK,0,.22,0,g);bx(.8,.7,.8,LG,-.1,.8,0,g);bx(.5,.4,.45,DK,-.15,1.3,.45,g);const b=group(.2,.95,0,g);b.name='barrel_'+(i+2);b.rotation.z=.08;bx(1,.35,.32,MG,0,0,0,b);cy(.05,.07,2,10,BL,1.4,0,0,b,0,-PI/2);bx(.5,.4,.3,LG,-.2,0,-.45,b);
    for(let k=0;k<6;k++)raft(-17.4-k*1.75,TH+.05,s*7.7);for(let k=0;k<4;k++)raft(-30.4-k*1.75,TH+.05,s*7.7);
    dome(-35.6,TH+.05,s*4.6,.95,.7);for(const [x,z] of [[-38.4,2.6],[-40.6,5.2],[-36,2]])mush(x,s*z,TH+.05);hatch(-41.8,s*3,TH+.05);locker(-38.6,TH+.05,s*5.8,1.3,.8,.7);
    whip(-44.8,TH+.05,s*8.1,8,-1.2,s*.5);whip(3,RF,s*7.6,7.5,-.8,s*.6);whip(-31.2,TH+.05,s*5.6,7,-.6,s*.4);reel(-34,TH+.05,s*2.2);});
  bx(7,.05,.12,OW,-39.5,TH+.11,0);
  // ---- flight deck
  const FY=dky(-58)+.08;{const e=x=>edge(x)-.15;K.plate([[-46,e(-46)],[-58,e(-58)],[-70.3,e(-70.3)],[-70.3,-e(-70.3)],[-58,-e(-58)],[-46,-e(-46)]],FY-.15,FY,PD);}
  const P=FY+.06, bar=(w,d,m,x,z,r=0)=>bx(w,.06,d,m,x,P-.01,z,root,r), FX=-58.4;
  ring(4.6,5.02,team,FX,P+.05,0);ring(3.5,3.62,OW,FX,P+.05,0);cy(1.1,1.1,.08,24,DK,FX,P,0);for(let i=0;i<5;i++)bar(.07,1.9,MG,FX-.8+i*.4,0);
  bar(23,.13,OW,-58,0);bar(.13,16.6,OW,-47.2,0);bar(.13,16.6,OW,-69.6,0);for(const s of SD){bar(22.4,.13,OW,-58.4,s*8.3);bar(13,.13,OW,-56,0,s*.62);bar(12,.13,OW,-52.6,s*1.5);}bar(.4,16.4,team,-69,0);
  for(let i=0;i<8;i++)for(let j=0;j<6;j++)tie(-48.8-i*2.7,P,(j-2.5)*2.8);
  for(const s of SD)for(let k=0;k<10;k++){const x=-47.6-k*2.3,z=s*(edge(x)-.05),L=[],y=FY-.05,o=z+s*1.3;for(const d of [-1.05,1.05])L.push([[x+d,y,z],[x+d,y+.28,o],.04]);L.push([[x-1.05,y+.28,o],[x+1.05,y+.28,o],.035]);for(let i=1;i<5;i++)L.push([[x-1.05,y+.06*i,z+s*.26*i],[x+1.05,y+.06*i,z+s*.26*i],.014]);for(let i=1;i<7;i++)L.push([[x-1.05+i*.3,y,z],[x-1.05+i*.3,y+.28,o],.014]);wires(L,DK);}
  for(let k=0;k<7;k++){const z=(k-3)*2.5,L=[],x=-70.5,y=FY-.1;for(const d of [-1.1,1.1])L.push([[x,y,z+d],[x-1.1,y+.25,z+d],.04]);for(let i=1;i<6;i++)L.push([[x-i*.22,y+i*.05,z-1.1],[x-i*.22,y+i*.05,z+1.1],i==5?.035:.014]);for(let i=1;i<7;i++)L.push([[x,y,z-1.1+i*.31],[x-1.1,y+.25,z-1.1+i*.31],.014]);wires(L,DK);}
  // NH90 frigate helicopter, real size: rotor 16.3 m, 16 m long
  {const g=group(FX+.3,FY,0);g.name='aircraft_1';
    loft([[5.35,.3,1,1.6],[5,.75,.75,2],[4.2,1.05,.6,2.5,3],[3.2,1.2,.55,3,3.6],[2.1,1.25,.52,3.15,4.4],[-2.4,1.25,.55,3.15,4.4],[-3.6,1.05,.95,3.1,3.6],[-5,.6,1.7,3],[-7,.42,2.05,2.9],[-9,.28,2.3,2.85]],HG,g);
    loft([[2.4,.45,3,3.35],[1.5,1,3,3.75,3.2],[-1.4,1.02,3,3.8,3.2],[-2.8,.75,2.95,3.6],[-4.2,.3,2.9,3.2]],HG,g,14);
    K.extrude([[-8.4,2.4],[-9.3,2.3],[-10.3,4.9],[-9.3,5]],.26,HG,0,g,.05);bx(.9,.09,2.3,HG,-9.1,2.75,1.15,g);
    for(const s of SD){bx(1.1,.7,.05,GL,3,2.35,s*1.225,g);bx(1.9,1.8,.05,MG,.7,1.75,s*1.255,g);bx(.7,.6,.06,GL,.7,2.25,s*1.27,g);bx(.5,.5,.05,GL,-1.4,2.25,s*1.255,g);
      cy(.26,.3,.35,12,BL,2.05,3.35,s*.62,g,0,PI/2);cy(.26,.32,.7,12,SOOT,-2.9,3.35,s*.85,g,0,PI/2-.12);loft([[-1.2,.2,.75,1.15],[-1.7,.42,.6,1.35],[-3.1,.42,.6,1.35],[-3.8,.2,.85,1.25]],HG,g,12).position.z=s*1.45;
      rod([-2.3,.9,s*1.5],[-2.3,.34,s*1.55],.1,DK,g);cy(.34,.34,.26,14,mats.rubber,-2.3,.34,s*1.6,g,PI/2);bx(1.4,.36,.05,team,-6.3,2.5,s*.49,g,s*.06);}
    loft([[4.75,.55,1.8,2.1],[4.2,.9,2.05,2.6],[3.4,1,2.4,3.02]],GL,g,12);rod([4,.8,0],[4,.3,0],.09,DK,g);for(const s of SD)cy(.24,.24,.14,12,mats.rubber,4,.24,s*.16,g,PI/2);cy(.62,.7,.28,18,LG,1.6,.5,0,g);sp(.24,BL,5.1,.95,0,g);bx(1.4,.05,.44,team,-6.1,2.96,0,g,0,0,.03);
    const r=group(-.1,3.75,0,g);r.name='rotor_1';r.rotation.y=.66;cy(.14,.2,.7,10,DK,0,.2,0,r);cy(.36,.4,.2,12,DK,0,.5,0,r);for(let i=0;i<4;i++){const b=group(0,.52,0,r);b.rotation.y=i*PI/2;bx(1,.1,.16,DK,.7,0,0,b);bx(6.9,.06,.52,TUBE,4.62,-.05,0,b,0,0,-.02);}
    const t=group(-9.75,4.6,-.3,g);t.name='rotor_2';for(let i=0;i<2;i++)bx(.2,3.2,.06,TUBE,0,0,-.1,t,0,0,i*PI/2+.4);cy(.12,.12,.35,8,DK,0,0,0,t,PI/2);}
  // transom: towed-array doors and mooring ports
  {const X=H.xs(11)-.02;bx(.18,2.2,2.6,DK,X,10.9,1.6);bx(.22,2,2.4,HU,X,10.9,1.6);bx(.18,1.6,1.7,DK,X,10.9,-2.2);bx(.22,1.4,1.5,HU,X,10.9,-2.2);for(const s of SD){bx(.2,1,1.3,DK,X,11.2,s*6);bx(.24,.7,1,BL,X,11.2,s*6);}bx(.16,.08,15.5,HU,H.xs(12.5)-.02,12.5,0);}
}});
