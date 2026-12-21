registerVehicle({ id:'home-rts', name:'House (standalone)', nation:'United States', role:'Family home that raises the population cap', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const PI = Math.PI;
  let seed = 5757; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- materials ----------
  const lawn    = paint(0x5f8a3c), conc = paint(0xb9b5ab), concL = paint(0xc8c4ba), concD = M(0x8c897f);
  const found   = paint(0x8e877c), foundB = M(0x7a746a);
  const sidingM = paint(0xcdc6b1), lap = M(0xb6af9c);
  const trim    = paint(0xf0ede4), trimM = M(0xe6e2d8);
  const shing   = paint(0x4a4b4f), sh1 = M(0x56575b), sh2 = M(0x444549), sh3 = M(0x3b3c3f), ridgeM = M(0x343538);
  const brick   = paint(0x8f4c38), mortar = M(0xb7a998), stone = paint(0x9b948a);
  const shutter = paint(0x2f3a45), shutterL = M(0x3b4855);
  const shakeA  = paint(0xa39b88), shakeB = M(0x938b79), shakeC = M(0xada592);
  const woodL   = paint(0xb38b62), woodD = M(0x8b6644);
  const metalD  = M(0x5d6266, {roughness:0.6}), brassM = M(0xc9a44a, {roughness:0.4});
  const glass = mats.glass, dark = mats.dark, team = mats.team, lampM = mats.lamp;

  // ---------- small helpers ----------
  function B(w,h,d,mat,x,y,z,parent,rx=0,ry=0,rz=0,bev=0.02){
    const m = add(box(w,h,d,bev), mat, x,y,z, parent);
    m.rotation.set(rx,ry,rz); return m;
  }
  function C(rt,rb,h,mat,x,y,z,seg=12,parent){ return add(cyl(rt,rb,h,seg), mat, x,y,z, parent); }
  const FRONT = X0 => ({ pos:(u,y,o)=>[X0+o,y,u], ang: PI/2 });
  const REAR  = X0 => ({ pos:(u,y,o)=>[X0-o,y,u], ang:-PI/2 });
  const RIGHT = Z0 => ({ pos:(u,y,o)=>[u,y,Z0+o], ang: 0 });
  const LEFT  = Z0 => ({ pos:(u,y,o)=>[u,y,Z0-o], ang: PI });
  function onFace(face, u, y, parent){ const g = group(...face.pos(u,y,0), parent); g.rotation.y = face.ang; return g; }
  function faceBox(face, u, y, out, len, h, th, mat, bev=0.01){
    const m = add(box(len,h,th,bev), mat, ...face.pos(u,y,out)); m.rotation.y = face.ang; return m;
  }
  const UP = new THREE.Vector3(0,1,0);
  function rod(p0, p1, w, mat, round=false, seg=8, parent){
    const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1), d = b.clone().sub(a), L = d.length();
    const m = add(round ? cyl(w/2, w/2, L, seg) : box(w, L, w, Math.min(0.01, w*0.15)), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, parent);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }

  // ---------- key dimensions (about 1.5x a real house: tall storeys, steep 12/12 roof) ----------
  const P = 1.0;                  // main roof pitch
  const Y0 = 0.12;                // pad top
  const FF = 0.95;                // first floor (raised stone foundation)
  const F2 = 4.35;                // second-floor band
  const EAVE = 7.9;               // main wall plate
  const T = 0.2, OHE = 0.5, OHR = 0.4;
  const HX0 = -6.2, HX1 = 3.0, HZ0 = -8.9, HZ1 = 2.0;           // main block
  const HC = (HX0+HX1)/2, HH = (HX1-HX0)/2;                    // ridge line x, half depth
  const BZ0 = -8.9, BZ1 = -4.5, BX1 = 4.4, BC = (BZ0+BZ1)/2, BH = (BZ1-BZ0)/2;   // front bay with cross gable
  const GX0 = -5.4, GX1 = 4.0, GZ0 = 2.0, GZ1 = 9.4, GE = 4.4;   // garage
  const GC = (GX0+GX1)/2, GH = (GX1-GX0)/2;
  const GF = 0.3;                 // garage floor
  const DZ = -1.2;                // front door / porch steps centre
  const root = () => K.root;

  // =====================================================================
  // PAD (thin lot slab right under the house) + garage apron
  // =====================================================================
  plate([[-6.97,-9.97],[6.75,-9.97],[6.75,9.97],[-6.97,9.97]], 0, Y0, lawn, undefined, 0.02);
  plate([[GX1,GZ0+0.05],[6.7,GZ0+0.05],[6.7,GZ1-0.05],[GX1,GZ1-0.05]], Y0-0.02, Y0+0.04, conc, undefined, 0.02);
  [4.9, 5.8].forEach(x => add(box(0.04,0.012,GZ1-GZ0-0.2,0), concD, x, Y0+0.045, (GZ0+GZ1)/2));
  add(box(2.6,0.012,0.04,0), concD, 5.4, Y0+0.045, (GZ0+GZ1)/2);
  // drip-edge gravel strips along the rear and left walls
  plate([[HX0-0.55,HZ0-0.45],[HX0,HZ0-0.45],[HX0,GZ1],[HX0-0.55,GZ1]], Y0-0.02, Y0+0.03, M(0x8b857a), undefined, 0.01);
  plate([[HX0,HZ0-0.85],[BX1+0.4,HZ0-0.85],[BX1+0.4,HZ0],[HX0,HZ0]], Y0-0.02, Y0+0.03, M(0x8b857a), undefined, 0.01);

  // =====================================================================
  // MASSING
  // =====================================================================
  const hp = [[HX0,HZ0],[BX1,HZ0],[BX1,BZ1],[HX1,BZ1],[HX1,HZ1],[HX0,HZ1]];
  const grow = (pts, e) => pts.map(([x,z]) => [x + (x>HC?e:-e), z + (z>-3?e:-e)]);
  plate(grow(hp, 0.05), 0, FF, found, undefined, 0.02);                       // stone foundation
  plate(hp, FF-0.02, EAVE, sidingM, undefined, 0.0);                          // two tall storeys
  extrude([[HX0,EAVE-0.01],[HX1,EAVE-0.01],[HC,EAVE+HH*P]], HZ1-HZ0, sidingM, (HZ0+HZ1)/2, undefined, 0);  // main attic prism
  const BG = group(0,0,0); BG.rotation.y = PI/2;                              // local x = -world z, local z = world x
  extrude([[-BZ1,EAVE-0.01],[-BZ0,EAVE-0.01],[-BC,EAVE+BH*P]], BX1-0.8, sidingM, (BX1+0.8)/2, BG, 0);
  plate([[GX0-0.04,GZ0],[GX1+0.04,GZ0],[GX1+0.04,GZ1+0.04],[GX0-0.04,GZ1+0.04]], 0, GF+0.02, found, undefined, 0.02);
  plate([[GX0,GZ0],[GX1,GZ0],[GX1,GZ1],[GX0,GZ1]], GF, GE, sidingM, undefined, 0.0);
  extrude([[GX0,GE-0.01],[GX1,GE-0.01],[GC,GE+GH*P]], GZ1-GZ0, sidingM, (GZ0+GZ1)/2, undefined, 0);

  // =====================================================================
  // ROOFS
  // =====================================================================
  // gable roof in a local frame (u across, z along ridge)
  function gableRoof(G, o){
    const {c, h, ye, a0, a1, r0, r1} = o;
    const p = o.p || P, oh = o.oh != null ? o.oh : OHE;
    const yO = ye-oh*p, yR = ye+h*p;
    const z0 = a0-r0, z1 = a1+r1, len = z1-z0, zm = (z0+z1)/2;
    const th = Math.atan(p), Ls = (h+oh)*Math.sqrt(1+p*p);
    const cuts = (o.cuts || []).slice().sort((x,y)=>x-y);
    const parts = o.split!=null ? [[o.split, z1, oh], [z0, o.split+0.02, -0.06]] : [[z0, z1, oh]];
    parts.forEach(([za, zb, ohh]) => {
      const a = c-h-ohh, b = c+h+ohh, yo = ye-ohh*p;
      extrude([[a,yo],[c,yR],[b,yo],[b,yo+T],[c,yR+T],[a,yo+T]], zb-za, shing, (za+zb)/2, G, 0.0);
      [-1,1].forEach(s => {
        let row = 0;
        for(let d=0.2; d<Ls-0.12; d+=0.25, row++){
          if((h+oh) - d*Math.cos(th) > h+ohh-0.06) continue;
          const u = c + s*(h+oh) - s*d*Math.cos(th), y = yO + T + d*Math.sin(th);
          const nu = s*Math.sin(th)*0.016, ny = Math.cos(th)*0.016;
          let start = za + 0.02;
          let first = row%2 ? 0.3 + rnd()*0.4 : 0;
          while(start < zb - 0.05){
            let seg = first ? first : 0.9 + rnd()*1.4; first = 0;
            seg = Math.min(seg, zb - 0.02 - start);
            const nc = cuts.find(cz => cz > start + 0.05 && cz < start + seg);
            if(nc != null) seg = nc - start;
            if(seg > 0.08 && !(o.hide && o.hide(s, u, start+seg/2))){
              const m = add(box(0.17,0.03,seg-0.03,0.008), [sh1,sh2,sh3][Math.floor(rnd()*3)], u+nu, y+ny, start+seg/2, G);
              m.rotation.z = -s*th;
            }
            start += seg;
          }
        }
      });
    });
    const cz0 = o.split!=null ? z0+0.3 : z0-0.02;
    add(box(0.34,0.09,z1+0.02-cz0,0.02), ridgeM, c, yR+T+0.02, (cz0+z1+0.02)/2, G);
    if(o.ridgeVent) add(box(0.22,0.07,len-1.2,0.02), ridgeM, c, yR+T+0.09, zm, G);
    (o.rakes||[1,1]).forEach((on,k) => {
      if(!on) return;
      const zz = k ? z1+0.03 : z0-0.03;
      [-1,1].forEach(s => {
        const m = add(box(Ls+0.1,0.24,0.06,0.015), trim, c + s*(h+oh)/2, (yO+yR)/2 + T/2 - 0.03, zz, G);
        m.rotation.z = -s*th;
      });
    });
    [['lo',-1,c-h-oh],['hi',1,c+h+oh]].forEach(([key,s,ue]) => {
      const e = o.eaves && o.eaves[key]; if(!e) return;
      const [e0,e1] = e, el = e1-e0, em = (e0+e1)/2;
      add(box(0.06,T+0.1,el,0.015), trim, ue + s*0.03, yO+T/2-0.03, em, G);
      add(box(0.15,0.14,el,0.02), trimM, ue + s*0.12, yO+T-0.12, em, G);
      add(box(0.16,0.15,0.03,0), trim, ue + s*0.12, yO+T-0.12, e0+0.015, G);
      add(box(0.16,0.15,0.03,0), trim, ue + s*0.12, yO+T-0.12, e1-0.015, G);
      for(let zz=e0+0.6; zz<e1-0.3; zz+=0.9) add(box(0.2,0.025,0.035,0), metalD, ue + s*0.1, yO+T-0.05, zz, G);
    });
    return {yO,yR,z0,z1};
  }

  // dormers on a roof whose ridge runs along Z: roof {c,h,ye}, side s (+1 front / -1 rear)
  const dormers = [];   // records for the shingle hide test
  const DF = 3.8, DE_MAIN = 10.5;
  function dormerSpec(roof, s, dz, hw, dF, de){
    const mid = d => roof.ye + T/2 + (roof.h - d)*P;
    const dB = roof.h - (de - roof.ye - T/2)/P;
    const ridge = de + hw;
    const dR = roof.h - (ridge + T + 0.15 - roof.ye - T)/P;
    return {roof, s, dz, hw, dF, dB, dR, de, ridge, ybot: mid(dF), x: d => roof.c + s*d};
  }
  const MAINROOF = {c:HC, h:HH, ye:EAVE}, GARROOF = {c:GC, h:GH, ye:GE};
  const mainDormers = [
    dormerSpec(MAINROOF, 1, -2.55, 0.95, DF, DE_MAIN),
    dormerSpec(MAINROOF, 1,  0.65, 0.95, DF, DE_MAIN),
    dormerSpec(MAINROOF,-1, -6.3, 0.95, DF, DE_MAIN),
    dormerSpec(MAINROOF,-1, -3.1, 0.95, DF, DE_MAIN),
    dormerSpec(MAINROOF,-1,  0.1, 0.95, DF, DE_MAIN)];
  const garDormer = dormerSpec(GARROOF, 1, 5.7, 1.35, 4.2, 6.75);
  const garDormerR = dormerSpec(GARROOF, -1, 5.7, 1.35, 4.2, 6.75);

  const underDormer = (list, s, u, z, c) => list.some(D => D.s === s && Math.abs(z - D.dz) < D.hw - 0.03 && s*(u - c) > D.dB - 0.05 && s*(u - c) < D.dF + 0.08);
  // main roof (ridge along Z)
  gableRoof(root(), {c:HC, h:HH, ye:EAVE, a0:HZ0, a1:HZ1, r0:OHR, r1:OHR, ridgeVent:true,
    cuts: mainDormers.flatMap(D => [D.dz-D.hw, D.dz+D.hw]),
    hide:(s,u,z) => {
      if(underDormer(mainDormers, s, u, z, HC)) return true;
      if(s < 0 || u < -0.3 || Math.abs(z-BC) > BH+OHE-0.15) return false;
      return EAVE + (BH - Math.abs(z-BC))*P > EAVE + (HH - (u-HC))*P + 0.1; },
    eaves:{lo:[HZ0-OHR, HZ1+OHR], hi:[BZ1+OHE, HZ1+OHR]}});
  // cross gable over the front bay (ridge along X)
  gableRoof(BG, {c:-BC, h:BH, ye:EAVE, a0:0.6, a1:BX1, r0:0, r1:OHR, rakes:[0,1], split:HX1+0.05,
    eaves:{lo:[HX1+0.05, BX1+OHR], hi:[HX1+0.05, BX1+OHR]}});
  // garage roof (ridge along Z, butts into the house)
  gableRoof(root(), {c:GC, h:GH, ye:GE, a0:GZ0, a1:GZ1, r0:0, r1:OHR, rakes:[0,1],
    cuts: [garDormer.dz-garDormer.hw, garDormer.dz+garDormer.hw],
    hide:(s,u,z) => underDormer([garDormer, garDormerR], s, u, z, GC),
    eaves:{lo:[GZ0, GZ1+OHR], hi:[GZ0+0.05, GZ1+OHR]}});

  // =====================================================================
  // WINDOWS, DOORS, SIDING
  // =====================================================================
  const openings = new Map();
  function opening(key, u0, u1, y0, y1){ if(!openings.has(key)) openings.set(key, []); openings.get(key).push({u0,u1,y0,y1}); }
  function dhWindow(key, face, u, ySill, w, h, o={}){
    const g = onFace(face, u, ySill);
    const shut = o.shutters !== false;
    B(w, h, 0.03, glass, 0, h/2, 0.03, g, 0,0,0,0.005);
    B(w+0.3, 0.16, 0.08, trim, 0, h+0.08, 0.04, g);
    B(w+0.4, 0.045, 0.12, trim, 0, h+0.18, 0.06, g);
    [-1,1].forEach(s => B(0.12, h, 0.07, trim, s*(w/2+0.06), h/2, 0.035, g));
    B(w+0.34, 0.07, 0.17, trim, 0, -0.035, 0.085, g);
    B(w+0.06, 0.1, 0.04, trim, 0, -0.12, 0.02, g);
    B(w, 0.07, 0.05, trimM, 0, h/2, 0.05, g, 0,0,0,0.01);
    B(w, 0.08, 0.05, trimM, 0, 0.04, 0.05, g, 0,0,0,0.01);
    B(w, 0.06, 0.05, trimM, 0, h-0.03, 0.05, g, 0,0,0,0.01);
    [-1,1].forEach(s => B(0.05, h, 0.05, trimM, s*(w/2-0.025), h/2, 0.05, g, 0,0,0,0.01));
    if(o.grid !== false){
      B(0.03, h-0.12, 0.04, trimM, 0, h/2, 0.05, g, 0,0,0,0.005);
      B(w, 0.03, 0.04, trimM, 0, h*0.75, 0.05, g, 0,0,0,0.005);
      B(w, 0.03, 0.04, trimM, 0, h*0.25, 0.05, g, 0,0,0,0.005);
    }
    let half = w/2 + 0.17;
    if(shut){
      const sw = o.sw || Math.min(0.42, w*0.46);
      [-1,1].forEach(s => {
        const x = s*(w/2 + 0.13 + sw/2);
        B(sw, h+0.04, 0.04, shutter, x, h/2, 0.03, g, 0,0,0,0.01);
        B(sw, 0.07, 0.03, shutter, x, h/2, 0.06, g, 0,0,0,0.008);
        const n = Math.max(3, Math.round(h/0.32));
        for(let k=0;k<n;k++){
          const yy = h/2 + 0.12 + k*((h/2-0.22)/(n-1));
          B(sw-0.08, 0.025, 0.025, shutterL, x, yy, 0.06, g, 0,0,0,0.006);
          B(sw-0.08, 0.025, 0.025, shutterL, x, h - yy, 0.06, g, 0,0,0,0.006);
        }
      });
      half = w/2 + 0.17 + sw;
    }
    opening(key, u-half, u+half, ySill-0.2, ySill+h+0.24);
    return g;
  }
  function cutSpans(key, y, segs){
    (openings.get(key) || []).forEach(op => {
      if(y < op.y0 || y > op.y1) return;
      const out = [];
      segs.forEach(([a,b]) => { if(op.u1 <= a || op.u0 >= b){ out.push([a,b]); return; } if(op.u0 > a) out.push([a, op.u0]); if(op.u1 < b) out.push([op.u1, b]); });
      segs = out;
    });
    return segs;
  }
  function siding(key, face, spans, y0, y1, step=0.24){
    for(let y=y0+0.12; y<y1-0.04; y+=step){
      cutSpans(key, y, spans(y)).forEach(([a,b]) => { if(b-a > 0.14) faceBox(face, (a+b)/2, y, 0.012, b-a, 0.05, 0.026, lap, 0.008); });
    }
  }
  function shakes(key, face, spans, y0, y1, step=0.18){
    let row = 0;
    for(let y=y0+0.1; y<y1-0.05; y+=step, row++){
      cutSpans(key, y, spans(y)).forEach(([a,b]) => {
        let u = a + (row%2 ? 0.12 : 0);
        if(u > a+0.05) faceBox(face, (a+u)/2, y, 0.02, u-a-0.012, step+0.02, 0.03, shakeB, 0.006);
        while(u < b-0.04){
          const w = Math.min(0.22 + rnd()*0.16, b-u);
          if(w > 0.05) faceBox(face, u+w/2, y, 0.02 + (rnd()<0.3?0.008:0), w-0.012, step+0.02, 0.03, [shakeA,shakeB,shakeC][Math.floor(rnd()*3)], 0.006);
          u += w;
        }
      });
    }
  }
  const gableSpan = (c, h, ye) => y => { const hw = h - (y-ye+0.1)/P; return hw > 0.1 ? [[c-hw+0.03, c+hw-0.03]] : []; };
  // horizontal trim belt (and keep siding off it)
  function belt(key, face, u0, u1, y, hgt=0.2){
    faceBox(face, (u0+u1)/2, y, 0.03, u1-u0, hgt, 0.06, trim);
    opening(key, -99, 99, y-hgt/2-0.06, y+hgt/2+0.04);
  }
  // team-colour frieze: segmented panels under the eave with a trim strip on top
  function band(key, face, u0, u1, y, n, skip){
    const sl = (u1-u0)/n;
    for(let i=0;i<n;i++){
      const a = u0 + sl*i + 0.08, b = u0 + sl*(i+1) - 0.08;
      if(skip && b > skip[0] && a < skip[1]) continue;
      faceBox(face, (a+b)/2, y, 0.03, b-a, 0.34, 0.05, team, 0.012);
    }
    faceBox(face, (u0+u1)/2, y+0.22, 0.025, u1-u0, 0.08, 0.05, trim, 0.008);
    faceBox(face, (u0+u1)/2, y-0.22, 0.025, u1-u0, 0.06, 0.05, trim, 0.008);
    opening(key, -99, 99, y-0.3, y+0.3);
  }
  const fF = FRONT(HX1), fB = FRONT(BX1), fBS = RIGHT(BZ1), fL = LEFT(HZ0), fR = REAR(HX0), fRH = RIGHT(HZ1);
  const fG = FRONT(GX1), fGS = RIGHT(GZ1), fGR = REAR(GX0), fGL = LEFT(GZ0);
  const W1 = FF + 0.85, W2 = F2 + 0.65;      // sill heights, ground and upper floor

  // ---- main front, behind the porch ----
  dhWindow('F', fF, -3.5, W1, 1.0, 1.6, {sw:0.32});
  dhWindow('F', fF,  1.0, W1, 1.0, 1.6, {sw:0.32});
  dhWindow('F', fF, -3.5, W2, 1.0, 1.6, {sw:0.32});
  dhWindow('F', fF,  1.0, W2, 1.0, 1.6, {sw:0.32});
  {
    // team-colour panel door with sidelights and transom
    const g = onFace(fF, DZ, FF);
    B(1.0, 2.2, 0.06, team, 0, 1.1, 0.04, g);
    [0.45, 1.08, 1.72].forEach((yy,i) => [-1,1].forEach(s => B(0.32, i===2?0.62:0.52, 0.03, team, s*0.21, yy + (i===2?0.06:0), 0.085, g, 0,0,0,0.012)));
    C(0.04,0.04,0.07, brassM, -0.38, 1.05, 0.1, 10, g).rotation.x = PI/2;
    B(0.07, 0.2, 0.03, brassM, -0.38, 1.1, 0.08, g);
    [-1,1].forEach(s => {
      B(0.3, 1.85, 0.03, glass, s*0.72, 1.17, 0.03, g, 0,0,0,0.005);
      B(0.32, 0.3, 0.05, trim, s*0.72, 0.15, 0.04, g);
      for(let k=1;k<4;k++) B(0.3, 0.03, 0.04, trimM, s*0.72, 0.3 + k*0.46, 0.05, g, 0,0,0,0.005);
      B(0.08, 2.2, 0.07, trim, s*0.54, 1.1, 0.035, g);
      B(0.12, 2.7, 0.08, trim, s*0.94, 1.35, 0.04, g);
    });
    B(1.76, 0.42, 0.03, glass, 0, 2.48, 0.03, g, 0,0,0,0.005);        // transom
    [-0.44, 0, 0.44].forEach(xx => B(0.03, 0.42, 0.04, trimM, xx, 2.48, 0.05, g, 0,0,0,0.005));
    B(1.76, 0.08, 0.06, trim, 0, 2.24, 0.04, g);
    B(2.0, 0.18, 0.09, trim, 0, 2.78, 0.045, g);
    B(2.12, 0.05, 0.13, trim, 0, 2.89, 0.065, g);
    B(1.9, 0.04, 0.12, M(0x8d8a82), 0, 0.0, 0.07, g);
    opening('F', DZ-1.02, DZ+1.02, FF-0.1, FF+3.0);
  }
  belt('F', fF, BZ1, HZ1, F2);
  band('F', fF, BZ1, HZ1, EAVE-0.8, 4);
  siding('F', fF, () => [[BZ1, HZ1]], FF, EAVE);

  // ---- front bay: triple window, two upper windows, attic window in the gable ----
  {
    const g = onFace(fB, BC, W1);
    const ws = [0.68, 1.3, 0.68], hh = 1.6; let x = -1.41 - 0.08;
    B(3.12, 0.17, 0.08, trim, 0, hh+0.085, 0.04, g); B(3.22, 0.045, 0.12, trim, 0, hh+0.19, 0.06, g);
    B(3.16, 0.07, 0.17, trim, 0, -0.035, 0.085, g); B(2.9, 0.1, 0.04, trim, 0, -0.12, 0.02, g);
    x = -(0.68+1.3+0.68+0.16)/2;
    const mull = [x - 0.04];
    ws.forEach((w,i) => {
      const cx = x + w/2;
      B(w, hh, 0.03, glass, cx, hh/2, 0.03, g, 0,0,0,0.005);
      B(w, 0.08, 0.05, trimM, cx, 0.04, 0.05, g, 0,0,0,0.01);
      B(w, 0.06, 0.05, trimM, cx, hh-0.03, 0.05, g, 0,0,0,0.01);
      if(i !== 1){ B(w, 0.07, 0.05, trimM, cx, hh/2, 0.05, g, 0,0,0,0.01); B(0.03, hh-0.1, 0.04, trimM, cx, hh/2, 0.05, g, 0,0,0,0.005); }
      else { B(w, 0.03, 0.04, trimM, cx, hh*0.8, 0.05, g, 0,0,0,0.005); }
      x += w + 0.08; mull.push(x - 0.04);
    });
    mull.forEach(xx => B(0.1, hh, 0.07, trim, xx, hh/2, 0.035, g));
    opening('B', BC-1.62, BC+1.62, W1-0.2, W1+hh+0.3);
    dhWindow('B', fB, BC-1.0, W2, 0.9, 1.6, {sw:0.28});
    dhWindow('B', fB, BC+1.0, W2, 0.9, 1.6, {sw:0.28});
    dhWindow('B', fB, BC, EAVE+0.25, 0.62, 0.95, {shutters:false});
    belt('B', fB, BZ0, BZ1, F2);
    band('B', fB, BZ0+0.05, BZ1-0.05, EAVE-0.8, 3);
    siding('B', fB, () => [[BZ0, BZ1]], FF, EAVE);
    shakes('B', fB, gableSpan(BC, BH, EAVE), EAVE, EAVE+BH*P);
    // stone wainscot below the bay window
    faceBox(fB, BC, FF+0.38, 0.04, BZ1-BZ0+0.06, 0.76, 0.08, stone, 0.02);
    for(let k=0;k<3;k++) faceBox(fB, BC, FF+0.12+k*0.24, 0.085, BZ1-BZ0, 0.025, 0.02, mortar, 0);
    faceBox(fB, BC, FF+0.79, 0.06, BZ1-BZ0+0.12, 0.07, 0.14, trim, 0.01);
    opening('B', -99, 99, FF-0.1, FF+0.84);
    // short return walls of the bay
    belt('BS', fBS, HX1, BX1, F2);
    dhWindow('BS', fBS, (HX1+BX1)/2, W2, 0.6, 1.4, {shutters:false});
    siding('BS', fBS, () => [[HX1, BX1]], FF, EAVE);
  }

  // ---- left gable end (brick chimney in the middle) ----
  dhWindow('L', fL, -4.4, W1, 1.0, 1.6);
  dhWindow('L', fL,  1.2, W1, 1.0, 1.6);
  dhWindow('L', fL, -4.4, W2, 1.0, 1.6);
  dhWindow('L', fL,  1.2, W2, 1.0, 1.6);
  dhWindow('L', fL,  3.72, W1, 0.6, 1.5, {shutters:false});
  dhWindow('L', fL,  3.72, W2, 0.6, 1.5, {shutters:false});
  dhWindow('L', fL, HC-1.4, EAVE+0.55, 0.6, 1.0, {shutters:false});
  dhWindow('L', fL, HC+1.4, EAVE+0.55, 0.6, 1.0, {shutters:false});
  opening('L', HC-1.1, HC+1.1, 0, 20);
  belt('L', fL, HX0, BX1, F2);
  band('L', fL, HX0, BX1, EAVE-0.8, 6, [HC-1.1, HC+1.1]);
  siding('L', fL, () => [[HX0, BX1]], FF, EAVE);
  shakes('L', fL, gableSpan(HC, HH, EAVE), EAVE, EAVE+HH*P);

  // ---- rear ----
  dhWindow('R', fR, -7.6, W1, 1.0, 1.6);
  dhWindow('R', fR, -3.2, W1+0.35, 1.5, 1.25, {shutters:false});
  dhWindow('R', fR,  0.5, W1, 1.0, 1.6);
  [-7.6, -4.6, -1.7, 0.6].forEach(z => dhWindow('R', fR, z, W2, 1.0, 1.6));
  {
    // back door with a small hood on brackets, landing and steps
    const RDZ = -5.6;
    const g = onFace(fR, RDZ, FF);
    B(0.95, 2.15, 0.06, trimM, 0, 1.075, 0.04, g);
    B(0.6, 0.8, 0.03, glass, 0, 1.55, 0.075, g, 0,0,0,0.005);
    B(0.03, 0.8, 0.04, trimM, 0, 1.55, 0.085, g, 0,0,0,0.005);
    [-1,1].forEach(s => { B(0.3, 0.55, 0.03, trimM, s*0.18, 0.5, 0.075, g, 0,0,0,0.01); B(0.12, 2.3, 0.07, trim, s*0.54, 1.15, 0.035, g); });
    B(1.2, 0.16, 0.08, trim, 0, 2.3, 0.04, g);
    C(0.035,0.035,0.06, brassM, 0.35, 1.0, 0.1, 10, g).rotation.x = PI/2;
    // hood
    B(1.7, 0.12, 0.66, shing, 0, 2.75, 0.36, g, -0.12, 0, 0, 0.02);
    B(1.74, 0.16, 0.05, trim, 0, 2.68, 0.7, g);
    [-1,1].forEach(s => { B(0.08, 0.5, 0.08, trim, s*0.75, 2.42, 0.06, g); rod([s*0.75, 2.2, 0.06], [s*0.75, 2.64, 0.55], 0.07, trim, false, 8, g); });
    // floodlight
    B(0.12, 0.1, 0.08, dark, 0.75, 2.05, 0.04, g);
    opening('R', RDZ-0.95, RDZ+0.95, FF-0.1, FF+2.95);
    // landing with stone skirt + side steps
    const lx0 = HX0-0.72;
    plate([[lx0,RDZ-0.75],[HX0,RDZ-0.75],[HX0,RDZ+0.7],[lx0,RDZ+0.7]], 0, FF-0.04, found, undefined, 0.02);
    add(box(0.74,0.05,1.47,0.01), woodL, HX0-0.36, FF-0.03, RDZ-0.025);
    [0.66, 0.38].forEach((top, k) => {
      const z0 = RDZ+0.7 + k*0.3;
      plate([[lx0,z0],[HX0,z0],[HX0,z0+0.3+0.01],[lx0,z0+0.3+0.01]], 0, top, conc, undefined, 0.02);
    });
    // railing on the open side of the landing
    [RDZ-0.7, RDZ+0.1].forEach(z => B(0.07, 0.95, 0.07, trim, lx0+0.05, FF+0.45, z));
    B(0.06, 0.06, 0.88, trim, lx0+0.05, FF+0.9, RDZ-0.3);
    for(let z=RDZ-0.55; z<RDZ+0.05; z+=0.13) B(0.035, 0.8, 0.035, trim, lx0+0.05, FF+0.45, z);
    B(0.06, 0.06, 0.66, trim, HX0-0.38, FF+0.9, RDZ-0.75+0.05, undefined, 0, PI/2);
    [lx0+0.05, HX0-0.06].forEach(x => B(0.07, 0.95, 0.07, trim, x, FF+0.45, RDZ-0.72));
    for(let x=lx0+0.18; x<HX0-0.1; x+=0.13) B(0.035, 0.8, 0.035, trim, x, FF+0.45, RDZ-0.72);
  }
  belt('R', fR, HZ0, HZ1, F2);
  band('R', fR, HZ0, HZ1, EAVE-0.8, 7);
  // AC condenser built against the rear wall (on its own pad, touching the wall)
  {
    const az = -1.0, ax = HX0-0.37;
    B(0.74, 0.1, 0.9, conc, ax, Y0+0.05, az);
    B(0.7, 0.75, 0.8, M(0xc9c7c0), ax, Y0+0.48, az);
    B(0.72, 0.05, 0.84, M(0x9c9a94), ax, Y0+0.88, az);
    C(0.3,0.3,0.03, dark, ax, Y0+0.91, az, 16);
    for(let k=0;k<5;k++) B(0.66, 0.03, 0.02, M(0x8f8d86), ax, Y0+0.2+k*0.12, az-0.405, undefined,0,0,0,0);
    rod([ax+0.3, Y0+0.6, az+0.2], [HX0, Y0+0.6, az+0.2], 0.06, metalD, true, 6);
  }
  siding('R', fR, () => [[HZ0, HZ1]], FF, EAVE);

  // ---- right gable of the main block, above the garage roof ----
  {
    dhWindow('RH', fRH, HC, EAVE+0.9, 0.7, 1.1, {shutters:false});
    dhWindow('RH', fRH, HX0+0.9, W2+0.2, 0.7, 1.2, {shutters:false});
    // the garage roof top line on this wall: |x-GC| < GE+T+GH - y  (+ margin)
    siding('RH', fRH, y => {
      const out = [], gw = GE + T + GH + 0.08 - y;
      const lo = y < GE - OHE - 0.1 ? GX0 - 0.03 : GX0 - OHE - 0.25;
      let segs = [[HX0, HX1]];
      if(gw > 0) segs = [[HX0, Math.max(HX0, GC-gw)], [Math.min(HX1, GC+gw), HX1]];
      segs.forEach(s => { if(s[1]-s[0] > 0.1) out.push(s); });
      if(y < GE + 0.6 && !(gw > 0 && GC-gw > lo)) out.push([HX0, lo]);
      // merge overlapping
      out.sort((a,b)=>a[0]-b[0]);
      const m = []; out.forEach(s => { if(m.length && s[0] <= m[m.length-1][1]) m[m.length-1][1] = Math.max(m[m.length-1][1], s[1]); else m.push(s.slice()); });
      return m.filter(([a,b]) => b-a > 0.1);
    }, FF, EAVE);
    shakes('RH', fRH, y => {
      const gw = GE + T + GH + 0.08 - y, sp = gableSpan(HC, HH, EAVE)(y);
      if(!sp.length || gw <= 0) return sp;
      const [a,b] = sp[0], out = [];
      if(GC-gw > a) out.push([a, Math.min(b, GC-gw)]);
      if(GC+gw < b) out.push([Math.max(a, GC+gw), b]);
      return out;
    }, EAVE, EAVE+HH*P);
  }

  // ---- garage: two paneled sectional doors, coach lights ----
  const DOORZ = [3.85, 7.55], DW = 2.75, DH = 2.45;
  DOORZ.forEach(dz => {
    const g = onFace(fG, dz, GF);
    B(DW, DH, 0.06, trimM, 0, DH/2, 0.03, g);
    for(let r=0;r<4;r++){
      const yy = 0.32 + r*0.6;
      for(let c=0;c<4;c++){
        const xx = -DW/2 + 0.35 + c*0.683;
        if(r === 3) B(0.56, 0.34, 0.03, glass, xx, yy+0.02, 0.07, g, 0,0,0,0.005);
        else B(0.58, 0.44, 0.04, trim, xx, yy, 0.075, g, 0,0,0,0.015);
      }
      if(r) B(DW, 0.025, 0.02, M(0xc9c5bb), 0, yy-0.3, 0.065, g, 0,0,0,0);
    }
    B(DW+0.3, 0.2, 0.08, trim, 0, DH+0.1, 0.04, g);
    [-1,1].forEach(s => B(0.15, DH, 0.07, trim, s*(DW/2+0.075), DH/2, 0.035, g));
    [-1,1].forEach(s => {
      [0.62, 1.85].forEach(yy => B(0.44, 0.05, 0.02, dark, s*(DW/2-0.26), yy, 0.105, g, 0,0,0,0.005));
      B(0.03, 0.2, 0.03, dark, s*0.18, 1.05, 0.11, g, 0,0,0,0.005);
    });
    opening('G', dz-DW/2-0.2, dz+DW/2+0.2, 0, DH+GF+0.35);
  });
  [GZ0+0.4, (GZ0+GZ1)/2, GZ1-0.4].forEach(z => {
    const g = onFace(fG, z, 2.2);
    B(0.12, 0.2, 0.06, dark, 0, 0, 0.03, g); B(0.05, 0.05, 0.12, dark, 0, 0.05, 0.1, g);
    B(0.18, 0.28, 0.18, glass, 0, 0.0, 0.2, g, 0,0,0,0.01); B(0.24, 0.05, 0.24, dark, 0, 0.16, 0.2, g); B(0.08, 0.06, 0.08, dark, 0, 0.21, 0.2, g); B(0.14,0.04,0.14, dark, 0,-0.16,0.2,g);
    opening('G', z-0.2, z+0.2, 1.9, 2.5);
  });
  band('G', fG, GZ0, GZ1, GE-0.85, 5);
  siding('G', fG, () => [[GZ0, GZ1]], GF+0.1, GE);
  siding('GL', fGL, () => [[HX1, GX1]], GF+0.1, GE);
  // garage right side: service door, window, paired bonus-room windows in the gable
  {
    const g = onFace(fGS, -3.4, GF);
    B(0.95, 2.1, 0.05, trim, 0, 1.05, 0.03, g);
    B(0.62, 0.7, 0.03, glass, 0, 1.58, 0.06, g, 0,0,0,0.005);
    B(0.03, 0.7, 0.04, trimM, 0, 1.58, 0.07, g, 0,0,0,0.005); B(0.62, 0.03, 0.04, trimM, 0, 1.58, 0.07, g, 0,0,0,0.005);
    [-1,1].forEach(s => { B(0.28, 0.6, 0.03, trimM, s*0.17, 0.55, 0.06, g, 0,0,0,0.01); B(0.12, 2.18, 0.07, trim, s*0.535, 1.09, 0.035, g); });
    B(1.2, 0.16, 0.08, trim, 0, 2.2, 0.04, g);
    C(0.035,0.035,0.05, brassM, 0.33, 1.0, 0.07, 10, g).rotation.x = PI/2;
    B(0.1, 0.16, 0.06, dark, 0, 2.55, 0.03, g); B(0.16, 0.22, 0.14, glass, 0, 2.55, 0.12, g, 0,0,0,0.01); B(0.2,0.04,0.18,dark,0,2.68,0.12,g);
    opening('GS', -4.05, -2.75, 0.2, 2.8);
    dhWindow('GS', fGS, 1.4, 1.45, 1.0, 1.4);
    dhWindow('GS', fGS, GC-0.75, GE+1.0, 0.75, 1.25, {shutters:false});
    dhWindow('GS', fGS, GC+0.75, GE+1.0, 0.75, 1.25, {shutters:false});
    const v = onFace(fGS, GC, GE+3.45);
    B(0.6, 0.6, 0.05, trim, 0, 0, 0.025, v, 0,0,PI/4);
    B(0.42, 0.42, 0.04, M(0xdedad0), 0, 0, 0.05, v, 0,0,PI/4);
    for(let k=-1;k<=1;k++) B(0.48 - Math.abs(k)*0.2, 0.035, 0.03, trimM, 0, k*0.12, 0.075, v, 0.3,0,0,0.005);
    opening('GS', GC-0.5, GC+0.5, GE+3.0, GE+3.95);
    band('GS', fGS, GX0, GX1, GE-0.85, 5);
    siding('GS', fGS, () => [[GX0, GX1]], GF+0.1, GE);
    shakes('GS', fGS, gableSpan(GC, GH, GE), GE, GE+GH*P);
  }
  dhWindow('GR', fGR, 3.8, 1.5, 0.9, 1.3, {shutters:false});
  dhWindow('GR', fGR, 7.6, 1.5, 0.9, 1.3, {shutters:false});
  siding('GR', fGR, () => [[GZ0, GZ1]], GF+0.1, GE);

  // ---- corner boards and water-table boards ----
  [[HX0,HZ0,FF,EAVE],[BX1,HZ0,FF,EAVE],[BX1,BZ1,FF,EAVE],[HX1,BZ1,FF,EAVE],[HX0,HZ1,FF,EAVE],[HX1,HZ1,FF,EAVE],
   [GX1,GZ0,GF,GE],[GX1,GZ1,GF,GE],[GX0,GZ1,GF,GE],[GX0,GZ0,GF,GE]].forEach(([x,z,y0,y1]) => B(0.18, y1-y0, 0.18, trim, x, (y0+y1)/2, z, undefined, 0,0,0,0.015));
  [[fF,(BZ1+HZ1)/2,HZ1-BZ1],[fB,BC,BZ1-BZ0],[fL,(HX0+BX1)/2,BX1-HX0],[fR,(HZ0+HZ1)/2,HZ1-HZ0],[fBS,(HX1+BX1)/2,BX1-HX1]]
    .forEach(([f,u,l]) => faceBox(f, u, FF+0.08, 0.025, l, 0.16, 0.05, trim));
  [[fG,(GZ0+GZ1)/2,GZ1-GZ0],[fGS,(GX0+GX1)/2,GX1-GX0],[fGR,(GZ0+GZ1)/2,GZ1-GZ0],[fGL,(HX1+GX1)/2,GX1-HX1]]
    .forEach(([f,u,l]) => faceBox(f, u, GF+0.08, 0.025, l, 0.16, 0.05, trim));
  // stone courses on the foundation
  [[fF,(BZ1+HZ1)/2,HZ1-BZ1],[fL,(HX0+BX1)/2,BX1-HX0],[fR,(HZ0+HZ1)/2,HZ1-HZ0],[fBS,(HX1+BX1)/2,BX1-HX1]].forEach(([f,u,l]) => {
    [0.38, 0.66].forEach(y => faceBox(f, u, y, 0.06, l+0.06, 0.025, 0.02, foundB, 0));
  });

  // =====================================================================
  // DORMERS
  // =====================================================================
  function buildDormer(D, key, windows){
    const {s, dz, hw, dF, dB, dR, de, ridge, ybot, x} = D;
    const xf = x(dF), xb = x(dB);
    // body (wall cheeks) under the slope
    extrude([[xf, ybot-0.06],[xf, de],[xb, de]], 2*hw, sidingM, dz, undefined, 0);
    // attic prism under the dormer roof
    extrude([[-(dz-hw), de-0.01],[-(dz+hw), de-0.01],[-dz, ridge]], Math.abs(xf - x(dR+0.2)), sidingM, (xf + x(dR+0.2))/2, BG, 0);
    // roof
    const G = group(0,0,0); G.rotation.y = s*PI/2;
    const base = s*D.roof.c;
    gableRoof(G, {c:-s*dz, h:hw, ye:de, a0:base+dR, a1:base+dF, r0:0, r1:0.3, oh:0.3, rakes:[0,1],
      eaves:{lo:[base+dB-0.2, base+dF+0.3], hi:[base+dB-0.2, base+dF+0.3]}});
    // front face
    const face = s > 0 ? FRONT(xf) : REAR(xf);
    windows.forEach(([u, w]) => dhWindow(key, face, dz+u, ybot+0.35, w, 1.05, {shutters:false}));
    siding(key, face, () => [[dz-hw, dz+hw]], ybot, de);
    shakes(key, face, gableSpan(dz, hw, de), de, ridge);
    [-1,1].forEach(t => B(0.14, de-ybot, 0.14, trim, ...[xf, (de+ybot)/2, dz+t*hw]));
    // lap boards on the triangular cheeks
    [-1,1].forEach(t => {
      const cf = t > 0 ? RIGHT(dz+hw) : LEFT(dz-hw);
      for(let y=ybot+0.15; y<de-0.05; y+=0.24){
        const dIn = D.roof.h - (y - D.roof.ye - T/2)/P + 0.06;    // where the slope meets this course
        if(dIn >= dF-0.15) continue;
        const xa = x(dF), xc = x(dIn);
        faceBox(cf, (xa+xc)/2, y, 0.012, Math.abs(xa-xc), 0.05, 0.026, lap, 0.008);
      }
    });
    // team-colour panel across the dormer front under its eave
    faceBox(face, dz, de-0.18, 0.03, 2*hw-0.3, 0.2, 0.05, team, 0.01);
    opening(key, -99, 99, de-0.3, de);
  }
  mainDormers.forEach((D,i) => buildDormer(D, 'D'+i, [[0, 0.8]]));
  buildDormer(garDormer, 'GD', [[-0.55, 0.7],[0.55, 0.7]]);
  buildDormer(garDormerR, 'GDR', [[0, 0.9]]);

  // =====================================================================
  // CHIMNEY (brick, on the left gable end, the tallest element)
  // =====================================================================
  {
    const cz0 = HZ0 - 0.95, cz1 = HZ0, czm = (cz0+cz1)/2;
    const sz0 = HZ0 - 0.8, szm = (sz0+cz1)/2, sw = 1.25, top = 13.7;
    B(2.2, 3.2, 0.95, brick, HC, 1.6, czm, undefined, 0,0,0,0.03);
    frustum([[HC-1.1,cz0],[HC+1.1,cz0],[HC+1.1,cz1],[HC-1.1,cz1]], [[HC-sw/2,sz0],[HC+sw/2,sz0],[HC+sw/2,cz1],[HC-sw/2,cz1]], 3.2, 4.0, brick);
    B(sw, top-4.0, 0.8, brick, HC, (top+4.0)/2, szm, undefined, 0,0,0,0.03);
    B(2.3, 0.1, 1.04, stone, HC, 3.2, czm);
    B(sw+0.22, 0.18, 1.0, concL, HC, top+0.09, szm);
    [-0.25, 0.25].forEach(dx => {
      C(0.14,0.14,0.42, M(0x9a5a3f), HC+dx, top+0.38, szm, 10);
      [-1,1].forEach(s => [-1,1].forEach(t => B(0.03, 0.24, 0.03, metalD, HC+dx+s*0.15, top+0.7, szm+t*0.15)));
      B(0.42, 0.03, 0.42, metalD, HC+dx, top+0.83, szm, undefined, 0,0,0,0.005);
    });
    // mortar courses on the three exposed faces
    for(let y=0.4; y<top-0.1; y+=0.3){
      if(y > 3.1 && y < 4.05) continue;
      if(y > top-1.65 && y < top-0.75) continue;
      const base = y < 3.2, w = base ? 2.2 : sw, d = base ? 0.95 : 0.8;
      const zc = base ? czm : szm, zo = base ? cz0 : sz0;
      B(w+0.012, 0.025, 0.02, mortar, HC, y, zo-0.002, undefined, 0,0,0,0);
      [-1,1].forEach(s => B(0.02, 0.025, d, mortar, HC + s*(w/2+0.002), y, zc, undefined, 0,0,0,0));
    }
    // team-colour bands around the top of the stack (all faces)
    B(sw+0.08, 0.42, 0.88, team, HC, top-1.2, szm, undefined, 0,0,0,0.02);
    B(sw+0.12, 0.06, 0.92, stone, HC, top-0.94, szm);
    B(sw+0.12, 0.06, 0.92, stone, HC, top-1.46, szm);
    B(0.32, 0.26, 0.03, metalD, HC, 0.7, cz0-0.01);
  }

  // =====================================================================
  // DOWNSPOUTS
  // =====================================================================
  function downspout(gx, gz, yTop, wx, wz, yBot, kick=true){
    const s = 0.1, yA = yTop - 0.15, yB = yA - 0.45;
    B(s, 0.2, s, trimM, gx, yTop-0.06, gz);
    rod([gx, yA+0.03, gz], [wx, yB-0.03, wz], s, trimM);
    const yE = kick ? yBot + 0.3 : yBot;
    B(s, yB - yE, s, trimM, wx, (yB+yE)/2, wz);
    for(let y = yE+0.9; y < yB-0.3; y += 1.5) B(s+0.04, 0.04, s+0.04, metalD, wx, y, wz);
    if(kick){
      const dx = Math.sign(gx-wx)*(Math.abs(gx-wx)>0.01), dz = Math.sign(gz-wz)*(Math.abs(gz-wz)>0.01);
      rod([wx, yE+0.04, wz], [wx+dx*0.25, yBot+0.06, wz+dz*0.25], s, trimM);
      B(0.3 + Math.abs(dx)*0.25, 0.05, 0.3 + Math.abs(dz)*0.25, concL, wx+dx*0.4, yBot+0.025, wz+dz*0.4);
    }
  }
  const yGm = EAVE - OHE*P + T - 0.19, yGg = GE - OHE*P + T - 0.19;
  downspout(HX0-OHE-0.12, HZ0+0.25, yGm, HX0-0.08, HZ0+0.25, Y0);
  downspout(HX0-OHE-0.12, HZ1-0.35, yGm, HX0-0.08, HZ1-0.35, Y0);
  downspout(BX1-0.25, HZ0-OHE-0.12, yGm, BX1-0.25, HZ0-0.08, Y0);
  downspout(BX1-0.25, BZ1+OHE+0.12, yGm, BX1-0.25, BZ1+0.08, 4.75 - (BX1-0.25-HX1)*0.6/3.2 + T, false);
  downspout(GX1+OHE+0.12, GZ1-0.25, yGg, GX1+0.08, GZ1-0.25, Y0);
  downspout(GX0-OHE-0.12, GZ1-0.3, yGg, GX0-0.08, GZ1-0.3, Y0);

  // =====================================================================
  // FRONT PORCH (wraps the front of the main block, gabled over the steps)
  // =====================================================================
  const PX1 = 5.9, PZ0 = BZ1+0.03, PZ1 = HZ1-0.15, PW0 = BZ0+0.05, PY = FF, CX = 5.62;
  {
    plate([[HX1,PZ0],[BX1,PZ0],[BX1,PW0],[PX1,PW0],[PX1,PZ1],[HX1,PZ1]], 0, PY-0.05, found, undefined, 0.02);
    [0.38, 0.66].forEach(y => add(box(0.02,0.025,PZ1-PW0,0), foundB, PX1+0.01, y, (PW0+PZ1)/2));
    [0.38, 0.66].forEach(y => add(box(PX1-BX1,0.025,0.02,0), foundB, (PX1+BX1)/2, y, PW0-0.01));
    for(let x=HX1+0.08; x<PX1-0.02; x+=0.16){ const z0 = x > BX1+0.08 ? PW0 : PZ0; add(box(0.145,0.05,PZ1-z0-0.04,0.01), woodL, x, PY-0.025, (z0+PZ1)/2); }
    add(box(0.06,0.3,PZ1-PW0,0.01), trim, PX1+0.02, PY-0.15, (PW0+PZ1)/2);
    add(box(PX1-BX1,0.3,0.06,0.01), trim, (PX1+BX1)/2, PY-0.15, PW0-0.02);
    // three steps down to the pad
    const rise = (PY - Y0)/3;
    for(let k=0;k<3;k++){
      const a = PX1 + k*0.27, b = a + 0.28, top = PY - (k+1)*rise;
      plate([[a,DZ-0.95],[b,DZ-0.95],[b,DZ+0.95],[a,DZ+0.95]], 0, top+0.005, concL, undefined, 0.02);
      add(box(0.28,0.04,1.9,0.01), woodL, (a+b)/2, top-0.015, DZ);
    }
    // stair handrails on posts
    [-1,1].forEach(s => {
      const z = DZ + s*0.9, xe = PX1+0.74;
      add(box(0.09,0.95,0.09,0.01), trim, xe, Y0+0.48, z);
      rod([CX+0.12, PY+0.92, z], [xe, Y0+0.93, z], 0.06, trim);
      rod([CX+0.12, PY+0.12, z], [xe, Y0+0.14, z], 0.05, trim);
      for(let k=1;k<5;k++){ const t = k/5, x = CX+0.12 + t*(xe-CX-0.12), yb = PY + t*(Y0-PY); add(box(0.04, 0.8, 0.04, 0.005), trim, x, yb+0.52, z); }
    });
    // columns
    const COLZ = [PW0+0.22, (PW0+PZ0)/2, PZ0+0.1, DZ-1.05, DZ+1.05, PZ1-0.22];
    const CT = 3.85;
    COLZ.forEach(z => {
      add(box(0.42,0.34,0.42,0.02), trim, CX, PY+0.17, z);
      add(box(0.46,0.05,0.46,0.01), trim, CX, PY+0.36, z);
      frustum([[CX-0.15,z-0.15],[CX+0.15,z-0.15],[CX+0.15,z+0.15],[CX-0.15,z+0.15]],[[CX-0.12,z-0.12],[CX+0.12,z-0.12],[CX+0.12,z+0.12],[CX-0.12,z+0.12]], PY+0.38, CT-0.08, trim);
      add(box(0.34,0.06,0.34,0.01), trim, CX, CT-0.05, z);
      add(box(0.42,0.06,0.42,0.01), trim, CX, CT+0.0, z);
    });
    // header beam with team-colour panels between the columns
    const PR0 = 4.75, slope = 0.6/3.2, XE = 6.2, YE = PR0 - (XE-HX1)*slope;
    const roofBot = x => PR0 - (x-HX1)*slope;
    const beamTop = roofBot(CX+0.15);
    add(box(0.3,beamTop-CT+0.03,PZ1-PW0,0.02), trim, CX, (beamTop+CT)/2-0.0, (PW0+PZ1)/2);
    for(let i=0;i<COLZ.length-1;i++){
      const a = COLZ[i]+0.25, b = COLZ[i+1]-0.25;
      add(box(0.04,0.22,b-a,0.01), team, CX+0.16, (beamTop+CT)/2, (a+b)/2);
    }
    // side beams back to the wall
    [[PW0+0.05, BX1],[PZ1-0.05, HX1]].forEach(([z,xw]) => add(box(CX-xw, 0.3, 0.12, 0.01), trim, (CX+xw)/2, roofBot((CX+xw)/2)-0.15, z));
    // railings between the columns
    [[COLZ[0],COLZ[1]],[COLZ[1],COLZ[2]],[COLZ[2],COLZ[3]],[COLZ[4],COLZ[5]]].forEach(([a,b]) => {
      const zm = (a+b)/2, L = b-a-0.2;
      add(box(0.1,0.06,L,0.01), trim, CX, PY+0.95, zm);
      add(box(0.07,0.05,L,0.01), trim, CX, PY+0.12, zm);
      for(let z=a+0.22; z<b-0.15; z+=0.13) add(box(0.045,0.8,0.045,0.005), trim, CX, PY+0.53, z);
    });
    // side railing on the open left end
    {
      const z = PW0+0.05, a = BX1+0.1, b = CX-0.2;
      add(box(b-a,0.06,0.1,0.01), trim, (a+b)/2, PY+0.95, z);
      add(box(b-a,0.05,0.07,0.01), trim, (a+b)/2, PY+0.12, z);
      add(box(0.12,0.95,0.12,0.01), trim, a, PY+0.48, z);
      for(let x=a+0.15; x<b-0.05; x+=0.13) add(box(0.045,0.8,0.045,0.005), trim, x, PY+0.53, z);
    }
    // shed roof
    extrude([[HX1,PR0],[XE,YE],[XE,YE+T],[HX1,PR0+T]], PZ1-PZ0+0.04, shing, (PZ0+PZ1)/2, undefined, 0.0);
    extrude([[BX1,roofBot(BX1)],[XE,YE],[XE,YE+T],[BX1,roofBot(BX1)+T]], PZ0-PW0+0.06, shing, (PZ0+PW0)/2-0.01, undefined, 0.0);
    add(box(0.06,0.08,PZ0-PW0,0.01), metalD, BX1+0.03, roofBot(BX1)+T+0.03, (PZ0+PW0)/2);
    const th = Math.atan(slope), Lp = (XE-HX1)/Math.cos(th);
    const gz0 = DZ-1.45, gz1 = DZ+1.45;
    for(let d=0.15, row=0; d<Lp-0.1; d+=0.3, row++){
      const x = XE - d*Math.cos(th), y = YE + T + d*Math.sin(th);
      let z = (x > BX1+0.1 ? PW0-0.02 : PZ0) + 0.02;
      let first = row%2 ? 0.45 : 0;
      while(z < PZ1-0.05){
        let seg = first || (1.1+rnd()*1.4); first = 0;
        seg = Math.min(seg, PZ1-0.02-z);
        if(z < gz0 && z+seg > gz0) seg = gz0 - z;
        else if(z < gz1 && z+seg > gz1) seg = gz1 - z;
        const mz = z + seg/2;
        if(seg>0.08 && !(mz > gz0 && mz < gz1)){ const m = add(box(0.17,0.03,seg-0.03,0.008), [sh1,sh2,sh3][Math.floor(rnd()*3)], x+Math.sin(th)*0.016, y+Math.cos(th)*0.016, mz); m.rotation.z = -th; }
        z += seg;
      }
    }
    add(box(0.06,T+0.08,PZ1-PW0+0.1,0.015), trim, XE+0.03, YE+T/2-0.02, (PW0+PZ1)/2);
    add(box(0.15,0.14,PZ1-PW0+0.1,0.02), trimM, XE+0.12, YE+T-0.12, (PW0+PZ1)/2);
    add(box(0.06,0.08,PZ1-PZ0,0.01), metalD, HX1+0.03, PR0+T+0.03, (PZ0+PZ1)/2);
    { const m = add(box(Lp,0.22,0.05,0.01), trim, (HX1+XE)/2, (PR0+YE)/2 + T/2 - 0.02, PZ1+0.01); m.rotation.z = -th; }
    { const L2 = (XE-BX1)/Math.cos(th), m = add(box(L2,0.22,0.05,0.01), trim, (BX1+XE)/2, (roofBot(BX1)+YE)/2 + T/2 - 0.02, PW0-0.04); m.rotation.z = -th; }
    downspout(XE+0.12, PW0+0.1, YE+T-0.19, CX+0.2, PW0+0.1, Y0);
    downspout(XE+0.12, PZ1-0.12, YE+T-0.19, CX+0.2, PZ1-0.12, Y0);
    // front gable (pediment) over the steps
    const PG = group(0,0,0); PG.rotation.y = PI/2;
    const pye = beamTop + 0.02, ph = 1.3, pp = 0.75;
    gableRoof(PG, {c:-DZ, h:ph, ye:pye, a0:HX1+0.02, a1:XE, r0:0, r1:0.18, oh:0.18, p:pp, rakes:[0,1]});
    extrude([[-DZ-ph, pye-0.02],[-DZ+ph, pye-0.02],[-DZ, pye+ph*pp]], XE-CX+0.12, trim, (XE+CX)/2+0.03, PG, 0);
    // team diamond in the pediment
    const tg = group(XE+0.11, pye+0.42, DZ); tg.rotation.y = PI/2;
    B(0.5, 0.5, 0.04, team, 0, 0, 0, tg, 0,0,PI/4, 0.01);
    B(0.62, 0.62, 0.02, trimM, 0, 0, -0.025, tg, 0,0,PI/4, 0.005);
    // hanging lantern
    const ly = roofBot(4.3);
    add(cyl(0.012,0.012,0.5,4), dark, 4.3, ly-0.25, DZ);
    add(box(0.22,0.32,0.22,0.02), glass, 4.3, ly-0.66, DZ);
    add(box(0.28,0.05,0.28,0.01), dark, 4.3, ly-0.48, DZ);
    add(box(0.18,0.04,0.18,0.01), dark, 4.3, ly-0.84, DZ);
  }

  // =====================================================================
  // ROOF HARDWARE: box vents and plumbing stacks on the rear slopes
  // =====================================================================
  {
    const th = Math.atan(P);
    const rearY = x => EAVE + (x - HX0)*P + T;
    [[-3.4,-8.0],[-3.4,-4.7],[-3.4,-1.5],[-3.4,1.5]].forEach(([x,z]) => {
      add(box(0.5,0.12,0.5,0.03), dark, x, rearY(x)+0.05, z).rotation.z = th;
      add(box(0.38,0.09,0.42,0.03), dark, x+0.02, rearY(x)+0.14, z).rotation.z = th;
    });
    [[-4.6,-7.4],[-4.4,-1.6]].forEach(([x,z]) => {
      add(box(0.36,0.03,0.36,0.01), dark, x, rearY(x)+0.01, z).rotation.z = th;
      add(cyl(0.06,0.06,0.55,8), M(0x2b2b2b), x, rearY(x)+0.22, z);
      add(cyl(0.1,0.13,0.14,8), dark, x, rearY(x)+0.05, z);
    });
    const gY = x => GE + (x - GX0)*P + T;
    [[-2.6,3.4],[-2.6,8.4]].forEach(([x,z]) => {
      add(box(0.5,0.12,0.5,0.03), dark, x, gY(x)+0.05, z).rotation.z = th;
      add(box(0.38,0.09,0.42,0.03), dark, x+0.02, gY(x)+0.14, z).rotation.z = th;
    });
    // satellite dish on a bracket at the rear wall
    const sx = HX0, sy = 2.95, sz = -1.45;
    add(box(0.08,0.3,0.2,0.01), dark, sx-0.04, sy, sz);
    rod([sx-0.06, sy, sz], [sx-0.38, sy+0.2, sz], 0.05, M(0x9a9a9a), true, 6);
    const dish = add(cyl(0.32, 0.06, 0.1, 14), M(0xe6e6e2), sx-0.4, sy+0.22, sz);
    dish.rotation.z = PI/2 - 0.5;
    // electric meter and service mast on the garage rear corner
    B(0.3, 0.45, 0.14, M(0x9a9c9e), GX0-0.07, 1.6, GZ1-1.0);
    C(0.11,0.11,0.02, glass, GX0-0.15, 1.65, GZ1-1.0, 12).rotation.z = PI/2;
    B(0.08, 1.2, 0.08, metalD, GX0-0.06, 2.4, GZ1-1.0);
  }
}});
