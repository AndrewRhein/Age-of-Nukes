// Long-nose semi truck with box trailer. Groups: cab (wheel_1..6), airlines (inside cab), trailer (pivot = kingpin; wheel_7..10; door_left/door_right hinged at the rear corners).
registerVehicle({ id:'semi', nation:'United States', name:'Trade Truck', role:'Long-haul semi with a box trailer, carries trade goods between cities',
build(K){
  const { THREE, root, mats, M, paint, add, box, cyl, extrude, group } = K, PI = Math.PI;
  const white = paint(0xe9e6dc), cream = paint(0xd9d3c2), team = mats.team;
  const chrome = M(0xd3d9de, {roughness:0.28, metalness:0.12}), chromeD = M(0x8d969c, {roughness:0.4}), grey = M(0x6d7375);
  const frameM = M(0x3a2f2c), amber = M(0xf0941f, {emissive:0x5a2c00}), redL = M(0xc4261b, {emissive:0x3a0400}), black = M(0x141516);

  // ---------- helpers (all take world coordinates) ----------
  const B = (x0,x1,y0,y1,z0,z1,mat,par,bev=0.03) => add(box(x1-x0,y1-y0,z1-z0,bev), mat, (x0+x1)/2,(y0+y1)/2,(z0+z1)/2, par);
  const BZ = (s,x0,x1,y0,y1,z0,z1,mat,par,bev) => s>0 ? B(x0,x1,y0,y1,z0,z1,mat,par,bev) : B(x0,x1,y0,y1,-z1,-z0,mat,par,bev);
  const rod = (a,b,r,mat,par,seg=8,r2=r) => { const A=new THREE.Vector3(...a), D=new THREE.Vector3(...b).sub(A), L=D.length();
    const m = add(cyl(r2,r,L,seg), mat, 0,0,0, par); m.position.copy(A).addScaledVector(D,0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), D.normalize()); return m; };
  const solid = (A,T,mat,par) => { const n=A.length, all=[...A,...T], c=[0,1,2].map(k=>all.reduce((s,p)=>s+p[k],0)/(2*n)), pos=[];
    const tri=(a,b,d)=>{ const u=b.map((v,i)=>v-a[i]), v=d.map((q,i)=>q-a[i]); const N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      const o=N.reduce((s,q,i)=>s+q*((a[i]+b[i]+d[i])/3-c[i]),0); pos.push(...a,...(o<0?[...d,...b]:[...b,...d])); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(A[i],A[j],T[j]); tri(A[i],T[j],T[i]); }
    for(let i=1;i<n-1;i++){ tri(A[0],A[i],A[i+1]); tri(T[0],T[i],T[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    const uv=[]; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]+pos[i+2],pos[i+1]); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.computeVertexNormals(); return add(g,mat,0,0,0,par); };
  const slab = (p,t,mat,par) => { const v=p.map(q=>new THREE.Vector3(...q)), n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize().multiplyScalar(t);
    return solid(v.map(q=>q.clone().sub(n).toArray()), v.map(q=>q.clone().add(n).toArray()), mat, par); };
  // group whose pivot is (x,y,z) but whose children are authored in world coordinates
  const pivot = (name,x,y,z,par) => { const g=group(x,y,z,par); g.name=name; return group(-x,-y,-z,g); };
  const both = f => [1,-1].forEach(f);

  const cab = group(); cab.name = 'cab';
  const trl = pivot('trailer', 1.5, 1.25, 0, root);

  // ---------- wheels ----------
  const R = 0.515; let wn = 0;
  const lugG = box(0.17,0.05,0.27,0.012), tyreG = cyl(0.495,0.495,0.29,28), shG = cyl(0.42,0.42,0.31,24), nutG = cyl(0.018,0.018,0.05,6);
  function wheel(x,s,dual,par,cx=0,cy=0){
    const g = group(x-cx,R-cy,0,par); g.name = 'wheel_'+(++wn);
    const zs = dual ? [0.76,1.09] : [1.05];
    zs.forEach((z,q) => {
      const t=add(tyreG,mats.rubber,0,0,s*z,g); t.rotation.x=PI/2; const h=add(shG,black,0,0,s*z,g); h.rotation.x=PI/2;
      for(let i=0;i<14;i++){ const a=-PI/2+i/14*2*PI + 0; const l=add(lugG,mats.rubber,Math.cos(a)*0.49,Math.sin(a)*0.49,s*z,g); l.rotation.z=a+PI/2; }
    });
    const zf = s*(zs[zs.length-1]+0.155), disc=(r,z,d,m,seg=20)=>{ const o=add(cyl(r,r,d,seg),m,0,0,z,g); o.rotation.x=PI/2; return o; };
    disc(0.31,zf,0.03,chromeD); const ring=add(new THREE.TorusGeometry(0.3,0.028,6,24),chrome,0,0,zf+s*0.012,g);
    disc(0.2,zf+s*0.02,0.04,dual?mats.steel:chrome); disc(0.1,zf+s*0.05,dual?0.1:0.12,chrome,12);
    for(let i=0;i<8;i++){ const a=i/8*2*PI+0.2, o=add(nutG,chrome,Math.cos(a)*0.16,Math.sin(a)*0.16,zf+s*0.045,g); o.rotation.x=PI/2; }
    for(let i=0;i<6;i++){ const a=i/6*2*PI, o=add(cyl(0.03,0.03,0.012,8),black,Math.cos(a)*0.245,Math.sin(a)*0.245,zf+s*0.017,g); o.rotation.x=PI/2; }
  }
  const axle = (x,par,w=1.9) => { const a=add(cyl(0.09,0.09,w,10),mats.steel,x,R,0,par); a.rotation.x=PI/2; };

  // ================= TRACTOR =================
  both(s => BZ(s,0.1,9.6,0.84,1.08,0.36,0.46,frameM,cab,0.015));
  [0.2,1.5,2.8,3.6,5,6.6,9.4].forEach(x => B(x-0.06,x+0.06,0.86,1.06,-0.4,0.4,frameM,cab,0.01));
  axle(8.55,cab); [2.2,0.9].forEach(x => { axle(x,cab); const d=add(new THREE.SphereGeometry(0.24,10,8),mats.steel,x,R,0,cab); d.scale.x=1.1;
    both(s => { BZ(s,x-0.45,x+0.45,0.66,0.74,0.36,0.46,mats.steel,cab,0.01); add(cyl(0.11,0.11,0.24,10),black,x-0.36,0.78,s*0.41,cab); B(x-0.09,x+0.09,0.5,0.86,s*0.41-0.05,s*0.41+0.05,mats.steel,cab,0.01); }); });
  both(s => { BZ(s,8.0,9.1,0.62,0.7,0.36,0.46,mats.steel,cab,0.01); BZ(s,8.47,8.63,0.5,0.86,0.36,0.46,mats.steel,cab,0.01); });
  rod([2.2,R,0],[5.6,0.75,0],0.06,mats.steel,cab);
  // engine block under the hood, visible in the wheel arches
  B(7.4,9.3,0.75,1.2,-0.36,0.36,mats.dark,cab);
  both(s => wheel(8.55,s,false,cab)); [2.2,0.9].forEach(x => both(s => wheel(x,s,true,cab)));

  // hood: tapered long nose
  solid([[7.15,1.0,-0.84],[7.15,1.0,0.84],[9.5,1.0,0.6],[9.5,1.0,-0.6]],[[7.15,2.06,-0.76],[7.15,2.06,0.76],[9.5,1.92,0.5],[9.5,1.92,-0.5]],team,cab);
  solid([[7.15,2.04,-0.5],[7.15,2.04,0.5],[9.45,1.9,0.3],[9.45,1.9,-0.3]],[[7.15,2.16,-0.42],[7.15,2.16,0.42],[9.4,1.99,0.24],[9.4,1.99,-0.24]],white,cab);
  rod([7.2,2.17,0],[9.45,1.995,0],0.018,chrome,cab,6);
  both(s => { // hood side: louvres, latch, chrome trim line
    const zAt=(x,y)=>{ const t=(x-7.15)/2.35, b=0.84-0.24*t, u=0.76-0.26*t, h=(y-1)/(1.06-0.14*t); return b+(u-b)*h; };
    for(let i=0;i<7;i++){ const x=7.55+i*0.13; slab([[x,1.55,s*zAt(x,1.55)],[x+0.07,1.55,s*zAt(x+0.07,1.55)],[x+0.07,1.85,s*zAt(x+0.07,1.85)],[x,1.85,s*zAt(x,1.85)]],0.018,black,cab); }
    slab([[7.2,1.42,s*zAt(7.2,1.42)],[9.45,1.42,s*zAt(9.45,1.42)],[9.45,1.48,s*zAt(9.45,1.48)],[7.2,1.48,s*zAt(7.2,1.48)]],0.02,chrome,cab);
    // air cleaner can
    const z=s*0.98; add(cyl(0.18,0.18,0.62,16),chrome,7.4,1.72,z,cab); add(cyl(0.12,0.18,0.1,16),chrome,7.4,2.08,z,cab); add(cyl(0.18,0.12,0.08,16),chromeD,7.4,1.37,z,cab);
    [1.52,1.9].forEach(y=>add(cyl(0.188,0.188,0.035,16),chromeD,7.4,y,z,cab)); BZ(s,7.33,7.47,1.62,1.72,0.75,0.86,chromeD,cab,0.01);
  });
  // grille
  B(9.42,9.64,0.92,2.02,-0.58,0.58,chrome,cab,0.05); B(9.6,9.66,1.0,1.9,-0.48,0.48,black,cab,0.01);
  for(let i=0;i<9;i++) B(9.63,9.685,1.0,1.9,-0.44+i*0.11-0.018,-0.44+i*0.11+0.018,chrome,cab,0);
  B(9.63,9.69,1.42,1.47,-0.5,0.5,chrome,cab,0); B(9.52,9.6,2.0,2.1,-0.05,0.05,chrome,cab,0.01);
  // bumper
  B(9.72,10,0.36,0.86,-1.2,1.2,chrome,cab,0.07); both(s => { solid([[9.72,0.36,s*1.18],[10,0.36,s*1.18],[9.6,0.36,s*1.33],[9.5,0.36,s*1.33]],[[9.72,0.86,s*1.18],[10,0.86,s*1.18],[9.6,0.86,s*1.33],[9.5,0.86,s*1.33]],chrome,cab);
    BZ(s,9.4,9.76,0.86,0.98,0.36,0.46,frameM,cab,0.01); BZ(s,9.4,9.76,0.5,0.88,0.36,0.46,frameM,cab,0.01);
    const f=add(cyl(0.09,0.09,0.04,14),mats.lamp,10.0,0.6,s*0.8,cab); f.rotation.z=PI/2; const tr=add(new THREE.TorusGeometry(0.095,0.018,6,16),chromeD,10.01,0.6,s*0.8,cab); tr.rotation.y=PI/2; });
  B(9.99,10.02,0.52,0.7,-0.26,0.26,white,cab,0); [-0.5,0.5].forEach(z=>B(9.98,10.03,0.42,0.52,z-0.06,z+0.06,black,cab,0));
  // front fenders, headlights
  const arc=[185,155,125,95,65,35,8].map(a=>[8.55+0.7*Math.cos(a*PI/180),0.52+0.7*Math.sin(a*PI/180)]);
  both(s => { const z=s*0.93;
    extrude([[6.9,0.52],[7.3,0.5],...arc,[9.62,0.72],[9.62,1.05],[9.45,1.3],[9.1,1.45],[8.55,1.5],[8.05,1.42],[7.7,1.18],[7.4,0.88],[7.15,0.72],[6.9,0.68]],0.64,team,z,cab,0.04);
    extrude([[7.72,1.24],[8.03,1.47],[8.55,1.555],[9.12,1.5],[9.5,1.33],[9.5,1.28],[9.1,1.44],[8.55,1.49],[8.05,1.41],[7.75,1.18]],0.1,chrome,s*1.18,cab,0.01);
    BZ(s,9.2,9.6,1.28,1.36,0.6,1.14,chrome,cab,0.02);
    [0.75,1.0].forEach(q=>{ const h=add(cyl(0.135,0.11,0.26,16),chrome,9.46,1.48,s*q,cab); h.rotation.z=-PI/2; const l=add(cyl(0.112,0.112,0.03,16),mats.lamp,9.595,1.48,s*q,cab); l.rotation.z=PI/2; });
    BZ(s,9.4,9.52,1.62,1.68,0.84,0.92,amber,cab,0.01); BZ(s,9.38,9.54,1.56,1.63,0.7,1.05,chrome,cab,0.01);
    BZ(s,9.62,9.68,0.88,0.98,0.95,1.18,amber,cab,0.01);
    BZ(s,7.66,7.74,0.18,0.62,0.76,1.22,mats.rubber,cab,0.01);
  });

  // cab shell
  B(5.5,7.25,1.0,1.5,-1.05,1.05,white,cab,0.03); B(5.5,7.25,1.5,2.12,-1.05,1.05,team,cab,0.03); B(5.48,7.27,1.47,1.53,-1.065,1.065,chrome,cab,0.01);
  const zs = y => 1.05-0.09*(y-2.1)/0.95, xf = y => 7.25-0.5*(y-2.1)/0.95;
  solid([[5.5,2.1,-1.05],[5.5,2.1,1.05],[7.25,2.1,1.05],[7.25,2.1,-1.05]],[[5.5,3.05,-0.96],[5.5,3.05,0.96],[6.75,3.05,0.96],[6.75,3.05,-0.96]],team,cab);
  B(5.5,6.8,3.03,3.13,-0.95,0.95,team,cab,0.04);
  both(s => {
    slab([[xf(2.2),2.2,s*0.05],[xf(2.2),2.2,s*0.95],[xf(2.92),2.92,s*0.88],[xf(2.92),2.92,s*0.05]],0.022,mats.glass,cab); // split windshield
    rod([xf(2.16)+0.03,2.16,s*0.25],[xf(2.6)+0.03,2.6,s*0.62],0.013,black,cab,5); rod([xf(2.14),2.14,s*0.25],[xf(2.18)+0.05,2.18,s*0.25],0.025,black,cab,6);
    slab([[5.85,2.22,s*zs(2.22)],[6.95,2.22,s*zs(2.22)],[6.6,2.9,s*zs(2.9)],[5.85,2.9,s*zs(2.9)]],0.02,mats.glass,cab);
    rod([6.72,2.2,s*zs(2.2)],[6.55,2.92,s*zs(2.92)],0.022,chrome,cab,6);
    // door outline, handle, grab rail
    [[5.76,5.785],[7.06,7.085]].forEach(q=>BZ(s,q[0],q[1],1.08,2.15,1.04,1.062,black,cab,0)); BZ(s,5.76,7.085,1.07,1.095,1.04,1.062,black,cab,0);
    BZ(s,5.86,6.08,1.92,1.98,1.04,1.1,chrome,cab,0.01); [1.25,1.75].forEach(y=>BZ(s,7.02,7.12,y,y+0.09,1.04,1.09,chromeD,cab,0.01));
    [1.55,2.35].forEach(y=>rod([5.66,y,s*1.0],[5.66,y,s*1.13],0.014,chrome,cab,6)); rod([5.66,1.5,s*1.12],[5.66,2.4,s*1.12],0.018,chrome,cab,6);
    // big west-coast mirrors
    [2.2,2.92].forEach(y=>rod([6.98-(y-2.2)*0.4,y,s*(zs(y)-0.02)],[7.05,y+0.02,s*1.42],0.016,chrome,cab,6)); BZ(s,7.0,7.09,2.14,3.0,1.32,1.54,chrome,cab,0.03); BZ(s,6.985,7.005,2.2,2.94,1.35,1.51,mats.glass,cab,0);
    // steps below the door
    BZ(s,5.5,6.95,0.5,1.02,0.7,1.08,cream,cab,0.03); [0.46,0.74].forEach(y=>BZ(s,5.6,6.85,y,y+0.05,0.95,1.24,chrome,cab,0.01)); 
    for(let i=0;i<6;i++) BZ(s,5.7+i*0.2,5.78+i*0.2,0.505,0.525,0.98,1.22,black,cab,0);
    // roof horn
    const h=add(cyl(0.09,0.03,0.5,12),chrome,6.45,3.24,s*0.48,cab); h.rotation.z=-PI/2; add(cyl(0.02,0.02,0.12,6),chromeD,6.3,3.17,s*0.48,cab); const b=add(new THREE.SphereGeometry(0.045,8,6),chrome,6.2,3.24,s*0.48,cab);
  });
  // visor and cab lights
  solid([[6.7,2.98,-0.96],[6.7,2.98,0.96],[7.12,2.86,0.93],[7.12,2.86,-0.93]],[[6.7,3.09,-0.96],[6.7,3.09,0.96],[7.12,2.9,0.93],[7.12,2.9,-0.93]],chrome,cab);
  [-0.8,-0.4,0,0.4,0.8].forEach(z=>{ B(6.6,6.76,3.12,3.2,z-0.06,z+0.06,amber,cab,0.02); });

  // sleeper with raised roof
  extrude([[3.6,1.0],[5.52,1.0],[5.52,1.5],[3.6,1.5]],2.2,white,0,cab,0.03);
  extrude([[3.6,1.5],[5.52,1.5],[5.52,3.15],[4.95,3.78],[3.6,3.86]],2.2,team,0,cab,0.05);
  B(3.55,5.56,1.47,1.53,-1.115,1.115,chrome,cab,0.01);
  slab([[5.47,3.32,-0.7],[5.47,3.32,0.7],[5.06,3.76,0.6],[5.06,3.76,-0.6]],0.03,white,cab);
  B(3.75,4.85,3.84,3.9,-0.45,0.45,white,cab,0.02); B(4.0,4.5,3.88,3.98,-0.25,0.25,cream,cab,0.03);
  both(s => {
    BZ(s,4.35,4.95,2.35,2.8,1.09,1.115,mats.glass,cab,0.01); [[4.31,4.99,2.8,2.84],[4.31,4.99,2.31,2.35],[4.31,4.35,2.31,2.84],[4.95,4.99,2.31,2.84]].forEach(q=>BZ(s,...q,1.09,1.125,chrome,cab,0));
    extrude([[3.62,1.78],[5.25,1.78],[5.25,1.92],[4.6,1.92],[3.62,2.5]],0.03,white,s*1.105,cab,0.005);
    BZ(s,3.75,4.55,1.1,1.42,1.09,1.115,cream,cab,0.01); BZ(s,4.1,4.2,1.22,1.27,1.1,1.135,chrome,cab,0);
    for(let i=0;i<5;i++) BZ(s,3.8+i*0.4,3.88+i*0.4,1.02,1.07,1.09,1.13,amber,cab,0);
    // fuel tank
    const z=s*0.86, T=(r,l,x,m)=>{ const o=add(cyl(r,r,l,20),m,x,0.68,z,cab); o.rotation.z=PI/2; };
    T(0.34,1.66,4.55,chrome); T(0.3,1.74,4.55,chromeD); [4.0,5.1].forEach(x=>{ T(0.352,0.07,x,mats.steel); BZ(s,x-0.05,x+0.05,0.85,1.05,0.42,0.75,mats.steel,cab,0.01); });
    BZ(s,4.15,4.95,0.99,1.03,0.74,1.08,chromeD,cab,0.01); add(cyl(0.06,0.06,0.05,10),black,3.86,1.02,s*0.92,cab);
    BZ(s,4.2,4.9,0.42,0.47,1.12,1.26,chrome,cab,0.01); [4.25,4.85].forEach(x=>BZ(s,x-0.025,x+0.025,0.44,0.72,1.14,1.2,chrome,cab,0));
    // exhaust stack: heat shield with slots, straight pipe, swept tip
    const sx=5.42, sz=s*1.25; add(cyl(0.145,0.145,1.5,16),chrome,sx,2.35,sz,cab); add(cyl(0.1,0.1,2.9,14),chrome,sx,2.55,sz,cab);
    [1.6,3.1].forEach(y=>add(cyl(0.155,0.155,0.05,16),chromeD,sx,y,sz,cab)); [1.85,2.9].forEach(y=>BZ(s,sx-0.05,sx+0.05,y,y+0.07,1.05,1.2,mats.steel,cab,0.01));
    for(let i=0;i<6;i++) for(const dx of [-0.05,0.05]) { const o=B(sx+dx-0.018,sx+dx+0.018,1.72+i*0.22,1.86+i*0.22,sz+s*0.125-0.012,sz+s*0.125+0.012,black,cab,0); }
    rod([sx,3.95,sz],[sx-0.03,4.2,sz],0.115,chrome,cab,14); rod([sx-0.02,4.17,sz],[sx-0.2,4.4,sz],0.115,chrome,cab,14,0.125); rod([sx-0.196,4.396,sz],[sx-0.202,4.404,sz],0.1,black,cab,14);
    rod([sx,1.12,sz],[sx,0.95,s*0.95],0.09,chromeD,cab,10);
    // back of sleeper: grab rail, work lamp
    rod([3.46,1.3,s*0.85],[3.46,2.7,s*0.85],0.018,chrome,cab,6); [1.35,2.65].forEach(y=>rod([3.44,y,s*0.85],[3.6,y,s*0.85],0.014,chrome,cab,6));
    BZ(s,3.44,3.56,3.2,3.34,0.5,0.7,mats.lamp,cab,0.02);
    // quarter fenders over the drive wheels, mud flaps, tail lamps
    [2.2,0.9].forEach(x=>{ const p=[],q=[]; for(let a=35;a<=145;a+=22){ const c=Math.cos(a*PI/180),n=Math.sin(a*PI/180); p.push([x+0.6*c,R+0.57*n]); q.unshift([x+0.565*c,R+0.535*n]); }
      extrude([...p,...q],0.62,chrome,s*0.93,cab,0.004); BZ(s,x-0.03,x+0.03,0.98,1.06,0.42,0.68,mats.steel,cab,0); });
    BZ(s,0.1,0.18,0.86,0.98,0.4,1.24,mats.steel,cab,0.01); BZ(s,0.12,0.15,0.2,0.88,0.64,1.22,mats.rubber,cab,0); BZ(s,0.105,0.165,0.18,0.25,0.64,1.22,chrome,cab,0);
    [0.55,0.75].forEach(z=>BZ(s,0.07,0.12,0.88,0.96,z-0.05,z+0.05,redL,cab,0));
  });
  // deck plate, fifth wheel, air lines
  B(2.75,3.6,1.07,1.12,-0.62,0.62,chromeD,cab,0.01); for(let i=0;i<5;i++) B(2.82+i*0.16,2.88+i*0.16,1.115,1.135,-0.55,0.55,grey,cab,0);
  B(1.05,1.95,1.06,1.16,-0.44,0.44,mats.steel,cab,0.02); K.plate([[2.0,-0.42],[2.0,0.42],[1.6,0.5],[0.95,0.42],[0.85,0.2],[1.3,0.08],[1.3,-0.08],[0.85,-0.2],[0.95,-0.42],[1.6,-0.5]],1.15,1.25,black,cab,0.01);
  const air=group(0,0,0,cab); air.name='airlines'; // hide these for very tight turns
  [[-0.35,mats.red],[0,mats.dark],[0.35,team]].forEach(([z,m])=>{ B(3.46,3.56,1.94,2.06,z-0.05,z+0.05,mats.steel,cab,0.01);
    const c=[]; for(let i=0;i<=48;i++){ const t=i/48, a=t*12*PI, r=0.06*Math.min(1,8*t,8*(1-t)); c.push(new THREE.Vector3(3.5-0.62*t, 2.0-0.55*Math.sin(t*PI)+r*Math.cos(a), z+r*Math.sin(a))); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c),96,0.016,5),m,0,0,0,air); });

  // ================= TRAILER =================
  const X0=-9.9, X1=2.9, Y0=1.32, Y1=4.08, W=1.3;
  B(X0,X1,Y0+0.05,Y1-0.05,-W+0.03,W-0.03,white,trl,0.03);
  both(s => { BZ(s,X0,X1,Y0-0.04,Y0+0.18,W-0.08,W+0.02,chromeD,trl,0.015); BZ(s,X0,X1,Y1-0.12,Y1+0.02,W-0.1,W+0.02,chromeD,trl,0.015);
    [X1-0.06,X0+0.06].forEach(x=>BZ(s,x-0.07,x+0.07,Y0,Y1,W-0.1,W+0.025,chromeD,trl,0.02));
    // team stripe: wide band that kicks up to the roof at the front, thin pinstripe below
    extrude([[X0+0.14,2.25],[X1-0.14,2.25],[X1-0.14,Y1-0.14],[1.75,Y1-0.14],[0.75,2.98],[X0+0.14,2.98]],0.05,team,s*(W-0.01),trl,0.008);
    BZ(s,X0+0.14,X1-0.14,2.03,2.13,W-0.04,W+0.012,team,trl,0);
    for(let i=0;i<20;i++){ const x=X0+0.55+i*0.62; BZ(s,x-0.03,x+0.03,Y0+0.16,2.03,W-0.04,W+0.005,cream,trl,0.004); if(x<0.6) BZ(s,x-0.03,x+0.03,2.98,Y1-0.1,W-0.04,W+0.005,cream,trl,0.004); }
    for(let i=0;i<11;i++){ const x=X0+0.35+i*1.16; BZ(s,x,x+0.42,Y0,Y0+0.08,W+0.01,W+0.032,redL,trl,0); BZ(s,x+0.42,x+0.8,Y0,Y0+0.08,W+0.01,W+0.03,white,trl,0); }
    [X0+0.3,-3.5,X1-0.3].forEach(x=>{ BZ(s,x-0.06,x+0.06,Y1-0.09,Y1-0.02,W+0.01,W+0.045,amber,trl,0); });
    // main under-rails, landing gear (cranked up for driving)
    BZ(s,X0+0.2,-5.8,1.05,1.3,0.42,0.54,mats.steel,trl,0.015);
    const lz=s*0.82; B(-1.0,-0.82,0.75,1.35,lz-0.09,lz+0.09,grey,trl,0.02); B(-0.97,-0.85,0.42,0.8,lz-0.06,lz+0.06,chromeD,trl,0.01); B(-1.1,-0.72,0.36,0.44,lz-0.15,lz+0.15,mats.steel,trl,0.015);
    rod([-0.91,0.95,lz],[-1.75,1.32,lz],0.03,mats.steel,trl,6);
  });
  rod([-0.91,0.9,-0.82],[-0.91,0.9,0.82],0.035,mats.steel,trl,8); rod([-0.91,1.05,0.8],[-0.91,1.05,1.12],0.02,chromeD,trl,6); rod([-0.91,1.05,1.1],[-0.91,0.82,1.1],0.018,chromeD,trl,6);
  for(let i=0;i<20;i++){ const x=X0+0.4+i*0.62; if(x<0.4||x>2.5) B(x-0.035,x+0.035,1.24,1.38,-1.24,1.24,mats.steel,trl,0); }
  B(0.5,2.6,1.25,1.33,-0.7,0.7,mats.steel,trl,0.01); add(cyl(0.05,0.05,0.12,10),chrome,1.5,1.2,0,trl);
  // roof: bows and a team band readable from above
  B(X0+0.1,X1-0.1,Y1-0.06,Y1+0.015,-W+0.09,W-0.09,white,trl,0.01);
  for(let i=0;i<21;i++) both(s=>BZ(s,X0+0.25+i*0.61,X0+0.31+i*0.61,Y1,Y1+0.035,0.5,W-0.1,cream,trl,0));
  B(X0+0.12,X1-0.12,Y1,Y1+0.04,-0.46,0.46,team,trl,0.01); 
  // front wall: vertical ribs, connection box
  [-1.0,-0.6,0.6,1.0].forEach(z=>B(X1-0.01,X1+0.03,Y0+0.2,Y1-0.15,z-0.03,z+0.03,cream,trl,0)); B(X1-0.04,X1+0.03,1.85,2.15,-0.48,0.48,mats.steel,trl,0.01);
  B(X1-0.02,X1+0.025,2.5,3.6,-0.5,0.5,team,trl,0.01); both(s=>BZ(s,X1-0.02,X1+0.04,3.8,3.88,0.7,0.82,amber,trl,0));
  // spare tyre carrier
  { const t=add(cyl(0.46,0.46,0.26,24),mats.rubber,-3.0,1.03,0,trl); add(cyl(0.27,0.27,0.28,16),chromeD,-3.0,1.03,0,trl); [-3.35,-2.65].forEach(x=>{ B(x-0.03,x+0.03,0.86,0.9,-0.6,0.6,mats.steel,trl,0); both(s=>BZ(s,x-0.03,x+0.03,0.86,1.28,0.55,0.6,mats.steel,trl,0)); }); }
  // bogie
  [-7.55,-8.85].forEach(x=>{ axle(x,trl); both(s=>{ wheel(x,s,true,trl); BZ(s,x-0.5,x+0.5,0.7,0.78,0.42,0.54,mats.steel,trl,0.01); BZ(s,x-0.07,x+0.07,0.5,1.08,0.42,0.54,mats.steel,trl,0.01); [-0.46,0.46].forEach(d=>BZ(s,x+d-0.04,x+d+0.04,0.7,1.08,0.44,0.52,mats.steel,trl,0)); }); });
  // rear: frame, two hinged doors, bumper, lamps, flaps
  B(X0-0.06,X0+0.06,Y0-0.06,Y0+0.2,-W,W,chromeD,trl,0.02); B(X0-0.06,X0+0.06,Y1-0.14,Y1+0.02,-W,W,chromeD,trl,0.02);
  both(s => { const d=pivot(s>0?'door_right':'door_left',X0-0.03,2.7,s*1.25,trl);
    BZ(s,X0-0.05,X0+0.02,Y0+0.2,Y1-0.14,0.012,1.24,white,d,0.01); BZ(s,X0-0.066,X0,2.25,2.98,0.02,1.22,team,d,0.005); BZ(s,X0-0.066,X0,2.03,2.13,0.02,1.22,team,d,0);
    [0.3,0.85].forEach(z=>{ rod([X0-0.09,Y0+0.12,s*z],[X0-0.09,Y1-0.06,s*z],0.02,chrome,d,6); [1.6,2.4,3.2,3.85].forEach(y=>BZ(s,X0-0.115,X0-0.03,y,y+0.06,z-0.05,z+0.05,chromeD,d,0)); BZ(s,X0-0.13,X0-0.07,1.86,1.91,z-0.02,z+0.3,chrome,d,0); });
    [1.62,2.35,3.1,3.75].forEach(y=>BZ(s,X0-0.075,X0-0.01,y,y+0.1,1.08,1.3,chromeD,d,0));
    [0.7,0.92,1.14].forEach(z=>{ const l=add(cyl(0.055,0.055,0.04,12),redL,X0-0.07,Y0+0.06,s*z,trl); l.rotation.z=PI/2; }); BZ(s,X0-0.075,X0-0.04,Y1-0.1,Y1-0.03,1.05,1.2,redL,trl,0);
    BZ(s,X0-0.02,X0+0.06,0.58,1.32,0.62,0.7,mats.steel,trl,0.01); 
    BZ(s,X0+0.36,X0+0.4,0.2,1.3,0.62,1.22,mats.rubber,trl,0);
  });
  [-0.13,0,0.13].forEach(z=>B(X0-0.08,X0-0.04,Y1-0.1,Y1-0.04,z-0.04,z+0.04,redL,trl,0));
  B(X0-0.04,X0+0.08,0.5,0.62,-1.15,1.15,mats.steel,trl,0.02); for(let i=0;i<8;i++) B(X0-0.055,X0-0.03,0.52,0.6,-1.12+i*0.28,-0.84+i*0.28,i%2?white:redL,trl,0);
  B(X0-0.075,X0-0.04,Y0-0.02,Y0+0.13,-0.2,0.2,cream,trl,0);
}});
