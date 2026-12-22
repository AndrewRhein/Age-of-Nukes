registerVehicle({ id:'heliport-rts', name:'Heliport', nation:'United States', role:'Raised helicopter landing deck on a concrete blockhouse', build(K){
  const {THREE, add, plate, frustum, extrude, group, paint, M, mats, team} = K;
  const V=(x,y,z)=>new THREE.Vector3(x,y,z), PI=Math.PI;
  const m={ deck:paint(0x4a6a50), deckB:M(0x3d5943), conc:paint(0xc4bba6), concB:paint(0xaaa18c), concD:paint(0x857f71), pad:paint(0xb3ac9b), white:paint(0xefebe0), wht:M(0xfaf7ee), slab:paint(0x5f6263),
    yel:M(0xf2b71c), blk:M(0x1d1e1f), metal:M(0x77807d,{roughness:.6}), net:M(0xd9dcd2), org:M(0xf0641e), red:M(0xc7331f), hvac:paint(0xc6c9c4), door:paint(0x9aa39d), roof:paint(0x5a5f60),
    grn:M(0x8dffb0,{emissive:0x33e070,emissiveIntensity:.8}), glow:M(0xfff2c8,{emissive:0xffe9b0,emissiveIntensity:.7}) };
  const geo={}, G=(w,h,d)=>{ const k=[w,h,d].map(v=>v.toFixed(3)); return geo[k]||(geo[k]=new THREE.BoxGeometry(w,h,d)); };
  const cy={}, C=(a,b,h,s=10)=>cy[[a,b,h,s]]||(cy[[a,b,h,s]]=new THREE.CylinderGeometry(a,b,h,s)), ball=new THREE.SphereGeometry(.2,8,6);
  const B=(mt,x0,x1,y0,y1,z0,z1)=>add(G(x1-x0,y1-y0,z1-z0),mt,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  const beam=(p,q,w,mt,h=w)=>{ const o=add(G(w,h,p.distanceTo(q)),mt,(p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2); o.lookAt(q); return o; };
  const on=(s,f,u,y,w,h,t,mt,o=0)=>{ const d=s[1]==='+'?1:-1, c=f+d*(o+t/2-.02); return s[0]==='x'?add(G(t+.04,h,w),mt,c,y,u):add(G(w,h,t+.04),mt,u,y,c); };
  const win=(s,f,u,y,w,h,n=2)=>{ on(s,f,u,y,w,h,.05,mats.glass); on(s,f,u,y+h/2+.09,w+.4,.2,.2,m.white); on(s,f,u,y-h/2-.09,w+.4,.2,.26,m.white);
    for(const e of [-1,1]) on(s,f,u+e*(w/2+.08),y,.17,h,.16,m.white); for(let i=1;i<n;i++) on(s,f,u-w/2+i*w/n,y,.09,h,.1,m.white); };
  const door=(s,f,u,y0,w=1.2,h=2.3)=>{ on(s,f,u,y0+h/2,w+.36,h+.18,.08,m.white); on(s,f,u,y0+h/2,w,h,.14,m.metal); on(s,f,u,y0+h*.72,w*.5,h*.25,.18,mats.glass); on(s,f,u+w*.36,y0+1,.08,.2,.22,mats.steel); };
  const lerp=(a,b,t)=>a+(b-a)*t;

  // ---- pad
  const P=.35, D=11; B(m.pad,-18,18,0,P,-18,18);
  // ---- blockhouse
  const X=13.4, Z0=-13.4, Z1=13.0, zm=(Z0+Z1)/2, WT=9.6; CH=3.4, foot=e=>[[X+e,Z0-e],[X+e,Z1-CH],[X-CH,Z1+e],[-X-e,Z1+e],[-X-e,Z0-e]]; plate(foot(0),P-.05,WT,m.conc,undefined,0); plate(foot(.25),P-.05,1.3,m.concD,undefined,0);
  { const g=group(X-CH/2,0,Z1-CH/2); g.rotation.y=PI/4; const bb=(mt,x,y,w,h,t)=>add(G(w,h,t),mt,x,y,t/2-.03,g); bb(team,0,8.55,4.7,.95,.17); for(const y of [7.95,9.15]) bb(m.white,0,y,4.7,.16,.27); bb(m.concB,0,5,4.7,.22,.19);
    bb(m.white,0,3.3,2.3,2.3,.13); bb(mats.glass,0,3.3,1.9,1.9,.16); for(const e of [-.33,.33]) bb(m.white,e*1.9/1.98,3.3,.1,1.9,.22); bb(m.white,0,6.6,2.3,1.6,.13); bb(mats.glass,0,6.6,1.9,1.2,.16); bb(m.white,0,6.6,.1,1.2,.22); }
  const walls=[['x+',X,-11,8.8],['x-',-X,-9,11.4],['z-',Z0,-9,11.8]];
  for(const [s,f,a,b] of walls){ const c=s==='x+'?zm-CH/2:s[0]==='x'?zm:0, L=s==='x+'?Z1-Z0-CH:s[0]==='x'?Z1-Z0:2*X;
    on(s,f,c,8.55,L,.95,.14,team); on(s,f,c,7.95,L,.16,.24,m.white); on(s,f,c,9.15,L,.16,.24,m.white); on(s,f,c,5.0,L,.22,.16,m.concB); }
  const butt=(s,f,u)=>{ const d=s[1]==='+'?1:-1, bw=.65, r=(o,w)=>s[0]==='x'?[[f,u-w],[f+d*o,u-w],[f+d*o,u+w],[f,u+w]]:[[u-w,f],[u-w,f+d*o],[u+w,f+d*o],[u+w,f]];
    frustum(r(1.9,bw),r(.75,bw),P-.05,WT-.6,m.concB); frustum(r(.8,bw*.8),r(2.6,bw*.8),WT-1.6,WT+.35,m.concB); };
  // front: three tall roller doors with short ramps
  const fr=[-10.8,-4.5,1.7,8]; fr.forEach(u=>butt('x+',X,u));
  for(let k=0;k<3;k++){ const u=(fr[k]+fr[k+1])/2, w=4.3, h=5.2; on('x+',X,u,P+h/2,w+.7,h+.4,.12,m.white); on('x+',X,u,P+h/2,w,h,.18,m.door); for(let i=0;i<16;i++) on('x+',X,u,P+.2+i*.325,w,.09,.25,m.metal);
    on('x+',X,u,P+3.4,w,.75,.28,mats.glass); for(let i=0;i<=5;i++) on('x+',X,u-w/2+i*w/5,P+3.4,.12,.85,.32,m.white); for(let i=0;i<9;i++) on('x+',X,u-w/2+(i+.5)*w/9,P+.55,w/9,.4,.3,i%2?m.yel:m.blk);
    on('x+',X,u,P+h+.55,w+.8,.5,.9,m.white); on('x+',X,u,P+h+.55,w+.6,.3,.96,team); frustum([[X,u-2.4],[17.7,u-2.4],[17.7,u+2.4],[X,u+2.4]],[[X,u-2.2],[X+1.7,u-2.2],[X+1.7,u+2.2],[X,u+2.2]],P-.03,P+.3,m.slab);
    for(const e of [-1.4,1.4]){ on('x+',X,u+e,5.8,.4,.3,.3,mats.steel,.85); on('x+',X,u+e,5.62,.32,.08,.24,m.glow,.87); } for(let i=0;i<3;i++) win('x+',X,u-1.45+i*1.45,7.05,1.0,.95,2); }
  // rear and side
  for(const [s,f,us] of [['x-',-X,[-8.9,-3.6,1.7,7,12.2]],['z-',Z0,[-8.9,-3.8,1.4,6.5,10.9]]]){ us.forEach(u=>butt(s,f,u));
    for(let k=0;k<4;k++){ const u=(us[k]+us[k+1])/2; for(const e of [-1,1]) win(s,f,u+e*1.02,6.6,1.4,1.7,2);
      if(k===1) door(s,f,u,P,2,2.6); else if(k===3){ on(s,f,u,3.1,3.2,2.6,.16,m.white); for(let i=0;i<8;i++) on(s,f,u,2.05+i*.3,2.9,.14,.3,m.metal); } else for(const e of [-1,1]) win(s,f,u+e*1.02,3.1,1.4,1.7,2);
      on(s,f,u,P+3.1,k===1?3.2:.01,.25,k===1?1.2:.01,m.white); } }

  // ---- the deck
  const poly=[[16.3,-11.3],[16.3,7.9],[11.3,12.9],[-16.3,12.9],[-16.3,-16.3],[11.3,-16.3]], cx=0, cz=-1.7;
  const inset=(q,d)=>q.map((p,i)=>{ const n=q.length,a=q[(i+n-1)%n],b=q[(i+1)%n]; const nrm=(u,v)=>{ const l=Math.hypot(v[0]-u[0],v[1]-u[1]); return [-(v[1]-u[1])/l,(v[0]-u[0])/l]; };
    const n1=nrm(a,p), n2=nrm(p,b), k=1+n1[0]*n2[0]+n1[1]*n2[1]; return [p[0]+(n1[0]+n2[0])/k*d, p[1]+(n1[1]+n2[1])/k*d]; });
  plate(inset(poly,.9),WT-.05,WT+.6,m.concB); plate(poly,WT+.3,D-.02,m.white); plate(inset(poly,.06),D-.1,D,m.white);
  plate(inset(poly,.4),D-.1,D+.05,team); plate(inset(poly,1.35),D-.1,D+.09,m.white); plate(inset(poly,1.6),D-.1,D+.13,m.deck,undefined,0);
  const S=D+.13;
  for(let i=0;i<poly.length;i++){ const [ax,az]=poly[i],[bx,bz]=poly[(i+1)%6], L=Math.hypot(bx-ax,bz-az), n=Math.round(L/1.5), nx=(bz-az)/L, nz=-(bx-ax)/L;       // fascia panels: outward normal
    for(let k=0;k<n;k++){ const t=(k+.5)/n, o=add(G(.1,.62,L/n-.2),k%2?team:m.concB,lerp(ax,bx,t)+nx*.0,WT+.85,lerp(az,bz,t)+nz*.0); o.lookAt(o.position.x+(bx-ax),WT+.85,o.position.z+(bz-az)); for(const e of [-.42,.42]){ const c=add(G(.16,.16,.16),m.metal,lerp(ax,bx,t+e/n),WT+.42,lerp(az,bz,t+e/n)); c.rotation.y=o.rotation.y; } } }
  // deck seams, clipped to the outline
  const xr=z=>z>6.8?16.3-(z-7.9)-2.4:z<-10.2?16.3-(-11.3-z)-2.4:14.55;
  for(let z=-13.3;z<11;z+=2.42) { const r=Math.min(14.55,xr(z)); B(m.deckB,-14.6,r,S-.05,S+.03,z-.05,z+.05); }
  for(let k=0;k<12;k++){ const x=-13.3+k*2.42, a=x>10?-16.3+(x-11.3)+2.5:-14.6, b=x>10?12.9-(x-11.3)-2.5:11.2; B(m.deckB,x-.05,x+.05,S-.05,S+.032,Math.max(-14.6,a),Math.min(11.2,b)); }
  // flush tie-down points, one in each deck tile
  const tie=C(.17,.17,.1,8); for(let i=0;i<12;i++) for(let j=0;j<10;j++){ const x=-12.1+i*2.42, z=-12.1+j*2.42; if(x>14.2||z>10.8||x>xr(z)-.4||(x<-10&&z<-10)) continue; const d=Math.hypot(x-cx,z-cz); if(d<9.2||(d>10.9&&d<13.1)) continue; add(tie,m.metal,x,S+.02,z); }
  // concrete form joints and tie holes on the walls, cable tray under the deck
  for(const [s,f,a,b] of walls) for(let u=a;u<b;u+=1.35){ on(s,f,u,4.72,.18,.18,.1,m.concD); on(s,f,u,5.3,.18,.18,.1,m.concD); on(s,f,u,7.72,.16,.16,.1,m.concD); on(s,f,u,1.6,.16,.16,.1,m.concD); }
  for(let i=0;i<7;i++){ on('z+',Z1,8.6-i*2.75,8.55,2.3,.95,.2,team); }
  // giant circle and H, upright to the game camera
  const ringG=(r0,r1,h)=>{ const s=new THREE.Shape(); s.absarc(0,0,r1,0,PI*2); const o=new THREE.Path(); o.absarc(0,0,r0,0,PI*2,true); s.holes.push(o); const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:40}); g.rotateX(-PI/2); return g; };
  add(ringG(11.15,12.85,.1),m.wht,cx,S-.02,cz);
  { const h=group(cx,S-.02,cz); h.rotation.y=PI/4; for(const e of [-1,1]) add(G(2.7,.12,14),m.wht,e*4,.06,0,h); add(G(5.4,.12,2.7),m.wht,0,.06,0,h);
    for(let k=0;k<4;k++){ const a=k*PI/2; const t=add(G(.5,.12,1.6),m.yel,9.6*Math.cos(a+PI/4),.06,9.6*Math.sin(a+PI/4),h); t.rotation.y=-(a+PI/4)+PI/2; } }
  for(let k=0;k<16;k++){ const a=(k+.5)*PI/8; add(C(.24,.24,.1,8),m.metal,cx+10.4*Math.cos(a),S+.03,cz+10.4*Math.sin(a)); add(C(.13,.15,.16,8),m.glow,cx+12*Math.cos(a),S+.12,cz+12*Math.sin(a)); }
  // perimeter lights
  const lp=inset(poly,.85); for(let i=0;i<6;i++){ const a=lp[i],b=lp[(i+1)%6],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(L/2.3); for(let k=0;k<n;k++){ const x=lerp(a[0],b[0],k/n),z=lerp(a[1],b[1],k/n); if(x<-10.3&&z<-10.3) continue; if(x<-10.8&&z>11) continue; add(C(.24,.3,.24,8),m.yel,x,D+.15,z); add(ball,m.grn,x,D+.34,z); } }

  // ---- safety net frame: sloping outriggers, edge tubes and mesh
  const NW=1.45, net=(pts)=>{ const out=pts.map((p,i)=>{ const a=pts[i-1],b=pts[i+1],nr=(u,v)=>{ const l=Math.hypot(v[0]-u[0],v[1]-u[1]); return [(v[1]-u[1])/l,-(v[0]-u[0])/l]; }; const n1=nr(a||p,a?p:b), n2=nr(b?p:a,b||p), k=1+n1[0]*n2[0]+n1[1]*n2[1]; return [p[0]+(n1[0]+n2[0])/k*NW,p[1]+(n1[1]+n2[1])/k*NW]; });
    const at=(i,t,s)=>{ const j=i+1; return V(lerp(lerp(pts[i][0],pts[j][0],t),lerp(out[i][0],out[j][0],t),s), D-.35+s*.5, lerp(lerp(pts[i][1],pts[j][1],t),lerp(out[i][1],out[j][1],t),s)); };
    for(let i=0;i<pts.length-1;i++){ const L=at(i,0,0).distanceTo(at(i,1,0)), n=Math.round(L/1.9);
      beam(at(i,0,1),at(i,1,1),.2,m.yel); for(const s of [.2,.4,.6,.8]) beam(at(i,0,s),at(i,1,s),.05,m.net);
      for(let k=0;k<=n;k++){ if(k===n&&i<pts.length-2) continue; beam(at(i,k/n,0),at(i,k/n,1),.16,m.metal); beam(at(i,k/n,0).add(V(0,-.75,0)),at(i,k/n,.75).add(V(0,-.03,0)),.1,m.metal); }
      const c=Math.round(L/.27); for(let k=0;k<c;k++) beam(at(i,(k+.5)/c,0),at(i,(k+.5)/c,1),.04,m.net); } };
  net([[-16.3,12.7],[-16.3,-10.2]].reverse().map(p=>p).reverse()); net([[-10.2,-16.3],[11.3,-16.3],[16.3,-11.3],[16.3,7.9],[11.8,12.4]]);

  // ---- long ramp up the street side
  const RX0=17.6, RX1=-10.6, zr=15.35, RW=4.3, ang=Math.atan2(D-P,RX0-RX1), RL=Math.hypot(D-P,RX0-RX1), ry=x=>P+(RX0-x)/(RX0-RX1)*(D-P), ZF=zr+RW/2;
  extrude([[RX0,P-.05],[RX0,P+.02],[RX1,D-.12],[-16.4,D-.12],[-16.4,P-.05]],RW,m.conc,zr,undefined,0);
  B(m.white,-16.5,RX1,D-.35,D+.05,Z1-.2,ZF+.1); B(m.slab,-16.1,RX1,D,D+.11,Z1-.1,ZF-.5);
  const sl=(w,h,d,mt,s,o,z)=>{ const x=RX0-s*Math.cos(ang), y=P+s*Math.sin(ang); const b=add(G(w,h,d),mt,x+Math.sin(ang)*(o+h/2),y+Math.cos(ang)*(o+h/2),z); b.rotation.z=-ang; return b; };
  sl(RL-.3,.12,RW-.9,m.slab,RL/2,-.03,zr); for(let k=0;k<58;k++) sl(.12,.08,RW-1.7,m.concD,.8+k*.505,.08,zr);
  for(const e of [-1,1]) sl(RL-.5,.1,.22,m.yel,RL/2,.07,zr+e*1.55);
  for(let k=0;k<9;k++) sl(1.6,.12,.35,m.wht,2.4+k*3.1,.06,zr);
  for(const [z,f] of [[ZF-.22,1],[zr-RW/2+.22,0]]){ sl(RL-.4,1.0,.44,m.white,RL/2,-.05,z); sl(RL-.4,.14,.6,m.concB,RL/2,.92,z); for(let k=0;k<13;k++) sl(1.75,.5,.1,k%2?m.white:team,1.6+k*2.27,.2,z+(f?.25:-.25));
    for(let k=0;k<13;k++){ const x=RX0-(1+k*2.3)*Math.cos(ang), y=ry(x); add(G(.09,1.1,.09),m.yel,x,y+1.5,z); } sl(RL-2.2,.09,.09,m.yel,RL/2,1.95*Math.cos(ang),z); }
  B(m.white,-16.5,RX1+.2,D-.05,D+1.05,ZF-.44,ZF); B(team,-16.2,RX1-.1,D+.2,D+.75,ZF-.03,ZF+.06); B(m.white,-16.5,-16.06,D-.05,D+1.05,Z1+.1,ZF-.4); B(team,-16.56,-16.45,D+.2,D+.75,Z1+.4,ZF-.6);
  on('z+',ZF,-13.5,WT-.35,5.6,.9,.12,team);
  // ramp flank: piers with deep bays
  for(let k=0;k<10;k++){ const x=-15.9+k*2.75, h=ry(Math.max(x,RX1))-.25; if(h<1.2) continue; on('z+',ZF,x,(P+h)/2,.6,h-P,.24,m.concB); const u=x+1.375, hh=ry(Math.max(u+1,RX1))-1.0; if(hh<2.3||k>8) continue;
    if(k===1){ on('z+',ZF,u,P+2,2,4,.1,m.white); door('z+',ZF,u,P,1.5,2.6); win('z+',ZF,u,6.6,1.5,1.7); continue; }
    const top=Math.min(hh,8.6); on('z+',ZF,u,(P+.9+top)/2,1.75,top-P-.9,.05,mats.dark); for(let y=P+1.1;y<top;y+=.42) on('z+',ZF,u,y,1.75,.17,.14,m.metal); on('z+',ZF,u,P+.8,2,.2,.22,m.white); on('z+',ZF,u,top+.08,2,.2,.22,m.white); for(const e of [-.95,.95]) on('z+',ZF,u+e,(P+.8+top)/2,.16,top-P-.8,.18,m.white); }

  // ---- control cab on the rear corner
  const tx=-13.75, tz=-13.75, q=(s,o=0)=>[[tx+s,tz+s],[tx-s,tz+s],[tx-s,tz-s],[tx+s,tz-s]], CB=15.2; frustum(q(3.35),q(3.0),P-.05,CB,m.conc);
  for(const s of ['x-','z-','x+','z+']){ const b=s[0]==='x'?tx:tz, u=tx, f=b+(s[1]==='+'?1:-1)*3.06, low=s[1]==='-'; on(s,f,u,14.35,5.6,1.0,.14,team); on(s,f,u,13.7,5.8,.14,.2,m.white);
    if(low){ for(const y of [3.2,6.2,9.2,12]){ const ff=b-lerp(3.35,3.0,(y-1-P)/(CB-P)); win(s,ff,u,y,1.7,1.5,2); on(s,ff,u,y+1.35,5.4,.12,.14,m.concB); for(const e of [-2.2,2.2]) for(const v of [-.5,.6]) on(s,ff,u+e,y+v,.2,.2,.1,m.concD); } } else door(s,f,u+(s==='z+'?.4:-.4),S,1.2,2.2); }
  frustum(q(3.0),q(4.0),CB-.3,CB+.8,m.concB); plate(q(4.05),CB+.7,CB+1.0,m.white); const g0=CB+1; frustum(q(3.35),q(3.35),g0-.05,g0+.75,m.white); const g1=g0+3.4; frustum(q(3.2),q(3.85),g0+.7,g1,mats.glass);
  for(let k=0;k<4;k++){ const a=q(3.28)[k],a2=q(3.28)[(k+1)%4],b=q(3.93)[k],b2=q(3.93)[(k+1)%4]; for(let i=0;i<5;i++){ const t=i/5; beam(V(lerp(a[0],a2[0],t),g0+.7,lerp(a[1],a2[1],t)),V(lerp(b[0],b2[0],t),g1,lerp(b[1],b2[1],t)),i?.13:.28,m.white); }
    const r=q(3.95)[k],r2=q(3.95)[(k+1)%4]; for(const h of [.5,1]) beam(V(r[0],CB+1+h,r[1]),V(r2[0],CB+1+h,r2[1]),.07,m.yel); for(let i=0;i<5;i++) add(G(.08,1,.08),m.yel,lerp(r[0],r2[0],i/5),CB+1.45,lerp(r[1],r2[1],i/5)); }
  plate(q(4.15),g1-.05,g1+.3,m.white); plate(q(4.2),g1+.1,g1+.28,team); frustum(q(4.1),q(1.5),g1+.28,g1+1.6,team); plate(q(1.6),g1+1.55,g1+1.8,m.white); const R=g1+1.8;
  add(C(.3,.4,.7),m.metal,tx,R+.3,tz); add(C(.42,.42,.6,12),m.glow,tx,R+.9,tz); add(C(.5,.5,.12,12),m.metal,tx,R+1.25,tz); for(const [x,z,h] of [[-1.1,-1.1,4],[1.1,-1.1,3]]){ add(C(.05,.08,h,6),m.metal,tx+x,R+h/2-.1,tz+z); for(let k=1;k<4;k++) add(G(.6,.05,.05),m.metal,tx+x,R+h*(.35+k*.15),tz+z); add(ball,m.red,tx+x,R+h-.1,tz+z); }

  // ---- windsock on the opposite corner
  const wx=12.7, wz=-12.7, WH=8.4; add(C(.75,.9,.5,8),m.white,wx,S+.2,wz); add(C(.12,.2,WH,8),m.wht,wx,S+WH/2,wz); for(let k=0;k<4;k++) add(C(.19,.21,.7,8),m.org,wx,S+1.6+k*1.6,wz);
  { const y=S+WH-.5; add(new THREE.TorusGeometry(1.0,.08,6,16),m.metal,wx-.35,y,wz).rotation.y=PI/2; B(m.metal,wx-.4,wx+.1,y-.05,y+.05,wz-1,wz+1); B(m.metal,wx-.4,wx-.3,y-1,y+1,wz-.05,wz+.05);
    const g=group(wx-.35,y,wz); g.rotation.z=.13; for(let k=0;k<5;k++){ const r0=1-k*.13, r1=1-(k+1)*.13; add(C(r1,r0,1.3,14),k%2?m.wht:m.org,-.65-k*1.29,0,0,g).rotation.z=PI/2; } add(C(.09,.09,.3),m.red,wx,S+WH+.1,wz); add(ball,m.red,wx,S+WH+.35,wz); }
  // roof seams on the cab, handrail on the landing, ramp kerb lights
  for(let k=0;k<4;k++) for(let i=1;i<6;i++){ const a=q(4.1)[k],a2=q(4.1)[(k+1)%4],b=q(1.5)[k],b2=q(1.5)[(k+1)%4],t=i/6; beam(V(lerp(a[0],a2[0],t),g1+.3,lerp(a[1],a2[1],t)),V(lerp(b[0],b2[0],t),g1+1.6,lerp(b[1],b2[1],t)),.1,m.white); }
  for(let k=0;k<5;k++) add(G(.09,.9,.09),m.yel,-16.2+k*1.35,D+1.45,ZF-.22); B(m.yel,-16.3,RX1,D+1.85,D+1.95,ZF-.27,ZF-.17);
  for(let k=0;k<12;k++) for(const z of [ZF-.22,zr-RW/2+.22]) sl(.3,.16,.24,m.glow,2.7+k*2.3,1.03,z);
  // foam monitors and floodlights at the free corners
  for(const [x,z,a] of [[14.7,-10.2,.3],[14.7,6.6,-.3],[-14.7,8.8,2.6]]){ add(C(.35,.45,.5,10),m.red,x,S+.2,z); add(C(.16,.16,.7,8),m.red,x,S+.75,z); const g=group(x,S+1.1,z); g.rotation.y=a; const n=add(C(.12,.2,1.5,8),m.red,-.45,.2,0,g); n.rotation.z=1.2; }
}});
