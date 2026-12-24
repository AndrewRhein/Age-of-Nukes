registerVehicle({ id:'firetruck', nation:'United States', name:'Ladder Fire Engine', role:'Puts out burning buildings; long roof ladder turns and raises',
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
    const red = paint(0xc3201b), yellow = M(0xf0c020), hoseM = M(0xd9b36a), W = 1.25;
    // ===== chassis =====
    B(9.9,0.26,0.16,dark,-0.1,0.78,0.42); B(9.9,0.26,0.16,dark,-0.1,0.78,-0.42);
    B(9.7,0.6,0.7,dark,-0.1,0.95,0);
    [3.35,-2.3,-3.5].forEach(x => { cZ(0.09,1.9,steel,x,0.54,0); add(new THREE.SphereGeometry(0.2,10,8), steel, x,0.56,0); B(1.0,0.07,0.12,steel,x,0.68,0.5); B(1.0,0.07,0.12,steel,x,0.68,-0.5); });
    bar([3.2,0.62,0],[-2.2,0.58,0],0.1,steel,root,0.1,true);
    const F = {r:0.54, w:0.32, ri:0.31, nuts:10, lugs:18, rim:chrome};
    SIDES.forEach(s => { wheel(3.35,s*1.07,s,Object.assign({dish:0.04},F)); wheel(-2.3,s*1.07,s,Object.assign({dual:true,dish:0.12},F)); wheel(-3.5,s*1.07,s,Object.assign({dual:true,dish:0.12},F)); });

    // ===== cab =====
    const b = 0.04;
    extrude([[1.64,0.55],...arch(3.35,0.55,0.7),[5.08,0.55],[5.14,1.66],[1.64,1.66]], 2*W, red, 0, root, b);
    extrude([[1.64,1.74],[5.12,1.74],[4.84,2.8],[4.68,2.9],[1.64,2.9]], 2*W, white, 0, root, b);
    B(3.0,0.05,1.9,white,3.1,2.95,0);
    SIDES.forEach(s => {
      const z = s*(W+0.005);
      B(3.44,0.2,0.03,team,3.39,1.57,z); B(3.44,0.035,0.04,white,3.39,1.45,z,root,0); B(3.44,0.035,0.04,white,3.39,1.69,z,root,0);
      lip(3.35,0.56,s*W,0.71,0.045,chrome);
      // front door
      outline(4.0,0.72,4.95,2.75,z); extrude([[4.1,1.82],[4.95,1.82],[4.74,2.62],[4.1,2.62]],0.03,glass,z+s*0.005,root,0.01);
      B(0.2,0.05,0.05,chrome,4.14,1.3,z+s*0.02); B(0.95,0.1,0.18,chrome,4.5,0.5,s*1.16); B(0.8,0.02,0.14,dark,4.5,0.56,s*1.16,root,0);
      // crew door
      outline(1.76,0.72,2.62,2.75,z); B(0.68,0.8,0.03,glass,2.19,2.22,z+s*0.005); B(0.62,0.72,0.03,glass,3.32,2.24,z+s*0.005);
      B(0.2,0.05,0.05,chrome,2.46,1.3,z+s*0.02); B(0.9,0.1,0.18,chrome,2.2,0.5,s*1.16); B(0.78,0.02,0.14,dark,2.2,0.56,s*1.16,root,0);
      grab([3.88,1.25,z],[3.88,2.5,z],[0,0,s*0.07]); grab([2.74,1.25,z],[2.74,2.5,z],[0,0,s*0.07]);
      B(0.05,0.66,0.62,chrome,1.73,1.05,s*0.93);
      // mirrors
      bar([4.8,2.62,s*1.22],[5.18,2.6,s*1.5],0.04,chrome); bar([5.0,1.84,s*1.22],[5.18,1.95,s*1.5],0.04,chrome);
      B(0.1,0.62,0.26,chrome,5.2,2.28,s*1.52); B(0.02,0.5,0.2,glass,5.145,2.28,s*1.52,root,0);
      // roof team panels, lights, horn
      B(2.3,0.03,0.5,team,2.95,2.99,s*0.62); 
    });
    // windshield (leans back)
    const ws = group(4.99,2.25,0); ws.rotation.z = 0.258;
    B(0.04,0.9,1.08,glass,0.035,0,0.575,ws); B(0.04,0.9,1.08,glass,0.035,0,-0.575,ws); B(0.06,0.98,0.05,white,0.035,0,0,ws);
    SIDES.forEach(s => { bar([0.07,-0.42,s*0.9],[0.07,0.2,s*0.35],0.03,dark,ws); B(0.05,0.05,0.12,dark,0.06,-0.42,s*0.9,ws); });
    // roof light bars either side of the ladder
    SIDES.forEach(s => {
      B(0.42,0.07,0.62,dark,4.42,2.97,s*0.88);
      [redL,clearL,redL].forEach((m,i) => B(0.34,0.17,0.19,m,4.42,3.08,s*(0.68+i*0.2),root,0.04));
      B(0.05,0.15,0.6,chrome,4.2,3.06,s*0.88);
      cX(0.06,0.55,chrome,3.75,3.06,s*1.08); add(cyl(0.11,0.06,0.18,12),chrome,4.06,3.06,s*1.08).rotation.z = -Math.PI/2;
      cY(0.11,0.16,redL,1.9,3.03,s*1.05,root,10,0.13);
    });
    // face: grille, headlights, bumper, bell, siren
    B(0.08,0.72,1.12,chrome,5.2,1.16,0); B(0.04,0.66,0.98,dark,5.235,1.16,0,root,0);
    for(let i=0;i<6;i++) B(0.05,0.045,1.0,chrome,5.255,0.9+i*0.105,0,root,0);
    for(let i=0;i<5;i++) B(0.05,0.66,0.03,chrome,5.262,1.16,-0.4+i*0.2,root,0);
    B(0.05,0.2,2.3,white,5.16,1.64,0); decal(0.95,0.18,text('FIRE','#c3201b'),5.192,1.645,0,'F'); SIDES.forEach(s => B(0.02,0.12,0.55,team,5.185,1.64,s*0.82,root,0)); 
    SIDES.forEach(s => {
      B(0.08,0.3,0.54,chrome,5.2,1.0,s*0.9); [0.77,1.03].forEach(z => { cX(0.105,0.05,clearL,5.25,1.0,s*z); add(new THREE.TorusGeometry(0.11,0.018,6,16),chrome,5.265,1.0,s*z).rotation.y = Math.PI/2; });
      B(0.08,0.22,0.54,chrome,5.2,1.32,s*0.9); B(0.05,0.15,0.22,redL,5.25,1.32,s*0.77); B(0.05,0.15,0.2,amberL,5.25,1.32,s*1.02);
    });
    B(0.62,0.34,2.5,chrome,5.5,0.62,0,root,0.07); B(0.02,0.1,2.3,team,5.812,0.62,0,root,0); B(0.5,0.04,2.3,alu,5.48,0.8,0);
    B(0.44,0.09,0.75,dark,5.48,0.84,0); for(let i=0;i<5;i++) B(0.4,0.05,0.1,hoseM,5.48,0.9,-0.28+i*0.14);
    cY(0.03,0.2,chrome,5.5,0.9,0.85); add(new THREE.LatheGeometry([[0.17,0],[0.12,0.07],[0.1,0.18],[0.05,0.24],[0,0.25]].map(p=>new THREE.Vector2(...p)),14), M(0xd8a93a,{roughness:0.3}),5.5,0.95,0.85);
    cX(0.14,0.3,chrome,5.55,0.97,-0.85); cX(0.09,0.02,dark,5.71,0.97,-0.85); B(0.1,0.08,0.1,dark,5.5,0.83,-0.85);
    SIDES.forEach(s => { cX(0.05,0.08,steel,5.83,0.55,s*0.55); add(new THREE.TorusGeometry(0.06,0.018,6,12),steel,5.87,0.55,s*0.55); bar([5.55,0.8,s*1.15],[5.55,1.2,s*1.15],0.025,yellow); });

    // ===== pump panel =====
    B(1.05,0.12,2.3,alu,1.1,0.62,0); B(1.0,1.8,2.36,dark,1.1,1.5,0);
    SIDES.forEach(s => {
      const z = s*1.2; B(0.92,1.62,0.06,chrome,1.1,1.55,z); B(0.95,0.14,0.36,alu,1.1,0.6,s*1.1); B(0.8,0.02,0.3,dark,1.1,0.68,s*1.1,root,0);
      for(let r=0;r<2;r++) for(let i=0;i<4;i++){ cZ(0.085,0.03,white,0.79+i*0.207,2.2-r*0.21,z+s*0.035,root,14); add(new THREE.TorusGeometry(0.085,0.012,5,14),dark,0.79+i*0.207,2.2-r*0.21,z+s*0.05); bar([0.79+i*0.207,2.2-r*0.21,z+s*0.054],[0.83+i*0.207,2.24-r*0.21,z+s*0.054],0.014,redL); }
      for(let i=0;i<5;i++){ B(0.05,0.1,0.06,[yellow,redL,blueL,white,amberL][i],0.78+i*0.16,1.76,z+s*0.045); }
      [[0.86,1.4,0.1],[1.34,1.4,0.1],[0.86,1.06,0.1]].forEach(([x,y,r]) => { cZ(r,0.12,alu,x,y,z+s*0.07); cZ(r+0.02,0.05,redL,x,y,z+s*0.14,root,8); B(0.3,0.03,0.03,chrome,x,y,z+s*0.17); });
      cZ(0.18,0.12,alu,1.32,1.04,z+s*0.07,root,16); cZ(0.2,0.05,chrome,1.32,1.04,z+s*0.14,root,10); B(0.09,0.46,0.04,chrome,1.32,1.04,z+s*0.17);
    });

    // ===== body with roller shutters =====
    extrude([[-5.1,0.6],[-4.2,0.6],[-4.2,1.0],[-3.95,1.24],[-1.85,1.24],[-1.6,1.0],[-1.6,0.6],[0.52,0.6],[0.52,2.42],[-5.1,2.42]], 2*W, red, 0, root, b);
    const shutter = (x0,x1,y0,y1,s) => { const w=x1-x0,h=y1-y0,x=(x0+x1)/2,y=(y0+y1)/2,z=s*W; B(w,h,0.05,chrome,x,y,z); B(w-0.09,h-0.09,0.02,alu,x,y,z+s*0.025,root,0);
      const n=Math.round(h/0.12); for(let i=1;i<n;i++) B(w-0.1,0.016,0.02,steel,x,y0+0.04+i*(h-0.08)/n,z+s*0.03,root,0); B(w*0.7,0.04,0.05,chrome,x,y0+0.13,z+s*0.05); };
    SIDES.forEach(s => {
      const z = s*(W+0.005);
      shutter(-0.52,0.44,0.72,2.06,s); shutter(-1.52,-0.6,0.72,2.06,s); shutter(-2.86,-1.6,1.4,2.06,s); shutter(-4.16,-2.94,1.4,2.06,s); shutter(-5.02,-4.26,0.72,2.06,s);
      B(5.68,0.27,0.03,team,-2.29,2.27,z); B(5.68,0.035,0.04,white,-2.29,2.115,z,root,0); B(5.68,0.035,0.04,white,-2.29,2.425,z,root,0);
      decal(2.6,0.24,text('FIRE  RESCUE','#ffffff'),-2.29,2.27,z+s*0.022,s>0?'R':'L');
      // chrome fender trim
      [[-4.2,0.58,-4.2,1.0],[-4.2,1.0,-3.95,1.24],[-3.95,1.24,-1.85,1.24],[-1.85,1.24,-1.6,1.0],[-1.6,1.0,-1.6,0.58]].forEach(q => bar([q[0],q[1],z],[q[2],q[3],z],0.07,chrome));
      B(2.0,0.1,0.14,alu,-0.55,0.58,s*1.2); B(0.85,0.1,0.14,alu,-4.65,0.58,s*1.2);
      [-1.4,-0.1,-4.6].forEach(x => { B(0.14,0.07,0.03,redL,x,0.67,z+s*0.01); });
      // stabiliser jack stowed behind the pump
      B(0.24,0.34,0.4,yellow,-1.5,0.5,s*0.98); B(0.3,0.06,0.44,steel,-1.5,0.32,s*0.98);
      grab([0.3,2.46,s*1.12],[-4.8,2.46,s*1.12],[0,0.2,0],0.04); [-0.7,-1.7,-2.7,-3.7].forEach(x => bar([x,2.44,s*1.12],[x,2.66,s*1.12],0.035,chrome));
    });
    // deck: tread plate, team panels, hoses, boxes
    B(5.6,0.05,2.36,alu,-2.29,2.47,0);
    SIDES.forEach(s => B(2.0,0.04,0.5,team,-1.95,2.5,s*0.84));
    B(1.1,0.3,2.3,red,1.02,2.45,0); B(1.0,0.05,2.2,dark,1.02,2.6,0);
    for(let i=0;i<13;i++) B(0.92,0.12,0.12,i%4==3?M(0xe8e0cf):hoseM,1.02,2.66,-0.96+i*0.16,root,0.03);
    SIDES.forEach(s => { B(0.9,0.28,0.48,white,-0.42,2.62,s*0.84); B(0.92,0.05,0.5,alu,-0.42,2.77,s*0.84); B(0.1,0.06,0.03,chrome,-0.42,2.68,s*1.09); });
    cX(0.1,1.9,dark,-1.95,2.6,0.72); cX(0.1,1.9,dark,-1.95,2.6,0.96); [-2.7,-1.2].forEach(x => { B(0.08,0.24,0.56,chrome,x,2.58,0.84); });
    cX(0.03,1.95,yellow,-1.95,2.56,-0.7); cX(0.03,1.95,redL,-1.95,2.56,-0.84); cX(0.03,1.95,yellow,-1.95,2.56,-0.98); [-2.7,-1.2].forEach(x => { B(0.07,0.1,0.5,chrome,x,2.55,-0.84); });
    // ladder cradle
    SIDES.forEach(s => bar([0.42,2.45,s*0.6],[0.42,3.1,s*0.56],0.1,chrome)); B(0.14,0.1,1.3,chrome,0.42,3.08,0); B(0.16,0.04,1.1,rubber,0.42,3.14,0);

    // ===== rear =====
    decal(2.3,1.45,(g,w,h) => { g.fillStyle='#f2c81e'; g.fillRect(0,0,w,h); g.fillStyle='#c3201b'; const st=w/9; for(let k=-8;k<18;k+=2) for(const d of [0,1]){ g.save(); g.beginPath(); g.rect(d?w/2:0,0,w/2,h); g.clip(); g.beginPath(); const y=k*st*0.75; g.moveTo(w/2,y); g.lineTo(w/2,y+st*0.75); const e=d?w:0; g.lineTo(e,y+st*0.75+w/2); g.lineTo(e,y+w/2); g.closePath(); g.fill(); g.restore(); } },-5.165,1.45,0,'B',root,512);
    B(0.42,0.1,2.44,alu,-5.3,0.56,0); B(0.36,0.02,2.3,dark,-5.3,0.62,0,root,0); B(0.04,0.1,2.44,team,-5.52,0.56,0,root,0);
    B(0.04,0.3,2.44,white,-5.16,2.28,0); decal(1.1,0.25,text('FIRE','#c3201b'),-5.19,2.28,0,'B');
    B(0.05,1.2,1.0,chrome,-5.17,1.32,0); B(0.03,1.1,0.9,alu,-5.2,1.32,0,root,0); for(let i=1;i<9;i++) B(0.03,0.018,0.9,steel,-5.212,0.8+i*0.12,0,root,0); B(0.06,0.04,0.6,chrome,-5.23,0.9,0);
    SIDES.forEach(s => {
      B(0.05,0.62,0.2,chrome,-5.18,1.05,s*1.08); [redL,amberL,clearL].forEach((m,i) => B(0.05,0.16,0.15,m,-5.21,1.25-i*0.19,s*1.08));
      B(0.05,0.14,0.26,redL,-5.2,2.28,s*1.0); grab([-5.17,0.95,s*0.72],[-5.17,2.05,s*0.72],[-0.08,0,0]);
      cY(0.1,0.16,s>0?redL:amberL,-4.95,2.57,s*1.02,root,10,0.12);
    });
    // side exhaust
    cZ(0.07,0.5,chrome,-1.7+0.55,0.42,1.05); bar([-1.15,0.42,0.85],[-1.15,0.75,0.5],0.09,steel);

    // ===== aerial ladder: ladder_turn spins on Y, ladder_raise tilts on Z at the hinge, sections 2 and 3 slide on X =====
    cY(0.86,0.12,steel,-4.05,2.54,0,root,28);
    const turn = group(-4.05,2.6,0); turn.name = 'ladder_turn';
    cY(0.8,0.1,alu,0,0.05,0,turn,28); add(new THREE.TorusGeometry(0.8,0.03,6,32),yellow,0,0.09,0,turn).rotation.x = Math.PI/2;
    B(0.9,0.2,0.7,red,0,0.2,0,turn);
    SIDES.forEach(s => { extrude([[-0.42,0.1],[0.42,0.1],[0.16,0.72],[-0.16,0.72]],0.1,red,s*0.62,turn,0.02); cZ(0.11,0.06,chrome,0,0.6,s*0.69,turn); });
    cZ(0.06,1.36,steel,0,0.6,0,turn);
    B(0.3,0.5,0.24,dark,-0.35,0.35,0.86,turn); const pan = B(0.26,0.04,0.26,chrome,-0.35,0.62,0.86,turn); [-0.08,0,0.08].forEach((d,i) => bar([-0.35+d,0.62,0.86],[-0.35+d,0.74,0.86],0.025,[redL,yellow,blueL][i],turn));
    const raise = group(0,0.6,0,turn); raise.name = 'ladder_raise';
    const rung = M(0xeef0ee), rail = paint(0xe9ebe8);
    function section(p, L, hw, y0, h, x0){
      SIDES.forEach(s => {
        B(L,0.1,0.07,rail,x0+L/2,y0,s*hw,p,0.015); B(L,0.06,0.06,rail,x0+L/2,y0+h,s*hw,p,0.01);
        const n = Math.round(L/0.62); for(let i=0;i<n;i++){ const a=x0+0.03+i*(L-0.06)/n, c=x0+0.03+(i+1)*(L-0.06)/n; bar(i%2?[a,y0+h,s*hw]:[a,y0,s*hw], i%2?[c,y0,s*hw]:[c,y0+h,s*hw], 0.04, rail, p); }
        [x0+0.03,x0+L-0.03].forEach(x => bar([x,y0,s*hw],[x,y0+h,s*hw],0.055,rail,p));
      });
      const n = Math.round(L/0.36); for(let i=0;i<=n;i++) cZ(0.026,hw*2,rung,x0+0.06+i*(L-0.12)/n,y0+0.02,0,p,6);
    }
    section(raise,8.3,0.54,0,0.54,-0.12);
    const s2 = group(0.9,0,0,raise); s2.name = 'ladder_section_2'; section(s2,8.0,0.44,0.07,0.42,0);
    const s3 = group(0.9,0,0,s2); s3.name = 'ladder_section_3'; section(s3,7.75,0.34,0.14,0.32,0);
    SIDES.forEach(s => {
      [2.2,5.0,7.9].forEach(x => B(0.16,0.12,0.08,steel,x,0.1,s*0.49,raise)); [2.0,4.6,7.4].forEach(x => B(0.14,0.1,0.08,steel,x,0.16,s*0.39,s2));
      // sign board on the ladder
      B(2.7,0.46,0.04,white,3.0,0.27,s*0.59,raise); B(2.6,0.36,0.03,team,3.0,0.27,s*0.605,raise,0); decal(1.7,0.3,text('LADDER 7','#ffffff'),3.0,0.27,s*0.627,s>0?'R':'L',raise);
      // lift ram
      bar([0.36,0.24,s*0.32],[1.2,0.42,s*0.32],0.15,dark,turn,0.15,true); bar([1.1,0.4,s*0.32],[1.75,0.55,s*0.32],0.09,chrome,turn,0.09,true);
    });
    // water cannon and floodlights on the tip
    B(0.16,0.2,0.62,redL,7.74,0.3,0,s3); cX(0.075,0.5,chrome,8.02,0.36,0,s3); cX(0.1,0.14,dark,8.3,0.36,0,s3);
    SIDES.forEach(s => { B(0.12,0.16,0.18,dark,7.72,0.52,s*0.32,s3); B(0.02,0.12,0.14,clearL,7.785,0.52,s*0.32,s3,0); });
  }
});
