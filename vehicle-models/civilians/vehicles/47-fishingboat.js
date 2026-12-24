// Stern trawler. Groups: hull, wheelhouse, gantry, net (hangs from the gantry beam), netdrum, winch, radar, propeller.
registerVehicle({ id:'fishingboat', nation:'United States', name:'Fishing Trawler', role:'Stern trawler that hauls in fish with a big net', naval:true, draft:1.7,
build(K){
  const { THREE, root, mats, M, paint, add, box, cyl, extrude, plate, group } = K, PI = Math.PI;
  const team=mats.team, white=paint(0xeceae2), cream=paint(0xcfc8b4), bottom=paint(0x7c3426), deckM=paint(0x9a7750), deckD=paint(0x7f6040), teal=paint(0x4d6f69);
  const steel=M(0x7c8486,{roughness:0.6}), rust=M(0x9a4f24), rustD=M(0x6f3517), rope=M(0xf07a1c), ropeY=M(0xd9b45a), black=M(0x17181a), orange=M(0xf26a1b), yellow=M(0xf2c230), fishA=M(0xb9c6cc,{roughness:0.45}), fishB=M(0x8499a3,{roughness:0.45}), netG=M(0x2f6b58), gantryM=paint(0xe0a92e), redL=M(0xd0261b), greenL=M(0x23a04a);
  let sd=11; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const both=f=>[1,-1].forEach(f), G=(n,x=0,y=0,z=0,p)=>{ const g=group(x,y,z,p); g.name=n; return g; };
  const B=(x0,x1,y0,y1,z0,z1,mat,par,bev=0.03)=>add(box(x1-x0,y1-y0,z1-z0,bev),mat,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,par);
  const BZ=(s,x0,x1,y0,y1,z0,z1,m,p,b)=>s>0?B(x0,x1,y0,y1,z0,z1,m,p,b):B(x0,x1,y0,y1,-z1,-z0,m,p,b);
  const place=(m,a,b)=>{ const A=new THREE.Vector3(...a), D=new THREE.Vector3(...b).sub(A); m.position.copy(A).addScaledVector(D,0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),D.normalize()); return m; };
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  const rod=(a,b,r,mat,par,seg=8,r2=r)=>place(add(cyl(r2,r,dist(a,b),seg),mat,0,0,0,par),a,b);
  const chain=(pts,r,mat,par,seg=6)=>{ for(let i=1;i<pts.length;i++) rod(pts[i-1],pts[i],r,mat,par,seg); };
  const mesh=(pos,mat,par)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); const uv=[]; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]+pos[i+2],pos[i+1]); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.computeVertexNormals(); return add(g,mat,0,0,0,par); };
  const slab=(p,t,mat,par)=>{ const v=p.map(q=>new THREE.Vector3(...q)), nn=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize().multiplyScalar(t), A=v.map(q=>q.clone().sub(nn).toArray()), T=v.map(q=>q.clone().add(nn).toArray()), n=p.length, pos=[];
    for(let i=0;i<n;i++){ const j=(i+1)%n; pos.push(...A[i],...A[j],...T[j],...A[i],...T[j],...T[i]); } for(let i=1;i<n-1;i++) pos.push(...A[0],...A[i+1],...A[i],...T[0],...T[i],...T[i+1]); return mesh(pos,mat,par); };

  // ---------- hull form ----------
  const lerpT=(t,y)=>{ if(y<=t[0][0]) return t[0][1]; for(let i=1;i<t.length;i++) if(y<=t[i][0]){ const k=(y-t[i-1][0])/(t[i][0]-t[i-1][0]); return t[i-1][1]+k*(t[i][1]-t[i-1][1]); } return t[t.length-1][1]; };
  const XS=-7.9, stem=y=>lerpT([[0,5.4],[1.7,6.9],[4.8,8.1]],y), sec=y=>lerpT([[0,0.05],[0.45,0.5],[1,0.8],[1.7,0.93],[2.6,1],[4.8,1.04]],y), ex=y=>lerpT([[0,1.5],[1.7,2],[4.8,3]],y);
  const hu=(u,y)=>0.07+2.5*sec(y)*(u<0.5?0.88+0.12*Math.sin(u*PI):1-Math.pow((u-0.5)/0.5,ex(y)));
  const uOf=(x,y)=>Math.min(1,Math.max(0,(x-XS)/(stem(y)-XS))), hz=(x,y)=>hu(uOf(x,y),y);
  const top=u=>3.25+1.55*u*u*u, topX=x=>{ let y=3.3; for(let i=0;i<6;i++) y=top(uOf(x,y)); return y; };
  const NS=22, at=(u,y,s,ins)=>{ const x=XS+u*(stem(y)-XS); return [ins?Math.min(x,stem(y)-ins*2):x, y, s*Math.max(0.02,hu(u,y)-ins)]; };
  const hull=G('hull');
  function band(yA,yB,mat,ins=0,flip=false){ both(s=>{ const pos=[]; for(let i=0;i<NS;i++){ const a=i/NS,b=(i+1)/NS, p=at(a,yA(a),s,ins),q=at(b,yA(b),s,ins),r=at(b,yB(b),s,ins),t=at(a,yB(a),s,ins);
      if((s>0)!==flip) pos.push(...p,...q,...r,...p,...r,...t); else pos.push(...p,...r,...q,...p,...t,...r); } mesh(pos,mat,hull); });
    const x=XS+ins, zA=hu(0,yA(0))-ins, zB=hu(0,yB(0))-ins, p=[x,yA(0),-zA],q=[x,yA(0),zA],r=[x,yB(0),zB],t=[x,yB(0),-zB]; mesh(flip?[...p,...r,...q,...p,...t,...r]:[...p,...q,...r,...p,...r,...t],mat,hull); }
  const rise=u=>Math.max(0,(0.2-u)/0.2*0.95), lv=y=>u=>Math.max(y,rise(u)+y*0.02), tm=u=>top(u)-0.62;
  const L=[0,0.45,1.0,1.55]; for(let i=0;i<3;i++) band(lv(L[i]),lv(L[i+1]),bottom);
  band(lv(1.55),()=>1.82,black); band(()=>1.82,tm,team); band(tm,top,white); 
  const yMain=2.45, yFore=3.35;
  band(u=>(u<0.64?yMain:yFore)-0.05,top,cream,0.13,true);
  { const pos=[]; for(let i=0;i<NS;i++){ const a=i/NS,b=(i+1)/NS,p=at(a,rise(a),-1,0),q=at(b,rise(b),-1,0),r=at(b,rise(b),1,0),t=at(a,rise(a),1,0); pos.push(...p,...q,...r,...p,...r,...t); } mesh(pos,bottom,hull); }
  B(-5.2,5.3,0,0.3,-0.09,0.09,bottom,hull,0.02);
  chain([[5.3,0.05,0],[6.9,1.7,0]],0.09,bottom,hull,8); chain([[6.9,1.7,0],[7.5,3.2,0],[8.13,4.85,0]],0.09,white,hull,8);
  // decks
  const outline=(x0,x1,y,n)=>{ const p=[]; for(let i=0;i<=n;i++){ const x=x0+(x1-x0)*i/n; p.push([x,Math.max(0.03,hz(x,y-0.14)-0.12)]); } return [...p,...p.slice().reverse().map(q=>[q[0],-q[1]])]; };
  plate(outline(-7.85,2.7,yMain,14),yMain-0.12,yMain,deckM,hull,0.005); plate(outline(2.5,stem(yFore)-0.25,yFore,12),yFore-0.12,yFore,deckM,hull,0.005);
  { const z=hz(2.6,2.4)-0.1; B(2.5,2.6,yMain-0.05,yFore,-z,z,white,hull,0.01); }
  for(let i=-11;i<=11;i++){ const z=i*0.2; B(-7.7,-0.7,yMain-0.01,yMain+0.012,z-0.012,z+0.012,deckD,hull,0); if(Math.abs(i)<=9){ let x=2.7; while(x<7.2&&hz(x,yFore)-0.18>Math.abs(z)) x+=0.1; if(x>4.2) B(3.6,x,yFore-0.01,yFore+0.012,z-0.012,z+0.012,deckD,hull,0); } }
  // cap rail, rub rails, bulwark stays, scuppers with rust
  both(s=>{ const cap=[],r1=[],r2=[]; for(let i=0;i<=NS;i++){ const u=i/NS; let p=at(u,top(u),s,0.06); cap.push(p); r1.push(at(u,tm(u),s,-0.02)); r2.push(at(u,1.82,s,-0.01)); }
    chain(cap,0.085,team,hull,6); chain(r1,0.065,black,hull,6);
    for(let i=0;i<13;i++){ const x=-7.4+i*0.75; if(x>2.3) continue; const z=hz(x,yMain)-0.17; BZ(s,x-0.03,x+0.03,yMain,topX(x)-0.03,z-0.12,z+0.12,white,hull,0); }
    const patch=(x,w,y1,y0,m,tw=0.6)=>{ const P=(a,b)=>[a,b,s*(hz(a,b)+0.004)]; slab([P(x-w,y1),P(x+w,y1),P(x+w*tw,y0),P(x-w*tw,y0)],0.014,m,hull); };
    for(let i=0;i<7;i++){ const x=-6.8+i*1.35; BZ(s,x-0.16,x+0.16,2.48+Math.max(0,topX(x)-3.27),2.58+Math.max(0,topX(x)-3.27),hz(x,2.55)-0.05,hz(x,2.55)+0.012,black,hull,0); const yy=2.5+Math.max(0,topX(x)-3.27);
      patch(x+0.05,0.11,yy-0.02,yy-0.42-rnd()*0.25,rust); patch(x-0.12,0.05,yy-0.02,yy-0.3-rnd()*0.3,rustD); }
    [[-5.6,2.95],[-2.2,3.02],[0.8,3.2],[3.3,3.55],[4.9,3.9]].forEach(([x,y])=>{ patch(x,0.16,y+0.1,y-0.1,rust,0.5); patch(x+0.05,0.07,y+0.02,y-0.3,rustD,0.4); });
    for(let i=0;i<9;i++){ const x=-7.2+i*1.3; patch(x,0.2+rnd()*0.2,1.86,1.6+rnd()*0.08,rustD,0.6); }
    // anchor and hawse pipe with a long rust streak
    { const x=6.2,y=3.55,z=hz(x,y); patch(x,0.13,y-0.1,y-1.1,rust,0.4); const h=add(cyl(0.17,0.17,0.12,14),steel,x,y,s*z,hull); h.rotation.x=PI/2; h.rotation.z=-s*0.45;
      rod([x,y,s*(z+0.05)],[x-0.02,y-0.6,s*(hz(x,y-0.6)+0.07)],0.045,black,hull,6); const q=[x-0.02,y-0.6,s*(hz(x,y-0.6)+0.09)]; both(d=>rod(q,[x+d*0.3,y-0.38,s*(hz(x+d*0.3,y-0.38)+0.08)],0.05,black,hull,6,0.02)); }
    // tyre fenders on ropes
    [-4.4,-1.0,1.9].forEach(x=>{ const y=2.2,z=s*(hz(x,y)+0.13); const t=add(new THREE.TorusGeometry(0.27,0.11,8,16),black,x,y,z,hull); [-0.05,0.05].forEach(d=>rod([x+d,y+0.3,z],[x+d,topX(x),s*(hz(x,topX(x))-0.02)],0.018,ropeY,hull,5)); });
    // mooring bitts
    [-6.9,5.2].forEach(x=>{ const y=x>0?yFore:yMain, z=hz(x,y)-0.45; [-0.13,0.13].forEach(d=>add(cyl(0.07,0.07,0.42,10),black,x+d,y+0.2,s*z,hull)); BZ(s,x-0.3,x+0.3,y,y+0.05,z-0.12,z+0.12,black,hull,0); });
    // bow rail
    const pr=[],lo=[]; for(let i=0;i<=8;i++){ const x=3.6+i*0.55, yt=topX(x), z=Math.max(0.02,hz(x,yt)-0.08); rod([x,yt,s*z],[x,yt+0.62,s*z],0.022,white,hull,6); pr.push([x,yt+0.62,s*z]); lo.push([x,yt+0.32,s*z]); } chain(pr,0.026,white,hull); chain(lo,0.016,white,hull);
  });
  rod([XS+0.06,3.25,-2.2],[XS+0.06,3.25,2.2],0.085,team,hull); { const a=XS+0.0; for(let i=0;i<5;i++){ B(a-0.012,a+0.01,2.2-rnd()*0.3,2.62,-1.6+i*0.8-0.07,-1.6+i*0.8+0.07,rust,hull,0); } }
  { const x=8.0,y=topX(7.95); const z=hz(8.0,y)-0.08; rod([x,y+0.62,-z],[x,y+0.62,z],0.026,white,hull); rod([x,y-0.05,0],[x,y+1.1,0],0.025,white,hull); add(new THREE.SphereGeometry(0.06,8,6),mats.lamp,x,y+1.12,0,hull); }
  // rudder, shaft, propeller
  B(-7.75,-7.15,0.12,1.3,-0.06,0.06,bottom,hull,0.02); rod([-6.0,0.55,0],[-6.95,0.55,0],0.08,steel,hull); B(-7.7,-5.0,0.04,0.14,-0.05,0.05,bottom,hull,0.01);
  { const p=G('propeller',-6.9,0.55,0,hull); const h=add(cyl(0.05,0.1,0.25,10),mats.brass,0,0,0,p); h.rotation.z=PI/2; for(let i=0;i<4;i++){ const a=i*PI/2+PI/4; const b=add(box(0.05,0.34,0.24,0.01),mats.brass,0,Math.cos(a)*0.22,Math.sin(a)*0.22,p); b.rotation.set(a,0,0); b.rotateY(0.5); } }

  // foredeck: windlass, hatch, rope coil
  B(5.35,5.95,yFore,yFore+0.12,-0.45,0.45,black,hull,0.02); { const w=add(cyl(0.2,0.2,0.7,14),rust,5.65,yFore+0.32,0,hull); w.rotation.x=PI/2; both(s=>{ B(5.5,5.8,yFore+0.1,yFore+0.52,s*0.38-0.05,s*0.38+0.05,teal,hull,0.02); const d=add(cyl(0.14,0.11,0.16,12),steel,5.65,yFore+0.32,s*0.5,hull); d.rotation.x=PI/2; rod([5.7,yFore+0.45,s*0.2],[6.4,yFore+0.05,s*0.45],0.03,black,hull,5); }); }
  B(4.25,4.95,yFore,yFore+0.22,-0.4,0.4,white,hull,0.03); B(4.2,5.0,yFore+0.2,yFore+0.28,-0.45,0.45,team,hull,0.02); 
  for(let i=0;i<4;i++){ const t=add(new THREE.TorusGeometry(0.24-i*0.025,0.035,5,16),ropeY,4.5,yFore+0.04+i*0.055,1.15,hull); t.rotation.x=PI/2; }

  // ---------- wheelhouse ----------
  const wh=G('wheelhouse'), H1=4.6, H2=6.75;
  B(-0.6,3.6,yMain-0.02,H1,-1.6,1.6,white,wh,0.06); B(-0.62,3.62,yMain,yMain+0.16,-1.615,1.615,teal,wh,0.01); B(-0.85,3.8,H1-0.04,H1+0.08,-1.8,1.8,cream,wh,0.03); 
  extrude([[0.75,H1],[3.3,H1],[3.3,5.45],[3.62,H2-0.1],[0.75,H2-0.1]],2.8,white,0,wh,0.05);
  extrude([[0.45,H2-0.12],[3.95,H2-0.12],[3.95,H2+0.04],[0.45,H2+0.08]],3.2,white,0,wh,0.04); B(0.65,3.75,H2,H2+0.13,-1.38,1.38,team,wh,0.03);
  { const xf=y=>3.35+0.32*(y-5.45)/1.2; // forward-raked front windows
    [-1.02,-0.34,0.34,1.02].forEach(z=>{ slab([[xf(5.52),5.52,z-0.29],[xf(5.52),5.52,z+0.29],[xf(6.42),6.42,z+0.29],[xf(6.42),6.42,z-0.29]],0.03,mats.glass,wh); rod([xf(5.6)+0.05,5.55,z-0.1],[xf(6.0)+0.05,6.0,z+0.12],0.012,black,wh,4); });
    B(3.3,3.42,5.36,5.46,-1.42,1.42,team,wh,0.02); }
  both(s=>{ [[1.95,2.55],[2.65,3.25]].forEach(q=>{ BZ(s,q[0]-0.04,q[1]+0.04,5.5,6.45,1.38,1.42,black,wh,0); BZ(s,q[0],q[1],5.54,6.41,1.39,1.435,mats.glass,wh,0); });
    BZ(s,0.98,1.72,H1+0.1,6.42,1.38,1.43,teal,wh,0.01); BZ(s,1.12,1.58,5.65,6.25,1.4,1.445,mats.glass,wh,0); BZ(s,1.05,1.12,5.35,5.4,1.42,1.49,steel,wh,0);
    BZ(s,1.8,3.28,5.05,5.3,1.38,1.42,team,wh,0.005);
    // portholes and lower rust
    [0.2,1.2,2.2,3.05].forEach(x=>{ const r=add(new THREE.TorusGeometry(0.2,0.035,6,16),mats.brass,x,3.85,s*1.61,wh), g=add(cyl(0.19,0.19,0.04,16),mats.glass,x,3.85,s*1.6,wh); g.rotation.x=PI/2; BZ(s,x-0.05,x+0.04,3.3-rnd()*0.15,3.64,1.59,1.612,rust,wh,0); });
    [-0.45,0.7,1.7,2.7].forEach(x=>BZ(s,x-0.07,x+0.07,H1-0.35-rnd()*0.3,H1-0.03,1.59,1.614,rust,wh,0));
    [1.0,2.3,3.1].forEach(x=>BZ(s,x-0.06,x+0.05,4.68,4.8+rnd()*0.2,1.385,1.412,rustD,wh,0));
    // upper deck rail
    const P=[-0.75,-0.1,0.6]; P.forEach(x=>rod([x,H1,s*1.7],[x,H1+0.85,s*1.7],0.022,white,wh,6)); [0.45,0.85].forEach(h=>rod([-0.75,H1+h,s*1.7],[0.6,H1+h,s*1.7],0.02,white,wh,6)); 
    [0.45,0.85].forEach(h=>rod([-0.75,H1+h,s*0.55],[-0.75,H1+h,s*1.7],0.02,white,wh,6)); rod([-0.75,H1,s*0.55],[-0.75,H1+0.85,s*0.55],0.022,white,wh,6);
    // life ring, navigation light
    { const t=add(new THREE.TorusGeometry(0.27,0.075,8,18),orange,-0.05,3.1,s*1.66,wh); for(let i=0;i<4;i++){ const a=i*PI/2+PI/4; const b=B(-0.05+Math.cos(a)*0.27-0.05,-0.05+Math.cos(a)*0.27+0.05,3.1+Math.sin(a)*0.27-0.05,3.1+Math.sin(a)*0.27+0.05,s*1.67-0.085,s*1.67+0.085,mats.lamp,wh,0); } }
    BZ(s,2.7,3.1,H2+0.02,H2+0.3,1.42,1.48,black,wh,0); add(cyl(0.07,0.07,0.16,10),s>0?greenL:redL,2.9,H2+0.14,s*1.52,wh);
    // floodlights facing the work deck
    BZ(s,0.36,0.5,6.3,6.52,0.75,1.05,steel,wh,0.02); BZ(s,0.33,0.37,6.33,6.49,0.78,1.02,mats.lamp,wh,0); BZ(s,0.45,0.78,6.38,6.44,0.86,0.94,steel,wh,0);
  });
  [-0.95,0,0.95].forEach(z=>{ B(3.58,3.64,3.72,4.3,z-0.33,z+0.33,black,wh,0); B(3.6,3.66,3.77,4.25,z-0.28,z+0.28,mats.glass,wh,0); B(3.59,3.625,3.42,3.72,z-0.04,z+0.06,rust,wh,0); });
  // aft face: door, ladder, windows
  B(-0.66,-0.58,yMain+0.12,4.3,0.35,1.1,teal,wh,0.02); B(-0.68,-0.6,3.6,4.05,0.52,0.93,mats.glass,wh,0); B(-0.72,-0.62,3.3,3.36,0.42,0.52,steel,wh,0);
  both(d=>rod([-0.95,yMain,-0.75+d*0.22],[-0.95,H1+0.85,-0.75+d*0.22],0.025,steel,wh,6)); for(let i=0;i<8;i++) rod([-0.95,yMain+0.25+i*0.27,-0.97],[-0.95,yMain+0.25+i*0.27,-0.53],0.018,steel,wh,5); both(d=>rod([-0.95,4.0,-0.75+d*0.22],[-0.58,4.0,-0.75+d*0.22],0.018,steel,wh,5));
  B(0.68,0.76,5.6,6.35,-0.95,0.95,mats.glass,wh,0); [-0.3,0.3].forEach(z=>B(0.66,0.77,5.6,6.35,z-0.03,z+0.03,white,wh,0));
  // funnel, life raft
  B(-0.35,0.45,H1+0.05,6.0,-1.3,-0.65,team,wh,0.05); B(-0.37,0.47,5.55,5.78,-1.32,-0.63,white,wh,0.01); B(-0.35,0.45,5.98,6.08,-1.3,-0.65,black,wh,0.02); rod([0.05,6.0,-0.97],[-0.15,6.6,-0.97],0.1,black,wh,10);
  { const c=add(cyl(0.26,0.26,0.95,14),white,-0.05,H1+0.42,1.0,wh); c.rotation.z=PI/2; [-0.35,0.25].forEach(x=>{ const o=add(cyl(0.268,0.268,0.05,14),black,x,H1+0.42,1.0,wh); o.rotation.z=PI/2; B(x-0.04,x+0.04,H1+0.05,H1+0.3,0.8,1.2,steel,wh,0); }); }
  // mast, radar, aerials
  rod([1.3,H2,0],[1.15,9.5,0],0.1,white,wh,10,0.05); both(s=>rod([0.75,H2+0.05,s*0.7],[1.22,8.3,0],0.04,white,wh,6)); rod([1.2,8.6,-0.85],[1.2,8.6,0.85],0.035,white,wh,6);
  B(1.2,1.75,7.75,7.83,-0.2,0.2,white,wh,0.01); add(cyl(0.13,0.16,0.2,12),steel,1.55,7.92,0,wh); { const r=G('radar',1.55,8.06,0,wh); add(box(0.14,0.13,1.5,0.02),white,0,0.03,0,r); add(box(0.02,0.07,1.3,0),redL,0.075,0.03,0,r); }
  both(s=>{ rod([1.2,8.6,s*0.8],[1.2,9.7,s*0.8],0.014,black,wh,4); add(new THREE.SphereGeometry(0.06,8,6),mats.lamp,1.2,8.54,s*0.45,wh); rod([2.2,H2+0.1,s*1.1],[2.1,H2+1.7,s*1.15],0.014,black,wh,4); });
  add(new THREE.SphereGeometry(0.07,8,6),mats.lamp,1.15,9.53,0,wh); add(cyl(0.2,0.2,0.16,14),steel,2.8,H2+0.2,-0.5,wh); add(new THREE.SphereGeometry(0.24,12,8),white,2.8,H2+0.38,-0.5,wh); { const h=add(cyl(0.1,0.03,0.4,10),mats.brass,3.55,H2+0.22,0.5,wh); h.rotation.z=-PI/2; B(3.4,3.5,H2+0.1,H2+0.2,0.46,0.54,steel,wh,0); }

  // ---------- work deck ----------
  const wn=G('winch',-1.75,yMain+0.55,0);
  { both(s=>{ const d=add(cyl(0.34,0.34,0.62,16),steel,0,0,s*0.5,wn); d.rotation.x=PI/2; for(let i=0;i<6;i++){ const t=add(new THREE.TorusGeometry(0.35,0.035,5,16),i%2?rustD:black,0,0,s*(0.27+i*0.09),wn); } [0.16,0.85].forEach(z=>{ const f=add(cyl(0.48,0.48,0.05,18),teal,0,0,s*z,wn); f.rotation.x=PI/2; }); B(-0.3,0.3,-0.56,0.1,s*0.95-0.05,s*0.95+0.05,teal,wn,0.02); }); const a=add(cyl(0.07,0.07,2.1,8),black,0,0,0,wn); a.rotation.x=PI/2; B(-0.4,0.4,-0.57,-0.47,-1.1,1.1,teal,wn,0.02); }
  B(-3.9,-2.75,yMain,yMain+0.3,-0.75,0.75,white,hull,0.03); B(-3.97,-2.68,yMain+0.28,yMain+0.4,-0.82,0.82,team,hull,0.03); both(s=>B(-3.45,-3.2,yMain+0.4,yMain+0.46,s*0.45-0.05,s*0.45+0.05,steel,hull,0));
  // fish crates with a heap of fish
  const fishG=new THREE.SphereGeometry(1,6,4), fish=(x,y,z,s,par)=>{ const f=add(fishG,rnd()<0.6?fishA:fishB,x,y,z,par); f.scale.set(0.2*s,0.055*s,0.075*s); f.rotation.set(rnd()*1.2-0.6,rnd()*6.28,rnd()*0.6-0.3); return f; };
  [[-3.2,1.55,2,yellow],[-2.35,1.6,1,orange],[-2.35,-1.6,2,orange],[-3.2,-1.55,1,yellow]].forEach(([x,z,n,m])=>{ for(let k=0;k<n;k++){ const y=yMain+k*0.34; B(x-0.36,x+0.36,y,y+0.06,z-0.26,z+0.26,m,hull,0); both(d=>{ B(x-0.36,x+0.36,y,y+0.33,z+d*0.25-0.02,z+d*0.25+0.02,m,hull,0); B(x+d*0.35-0.02,x+d*0.35+0.02,y,y+0.33,z-0.26,z+0.26,m,hull,0); }); } const y=yMain+n*0.34-0.07; B(x-0.33,x+0.33,y-0.2,y-0.02,z-0.23,z+0.23,fishB,hull,0); for(let i=0;i<7;i++) fish(x-0.18+rnd()*0.36,y+0.02,z-0.1+rnd()*0.2,0.85,hull); });

  // ---------- gantry ----------
  const ga=G('gantry'), gx=-5.75, gy=7.3;
  both(s=>{ const a=[-6.75,yMain,s*1.95], b=[gx,gy,s*1.62]; rod(a,b,0.15,gantryM,ga,8,0.12); rod([-4.6,yMain,s*1.98],[-6.04,5.9,s*1.716],0.09,gantryM,ga,8); B(-7.0,-6.5,yMain,yMain+0.08,s*1.95-0.25,s*1.95+0.25,steel,ga,0.01); B(-4.8,-4.4,yMain,yMain+0.07,s*1.95-0.2,s*1.95+0.2,steel,ga,0.01);
    rod([-6.42,4.0,s*1.85],[-5.02,3.75,s*1.87],0.05,gantryM,ga,6); 
    [[0.12,rust],[0.45,rustD],[0.8,rust]].forEach(([t,m])=>{ const q=k=>a.map((v,i)=>v+(b[i]-v)*k); rod(q(t),q(t+0.05),0.158,m,ga,8,0.156); });
    // trawl doors hung on the stern quarters
    const D=[[-7.35,0.55],[-6.35,0.55],[-6.2,0.85],[-6.2,1.75],[-6.35,2.05],[-7.35,2.05],[-7.5,1.75],[-7.5,0.85]].map(p=>[p[0],p[1]+2.0]); const z=2.62*s; extrude(D,0.09,rust,z,ga,0.02); [2.95,3.65].forEach(y=>B(-7.48,-6.22,y-0.05,y+0.05,z-0.075,z+0.075,black,ga,0)); B(-6.9,-6.8,2.6,4.0,z-0.07,z+0.07,black,ga,0); rod([-6.85,3.95,z],[-6.45,3.95,s*1.8],0.035,black,ga,6); rod([-6.85,3.0,z],[-6.85,3.0,s*2.25],0.05,black,ga,6);
    rod([gx,gy+0.05,s*1.45],[1.22,8.3,s*0.05],0.02,black,ga,4); // stays to the mast
    rod([gx+0.05,gy-0.35,s*1.0],[-1.75,yMain+0.88,s*0.5],0.022,black,ga,4); rod([gx,gy-0.1,s*1.0],[gx,gy-0.28,s*1.0],0.04,steel,ga,6); const pu=add(cyl(0.17,0.17,0.1,14),steel,gx,gy-0.38,s*1.0,ga); pu.rotation.x=PI/2; 
    B(gx-0.3,gx-0.12,gy-0.12,gy+0.1,s*1.2-0.14,s*1.2+0.14,mats.lamp,ga,0.02);
  });
  B(gx-0.17,gx+0.17,gy-0.15,gy+0.17,-1.8,1.8,gantryM,ga,0.04); B(gx-0.18,gx+0.18,gy+0.15,gy+0.2,-1.3,1.3,team,ga,0.01); [-1.5,1.5].forEach(z=>B(gx-0.18,gx+0.18,gy-0.16,gy+0.18,z-0.05,z+0.05,rust,ga,0.01));
  rod([gx,gy,0],[gx,gy+0.65,0],0.04,gantryM,ga,6); add(cyl(0.08,0.08,0.14,10),orange,gx,gy+0.7,0,ga);
  // net drum across the stern
  { const d=G('netdrum',-7.25,yMain+0.62,0); const o=(r,l,z,m)=>{ const c=add(cyl(r,r,l,16),m,0,0,z,d); c.rotation.x=PI/2; }; o(0.4,2.3,0,netG); for(let i=0;i<9;i++){ const t=add(new THREE.TorusGeometry(0.39+rnd()*0.04,0.06,5,14),i%3?netG:rope,0,0,-1+i*0.25,d); } both(s=>{ o(0.56,0.06,s*1.2,teal); o(0.07,0.4,s*1.32,black); B(-0.14,0.14,-0.62,0.12,s*1.4-0.05,s*1.4+0.05,teal,d,0.02); }); for(let i=0;i<6;i++) add(new THREE.SphereGeometry(0.1,8,6),orange,-0.05+rnd()*0.1,0.42,-0.9+i*0.36,d); }

  // ---------- the full net ----------
  const net=G('net',gx,gy-0.4,0), prof=[[0.06,-0.15],[0.14,-0.5],[0.42,-0.95],[0.86,-1.5],[1.1,-2.1],[1.12,-2.65],[0.92,-3.15],[0.55,-3.5],[0.15,-3.66]];
  const rad=(k,a)=>prof[k][0]*(1+0.05*Math.sin(a*3+k)); rod([0,0.3,0],[0,-0.2,0],0.045,black,net,6); add(new THREE.TorusGeometry(0.1,0.035,6,12),steel,0,-0.02,0,net);
  { const pos=[],N=12,pt=(k,i)=>{ const a=i/N*2*PI; return [0.93*rad(k,a)*Math.cos(a),prof[k][1],0.93*rad(k,a)*Math.sin(a)]; }; for(let k=0;k<prof.length-1;k++) for(let i=0;i<N;i++){ const a=pt(k,i),b=pt(k,i+1),c=pt(k+1,i+1),d=pt(k+1,i); pos.push(...a,...b,...c,...a,...c,...d); } mesh(pos,fishB,net);
    for(let i=0;i<N;i++) for(const dir of [1,-1]) for(let k=0;k<prof.length-1;k++){ const a=(i+dir*k*0.5)/N*2*PI,b=(i+dir*(k+1)*0.5)/N*2*PI; const p=(q,w)=>[rad(q,w)*Math.cos(w),prof[q][1],rad(q,w)*Math.sin(w)]; rod(p(k,a),p(k+1,b),0.02,rope,net,4); }
    for(let i=0;i<130;i++){ const t=2+rnd()*4.9,k=Math.floor(t),f=t-k,a=i*2.399, r=(prof[k][0]*(1-f)+prof[k+1][0]*f)*0.93, y=prof[k][1]*(1-f)+prof[k+1][1]*f; const m=add(fishG,i%3?fishA:fishB,r*Math.cos(a),y,r*Math.sin(a),net); m.scale.set(0.23,0.06,0.09); m.rotation.order='YXZ'; m.rotation.set(PI/2,-a+PI/2,rnd()*2.4-1.2); }
    [[2,0.03],[5,0.03]].forEach(([k,r])=>{ const t=add(new THREE.TorusGeometry(prof[k][0]*1.03,r,6,24),team,0,prof[k][1],0,net); t.rotation.x=PI/2; });
    rod([0,-3.6,0],[0,-3.95,0],0.03,ropeY,net,5); add(new THREE.SphereGeometry(0.09,8,6),ropeY,0,-3.75,0,net); }

  // ---------- buoys ----------
  const buoy=(x,y,z,r,m,m2)=>{ add(new THREE.SphereGeometry(r,12,8),m,x,y,z,hull); if(m2) add(cyl(r*1.02,r*1.02,r*0.3,12),m2,x,y,z,hull); add(cyl(r*0.25,r*0.35,r*0.4,8),black,x,y+r*1.05,z,hull); };
  both(s=>{ [[-2.9,orange],[-2.35,yellow],[-1.75,orange],[0.4,orange],[0.95,yellow]].forEach(([x,m])=>{ const y=topX(x)-0.38, z=s*(hz(x,y)+0.24); buoy(x,y,z,0.25,m,mats.lamp); rod([x,y+0.3,z],[x,topX(x),s*(hz(x,topX(x))-0.02)],0.02,ropeY,hull,5); }); });
  [[-1.0,1.75,0.27,orange],[-1.35,2.05,0.22,yellow],[-1.05,-1.85,0.27,orange],[-1.45,-1.6,0.22,orange]].forEach(([x,z,r,m])=>buoy(x,yMain+r,z,r,m,mats.lamp));
}});
