// Trieste-type assault carrier (LHD), true proportions: 245 m long, 36 m deck, 27.7 m at the waterline. +X bow, keel y=0, waterline y=7.2.
registerVehicle({ id:'it-trieste', nation:'Italy', name:'Trieste', role:'Assault carrier with ski-jump, jump jets and well deck', naval:true, draft:7.2, build(K){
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
  const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg',D:'abcdef',R:'abefg',L:'def'};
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
  const D=7.2, GY=25.4, KN=18.6, FD=27, HB=17.35;
  const grey=paint(0x7d868a),grey2=paint(0x666f74),lite=paint(0x919a9e),deck=paint(0x34393b),deck2=paint(0x3e4446),pad=paint(0x4a5052),red=paint(0x5f2925),black=M(0x1c1f21),soot=M(0x161819),white=M(0xd8dad6),off=M(0xb9bcb7),yel=M(0x9c8a4c),win=M(0x16222b,{roughness:.3}),brz=M(0x8a6e40,{roughness:.6}),con=M(0x565d61),dome=M(0xb9bfc0),blade=M(0x2b2e30),rl=M(0x6d767a),tyre=M(0x25292b),jet=paint(0x4b5358),jet2=paint(0x3f474c),canopy=M(0x2a2a22,{roughness:.25});
  const shell=paint(0x9ba4a8,{emissive:new THREE.Color(.03,.035,.038)});
  // many small bars as one mesh: [w,h,d,x,y,z]
  const bars=(l,m,pa=root)=>{const v=[],n=[],uv=[],U0=UB.toNonIndexed(),p=U0.attributes.position,q=U0.attributes.normal;for(const b of l)for(let i=0;i<p.count;i++){v.push(p.getX(i)*b[0]+b[3],p.getY(i)*b[1]+b[4],p.getZ(i)*b[2]+b[5]);n.push(q.getX(i),q.getY(i),q.getZ(i));uv.push(0,0);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return add(g,m,0,0,0,pa);};
  const rail=(pts,m,h=1.05,sp=1.6,t=.06)=>{const l=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.max(1,Math.round(L/sp));
    for(let k=0;k<=n;k++)l.push([t,h,t,lp(a[0],b[0],k/n),lp(a[1],b[1],k/n)+h/2,lp(a[2],b[2],k/n)]);for(const q of [.5,1])beam([a[0],a[1]+h*q,a[2]],[b[0],b[1]+h*q,b[2]],t*.8,m);}bars(l,m);};
  const louv=(g,w,h)=>{B(w,h,.14,black,0,0,0,g);bars([...Array(Math.round(h/.3))].map((_,q)=>[w,.1,.3,0,-h/2+.15+q*.3,0]),grey2,g);};
  const gc={a:con,b:lite,w:dome,k:black};
  const hnum=M(0xe4e6e2,{emissive:new THREE.Color(.22,.23,.23)});
  // ---- hull: narrow at the water, flared out to a knuckle, wall-sided above it ----
  const kb=t=>t<.24?4.6*Math.pow(1-t/.24,1.6):0;
  const P=(t,y)=>{const a=cl((y-D)/(GY-D)),e=cl((y-D)/(KN-D)),u=cl((y-kb(t))/(D-kb(t))),xs=-120.6,xb=y>D?106+11.5*Math.pow(a,.9):106-(D-y)*.3;
    let w=y>D?13.85+(HB-13.85)*Math.pow(e,.8):13.85*(.42+.58*Math.sqrt(1-(1-u)*(1-u))),f=1;const p=y>D?1.75+a*2.1:1.3+.45*u,t0=.5+.1*a;
    if(t>t0)f=1-Math.pow((t-t0)/(1-t0),p);if(t<.2)f*=1-Math.pow(1-t/.2,2)*(.14*(1-e)+.02);return [lp(xs,xb,t),Math.max(w*f,.22+1.5*a*a)];};
  const N=64,ts=[...Array(N+1)].map((_,i)=>i/N), tOf=(x,y)=>cl((x+120.6)/(P(1,y)[0]+120.6)), hz=(x,y)=>P(tOf(x,y),y)[1];
  // strip of side plating between two heights and two stations (null = stern / bow)
  const plateS=(s,ya,yb,n,m,xa,xb,o=0)=>{const L=(xb??115)-(xa??-120),k=Math.max(2,Math.round(L/3.6));
    surf([...Array(k+1)].map((_,i)=>[...Array(n+1)].map((_,j)=>{const y=lp(ya,yb,j/n),t=lp(xa==null?0:tOf(xa,y),xb==null?1:tOf(xb,y),i/k),[x,z]=P(t,y);return [x,y,s*(z+o)];})),m,root,false,s<0);};
  const holes=(s,ya,yb,n,m,H)=>{let a=null;for(const h of H){plateS(s,ya,yb,n,m,a,h[0]);a=h[1];}plateS(s,ya,yb,n,m,a,null);};
  surf(ts.map(t=>{const r=[],n=9,q=j=>{const y=lp(kb(t),D-.4,j/n);return [y,P(t,y)];};for(let j=n;j>=0;j--){const [y,[x,z]]=q(j);r.push([x,y,-z]);}for(let j=0;j<=n;j++){const [y,[x,z]]=q(j);r.push([x,y,z]);}return r;}),red);
  const BAYS={'1':[[-94,-80],[-44,-26],[30,50]],'-1':[[-88,-70],[-38,-18],[18,38]]}, LIFT=[[-68.5,-51.5]], GAL=[[-104,-84],[-62,-42],[-8,14],[46,62]];
  const by=[11.4,16.6], uy=[18.7,25.4];
  mir(s=>{plateS(s,D-.4,D+.8,1,black,null,null);plateS(s,D+.8,by[0],3,shell,null,null);holes(s,by[0],by[1],3,shell,BAYS[s]);plateS(s,by[1],uy[0],2,shell,null,null);holes(s,uy[0],uy[1],2,shell,s>0?LIFT:[]);
    plateS(s,17.35,17.95,1,T,null,null,.12);plateS(s,18.62,18.78,1,grey2,null,null,.14);plateS(s,24.9,25.4,1,lite,-120,108,.14);});
  surf([...Array(13)].map((_,j)=>{const y=lp(kb(0),GY,j/12),[x,z]=P(0,y);return [[x,y,z],[x,y,-z]];}),grey);
  const wall=(s,x,y,o=.05)=>{const g=group(x,y,s*(hz(x,y)+o));g.rotation.order='YXZ';g.rotation.y=(s>0?0:PI)-s*Math.atan2(hz(x+2,y)-hz(x-2,y),4);g.rotation.x=Math.atan((hz(x,y+1)-hz(x,y-1))/2);return g;};
  body([[92,2.7,.2,.2],[96,2.6,1.5,2],[104,2.6,1.9,2.5],[110,3,1.4,1.9],[112.6,3.3,.1,.1]],red,root,16,2.2);
  // open recess behind a hole in the plating
  const recess=(s,x0,x1,ya,yb,d,m)=>{const xm=(x0+x1)/2,w=x1-x0,za=hz(xm,ya),zb=hz(xm,yb),zi=za-d;
    B(w,.2,d,deck2,xm,ya-.1,s*(zi+d/2-.05));B(w,.2,zb-zi,con,xm,yb+.1,s*(zi+zb)/2);B(w,yb-ya+.3,.2,m,xm,(ya+yb)/2,s*(zi-.1));
    for(const x of [x0,x1])for(const f of [false,true])surf([[[x,ya,s*zi],[x,ya,s*(za-.02)]],[[x,yb,s*zi],[x,yb,s*(zb-.02)]]],m,root,false,f);
    B(w+.6,.22,.4,lite,xm,yb+.05,s*(zb+.04));B(w+.6,.22,.5,lite,xm,ya-.05,s*(za+.06));for(const x of [x0,x1])beam([x,ya,s*(za+.02)],[x,yb,s*(zb+.02)],.3,lite);return {za,zb,zi,xm,w};};
  const ribc={hull:M(0x3b4144),tube:con,up:lite,win,dk:black};
  mir(s=>{
    BAYS[s].forEach(([a,b],i)=>{const r=recess(s,a,b,by[0],by[1],4.6,grey2),z=s*(r.za-1.9);
      if(i==0&&s>0||i==2&&s<0){for(let q=0;q<3;q++){const x=a+3.4+q*((b-a-6.8)/2);B(3.2,2.4,.3,con,x,by[0]+2,s*(r.zi+.05));louv(((g)=>{if(s<0)g.rotation.y=PI;return g;})(group(x,by[0]+2.2,s*(r.zi+.25))),2.8,2);}B(1.6,1.4,1.2,lite,a+2,by[0]+.7,z);C(.45,.55,1.1,12,con,b-3,by[0]+.6,z);clutter(5,a+4,b-4,z-.8,z+.8,by[0],[con,lite]);}
      else{const g=rib(r.xm-1,by[0]+.75,z+s*.4,0,ribc);g.scale.setScalar(1.15);if(b-a>17)rib(r.xm+6.6,by[0]+.6,z-s*.3,0,ribc).scale.setScalar(.8);
        for(const e of [-3.6,1.6]){B(.35,.7,2.6,con,r.xm+e,by[0]+.4,z);beam([r.xm+e,by[1]-.25,z-s*1.6],[r.xm+e,by[1]-.25,s*(r.zb-.1)],.32,lite);beam([r.xm+e,by[1]-.3,z+s*.6],[r.xm+e,by[0]+1.5,z+s*.6],.07,black);}
        for(let q=0;q<4;q++)CX(.34,.34,1.3,12,dome,a+1.4+q*1.6,by[1]-1.1,s*(r.zi+.32));B(1,2.1,.24,lite,b-2,by[0]+1.1,s*(r.zi+.05));B(.7,.8,.5,con,b-3.6,by[0]+1.5,s*(r.zi+.2));}
      rail([[a+.3,by[0],s*(r.za-.15)],[b-.3,by[0],s*(r.za-.15)]],rl,1.05,1.6,.06);});
    // shell detail: scuttles, vents, doors, overboard pipes
    for(let x=-112;x<=88;x+=8.4)if(!(s>0&&x>-71&&x<-49)){CZ(.26,.26,.14,12,win,0,0,0,wall(s,x,20.6));if(Math.round(x/8.4)%3==0)CZ(.26,.26,.14,12,win,0,0,0,wall(s,x+1.6,20.6));}
    for(let x=-108;x<=68;x+=16)B(.8,.45,.16,black,0,0,0,wall(s,x,10.2));
    for(const x of [-108,-14,8,60]){const g=wall(s,x,14);B(3,2.3,.14,lite,0,0,0,g);B(2.8,2.1,.2,grey2,0,0,0,g);bars([0,1,2,3,4,5,6].map(q=>[2.7,.08,.16,0,-.9+q*.3,0]),lite,g);}
    for(const x of [-116,-66,-12,s>0?22:46,66]){const g=wall(s,x,14);B(1.2,2.3,.14,lite,0,0,0,g);B(1,2.1,.2,grey2,0,0,0,g);}
    for(const x of [-112,92,99]){const g=wall(s,x,22.2);B(2.8,1.4,.16,black,0,0,0,g);B(3.1,.14,.3,lite,0,-.8,0,g);}
    {const g=wall(s,101,17.4,0);B(2.2,2,.4,black,0,.3,0,g);B(.3,2,.4,con,0,-.1,.3,g);B(1.8,.4,.4,con,0,-1.1,.3,g);}
    // sheltered raft galleries under the deck edge
    GAL.forEach(([a,b])=>{if(s>0&&a==-62)return;B(b-a,1.9,.24,black,(a+b)/2,23.5,s*(HB+.02));B(b-a+.4,.2,1.2,grey2,(a+b)/2,22.5,s*(HB+.5));rail([[a,22.6,s*(HB+1)],[b,22.6,s*(HB+1)]],rl,1,1.7,.06);
      const n=Math.floor((b-a-2)/1.75);for(let q=0;q<n;q++)if(q%5<4)CX(.34,.34,1.35,12,dome,a+1.6+q*1.75,23,s*(HB+.5));});
    [...'L9890'].forEach((c,i)=>{const g=wall(s,80+s*(i-2)*2.35,14.4,.04);digits(c,2.9,black,g,.3,.1,-.1,0);digits(c,2.9,hnum,g,.46);});
    for(let i=0;i<9;i++){B(.45,.18,.14,off,0,0,0,wall(s,102.5,7.8+i*.7));B(.45,.18,.14,off,0,0,0,wall(s,-118,7.8+i*.6));}
    beam([-44,2.4,s*12.2],[40,2.4,s*12.2],.25,red,root,1.4);beam([-74,4,s*6],[-101,3.1,s*6.6],.9,con);beam([-99,3.2,s*6.6],[-99,6.6,s*7.8],.5,red);beam([-99,3.2,s*6.6],[-99,6.6,s*5.4],.5,red);prop(s>0?'propeller_1':'propeller_2',-102.4,3.1,s*6.6,2.7,brz);
    {const g=G(s>0?'rudder_1':'rudder_2',-108.5,6,s*6.6);extrude([[2,-5.2],[-2.2,-5.2],[-2.6,1.2],[2.6,1.2]],.7,red,0,g,.12);}});
  // side ramp door, starboard
  {const g=wall(1,-4,14);B(8.6,4.6,.14,lite,0,0,0,g);B(8.2,4.2,.24,grey2,0,0,0,g);for(const e of [-2.7,0,2.7])B(.16,4,.3,lite,e,0,0,g);for(const e of [-3.4,3.4])B(.4,.3,.6,con,e,-2.2,.1,g);}
  // ---- bow: plating that carries the flight deck overhang ----
  frustum([[62,-15.4],[84,-12.6],[99,-8],[109,-2],[109,1.4],[100,6],[84,11.4],[62,15.4]],[[62,-17.8],[84,-17.3],[104,-15.9],[119.2,-15],[119.4,-1],[106,7.8],[86,14.6],[62,17.7]],19.4,25.7,shell);
  // ---- stern: closed gate, mooring deck openings, platforms ----
  {const X=-120.6;B(.4,10.4,17,grey2,X,13.4,0);const g=G('ramp',X-.25,8.4,0);B(.45,9,14.6,grey,0,4.6,0,g);for(let i=0;i<6;i++)B(.3,.22,14.4,lite,-.25,.7+i*1.55,0,g);for(let i=0;i<7;i++)B(.3,8.8,.22,lite,-.25,4.6,-6.9+i*2.3,g);mir(s=>{B(.6,.7,.8,con,-.2,.1,s*6,g);beam([X-.4,18.8,s*7.9],[X-.4,9.4,s*7.9],.22,black);B(.7,10.6,.8,lite,X-.1,13.4,s*8.4);
      B(.4,2.7,4.6,black,X-.05,21.6,s*11.6);B(1.4,.2,5,lite,X-.6,20.2,s*11.6);rail([[X-1.2,20.3,s*9.2],[X-1.2,20.3,s*14]],rl,1.05,1.5,.07);C(.3,.4,.8,12,con,X-.6,20.7,s*10.4);
      for(let i=0;i<5;i++){B(.35,2.2,.2,black,X-.02,13+i*0,s*(10.4+i*.9));}B(.4,1.1,1.6,con,X-.1,17,s*12);});
    B(.4,2.4,7,black,X-.05,21.6,0);B(1.6,.2,7.6,lite,X-.7,20.2,0);rail([[X-1.4,20.3,-3.7],[X-1.4,20.3,3.7]],rl,1.05,1.5,.07);for(let z=-16;z<=16;z+=4)B(.8,1.8,.25,grey2,X-.2,24.6,z);
}
  // ---- flight deck slab, cut for the aft lift ----
  const DO=[[-122,-15.6],[-119.6,-18],[60,-18],[84,-17.6],[104,-16.2],[119.6,-15.4],[120,-.6],[112,5],[102,10],[84,15.6],[66,18],[-51.5,18],[-51.5,4.6],[-68.5,4.6],[-68.5,18],[-119.6,18],[-122,15.6]];
  plate(DO,25.4,FD,deck,root,0);
  const RX=74,RL=46.2,zc=-8,rw=14,rh=x=>4.7*Math.pow(cl((x-RX)/RL),1.6);
  DO.forEach((a,i)=>{const b=DO[(i+1)%DO.length];if([5,11,12,13].includes(i))return;const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(L/3.6)),nx=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L,sg=nx*a[0]+nz*a[1]>0?1:-1;
    const q=(f,o,y)=>[lp(a[0],b[0],f)+nx*sg*o,y,lp(a[1],b[1],f)+nz*sg*o];for(let k=0;k<n;k++)beam(q((k+.5)/n,0,26.1),q((k+.5)/n,1.3,26.6),.1,rl);for(const [o,y] of [[.35,26.24],[.68,26.37],[1,26.5],[1.3,26.6]])beam(q(0,o,y),q(1,o,y),o>1.2?.09:.05,rl);beam(q(0,.06,26.88),q(1,.06,26.88),.16,lite);});
  // ---- ski-jump, port side forward ----
  {const pr=[[RX,FD-.6],[120.2,FD-.6]];for(let i=18;i>=0;i--){const x=RX+RL*i/18;pr.push([x,FD+rh(x)+.06]);}extrude(pr,rw,grey,zc,root,0);
    const st=(x0,x1,z,w,m,o=.13)=>{const r=[];for(let i=0;i<=18;i++){const x=lp(x0,x1,i/18),y=FD+rh(x)+o;r.push([[x,y,z+w/2],[x,y,z-w/2]]);}surf(r,m);};
    st(RX,120.2,zc,rw,deck2,.09);for(let x=75;x<118;x+=6)st(x,x+3.4,zc,.3,off,.15);mir(s=>{st(-116,120.1,zc+s*6.1,.22,off,.15);st(82,120.1,zc+s*6.68,.42,T,.15);for(let x=82;x<120;x+=3.4){const h=rh(x);if(h>.3)B(.16,h,.18,grey2,x,FD+h/2-.1,zc+s*7.02);}});B(.3,.4,14,lite,120.3,FD+4.55,zc);for(let i=0;i<7;i++)B(.2,4.6,.25,grey2,120.25,FD+2.2,zc-6.6+i*2.2);
    for(let i=0;i<8;i++){const x=R(76,98);st(x,x+R(10,20),zc+(i%2?1:-1)*R(1.5,2.6),.22,tyre,.11);}}
  // ---- deck markings, thin ----
  const mk=(w,d,m,x,z,r=0,u=.1)=>{const o=B(w,.08,d,m,x,FD+u,z);o.rotation.y=r;return o;};
  for(let i=0;i<20;i++){const L=R(12,44);mk(L,R(.18,.4),tyre,R(-88,40),zc+(i%2?1:-1)*R(1.2,3),R(-.012,.012),.01+.004*i);}
  mk(70,.16,yel,0,1.4);mk(40,.16,yel,-92,1.4);for(let x=-114;x<72;x+=6)mk(3.4,.24,off,x,zc);for(let x=-46;x<60;x+=5)mk(3,.2,off,x,7.4);
  [-106,-83,-60,-37,-14,9,32,55].forEach((x,i)=>{ring(4.4,.12,off,x,FD+.17,zc);ring(2,.09,yel,x,FD+.17,zc);mk(.16,11.6,off,x,zc);digits(''+(i+1),1.7,off,(()=>{const g=group(x+3.6,FD+.06,zc-7.6);g.rotation.set(-PI/2,0,-PI/2);return g;})(),.1);});
  number('9890',4.4,(()=>{const g=group(-113.5,FD+.05,-1.6);g.rotation.set(-PI/2,0,-PI/2);return g;})(),black,off);
  mk(1.3,30,T,-120.4,0);
  for(let i=0;i<22;i++)mk(R(.8,2.4),R(.8,2.2),i%3?deck2:pad,R(-116,70),R(-16,6),0,-.02+i*.0015);
  {const l=[];for(let i=0;i<22;i++){const x=-114+i*8.2;x>-70&&x<-50?l.push([.1,.05,22,x,FD+.02,-7]):l.push([.1,.05,x>60?20:35.4,x,FD+.02,x>60?-7:0]);}bars(l,deck2);}
  {const l=[];for(let i=0;i<40;i++)for(const z of [-16.4,-14,-12,-9.6,-5.8,-4,-2,0,2.4,4])l.push([.24,.06,.24,-113+i*4.4,FD+.04,z]);bars(l,black);}
  // ---- lifts: forward one flush, aft one down at hangar level ----
  {const g=G('elevator_1',-1.5,FD,11.2);B(15,.18,13.4,deck2,0,.02,0,g);for(const e of [-1,1]){B(15,.05,.22,yel,0,.13,e*6.5,g);B(.22,.05,13.2,yel,e*7.35,.13,0,g);}
    const h=G('elevator_2',-60,19.4,11.2);B(16.4,.8,13.2,deck2,0,0,0,h);for(const e of [-1,1]){B(16,.06,.22,yel,0,.42,e*6.2,h);B(.22,.06,12.6,yel,e*7.8,.42,0,h);}
    B(17.4,8,.4,con,-60,22.4,4.5);B(17.4,.3,14,black,-60,18.7,11.2);for(const e of [-1,1]){B(.4,7.8,13.2,grey2,-60+e*8.6,22.2,11.1);B(.5,6.8,.6,lite,-60+e*8.5,22.1,17.2);for(const z of [7,14])beam([-60+e*8.35,25.6,z],[-60+e*8.35,19.4,z],.2,black);}
    B(13,5.2,.3,black,-60,22.3,4.75);for(let i=0;i<7;i++)B(13,.1,.4,grey2,-60,20.2+i*.75,4.76);rail([[-67.6,19.8,17.5],[-52.4,19.8,17.5]],rl,1.05,1.6,.07);rail([[-68.7,FD,18],[-68.7,FD,4.4],[-51.3,FD,4.4],[-51.3,FD,18]],rl,1,1.7,.06);}
  // ---- islands: two smooth, inward-sloping blocks ----
  const ob=(x0,x1,z,h,c)=>[[x0,z-h+c],[x0+c,z-h],[x1-c,z-h],[x1,z-h+c],[x1,z+h-c],[x1-c,z+h],[x0+c,z+h],[x0,z+h-c]];
  const Z=12.9, blk=(b,t,y0,y1,m=grey)=>{frustum(b,t,y0,y1,m);return (i,f,y,o=.03)=>face(b,t,y0,y1,i,f,y,o);};
  const deckrail=(p,y,m=grey2)=>{plate(p,y-.12,y+.12,m,root,0);const c=p.reduce((s,q)=>[s[0]+q[0]/p.length,s[1]+q[1]/p.length],[0,0]),e=p.map(q=>[q[0]+Math.sign(c[0]-q[0])*.15,y+.12,q[1]+Math.sign(c[1]-q[1])*.15]);rail([...e,e[0]],rl,1.05,1.8,.08);};
const door=g=>{B(1,2.1,.16,lite,0,0,0,g);B(.88,1.95,.22,grey2,0,0,0,g);};
  const panes=(F,i,y,st,m=win,h=1.15,k=.84)=>{const L=F(i,.5,y).userData.L,n=Math.max(1,Math.floor((L-.3)/st));for(let j=0;j<n;j++)B(st*k,h,.14,m,0,0,0,F(i,.5+(j-(n-1)/2)*st/L,y));};
  const isl=(x0,x1,y1,y2)=>{const L=x1-x0,A=ob(x0,x1,Z,4.6,1.3),A2=ob(x0+.6,x1-.6,Z,4.15,1.2),b=ob(x0+.9,x1-.9,Z,3.95,1.15),b2=ob(x0+1.6,x1-1.6,Z,3.5,1);
    const F1=blk(A,A2,FD-.1,y1),F2=blk(b,b2,y1,y2);deckrail(ob(x0+.7,x1-.7,Z,4.2,1.2),y1);
    for(const i of [1,5]){const n=Math.round(L/6.4);for(let j=0;j<n;j++){door(F1(i,(j+.4)/n,28.1));if(j%2)louv(F1(i,(j+.8)/n,30.6),2,1.2);else B(1.3,.8,.35,con,0,0,0,F1(i,(j+.75)/n,28.4));B(.08,5.6,.12,grey2,0,0,0,F1(i,(j+.62)/n,30));B(.35,.25,.35,dome,0,0,.15,F1(i,(j+.4)/n,29.9));B(.7,.5,.16,win,0,0,0,F1(i,(j+.4)/n,31.7));if(j<n-1)door(F2(i,(j+.7)/n,y1+1.1));B(.7,.5,.16,win,0,0,0,F2(i,(j+.95)/n,y1+3.2));B(.5,.7,.3,j%3?con:lite,0,0,.05,F1(i,(j+.12)/n,28.2));}
      for(const y of [y1-.7,y1-.95])B(L-4,.08,.14,lite,0,0,0,F1(i,.5,y));for(let j=0;j<13;j++)B(.5,.06,.18,lite,0,0,0,F1(i,.96,FD+.5+j*.42));B(L-5,.08,.14,lite,0,0,0,F2(i,.5,y2-.6));}
    for(const i of [3,7]){door(F1(i,.35,28.1));louv(F1(i,.7,30.4),1.6,1.3);B(.7,.5,.16,win,0,0,0,F2(i,.3,y1+3));B(.7,.5,.16,win,0,0,0,F2(i,.7,y1+3));}
    return {F1,F2};};
  const stack=(x,y,h)=>{const a=ob(x-3.2,x+3.2,Z,2.8,.7),t=ob(x-3,x+2,Z,2.1,.6),F=blk(a,t,y,y+h);for(const i of [1,5]){louv(F(i,.35,y+h*.4),1.9,1.7);louv(F(i,.72,y+h*.4),1.3,1.7);}
    const sl=(q,o)=>a.map((p,i)=>[lp(p[0],t[i][0],q)+Math.sign(p[0]-x)*o,lp(p[1],t[i][1],q)+Math.sign(p[1]-Z)*o]);frustum(sl(.72,.07),sl(.85,.07),y+h*.72,y+h*.85,T);frustum(sl(.86,.06),sl(1.03,.06),y+h*.86,y+h*1.03,soot);
    mir(s=>{for(const e of [-1.5,.5])C(.7,.75,1.2,14,soot,x-.3+e,y+h+.7,Z+s*1.1);});C(.35,.35,1.5,10,con,x+1.4,y+h+.7,Z);};
  const yard=(x,y,l,m=grey2)=>{B(.18,.18,l*2,m,x,y,Z);mir(s=>{C(.06,.07,1.7,8,dome,x,y+.9,Z+s*l*.95);C(.15,.15,.8,8,dome,x,y+.45,Z+s*l*.62);B(.4,.35,.35,con,x,y-.1,Z+s*l*.4);beam([x,y,Z+s*l*.85],[x,y-1.4,Z+s*.5],.07,m);});};
  { // forward island: navigating bridge, enclosed mast with fixed radar faces
    isl(9,43,33,38);const b=ob(30,43.6,Z,4.9,1.6),t=ob(30.4,42.4,Z,4.4,1.4),F=blk(b,t,37.2,41);plate(ob(10.6,30.4,Z,3.5,1),37.95,38.08,deck2,root,0);const rf=ob(30.6,42.2,Z,4.25,1.3);plate(rf,41,41.12,deck2,root,0);
    for(const i of [1,2,3,4,5])panes(F,i,39.6,1.15,win,1,.86);for(const i of [1,2,3,4,5]){const g=F(i,.5,40.3,.15);B(g.userData.L-.1,.12,.4,lite,0,0,0,g);B(g.userData.L-.1,.1,.14,grey2,0,-1.35,-.1,g);}
    for(const i of [2,3,4])panes(((B0,T0)=>(q,f,y,o=.03)=>face(B0,T0,33,38,q,f,y,o))(ob(9.9,42.1,Z,3.95,1.15),ob(10.6,41.4,Z,3.5,1)),i,35.6,1.2,win,.8,.7);
    {const e=rf.map(p=>[p[0],41.1,p[1]]);rail([...e,e[0]],rl,1,1.6,.06);}B(4,.08,5,T,34.2,41.16,Z);clutter(7,38,41,Z-3,Z+3,41.12,[con,lite]);mir(s=>{satdome(39,41.1,Z+s*3,.75,gc);C(.35,.4,.8,12,con,41.2,41.5,Z+s*1.7);B(.6,.7,.9,lite,41.2,42.2,Z+s*1.7);whip(31.4,41.1,Z+s*3.7,6,rl);
      B(3,.16,1.5,grey2,37.5,37.6,Z+s*5.2);rail([[36,37.7,Z+s*4.6],[36,37.7,Z+s*5.9],[39,37.7,Z+s*5.9],[39,37.7,Z+s*4.6]],rl,1.05,1,.06);C(.2,.2,.9,10,con,38.4,38.2,Z+s*5.4);});
    const m=ob(20.4,30.6,Z,3.4,1.9),m2=ob(23.6,28.4,Z,1.5,.85),FM=blk(m,m2,38,53);for(const i of [0,2,4,6]){for(const [y,r] of [[42.6,1.25],[48.6,.8]]){const g=FM(i,.5,y);C(r,r,.24,8,lite,0,0,.02,g).rotation.x=PI/2;C(r*.86,r*.86,.32,8,con,0,0,.03,g).rotation.x=PI/2;}}
    for(const i of [1,3,5,7]){for(const y of [45.8,50.6])B(.9,.8,.18,con,0,0,0,FM(i,.5,y));louv(FM(i,.5,40.6),1.6,1.4);B(.7,.5,.16,lite,0,0,0,FM(i,.5,48));}
    deckrail(ob(23.4,28.6,Z,1.9,.7),53);C(.45,.6,1.6,14,grey,26,53.9,Z);S(.85,dome,26,55.2,Z);C(.12,.2,6.4,10,grey2,24,56,Z);yard(24,55.4,3.2);yard(24,57.6,2.2);C(.35,.35,.7,12,dome,24,59.4,Z);C(.03,.05,2.4,6,rl,24,60.8,Z);
    {const r=G('radar_1',28,53.1,Z);C(.16,.24,.9,10,con,0,.45,0,r);B(.25,.3,2.6,dome,0,1,0,r);}
    stack(15,38,7);for(const e of [-1.6,1.6])satdome(20,38,Z+e*1.2,.7,gc);clutter(6,18.4,20.4,Z-3,Z+3,38.08,[con,lite]);}
  { // aft island: flying control and long-range radar
    isl(-47,-15,33,37.6);plate(ob(-45.4,-16.6,Z,3.5,1),37.55,37.68,deck2,root,0);
    const b=ob(-27,-16,Z,4.2,1.3),t=ob(-26.6,-16.6,Z,3.8,1.2),F=blk(b,t,37.6,40.8);panes(F,3,39.3,1.2);for(const i of [2,4])panes(F,i,39.3,1);panes(F,5,39.3,1.5,win,.8,.6);
    const g=[[-26,-1.6],[-24.8,-2.8],[-18.4,-2.8],[-17.2,-1.6],[-17.2,0],[-26,0]].map(p=>[p[0],Z-3.4+p[1]]),FG=blk(g,g.map((p,i)=>[p[0],p[1]-(i==1||i==2?.4:0)]),37.4,40.6);for(const i of [0,1,2])panes(FG,i,39.3,1.1,win,1.4,.86);plate(g.map((p,i)=>[p[0],p[1]-(i==1||i==2?.5:0)]),40.6,40.8,grey2,root,0);for(const x of [-24.6,-21.6,-18.6])beam([x,35.4,Z-3.5],[x,37.4,Z-5.8],.2,grey2);
    const rf=ob(-26.4,-16.8,Z,3.7,1.1);plate(rf,40.8,40.92,deck2,root,0);{const e=rf.map(p=>[p[0],40.9,p[1]]);rail([...e,e[0]],rl,1,1.6,.06);}B(3.4,.08,4.6,T,-21.4,40.96,Z);clutter(5,-19.4,-17.4,Z-2.6,Z+2.6,40.92,[con,lite]);mir(s=>{satdome(-25,40.9,Z+s*2.6,.7,gc);whip(-17.4,40.9,Z+s*3,6,rl);});
    stack(-41,37.6,6.8);
    const m=ob(-36.6,-28.6,Z,2.9,1.2),m2=ob(-34.8,-30.6,Z,1.7,.7),FM=blk(m,m2,37.6,46.4);for(const i of [1,3,5,7]){louv(FM(i,.5,40),1.5,1.3);for(const y of [42.4,44.6])B(.9,.7,.2,i%4==1?lite:con,0,0,0,FM(i,.5,y));}deckrail(ob(-35.2,-30.2,Z,2.2,.8),46.4);
    const r=G('radar_2',-32.7,46.5,Z);C(.9,1.1,1.1,16,con,0,.55,0,r);B(1.3,.8,2,grey2,-.1,1.4,0,r);const a=group(.3,3.5,0,r);a.rotation.z=.15;r.rotation.y=.5;B(.45,3.3,7.4,grey2,-.2,0,0,a);B(.2,3.1,7.2,con,.1,0,0,a);for(let i=0;i<13;i++)B(.08,3,.1,grey2,.22,0,-3.4+i*.57,a);for(let i=0;i<4;i++)B(.08,.1,7.1,grey2,.22,-1.2+i*.8,0,a);mir(s=>beam([-.5,1.6,s*.7],[-.1,2.7,s*2.4],.16,lite,r));B(.7,.7,3,grey2,-.7,.3,0,a);B(.22,.25,4.4,dome,0,1.85,0,a);
    C(.18,.3,9,10,grey2,-28.2,42,Z);yard(-28.2,43.6,2.8);yard(-28.2,45.6,1.9);C(.03,.05,2,6,rl,-28.2,47.4,Z);clutter(7,-38,-29,Z-3.2,Z-2.6,37.68,[con,lite]);clutter(7,-38,-29,Z+2.6,Z+3.2,37.68,[con,lite]);}
  // wire aerials between the masts
  mir(s=>beam([24,55.4,Z+s*2.6],[-28.2,45.6,Z+s*1.7],.05,black));
  // ---- guns on edge platforms: 76 mm forward and on both quarters, 25 mm between ----
  const spon=(x,z,r,y)=>{const s=Math.sign(z);C(r,r*.5,3,18,grey,x,y-1.6,z);C(r+.1,r+.1,.2,18,deck2,x,y-.1,z);B(r*1.7,2.4,Math.abs(z)-16,grey,x,y-1.4,s*(16+(Math.abs(z)-16)/2));const e=[];for(let i=0;i<=8;i++){const a=(-.5+i/8)*PI;e.push([x+Math.sin(a)*r*.96,y,z+s*Math.cos(a)*r*.96]);}rail(e,rl,1,1.5,.06);};
  let tn=0;const g76=(x,y,z,ry)=>{const g=G('turret_'+(++tn),x,y,z);g.rotation.y=ry;C(1.35,1.45,.35,20,con,0,.15,0,g);
    frustum([[1.75,.55],[1.1,1.15],[-1.5,1.15],[-1.75,.8],[-1.75,-.8],[-1.5,-1.15],[1.1,-1.15],[1.75,-.55]],[[.75,.35],[.35,.75],[-1.2,.75],[-1.4,.5],[-1.4,-.5],[-1.2,-.75],[.35,-.75],[.75,-.35]],.3,2.35,lite,g);B(.7,.1,.6,con,-.6,2.38,0,g);mir(s=>B(.5,.9,.1,grey2,-.8,1.1,s*1.02,g));
    const b=G('barrel_'+tn,1,1.35,0,g);b.rotation.z=.08;B(.7,.6,.45,con,.1,0,0,b);CX(.1,.15,1.4,12,con,1,0,0,b);CX(.06,.08,3.2,10,con,3,0,0,b);CX(.09,.09,.3,10,black,4.6,0,0,b);};
  [[57,18.3,-.25],[-114.6,-18.6,2.8],[-114.6,18.6,-2.8]].forEach(([x,z,r],i)=>{spon(x,z,2.5,i?25.6:26.2);g76(x,i?25.6:26.2,z,r);});
  [[66,-18.9,.9],[-68,-18.9,1.8],[-6,-18.9,1.5],[-74,18.9,-1.7]].forEach(([x,z,r])=>{spon(x,z,1.6,25.6);mg30(++tn,x,25.6,z,r,gc);});
  // ---- strike jets, true size (15.6 m by 10.7 m) ----
  const F=new THREE.Group();{const g=F;body([[-6.3,1.85,1.05,.42],[-5,1.85,1.45,.6],[-1,1.85,1.7,.72],[2,1.85,1.65,.76],[3.5,1.82,1.3,.74],[4.9,1.76,.78,.62],[6.4,1.6,.44,.38],[7.4,1.5,.14,.13],[7.75,1.47,.02,.02]],jet,g,14,2.7);
    body([[-5.4,2.3,.3,.12],[-2,2.55,.7,.32],[.8,2.72,.78,.42],[2.4,2.72,.66,.42],[3.2,2.5,.3,.2]],jet,g,12,2.4);body([[2.1,2.6,.25,.2],[2.8,2.68,.5,.48],[3.7,2.52,.52,.48],[4.8,2.15,.36,.3],[5.5,1.98,.04,.04]],canopy,g,12,2.2);
    const w=(a,y,h,m,s)=>plate(a.map(p=>[p[0],p[1]*s]),y,y+h,m,g,0);
    mir(s=>{w([[2.3,1.5],[-1,5.35],[-2.2,5.35],[-3.5,1.4]],1.95,.14,jet,s);w([[-4.2,1.1],[-6.4,3.35],[-7.4,3.35],[-7,1]],1.85,.11,jet,s);w([[-1.15,4.75],[-1.35,5.36],[-2.25,5.36],[-2.4,4.75]],1.93,.19,T,s);
      const t=group(-4.6,2.2,s*1.2,g);t.rotation.x=s*.38;extrude([[1.4,0],[-.7,2.45],[-1.9,2.45],[-1.5,0]],.11,jet,0,t,0);extrude([[-.35,2.05],[-.7,2.47],[-1.92,2.47],[-1.85,2.05]],.16,T,0,t,0);
      B(.5,.9,.45,black,2.75,1.85,s*1.3,g).rotation.y=-s*.35;CZ(.36,.36,.26,12,mats.rubber,-1.3,.36,s*1.7,g);B(.12,1,.12,white,-1.3,.9,s*1.6,g);});
    CX(.55,.72,1.1,14,con,-6.6,1.85,0,g);CZ(.27,.27,.22,12,mats.rubber,4.3,.27,0,g);B(.1,1,.1,white,4.3,.8,0,g);B(1.6,.04,1.1,jet2,.9,3.13,0,g);}
  let an=0;
  const put=(x,z,r,y=FD+.03)=>{const g=an?F.clone():F;g.name='aircraft_'+(++an);g.position.set(x,y,z);g.rotation.y=r;root.add(g);return g;};
  put(54,zc,0);[[70,11],[82,8.4]].forEach(p=>put(p[0],p[1],.62));put(94,5.4,.62);[-76,-88,-100].forEach(x=>put(x,10.4,1.0));put(-1.5,11.2,.9,FD+.13);
  const hc={body:paint(0x596268),body2:paint(0x4b5459),glass:win,dk:black,blade};
  // NH90, true size; fold=true sweeps the blades aft
  const nb=paint(0x5e676b),nb2=paint(0x4d565a),nh90=(x,y,z,ry,fold)=>{const g=G('aircraft_'+(++an),x,y,z);g.rotation.y=ry;
    body([[5.4,1.3,.06,.06],[5.3,1.3,.32,.3],[5,1.37,.75,.62],[4.2,1.55,1.05,.95],[3.2,1.78,1.2,1.22],[2.1,1.84,1.25,1.31],[-2.4,1.85,1.25,1.3],[-3.6,2.02,1.05,1.08],[-5,2.35,.6,.65],[-7,2.47,.42,.42],[-9,2.57,.28,.28],[-9.1,2.57,.04,.04]],nb,g,16,3.4);
    body([[2.5,3.1,.05,.05],[2.4,3.17,.45,.17],[1.5,3.37,1,.38],[-1.4,3.4,1.02,.4],[-2.8,3.27,.75,.32],[-4.2,3.05,.3,.15],[-4.3,3.05,.03,.03]],nb2,g,14,3);
    extrude([[-8.4,2.4],[-9.3,2.3],[-10.3,4.9],[-9.3,5]],.26,nb,0,g,.05);B(.9,.09,2.3,nb2,-9.1,2.75,1.15,g);extrude([[-9.05,4.4],[-9.25,4.97],[-10.3,4.88],[-10.12,4.4]],.32,T,0,g,0);
    mir(s=>{B(1.1,.7,.06,win,3,2.35,s*1.225,g);B(1.9,1.8,.06,nb2,.7,1.75,s*1.255,g);B(.7,.6,.08,win,.7,2.25,s*1.27,g);B(.5,.5,.06,win,-1.4,2.25,s*1.255,g);CX(.26,.3,.35,12,black,2.05,3.35,s*.62,g);CX(.32,.26,.7,12,soot,-2.9,3.35,s*.85,g);body([[-1.1,.95,.05,.05],[-1.7,.97,.42,.37],[-3.1,.97,.42,.37],[-3.9,1.05,.05,.05]],nb2,g,10,2.5,s*1.45);
      B(.14,.6,.14,con,-2.3,.6,s*1.5,g);CZ(.34,.34,.26,14,mats.rubber,-2.3,.34,s*1.6,g);CZ(.24,.24,.14,12,mats.rubber,4,.24,s*.16,g);});B(.12,.6,.12,con,4,.55,0,g);
    body([[4.95,1.9,.04,.04],[4.75,1.95,.55,.15],[4.2,2.32,.9,.28],[3.4,2.71,1,.31],[2.9,2.8,.5,.1]],win,g,12,2.6);
    const r=G('rotor_'+(++rotorN),-.1,3.75,0,g);C(.14,.2,.7,10,con,0,.2,0,r);C(.36,.4,.2,12,con,0,.5,0,r);for(let i=0;i<4;i++){const b=group(0,.52+(fold?i*.05:0),0,r);b.rotation.y=fold?PI+(i-1.5)*.11:i*PI/2+.6;B(1,.1,.16,con,.7,0,0,b);B(6.9,.06,.52,blade,4.62,-.05,0,b);}
    const t=G('rotor_'+(++rotorN),-9.75,4.6,-.3,g);for(let i=0;i<2;i++)B(.2,3.2,.06,blade,0,0,-.1,t).rotation.z=i*PI/2+.4;CZ(.12,.12,.35,8,con,0,0,0,t);};
  merlin('aircraft_'+(++an),-83,FD+.02,zc,0,hc);merlin('aircraft_'+(++an),-60,19.82,11.2,PI/2,hc,true);nh90(-37,FD+.02,zc,0);nh90(-60,FD+.02,zc,0);nh90(12,FD+.02,-13.6,0,true);nh90(26,FD+.02,-13.6,0,true);nh90(24,FD+.02,4.6,0,true);
  // ---- deck vehicles and stores at true size ----
  const tug=(x,z,r,m)=>{const g=group(x,FD,z);g.rotation.y=r;B(3.4,.7,1.7,m,0,.75,0,g);B(.9,.8,1.4,win,-.7,1.45,0,g);B(1.1,.12,1.6,m,-.7,1.9,0,g);mir(s=>{for(const e of [-1.05,1.05])CZ(.36,.36,.25,12,mats.rubber,e,.36,s*.8,g);});return g;};
  [[47,12,.3],[47,8,.1],[-20,5,1.2],[-72,3,.4],[-110,12,.8],[62,4.4,.2]].forEach(([x,z,r],i)=>tug(x,z,r,i%2?yel:grey2));
  {const g=group(-49.4+1.2,FD,2.4);g.rotation.y=.05;g.name='crane';B(7,1,2.4,yel,0,1.1,0,g);mir(s=>{for(const e of [-2.4,2.4])CZ(.55,.55,.45,14,mats.rubber,e,.55,s*1.1,g);});B(1.6,1.3,1.2,win,-1.6,2.2,-.5,g);beam([-2.6,2,.4],[4.8,2.9,.4],.4,yel,g);beam([4.7,2.9,.4],[4.7,1.4,.4],.08,black,g);}
  for(let i=0;i<5;i++){const x=-44+i*3.2,z=5.6;B(2.2,.25,1,con,x,FD+.45,z);mir(s=>CX(.17,.17,2,10,i%2?lite:dome,x,FD+.72,z+s*.25));for(const e of [-.7,.7])CZ(.2,.2,1.1,10,mats.rubber,x+e,FD+.2,z);}
  for(let i=0;i<5;i++)B(1.6,.8,.9,i%2?grey2:con,34+i*2.4,FD+.4,7);
  mir(s=>{for(let x=-112;x<60;x+=17.2)if(s<0||x<-72||x>45){for(const e of [-.35,.35])C(.15,.17,.45,10,con,x+e,FD+.2,s*17.3);B(1,.12,.4,con,x,FD+.05,s*17.3);}{const l=[];for(let x=-117;x<62;x+=6)if(s<0||x<-70||x>-50)l.push([.22,.24,.22,x,FD+.1,s*17.75]);bars(l,dome);}});
  for(const [x,z] of [[-28,-19.2],[24,-19.2],[-96,-19.2]]){beam([x,26,-18],[x,26.2,z-.2],.2,rl);C(.04,.08,8,8,rl,x,30,z);}
  B(1.6,1.8,1.4,grey2,-98,26,-18.4);C(.35,.35,.4,12,win,-98,27.1,-18.4);mir(s=>{C(.2,.26,1.2,10,con,-121,FD+.5,s*13);B(.35,.5,.8,lite,-121,FD+1.3,s*13);});C(.05,.08,4,8,rl,-121.5,FD+2,0);
  rail([[106,FD,8],[112,FD,5],[118.6,FD,.6]],rl,1.05,1.6,.06);rail([[66,FD,17.8],[84,FD,15.4],[102,FD,9.8]],rl,1.05,1.7,.06);
}});
