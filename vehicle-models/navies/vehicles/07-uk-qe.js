registerVehicle({ id:'uk-qe', nation:'United Kingdom', name:'Queen Elizabeth class', role:'Aircraft carrier with ski-jump and twin islands', naval:true, draft:11, build(K){
  // ---- compact local helpers ----
  const {THREE,root,add,cyl,extrude,plate,frustum,group,mats}=K, PI=Math.PI, T=mats.team;
  const SM=o=>Object.assign({flatShading:false},o), M=(c,o)=>K.M(c,SM(o)), paint=(c,o)=>K.paint(c,SM(o));
  const UB=new THREE.BoxGeometry(1,1,1), CC={}, V=a=>new THREE.Vector3(...a), lp=(a,b,f)=>a+(b-a)*f, cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  let sd=11; const R=(a=0,b=1)=>a+(b-a)*((sd=(sd*16807)%2147483647)/2147483647);
  const B=(w,h,d,m,x,y,z,p=root)=>{const o=add(UB,m,x,y,z,p);o.scale.set(w,h,d);return o;};
  const C=(rt,rb,h,s,m,x,y,z,p=root)=>add(CC[[rt,rb,h,s]]||(CC[[rt,rb,h,s]]=cyl(rt,rb,h,s)),m,x,y,z,p);
  const CX=(...a)=>{const o=C(...a);o.rotation.z=-PI/2;return o;}, CZ=(...a)=>{const o=C(...a);o.rotation.x=PI/2;return o;};
  const S=(r,m,x,y,z,p=root)=>add(CC['s'+r]||(CC['s'+r]=new THREE.SphereGeometry(r,18,12)),m,x,y,z,p);
  const ring=(r,w,m,x,y,z,p=root)=>{const k='r'+r+','+w,o=add(CC[k]||(CC[k]=new THREE.RingGeometry(r-w,r+w,48)),m,x,y,z,p);o.rotation.x=-PI/2;return o;};
  const beam=(a,b,t,m,p=root,h=t)=>{const A=V(a),D=V(b).sub(A),L=D.length(),o=B(L,h,t,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,p);
    o.rotation.order='YZX';o.rotation.y=-Math.atan2(D.z,D.x);o.rotation.z=Math.asin(cl(D.y/L,-1,1));return o;};
  const G=(n,x,y,z,p=root)=>{const g=group(x,y,z,p);g.name=n;return g;};
  const mir=f=>{f(1);f(-1);};
  // convex outline mirrored in z from [[x,halfwidth]...] listed stern -> bow
  const out=h=>h.map(p=>[p[0],p[1]]).concat(h.slice().reverse().map(p=>[p[0],-p[1]]));
  // smooth surface through a grid of points
  const surf=(g,mat,p=root,closed=false,flip=false)=>{const v=[],uv=[],ix=[],n=g[0].length;g.forEach(r=>r.forEach(q=>{v.push(...q);uv.push(q[0]+q[2]*.7,q[1]+q[2]*.7);}));
    for(let i=0;i<g.length-1;i++)for(let j=0;j<(closed?n:n-1);j++){const a=i*n+j,b=a+n,c=i*n+(j+1)%n,d=c+n;flip?ix.push(a,c,b,b,c,d):ix.push(a,b,c,b,d,c);}
    const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(v,3));o.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));o.setIndex(ix);o.computeVertexNormals();return add(o,mat,0,0,0,p);};
  // rounded body along x from [x, yc, halfwidth, halfheight]
  const body=(sec,mat,p=root,n=14,pw=2.5,z=0)=>surf(sec.map(([x,yc,w,h])=>{const r=[];for(let i=0;i<n;i++){const a=i/n*2*PI,c=Math.cos(a),s=Math.sin(a);r.push([x,yc+h*Math.sign(s)*Math.pow(Math.abs(s),2/pw),z+w*Math.sign(c)*Math.pow(Math.abs(c),2/pw)]);}return r;}),mat,p,true);
  // group standing on edge i of a sloped block: local +z points out of the wall
  const face=(bo,to,y0,y1,i,f,y,o=0)=>{const n=bo.length,k=(i+1)%n,at=(Y,F)=>{const q=(Y-y0)/(y1-y0),X=j=>[lp(bo[j][0],to[j][0],q),lp(bo[j][1],to[j][1],q)],a=X(i),b=X(k);return [lp(a[0],b[0],F),lp(a[1],b[1],F),b[0]-a[0],b[1]-a[1]];};
    const c=at(y,f),L=Math.hypot(c[2],c[3]);let nx=-c[3]/L,nz=c[2]/L;const cx=bo.reduce((s,q)=>s+q[0],0)/n,cz=bo.reduce((s,q)=>s+q[1],0)/n;if(nx*(c[0]-cx)+nz*(c[1]-cz)<0){nx=-nx;nz=-nz;}
    const u=at(y0,.5),w=at(y1,.5),ins=(u[0]-w[0])*nx+(u[1]-w[1])*nz,g=group(c[0]+nx*o,y,c[1]+nz*o);g.rotation.order='YXZ';g.rotation.y=Math.atan2(nx,nz);g.rotation.x=-Math.atan(ins/(y1-y0));g.userData.L=L;return g;};
  const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg',D:'abcdef',R:'abefg'};
  const digits=(s,h,m,g,th,dx=0,dy=0,dz=0)=>{const w=h*.56,k=h*.17;[...s].forEach((c,i)=>{const x=(i-(s.length-1)/2)*(w+h*.2);for(const q of SEG[c]){
    const a={a:[0,h/2-k/2],d:[0,-h/2+k/2],g:[0,0],b:[w/2-k/2,h/4],c:[w/2-k/2,-h/4],f:[-w/2+k/2,h/4],e:[-w/2+k/2,-h/4]}[q],H='adg'.includes(q),cut=c=='D'&&H?k*.7:0;
    B(H?w-cut:k,H?k:h/2-(c=='D'?k*.5:0),th,m,x+a[0]-cut/2+dx,a[1]*(c=='D'&&!H?.9:1)+dy,dz,g);}
    if(c=='R')B(k,h*.52,th,m,x+w*.14+dx,-h*.25+dy,dz,g).rotation.z=.45;});return g;};
  const number=(s,h,g,dk,li)=>{digits(s,h,dk,g,.08,h*.05,-h*.05,0);return digits(s,h,li,g,.12,0,0,.02);};
  const prop=(n,x,y,z,r,m,bl=5)=>{const g=G(n,x,y,z);CX(r*.1,r*.22,r*.8,12,m,-r*.1,0,0,g);for(let i=0;i<bl;i++){const h=group(0,0,0,g);h.rotation.x=i/bl*2*PI;B(r*.06,r*.8,r*.5,m,0,r*.56,0,h).rotation.y=.6;}return g;};
  // Merlin helicopter at true size (nose +x); fold=true sweeps the blades aft
  let rotorN=0;
  const merlin=(n,x,y,z,ry,c,fold)=>{const g=G(n,x,y,z);g.rotation.y=ry;
    body([[-4.9,2.6,.1,.1],[-4.4,2.55,.8,.8],[-3.4,2.3,1.15,1.12],[-1.5,2.05,1.3,1.25],[3,2.05,1.3,1.25],[5,2,1.2,1.15],[6.4,1.8,.95,.88],[7.3,1.65,.6,.55],[7.8,1.6,.08,.08]],c.body,g,16,3);
    body([[-3,2.9,.9,.6],[-5.5,3,.55,.5],[-8.5,3.2,.36,.36],[-10.8,3.35,.24,.3],[-11,3.35,.04,.05]],c.body,g,12);
    body([[-3.6,3.3,.1,.1],[-2.8,3.5,.7,.5],[-.5,3.75,.92,.68],[1.6,3.65,.88,.55],[2.7,3.4,.6,.3],[3.1,3.3,.1,.1]],c.body2,g,12,3);
    body([[4.3,2.55,1.1,.62],[5.6,2.38,1.03,.62],[6.5,2.05,.84,.52],[7,1.95,.5,.3],[7.1,1.9,.05,.05]],c.glass,g,14,3);
    B(1.6,.07,.1,c.body,5.7,2.98,0,g).rotation.z=-.35;
    mir(s=>{CX(.27,.27,1.1,10,c.dk,1.9,3.75,s*.72,g);CX(.2,.24,.7,10,c.dk,-2.9,3.6,s*.6,g);body([[-3.3,1.3,.05,.05],[-2.9,1.3,.36,.36],[-.8,1.3,.36,.4],[-.3,1.3,.05,.05]],c.body2,g,10,2.5,s*1.5);CZ(.32,.32,.22,12,mats.rubber,-2,.32,s*1.6,g);B(.1,.8,.1,c.dk,-2,.75,s*1.6,g);
      for(const i of [2.6,1.2,-.2])B(.6,.55,.06,c.glass,i,2.45,s*1.29,g);B(1.5,1.7,.05,c.body2,-.9+2.6*(s>0?0:1.6),2.05,s*1.31,g);B(1.4,.22,.05,T,-2.4,2.35,s*1.27,g);});
    extrude([[-9.9,3.3],[-11.5,5.6],[-12.3,5.6],[-11.2,3.2]],.22,c.body,0,g,.03);extrude([[-11.1,5],[-11.5,5.66],[-12.36,5.66],[-12.1,5]],.26,T,0,g,.03);
    B(.8,.1,2.6,c.body2,-10.6,3.4,-1.2,g);CZ(.28,.28,.3,12,mats.rubber,5.2,.28,0,g);B(.1,.7,.1,c.dk,5.2,.7,0,g);C(.12,.24,.7,10,c.dk,-.4,4.6,0,g);
    const r=G('rotor_'+(++rotorN),-.4,5,0,g);C(.38,.42,.22,12,c.dk,0,0,0,r);
    for(let i=0;i<5;i++){const b=group(0,0,0,r);b.rotation.y=fold?PI+(i-2)*.085:i*2*PI/5+.3;B(8.5,.06,.46,c.blade,4.9,.04+(fold?Math.abs(i-2)*.03:0),0,b);B(1,.1,.2,c.dk,.6,.02,0,b);}
    const t=G('rotor_'+(++rotorN),-11.8,5.2,.28,g);CZ(.16,.16,.3,8,c.dk,0,0,-.05,t);for(let i=0;i<4;i++){const b=group(0,0,.1,t);b.rotation.z=i*PI/2+.4;B(.2,1.8,.05,c.blade,0,.95,0,b);}
    return g;};
  // small rigid inflatable boat, 7.8 m, bow +x
  const rib=(x,y,z,ry,c,p=root)=>{const g=group(x,y,z,p);g.rotation.y=ry;body([[-3.6,.05,.75,.4],[1.5,.05,.75,.45],[3.2,.25,.4,.3],[3.8,.45,.05,.05]],c.hull,g,10);
    mir(s=>{CX(.27,.27,5,10,c.tube,-1.2,.42,s*.95,g);beam([1.2,.42,s*.95],[3.6,.62,s*.12],.46,c.tube,g);});B(.9,.95,.8,c.up,-.6,.95,0,g);B(.1,.5,.8,c.win,-.12,1.55,0,g);B(1.5,.4,.5,c.dk,-2,.75,0,g);beam([-3.1,.6,-.8],[-3.1,1.9,-.6],.08,c.up,g);beam([-3.1,.6,.8],[-3.1,1.9,.6],.08,c.up,g);B(.1,.1,1.3,c.up,-3.1,1.9,0,g);B(.5,.9,.45,c.dk,-3.75,.5,0,g);return g;};
  // liferaft canisters in a row along x
  const rafts=(n,x,y,z,m,c,st=1.7)=>{for(let i=0;i<n;i++){CX(.33,.33,1.25,12,m,x+i*st,y+.5,z);B(.9,.3,.6,c,x+i*st,y+.14,z);}};
  // random small deck fittings: lockers, mushroom vents, hatches
  const clutter=(n,x0,x1,z0,z1,y,ms)=>{for(let i=0;i<n;i++){const x=R(x0,x1),z=R(z0,z1),m=ms[i%ms.length],k=R();if(k<.4)B(R(.5,1.3),R(.35,.8),R(.4,.9),m,x,y+.2,z);else if(k<.7){C(.16,.18,.7,8,m,x,y+.3,z);C(.32,.32,.18,10,m,x,y+.68,z);}else{B(.95,.22,.95,m,x,y+.09,z);B(.7,.1,.7,m,x,y+.23,z);}}};
  const whip=(x,y,z,h,m)=>{C(.14,.18,.5,8,m,x,y+.25,z);C(.03,.07,h,6,m,x,y+.4+h/2,z);};
  // Phalanx close-in gun at true size
  const ciws=(n,x,y,z,ry,c)=>{const g=G('turret_'+n,x,y,z);g.rotation.y=ry;C(.95,1.1,.7,14,c.a,0,.35,0,g);B(1.5,.35,1.5,c.b,0,.85,0,g);mir(q=>B(.85,1.5,.2,c.b,-.05,1.6,q*.7,g));const b=G('barrel_'+n,0,1.9,0,g);b.rotation.z=.12;B(1.2,.8,1.05,c.b,0,0,0,b);C(.44,.5,1.35,14,c.w,-.1,1.05,0,b);S(.44,c.w,-.1,1.72,0,b);CZ(.36,.36,.9,12,c.a,.1,-.5,0,b);CX(.13,.15,1.9,10,c.k,1.45,-.1,0,b);CX(.2,.2,.12,10,c.k,1.5,-.1,0,b);return g;};
  // 30 mm mount
  const mg30=(n,x,y,z,ry,c)=>{const g=G('turret_'+n,x,y,z);g.rotation.y=ry;C(.7,.8,.5,12,c.a,0,.25,0,g);B(1.5,.9,.55,c.b,-.1,.95,.5,g);B(1.3,.7,.5,c.b,-.2,.9,-.5,g);B(.4,.45,.4,c.a,-.2,1.6,.5,g);const b=G('barrel_'+n,.1,1.15,0,g);b.rotation.z=.08;B(1.5,.35,.35,c.k,.1,0,0,b);CX(.045,.07,2.5,8,c.k,2,0,0,b);CX(.08,.08,.25,8,c.k,3.2,0,0,b);return g;};
  const satdome=(x,y,z,r,c)=>{C(r*.6,r*.7,.7,12,c.a,x,y+.3,z);S(r,c.w,x,y+.5+r*.9,z);};
  const D=11, GY=21.5, FD=29;
  const grey=paint(0x737d83),grey2=paint(0x616b71),lite=paint(0x8a9398),deck=paint(0x33393c),deck2=paint(0x3d4346),pad=paint(0x4e5456),red=paint(0x6a2a24),black=M(0x1d2022),soot=M(0x17191a),white=M(0xd8dad6),off=M(0xc2c5c0),yel=M(0xb09a48),win=M(0x16222b,{roughness:.3}),brz=M(0x8a6e40,{roughness:.6}),con=M(0x565d61),dome=M(0xb9bfc0),blade=M(0x2b2e30),rl=M(0x737c81),tyre=M(0x25292b),jet=paint(0x495156),jet2=paint(0x3f474c),canopy=M(0x2a2a22,{roughness:.25}),green=paint(0x4a5038),green2=paint(0x3d4330);
  const shell=paint(0xa4aeb2,{emissive:new THREE.Color(.046,.053,.057)});
  // many small bars as one mesh: [w,h,d,x,y,z]
  const bars=(l,m,pa=root)=>{const v=[],n=[],uv=[],U0=UB.toNonIndexed(),p=U0.attributes.position,q=U0.attributes.normal;for(const b of l)for(let i=0;i<p.count;i++){v.push(p.getX(i)*b[0]+b[3],p.getY(i)*b[1]+b[4],p.getZ(i)*b[2]+b[5]);n.push(q.getX(i),q.getY(i),q.getZ(i));uv.push(0,0);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return add(g,m,0,0,0,pa);};
  const rail=(pts,m,h=1.05,sp=1.6,t=.06)=>{const l=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.max(1,Math.round(L/sp));
    for(let k=0;k<=n;k++)l.push([t,h,t,lp(a[0],b[0],k/n),lp(a[1],b[1],k/n)+h/2,lp(a[2],b[2],k/n)]);for(const q of [.5,1])beam([a[0],a[1]+h*q,a[2]],[b[0],b[1]+h*q,b[2]],t*.8,m);}bars(l,m);};
  const gc={a:con,b:lite,w:dome,k:black};
  // ---- hull ----
  const kb=t=>t<.24?7.5*Math.pow(1-t/.24,1.6):0;
  const P=(t,y)=>{const a=cl((y-D)/(GY-D)),u=cl((y-kb(t))/(D-kb(t)));const xs=-137+cl(16-y,0,16)*.2,xb=y>D?127+10*a:127-(D-y)*.35;
    let w=y>D?19.6+1.7*a:19.6*(.45+.55*Math.sqrt(1-(1-u)*(1-u))),f=1;const p=y>D?1.9+a*.9:1.4+.5*u;
    if(t>.5)f=1-Math.pow((t-.5)/.5,p);if(t<.28)f*=1-Math.pow(1-t/.28,2)*(.24-.12*a);return [lp(xs,xb,t),Math.max(w*f,.25+1.6*a*a)];};
  const N=60,ts=[...Array(N+1)].map((_,i)=>i/N);
  const side=(ya,yb,n,m,o=0,t0=0,t1=1)=>mir(s=>surf([...Array(N+1)].map((_,i)=>{const t=lp(t0,t1,i/N);return [...Array(n+1)].map((_,j)=>{const y=lp(ya,yb,j/n),[x,z]=P(t,y);return [x,y,s*(z+o)];});}),m,root,false,s<0));
  surf(ts.map(t=>{const r=[],n=9,q=j=>{const y=lp(kb(t),D-.4,j/n);return [y,P(t,y)];};for(let j=n;j>=0;j--){const [y,[x,z]]=q(j);r.push([x,y,-z]);}for(let j=0;j<=n;j++){const [y,[x,z]]=q(j);r.push([x,y,z]);}return r;}),red);
  side(D-.4,D+1,1,black);side(D+1,GY,9,shell);
  surf([...Array(11)].map((_,j)=>{const y=lp(kb(0),GY,j/10),[x,z]=P(0,y);return [[x,y,z],[x,y,-z]];}),grey);
  const hz=(x,y)=>{let lo=0,hi=1;for(let i=0;i<20;i++){const m=(lo+hi)/2;P(m,y)[0]<x?lo=m:hi=m;}return P(lo,y)[1];};
  const wall=(s,x,y,o=.05)=>{const g=group(x,y,s*(hz(x,y)+o));g.rotation.order='YXZ';g.rotation.y=(s>0?0:PI)-s*Math.atan2(hz(x+2,y)-hz(x-2,y),4);g.rotation.x=Math.atan((hz(x,y+1)-hz(x,y-1))/2);return g;};
  body([[112,3.2,.2,.2],[116,3,1.9,2.4],[124,3,2.3,3],[130,3.4,1.6,2.2],[132.5,3.7,.1,.1]],red,root,16,2.2);
  // core between hull and flight deck
  frustum([[-136.8,-18],[-128,-20.4],[62,-21.2],[96,-16.8],[136,-2],[136.8,0],[122,8],[106,14],[88,18.4],[66,21.2],[-128,20.4],[-136.8,18]],
    [[-138.6,-24],[-131,-25.6],[64,-25.6],[96,-26.8],[139,-17],[140,-3],[129,9],[109.5,21.5],[90,29.5],[68,25.6],[-132,25.6],[-138.6,22]],GY-.6,27.7,shell);
  // side galleries with open bays between them
  const Zo=s=>s>0?36:32.4, bays={'1':[[-129,-109],[-97,-68],[-36,0],[32,45],[57,68]],'-1':[[-130,-109],[-97,-63],[-51,-15],[-3,33],[45,67]]};
  mir(s=>{const zo=Zo(s),bz=(a,za,zb)=>[[a[0],s*za],[a[1],s*za],[a[1],s*zb],[a[0],s*zb]];
    bays[s].forEach((a,i)=>{const e=i==4?[a[0],a[1]+.6]:a;frustum(bz(e,18,22.2),bz(e,18,zo-.8),19.8,24.2,shell);frustum(bz(e,18,zo-.8),bz(e,18,zo-.4),24.2,27.7,grey);
      for(let x=a[0]+3;x<a[1]-1.5;x+=4.6){const k=R(),z=s*(zo-.55);if(k<.35){B(2.2,1.3,.12,black,x,26,z);bars([0,1,2,3].map(q=>[2.2,.12,.26,x,25.5+q*.33,z]),grey2);}else if(k<.6)B(1,2,.14,lite,x,25.4,z);else if(k<.85)B(1.1,.8,.14,win,x,26.2,z);else B(1.8,.9,.4,con,x,25,z);}
      beam([a[0]+.3,24.3,s*(zo-.72)],[a[1]-.3,24.3,s*(zo-.72)],.16,grey2);
      const n=Math.floor((a[1]-a[0]-5)/1.9);for(let q=0;q<n;q++)if(q%7<5){CX(.36,.36,1.35,12,dome,a[0]+3+q*1.9,23.7,s*(zo-.72));}});
    for(let i=0;i<4;i++){const x0=bays[s][i][1],x1=bays[s][i+1][0];if(x1-x0>20)continue;const w=x1-x0,x=(x0+x1)/2;
      B(w,.35,9.5,grey2,x,21.5,s*25);rail([[x0+.2,21.7,s*29.4],[x1-.2,21.7,s*29.4]],rl,1.1,1.7);B(w,.4,.4,lite,x,27.3,s*(zo-1.2));
      B(w-1.5,4.2,.2,black,x,24.4,s*23.9);const g=rib(x,22.6,s*27.4,0,{hull:M(0x3b4144),tube:con,up:lite,win,dk:black});g.scale.setScalar(1.2);
      for(const e of [-2.4,2.4]){B(.35,.9,2.4,con,x+e,22,s*27.4);beam([x+e,27.4,s*27.4],[x+e,23.4,s*27.4],.07,black);beam([x+e,27.4,s*24],[x+e,27.4,s*(zo-1.2)],.3,lite);}B(1,2,.3,lite,x0+1.4,22.7,s*23.7);clutter(3,x0+1,x0+3.5,s>0?24.5:-26.5,s>0?26.5:-24.5,21.68,[con,lite]);}
    // shell detail
    for(const x of [-110,-82,-46,-12,24,58])B(.18,8.6,.14,grey2,0,0,0,wall(s,x,16));
    for(let x=-120;x<=92;x+=7)CZ(.3,.3,.14,12,win,0,0,0,wall(s,x,17.8));for(let x=-116;x<=80;x+=11)B(.9,.5,.16,black,0,0,0,wall(s,x,14.2));
    for(let x=-104;x<70;x+=26){const g=wall(s,x,15.8);B(2.6,3,.14,lite,0,0,0,g);B(2.4,2.8,.2,grey2,0,0,0,g);bars([0,1,2,3,4,5,6,7].map(q=>[.45,.08,.16,2,-2+q*.55,0]),lite,g);}
    for(const x of [-128,-121,101,109,117]){const g=wall(s,x,19-.9);B(3.4,1.7,.16,black,0,0,0,g);B(3.7,.16,.34,lite,0,-.95,0,g);}
    {const g=wall(s,112,14.6,0);B(3,2.6,.4,black,0,.4,0,g);B(.4,2.6,.5,con,0,-.2,.3,g);B(2.3,.5,.5,con,0,-1.5,.3,g);}
    [...'R08'].forEach((c,i)=>number(c,4.2,wall(s,84+s*(i-1)*3.4,16),black,white));
    for(let i=0;i<10;i++){B(.5,.2,.14,off,0,0,0,wall(s,120.5,12+i*.8));B(.5,.2,.14,off,0,0,0,wall(s,-131,12+i*.6));}
    beam([-50,3,s*17.2],[50,3,s*17.2],.25,red,root,1.8);beam([-84,5,s*7.5],[-116,3.9,s*8.5],1.1,con);beam([-113,4,s*8.5],[-113,8,s*10],.6,red);beam([-113,4,s*8.5],[-113,8,s*7],.6,red);prop(s>0?'propeller_1':'propeller_2',-117.5,3.8,s*8.5,3.4,brz);
    extrude([[-122,1],[-127.5,1],[-128,9.5],[-121,9.5]],.8,red,s*8.5,root,.15);});
  // stern: mooring deck openings, platform, number
  for(const z of [-12.5,0,12.5]){B(.5,3.2,8.4,black,-137,18.6,z);B(1.3,.25,9,lite,-137.4,16.9,z);rail([[-137.9,17,z-4.4],[-137.9,17,z+4.4]],rl,1.1,1.5,.08);C(.4,.5,.9,12,con,-137.4,17.4,z+2);}
  number('R08',2.6,(()=>{const g=group(-136.72,14.2,0);g.rotation.y=-PI/2;return g;})(),black,white);
  for(let z=-20;z<=20;z+=5)B(.8,3,.25,grey2,-138,25.6,z);B(.3,1.2,30,black,-138.4,25.2,-1);for(let z=-14;z<=13;z+=3)B(.4,1.3,.3,grey,-138.45,25.2,z);
  // ---- flight deck slab, cut for the aft lift ----
  const DO=[[-140,-24],[-133,-32.6],[68,-33],[96,-28],[140,-17],[140.6,-3],[130,10],[110,23],[90,31.5],[68,36.6],[-37.8,36.8],[-37.8,25.7],[-66.2,25.7],[-66.2,36.8],[-126,36.6],[-136,30],[-140,22]];
  plate(DO,27.6,FD,deck,root,0);
  const RX=84,RL=56.8,zc=-10,rw=14,rh=x=>6.4*Math.pow(cl((x-RX)/RL),1.65);
  // safety nets and catwalk all round
  DO.forEach((a,i)=>{const b=DO[(i+1)%DO.length];if([4,10,11,12].includes(i))return;const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(L/4.6)),nx=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L,sg=nx*(a[0])+nz*a[1]>0?1:-1;
    const q=(f,o,y)=>[lp(a[0],b[0],f)+nx*sg*o,y,lp(a[1],b[1],f)+nz*sg*o];for(let k=0;k<n;k++)beam(q((k+.5)/n,0,28.1),q((k+.5)/n,1.7,28.7),.12,rl);for(const [o,y] of [[.6,28.32],[1.15,28.5],[1.7,28.7]])beam(q(0,o,y),q(1,o,y),.08,rl);beam(q(0,.05,28.25),q(1,.05,28.25),.14,T,root,.42);beam(q(0,.08,28.88),q(1,.08,28.88),.16,lite);});
  // ---- ski-jump ----
  {const pr=[[RX,FD-.6],[140.7,FD-.6]];for(let i=16;i>=0;i--){const x=RX+RL*i/16;pr.push([x,FD+rh(x)+.06]);}extrude(pr,rw,grey,zc,root,0);
    const g=[];for(let i=0;i<=20;i++){const x=RX+RL*i/20,y=FD+rh(x)+.09;g.push([[x,y,zc+rw/2],[x,y,zc-rw/2]]);}surf(g,deck2);
    const st=(x0,x1,z,w,m,o=.13)=>{const r=[];for(let i=0;i<=16;i++){const x=lp(x0,x1,i/16),y=FD+rh(x)+o;r.push([[x,y,z+w/2],[x,y,z-w/2]]);}surf(r,m);};
    st(60,140.6,zc,.35,off);mir(s=>{st(40,140.6,zc+s*6.2,.22,off);st(88,140.6,zc+s*6.75,.4,T);for(let x=92;x<140;x+=4){const h=rh(x);if(h>.3)B(.18,h,.2,grey2,x,FD+h/2-.1,zc+s*7.02);}});B(.25,.35,14,lite,140.75,FD+6.3,zc);for(let i=0;i<6;i++)B(.2,6,.25,grey2,140.7,FD+3,zc-6+i*2.4);
    for(let i=0;i<8;i++){const x=R(88,110);st(x,x+R(14,28),zc+(i%2?1:-1)*R(1.5,2.6),.22,tyre,.11);}}
  // ---- deck markings, thin ----
  const mk=(w,d,m,x,z,r=0,u=.1)=>{const o=B(w,.08,d,m,x,FD+u,z);o.rotation.y=r;return o;};
  mk(66,17,pad,-93,-10,0,.0);mk(20,14,pad,-32,-10,0,.0);
  for(let i=0;i<16;i++){const L=R(16,50);mk(L,R(.18,.4),tyre,R(-120,60),zc+(i%2?1:-1)*R(1.4,3),R(-.01,.01),.01+.004*i);}
  mk(196,.35,off,-38,zc);mir(s=>mk(176,.22,off,-48,zc+s*6.2));for(let x=-134;x<66;x+=5)mk(3,.28,x%2?off:off,x,7.6);mk(200,.16,yel,-34,8.3);
  [-114,-88,-62,-32,-4,24].forEach((x,i)=>{ring(4.6,.13,off,x,FD+.17,zc);mk(.18,12.4,off,x,zc);digits(''+(i+1),2,off,(()=>{const g=group(x+4,FD+.06,zc+8.6);g.rotation.set(-PI/2,0,-PI/2);return g;})(),.1);});
  number('08',8,(()=>{const g=group(56,FD+.05,-1.5+0);g.rotation.x=-PI/2;return g;})(),black,off);
  mk(1.6,44,T,-137.6,-1);mk(.3,48,off,-135.8,-1);mk(28,.8,T,16,24.4);for(let x=74;x<126;x+=13)mk(9,.16,yel,x,12-(x-74)*.16,.16);
  for(let i=0;i<9;i++)mk(.16,13,off,-124+i*13,17.5,.35);for(let i=0;i<20;i++){const x=R(-134,66),z=R(-30,22);mk(R(.8,2),R(.8,2),i%3?deck2:pad,x,z,0,-.02+i*.0015);}
  // ---- lifts ----
  {const g=G('elevator_1',16,FD,30.2);B(28,.18,13,deck2,0,.02,0,g);for(const e of [-1,1]){B(28,.05,.3,yel,0,.13,e*6.3,g);B(.3,.05,13,yel,e*13.8,.13,0,g);}
    const h=G('elevator_2',-52,21.4,31.4);B(28,.9,11,deck2,0,0,0,h);for(const e of [-1,1]){B(28,.06,.3,yel,0,.47,e*5.2,h);B(.3,.06,10.6,yel,e*13.7,.47,0,h);}rail([[-13.8,.45,5.4],[13.8,.45,5.4]].map(p=>[p[0]-52,p[1]+21.4,p[2]+31.4]),rl,1.1,1.7);
    for(const x of [16,-52]){B(26,6.1,.6,black,x,24.6,25.5);B(27.4,.5,1,lite,x,27.4,25.6);for(const e of [-1,1]){B(.9,7.4,1.2,lite,x+e*13.4,24.2,25.8);beam([x+e*14,20.4,25.4],[x+e*14,20.4,36.6],.5,grey2);beam([x+e*13.4,28,26.3],[x+e*13.4,21,26.3],.2,black);}}
    B(27,.6,.6,grey2,16,27.3,35.6);for(let i=0;i<6;i++)beam([4+i*4.8,27.4,26],[4+i*4.8,27.4,36],.35,grey2);}
  // ---- islands ----
  const ob=(x0,x1,z,h,c)=>[[x0,z-h+c],[x0+c,z-h],[x1-c,z-h],[x1,z-h+c],[x1,z+h-c],[x1-c,z+h],[x0+c,z+h],[x0,z+h-c]];
  const Z=30.2, blk=(b,t,y0,y1,m=grey)=>{frustum(b,t,y0,y1,m);return (i,f,y,o=.03)=>face(b,t,y0,y1,i,f,y,o);};
  const deckrail=(p,y,m=grey2)=>{plate(p,y-.12,y+.12,m,root,0);const c=p.reduce((s,q)=>[s[0]+q[0]/p.length,s[1]+q[1]/p.length],[0,0]),e=p.map(q=>[q[0]+Math.sign(c[0]-q[0])*.15,y+.12,q[1]+Math.sign(c[1]-q[1])*.15]);rail([...e,e[0]],rl,1.05,1.8,.08);};
  const louv=(g,w,h)=>{B(w,h,.14,black,0,0,0,g);bars([...Array(Math.round(h/.3))].map((_,q)=>[w,.1,.3,0,-h/2+.15+q*.3,0]),grey2,g);}, door=g=>{B(1,2.1,.16,lite,0,0,0,g);B(.88,1.95,.22,grey2,0,0,0,g);};
  const panes=(F,i,y,st,m=win,h=1.15,k=.84)=>{const L=F(i,.5,y).userData.L,n=Math.max(1,Math.floor((L-.3)/st));for(let j=0;j<n;j++)B(st*k,h,.14,m,0,0,0,F(i,.5+(j-(n-1)/2)*st/L,y));};
  const island=(x0,x1)=>{const L=x1-x0,A=ob(x0,x1,Z,6,1.6),A2=ob(x0+.5,x1-.5,Z,5.7,1.5),b=ob(x0+1.2,x1-1,Z,5.1,1.5),b2=ob(x0+1.6,x1-1.4,Z,4.8,1.4);
    const F1=blk(A,A2,FD-.1,35.4),F2=blk(b,b2,35.4,40.4);deckrail(ob(x0+.1,x1-.1,Z,6.1,1.7),35.4);
    for(const i of [1,5]){const k=i==1?1:0;for(let j=0;j<5;j++){door(F1(i,(j+.6)/5.2,30.1));if(j%2)louv(F1(i,(j+.95)/5.2,32.8),2.3,1.3);else B(1.6,1,.4,con,0,0,0,F1(i,(j+.95)/5.2,30.2));}
      panes(F2,i,38.8,2.1,win,.75,.42);for(let j=0;j<3;j++)door(F2(i,(j+.7)/3.4,36.6));for(let j=0;j<4;j++)B(.9,.55,.16,win,0,0,0,F1(i,.12+j*.25,33.9));
      for(let j=0;j<4;j++)B(.09,5.8,.12,grey2,0,0,0,F1(i,.1+j*.27,32.2));const g=F1(i,.5,34.8);B(L-5,.09,.14,lite,0,0,0,g);B(L-5,.09,.14,lite,0,-.25,0,g);
      for(let j=0;j<15;j++)B(.55,.06,.18,lite,0,0,0,F1(i,.94,29.3+j*.42));for(let j=0;j<6;j++)B(.35,.3,.35,dome,0,0,.15,F1(i,.08+j*.165,35));}
    for(const i of [3,7]){door(F1(i,.3,30.1));louv(F1(i,.65,32.4),2.4,1.5);panes(F2,i,38.6,1.5,win,.8,.6);}
    rafts(5,x0+4,35.52,Z+5.5,dome,con);rafts(4,x1-10,35.52,Z+5.5,dome,con);return {F1,F2};};
  const stack=(x,y,h)=>{const a=ob(x-3.4,x+3.4,Z,3.1,.7),t=ob(x-3.2,x+2.2,Z,2.3,.6),F=blk(a,t,y,y+h);for(const i of [1,5]){louv(F(i,.35,y+h*.4),1.9,1.7);louv(F(i,.72,y+h*.4),1.3,1.7);}
    const sl=(q,o)=>a.map((p,i)=>[lp(p[0],t[i][0],q)+Math.sign(p[0]-x)*o,lp(p[1],t[i][1],q)+Math.sign(p[1]-Z)*o]);frustum(sl(.72,.07),sl(.85,.07),y+h*.72,y+h*.85,T);frustum(sl(.86,.06),sl(1.03,.06),y+h*.86,y+h*1.03,soot);
    mir(s=>{for(const e of [-1.5,.5])C(.7,.75,1.2,14,soot,x-.3+e,y+h+.7,Z+s*1.1);});C(.35,.35,1.5,10,con,x+1.4,y+h+.7,Z);};
  const mast=(x,y,h,r0)=>{C(r0*.35,r0,h,16,grey,x,y+h/2,Z);for(const [q,l] of [[.35,3.2],[.6,4],[.82,2.8]]){const Y=y+h*q;C(r0+.35,r0+.35,.14,16,grey2,x,Y-.6,Z);B(.22,.22,l*2,grey2,x,Y,Z);B(l,.18,.18,grey2,x,Y-.15,Z);mir(s=>{C(.07,.08,1.9,8,dome,x,Y+1,Z+s*l*.94);C(.17,.17,.9,8,dome,x,Y+.5,Z+s*l*.65);C(.06,.06,1.3,8,con,x+s*l*.46,Y+.55,Z);B(.5,.4,.4,con,x,Y-.1,Z+s*l*.4);});}
    bars([...Array(Math.floor(h/.5))].map((_,i)=>[.06,.06,.5,x-lp(r0,r0*.35,i*.5/h)-.04,y+.4+i*.5,Z]),lite);C(.04,.06,2.4,6,rl,x,y+h+1.2,Z);};
  { // forward island: ship's bridge and long-range radar
    island(39.5,66);const b=ob(54,66.8,Z,6.6,2),t=ob(54.4,66.3,Z,6.2,1.9),F=blk(b,t,40.4,43.8);plate(ob(39.8,54.2,Z,5.2,1.4),40.35,40.5,deck2,root,0);plate(ob(54.6,66,Z,5.9,1.8),43.8,43.92,deck2,root,0);
    for(const i of [1,2,3,4,5])panes(F,i,42.45,1.3);for(const i of [1,2,3,4,5]){const g=F(i,.5,43.25,.15);B(g.userData.L,.14,.45,lite,0,0,0,g);B(g.userData.L,.1,.14,grey2,0,-1.55,-.1,g);}
    const e=ob(54.6,66,Z,5.9,1.8).map(p=>[p[0],43.9,p[1]]);rail([...e,e[0]],rl,1,1.8,.08);B(5,.08,7,T,61.4,43.96,Z);clutter(9,62,65,Z-4,Z+4,43.92,[con,lite]);
    mir(s=>{satdome(56.6,43.9,Z+s*4.3,1.2,gc);const o=group(64.3,43.9,Z+s*4);C(.4,.5,.9,12,con,0,.45,0,o);B(.8,.8,1.1,lite,0,1.2,0,o);whip(58.6,43.9,Z+s*5.5,7,rl);});
    const c=ob(47.6,53.4,Z,2.9,.8),c2=ob(48,53,Z,2.4,.7),FC=blk(c,c2,40.4,45.2);deckrail(ob(47.6,53.4,Z,2.9,.8),45.2);for(const i of [1,5,7])door(FC(i,.5,41.5));
    const r=G('radar_1',50.5,45.3,Z);C(1,1.25,1.3,16,con,0,.65,0,r);B(1.5,.9,2.2,grey2,-.2,1.7,0,r);const a=group(.35,3.9,0,r);a.rotation.z=.17;B(.5,3.7,8.2,black,.1,0,0,a);B(.24,3.9,8.4,grey2,-.3,0,0,a);for(let i=0;i<16;i++)B(.1,3.6,.14,con,.4,0,-3.9+i*.52,a);for(let i=0;i<5;i++)B(.08,.1,8.1,con,.44,-1.5+i*.75,0,a);mir(s=>beam([-.7,1.9,s*.8],[-.35,3.2,s*2.8],.2,lite,r));B(.8,.6,3.4,grey2,-.75,.4,0,a);B(.3,.3,5,dome,-.1,2.1,0,a);
    stack(43.4,40.4,7.6);mast(56.2,43.8,11,.85);const n=G('radar_2',63.2,43.9,Z);C(.2,.3,1.6,10,con,0,.8,0,n);B(.25,.3,3,dome,0,1.7,0,n);}
  { // aft island: flying control and medium-range radar
    island(-31.5,-5);const b=ob(-20,-6.4,Z,5.2,1.4),t=ob(-19.6,-6.8,Z,4.9,1.3),F=blk(b,t,40.4,43.6);plate(ob(-31,-19.8,Z,4.8,1.4),40.35,40.5,deck2,root,0);panes(F,3,42.2,1.4);panes(F,5,42.2,1.8,win,.9,.6);
    // flying-control gallery hung out over the deck
    const g=[[-19,-2.6],[-17.6,-4.2],[-9,-4.2],[-7.6,-2.6],[-7.6,0],[-19,0]].map(p=>[p[0],Z-4.6+p[1]]),g2=g.map((p,i)=>[p[0],p[1]-(i==1||i==2?.5:0)]);const FG=blk(g,g2,40.2,43.4);for(const i of [0,1,2])panes(FG,i,42.1,1.25,win,1.5,.86);plate(g2,43.4,43.62,grey2,root,0);for(const x of [-17,-13.3,-9.6])beam([x,38,Z-5],[x,40.2,Z-7.6],.25,grey2);
    const e=ob(-19.4,-7,Z,4.7,1.2).map(p=>[p[0],43.6,p[1]]);rail([...e,e[0]],rl,1,1.8,.08);plate(ob(-19.6,-6.8,Z,4.8,1.3),43.6,43.68,deck2,root,0);B(4.5,.08,6,T,-10,43.72,Z);clutter(8,-18,-13,Z-3.6,Z+3.6,43.68,[con,lite]);mir(s=>{satdome(-8,43.7,Z+s*3.2,1.2,gc);whip(-18.6,43.7,Z+s*4,7,rl);});
    stack(-27.4,40.4,7.6);
    const m=ob(-18.6,-14.6,Z,1.9,.5),m2=ob(-17.8,-15.4,Z,1.1,.3),FM=blk(m,m2,43.6,51.5);deckrail(ob(-18.6,-14.6,Z,1.9,.5),51.5);B(.24,.24,7.6,grey2,-16.6,48.4,Z);mir(s=>{for(const l of [3.6,2.5])C(.07,.08,1.7,8,dome,-16.6,49.3,Z+s*l);});for(const i of [1,5])for(const y of [45.6,48,50])B(.8,.7,.2,i==1?lite:con,0,0,0,FM(i,.5,y));for(let i=0;i<15;i++)B(.06,.06,.55,lite,-18.6+i*.052,44+i*.5,Z);
    const r=G('radar_3',-16.6,51.6,Z);C(.55,.7,1,16,con,0,.5,0,r);const a=group(.1,2,0,r);a.rotation.z=.15;B(.7,2.2,3.9,lite,0,0,0,a);B(.12,1.9,3.6,con,.4,0,0,a);B(.5,1.2,2.4,grey2,-.5,-.1,0,a);C(.05,.05,2,6,rl,-.2,2.6,0,r);}
  // ---- guns on edge platforms ----
  const spon=(x,z,r=2.3)=>{const s=Math.sign(z);C(r,r*.55,3.2,16,grey,x,25.2,z);C(r+.1,r+.1,.2,16,deck2,x,26.9,z);B(3,2.6,4,grey,x,25.4,z-s*2.4);const e=[];for(let i=0;i<=8;i++){const a=(-.5+i/8)*PI*1.15;e.push([x+Math.sin(a)*r*.96,27,z+s*Math.cos(a)*r*.96]);}rail(e,rl,1,1.6,.08);};
  let tn=0;[[112.5,23.4,.5],[-134.5,-31.8,2.6],[-106,36,-1.7]].forEach(([x,z,r])=>{spon(x,z);ciws(++tn,x,27,z,r,gc);});
  [[72,-33.6,.9],[-103,-33.8,1.7],[73,36.2,-.9],[-57,-33.8,1.6]].forEach(([x,z,r])=>{spon(x,z,2);mg30(++tn,x,27,z,r,gc);});
  // ---- strike jets, true size (15.6 m by 10.7 m) ----
  const F=new THREE.Group();{const g=F;body([[-6.3,1.85,1.05,.42],[-5,1.85,1.45,.6],[-1,1.85,1.7,.72],[2,1.85,1.65,.76],[3.5,1.82,1.3,.74],[4.9,1.76,.78,.62],[6.4,1.6,.44,.38],[7.4,1.5,.14,.13],[7.75,1.47,.02,.02]],jet,g,14,2.7);
    body([[-5.4,2.3,.3,.12],[-2,2.55,.7,.32],[.8,2.72,.78,.42],[2.4,2.72,.66,.42],[3.2,2.5,.3,.2]],jet,g,12,2.4);body([[2.1,2.6,.25,.2],[2.8,2.68,.5,.48],[3.7,2.52,.52,.48],[4.8,2.15,.36,.3],[5.5,1.98,.04,.04]],canopy,g,12,2.2);
    const w=(a,y,h,m,s)=>plate(a.map(p=>[p[0],p[1]*s]),y,y+h,m,g,0);
    mir(s=>{w([[2.3,1.5],[-1,5.35],[-2.2,5.35],[-3.5,1.4]],1.95,.14,jet,s);w([[-4.2,1.1],[-6.4,3.35],[-7.4,3.35],[-7,1]],1.85,.11,jet,s);w([[-1.15,4.75],[-1.35,5.36],[-2.25,5.36],[-2.4,4.75]],1.93,.19,T,s);
      const t=group(-4.6,2.2,s*1.2,g);t.rotation.x=s*.38;extrude([[1.4,0],[-.7,2.45],[-1.9,2.45],[-1.5,0]],.11,jet,0,t,0);extrude([[-.35,2.05],[-.7,2.47],[-1.92,2.47],[-1.85,2.05]],.16,T,0,t,0);
      B(.5,.9,.45,black,2.75,1.85,s*1.3,g).rotation.y=-s*.35;CZ(.36,.36,.26,12,mats.rubber,-1.3,.36,s*1.7,g);B(.12,1,.12,white,-1.3,.9,s*1.6,g);});
    CX(.55,.72,1.1,14,con,-6.6,1.85,0,g);CZ(.27,.27,.22,12,mats.rubber,4.3,.27,0,g);B(.1,1,.1,white,4.3,.8,0,g);B(1.6,.04,1.1,jet2,.9,3.13,0,g);}
  let an=0;const put=(x,z,r,y=FD+.03)=>{const g=an?F.clone():F;g.name='aircraft_'+(++an);g.position.set(x,y,z);g.rotation.y=r;root.add(g);return g;};
  put(50,zc,0);[[75,25],[89,20.5],[103,13.5],[73,8.5],[88,5]].forEach(p=>put(p[0],p[1],.75));put(9,29.6,PI/2,FD+.13);put(23,29.6,PI/2,FD+.13);[-12,-25,-38].forEach(x=>put(x,-25.6,-1.15));[-78,-91,-104,-117].forEach(x=>put(x,x<-110?25.5:27,1.2));put(35,15.4,.12);
  const hc={body:paint(0x68737a),body2:paint(0x5a656c),glass:win,dk:black,blade};
  merlin('aircraft_'+(++an),-62,FD+.02,zc,0,hc);merlin('aircraft_'+(++an),-50.6,21.9,31.2,0,hc,true);merlin('aircraft_'+(++an),-93,FD+.02,8.6,.12,hc,true);merlin('aircraft_'+(++an),-73,FD+.02,12.4,.12,hc,true);
  { // twin-rotor transport helicopter
    const g=G('aircraft_'+(++an),-113,FD+.02,zc);body([[-7.6,2.6,.2,.3],[-7,2.3,1.35,1.1],[-5,2.1,1.6,1.3],[6,2.1,1.6,1.3],[7.4,1.95,1.25,1.1],[8.5,1.7,.6,.6],[8.8,1.65,.05,.05]],green,g,14,3.4);body([[6.1,2.65,1.4,.68],[7.3,2.45,1.15,.65],[8.1,2.1,.7,.45],[8.4,2,.05,.05]],win,g,14,3);
    body([[2.6,3.4,.2,.1],[3.8,3.8,.7,.55],[5.8,4,.7,.75],[6.8,3.6,.4,.4],[7.1,3.4,.1,.1]],green2,g,12,2.6);body([[-8.3,4.4,.2,.9],[-7.6,4.5,.5,1.45],[-5.6,4.3,.62,1.4],[-4,3.6,.6,.5],[-2,3.4,.2,.1]],green2,g,12,2.6);B(9,.35,.9,green2,-.8,3.5,0,g);
    mir(s=>{body([[-4.6,1.4,.1,.2],[-4,1.4,.45,.6],[3.6,1.4,.45,.6],[4.6,1.4,.1,.2]],green2,g,10,3,s*1.7);CX(.5,.55,1.9,14,con,-6,3.9,s*1.05,g);for(const x of [-4.4,3.2]){CZ(.4,.4,.35,12,mats.rubber,x,.4,s*1.7,g);B(.12,.7,.12,con,x,.8,s*1.6,g);}for(let i=0;i<5;i++)CZ(.22,.22,.08,12,win,4-i*2,2.55,s*1.6,g);B(1.2,.3,.06,T,-6.6,5,s*.55,g);});
    [[5.6,4.75,.2],[-6.6,5.95,.72]].forEach(([x,y,a])=>{C(.15,.22,.7,10,con,x,y+.1,0,g);const r=G('rotor_'+(++rotorN),x,y+.5,0,g);C(.35,.35,.25,12,con,0,0,0,r);for(let i=0;i<3;i++){const b=group(0,0,0,r);b.rotation.y=a+i*2*PI/3;B(8.6,.07,.6,blade,4.7,0,0,b);}});}
  // ---- deck vehicles and stores at true size ----
  const tug=(x,z,r,m)=>{const g=group(x,FD,z);g.rotation.y=r;B(3.4,.7,1.7,m,0,.75,0,g);B(.9,.8,1.4,win,-.7,1.45,0,g);B(1.1,.12,1.6,m,-.7,1.9,0,g);mir(s=>{for(const e of [-1.05,1.05])CZ(.36,.36,.25,12,mats.rubber,e,.36,s*.8,g);});return g;};
  [[63,14.5,.3],[-40,14,1.2],[33,24.8,.1],[-68,21,.8],[20,19.5,.2],[108,5,.7]].forEach(([x,z,r],i)=>tug(x,z,r,i%2?yel:grey2));
  {const g=group(36,FD,29.5);g.rotation.y=1.45;B(7,1.1,2.6,yel,0,1.2,0,g);mir(s=>{for(const e of [-2.4,2.4])CZ(.6,.6,.5,14,mats.rubber,e,.6,s*1.2,g);});B(1.6,1.4,1.3,win,-1.6,2.4,-.5,g);beam([-2.6,2.2,.4],[5.4,3.6,.4],.5,yel,g);beam([5.3,3.6,.4],[5.3,1.6,.4],.08,black,g);}
  mir(s=>{const x0=s>0?-3.6:-36.6;for(let i=0;i<4;i++){const x=x0+(s>0?1.2:0)+(i%2)*1.6,z=26+i*2.2;B(1.3,.8,1.8,i%2?con:grey2,x,FD+.45,z);}});
  for(let i=0;i<7;i++){const x=44+i*2.9,z=22.6;B(2.2,.25,1,con,x,FD+.45,z);mir(s=>CX(.17,.17,2,10,i%2?lite:dome,x,FD+.72,z+s*.25));for(const e of [-.7,.7])CZ(.2,.2,1.1,10,mats.rubber,x+e,FD+.2,z);}
  for(let i=0;i<5;i++){B(1.8,.9,1,i%2?grey2:con,-29+i*3.2,FD+.5,22.8);}
  // aerials on outriggers, landing-aid lights, ensign and jack staffs
  for(const [x,z] of [[-20,-34],[8,-34],[38,-34],[-84,-34]]){beam([x,27.8,-32.4],[x,28,z-1],.22,rl);C(.05,.09,9,8,rl,x,32,z-.8);}
  mir(s=>{const z=s*22;C(.25,.3,1.4,10,con,-138.6,FD+.6,z);B(.4,.6,.9,lite,-138.6,FD+1.5,z);});B(1.8,2.2,1.6,grey2,-74,FD+.2,-32.4);C(.4,.4,.5,12,win,-74,FD+1.5,-32.4);C(.05,.09,4,8,rl,-139.4,FD+2,2);
}});
