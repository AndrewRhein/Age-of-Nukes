registerVehicle({ id:'ambulance', nation:'United States', name:'Ambulance', role:'Box ambulance that picks up and heals the wounded',
  build(K){
    // ----- small toolbox -----
    const {THREE, root, add, box, cyl, extrude, frustum, group, M, paint, mats, lin} = K;
    const team = mats.team, dark = mats.dark, steel = mats.steel, rubber = mats.rubber, glass = mats.glass;
    const white = paint(0xf3f2ec), black = paint(0x202226), chrome = M(0xd3d9dc, {roughness:0.25}), alu = M(0xb4babd, {roughness:0.45}), seamM = M(0x4a4d50);
    const glow = (c, i=0.45) => M(c, {emissive:lin(c), emissiveIntensity:i, roughness:0.35});
    const redL = glow(0xe0281e), blueL = glow(0x2358e8), clearL = glow(0xfbf6e4, 0.3), amberL = glow(0xf39a1c);
    const SIDES = [1, -1];
    const B = (w,h,d,mat,x,y,z,p=root,bev=0.03) => add(box(w,h,d,bev), mat, x, y, z, p);
    const cY = (r,h,mat,x,y,z,p=root,seg=12,r2=r) => add(cyl(r,r2,h,seg), mat, x, y, z, p);
    const cX = (r,l,mat,x,y,z,p=root,seg=12) => { const m = cY(r,l,mat,x,y,z,p,seg); m.rotation.z = Math.PI/2; return m; };
    const cZ = (r,l,mat,x,y,z,p=root,seg=12) => { const m = cY(r,l,mat,x,y,z,p,seg); m.rotation.x = Math.PI/2; return m; };
    // square or round bar between two points
    function bar(p, q, t, mat, parent=root, d=t, round=false){
      const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q), v = b.clone().sub(a), L = v.length();
      const m = add(round ? cyl(t/2,t/2,L,8) : new THREE.BoxGeometry(t,L,d), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, parent);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), v.normalize()); return m;
    }
    const lerpT = T => x => { if(x <= T[0][0]) return T[0][1]; for(let i=1;i<T.length;i++) if(x <= T[i][0]){ const [a,u]=T[i-1],[b,v]=T[i]; return u+(v-u)*(x-a)/(b-a); } return T[T.length-1][1]; };
    // skin stretched over cross-sections along X; ring(x) lists [y,z] from bottom right, over the top, to bottom left
    function loft(xs, ring, mat, half=true, parent=root){
      const R = xs.map(x => { const h = ring(x); const f = half ? h.concat(h.slice().reverse().map(([y,z]) => [y,-z])) : h; return f.map(([y,z]) => [x,y,z]); });
      const pos = [], uv = [], n = R[0].length;
      const tri = (...v) => v.forEach(p => { pos.push(...p); uv.push(p[0]+p[2]*0.7, p[1]+p[2]*0.7); });
      for(let i=0;i<xs.length-1;i++) for(let j=0;j<n;j++){ const k=(j+1)%n, a=R[i][j], b=R[i+1][j], c=R[i+1][k], d=R[i][k]; tri(a,b,c); tri(a,c,d); }
      const F = R[R.length-1], S = R[0];
      for(let i=1;i<n-1;i++){ tri(F[0],F[i+1],F[i]); tri(S[0],S[i],S[i+1]); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2)); g.computeVertexNormals();
      return add(g, mat, 0, 0, 0, parent);
    }
    const arch = (x, y, r, n=10) => Array.from({length:n+1}, (_,i) => { const a = Math.PI*(1-i/n); return [x+Math.cos(a)*r, y+Math.sin(a)*r]; });
    const lip = (x, y, z, r, t, mat) => add(new THREE.TorusGeometry(r, t, 5, 16, Math.PI), mat, x, y, z);
    // lettering plate; dir: 'R','L' sides, 'F' front, 'B' back, 'T' top (reads from behind the vehicle)
    function decal(w, h, draw, x, y, z, dir, parent=root, px=256){
      const cv = document.createElement('canvas'); cv.height = px; cv.width = Math.round(px*w/h);
      const g = cv.getContext('2d'); draw(g, cv.width, cv.height);
      const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
      const m = add(new THREE.PlaneGeometry(w,h), M(0xffffff, {map:t, alphaTest:0.5, roughness:0.7}), x, y, z, parent);
      m.castShadow = false; m.rotation.order = 'YXZ';
      m.rotation.y = {R:0, L:Math.PI, F:Math.PI/2, B:-Math.PI/2, T:-Math.PI/2}[dir]; if(dir === 'T') m.rotation.x = -Math.PI/2;
      return m;
    }
    const text = (s, col, bg) => (g, w, h) => { if(bg){ g.fillStyle = bg; g.fillRect(0,0,w,h); } g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `900 ${h}px "Arial Black",Arial,sans-serif`; const k = Math.min(1.15, w*0.96/g.measureText(s).width); g.save(); g.translate(w/2,h*0.53); g.scale(k, 1.1); g.fillText(s,0,0); g.restore(); };
    let wheelN = 0;
    function wheel(x, z, s, {r, w, ri, rim=alu, dual=false, dish=0.05, nuts=8, lugs=16, holes=6}){
      const g = group(x, r, z); g.name = 'wheel_' + (++wheelN);
      const ty = (zz) => {
        const a = r-0.02, c = 0.05, p = [[ri,-w/2],[a-c,-w/2],[a,-w/2+c],[a,w/2-c],[a-c,w/2],[ri,w/2],[ri,-w/2]].map(q => new THREE.Vector2(q[0],q[1]));
        const L = new THREE.LatheGeometry(p, 28); L.rotateX(Math.PI/2); add(L, rubber, 0, 0, zz, g);
        for(let i=0;i<lugs;i++){ const a2 = -Math.PI/2 + i/lugs*Math.PI*2, m = add(new THREE.BoxGeometry(0.035, r*0.2, w*0.86), rubber, Math.cos(a2)*(r-0.0175), Math.sin(a2)*(r-0.0175), zz, g); m.rotation.z = a2; }
      };
      ty(0); if(dual){ ty(-s*(w+0.05)); cZ(ri*0.98, 0.1, dark, 0, 0, -s*(w/2+0.02), g, 20); }
      const f = s*(w/2-dish);
      cZ(ri+0.005, 0.05, rim, 0, 0, f, g, 24);
      add(new THREE.TorusGeometry(ri, 0.018, 6, 24), rim, 0, 0, s*w/2, g);
      cZ(ri*0.42, dish+0.05, chrome, 0, 0, f+s*(dish/2), g, 14); cZ(ri*0.24, 0.05, rim, 0, 0, f+s*(dish+0.035), g, 10);
      for(let i=0;i<nuts;i++){ const a = i/nuts*Math.PI*2; cZ(ri*0.06, 0.03, chrome, Math.cos(a)*ri*0.55, Math.sin(a)*ri*0.55, f+s*0.035, g, 6); }
      for(let i=0;i<holes;i++){ const a = (i+0.5)/holes*Math.PI*2; cZ(ri*0.13, 0.012, dark, Math.cos(a)*ri*0.78, Math.sin(a)*ri*0.78, f+s*0.027, g, 8); }
      return g;
    }
    // flat outline of a door or hatch on a side panel
    const outline = (x0, y0, x1, y1, z, t=0.018, mat=seamM) => { B(x1-x0,t,t,mat,(x0+x1)/2,y0,z,root,0); B(x1-x0,t,t,mat,(x0+x1)/2,y1,z,root,0); B(t,y1-y0,t,mat,x0,(y0+y1)/2,z,root,0); B(t,y1-y0,t,mat,x1,(y0+y1)/2,z,root,0); };
    const grab = (p, q, off, t=0.035) => { const a = p.map((v,i) => v+off[i]), b = q.map((v,i) => v+off[i]); bar(a,b,t,chrome,root,t,true); bar(p,a,t,chrome,root,t,true); bar(q,b,t,chrome,root,t,true); };
    const BW = 1.18, X0 = -3.45, X1 = 1.1, Y0 = 0.62, Y1 = 2.78, XM = (X0+X1)/2;
    // ===== chassis =====
    SIDES.forEach(s => B(6.4,0.2,0.12,dark,-0.1,0.58,s*0.4)); B(4.6,0.3,0.9,dark,-1.1,0.7,0); B(2.4,0.6,1.1,dark,2.15,0.75,0);
    [2.3,-1.75].forEach(x => { cZ(0.07,1.7,steel,x,0.42,0); add(new THREE.SphereGeometry(0.16,10,8),steel,x,0.43,0); SIDES.forEach(s => B(0.9,0.05,0.09,steel,x,0.52,s*0.45)); });
    bar([2.2,0.48,0],[-1.7,0.45,0],0.08,steel,root,0.08,true);
    const F = {r:0.42, w:0.25, ri:0.25, rim:alu, lugs:18};
    SIDES.forEach(s => { wheel(2.3,s*0.9,s,Object.assign({dish:0.03},F)); wheel(-1.75,s*0.99,s,Object.assign({dual:true,dish:0.09},F)); });

    // ===== van cab =====
    const hw = lerpT([[1.0,1.0],[2.7,0.99],[3.2,0.92],[3.5,0.78]]), ys = lerpT([[1.0,1.36],[2.5,1.32],[3.2,1.16],[3.5,1.02]]), R = 0.5;
    const ay = x => Math.abs(x-2.3) < R ? 0.42+Math.sqrt(R*R-(x-2.3)**2) : 0;
    const ring = x => { const w=hw(x), t=ys(x), a=ay(x); return [[0.42,w-0.08],[0.52,w-0.01],[0.95,w],[t-0.08,w-0.03],[t,w-0.13],[t+0.05,w*0.55],[t+0.06,0]].map(([y,z]) => [Math.max(y,a),z]); };
    const xs = [1.0,1.4,1.79]; for(let i=0;i<=12;i++) xs.push(2.3-R*Math.cos(i/12*Math.PI)); xs.push(3.0,3.2,3.36,3.5);
    loft(xs, ring, white);
    // cabin top: glass block, pillars, roof
    const y1 = 2.2;
    frustum([[1.0,0.86],[2.72,0.86],[2.72,-0.86],[1.0,-0.86]],[[1.0,0.76],[1.98,0.76],[1.98,-0.76],[1.0,-0.76]],1.34,y1,glass);
    frustum([[1.0,0.82],[2.06,0.82],[2.06,-0.82],[1.0,-0.82]],[[1.0,0.72],[1.9,0.72],[1.9,-0.72],[1.0,-0.72]],y1-0.03,y1+0.1,white);
    SIDES.forEach(s => {
      bar([2.74,1.33,s*0.86],[1.99,y1,s*0.77],0.09,white); bar([1.18,1.33,s*0.86],[1.18,y1,s*0.77],0.26,white,root,0.07); bar([2.28,1.34,s*0.87],[2.28,1.82,s*0.825],0.04,dark);
      bar([1.0,1.37,s*0.875],[2.74,1.37,s*0.875],0.05,white);
      // door, handle, step, mirror, arch lip
      outline(1.3,0.55,1.78,1.32,s*1.0); B(0.16,0.04,0.04,dark,1.45,1.16,s*1.005); B(0.72,0.07,0.16,alu,1.45,0.44,s*0.98); 
      bar([2.36,1.42,s*0.88],[2.44,1.5,s*1.12],0.04,dark); B(0.12,0.36,0.24,dark,2.46,1.6,s*1.18); B(0.02,0.28,0.18,chrome,2.395,1.6,s*1.18,root,0);
      lip(2.3,0.42,s*0.965,R+0.005,0.035,dark);
      // front lamps
      B(0.2,0.2,0.3,chrome,3.4,0.92,s*0.66); B(0.05,0.15,0.24,clearL,3.51,0.92,s*0.66); B(0.1,0.16,0.08,amberL,3.42,0.92,s*0.82); B(0.05,0.07,0.14,redL,3.51,0.74,s*0.62); 
      B(0.05,0.08,0.16,s>0?redL:blueL,3.52,0.84-0.0,s*0.36);
      bar([2.8,1.4,s*0.6],[2.42,1.78,s*0.25],0.025,dark);
      loft([2.76,3.2,3.4], x => [[ys(x)+0.02,s*0.34+0.13],[ys(x)+0.066,s*0.34+0.13],[ys(x)+0.072,s*0.34-0.13],[ys(x)+0.02,s*0.34-0.13]], team, false);
      B(0.05,0.05,0.28,dark,2.74,1.385,s*0.5);
    });
    B(0.06,0.34,1.0,dark,3.49,0.9,0); for(let i=0;i<5;i++) B(0.05,0.03,1.0,chrome,3.515,0.77+i*0.065,0,root,0); B(0.06,0.05,1.06,chrome,3.51,1.09,0);
    B(0.26,0.24,1.84,chrome,3.58,0.52,0,root,0.05); B(0.02,0.09,1.6,team,3.712,0.53,0,root,0); B(0.02,0.12,0.34,white,3.715,0.53,0,root,0); 

    // ===== patient box =====
    const RX = -1.75;
    extrude([[X0+0.04,Y0],...arch(RX,Y0,0.4,8).map(([x,y]) => [RX+(x-RX)*1.25,y*0.95+0.03]),[X1-0.04,Y0],[X1-0.04,Y1-0.3],[X1-0.3,Y1-0.04],[X0+0.04,Y1-0.04]], 2*BW, white, 0, root, 0.04);
    B(0.5,0.3,1.3,dark,0.75,0.62,0);
    const Z = BW+0.004, YS = 1.62;
    SIDES.forEach(s => {
      const z = s*Z, d = s>0?'R':'L';
      // team stripe with heartbeat line
      B(4.5,0.5,0.025,team,XM,YS,z,root,0); [-0.29,0.29].forEach(o => B(4.5,0.035,0.03,dark,XM,YS+o,z,root,0));
      const beat = [[-2.2,0],[-0.95,0],[-0.8,0.09],[-0.65,0],[-0.5,0],[-0.38,-0.12],[-0.2,0.36],[0,-0.36],[0.16,0.13],[0.28,0],[0.5,0],[0.68,0.1],[0.86,0],[2.2,0]].map(([x,y]) => [XM+x*s,YS+y,z+s*0.018]);
      for(let i=0;i<beat.length-1;i++) bar(beat[i],beat[i+1],0.055,white,root,0.02);
      decal(1.9,0.29,text('AMBULANCE','#c62820'),-1.08,2.36,z+s*0.006,d);
      // body doors
      if(s>0){ outline(0.12,0.7,0.92,2.6,z,0.02); B(0.5,0.4,0.03,glass,0.52,2.24,z); outline(0.25,2.03,0.79,2.45,z+0.006,0.03,chrome); B(0.07,0.16,0.05,chrome,0.24,1.16,z); grab([0.02,1.0,z],[0.02,2.3,z],[0,0,0.06]); B(0.8,0.07,0.26,alu,0.52,0.52,1.14); B(0.7,0.015,0.2,dark,0.52,0.56,1.16,root,0); }
      else { outline(0.12,0.7,0.92,1.28,z,0.02); outline(0.12,1.96,0.92,2.6,z,0.02); B(0.07,0.14,0.05,chrome,0.24,1.05,z); B(0.07,0.14,0.05,chrome,0.24,2.12,z); B(0.8,0.07,0.2,alu,0.52,0.56,-1.12); }
      outline(-1.02,0.7,-0.06,1.28,z,0.02); B(0.07,0.14,0.05,chrome,-0.94,1.05,z); outline(-3.32,0.7,-2.44,1.28,z,0.02); B(0.07,0.14,0.05,chrome,-2.54,1.05,z);
      B(0.72,0.34,0.03,glass,-2.55,2.3,z); outline(-2.93,2.11,-2.17,2.49,z+s*0.006,0.03,chrome);
      B(0.95,0.09,0.03,alu,-0.55,0.68,z); B(0.85,0.09,0.03,alu,-2.9,0.68,z);
      // arch trim
      const A = arch(RX,Y0,0.4,8).map(([x,y]) => [RX+(x-RX)*1.25,y*0.95+0.03]); for(let i=0;i<8;i++) bar([A[i][0],A[i][1],z],[A[i+1][0],A[i+1][1],z],0.05,chrome);
      // corner warning lights and floodlights
      B(0.36,0.17,0.06,redL,X0+0.3,2.63,z+s*0.01); B(0.36,0.17,0.06,blueL,X1-0.62,2.63,z+s*0.01); B(0.3,0.14,0.08,clearL,-1.75,2.62,z+s*0.01); [X0+0.3,X1-0.62,-1.75].forEach(x => outline(x-0.2,2.53,x+0.2,2.73,z+s*0.01,0.03,chrome));
      B(0.12,0.06,0.03,amberL,-0.02,0.66,z); B(0.12,0.06,0.03,redL,-3.3,0.66,z+s*0.01);
    });
    // front face of the box above the cab
    decal(1.5,0.2,text('AMBULANCE','#c62820'),X1+0.012,2.415-0.02,0,'F');
    // roof light bar
    const LX = X1-0.42; B(0.42,0.08,2.2,dark,LX,Y1+0.03,0); SIDES.forEach(s => [0,1,2].forEach(i => B(0.34,0.2,0.32,i==2?clearL:(s>0?redL:blueL),LX,Y1+0.16,s*(0.93-i*0.34),root,0.05))); B(0.3,0.16,0.16,dark,LX,Y1+0.13,0);
    SIDES.forEach(s => { B(0.03,0.13,0.3,s>0?redL:blueL,X1-0.0,2.24,s*0.98); });
    // rear light bar
    const BX = X0+0.22; B(0.3,0.07,2.2,dark,BX,Y1+0.03,0); SIDES.forEach(s => { B(0.24,0.16,0.5,s>0?blueL:redL,BX,Y1+0.13,s*0.8,root,0.04); B(0.24,0.16,0.3,amberL,BX,Y1+0.13,s*0.36,root,0.04); });
    // roof: team panel with heartbeat, vents, antennas
    B(2.7,0.03,1.7,team,-1.45,Y1+0.012,0,root,0); const roofB = group(-1.45,Y1+0.03,0); roofB.rotation.x = -Math.PI/2;
    const rb = [[-1.3,0],[-0.62,0],[-0.5,0.16],[-0.36,0],[-0.24,-0.2],[-0.04,0.68],[0.2,-0.68],[0.38,0.24],[0.5,0],[0.7,0],[0.84,0.16],[0.98,0],[1.3,0]];
    for(let i=0;i<rb.length-1;i++) bar([...rb[i],0.01],[...rb[i+1],0.01],0.13,white,roofB,0.03);
    B(0.4,0.14,0.5,alu,0.2,Y1+0.07,0.72); for(let i=0;i<4;i++) B(0.03,0.02,0.42,dark,0.07+i*0.09,Y1+0.145,0.72,root,0);
    cY(0.16,0.1,alu,0.2,Y1+0.05,-0.75,root,14); cY(0.2,0.03,alu,0.2,Y1+0.11,-0.75,root,14); [0.3,-0.3].forEach(z => { cY(0.04,0.05,dark,0.1,Y1+0.03,z); bar([0.1,Y1,z],[0.0,Y1+0.75,z],0.02,dark); });
    // rear doors, step
    const rx = X0-0.004;
    B(0.03,0.5,2.3,team,rx,YS,0,root,0); [-0.29,0.29].forEach(o => B(0.035,0.035,2.3,dark,rx,YS+o,0,root,0));
    SIDES.forEach(s => {
      const zc = s*0.42; [[0.74,0.02],[2.5,0.02]].forEach(([y,t]) => B(t,t,0.82,seamM,rx-0.012,y,zc,root,0)); B(0.02,1.76,0.02,seamM,rx-0.016,1.62,s*0.83,root,0);
      B(0.04,0.44,0.5,glass,rx-0.012,2.2,zc); [1.97,2.43].forEach(y => B(0.05,0.03,0.56,chrome,rx-0.014,y,zc,root,0)); SIDES.forEach(q => B(0.05,0.48,0.03,chrome,rx-0.014,2.2,zc+q*0.27,root,0));
      B(0.05,0.22,0.06,chrome,rx-0.03,1.18,s*0.1); grab([rx,1.0,s*0.68],[rx,2.0,s*0.68],[-0.07,0,0]); [0.95,2.35].forEach(y => B(0.05,0.14,0.05,chrome,rx-0.012,y,s*0.83));
      B(0.04,0.46,0.2,chrome,rx-0.01,1.0,s*1.0); [redL,amberL,clearL].forEach((m,i) => B(0.05,0.12,0.15,m,rx-0.02,1.15-i*0.15,s*1.0));
      B(0.06,0.17,0.32,s>0?blueL:redL,rx-0.01,2.63,s*0.94); B(0.14,0.16,0.2,rubber,X0-0.38,0.54,s*0.95);
    });
    B(0.02,1.76,0.025,dark,rx-0.016,1.62,0,root,0); B(0.06,0.12,0.4,redL,rx-0.01,2.63,0);
    B(0.38,0.12,2.1,alu,X0-0.17,0.54,0); B(0.32,0.02,1.9,dark,X0-0.17,0.61,0,root,0); for(let i=0;i<7;i++) B(0.3,0.02,0.04,alu,X0-0.17,0.625,-0.75+i*0.25,root,0); B(0.02,0.1,0.34,white,X0-0.365,0.54,0,root,0);
    cX(0.05,0.8,steel,-2.9,0.44,0.62); B(0.06,0.2,0.05,steel,-2.9,0.53,0.62);
    SIDES.forEach(s => { B(0.03,0.34,0.5,rubber,-2.4,0.5,s*0.86); });
  }
});
