registerVehicle({ id:'policecar', nation:'United States', name:'Police Cruiser', role:'Fast patrol car that keeps order in the city',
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
    const FX = 1.55, RX = -1.5, WR = 0.37, AR = 0.45;
    const hw = lerpT([[-2.6,0.80],[-2.3,0.93],[-1.5,0.98],[1.5,0.98],[2.2,0.92],[2.55,0.76]]);
    const ys = lerpT([[-2.6,0.94],[-2.4,1.0],[-1.0,1.0],[1.5,0.97],[2.2,0.93],[2.45,0.87],[2.55,0.79]]);
    const ay = x => { for(const c of [FX,RX]) if(Math.abs(x-c) < AR) return WR+Math.sqrt(AR*AR-(x-c)**2); return 0; };
    const ring = (x, a=ay(x)) => { const w=hw(x), t=ys(x), e=x>2.4||x<-2.45?0.08:0; return [[0.25+e,w-0.1],[0.34+e,w-0.02],[0.62,w],[t-0.07,w-0.03],[t,w-0.12],[t+0.035,w*0.6],[t+0.045,0]].map(([y,z]) => [Math.max(y,a),z]); };
    const A = c => Array.from({length:13}, (_,i) => c-AR*Math.cos(i/12*Math.PI));
    // ===== body: black nose and tail, white doors =====
    loft([1.02,...A(FX),2.2,2.36,2.45,2.55], ring, black);
    loft([-0.98,-0.4,0.2,1.02], ring, white);
    loft([-2.6,-2.45,-2.3,...A(RX),-0.98], ring, black);
    B(4.5,0.4,1.24,dark,0,0.45,0); [FX,RX].forEach(x => { cZ(0.05,1.6,steel,x,WR,0); });
    // team stripe wrapped round the flanks
    const zAt = (x,y) => { const r = ring(x,0); for(let i=1;i<r.length;i++) if(y <= r[i][0]) return r[i-1][1]+(r[i][1]-r[i-1][1])*(y-r[i-1][0])/(r[i][0]-r[i-1][0]); return r[0][1]; };
    const BX = [-2.42,-2.3,...A(RX),-0.98,0.2,1.02,...A(FX),2.05];
    const band = (mat,y0,y1,o) => SIDES.forEach(s => loft(BX, x => { const a=ay(x)+0.022, l=Math.max(y0,a), h=Math.max(y1,a+0.004), p=zAt(x,l), q=zAt(x,h), r=[[l,p-0.02],[l,p+o],[h,q+o],[h,q-0.02]]; return s>0 ? r : r.map(([y,z]) => [y,-z]).reverse(); }, mat, false));
    band(team,0.735,0.88,0.014); band(white,0.71,0.735,0.012); band(white,0.88,0.902,0.012);
    const F = {r:WR, w:0.25, ri:0.225, rim:M(0x3a3d40), dish:0.03, nuts:5, lugs:26, holes:10};
    SIDES.forEach(s => { [FX,RX].forEach(x => { const g = wheel(x,s*0.835,s,F); for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; bar([Math.cos(a)*0.1,Math.sin(a)*0.1,s*0.105],[Math.cos(a)*0.215,Math.sin(a)*0.215,s*0.118],0.026,alu,g); } lip(x,WR,s*0.955,AR,0.025,dark); }); });

    // ===== cabin =====
    const yB = 0.98, yT = 1.5, zB = 0.82, zT = 0.65;
    frustum([[-1.95,zB],[1.0,zB],[1.0,-zB],[-1.95,-zB]],[[-1.2,zT],[0.22,zT],[0.22,-zT],[-1.2,-zT]],yB-0.02,yT,glass);
    frustum([[-1.27,zT+0.05],[0.29,zT+0.05],[0.29,-zT-0.05],[-1.27,-zT-0.05]],[[-1.15,zT-0.04],[0.17,zT-0.04],[0.17,-zT+0.04],[-1.15,-zT+0.04]],yT-0.02,yT+0.06,white);
    SIDES.forEach(s => {
      bar([1.02,yB,s*zB],[0.24,yT,s*(zT+0.01)],0.075,white); bar([-1.95,yB,s*zB],[-1.22,yT,s*(zT+0.01)],0.11,black); bar([-0.42,yB,s*(zB+0.01)],[-0.42,yT,s*(zT+0.02)],0.09,black,root,0.03);
      // solid rear quarter
      const q = group(0,0,0); [[-1.72,-1.3],[-1.6,-1.24],[-1.48,-1.18]].forEach(([a,c]) => bar([a,yB,s*(zB+0.004)],[c,yT-0.01,s*(zT+0.012)],0.13,black,q,0.03));
      bar([-1.95,yB+0.02,s*(zB+0.01)],[1.0,yB+0.02,s*(zB+0.01)],0.045,chrome);
      // doors
      const z = s*0.985; [[-0.96],[-0.42],[0.98]].forEach(([x]) => bar([x,0.36,s*0.968],[x,0.71,s*0.968],0.016,seamM,root,0.03)); B(1.94,0.016,0.03,seamM,0.01,0.36,s*0.965,root,0);
      [-0.26-0.55,0.0-0.28].forEach(x => { B(0.17,0.035,0.05,dark,x,0.93,s*0.945); });
      decal(1.3,0.27,text('POLICE','#16181c'),0.02,0.525,s*0.992,s>0?'R':'L');
      B(1.94,0.08,0.08,dark,0.01,0.29,s*0.91);
      // mirrors, spotlights
      bar([0.72,1.02,s*0.82],[0.74,1.1,s*0.98],0.04,dark); B(0.13,0.15,0.2,black,0.76,1.14,s*1.04); B(0.02,0.11,0.15,glass,0.69,1.14,s*1.04,root,0);
      bar([0.88,1.06,s*0.8],[1.0,1.14,s*0.88],0.03,chrome); cX(0.085,0.12,chrome,1.05,1.17,s*0.88,root,14); cX(0.07,0.02,clearL,1.118,1.17,s*0.88,root,14);
      bar([1.02,1.02,s*0.55],[0.72,1.2,s*0.1],0.022,dark);
      // lamps
      const hl = B(0.3,0.12,0.36,clearL,2.375,0.76,s*0.665); hl.rotation.y = -s*0.4; const hc = B(0.28,0.17,0.4,chrome,2.35,0.76,s*0.655); hc.rotation.y = -s*0.4;
      B(0.16,0.09,0.08,amberL,2.24,0.76,s*0.885); B(0.07,0.09,0.2,dark,2.53,0.42,s*0.55); cX(0.05,0.03,clearL,2.57,0.42,s*0.55);
      B(0.1,0.15,0.46,redL,-2.58,0.82,s*0.52); B(0.05,0.05,0.12,clearL,-2.625,0.82,s*0.5); B(0.2,0.13,0.05,redL,-2.45,0.82,s*0.865);
      cX(0.045,0.2,chrome,-2.62,0.31,s*0.5); B(0.05,0.05,0.14,amberL,-2.63,0.5,s*0.62);
    });
    // hood, trunk
    const hood = (x) => ys(x)+0.045; 
    loft([1.08,1.5,2.2,2.4], x => [[hood(x)-0.02,0.26],[hood(x)+0.013,0.26],[hood(x)+0.013,-0.26],[hood(x)-0.02,-0.26]], team, false);
    SIDES.forEach(s => { loft([1.08,1.5,2.2,2.4], x => [[hood(x)-0.03,s*0.31+0.02],[hood(x)+0.012,s*0.31+0.02],[hood(x)+0.012,s*0.31-0.02],[hood(x)-0.03,s*0.31-0.02]], white, false);
      loft([1.1,1.5,2.2,2.36], x => [[ys(x)-0.02,s*0.72+0.008],[ys(x)+0.03,s*0.72+0.008],[ys(x)+0.03,s*0.72-0.008],[ys(x)-0.02,s*0.72-0.008]], seamM, false); });
    B(0.42,0.035,1.2,team,-2.24,1.035,0); B(0.025,0.03,1.3,seamM,-2.0,1.035,0,root,0); B(0.08,0.05,1.5,black,-2.5,1.03,0);
    // face: grille, bumper, push bar
    B(0.06,0.2,0.92,dark,2.54,0.7,0); for(let i=0;i<4;i++) B(0.05,0.022,0.92,chrome,2.56,0.63+i*0.05,0,root,0);
    B(0.05,0.09,0.76,dark,2.54,0.41,0,root,0); B(0.14,0.13,1.5,black,2.52,0.51,0,root,0.03); 
    const px = 2.72; SIDES.forEach(s => { extrude([[px-0.05,0.3],[px+0.04,0.3],[px+0.06,0.62],[px-0.0,0.86],[px-0.09,0.86],[px-0.03,0.62]],0.07,steel,s*0.3,root,0.012); B(0.2,0.07,0.06,steel,px-0.11,0.45,s*0.3); B(0.2,0.07,0.06,steel,px-0.11,0.64,s*0.3);
      bar([px,0.36,s*0.3],[px-0.06,0.36,s*0.74],0.06,steel); bar([px,0.74,s*0.3],[px-0.06,0.74,s*0.74],0.06,steel); bar([px-0.06,0.33,s*0.74],[px-0.06,0.77,s*0.74],0.06,steel); B(0.035,0.42,0.05,rubber,px+0.06,0.52,s*0.3); B(0.05,0.06,0.16,s>0?redL:blueL,px+0.03,0.8,s*0.17); });
    [0.36,0.55,0.74].forEach(y => B(0.05,0.08,0.6,steel,px+0.01,y,0));
    // tail: plate, bumper
    B(0.12,0.17,1.56,black,-2.6,0.55,0,root,0.03); B(0.03,0.15,0.36,white,-2.612,0.76,0); B(0.1,0.1,1.0,dark,-2.56,0.38,0); B(0.02,0.07,1.3,team,-2.665,0.56,0,root,0); B(0.03,0.03,0.8,chrome,-2.625,0.9,0,root,0);
    // roof light bar
    const lx = -0.32, ly = yT+0.06; SIDES.forEach(s => { B(0.12,0.06,0.08,dark,lx,ly+0.02,s*0.5); }); B(0.34,0.05,1.36,dark,lx,ly+0.06,0);
    SIDES.forEach(s => { [0,1].forEach(i => B(0.3,0.14,0.225,s>0?redL:blueL,lx,ly+0.15,s*(0.54-i*0.235),root,0.04)); B(0.2,0.09,0.02,alu,lx,ly+0.13,s*0.665,root,0); });
    B(0.28,0.13,0.17,clearL,lx,ly+0.145,0,root,0.03); B(0.36,0.02,1.3,dark,lx,ly+0.085,0,root,0);
    decal(0.62,0.42,text('27','#16181c'),-0.83,yT+0.068,0,'T'); 
    [0.5,-0.5].forEach(z => { cY(0.03,0.04,dark,-1.12,yT+0.07,z); }); bar([-1.12,yT+0.06,0.5],[-1.24,yT+0.6,0.5],0.014,dark); bar([-2.1,1.03,-0.65],[-2.2,1.65,-0.65],0.014,dark); cY(0.03,0.05,dark,-2.1,1.04,-0.65);
    B(0.05,0.05,0.5,blueL,-1.36,1.42,0.3); B(0.05,0.05,0.5,redL,-1.36,1.42,-0.3);
    decal(0.95,0.13,text('POLICE','#ffffff'),-2.679,0.56,0,'B');
    // small stuff: hood vents, grille uprights, rear demister lines, lens ribs, sill bolts, tow eyes
    SIDES.forEach(s => {
      for(let i=0;i<4;i++) B(0.03,0.03,0.2,dark,1.3+i*0.07,ys(1.3+i*0.07)+0.045,s*0.5,root,0);
      for(let i=0;i<3;i++) B(0.02,0.15,0.018,dark,-2.632,0.82,s*(0.4+i*0.12),root,0);
      for(let i=0;i<3;i++) B(0.31,0.145,0.014,dark,lx,ly+0.15,s*(0.425+i*0.235-0.235),root,0);
      bar([-1.0,1.03,s*0.815],[-0.94,1.45,s*0.675],0.03,black); bar([0.62,1.03,s*0.83],[0.56,1.3,s*0.755],0.03,dark);
      for(let i=0;i<5;i++) B(0.05,0.05,0.02,steel,-0.8+i*0.4,0.31,s*0.955,root,0);
      B(0.07,0.07,0.05,redL,-2.64,0.44,s*0.68); B(0.06,0.1,0.02,seamM,-1.95,0.92,s*0.945,root,0); add(new THREE.TorusGeometry(0.045,0.014,5,10),steel,px+0.07,0.42,s*0.3);
    });
    for(let i=0;i<9;i++) B(0.035,0.17,0.016,chrome,2.56,0.7,-0.4+i*0.1,root,0);
    for(let i=0;i<5;i++) bar([-1.84+i*0.12,1.0+i*0.0835,0.68-i*0.02],[-1.84+i*0.12,1.0+i*0.0835,-0.68+i*0.02],0.014,seamM);
  }
});
