// INS Vikrant (R11). 1 unit = 1 m, true proportions: 262 m long, 62.5 m across the flight deck.
registerVehicle({id:'in-vikrant',nation:'India',name:'Vikrant (R11)',role:'Ski-jump aircraft carrier',naval:true,draft:8.4,build(K){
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
  const satdome=(x,y,z,r,c)=>{C(r*.6,r*.7,.7,12,c.a,x,y+.3,z);S(r,c.w,x,y+.5+r*.9,z);};
  const D=8.4, GY=17.4, FD=25.6;
  const grey=paint(0x7d878c),grey2=paint(0x666f75),lite=paint(0x929b9f),deck=paint(0x33393c),deck2=paint(0x3d4346),pad=paint(0x43494c),red=paint(0x6a2a24),black=M(0x1d2022),soot=M(0x17191a),white=M(0xd8dad6),off=M(0xc2c5c0),yel=M(0xb09a48),win=M(0x16222b,{roughness:.3}),brz=M(0x8a6e40,{roughness:.6}),con=M(0x565d61),dome=M(0xb9bfc0),blade=M(0x2b2e30),rl=M(0x737c81),tyre=M(0x25292b),jet=paint(0x566169),jet2=paint(0x495359),canopy=M(0x2a2a22,{roughness:.25}),green=paint(0x4a5038),green2=paint(0x3d4330);
  const shell=paint(0xa4aeb2,{emissive:new THREE.Color(.046,.053,.057)});
  // many small bars as one mesh: [w,h,d,x,y,z]
  const bars=(l,m,pa=root)=>{const v=[],n=[],uv=[],U0=UB.toNonIndexed(),p=U0.attributes.position,q=U0.attributes.normal;for(const b of l)for(let i=0;i<p.count;i++){v.push(p.getX(i)*b[0]+b[3],p.getY(i)*b[1]+b[4],p.getZ(i)*b[2]+b[5]);n.push(q.getX(i),q.getY(i),q.getZ(i));uv.push(0,0);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return add(g,m,0,0,0,pa);};
  const rail=(pts,m,h=1.05,sp=1.6,t=.06)=>{const l=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.max(1,Math.round(L/sp));
    for(let k=0;k<=n;k++)l.push([t,h,t,lp(a[0],b[0],k/n),lp(a[1],b[1],k/n)+h/2,lp(a[2],b[2],k/n)]);for(const q of [.5,1])beam([a[0],a[1]+h*q,a[2]],[b[0],b[1]+h*q,b[2]],t*.8,m);}bars(l,m);};
  const gc={a:con,b:lite,w:dome,k:black};
  // ---- hull ----
  const kb=t=>t<.24?5.4*Math.pow(1-t/.24,1.6):0;
  const P=(t,y)=>{const a=cl((y-D)/(GY-D)),u=cl((y-kb(t))/(D-kb(t)));const xs=-129+cl(14-y,0,14)*.25,xb=y>D?113.5+12.5*a:113.5-(D-y)*.3;
    let w=y>D?16.6+1.2*a:16.6*(.45+.55*Math.sqrt(1-(1-u)*(1-u))),f=1;const p=y>D?1.85+a*.75:1.4+.45*u;
    if(t>.46)f=1-Math.pow((t-.46)/.54,p);if(t<.28)f*=1-Math.pow(1-t/.28,2)*(.24-.12*a);return [lp(xs,xb,t),Math.max(w*f,.2+1.3*a*a)];};
  const N=60,ts=[...Array(N+1)].map((_,i)=>i/N);
  const side=(ya,yb,n,m)=>mir(s=>surf(ts.map(t=>[...Array(n+1)].map((_,j)=>{const y=lp(ya,yb,j/n),[x,z]=P(t,y);return [x,y,s*z];})),m,root,false,s<0));
  surf(ts.map(t=>{const r=[],n=9,q=j=>{const y=lp(kb(t),D-.4,j/n);return [y,P(t,y)];};for(let j=n;j>=0;j--){const [y,[x,z]]=q(j);r.push([x,y,-z]);}for(let j=0;j<=n;j++){const [y,[x,z]]=q(j);r.push([x,y,z]);}return r;}),red);
  side(D-.4,D+.9,1,black);side(D+.9,GY,9,shell);
  surf([...Array(11)].map((_,j)=>{const y=lp(kb(0),GY,j/10),[x,z]=P(0,y);return [[x,y,z],[x,y,-z]];}),grey);
  const hz=(x,y)=>{let lo=0,hi=1;for(let i=0;i<20;i++){const m=(lo+hi)/2;P(m,y)[0]<x?lo=m:hi=m;}return P(lo,y)[1];};
  const wall=(s,x,y,o=.05)=>{const g=group(x,y,s*(hz(x,y)+o));g.rotation.order='YXZ';g.rotation.y=(s>0?0:PI)-s*Math.atan2(hz(x+2,y)-hz(x-2,y),4);g.rotation.x=Math.atan((hz(x,y+1)-hz(x,y-1))/2);return g;};
  body([[99,2.9,.2,.2],[103,2.7,1.7,2.2],[110,2.8,2.1,2.75],[116,3.2,1.5,2],[118.8,3.5,.1,.1]],red,root,16,2.2);
  // ---- flight deck outline: half breadth each side against x ----
  const pw=(L,x)=>{if(x<=L[0][0])return L[0][1];for(let i=1;i<L.length;i++)if(x<=L[i][0])return lp(L[i-1][1],L[i][1],(x-L[i-1][0])/(L[i][0]-L[i-1][0]));return L[L.length-1][1];};
  const band=paint(0x6c767b);
  const LF=[46,60], LA=[-48,-34], inL=x=>(x>=LF[0]&&x<=LF[1])||(x>=LA[0]&&x<=LA[1]);
  const EE={'1':[[-131,13],[-126,19],[-112,25],[-90,28.6],[-60,30.6],[-48.01,30.8],[-48,20.5],[-34,20.5],[-33.99,31],[45.99,31],[46,20.5],[60,20.5],[60.01,29.6],[66,27.4],[80,19.6],[96,15.6],[131,12.6]],'-1':[[-131,21],[-122,26],[-95,28],[-50,31],[36,31.5],[42,29.8],[64,20.5],[86,16],[131,12.6]]};
  const ed=(s,x)=>pw(EE[s],x), ea=(s,x)=>Math.atan2(ed(s,x+1)-ed(s,x-1),2);
  mir(s=>{const xs=[...new Set([...EE[s].map(q=>q[0]),...[...Array(53)].map((_,i)=>-130+i*5)])].sort((a,b)=>a-b).filter(x=>x<=131);
    surf(xs.map(x=>{const X=cl(x,-128.7,125.6),h=hz(X,GY),e=ed(s,x)-.6,yb=inL(x)?GY+.05:x>90?lp(20.8,23.4,(x-90)/41):20.8;return [[X,GY-.05,s*(h-.02)],[x,yb,s*e]];}),shell,root,false,s<0);
    surf(xs.map(x=>{const e=ed(s,x)-.6,yb=inL(x)?GY+.05:x>90?lp(20.8,23.4,(x-90)/41):20.8;return [[x,yb,s*e],[x,FD-1,s*e]];}),band,root,false,s<0);});
  surf([[[125.6,GY-.05,1.5],[125.6,GY-.05,-1.5]],[[131,23.4,12],[131,23.4,-12]],[[131,FD-.9,12],[131,FD-.9,-12]]],shell,root,false,true);
  surf([[[-128.7,GY-.05,15.4],[-128.7,GY-.05,-15.4]],[[-131,20.8,12.4],[-131,20.8,-20.4]],[[-131,FD-.9,12.4],[-131,FD-.9,-20.4]]],band);
  const DO=[...EE[1],...EE[-1].slice().reverse().map(q=>[q[0],-q[1]])];
  plate(DO,FD-1.1,FD,deck,root,0);
  const run=(s,x0,x1,o,y,t,m,h=t)=>{const X=[x0,...EE[s].map(q=>q[0]).filter(x=>x>x0+.1&&x<x1-.1),x1];for(let i=0;i<X.length-1;i++){const a=X[i],b=X[i+1];if(inL((a+b)/2)&&s>0||b-a<.1)continue;const e=.02;beam([a,y,s*(ed(s,a+e)+o)],[b,y,s*(ed(s,b-e)+o)],t,m,root,h);}};
  const eg=(s,x,y,o=0)=>{const g=group(x,y,s*(ed(s,x)-.6+o));g.rotation.y=(s>0?0:PI)-s*ea(s,x);return g;};
  // nets, edge coaming and the painted stripe
  mir(s=>{run(s,-131,131,.05,FD-.75,.2,T,.62);run(s,-131,86,.03,FD-.05,.24,lite,.3);for(const [o,y] of [[.6,-.75+.25],[1.15,-.4],[1.7,-.2]])run(s,-131,88,o,FD+y,.08,rl);
    for(let x=-129;x<88;x+=3.6)if(!(s>0&&inL(x)))beam([x,FD-.7,s*(ed(s,x)-.1)],[x,FD-.2,s*(ed(s,x)+1.7)],.12,rl);});
  B(.24,.62,32.6,T,-131.15,FD-.75,-4);for(let z=-19;z<12;z+=3)beam([-131,FD-.7,z],[-132.6,FD-.2,z],.12,rl);for(const o of [.8,1.6])B(.08,.08,33,rl,-131-o,FD-.45+o*.12,-4);
  // ---- gallery deck details on the vertical band, boat bays, rafts
  const louv=(g,w,h)=>{B(w,h,.14,black,0,0,0,g);bars([...Array(Math.round(h/.3))].map((_,q)=>[w,.1,.3,0,-h/2+.15+q*.3,0]),grey2,g);}, door=g=>{B(1,2.1,.16,lite,0,0,0,g);B(.88,1.95,.22,grey2,0,0,0,g);};
  mir(s=>{const bay=s>0?[-76,8]:[-60,18], sp0=s>0?[-62,-104,76]:[-86,-110,58];
    for(let x=-124;x<84;x+=4.1){if(bay.some(b=>Math.abs(x-b)<8)||(s>0&&(x>-51&&x<-31||x>43&&x<63))||sp0.some(b=>Math.abs(x-b)<6))continue;const g=eg(s,x,22.7),k=R();
      if(k<.28)louv(g,2.2,1.4);else if(k<.5)door(g);else if(k<.72)B(1.1,.7,.16,win,0,.4,0,g);else{B(3.6,.14,1.5,grey2,0,-1.35,.7,g);for(const q of [-.8,.8]){CX(.34,.34,1.35,12,dome,q,-.9,.8,g);}}}
    run(s,-128,84,-.45,21.1,.2,grey2);run(s,-128,84,-.45,23.95,.12,grey2);
    for(const x of bay){const g=eg(s,x,22.4);B(11.5,3.3,.3,black,0,0,0,g);B(12.2,.3,.5,lite,0,1.75,.05,g);B(12.2,.3,2.6,grey2,0,-1.75,1.2,g);for(const e of [-6,6])B(.3,3.6,.5,lite,e,0,.05,g);
      const r=rib(0,-1.4,1.4,0,{hull:M(0x3b4144),tube:con,up:lite,win,dk:black},g);r.scale.setScalar(1.15);for(const e of [-2.6,2.6]){beam([e,1.6,0],[e,1.6,1.8],.22,lite,g);beam([e,1.6,1.6],[e,-.7,1.6],.07,black,g);}rail([[-6,-1.6,2.4],[6,-1.6,2.4]].map(q=>{g.updateMatrixWorld(true);const v=g.localToWorld(V(q));return [v.x,v.y,v.z];}),rl,1,1.6);}
    for(let x=-118;x<100;x+=9){const a=ed(s,x)-.7,X=cl(x,-124,122);if(s>0&&inL(x))continue;beam([X,GY-.1,s*(hz(X,GY)+.05)],[x,20.75,s*a],.18,grey2,root,.35);}
    // shell detail
    for(const x of [-104,-72,-36,-4,30,56])B(.18,7.6,.14,grey2,0,0,0,wall(s,x,13));
    for(let x=-112;x<=84;x+=7)CZ(.28,.28,.14,12,win,0,0,0,wall(s,x,15.6));for(let x=-108;x<=70;x+=12)B(.9,.5,.16,black,0,0,0,wall(s,x,11.6));
    for(const x of [-96,-14,22]){const g=wall(s,x,13);B(2.6,2.8,.14,lite,0,0,0,g);B(2.4,2.6,.2,grey2,0,0,0,g);}
    for(const x of [-120,-113,88,96,104]){const g=wall(s,x,15.6);B(3.2,1.6,.16,black,0,0,0,g);B(3.5,.16,.34,lite,0,-.9,0,g);}
    {const g=wall(s,102,12.2,0);B(2.6,2.4,.35,black,0,.4,0,g);B(.36,2.4,.5,con,0,-.2,.25,g);B(2.1,.45,.5,con,0,-1.4,.25,g);}
    number('R11',3.6,wall(s,78,13.6),black,white);
    for(let i=0;i<9;i++){B(.45,.2,.14,off,0,0,0,wall(s,109,D+.9+i*.7));B(.45,.2,.14,off,0,0,0,wall(s,-124,D+.9+i*.6));}
    beam([-46,2.4,s*14.6],[44,2.4,s*14.6],.25,red,root,1.6);beam([-76,3.6,s*6.4],[-106,2.95,s*7],1,con);beam([-105,3.2,s*7],[-105,6.4,s*8.4],.55,red);beam([-105,3.2,s*7],[-105,6.4,s*5.6],.55,red);prop(s>0?'propeller_1':'propeller_2',-108.5,2.9,s*7,2.8,brz);
    extrude([[-113,.7],[-118,.7],[-118.6,7.4],[-112,7.4]],.7,red,s*7,root,.12);});
  // stern: mooring openings, platform, number
  for(const z of [-9.5,0,9.5]){B(.5,2.6,6.4,black,-129,15.2,z);B(1.2,.22,7,lite,-129.3,13.8,z);rail([[-129.8,13.9,z-3.4],[-129.8,13.9,z+3.4]],rl,1.05,1.4,.08);C(.35,.45,.8,12,con,-129.3,14.3,z+1.6);}
  number('R11',2.2,(()=>{const g=group(-128.55,11.6,0);g.rotation.y=-PI/2;return g;})(),black,white);
  B(.3,1.4,20,black,-131.05,23,-4);for(let z=-13;z<=5;z+=2.6)B(.4,1.5,.3,grey,-131.1,23,z);B(.3,.2,30,lite,-131.05,22.1,-4);
  // ---- ski-jump across the full bow ----
  const RX=84,RL=47,rh=x=>6.3*Math.pow(cl((x-RX)/RL),1.7);
  {const X=[...Array(25)].map((_,i)=>RX+RL*i/24);surf(X.map(x=>[[x,FD+rh(x)+.06,ed(1,x)],[x,FD+rh(x)+.06,-ed(-1,x)]]),deck2);
    mir(s=>{surf(X.map(x=>[[x,FD-.6,s*(ed(s,x)-.02)],[x,FD+rh(x)+.06,s*(ed(s,x)-.02)]]),band,root,false,s<0);for(let x=92;x<130;x+=5.2){const h=rh(x);B(.22,h,.24,grey2,x,FD+h/2-.1,s*ed(s,x));}
      for(let i=0;i<12;i++){const a=RX+RL*i/12,b=RX+RL*(i+1)/12;beam([a,FD+rh(a)+.1,s*(ed(s,a)-.05)],[b,FD+rh(b)+.1,s*(ed(s,b)-.05)],.3,lite,root,.3);beam([a,FD+rh(a)+.12,s*(ed(s,a)-1.3)],[b,FD+rh(b)+.12,s*(ed(s,b)-1.3)],.5,T,root,.1);if(i<11)beam([a,FD+rh(a)-.25,s*(ed(s,a)+1)],[b,FD+rh(b)-.25,s*(ed(s,b)+1)],.08,rl);}
      for(let x=88;x<128;x+=4)beam([x,FD+rh(x)-.5,s*(ed(s,x)-.1)],[x,FD+rh(x)-.25,s*(ed(s,x)+1)],.1,rl);});
    surf([[[131,FD-.9,12.55],[131,FD-.9,-12.55]],[[131,FD+6.36,12.55],[131,FD+6.36,-12.55]]],band,root,false,true);B(.35,.5,25.3,lite,131.05,FD+6.1,0);for(let i=0;i<9;i++)B(.22,6.6,.3,grey2,131.05,FD+2.7,-11.2+i*2.8);B(.25,.3,25,grey2,131.05,FD+2,0);for(const z of [-7,0,7])B(.2,1.6,3,black,131.05,FD+.6,z);}
  // a stripe on the deck that also follows the ramp
  const st=(xa,za,xb,zb,w,m,u=.11)=>{const n=xb>RX?14:1,r=[],a=Math.atan2(zb-za,xb-xa),nx=-Math.sin(a)*w/2,nz=Math.cos(a)*w/2;for(let i=0;i<=n;i++){const x=lp(xa,xb,i/n),z=lp(za,zb,i/n);r.push([[x+nx,FD+rh(x)+u,z+nz],[x-nx,FD+rh(x)+u,z-nz]]);}return surf(r,m);};
  const mk=(w,d,m,x,z,r=0,u=.1,p=root)=>{const o=B(w,.08,d,m,x,(p==root?FD:0)+u,z,p);o.rotation.y=r;return o;};
  // ---- angled landing strip
  const L0=group(-44,FD,-10.4);L0.rotation.y=.118;
  mk(166,21,pad,0,0,0,-.01,L0);mir(s=>{mk(168,.3,off,0,s*10.4,0,.1,L0);});for(let x=-80;x<82;x+=6)mk(3.6,.4,off,x,0,0,.1,L0);
  for(let i=0;i<16;i++)mk(R(14,44),R(.18,.42),tyre,R(-58,44),(i%2?1:-1)*R(1.3,2.7),R(-.012,.012),.035+.002*i,L0);for(let i=0;i<8;i++)mk(4,.6,off,-80,-9+i*2.57,0,.1,L0);
  [-47,-36,-25].forEach(x=>{C(.06,.06,24,8,black,x,.16,0,L0).rotation.x=PI/2;mir(s=>{B(1.2,.3,.7,con,x,.14,s*12.1,L0);});});mk(1.4,.35,yel,-52,10.9,0,.1,L0);
  // ---- take-off runs and blast deflectors
  st(-72,-7,84,0,.32,off,.16);st(84,0,130.8,0,.32,off,.16);st(-14,9.6,84,0,.32,off,.16);mir(s=>{st(84,s*4.6,130.6,s*4.6,.2,off,.15);st(-10,s*4.8+9.2,84,s*4.6,.16,off,.15);});
  for(let i=0;i<9;i++){const x=R(80,108);st(x,(i%2?1:-1)*R(1.3,2.4),x+R(12,22),(i%2?1:-1)*R(1.3,2.4),.24,tyre,.1);}for(let i=0;i<8;i++){const x=R(-6,40),z=9-(x+14)*.095;mk(R(12,30),.25,tyre,x,z+(i%2?1:-1)*R(1.3,2.4),.097,.04);}
  for(const [x,z,r] of [[-84,-7.6,-.045],[-26,10.6,.097]]){mk(4.6,9.5,con,x,z,r,0);mk(4.2,9.1,deck2,x,z,r,.03);for(let i=0;i<4;i++)mk(4.3,.12,con,x,z-3.4+i*2.3,r,.05);for(const e of [2.6,-2.6])mk(.16,9.6,yel,x+e,z,r,.08);}
  st(-124,13,-60,11.8,.16,yel);st(-60,11.8,40,16.6,.16,yel);for(const x of [46.3,59.7])mk(.16,9,yel,x,26,0,.1);
  number('11',6.4,(()=>{const g=group(74,FD+.07,-9.5);g.rotation.x=-PI/2;return g;})(),black,off);
  for(const [x,z] of [[-104,-20],[52,-16],[-14,-24]]){ring(4,.13,off,x,FD+.17,z);mk(.16,5,off,x,z,0,.12);mk(5,.16,off,x,z,0,.13);}
  mk(1.4,28,T,-129.6,-4);mk(24,.7,T,10,16.4);for(let i=0;i<26;i++){const x=R(-120,78),z=R(-24,16);mk(R(.8,2.2),R(.8,2),i%3?deck2:con,x,z,0,-.02+i*.001);}
  for(let x=-122;x<80;x+=7)for(let z=-20;z<16;z+=6)if((x*7+z*3)%5==1)C(.13,.13,.06,8,black,x,FD+.03,z);
  // ---- lifts ----
  const lift=(n,X,y)=>{const x=(X[0]+X[1])/2,g=G('elevator_'+n,x,y,26);B(13.8,.8,10.6,deck2,0,-.4,0,g);for(const e of [-1,1]){B(13.8,.06,.25,yel,0,.02,e*5.1,g);B(.25,.06,10.4,yel,e*6.7,.02,0,g);B(.35,.6,10.8,grey2,e*4.4,-1,0,g);}B(13.8,.4,.4,lite,0,-.3,5.4,g);
    B(12.4,5.6,.5,black,x,20.7,20.1);B(13.6,.5,.9,lite,x,23.8,20.2);for(const e of [-1,1]){B(.7,7.6,1,lite,x+e*6.7,21,20.4);beam([x+e*6.4,n==1?17.6:16.9,17],[x+e*6.4,n==1?24.6:17,n==1?29:30.4],.4,grey2);beam([x+e*6.6,FD-.6,20.9],[x+e*6.6,17.4,20.9],.18,black);}if(n==2)beam([x-6.5,16.95,30.2],[x+6.5,16.95,30.2],.4,grey2);return g;};
  lift(1,LF,FD+.02);{const g=lift(2,LA,18.2);rail([[-47.6,18.2,31],[-34.4,18.2,31]],rl,1.05,1.5);}
  // ---- island ----
  const Z=23.4;
  const ob=(x0,x1,z,h,c)=>[[x0,z-h+c],[x0+c,z-h],[x1-c,z-h],[x1,z-h+c],[x1,z+h-c],[x1-c,z+h],[x0+c,z+h],[x0,z+h-c]];
  const blk=(b,t,y0,y1,m=grey)=>{frustum(b,t,y0,y1,m);return (i,f,y,o=.03)=>face(b,t,y0,y1,i,f,y,o);};
  const deckrail=(p,y,m=grey2)=>{plate(p,y-.12,y+.12,m,root,0);const c=p.reduce((s,q)=>[s[0]+q[0]/p.length,s[1]+q[1]/p.length],[0,0]),e=p.map(q=>[q[0]+Math.sign(c[0]-q[0])*.15,y+.12,q[1]+Math.sign(c[1]-q[1])*.15]);rail([...e,e[0]],rl,1.05,1.8,.08);};
  const panes=(F,i,y,st,m=win,h=1.15,k=.84)=>{const L=F(i,.5,y).userData.L,n=Math.max(1,Math.floor((L-.3)/st));for(let j=0;j<n;j++)B(st*k,h,.14,m,0,0,0,F(i,.5+(j-(n-1)/2)*st/L,y));};
  const stack=(x,y,h)=>{const a=ob(x-3.4,x+3.4,Z,3.1,.7),t=ob(x-3.2,x+2.2,Z,2.3,.6),F=blk(a,t,y,y+h);for(const i of [1,5]){louv(F(i,.35,y+h*.4),1.9,1.7);louv(F(i,.72,y+h*.4),1.3,1.7);}
    const sl=(q,o)=>a.map((p,i)=>[lp(p[0],t[i][0],q)+Math.sign(p[0]-x)*o,lp(p[1],t[i][1],q)+Math.sign(p[1]-Z)*o]);frustum(sl(.72,.07),sl(.85,.07),y+h*.72,y+h*.85,T);frustum(sl(.86,.06),sl(1.03,.06),y+h*.86,y+h*1.03,soot);
    mir(s=>{for(const e of [-1.5,.5])C(.7,.75,1.2,14,soot,x-.3+e,y+h+.7,Z+s*1.1);});C(.35,.35,1.5,10,con,x+1.4,y+h+.7,Z);};
  const mast=(x,y,h,r0)=>{C(r0*.35,r0,h,16,grey,x,y+h/2,Z);for(const [q,l] of [[.35,3.2],[.6,4],[.82,2.8]]){const Y=y+h*q;C(r0+.35,r0+.35,.14,16,grey2,x,Y-.6,Z);B(.22,.22,l*2,grey2,x,Y,Z);B(l,.18,.18,grey2,x,Y-.15,Z);mir(s=>{C(.07,.08,1.9,8,dome,x,Y+1,Z+s*l*.94);C(.17,.17,.9,8,dome,x,Y+.5,Z+s*l*.65);C(.06,.06,1.3,8,con,x+s*l*.46,Y+.55,Z);B(.5,.4,.4,con,x,Y-.1,Z+s*l*.4);});}
    bars([...Array(Math.floor(h/.5))].map((_,i)=>[.06,.06,.5,x-lp(r0,r0*.35,i*.5/h)-.04,y+.4+i*.5,Z]),lite);C(.04,.06,2.4,6,rl,x,y+h+1.2,Z);};
  {const A=ob(-22,34,Z,5.6,1.5),A2=ob(-21.6,33.6,Z,5.35,1.4),b=ob(-20.8,33,Z,4.9,1.3),b2=ob(-20.4,32.6,Z,4.65,1.2),F1=blk(A,A2,FD-.1,31.2),F2=blk(b,b2,31.2,36.2);deckrail(ob(-22,34,Z,5.7,1.6),31.2);
    for(const i of [1,5]){for(let j=0;j<10;j++){const f=(j+.6)/10.2;door(F1(i,f,26.8));if(j%2)louv(F1(i,f+.045,29.3),2.2,1.2);else B(1.5,.9,.4,con,0,0,0,F1(i,f+.045,26.9));if(j<8)door(F2(i,(j+.7)/8.6,32.4));if(j%3)louv(F2(i,(j+1.15)/10.4,34.2),1.8,1);}
      panes(F2,i,34.7,3.1,win,.7,.3);for(let j=0;j<9;j++)B(.8,.5,.16,win,0,0,0,F1(i,.07+j*.107,30.3));for(let j=0;j<8;j++)B(.09,5,.12,grey2,0,0,0,F1(i,.05+j*.128,28.5));
      const g=F1(i,.5,30.85);B(52,.09,.14,lite,0,0,0,g);B(52,.09,.14,lite,0,-.22,0,g);for(const f of [.94,.31])for(let j=0;j<13;j++)B(.5,.06,.18,lite,0,0,0,F1(i,f,26+j*.4));for(let j=0;j<11;j++)B(.3,.26,.35,dome,0,0,.15,F1(i,.04+j*.092,30.8));}
    for(const i of [3,7]){door(F1(i,.3,26.8));louv(F1(i,.65,29.2),2.2,1.4);panes(F2,i,34.6,1.4,win,.8,.6);}
    rafts(7,-18,31.32,Z+5.1,dome,con);rafts(6,6,31.32,Z+5.1,dome,con);rafts(4,-16,31.32,Z-5.1,dome,con);
    number('11',2.4,F2(1,.42,33.5,.06),black,white);number('11',2.4,F2(5,.42,33.5,.06),black,white);
    // bridge
    const c=ob(20.4,34.4,Z,6.1,2),c2=ob(20.6,34.9,Z,6.3,2),F=blk(c,c2,36.2,39.4);plate(ob(-20.2,20.6,Z,4.75,1.2),36.15,36.3,deck2,root,0);plate(ob(20.4,35.2,Z,6.5,2.1),39.4,39.6,deck2,root,0);
    for(const i of [1,2,3,4,5]){panes(F,i,38.05,1.25);const g=F(i,.5,38.85,.15);B(g.userData.L,.14,.45,lite,0,0,0,g);B(g.userData.L,.1,.14,grey2,0,-1.55,-.1,g);}for(const i of [6,0])door(F(i,.5,37.4));
    mir(s=>{const z=Z+s*6.9;B(4,.16,2.2,grey2,25.5,36.3,z);B(4,1.1,.12,grey,25.5,36.9,z+s*1.05);for(const e of [-2,2])B(.12,1.1,2,grey,25.5+e,36.9,z);for(const e of [-1.4,1.4])beam([25.5+e,36.2,z+s*.8],[25.5+e,33.4,Z+s*4.7],.18,grey2);C(.1,.12,1.1,8,con,26.4,36.9,z);S(.22,con,26.4,37.6,z);});
    const e=ob(20.6,35,Z,6.3,2).map(p=>[p[0],39.6,p[1]]);rail([...e,e[0]],rl,1,1.7,.08);B(3.4,.08,8,T,31.8,39.66,Z);clutter(7,28.5,31,Z-4,Z+4,39.6,[con,lite]);
    mir(s=>{satdome(30.6,39.6,Z+s*5,.8,gc);whip(33.4,39.6,Z+s*4.2,6,rl);whip(21,39.6,Z+s*5.6,6,rl);const o=group(33.4,39.6,Z+s*2);C(.3,.4,.8,12,con,0,.4,0,o);B(.6,.6,.8,lite,0,1.1,0,o);});
    // mast with four fixed radar faces
    const m=ob(20.8,28,Z,3.6,1),m2=ob(22.2,26.6,Z,2.2,.6),FM=blk(m,m2,39.5,49);for(const i of [1,3,5,7]){const g=FM(i,.5,45.7,.05);B(3.5,3.5,.3,lite,0,0,0,g);B(3.1,3.1,.4,con,0,0,0,g);bars([[3.1,.05,.44,0,.75,0],[3.1,.05,.44,0,-.75,0],[.05,3.1,.44,.75,0,0],[.05,3.1,.44,-.75,0,0]],grey2,g);const h=FM(i,.5,41);door(FM(i,.3,40.7));louv(FM(i,.68,41.6),1.4,1.2);B(.12,2,.14,grey2,0,1.6,0,h);}
    deckrail(ob(21.4,27.4,Z,3,.8),49);mast(24.4,49.1,7.6,.55);for(const [q,l] of [[1.2,4.4]]){B(.3,.3,l*2,grey2,24.4,49+q,Z);mir(s=>{for(const f of [.55,.78,.97])C(.07,.08,1.7,8,dome,24.4,49.8+q,Z+s*l*f);beam([24.4,49+q,Z+s*l*.9],[24.4,49+q+3,Z+s*.3],.07,rl);});}
    {const r=G('radar_2',26.6,49.1,Z+.2);C(.18,.25,1.1,10,con,0,.55,0,r);B(.25,.3,2.6,dome,0,1.2,0,r);r.rotation.y=.5;}{const r=G('radar_3',33.6,39.6,Z);C(.2,.28,1.3,10,con,0,.65,0,r);B(.28,.32,3.4,dome,0,1.45,0,r);r.rotation.y=-.3;}
    // funnels and the long-range radar on its tower between them
    stack(11.4,36.2,7.4);stack(-13.6,36.2,7.4);
    const t=ob(-5.4,2.6,Z,3.4,1),t2=ob(-4,1.4,Z,2.3,.6),FT=blk(t,t2,36.2,42.8);deckrail(ob(-4.6,2,Z,2.9,.8),42.8);for(const i of [1,5]){door(FT(i,.3,37.5));louv(FT(i,.66,39.4),1.8,1.4);for(let j=0;j<14;j++)B(.5,.06,.16,lite,0,0,0,FT(i,.5,36.8+j*.42));}
    const r=G('radar_1',-1.3,42.9,Z);C(.9,1.15,1.2,16,con,0,.6,0,r);B(1.4,.8,2,grey2,-.2,1.55,0,r);const a=group(.35,3.6,0,r);a.rotation.z=.17;B(.35,3.6,8.6,black,.1,0,0,a);B(.22,3.8,8.8,grey2,-.25,0,0,a);bars([...Array(17)].map((_,i)=>[.1,3.6,.12,.34,0,-4.1+i*.51]),con,a);bars([0,1,2,3,4].map(i=>[.08,.1,8.6,.4,-1.45+i*.72,0]),con,a);mir(s=>{beam([-.7,1.8,s*.8],[-.35,3,s*2.9],.2,lite,r);B(.3,.3,4,grey2,-.5,s*1.1,0,a);});B(.8,.6,3.2,grey2,-.7,.4,0,a);r.rotation.y=.45;
    mir(s=>{satdome(-19,36.3,Z+s*2.9,1.05,gc);satdome(5.4,36.3,Z+s*3.4,.75,gc);whip(-8.4,36.3,Z+s*4.3,8,rl);whip(17.8,36.3,Z+s*4.2,8,rl);});
    const rr=ob(-20.2,20.4,Z,4.6,1.1).map(p=>[p[0],36.3,p[1]]);rail([...rr,rr[0]],rl,1,1.8,.07);clutter(12,-17,18,Z-4,Z+4,36.3,[con,lite,grey]);B(5,.08,5,T,-18.4+.6,36.36,Z);
    // flying control gallery hung out over the deck
    const g=[[-6,-1],[-4.8,-3],[2.8,-3],[4,-1],[4,1],[-6,1]].map(p=>[p[0],Z-4.7+p[1]]),g2=g.map((p,i)=>[p[0],p[1]-(i==1||i==2?.35:0)]),FG=blk(g,g2,33,35.9);for(const i of [0,1,2])panes(FG,i,34.7,1.2,win,1.4,.86);plate(g2,35.9,36.1,grey2,root,0);for(const x of [-4.4,2.4])beam([x,31.4,Z-5],[x,33,Z-7.2],.22,grey2);
  }
  // ---- six-barrel guns and closed missile cells on side platforms ----
  const spon=(x,z,r=2.3)=>{const s=Math.sign(z);C(r,r*.55,2.8,16,grey,x,FD-3.4,z);C(r+.1,r+.1,.2,16,deck2,x,FD-1.9,z);B(3,2.3,4.4,grey,x,FD-3.3,z-s*2.5);const e=[];for(let i=0;i<=8;i++){const a=(-.5+i/8)*PI*1.15;e.push([x+Math.sin(a)*r*.96,FD-1.8,z+s*Math.cos(a)*r*.96]);}rail(e,rl,1,1.6,.08);};
  let tn=0;const ak=(x,y,z,r)=>{const g=G('turret_'+(++tn),x,y,z);g.rotation.y=r;C(.95,1.05,.4,16,con,0,.2,0,g);C(.82,.95,1.1,16,lite,-.1,.9,0,g);C(.55,.82,.3,16,lite,-.1,1.6,0,g);B(.9,.7,.5,con,-.6,.8,0,g);const b=G('barrel_'+tn,.5,1.05,0,g);b.rotation.z=.1;B(.7,.55,.6,con,.1,0,0,b);CX(.17,.17,1.7,12,black,1.1,0,0,b);CX(.2,.2,.12,12,con,1.85,0,0,b);return g;};
  [[76,1,-.8],[58,-1,.9],[-104,1,-2.2],[-110,-1,2.2]].forEach(([x,s,r])=>{const z=s*(ed(s,x)+.4);spon(x,z);ak(x,FD-1.8,z,r);});
  for(const [x,s] of [[-62,1],[-86,-1]]){const z=s*(ed(s,x)+.4),y=FD-1.5;B(10,.5,4.8,deck2,x,y,z);frustum([[x-5,z-s*2],[x+5,z-s*2],[x+5,z+s*.4],[x-5,z+s*.4]],[[x-5,z-s*2.2],[x+5,z-s*2.2],[x+5,z+s*2.3],[x-5,z+s*2.3]],21,y-.2,shell);
    for(let i=0;i<8;i++)for(let j=0;j<2;j++){const h=G('hatch_'+(tn*0+(s>0?0:16)+i*2+j+1),x-3.9+i*1.12,y+.32,z-.6+j*1.15+(s>0?.2:-.2));B(.96,.16,.98,lite,0,0,0,h);B(.3,.1,.12,con,0,.12,0,h);}rail([[x-4.9,y+.2,z+s*2.3],[x+4.9,y+.2,z+s*2.3]],rl,1,1.6,.07);}
  // ---- MiG-29K at true size: 17.3 m long, 12 m span, 7.8 m folded ----
  const jetB=fold=>{const g=new THREE.Group(),w=(a,y,h,m,s,p=g)=>plate(a.map(q=>[q[0],q[1]*s]),y,y+h,m,p,0);
    body([[-6.6,2.25,.25,.12],[-4,2.35,1.5,.3],[-.5,2.4,1.45,.42],[1.6,2.45,.95,.62],[3.6,2.45,.72,.7],[5.4,2.28,.56,.56],[7,2.1,.36,.36],[8.2,2,.12,.12],[8.7,1.97,.02,.02]],jet,g,14,2.3);
    body([[-3,2.75,.2,.1],[-.6,2.95,.5,.28],[1.6,3.05,.5,.4],[2.4,3,.3,.3]],jet,g,12,2.2);body([[1.7,3,.2,.25],[2.5,3.1,.45,.45],[3.6,3,.46,.48],[4.7,2.72,.32,.3],[5.5,2.5,.04,.04]],canopy,g,12,2.2);
    mir(s=>{body([[-6.4,1.85,.52,.52],[-4,1.78,.6,.6],[0,1.65,.56,.58],[2.6,1.6,.5,.52],[2.7,1.6,.45,.47]],jet,g,12,3,s*1.12);B(.1,.85,.8,black,2.72,1.6,s*1.12,g);CX(.42,.52,1.1,14,con,-6.9,1.87,s*1.12,g);
      w([[5.6,.4],[2.5,1.7],[1.6,2.2],[.05,3.9],[-4.2,3.9],[-4.3,1.2]],2.3,.14,jet,s);const f=group(0,2.37,s*3.9,g);f.rotation.x=fold?-s*1.42:0;w([[0,0],[-1.8,2.08],[-4.05,2.08],[-4.2,0]],-.07,.13,jet2,s,f);
      w([[-4.8,1.5],[-7.2,3.85],[-8.5,3.85],[-8,1.5]],1.95,.11,jet2,s);
      const t=group(0,2.35,s*1.75,g);t.rotation.x=s*.1;extrude([[-2.4,0],[-5,2.45],[-6.9,2.45],[-6.6,0]],.12,jet,0,t,0);extrude([[-4.5,1.98],[-5,2.47],[-6.92,2.47],[-6.86,1.98]],.17,T,0,t,0);
      CZ(.4,.4,.28,12,mats.rubber,-1.1,.4,s*1.55,g);B(.13,1.1,.13,white,-1.1,.95,s*1.45,g);CX(.1,.12,2.6,8,dome,-.6,1.75,s*3.1,g);B(1,.4,.08,con,-.8,2.05,s*3.1,g);});
    CZ(.28,.28,.3,12,mats.rubber,4.6,.28,0,g);B(.1,1.2,.1,white,4.6,.9,0,g);beam([-5.6,1.6,0],[-7.8,1.2,0],.08,black,g);CX(.03,.05,1,6,con,9,1.97,0,g);return g;};
  const JF=jetB(true),JO=jetB(false);let an=0;const put=(x,z,r,open=false,y=FD+.03)=>{const g=(open?JO:JF).clone();g.name='aircraft_'+(++an);g.position.set(x,y,z);g.rotation.y=r;root.add(g);return g;};
  [-63.5,-73.5,-83.5,-93.5,-103.5,-113].forEach(x=>put(x,ed(1,x)-9,1.22));put(68.5,18.2,.62);put(79,12.4,.42);put(-61,-6.4,-.045,true);put(-7,9,.097,true);put(-74,-24.4,.12);put(-55,-26,.12);
  const hc={body:paint(0x6b767c),body2:paint(0x5a656c),glass:win,dk:black,blade};
  // Ka-31: short body, twin fins, coaxial blades 15.9 m across
  const ka=(x,y,z,ry,fold)=>{const g=G('aircraft_'+(++an),x,y,z);g.rotation.y=ry;body([[-2.6,2.2,.75,.8],[-1.6,1.95,1.05,1.15],[2.6,1.95,1.1,1.2],[3.8,1.85,1,1.05],[4.8,1.65,.7,.7],[5.3,1.55,.08,.08]],hc.body,g,14,3);body([[-7,2.75,.2,.22],[-4.5,2.6,.4,.42],[-2,2.4,.7,.7]],hc.body,g,12);body([[2.9,2.4,1,.6],[4,2.2,.85,.6],[4.8,1.9,.5,.35],[5,1.8,.04,.04]],win,g,14,3);
    body([[-2.6,3.2,.2,.1],[-1.8,3.4,.8,.45],[1.4,3.45,.8,.5],[2.3,3.2,.3,.2]],hc.body2,g,12,3);mir(s=>{CX(.26,.26,.8,10,black,2,3.45,s*.48,g);B(1.4,1.9,.1,hc.body2,-7,3,s*1.35,g);B(1.3,.4,.14,T,-7,3.8,s*1.35,g);B(.9,.7,.05,win,1.6,2.3,s*1.12,g);B(1.4,1.5,.05,hc.body2,-.4,1.9,s*1.09,g);CZ(.3,.3,.22,12,mats.rubber,-1.4,.3,s*1.6,g);beam([-1.4,.3,s*1.5],[-1.2,1.5,s*1],.1,con,g);CZ(.2,.2,.15,10,mats.rubber,3.2,.2,s*.7,g);B(.08,.9,.08,con,3.2,.6,s*.7,g);});
    B(1.1,.1,2.8,hc.body2,-7,2.8,0,g);B(2.4,.35,1.3,con,-.4,.75,0,g);C(.14,.2,2.2,10,con,0,4.7,0,g);for(const k of [0,1]){const r=G('rotor_'+(++rotorN),0,4.6+k*1.15,0,g);C(.3,.3,.25,12,black,0,0,0,r);for(let i=0;i<3;i++){const b=group(0,0,0,r);b.rotation.y=fold?PI+(i-1)*.12+k*.05:i*2*PI/3+.4+k*.9;B(7.8,.06,.46,blade,4.05,0,0,b);}}return g;};
  ka(-41,18.24,26,0,true);ka(52,FD+.03,-16,.3,false);
  {const g=merlin('aircraft_'+(++an),-92,FD+.02,-22.6,.1,hc,true);g.scale.setScalar(.95);}{const g=merlin('aircraft_'+(++an),53,FD+.05,21.8,PI/2,hc,true);g.scale.setScalar(.92);}
  // ---- deck vehicles and stores ----
  const tug=(x,z,r,m)=>{const g=group(x,FD,z);g.rotation.y=r;B(3.4,.7,1.7,m,0,.75,0,g);B(.9,.8,1.4,win,-.7,1.45,0,g);B(1.1,.12,1.6,m,-.7,1.9,0,g);mir(s=>{for(const e of [-1.05,1.05])CZ(.36,.36,.25,12,mats.rubber,e,.36,s*.8,g);});return g;};
  [[38,16.8,.1],[41,20.5,1.4],[-26,17,.3],[-52,16,1.2],[-28.5,21,1.5],[62,-15,.6]].forEach(([x,z,r],i)=>tug(x,z,r,i%3==1?yel:grey2));
  {const g=group(-28.4,FD,26);g.rotation.y=1.5;B(7,1.1,2.6,yel,0,1.2,0,g);mir(s=>{for(const e of [-2.4,2.4])CZ(.6,.6,.5,14,mats.rubber,e,.6,s*1.2,g);});B(1.6,1.4,1.3,win,-1.6,2.4,-.5,g);beam([-2.6,2.2,.4],[5.2,3.4,.4],.5,yel,g);beam([5.1,3.4,.4],[5.1,1.6,.4],.08,black,g);}
  for(let i=0;i<8;i++){const x=-18+i*3,z=16.6;if(i==3||i==4)continue;B(2.2,.25,1,con,x,FD+.45,z);mir(s=>CX(.17,.17,2,10,i%2?lite:dome,x,FD+.72,z+s*.25));for(const e of [-.7,.7])CZ(.2,.2,1.1,10,mats.rubber,x+e,FD+.2,z);}
  for(let i=0;i<5;i++)B(1.6,.9,1,i%2?grey2:con,37.5+(i%2)*2,FD+.45,24+i*1.2);
  // landing mirror, whip aerials, staffs
  {const g=eg(-1,-20,FD-.9,1.8);B(5,.3,3,grey2,0,0,0,g);B(3.4,.4,.3,black,0,1.6,0,g);B(.5,2.2,.35,black,0,1.7,0,g);for(const q of [-1.3,-.8,.8,1.3])B(.25,.22,.4,con,q,1.6,0,g);B(.3,1,.3,con,0,.5,0,g);}
  for(const [s,x] of [[-1,8],[-1,32],[-1,-66],[1,-88],[1,-20]]){const z=s*ed(s,x);beam([x,FD-1.2,z-s*.4],[x,FD-1,z+s*2.4],.22,rl);C(.05,.09,8,8,rl,x,FD+3,z+s*2.3);}
  C(.05,.09,4,8,rl,-130.4,FD+2,-3);
}});
