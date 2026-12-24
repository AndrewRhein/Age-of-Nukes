registerVehicle({ id:'uk-type45', nation:'United Kingdom', name:'Type 45 destroyer', role:'Air-defence destroyer with a giant radar ball mast', naval:true, draft:5.4, build(K){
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
  // open guard rail: posts plus two or three wires
  const rail=(pts,m,h=1.05,sp=1.6,t=.06,wires=[.5,1])=>{for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.max(1,Math.round(L/sp));
    for(let k=0;k<=n;k++){if(k==n&&i<pts.length-2)break;const f=k/n;B(t,h,t,m,lp(a[0],b[0],f),lp(a[1],b[1],f)+h/2,lp(a[2],b[2],f));}
    for(const q of wires)beam([a[0],a[1]+h*q,a[2]],[b[0],b[1]+h*q,b[2]],t*.8,m);}};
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
  const D=5.4, dk=x=>12+2.7*Math.pow(cl((x-5)/71),1.8);
  const grey=paint(0x79838a),grey2=paint(0x67727a),lite=paint(0x929ba1),deck=paint(0x363c3f),deck2=paint(0x3f4548),red=paint(0x6a2a24),black=M(0x202325),soot=M(0x17191a),white=M(0xd8dad6),off=M(0xc2c5c0),win=M(0x16222b,{roughness:.3}),brz=M(0x8a6e40,{roughness:.6}),con=M(0x5a6165),dome=M(0xb9bfc0),blade=M(0x2b2e30),rl=M(0x7d868b);
  const gc={a:con,b:lite,w:dome,k:black};
  // ---- hull: raked stem, flare forward, rising stern run ----
  const kb=t=>t<.28?4.2*Math.pow(1-t/.28,1.6):0;
  const P=(t,y)=>{const a=cl((y-D)/6.6,0,1.45),u=cl((y-kb(t))/(D-kb(t)));
    const xs=-76+cl(12-y,0,9)*.16,xb=y>D?70.6+(y-D)*.63:70.6-(D-y)*.55;
    let w=y>D?9.7+.9*Math.min(1,a):9.7*(.4+.6*Math.sqrt(1-(1-u)*(1-u))),f=1;const p=y>D?1.75+a*.85:1.35+.4*u;
    if(t>.46)f=1-Math.pow((t-.46)/.54,p);if(t<.3)f*=1-Math.pow(1-t/.3,2)*(.2-.07*a);return [lp(xs,xb,t),Math.max(w*f,.1+.22*a)];};
  const N=56,ts=[...Array(N+1)].map((_,i)=>i/N), xn=t=>lp(-76,76,t);
  const side=(ya,yb,n,m,o=0,t0=0,t1=1)=>mir(s=>{const g=[];for(let i=0;i<=N;i++){const t=lp(t0,t1,i/N),r=[];for(let j=0;j<=n;j++){const y=lp(ya(t),yb(t),j/n),[x,z]=P(t,y);r.push([x,y,s*(z+o)]);}g.push(r);}surf(g,m,root,false,s<0);});
  const dT=t=>dk(xn(t));
  {const g=ts.map(t=>{const r=[],n=9,q=j=>{const y=lp(kb(t),D-.25,j/n);return [y,P(t,y)];};for(let j=n;j>=0;j--){const [y,[x,z]]=q(j);r.push([x,y,-z]);}for(let j=0;j<=n;j++){const [y,[x,z]]=q(j);r.push([x,y,z]);}return r;});surf(g,red);}
  side(()=>D-.25,()=>D+.7,1,black);side(()=>D+.7,dT,9,grey);
  {const g=[];for(let j=0;j<=10;j++){const y=lp(kb(0),12,j/10),[x,z]=P(0,y);g.push([[x,y,z],[x,y,-z]]);}surf(g,grey);}
  surf(ts.map(t=>{const y=dT(t)-.02,[x,z]=P(t,y);return [[x,y,z],[x,y,-z]];}),deck);
  side(t=>dT(t)-1.25,t=>dT(t)-.8,1,T,.07,.012,.965);
  const hz=(x,y)=>{let lo=0,hi=1;for(let i=0;i<20;i++){const m=(lo+hi)/2;P(m,y)[0]<x?lo=m:hi=m;}return P(lo,y)[1];}, he=x=>hz(x,dk(x));
  // bow bulwark, both faces, with stiffeners
  {const bw=paint(0x79838a,{side:THREE.DoubleSide});mir(s=>{const g=[];for(let i=0;i<=14;i++){const t=lp(.86,1,i/14),y=dT(t),[x,z]=P(t,y),h=1.15*cl(i/2);g.push([[x,y-.05,s*z],[x+h*.45*i/14,y+h,s*(z+h*.1)]]);if(i>1&&i<14)B(.08,1,.3,grey2,x,y+.5,s*(z-.2));}surf(g,bw);});B(.5,1.3,1,grey,76.35,dk(76)+.45,0);}
  const wall=(s,x,y,o=.03)=>{const g=group(x,y,s*(hz(x,y)+o));g.rotation.order='YXZ';g.rotation.y=(s>0?0:PI)-s*Math.atan2(hz(x+1.5,y)-hz(x-1.5,y),3)*1;g.rotation.x=Math.atan((hz(x,y+.6)-hz(x,y-.6))/1.2);return g;};
  mir(s=>{for(let x=-70;x<=20;x+=5.5)B(.7,.35,.12,black,0,0,0,wall(s,x,8.4+(x%3)*.2)); // overboard discharges
    side; for(const x of [-58,-34,-8,18,40])B(.12,5.2,.1,grey2,0,0,0,wall(s,x,8.7));
    for(let x=-66;x<44;x+=9)CZ(.24,.24,.12,12,win,0,0,0,wall(s,x,10));
    [...'D32'].forEach((c,i)=>number(c,2.9,wall(s,46+s*(i-1)*2.4,10.2),black,white));
    for(let i=0;i<8;i++)B(.32,.14,.08,off,0,0,0,wall(s,66.5,6+i*.55));for(let i=0;i<8;i++)B(.32,.14,.08,off,0,0,0,wall(s,-70,6+i*.55));
    {const g=wall(s,64,11.4,0);B(1.7,1.5,.25,black,0,.2,0,g);B(.25,1.5,.3,con,0,-.1,.18,g);B(1.3,.28,.3,con,0,-.85,.18,g);}
    // bilge keel, shaft, brackets, propeller, rudder, stabiliser
    beam([-22,1.3,s*7.6],[24,1.3,s*7.6],.12,red,root,.9);beam([-44,2.2,s*3.4],[-67,1.65,s*4.2],.5,con);beam([-65.5,1.7,s*4.2],[-65.5,3.6,s*4.9],.3,red);beam([-65.5,1.7,s*4.2],[-65.5,3.6,s*3],.3,red);prop(s>0?'propeller_1':'propeller_2',-68,1.65,s*4.2,1.65,brz);
    extrude([[-70,.5],[-72.6,.5],[-73,4.8],[-69.6,4.8]],.4,red,s*4.2,root,.08);});
  body([[56,1.5,.1,.1],[58,1.3,.9,.9],[62,1.3,1.25,1.25],[66,1.35,1,1.1],[68,1.5,.1,.1]],red,root,14,2.2);
  number('D32',1.7,(()=>{const g=group(-75.62,9.2,0);g.rotation.y=-PI/2;return g;})(),black,white);
  mir(s=>{B(.25,1.3,2.6,black,-75.85,10.7,s*5.2);B(.3,.15,2.9,lite,-75.9,9.98,s*5.2);});B(.25,1.6,2.2,grey2,-75.7,7.2,-5.6);
  // ---- superstructure: flush with the hull, leaning in ----
  const wb=x=>he(x)-.12,TI=.85/6,sw=(x,y)=>wb(x)-TI*(y-12);
  const on=(s,x,y,o=.02)=>{const g=group(x,y,s*(sw(x,y)+o));g.rotation.order='YXZ';g.rotation.y=(s>0?0:PI)-s*Math.atan2(wb(x+1)-wb(x-1),2);g.rotation.x=-Math.atan(TI);return g;};
  const slab=(x0,x1,y0,y1,m,n=6,nose=null,k0=0)=>{const q=(y,i0)=>{const h=[];for(let i=0;i<=n;i++){const x=lp(x0,x1,i/n);h.push([x+(i==0?i0:0),sw(x,y)]);}if(nose)h.push([nose[0]-(y-y0)*nose[2],nose[1]-(y-y0)*.1]);return out(h);};return frustum(q(y0,0),q(y1,k0),y0,y1,m);};
  slab(-12,22,11.9,18,grey,6,[29,5.2,.33]);slab(-46,-27,11.9,19.4,grey,5,null,.5);slab(-27.2,-11.8,17.1,18,grey,3);slab(-27.2,-11.8,11.9,12.9,grey,3);
  frustum(out([[-27.3,6.2],[-11.7,6.2]]),out([[-27.3,6],[-11.7,6]]),12,18,grey2);
  // roof plating
  const roof=(p,y,m)=>plate(out(p),y,y+.06,m,root,0);
  roof([[-26.8,sw(-26,18)-.3],[-11.6,sw(-11,18)-.3],[22,sw(22,18)-.35],[26.6,4.4]],18,deck);roof([[-45.2,sw(-45,19.4)-.3],[-27.2,sw(-28,19.4)-.3]],19.4,deck);
  // boat bays with cradled boats, davits, overhead rail
  const rc={hull:M(0x3b4144),tube:M(0x4b5154),up:lite,win,dk:black};
  mir(s=>{rib(-19.8,14,s*8.1,s>0?0:0,rc);for(const e of [-22,-17.6]){B(.3,.7,1.9,con,e,13.3,s*8.1);beam([e,16.9,s*6.4],[e,16.9,s*10.3],.22,lite);beam([e,16.9,s*8.1],[e,14.8,s*8.1],.05,black);}
    for(const e of [-26.8,-12.2])B(.5,4.4,.5,grey,e,15,s*9.55);rail([[-26.4,12.9,s*9.9],[-12.6,12.9,s*9.9]],rl,1);B(1.2,2,.12,lite,-25.4,14,s*6.2);B(2.4,1.4,.12,con,-14.2,15.2,s*6.2);for(let i=0;i<3;i++)B(1,.6,.7,con,-14-i*1.4,13.2,s*6.8);});
  mir(s=>{ // doors, scuttles, louvres, plating joints, ladders on the flush sides
    for(const x of [-41,-30,-7,9,19]){const g=on(s,x,13.3);B(.85,1.9,.12,lite,0,0,0,g);B(.75,1.8,.16,grey2,0,0,0,g);B(.1,.1,.24,con,.25,0,0,g);}
    for(const [x,y] of [[-37,16],[-3,15.6],[3,15.6],[15,14.6]]){const g=on(s,x,y);B(2.1,1.3,.1,black,0,0,0,g);for(let i=0;i<5;i++)B(2,.1,.18,grey2,0,-.5+i*.25,0,g);}
    for(let x=-10;x<21;x+=2.4)if(Math.abs(x+3)>2&&Math.abs(x-3)>2)CZ(.2,.2,.1,12,win,0,0,0,on(s,x,16.6));
    for(const x of [-43,-33,0.2,12])B(.09,5.6,.08,grey2,0,0,0,on(s,x,15));
    for(let i=0;i<14;i++)B(.5,.05,.12,lite,0,0,0,on(s,-28.6,12.5+i*.42,.08));
    beam([-11.5,14.7,s*(sw(-11,14.7)+.06)],[21,14.7,s*(sw(21,14.7)+.06)],.08,grey2);
    rail([[-26,18.05,s*(sw(-26,18)-.15)],[-12,18.05,s*(sw(-12,18)-.15)],[3.6,18.05,s*(sw(4,18)-.15)]],rl);rail([[-45.2,19.45,s*(sw(-45,19.4)-.12)],[-28,19.45,s*(sw(-28,19.4)-.12)]],rl);
    rafts(7,-10.6,18.05,s*(sw(-6,18)-.75),dome,con,1.55);rafts(5,-44,19.45,s*(sw(-40,19.4)-.7),dome,con,1.55);});
  // ---- bridge ----
  const bB=out([[3.5,8.7],[19.4,8.7],[25,4.7]]),bT=out([[3.9,8.25],[19,8.25],[24,4.45]]);
  frustum(bB,bT,18,21.6,grey);
  const rB=out([[4,8.45],[19.3,8.45],[24.6,4.6]]);plate(rB,21.6,21.78,lite,root,0);plate(out([[4.3,8],[19,8],[24,4.3]]),21.78,21.84,deck2,root,0);
  const strip=(i,y,h,st,m,t=.1,k=.84)=>{const L=face(bB,bT,18,21.6,i,.5,y).userData.L,n=Math.floor((L-.5)/st);for(let j=0;j<n;j++)B(st*k,h,t,m,0,0,0,face(bB,bT,18,21.6,i,.5+(j-(n-1)/2)*st/L,y,.02));};
  for(const i of [1,2,3])strip(i,20.35,1.05,1.12,win);for(const i of [0,4]){const L=15.9;for(let j=0;j<7;j++)B(.95,1.05,.1,win,0,0,0,face(bB,bT,18,21.6,i,i==0?1-(1+j*1.15)/L:(1+j*1.15)/L,20.35,.02));B(.8,1.9,.12,lite,0,0,0,face(bB,bT,18,21.6,i,i==0?.25:.75,19.05,.02));B(1.8,.9,.12,con,0,0,0,face(bB,bT,18,21.6,i,i==0?.42:.58,19.5,.02));}
  for(const i of [1,2,3]){const g=face(bB,bT,18,21.6,i,.5,21,.12),L=g.userData.L;B(L,.12,.35,lite,0,0,0,g);B(L,.08,.12,grey2,0,-1.3,-.05,g);}
  mir(s=>{ // bridge wings
    B(4.2,.14,2.1,grey2,16.2,18.6,s*9);B(4.2,.95,.09,grey,16.2,19.1,s*10);for(const e of [14.1,18.3])B(.09,.95,2,grey,e,19.1,s*9);beam([16.2,18.6,s*9.9],[16.2,17.3,s*9.1],.16,grey2);C(.12,.14,1,8,con,17.4,19.15,s*9.5);CX(.28,.28,.4,12,lite,17.4,19.85,s*9.5);C(.1,.12,1.1,8,con,15.2,19.2,s*9.5);
    rail([[4.4,21.84,s*8],[18.8,21.84,s*8],[23.7,21.84,s*4.3]],rl,1);satdome(6.2,21.84,s*6.6,1.05,gc);
    const o=group(20.2,21.84,s*4.4);C(.4,.5,.8,12,con,0,.4,0,o);B(.7,.8,1.1,lite,0,1.1,0,o);mir(q=>CX(.16,.16,.1,10,win,.38,1.15,q*.28,o));
    for(let i=0;i<3;i++)B(.5,.35,.5,con,9.5+i*2.3,22,s*7);whip(12.5,21.84,s*7.6,7,rl);});
  B(3,.07,7.6,T,21.3,21.87,0);clutter(10,17,23,-3.4,3.4,21.84,[lite,con,grey2]);
  rail([[23.7,21.84,-4.3],[23.7,21.84,4.3]],rl,1);
  // ---- main mast: enclosed faceted tower ----
  const MX=11.6,oct=(h,c,x=MX)=>[[x-h,-h+c],[x-h+c,-h],[x+h-c,-h],[x+h,-h+c],[x+h,h-c],[x+h-c,h],[x-h+c,h],[x-h,h-c]];
  const m1=oct(4.5,1.2),m2=oct(3.05,.9),m3=oct(1.75,.55);
  frustum(m1,m2,21.6,29.6,grey);frustum(m2,m3,29.6,39,grey);
  plate(oct(3.5,1),29.5,29.68,grey2,root,0);{const e=oct(3.42,1).map(p=>[p[0],29.68,p[1]]);rail([...e,e[0]],rl,1,1.2,.05);}
  plate(oct(2.6,.8),34.4,34.54,grey2,root,0);{const e=oct(2.52,.8).map(p=>[p[0],34.54,p[1]]);rail([...e,e[0]],rl,.95,1.2,.05);}
  for(const i of [1,3,5,7]){const f=(y,o=.02)=>face(m1,m2,21.6,29.6,i,.5,y,o),h=(y,o=.02)=>face(m2,m3,29.6,39,i,.5,y,o);
    B(1.5,1.5,.14,lite,0,0,0,f(27.6));B(1.2,1.2,.22,con,0,0,0,f(27.6));B(.8,1.8,.12,i==1||i==5?lite:grey2,1.6,0,0,f(22.8));B(1.6,.9,.12,black,-1.2,0,0,f(24.6));for(let k=0;k<4;k++)B(1.5,.07,.2,grey2,-1.2,-.33+k*.22,0,f(24.6));
    B(1.3,1.2,.14,dome,0,0,0,h(32.3));B(.9,.7,.16,con,0,0,0,h(36.7));B(.07,7.6,.07,grey2,1,0,0,h(33.7,.05));B(.07,7.6,.07,grey2,1.2,0,0,h(33.7,.05));}
  for(let i=0;i<42;i++)B(.06,.05,.5,lite,MX-(i<20?lp(4.5,3.05,(.4+i*.38)/8):lp(3.05,1.75,(i*.38-7.6)/9.4))-.12,22+i*.38,0);
  mir(s=>{ // yardarms with aerials
    for(const [y,l,w] of [[31.4,6.2,2.7],[35.6,5.4,2]]){beam([MX+.2,y,s*w],[MX+.2,y+.35,s*(w+l)],.2,grey2);beam([MX+.2,y-1.3,s*(w+.1)],[MX+.2,y+.15,s*(w+l*.6)],.1,grey2);for(let i=0;i<4;i++){const z=s*(w+l-.15-i*1.25);C(.05,.06,i%2?1.5:.9,8,dome,MX+.2,y+.85+(i%2)*.3,z);if(i<3)C(.13,.13,.5,8,con,MX+.2,y-.05,z-s*.4);}beam([MX+.2,y,s*(w+l-.4)],[MX+1,22,s*7.4],.035,con);}
    B(1,.1,1,grey2,MX+2.2,33,s*2.4);});
  // navigation radars on brackets ahead of the mast
  {B(1.8,.12,1.4,grey2,MX+3.5,30.9,0);const r=G('radar_3',MX+3.9,31,0);C(.22,.28,.6,10,con,0,.3,0,r);B(.22,.28,2.6,dome,0,.72,0,r);}
  // ---- SAMPSON: rotating ball with two flat array faces ----
  C(1.85,1.7,.5,16,grey2,MX,39.2,0);{const e=oct(2.0,.6).map(p=>[p[0],39.45,p[1]]);rail([...e,e[0]],rl,.8,1.2,.05);}
  {const r=G('radar_1',MX,39.4,0),b=dome;C(1.25,1.4,1,18,con,0,.45,0,r);
    const g=new THREE.SphereGeometry(2.75,28,20),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);if(Math.abs(x)>2.15)p.setX(i,Math.sign(x)*(2.15+(Math.abs(x)-2.15)*.25));}g.computeVertexNormals();add(g,b,0,3.45,0,r);
    mir(s=>{CX(1.62,1.62,.08,24,lite,s*2.31,3.45,0,r);B(.06,.06,3,grey2,s*2.36,3.45,0,r);B(.06,3,.06,grey2,s*2.36,3.45,0,r);});
    C(2.78,2.78,.09,30,grey2,0,3.45,0,r).scale.set(.84,1,1);C(2.05,2.05,.1,26,grey2,0,1.62,0,r).scale.set(.96,1,1);C(.4,.6,.35,12,lite,0,6.25,0,r);C(.03,.04,1.3,6,rl,0,6.9,0,r);}
  // ---- funnel ----
  const fB=out([[-11.4,3.7],[-2,3.7]]),fT=out([[-10.6,2.7],[-3.6,2.7]]);
  frustum(fB,fT,18,27,grey);frustum(out([[-10.84,2.98],[-3.2,2.98]]),out([[-10.78,2.9],[-3.35,2.9]]),25.6,26.35,T);
  frustum(out([[-10.62,2.76],[-3.6,2.76]]),out([[-10.5,2.6],[-3.7,2.6]]),26.35,27.4,soot);
  mir(s=>{CX;C(.62,.66,1.5,14,soot,-8.6,27.8,s*1.1);C(.5,.5,.06,14,black,-8.6,28.56,s*1.1);C(.62,.66,1.3,14,soot,-6.6,27.7,s*1.1);C(.4,.42,1.2,12,con,-4.8,27.7,s*1.1);
    const i=s>0?0:2;for(const [f,y] of [[.3,20.2],[.7,20.2],[.5,23]]){const g=face(fB,fT,18,27,i,f,y,.02);B(2.5,1.7,.1,black,0,0,0,g);for(let k=0;k<7;k++)B(2.5,.09,.22,grey2,0,-.72+k*.24,0,g);}
    beam([-10,18,s*3.9],[-9.6,25,s*3.1],.16,lite);});
  for(let k=0;k<18;k++)B(.05,.05,.5,lite,-1.95-k*.17+.12*0,18.6+k*.4,0);
  for(const i of [1,3]){const g=face(fB,fT,18,27,i,.5,22,.02);B(3.4,2.2,.1,black,0,0,0,g);for(let k=0;k<8;k++)B(3.4,.09,.22,grey2,0,-.95+k*.27,0,g);}
  // ---- aft comms mast ----
  {const x=-17.6;frustum(oct(1.5,.4,x),oct(1.1,.3,x),18,24,grey);C(.32,.75,14,14,grey,x,31,0);for(const [y,l] of [[26.5,2.6],[30.5,3.4],[34.5,2.6]]){B(1.4,.1,1.4,grey2,x,y-.5,0);B(.16,.16,l*2,grey2,x,y,0);B(l*1.2,.14,.14,grey2,x,y-.1,0);mir(s=>{C(.06,.06,1.6,8,dome,x,y+.8,s*l*.95);C(.12,.12,.9,8,dome,x,y+.45,s*l*.6);C(.05,.05,1,8,con,x+s*l*.56,y+.5,0);});}
    C(.55,.55,1,14,dome,x,38.4,0);C(.03,.05,2.6,6,rl,x,40.1,0);for(let i=0;i<24;i++)B(.05,.05,.42,lite,x+.8-i*.014,24.6+i*.45,0);}
  // ---- long-range radar house and antenna ----
  const hB=oct(3.3,.8,-31.5),hT=oct(2.7,.7,-31.5);frustum(hB,hT,19.4,23.2,grey);plate(oct(3.05,.8,-31.5),23.1,23.24,grey2,root,0);{const e=oct(2.95,.8,-31.5).map(p=>[p[0],23.24,p[1]]);rail([...e,e[0]],rl,.95,1.2,.05);}
  for(const i of [1,3,5,7]){B(.8,1.8,.12,lite,.9,0,0,face(hB,hT,19.4,23.2,i,.5,20.4,.02));B(1.3,.8,.12,con,-.9,0,0,face(hB,hT,19.4,23.2,i,.5,21.8,.02));}
  {const r=G('radar_2',-31.5,23.2,0);C(1,1.25,1.3,16,con,0,.65,0,r);B(1.5,.9,2.2,grey2,-.2,1.7,0,r);const a=group(.35,3.9,0,r);a.rotation.z=.17;B(.5,3.7,8.2,black,.1,0,0,a);B(.24,3.9,8.4,grey2,-.3,0,0,a);for(let i=0;i<16;i++)B(.1,3.6,.12,con,.4,0,-3.9+i*.52,a);for(let i=0;i<5;i++)B(.08,.08,8.1,con,.44,-1.5+i*.75,0,a);mir(s=>{beam([-.7,1.9,s*.8],[-.35,3.2,s*2.8],.18,lite,r);beam([-.7,1.9,s*.4],[-.7,4.9,s*1.2],.14,lite,r);});B(.8,.6,3.4,grey2,-.75,.4,0,a);B(.3,.3,5,dome,-.1,2.1,0,a);}
  // hangar roof
  B(4.2,.07,12,T,-42.6,19.49,0);clutter(18,-40,-36,-6.5,6.5,19.46,[lite,con,grey2]);mir(s=>{satdome(-37.6,19.46,s*5.6,1.05,gc);whip(-44.6,19.46,s*7,8,rl);whip(-27.9,19.46,s*7.6,8,rl);});
  // hangar face: roller door, control window, side doors
  {const x=-46.06;B(.2,5.9,7.6,grey2,x,15.1,-1.4);for(let i=0;i<14;i++)B(.12,.08,7.5,con,x-.12,12.4+i*.42,-1.4);mir(s=>B(.35,6.2,.3,lite,x,15.1,-1.4+s*3.95));B(.5,.4,8.6,lite,x-.05,18.2,-1.4);B(.5,1.2,2.6,win,x-.05,17.2,5.2);B(.7,.14,3,lite,x-.15,17.95,5.2);B(.6,.14,3,lite,x-.15,16.45,5.2);B(.16,1.9,.85,lite,x,13.1,5.2);B(.16,1.9,.85,lite,x,13.1,-7.6);B(.3,.3,9,con,x+.25,18.9,-.5);for(let i=0;i<5;i++)B(.25,.22,.3,dome,x+.02,18.75,-4+i*1.8);for(const z of [7.4,-6.4])for(let i=0;i<12;i++)B(.1,.05,.45,lite,x+(.6+i*.5)/15-.04,12.5+i*.5,z);mir(s=>B(.3,.9,.6,con,x-.1,14.6,s*8.2));}
  // ---- flight deck ----
  const mk=(w,d,m,x,z,r=0,y=12)=>{const o=B(w,.05,d,m,x,y+.03,z);o.rotation.y=r;return o;}, FX=-61;
  surf([...Array(13)].map((_,i)=>{const x=lp(-75.7,-46.3,i/12),z=he(Math.max(x,-75.9))-.35;return [[x,12.02,z],[x,12.02,-z]];}),deck2);
  ring(4.1,.13,off,FX,12.07,0);ring(6.4,.17,T,FX,12.07,0);mk(26,.16,off,-60.8,0);mk(.18,15.6,off,FX+3.4,0);mk(.2,16.4,off,-48.2,0);mk(.2,16.2,off,-74.6,0);mk(1.1,16,T,-75,0);
  mir(s=>{for(let i=0;i<9;i++)mk(1.9,.14,off,-73.4+i*3,s*(he(-73.4+i*3)-.9));mk(9.5,.14,off,-52.6,s*4.6,s*.3);});
  number('32',2.2,(()=>{const g=group(-71.6,12.06,-5.4);g.rotation.set(-PI/2,0,-PI/2);return g;})(),black,off);
  for(let i=0;i<4;i++)for(const s of [1,-1])C(.12,.12,.06,8,con,-68+i*4.6,12.06,s*5.8);
  mir(s=>{for(let i=0;i<14;i++){const x=-75+i*2.1,z=he(x),x2=x+2.1,z2=he(x2);beam([x,11.75,s*z],[x,12,s*(z+1.25)],.07,rl);if(i<13){beam([x,12,s*(z+1.25)],[x2,12,s*(z2+1.25)],.06,rl);beam([x,11.9,s*(z+.8)],[x2,11.9,s*(z2+.8)],.04,rl);beam([x,11.8,s*(z+.4)],[x2,11.8,s*(z2+.4)],.04,rl);}}});
  rail([[-75.7,12,-8.7],[-75.7,12,-3]],rl);rail([[-75.7,12,3],[-75.7,12,8.7]],rl);
  merlin('aircraft_1',-60.6,12.06,0,0,{body:paint(0x68737a),body2:paint(0x5a656c),glass:win,dk:black,blade});
  // ---- 4.5-inch gun ----
  {const x=54.2,y=dk(x)-.05;C(2.1,2.25,.4,24,grey2,x,y+.2,0);const g=G('turret_1',x,y+.4,0);
    frustum([[-2.5,-1.15],[-1.9,-1.6],[1,-1.6],[2,-.8],[2,.8],[1,1.6],[-1.9,1.6],[-2.5,1.15]],[[-2.1,-.75],[-1.6,-1],[.1,-1],[.75,-.5],[.75,.5],[.1,1],[-1.6,1],[-2.1,.75]],0,2.5,grey,g);B(1.3,.1,1.1,lite,-.9,2.52,0,g);B(.7,.12,.7,con,-.9,2.6,0,g);B(.8,.05,1.9,T,.1-.35,2.54,0,g);mir(s=>{B(.8,1.3,.1,grey2,-1.2,1,s*1.42,g).rotation.x=-s*.23;});
    const b=G('barrel_1',1.05,1.35,0,g);b.rotation.z=.06;B(.9,.95,.75,grey2,.2,0,0,b);CX(.17,.26,1.5,14,grey,1.3,0,0,b);CX(.1,.14,4.6,14,con,4.2,0,0,b);CX(.15,.15,.55,14,con,6.6,0,0,b);}
  // ---- missile silo: 48 closed cells in six modules ----
  {const x0=33.6,x1=45.4,y=dk(39)-.4,yt=y+2.6;const b0=[[x0-.5,-5.4],[x1+.5,-5.4],[x1+.5,5.4],[x0-.5,5.4]],b1=[[x0,-4.9],[x1,-4.9],[x1,4.9],[x0,4.9]];frustum(b0,b1,y,yt,grey);B(11.5,.06,9.5,deck2,39.5,yt+.02,0);let h=0;
    for(let i=0;i<2;i++)for(let j=0;j<3;j++){const cx=36.7+i*5.6,cz=(j-1)*3.05;B(4.7,.12,2.7,grey2,cx,yt+.09,cz);B(4.3,.08,.36,black,cx,yt+.17,cz);
      for(let a=0;a<4;a++)mir(s=>{const g=G('hatch_'+(++h),cx-1.7+a*1.13,yt+.15,cz+s*1.22);B(.98,.13,.92,lite,0,.07,-s*.48,g);B(.5,.07,.12,con,0,.16,-s*.3,g);});}
    mir(s=>{rail([[x0+.1,yt,s*4.85],[x1-.1,yt,s*4.85]],rl,1);for(const x of [35,38.4,42,44.4])B(.8,1.4,.1,grey2,x,y+1.4,s*5.17).rotation.x=-s*.19;});for(let i=0;i<6;i++)B(.1,.06,.6,lite,x0-.45+i*.08,y+.5+i*.38,2);}
  // ---- anti-ship missile tubes, two quads crossed, in front of the bridge ----
  mir(s=>{const X=s>0?30.2:31.9;for(let i=0;i<2;i++)for(let j=0;j<2;j++){const g=group(X+i*.72,dk(30)+1.5+j*.72,s*1.9);g.rotation.x=-s*.3;CZ(.31,.31,4.3,14,lite,0,0,0,g);for(const e of [-2.1,0,2.1])CZ(.35,.35,.14,14,grey2,0,0,e,g);}
    for(const e of [.4,3.3]){beam([X-.4,dk(30)-.1,s*e],[X-.4,dk(30)+1+e*.3,s*e],.14,grey2);beam([X+1.1,dk(30)-.1,s*e],[X+1.1,dk(30)+1+e*.3,s*e],.14,grey2);B(1.6,.12,.14,grey2,X+.35,dk(30)+.85+e*.27,s*e);}});
  // ---- side guns on small platforms ----
  mir(s=>{const z=s*8.05;C(1.5,1.6,.8,16,grey2,-1,18.4,s*7.2);ciws(s>0?2:3,-1,18.8,s*7.2,-s*1.2,gc);B(3,.16,2.6,grey2,-15.6,18.6,s*8);C(.8,.9,.6,12,con,-15.6,18.3,s*8);mg30(s>0?4:5,-15.6,18.68,s*8,-s*1.1,gc);
    // decoy launchers and torpedo-decoy boxes
    for(const x of [27.2]){const g=group(x-2.4,18.06,s*3.2);B(1.2,.5,1.2,con,0,.25,0,g);for(let i=0;i<6;i++)C(.09,.09,1,8,lite,-.35+(i%3)*.35,.9,s*(i<3?-.25:.25),g).rotation.x=s*.6;}});
  clutter(26,-26,-13,-5.4,5.4,18.06,[lite,con,grey2]);clutter(14,-1.4,2.8,-5,5,18.06,[lite,con,grey2]);
  // ---- foredeck ----
  mir(s=>{const e=[];for(const x of [29,34,39,44,49,54,59,63])e.push([x,dk(x),s*(he(x)-.12)]);rail(e,rl,1.05,1.6);
    for(const x of [62.5]){C(.45,.55,.8,14,con,x,dk(x)+.4,s*1.7);C(.6,.6,.12,14,grey2,x,dk(x)+.82,s*1.7);beam([x+.5,dk(x)+.1,s*1.7],[70.5,dk(70)+.12,s*.9],.16,black);}
    for(const x of [32,47,58,66,69.5]){const z=s*(he(x)-.75),y=dk(x);mir(q=>{C(.15,.17,.55,10,black,x+q*.4,y+.26,z);});B(1.4,.1,.45,con,x,y+.04,z);}
    for(const x of [-74.6,-49]){const z=s*(he(x)-.6);mir(q=>C(.14,.16,.45,10,black,x+q*.35,12.22,z));}
    // breakwater
    beam([61,dk(60)+.4,s*.1],[58.6,dk(58.6)+.35,s*4.7],.1,grey,root,.95);for(let i=1;i<5;i++)B(.5,.7,.06,grey2,60.7-i*.5,dk(60)+.3,s*i*.95);
    C(.6,.6,.9,12,lite,48.6,dk(48)+.4,s*3.6).rotation.x=PI/2;mir(q=>B(1,1.2,.08,con,48.6,dk(48)+.5,s*3.6+q*.55));});
  clutter(8,47,51,-3,3,dk(49),[con,grey2,lite]);clutter(10,63.4,68,-1,1,dk(65),[con,grey2]);clutter(12,30,45,6.3,7.4,dk(38),[con,grey2]);clutter(12,30,45,-7.4,-6.3,dk(38),[con,grey2]);
  mk(.7,10.4,T,57.2,0,0,dk(57.2)+.03);
  C(.05,.09,3.6,8,rl,74.6,dk(75)+1.7,0);C(.05,.08,3.4,8,rl,-75.3,13.7,0);
}});
