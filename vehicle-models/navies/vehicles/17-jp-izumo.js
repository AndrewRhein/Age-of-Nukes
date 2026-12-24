registerVehicle({ id:'jp-izumo', nation:'Japan', name:'Izumo-type Carrier', role:'Helicopter carrier with jump jets', naval:true, draft:7.5, build(K){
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
  const D=7.5, GY=22, FD=23.5;
  const grey=paint(0x69737a),grey2=paint(0x616b71),lite=paint(0x8a9398),deck=paint(0x373c3e),deck2=paint(0x3d4346),pad=paint(0x4e5456),red=paint(0x6a2a24),black=M(0x1d2022),soot=M(0x17191a),white=M(0xd8dad6),off=M(0xc2c5c0),yel=M(0xb09a48),win=M(0x16222b,{roughness:.3}),brz=M(0x8a6e40,{roughness:.6}),con=M(0x565d61),dome=M(0xb9bfc0),blade=M(0x2b2e30),rl=M(0x737c81),tyre=M(0x24282a),jet=paint(0x495156),jet2=paint(0x3f474c),canopy=M(0x2a2a22,{roughness:.25}),green=paint(0x4a5038),green2=paint(0x3d4330);
  const shell=paint(0x88939a,{emissive:new THREE.Color(.03,.036,.04)});
  // many small bars as one mesh: [w,h,d,x,y,z]
  const bars=(l,m,pa=root)=>{const v=[],n=[],uv=[],U0=UB.toNonIndexed(),p=U0.attributes.position,q=U0.attributes.normal;for(const b of l)for(let i=0;i<p.count;i++){v.push(p.getX(i)*b[0]+b[3],p.getY(i)*b[1]+b[4],p.getZ(i)*b[2]+b[5]);n.push(q.getX(i),q.getY(i),q.getZ(i));uv.push(0,0);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return add(g,m,0,0,0,pa);};
  const rail=(pts,m,h=1.05,sp=1.6,t=.06)=>{const l=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.max(1,Math.round(L/sp));
    for(let k=0;k<=n;k++)l.push([t,h,t,lp(a[0],b[0],k/n),lp(a[1],b[1],k/n)+h/2,lp(a[2],b[2],k/n)]);for(const q of [.5,1])beam([a[0],a[1]+h*q,a[2]],[b[0],b[1]+h*q,b[2]],t*.8,m);}bars(l,m);};
  const gc={a:con,b:lite,w:dome,k:black};
  const ob=(x0,x1,z,h,c)=>[[x0,z-h+c],[x0+c,z-h],[x1-c,z-h],[x1,z-h+c],[x1,z+h-c],[x1-c,z+h],[x0+c,z+h],[x0,z+h-c]];
  const Z=13.6, blk=(b,t,y0,y1,m=grey)=>{frustum(b,t,y0,y1,m);return (i,f,y,o=.03)=>face(b,t,y0,y1,i,f,y,o);};
  const deckrail=(p,y,m=grey2)=>{plate(p,y-.12,y+.12,m,root,0);const c=p.reduce((s,q)=>[s[0]+q[0]/p.length,s[1]+q[1]/p.length],[0,0]),e=p.map(q=>[q[0]+Math.sign(c[0]-q[0])*.15,y+.12,q[1]+Math.sign(c[1]-q[1])*.15]);rail([...e,e[0]],rl,1.05,1.8,.08);};
  const louv=(g,w,h)=>{B(w,h,.14,black,0,0,0,g);bars([...Array(Math.round(h/.3))].map((_,q)=>[w,.1,.3,0,-h/2+.15+q*.3,0]),grey2,g);}, door=g=>{B(1,2.1,.16,lite,0,0,0,g);B(.88,1.95,.22,grey2,0,0,0,g);};
  const panes=(F,i,y,st,m=win,h=1.15,k=.84)=>{const L=F(i,.5,y).userData.L,n=Math.max(1,Math.floor((L-.3)/st));for(let j=0;j<n;j++)B(st*k,h,.14,m,0,0,0,F(i,.5+(j-(n-1)/2)*st/L,y));};
  const stack=(x,y,h)=>{const a=ob(x-3.4,x+3.4,Z,3.1,.7),t=ob(x-3.2,x+2.2,Z,2.3,.6),F=blk(a,t,y,y+h);for(const i of [1,5]){louv(F(i,.35,y+h*.4),1.9,1.7);louv(F(i,.72,y+h*.4),1.3,1.7);}
    const sl=(q,o)=>a.map((p,i)=>[lp(p[0],t[i][0],q)+Math.sign(p[0]-x)*o,lp(p[1],t[i][1],q)+Math.sign(p[1]-Z)*o]);frustum(sl(.72,.07),sl(.85,.07),y+h*.72,y+h*.85,T);frustum(sl(.86,.06),sl(1.03,.06),y+h*.86,y+h*1.03,soot);
    mir(s=>{for(const e of [-1.5,.5])C(.7,.75,1.2,14,soot,x-.3+e,y+h+.7,Z+s*1.1);});C(.35,.35,1.5,10,con,x+1.4,y+h+.7,Z);};
  const mast=(x,y,h,r0)=>{C(r0*.35,r0,h,16,grey,x,y+h/2,Z);for(const [q,l] of [[.35,3.2],[.6,4],[.82,2.8]]){const Y=y+h*q;C(r0+.35,r0+.35,.14,16,grey2,x,Y-.6,Z);B(.22,.22,l*2,grey2,x,Y,Z);B(l,.18,.18,grey2,x,Y-.15,Z);mir(s=>{C(.07,.08,1.9,8,dome,x,Y+1,Z+s*l*.94);C(.17,.17,.9,8,dome,x,Y+.5,Z+s*l*.65);C(.06,.06,1.3,8,con,x+s*l*.46,Y+.55,Z);B(.5,.4,.4,con,x,Y-.1,Z+s*l*.4);});}
    bars([...Array(Math.floor(h/.5))].map((_,i)=>[.06,.06,.5,x-lp(r0,r0*.35,i*.5/h)-.04,y+.4+i*.5,Z]),lite);C(.04,.06,2.4,6,rl,x,y+h+1.2,Z);};
  const F=new THREE.Group();{const g=F;body([[-6.3,1.85,1.05,.42],[-5,1.85,1.45,.6],[-1,1.85,1.7,.72],[2,1.85,1.65,.76],[3.5,1.82,1.3,.74],[4.9,1.76,.78,.62],[6.4,1.6,.44,.38],[7.4,1.5,.14,.13],[7.75,1.47,.02,.02]],jet,g,14,2.7);
    body([[-5.4,2.3,.3,.12],[-2,2.55,.7,.32],[.8,2.72,.78,.42],[2.4,2.72,.66,.42],[3.2,2.5,.3,.2]],jet,g,12,2.4);body([[2.1,2.6,.25,.2],[2.8,2.68,.5,.48],[3.7,2.52,.52,.48],[4.8,2.15,.36,.3],[5.5,1.98,.04,.04]],canopy,g,12,2.2);
    const w=(a,y,h,m,s)=>plate(a.map(p=>[p[0],p[1]*s]),y,y+h,m,g,0);
    mir(s=>{w([[2.3,1.5],[-1,5.35],[-2.2,5.35],[-3.5,1.4]],1.95,.14,jet,s);w([[-4.2,1.1],[-6.4,3.35],[-7.4,3.35],[-7,1]],1.85,.11,jet,s);w([[-1.15,4.75],[-1.35,5.36],[-2.25,5.36],[-2.4,4.75]],1.93,.19,T,s);
      const t=group(-4.6,2.2,s*1.2,g);t.rotation.x=s*.38;extrude([[1.4,0],[-.7,2.45],[-1.9,2.45],[-1.5,0]],.11,jet,0,t,0);extrude([[-.35,2.05],[-.7,2.47],[-1.92,2.47],[-1.85,2.05]],.16,T,0,t,0);
      B(.5,.9,.45,black,2.75,1.85,s*1.3,g).rotation.y=-s*.35;CZ(.36,.36,.26,12,mats.rubber,-1.3,.36,s*1.7,g);B(.12,1,.12,white,-1.3,.9,s*1.6,g);});
    CX(.55,.72,1.1,14,con,-6.6,1.85,0,g);CZ(.27,.27,.22,12,mats.rubber,4.3,.27,0,g);B(.1,1,.1,white,4.3,.8,0,g);B(1.6,.04,1.1,jet2,.9,3.13,0,g);}
  let an=0;const put=(x,z,r,y=FD+.03)=>{const g=an?F.clone():F;g.name='aircraft_'+(++an);g.position.set(x,y,z);g.rotation.y=r;root.add(g);return g;};
  // SH-60K at true size (nose +x)
  const seahawk=(x,y,z,ry,c,fold)=>{const g=G('aircraft_'+(++an),x,y,z);g.rotation.y=ry;
    body([[-3.2,1.95,.12,.2],[-2.7,1.9,.75,.75],[-1,1.75,1.08,.95],[3.6,1.75,1.1,.95],[4.8,1.7,.98,.88],[5.8,1.5,.72,.62],[6.5,1.35,.4,.35],[6.7,1.3,.05,.05]],c.body,g,14,3);
    body([[-2,2.25,.7,.6],[-4.5,2.3,.46,.46],[-7.4,2.35,.26,.32],[-8.3,2.35,.12,.2]],c.body,g,12);
    body([[-3.6,2.7,.1,.1],[-2.6,2.95,.75,.35],[-.4,3.15,.98,.5],[1.8,3.05,.92,.42],[2.7,2.8,.5,.2],[3,2.7,.1,.1]],c.body2,g,12,3);
    body([[3.4,2.2,1,.5],[4.6,2.1,.94,.5],[5.4,1.85,.72,.4],[5.8,1.7,.4,.22],[5.9,1.65,.05,.05]],c.glass,g,14,3);
    mir(s=>{CX(.26,.26,1.6,10,c.dk,-.2,3.1,s*.75,g);B(1.5,1.35,.05,c.body2,.8,1.75,s*1.1,g);B(.6,.5,.07,c.glass,.8,2.15,s*1.11,g);B(1.5,.22,.05,T,-2,2.1,s*.98,g);beam([1.6,1.1,s*1],[1.8,.4,s*1.35],.14,c.dk,g);CZ(.34,.34,.24,12,mats.rubber,1.8,.34,s*1.38,g);B(1.3,.16,.7,c.body2,.1,1.35,s*1.4,g);});
    CZ(.22,.22,.24,10,mats.rubber,-4.3,.22,0,g);B(.1,1.6,.1,c.dk,-4.3,1.1,0,g);C(.62,.62,.2,14,c.dk,3.4,.74,0,g);
    extrude([[-7.1,2.2],[-8.9,4.5],[-9.6,4.5],[-8.5,2.1]],.2,c.body,0,g,.03);extrude([[-8.45,3.9],[-8.93,4.54],[-9.64,4.54],[-9.4,3.9]],.24,T,0,g,.03);B(.7,.08,3.6,c.body2,-8.1,2.35,0,g);
    C(.12,.22,.5,10,c.dk,.2,3.75,0,g);const r=G('rotor_'+(++rotorN),.2,4.05,0,g);C(.32,.36,.2,12,c.dk,0,0,0,r);
    for(let i=0;i<4;i++){const b=group(0,0,0,r);b.rotation.y=fold?PI+(i-1.5)*.1:i*PI/2+.45;B(7.4,.06,.46,c.blade,4.4,.03+(fold?Math.abs(i-1.5)*.03:0),0,b);B(.9,.09,.18,c.dk,.55,.01,0,b);}
    const t=G('rotor_'+(++rotorN),-9.2,4.25,.22,g);for(let i=0;i<2;i++)B(.18,3.2,.05,c.blade,0,0,.06,t).rotation.z=i*PI/2+.5;CZ(.13,.13,.25,8,c.dk,0,0,0,t);return g;};
  // SeaRAM: 11-cell box launcher on a Phalanx mount
  const searam=(n,x,y,z,ry)=>{const c=gc,g=G('turret_'+n,x,y,z);g.rotation.y=ry;C(.95,1.1,.7,14,c.a,0,.35,0,g);B(1.5,.35,1.5,c.b,0,.85,0,g);mir(q=>B(.85,1.4,.18,c.b,-.05,1.6,q*.72,g));const b=G('barrel_'+n,0,2,0,g);b.rotation.z=.12;B(2.7,.95,1.2,c.b,.35,0,0,b);B(.06,.85,1.1,con,1.72,0,0,b);for(let i=0;i<11;i++){const r=i<4?0:i<7?1:2,k=r==1?3:4,j=r==0?i:r==1?i-4:i-7;CX(.11,.11,.08,10,grey2,1.75,.28-r*.28,(j-(k-1)/2)*.27,b);}C(.42,.48,1,14,c.w,-.35,.9,0,b);S(.42,c.w,-.35,1.4,0,b);return g;};
  // ================= HULL =================
  const kb=t=>t<.24?6.4*Math.pow(1-t/.24,1.6):0, xE=y=>y>D?111+10*cl((y-D)/(GY-D)):111-(D-y)*.35, xT=y=>-121+cl(12-y,0,12)*.25;
  const P=(t,y)=>{const a=cl((y-D)/(GY-D)),u=cl((y-kb(t))/(D-kb(t)));
    let w=y>D?16.2+2.5*Math.sqrt(a):16.2*(.45+.55*Math.sqrt(1-(1-u)*(1-u))),f=1;const p=y>D?1.9+a*1.7:1.4+.5*u;
    if(t>.5)f=1-Math.pow((t-.5)/.5,p);if(t<.28)f*=1-Math.pow(1-t/.28,2)*(.22-.16*a);return [lp(xT(y),xE(y),t),Math.max(w*f,.25+1.6*a*a)];};
  const N=60,ts=[...Array(N+1)].map((_,i)=>i/N);
  const side=(ya,yb,n,m,o=0)=>mir(s=>surf(ts.map(t=>[...Array(n+1)].map((_,j)=>{const y=lp(ya,yb,j/n),[x,z]=P(t,y);return [x,y,s*(z+o)];})),m,root,false,s<0));
  surf(ts.map(t=>{const r=[],n=9,q=j=>{const y=lp(kb(t),D-.4,j/n);return [y,P(t,y)];};for(let j=n;j>=0;j--){const [y,[x,z]]=q(j);r.push([x,y,-z]);}for(let j=0;j<=n;j++){const [y,[x,z]]=q(j);r.push([x,y,z]);}return r;}),red);
  const Y0=15,Y1=20;
  side(D-.4,D+.8,1,black);side(D+.8,Y0,6,shell);
  surf([...Array(11)].map((_,j)=>{const y=lp(kb(0),GY,j/10),[x,z]=P(0,y);return [[x,y,z],[x,y,-z]];}),grey);
  const hz=(x,y)=>P(cl((x-xT(y))/(xE(y)-xT(y))),y)[1];
  const wall=(s,x,y,o=.05)=>{const g=group(x,y,s*(hz(x,y)+o));g.rotation.order='YXZ';g.rotation.y=(s>0?0:PI)-s*Math.atan2(hz(x+2,y)-hz(x-2,y),4);g.rotation.x=Math.atan((hz(x,y+1)-hz(x,y-1))/2);return g;};
  // real openings in the upper side: hangar lift bay, boat bays, raft and mooring bays
  const LX=[-58.5,-42.5], bay={'1':[[-104,-90,'m'],[-80,-68,'r'],[LX[0],LX[1],'L'],[-30,-16,'r'],[0,25,'b'],[50,64,'r']],'-1':[[-104,-90,'m'],[-74,-60,'r'],[-42,-28,'r'],[-8,10,'b'],[32,46,'r'],[60,72,'r']]};
  mir(s=>{const seg=(xa,xb,ya,yb,n)=>surf([...Array(n+1)].map((_,i)=>[0,1,2,3].map(j=>{const y=lp(ya,yb,j/3),e=xb===null?xE(y):xb,k=i/n,x=lp(xa,e,xb===null?Math.sin(k*PI/2):k);return [x,y,s*hz(x,y)];})),shell,root,false,s<0);
    const l=bay[s];let p=-121;for(const [a,b] of l){seg(p,a,Y0,Y1,5);p=b;}seg(p,null,Y0,Y1,26);
    if(s>0){seg(-121,LX[0],Y1,GY,14);seg(LX[1],null,Y1,GY,40);}else seg(-121,null,Y1,GY,54);
    for(const [a,b,k] of l){const L=b-a,m=(a+b)/2,h=k=='L'?GY-Y0:Y1-Y0,dp=k=='L'?11:k=='b'?5.5:3.4,zo=Math.min(hz(a,Y0),hz(b,Y0)),zi=zo-dp,yc=Y0+h/2;
      const slab=y=>[[a,s*zi],[b,s*zi],[b,s*(hz(b,Y0)-.05)],[a,s*(hz(a,Y0)-.05)]];plate(slab(),Y0-.22,Y0-.02,con,root,0);B(L,h,.2,k=='L'?grey2:grey,m,yc,s*zi);if(k!='L')plate(slab(),Y1,Y1+.2,grey2,root,0);for(const e of [a+.08,b-.08]){const zz=hz(e,Y0)-.05;B(.16,h,zz-zi,grey,e,yc,s*(zi+zz)/2);}
      // frame lip
      for(const e of [a-.12,b+.12])B(.25,h+.4,.35,lite,e,yc,s*(hz(e,yc)));beam([a,Y0-.1,s*hz(a,Y0)],[b,Y0-.1,s*hz(b,Y0)],.35,lite,root,.25);if(k!='L')beam([a,Y1+.1,s*hz(a,Y1)],[b,Y1+.1,s*hz(b,Y1)],.35,lite,root,.25);
      if(k!='L')rail([[a+.2,Y0,s*(hz(a,Y0)-.25)],[b-.2,Y0,s*(hz(b,Y0)-.25)]],rl,1.05,1.6,.07);
      if(k=='r'){const n=Math.floor((L-2)/1.75);for(let q=0;q<n;q++){CX(.42,.42,1.4,12,dome,a+1.6+q*1.75,Y0+.95,s*(zo-1.3));B(.9,.6,.7,con,a+1.6+q*1.75,Y0+.3,s*(zo-1.3));}B(1,2,.12,lite,m,Y0+1.1,s*(zi+.12));beam([a,Y1-.6,s*(zi+.4)],[b,Y1-.6,s*(zi+.4)],.25,grey2);}
      if(k=='m'){for(const e of [a+3,b-3]){CZ(.6,.6,1.3,14,con,e,Y0+.9,s*(zo-1.8));mir(q=>CZ(.95,.95,.14,14,grey2,e,Y0+.9,s*(zo-1.8)+q*.7));}for(const e of [m-1.4,m+1.4]){C(.28,.32,.9,12,con,e,Y0+.45,s*(zo-1));C(.38,.38,.12,12,con,e,Y0+.92,s*(zo-1));}B(1,2,.12,lite,m,Y0+1.1,s*(zi+.12));}
      if(k=='b'){const bs=L>20?[a+6.5,b-6.5]:[m];for(const x of bs){const g=rib(x,Y0+1.1,s*(zo-1.5),0,{hull:M(0x3b4144),tube:con,up:lite,win,dk:black});g.scale.setScalar(1.15);for(const e of [-2.5,2.5]){B(.35,.9,2.2,con,x+e,Y0+.45,s*(zo-1.5));B(.35,Y1-Y0,.35,lite,x+e*1.25,yc,s*(zi+.4));beam([x+e*1.25,Y1-.35,s*(zi+.3)],[x+e*1.25,Y1-.35,s*(zo-.4)],.3,lite);beam([x+e*1.25,Y1-.4,s*(zo-1.4)],[x+e,Y0+1.8,s*(zo-1.4)],.06,black);}}B(1,2,.12,lite,m,Y0+1.1,s*(zi+.12));}
    }
    // side detail: vents, ports, plating ribs, ladders, scuppers, draught marks
    for(let x=-112;x<=84;x+=6.5)if(!l.some(([a,b])=>x>a-1.5&&x<b+1.5)){const g=wall(s,x,18.6),k=R();if(k<.35){B(1.7,1.1,.12,black,0,0,0,g);bars([0,1,2,3].map(q=>[1.7,.1,.22,0,-.42+q*.28,.02]),grey2,g);}else if(k<.6)B(1,2,.14,lite,0,-1.2,0,g);else B(.8,.6,.14,win,0,0,0,g);}
    for(let x=-116;x<=80;x+=5.5)CZ(.24,.24,.14,12,win,0,0,0,wall(s,x,13.2));for(let x=-110;x<=72;x+=13)B(.8,.4,.16,black,0,0,0,wall(s,x,11));
    for(const x of [-86,-36,30,76]){const g=wall(s,x,11.6);B(.1,6,.14,grey2,0,0,0,g);}
    {const g=wall(s,s>0?38:20,11.7);B(3.4,3.2,.14,lite,0,0,0,g);B(3.2,3,.2,grey2,0,0,0,g);bars([0,1,2,3,4,5].map(q=>[.45,.08,.16,2.4,-1.6+q*.55,0]),lite,g);} // side ramp and pilot door
    [[82,16.6],[90,16.6],[98,17]].forEach(([x,y])=>{const g=wall(s,x,y);B(3,1.5,.16,black,0,0,0,g);B(3.3,.14,.3,lite,0,-.85,0,g);});
    {const g=wall(s,101,14,0);B(2.8,2.4,.35,black,0,.3,0,g);B(.35,2.4,.5,con,0,-.2,.25,g);B(2,.4,.45,con,0,-1.4,.25,g);}
    [...'183'].forEach((c,i)=>number(c,3.7,wall(s,84.5+s*(i-1)*3,12.2),black,white));
    for(let i=0;i<9;i++){B(.45,.18,.14,off,0,0,0,wall(s,108.6,8.4+i*.7));B(.45,.18,.14,off,0,0,0,wall(s,-116,8.4+i*.6));}
    beam([-46,2.6,s*14.2],[42,2.6,s*14.2],.25,red,root,1.4);beam([-72,4.2,s*6],[-108,2.9,s*6.4],.9,con);beam([-104,3.2,s*6.4],[-103,7,s*7.6],.5,red);beam([-104,3.2,s*6.4],[-103,7,s*5],.5,red);prop('propeller_'+(s>0?1:2),-109,2.9,s*6.4,2.6,brz);
    extrude([[-113,.6],[-117.6,.6],[-118,8],[-112.2,8]],.7,red,s*6.4,root,.15);
    // thin team stripe painted just under the deck gallery
    const st=(xa,xb,n)=>surf([...Array(n+1)].map((_,i)=>[14.05,14.6].map(y=>{const x=lp(xa,xb,i/n);return [x,y,s*(hz(x,y)+.14)];})),T,root,false,s<0);st(-118,99,60);});
  body([[96,3,.2,.2],[100,2.9,1.7,2.1],[107,2.9,2.1,2.7],[113,3.2,1.5,2],[115.4,3.5,.1,.1]],red,root,16,2.2);
  // stern: mooring openings, number, rails
  for(const z of [-11,0,11]){B(.5,3,7.4,black,-121,17,z);B(1.3,.25,8,lite,-121.4,15.4,z);rail([[-121.9,15.5,z-3.8],[-121.9,15.5,z+3.8]],rl,1.05,1.5,.08);C(.35,.45,.8,12,con,-121.4,15.9,z+1.8);}
  number('183',2.2,(()=>{const g=group(-120.98,11.5,0);g.rotation.y=-PI/2;return g;})(),black,white);B(.24,.5,30,T,-121.06,13.6,0);
  // bow flare carried up to the squared-off deck
  frustum([[82,-hz(82,17)+.3],[100,-hz(100,17)+.3],[116.8,-1.6],[116.8,1.6],[100,hz(100,17)-.3],[82,hz(82,17)-.3]],[[82,-18.9],[106,-18.9],[123.4,-15.6],[123.4,13.6],[108,18.4],[82,18.9]],17,22.2,shell);
  for(let i=0;i<7;i++)B(.2,1.1,.3,grey2,123.55,22.8,-13+i*4);
  // ================= FLIGHT DECK =================
  const DO=[[-123.5,-17.8],[-122,-19.2],[106,-19.2],[124,-15.8],[124,13.8],[108,18.7],[90,19.2],[LX[1],19.2],[LX[1],8],[LX[0],8],[LX[0],19.2],[-122,19.2],[-123.5,17.8]];
  plate(DO,22,FD,deck,root,0);
  DO.forEach((a,i)=>{const b=DO[(i+1)%DO.length];if([7,8,9].includes(i))return;const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(L/3.6)),nx=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L,sg=nx*(a[0])+nz*a[1]>0?1:-1;
    const q=(f,o,y)=>[lp(a[0],b[0],f)+nx*sg*o,y,lp(a[1],b[1],f)+nz*sg*o];for(let k=0;k<n;k++)beam(q((k+.5)/n,0,FD-.9),q((k+.5)/n,1.5,FD-.3),.1,rl);for(const [o,y] of [[.5,FD-.7],[1,FD-.5],[1.5,FD-.3]])beam(q(0,o,y),q(1,o,y),.07,rl);beam(q(0,.06,FD-.1),q(1,.06,FD-.1),.14,lite);});
  const zc=-7.4, mk=(w,d,m,x,z,r=0,u=.17)=>{const o=B(w,.24,d,m,x,FD+u-.08,z);o.rotation.y=r;o.castShadow=false;return o;};
  const TP=new THREE.PlaneGeometry(1,1).rotateX(-PI/2);
  // heat-resistant landing area, tyre marks, repairs
  mk(30,19,pad,-88,zc,0,.07);mk(30,19,pad,-30,zc,0,.07);
  for(let i=0;i<34;i++){const o=add(TP,tyre,R(-95,92),FD+.125+.0008*i,zc+(i%2?1:-1)*R(1.2,3));o.scale.set(R(8,46),1,R(.45,1));o.rotation.y=R(-.012,.012);o.castShadow=false;}
  for(let i=0;i<34;i++){const x=R(-116,112),z=R(-18,6);mk(R(.8,3),R(.8,2.6),i%3?deck2:pad,x,z,0,.03+i*.0008);}
  // tie-down dots
  bars([].concat(...[...Array(38)].map((_,i)=>[-17,-13.5,-10,-4.5,-1,2.5,6].map(z=>[.22,.04,.22,-114+i*6.1,FD+.06,z]))),con);
  mk(212,.3,off,-6,zc);mir(s=>mk(228,.2,off,-1,zc+s*8.6));mk(150,.3,yel,44,-2.3,0,.19);for(let x=-118;x<116;x+=5)mk(2.6,.22,off,x,6.2);
  [92,52,12,-30,-88].forEach((x,i)=>{ring(4.6,.13,off,x,FD+.25,zc);mk(.2,11,off,x,zc);digits(''+(i+1),2.2,off,(()=>{const g=group(x-6.6,FD+.14,zc-5.2);g.rotation.set(-PI/2,0,-PI/2);return g;})(),.1);});
  ring(5.4,.2,T,-30,FD+.25,zc);
  number('83',6.4,(()=>{const g=group(113.6,FD+.14,zc);g.rotation.set(-PI/2,0,-PI/2);return g;})(),black,off);
  mk(1.4,33,T,-121.6,0);mk(.25,33,off,-120.2,0);mk(1,26,T,122.4,-1);
  for(let x=70;x<118;x+=12)mk(9,.15,yel,x,6.9);for(let i=0;i<9;i++)mk(.16,9.4,off,-117+i*6.6,12.7,.22);
  // forward lift, up
  {const g=G('elevator_1',58,FD,11.4);B(20,.1,12.6,black,0,.0,0,g);B(19.6,.16,12.2,deck2,0,.02,0,g);for(const e of [-1,1]){B(19.6,.05,.2,yel,0,.12,e*5.9,g);B(.2,.05,12,yel,e*9.6,.12,0,g);}}
  // aft edge lift, down at hangar level
  {const x=(LX[0]+LX[1])/2,g=G('elevator_2',x,Y0+.2,13.4);B(15.4,.5,10.4,deck2,0,0,0,g);for(const e of [-1,1]){B(15.2,.05,.2,yel,0,.27,e*4.9,g);B(.2,.05,10,yel,e*7.4,.27,0,g);}rail([[x-7.4,Y0+.4,18.3],[x+7.4,Y0+.4,18.3]],rl,1.05,1.6,.07);
    B(13.6,5.6,.2,black,x,Y0+2.9,7.75);for(const e of [-1,1]){B(.5,6.6,.6,lite,x+e*7,Y0+3.3,8);B(.3,7,.3,lite,x+e*7.8,Y0+3.5,11);B(.3,7,.3,lite,x+e*7.8,Y0+3.5,16);}B(14.4,.5,.6,lite,x,Y0+6,8);bars([0,1,2,3,4,5].map(i=>[.12,5.4,.3,x-5.6+i*2.2,Y0+2.9,7.85]),grey2);
    rail([[LX[0],FD,8],[LX[1],FD,8]].map(p=>[p[0],p[1],p[2]-.3]),rl,1.05,1.8,.07);}
  // ================= ISLAND =================
  const A=ob(-25,41,Z,4.5,1.3),A2=ob(-24.6,40.4,Z,4.3,1.2),F1=blk(A,A2,FD-.1,28.9);deckrail(ob(-25,40.8,Z,4.65,1.3),28.9);
  const b1=ob(-23,39.6,Z,4,1.2),b2=ob(-22.7,39,Z,3.8,1.1),F2=blk(b1,b2,28.9,32.8);deckrail(ob(-23,39.4,Z,4.15,1.2),32.8);
  for(const i of [1,5]){
    for(let j=0;j<11;j++){const f=(j+.6)/11.4;if(j%3==0)door(F1(i,f,FD+1.15));else if(j%3==1)louv(F1(i,f,26.6),2.4,1.5);else B(1.6,1,.4,con,0,0,0,F1(i,f,FD+1));B(.8,.5,.16,win,0,0,0,F1(i,(j+.95)/11.4,27.5));B(.08,5,.12,grey2,0,0,0,F1(i,(j+.3)/11.4,26.1));}
    for(let j=0;j<9;j++){const f=(j+.6)/9.4;if(j%2)louv(F2(i,f,30.6),2.1,1.5);else{door(F2(i,f,30.1));B(.9,.55,.16,win,0,0,0,F2(i,f+.045,30.9));}}
    for(const [y,o] of [[28.3,0],[28.05,0]])B(58,.09,.14,lite,0,0,0,F1(i,.5,y));for(let j=0;j<13;j++)B(.55,.06,.18,lite,0,0,0,F1(i,.955,FD+.2+j*.4));for(let j=0;j<12;j++)B(.3,.28,.35,dome,0,0,.12,F1(i,.05+j*.08,28.5));
    for(let j=0;j<10;j++)B(.5,.06,.18,lite,0,0,0,F2(i,.04,29.1+j*.4));}
  for(const i of [3,7]){door(F1(i,.3,FD+1.15));louv(F1(i,.7,26.4),2,1.5);door(F2(i,.5,30.1));}
  rafts(6,-12,29,Z+4.28,dome,con,1.6);rafts(5,24,29,Z+4.28,dome,con,1.6);
  // bridge block
  {const b=ob(24,40.4,Z,4.9,1.6),t=ob(24.3,40,Z,4.6,1.5),F=blk(b,t,32.8,37);for(const i of [1,2,3,4,5])panes(F,i,35.7,1.15,win,1.05,.86);for(const i of [1,2,3,4,5]){const g=F(i,.5,36.5,.15);B(g.userData.L,.14,.45,lite,0,0,0,g);B(g.userData.L,.1,.2,grey2,0,-1.45,-.1,g);}
    plate(ob(24.4,39.9,Z,4.5,1.5),37,37.12,deck2,root,0);const e=ob(24.5,39.8,Z,4.4,1.5).map(p=>[p[0],37.1,p[1]]);rail([...e,e[0]],rl,1,1.7,.07);B(5,.08,5.4,T,35.4,37.16,Z);
    mir(s=>{B(3.4,.2,2,grey2,37,33.9,Z+s*5.6);rail([[35.4,34,Z+s*6.5],[38.6,34,Z+s*6.5],[38.6,34,Z+s*5]],rl,1.05,1.5,.07);beam([37,33.8,Z+s*6.3],[37,32.4,Z+s*4.4],.2,grey2);const o=group(37,34,Z+s*5.9);C(.16,.2,1.1,10,con,0,.5,0,o);B(.4,.3,.5,lite,0,1.15,0,o);
      satdome(27.4,37.1,Z+s*2.9,1.05,gc);const d=group(38.6,37.1,Z+s*2.9);C(.35,.45,.8,12,con,0,.4,0,d);B(.7,.7,.9,lite,0,1.1,0,d);whip(30.4,37.1,Z+s*4,6,rl);});clutter(5,29,32,Z-3,Z+3,37.12,[con,lite]);
    // fixed radar panels: air search and guidance faces
    for(const [G2,i,f,y] of [[F2,3,.5,30.9]]){const g=G2(i,f,y,.05);B(3.2,2.9,.2,lite,0,0,0,g);B(2.7,2.5,.28,con,0,0,0,g);}
    for(const i of [1]){const g=F2(i,.91,31,.05);B(3,2.9,.2,lite,0,0,0,g);B(2.5,2.5,.28,con,0,0,0,g);B(1.2,1.2,.26,con,-2.4,.4,0,g);}}
  // aft block with flying control and rear radar faces
  {const b=ob(-22.6,-18,Z,3.6,1),t=ob(-22.2,-18.4,Z,3.2,.9),F=blk(b,t,32.8,37.4);for(const i of [1,5,7]){const g=F(i,.5,35.4,.05);const k=i==7?1:.95;B(3*k,3,.2,lite,0,0,0,g);B(2.5*k,2.5,.28,con,0,0,0,g);}const e=ob(-22,-18.6,Z,3,.8).map(p=>[p[0],37.4,p[1]]);rail([...e,e[0]],rl,1,1.5,.07);satdome(-20.3,37.3,Z,1.05,gc);
    const c=ob(-7.6,-1,Z,4.2,1),d=ob(-7.4,-1.2,Z,4,1),H=blk(c,d,32.8,36.2);panes(H,1,35,1.1,win,1.1,.86);panes(H,0,35,.9,win,1.1,.86);panes(H,2,35,.9,win,1.1,.86);door(H(5,.5,33.95));const h=ob(-7.4,-1.2,Z,4,1).map(p=>[p[0],36.2,p[1]]);rail([...h,h[0]],rl,1,1.5,.07);B(3,.08,4,T,-4.4,36.24,Z);clutter(3,-6.5,-2,Z-3,Z-2.2,36.2,[con,lite]);
    const g=[[-8.2,-1.6],[-7,-2.7],[-1.8,-2.7],[-.6,-1.6],[-.6,0],[-8.2,0]].map(p=>[p[0],Z-3.4+p[1]]);plate(g,32.7,32.95,grey2,root,0);rail(g.slice(0,5).map(p=>[p[0],32.95,p[1]]),rl,1.05,1.4,.07);}
  stack(-13,32.8,8);stack(6,32.8,8);
  // main mast: enclosed tower, platforms, pole
  {const a=ob(14.6,20.4,Z,2.3,.7),t=ob(15.6,18.9,Z,1.3,.4),F=blk(a,t,32.8,43.6);for(const i of [1,3,5,7]){door(F(i,.5,33.95));B(.8,.6,.16,con,0,0,0,F(i,.5,38));B(.7,.5,.16,lite,0,0,0,F(i,.5,41));}for(let i=0;i<22;i++)B(.5,.06,.2,lite,0,0,0,F(7,.8,33.2+i*.45));
    deckrail(ob(14.2,20.6,Z,2.7,.8),39);deckrail(ob(14.8,19.8,Z,2.2,.6),43.7);
    {const r=G('radar_1',18.4,43.9,Z+.9);C(.16,.22,.8,10,con,0,.4,0,r);B(.24,.3,2.6,dome,0,.9,0,r);}
    {const r=G('radar_2',20.1,39.1,Z);C(.3,.4,.9,12,con,0,.45,0,r);B(.5,.4,.9,grey2,0,1,0,r);B(.35,1,3.6,lite,.25,1.6,0,r);B(.1,.85,3.4,con,.45,1.6,0,r);r.rotation.y=.35;}
    mir(s=>{satdome(15.1,39.05,Z+s*2,.6,gc);B(.2,.2,3,grey2,17.2,42,Z+s*2.4);C(.17,.17,.9,8,dome,17.2,42.5,Z+s*3.7);C(.06,.06,1.4,8,con,17.2,42.7,Z+s*2.8);});
    mast(16.6,43.7,8.6,.6);}
  satdome(12.2,32.9,Z-2.6,.7,gc);satdome(12.2,32.9,Z+2.6,.7,gc);clutter(12,-17,38,Z-3.6,Z-3,32.9,[con,lite]);
  // ladder flights on the island ends
  for(const [x,d] of [[41.2,1],[-25.4,-1]]){for(let i=0;i<12;i++)B(1,.07,.3,grey2,x,FD+.4+i*.42,Z-3+i*.4);mir(q=>beam([x+q*.5,FD+.1,Z-3.2],[x+q*.5,28.9,Z+1.8],.1,rl));beam([x+d*.5,FD+1.2,Z-3.2],[x+d*.5,29.9,Z+1.8],.07,rl);}
  // ================= SELF-DEFENCE =================
  const spon=(x,z,r=2.2)=>{const s=Math.sign(z),y=FD-1.6;C(r,r*.55,3.2,16,grey,x,y-1.8,z);C(r+.1,r+.1,.2,16,deck2,x,y-.1,z);B(3,2.6,3.4,grey,x,y-1.6,z-s*2);const e=[];for(let i=0;i<=8;i++){const a=(-.5+i/8)*PI*1.15;e.push([x+Math.sin(a)*r*.96,y,z+s*Math.cos(a)*r*.96]);}rail(e,rl,1,1.6,.08);return y;};
  ciws(1,114,spon(114,18.8),18.8,-.5,gc);searam(2,113,spon(113,-19.8),-19.8,.6);ciws(3,-114,spon(-114,-21),-21,PI-.5,gc);searam(4,-114,spon(-114,21),21,PI+.5);
  // ================= AIRCRAFT =================
  put(92,zc,0);[[78,12.6],[90,12.4],[102,11.4]].forEach(p=>put(p[0],p[1],.62));put(57,11.6,.55,FD+.13);put(-73.5,11.5,2.45);
  const hs={body:paint(0x8b9498),body2:paint(0x7c868b),glass:win,dk:black,blade}, hm={body:paint(0x6c777d),body2:paint(0x5e696f),glass:win,dk:black,blade};
  seahawk(12,FD+.02,zc,0,hs);seahawk(-30,FD+.02,zc,.03,hs);merlin('aircraft_'+(++an),-88,FD+.02,zc,0,hm);seahawk(-49,Y0+.45,12.8,0,hs,true);
  [-88,-97,-106].forEach((x,i)=>seahawk(x,FD+.02,12.8,1.05,hs,true));seahawk(-34.6,FD+.02,12,PI-.42,hs,true);
  // ================= DECK GEAR =================
  const tug=(x,z,r,m)=>{const g=group(x,FD,z);g.rotation.y=r;B(3.4,.7,1.7,m,0,.75,0,g);B(.9,.8,1.4,win,-.7,1.45,0,g);B(1.1,.12,1.6,m,-.7,1.9,0,g);mir(s=>{for(const e of [-1.05,1.05])CZ(.36,.36,.25,12,mats.rubber,e,.36,s*.8,g);});};
  [[45,15.6,1.3],[43.6,7.4,.2],[-61.5,14,1.4],[-114,8,.3],[68.6,16.6,.1],[-39,7,.2]].forEach(([x,z,r],i)=>tug(x,z,r,i%2?yel:grey2));
  {const g=group(45.4,FD,11.4);g.rotation.y=1.5;B(6.6,1,2.4,grey2,0,1.1,0,g);mir(s=>{for(const e of [-2.2,2.2])CZ(.55,.55,.45,14,mats.rubber,e,.55,s*1.1,g);});B(1.5,1.3,1.2,win,-1.5,2.2,-.5,g);beam([-2.4,2,.4],[4.6,3.1,.4],.45,yel,g);beam([4.5,3.1,.4],[4.5,1.3,.4],.08,black,g);}
  for(let i=0;i<7;i++)B(1.2,.8,1.4,i%2?con:grey2,-22+i*2.2,FD+.4,7.9);for(let i=0;i<5;i++){B(1.6,.9,1,i%2?grey2:con,18+i*3.6,FD+.45,7.9);}
  for(const [x,z] of [[-60,-20.5],[-14,-20.5],[34,-20.5],[76,-20.5],[72,20.5]]){beam([x,FD-1.2,Math.sign(z)*18.9],[x,FD-1,z],.2,rl);C(.04,.08,8,8,rl,x,FD+2.9,z*.995);}
  mir(s=>{C(.22,.28,1.2,10,con,-122.6,FD+.5,s*15.6);B(.4,.5,.8,lite,-122.6,FD+1.3,s*15.6);});C(.05,.09,4,8,rl,-122.9,FD+2,2);C(.05,.08,3.4,8,rl,123.2,FD+1.7,-1);
  B(1.6,2,1.5,grey2,-66,FD-.1,-19.6);C(.35,.35,.5,12,win,-66,FD+1.1,-19.6);
}});
