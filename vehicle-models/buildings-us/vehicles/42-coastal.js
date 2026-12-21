// Coastal battery: massive reinforced-concrete casemate with a stealth naval gun turret on its roof.
registerVehicle({ id:'coastal', name:'Coastal battery', nation:'United States', role:'Long-range anti-ship defence', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, camo, M, mats} = K;
  const team = mats.team, steel = mats.steel, dark = mats.dark, glass = mats.glass, lamp = mats.lamp;
  const V3 = (x,y,z) => new THREE.Vector3(x,y,z);
  const PI = Math.PI;

  // ---------- materials ----------
  const conc   = paint(0x868275);   // weathered reinforced concrete
  const concD  = paint(0x726e63);   // form-line / darker pours
  const concL  = paint(0x918d80);   // fresh patches, kerbs
  const rock   = paint(0x77716a);
  const rockD  = paint(0x5f5a54);
  const armor  = paint(0x5f6654);   // olive-grey armour steel
  const armorD = paint(0x4b5144);
  const armorL = paint(0x6d7461);
  const black  = M(0x141414);
  const rubber = mats.rubber;
  const yellow = M(0xc9a227);
  const net    = camo(['#4e5733', '#6d6844', '#2e3324'], {scale:1.6, seed:5, side:THREE.DoubleSide});
  const netD   = paint(0x434a2c);
  const sand   = paint(0x9a8a62);
  const sandD  = paint(0x857652);

  // ---------- geometry helpers ----------
  function offsetPoly(P, d){
    const n=P.length, cx=P.reduce((a,p)=>a+p[0],0)/n, cz=P.reduce((a,p)=>a+p[1],0)/n, L=[];
    for(let i=0;i<n;i++){ const a=P[i], b=P[(i+1)%n]; let ex=b[0]-a[0], ez=b[1]-a[1]; const l=Math.hypot(ex,ez); ex/=l; ez/=l;
      let nx=-ez, nz=ex; const mx=(a[0]+b[0])/2, mz=(a[1]+b[1])/2; if(nx*(cx-mx)+nz*(cz-mz)<0){nx=-nx;nz=-nz;}
      const di=Array.isArray(d)?d[i]:d; L.push({px:a[0]+nx*di, pz:a[1]+nz*di, ex, ez}); }
    const Q=[]; for(let i=0;i<n;i++){ const a=L[(i-1+n)%n], b=L[i]; const den=a.ex*b.ez-a.ez*b.ex;
      const t=((b.px-a.px)*b.ez-(b.pz-a.pz)*b.ex)/den; Q.push([a.px+t*a.ex, a.pz+t*a.ez]); }
    return Q;
  }
  // frames for each sloped face of a frustum built from B (bottom) with per-edge insets d
  function faceFrames(B, d, y0, y1){
    const T = offsetPoly(B, d), n = B.length, out = [];
    const cx=B.reduce((a,p)=>a+p[0],0)/n, cz=B.reduce((a,p)=>a+p[1],0)/n;
    for(let i=0;i<n;i++){ const j=(i+1)%n;
      const b0=V3(B[i][0],y0,B[i][1]), b1=V3(B[j][0],y0,B[j][1]), t0=V3(T[i][0],y1,T[i][1]), t1=V3(T[j][0],y1,T[j][1]);
      const u=b1.clone().sub(b0); const len=u.length(); u.normalize();
      const tt=t0.clone().sub(b0); const a0=tt.dot(u); const v=tt.clone().addScaledVector(u,-a0); const slant=v.length(); v.normalize();
      const a1=t1.clone().sub(b0).dot(u);
      const inward=V3(cx-(b0.x+b1.x)/2, 0, cz-(b0.z+b1.z)/2);
      const nrm=new THREE.Vector3().crossVectors(u,v); let ub=u.clone();
      if(nrm.dot(inward)>0){ nrm.negate(); ub.negate(); }
      const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ub,v,nrm));
      out.push({b0,u,v,n:nrm,q,len,slant,a0,a1, range:t=>[a0*t/slant, len+(a1-len)*t/slant]});
    }
    return out;
  }
  // position on a face: s along bottom edge, t up the slope, o out of the face
  const fpos = (f,s,t,o) => f.b0.clone().addScaledVector(f.u,s).addScaledVector(f.v,t).addScaledVector(f.n,o);
  // box flush on a face: w along face, h up slope, dd out of face (embedded by emb)
  function onF(f, s, t, w, h, dd, mat, parent, emb=0.02, bev){
    const p=fpos(f,s,t,dd/2-emb);
    const m=add(box(w,h,dd,bev===undefined?Math.min(0.04,dd*0.3):bev), mat, p.x,p.y,p.z, parent);
    m.quaternion.copy(f.q); return m;
  }
  // any geometry on a face (geometry local x = along, y = up slope, z = out)
  function onFg(f, s, t, o, geo, mat, parent){
    const p=fpos(f,s,t,o); const m=add(geo, mat, p.x,p.y,p.z, parent); m.quaternion.copy(f.q); return m;
  }
  // cylinder along +X (rt = radius at +X end)
  const xcyl = (rt,rb,len,seg=14) => { const g=cyl(rt,rb,len,seg); g.rotateZ(-PI/2); return g; };
  // cylinder along +Z
  const zcyl = (r,len,seg=12) => { const g=cyl(r,r,len,seg); g.rotateX(PI/2); return g; };
  // box from point a to point b (thickness t x t), for braces, rails, pipes
  function beam(a, b, t, mat, parent, t2){
    const d=b.clone().sub(a), L=d.length(); const m=add(box(t, L, t2===undefined?t:t2, Math.min(0.02,t*0.2)), mat, (a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2, parent);
    m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize()); return m;
  }
  function rod(a, b, r, mat, parent, seg=8){
    const d=b.clone().sub(a), L=d.length(); const m=add(cyl(r,r,L,seg), mat, (a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2, parent);
    m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize()); return m;
  }
  const lerp2 = (A,B,k) => A.map((p,i)=>[p[0]+(B[i][0]-p[0])*k, p[1]+(B[i][1]-p[1])*k]);

  // =====================================================================
  // 1. LOT BASE: thin concrete slab on a rocky footing
  // =====================================================================
  const SLAB = 0.3;
  plate([[-13.92,-13.92],[13.92,-13.92],[13.92,13.92],[-13.92,13.92]], 0, SLAB, concD, undefined, 0.08);

  // =====================================================================
  // 2. CASEMATE: one huge sloped reinforced-concrete block
  // =====================================================================
  const xF=12.6, xR=-11.0, zS=12.6, ch=2.6, Y0=SLAB, Y1=10.0, YR=10.5;
  const CB = [[xF,-zS+ch],[xF,zS-ch],[xF-ch,zS],[xR+ch,zS],[xR,zS-ch],[xR,-zS+ch],[xR+ch,-zS],[xF-ch,-zS]];
  const CD = [2.4,2.0,1.6,1.4,1.2,1.4,1.6,2.0];
  const CT = offsetPoly(CB, CD);
  frustum(CB, CT, Y0, Y1, conc);
  const RF = offsetPoly(CT, 0.5);           // roof outline after the chamfered cap
  frustum(CT, RF, Y1, YR, concL);
  const F = faceFrames(CB, CD, Y0, Y1);     // 0 front, 1 FR chamfer, 2 right, 3 RR, 4 rear, 5 RL, 6 left, 7 FL
  const FC = faceFrames(CT, 0.5, Y1, YR);

  // =====================================================================
  // 3. MAIN GUN TURRET (stealth-faceted naval mount) on a barbette
  // =====================================================================
  const TX = 0.4;
  const barb = group(TX, YR, 0);
  add(cyl(5.0,5.3,0.7,36), concL, 0, 0.35, 0, barb);
  const TR = group(TX, YR+0.7, 0);
  add(cyl(4.6,4.6,0.25,36), armorD, 0, 0.12, 0, TR);
  const TB = [[5.6,1.45],[4.0,4.0],[-4.0,4.0],[-4.9,2.9],[-4.9,-2.9],[-4.0,-4.0],[4.0,-4.0],[5.6,-1.45]];
  const TD = [1.3,1.0,0.8,0.65,0.8,1.0,1.3,1.75];
  const TH0 = 0.2, TH1 = 3.5;
  const TT = offsetPoly(TB, TD);
  frustum(TB, TT, TH0, TH1, armor, TR);
  const TT2 = offsetPoly(TT, 0.22);
  frustum(TT, TT2, TH1, TH1+0.22, armorL, TR);
  const TF = faceFrames(TB, TD, TH0, TH1); // 0 FR facet,1 right,2 RR,3 rear,4 RL,5 left,6 FL facet,7 nose
  const TTOP = TH1+0.22;

  // gun: pivot inside the nose, elevated a little
  const GUN = group(4.1, 1.6, 0, TR); GUN.rotation.z = 0.06;
  add(box(2.0,1.6,1.9,0.14), armorD, 0.3, 0, 0, GUN);              // cradle block / mantlet
  add(xcyl(0.5,0.72,1.2,16), armorD, 1.6, 0, 0, GUN);              // gun shield boot
  add(xcyl(0.34,0.43,6.5,16), steel, 5.15, 0, 0, GUN);              // barrel
  add(xcyl(0.55,0.55,1.5,16), armorD, 4.6, 0, 0, GUN);             // bore evacuator
  add(xcyl(0.45,0.45,0.8,16), steel, 8.8, 0, 0, GUN);              // muzzle

  // =====================================================================
  // 4. FIRE-CONTROL TOWER (rear left)
  // =====================================================================
  const TW = group(-6.6, YR, -5.4);
  const WB = [[1.9,-1.4],[1.9,1.4],[1.4,1.9],[-1.4,1.9],[-1.9,1.4],[-1.9,-1.4],[-1.4,-1.9],[1.4,-1.9]];
  const WD = 0.5, WH = 6.2;
  const WT = offsetPoly(WB, WD);
  frustum(WB, WT, 0, WH, conc, TW);
  const WF = faceFrames(WB, WD, 0, WH);    // 0 +x, 2 +z, 4 -x, 6 -z
  add(box(3.3,1.5,3.3,0.12), armor, 0, WH+0.75, 0, TW);             // director cabin
  add(box(3.6,0.2,3.6,0.06), armorL, 0, WH+1.6, 0, TW);              // cabin roof
  const CY = WH+1.7;                                                 // cabin roof top
  // cabin windows with visors on all four sides
  for(const [ax, sg] of [['x',1],['x',-1],['z',1],['z',-1]]){
    for(const off of [-0.8, 0.8]){
      const gx = ax==='x' ? sg*1.66 : off, gz = ax==='z' ? sg*1.66 : off;
      add(box(ax==='x'?0.06:1.2, 0.42, ax==='x'?1.2:0.06, 0.01), glass, gx, WH+1.0, gz, TW);
    }
    const vx = ax==='x' ? sg*1.78 : 0, vz = ax==='z' ? sg*1.78 : 0;
    const vs = add(box(ax==='x'?0.36:3.0, 0.08, ax==='x'?3.0:0.36, 0.02), armorD, vx, WH+1.3, vz, TW);
  }
  // optical rangefinder on the cabin roof (front)
  add(cyl(0.38,0.45,0.5,12), armorD, 0.8, CY+0.25, 0, TW);
  add(zcyl(0.3,4.6,14), armorL, 0.8, CY+0.75, 0, TW);
  for(const sz of [-1,1]){
    add(box(0.8,0.8,0.55,0.06), armor, 0.8, CY+0.75, sz*2.3, TW);
    const lens = add(cyl(0.22,0.22,0.08,12), glass, 1.22, CY+0.75, sz*2.3, TW); lens.rotation.z = PI/2;
    add(box(0.25,0.06,0.6,0.01), armorD, 1.15, CY+1.13, sz*2.3, TW);
  }
  // lattice radar mast (rear of cabin roof)
  const MX = -0.85, MB = CY, MT = CY+4.6, r0 = 0.55, r1 = 0.28;
  const legs = [[1,1],[1,-1],[-1,-1],[-1,1]];
  add(box(1.6,0.18,1.6,0.04), armorD, MX, CY+0.09, 0, TW);
  for(const [a,b] of legs) rod(V3(MX+a*r0, MB+0.1, b*r0), V3(MX+a*r1, MT, b*r1), 0.07, steel, TW, 6);
  const NB = 4;
  for(let k=1;k<=NB;k++){
    const y0 = MB+0.1+(MT-MB-0.1)*(k-1)/NB, y1 = MB+0.1+(MT-MB-0.1)*k/NB;
    const ra = r0+(r1-r0)*(k-1)/NB, rb = r0+(r1-r0)*k/NB;
    for(let e=0;e<4;e++){
      const [a0,b0]=legs[e], [a1,b1]=legs[(e+1)%4];
      rod(V3(MX+a0*rb, y1, b0*rb), V3(MX+a1*rb, y1, b1*rb), 0.04, steel, TW, 5);       // ring
      rod(V3(MX+a0*ra, y0, b0*ra), V3(MX+a1*rb, y1, b1*rb), 0.035, steel, TW, 5);      // diagonal
    }
  }
  // mast-head: platform, turntable, planar array, radome
  add(box(1.3,0.14,1.3,0.03), armorD, MX, MT+0.07, 0, TW);
  add(cyl(0.35,0.42,0.35,14), steel, MX, MT+0.3, 0, TW);
  add(box(0.35,0.5,0.5,0.05), armor, MX, MT+0.7, 0, TW);
  const ARR = add(box(0.28,1.7,2.9,0.06), armorL, MX+0.2, MT+1.6, 0, TW); ARR.rotation.z = 0.2;
  add(box(0.06,1.5,2.7,0.02), dark, MX+0.36, MT+1.63, 0, TW).rotation.z = 0.2;
  add(box(0.8,0.12,0.12,0.02), steel, MX-0.4, MT+0.55, 0, TW);
  rod(V3(MX-0.1, MT+0.14, 0), V3(MX-0.9, MT+0.9, 0), 0.06, steel, TW);
  add(new THREE.SphereGeometry(0.42,14,10), concL, MX-0.95, MT+1.25, 0, TW);
  add(cyl(0.3,0.3,0.12,12), armorD, MX-0.95, MT+0.9, 0, TW);
  for(const sz of [-0.5,0.5]){ rod(V3(MX+0.4, MT+0.14, sz), V3(MX+0.4, MT+2.6, sz), 0.025, dark, TW, 5); add(cyl(0.06,0.08,0.12,8), steel, MX+0.4, MT+0.2, sz, TW); }
  add(new THREE.SphereGeometry(0.08,8,6), mats.red, MX+0.4, MT+2.65, 0.5, TW);
  // ladder up the tower (rear face) and cabin
  {
    const f = WF[4]; const s0 = f.len/2;
    for(const sd of [-0.28,0.28]) onF(f, s0+sd, (f.slant)/2+0.1, 0.07, f.slant+0.2, 0.07, steel, TW, -0.12);
    for(let t=0.3;t<f.slant;t+=0.32) onF(f, s0, t, 0.56, 0.05, 0.05, steel, TW, -0.13);
    for(const t of [0.5, f.slant-0.5]) for(const sd of [-0.28,0.28]) onF(f, s0+sd, t, 0.05, 0.05, 0.2, steel, TW, 0.02);
  }
  // team bands on the tower
  // steel door on the roof-facing side
  { const f = WF[2]; onF(f, f.len/2, 1.15, 1.0, 2.1, 0.08, armorD, TW); onF(f, f.len/2+0.3, 1.15, 0.12, 0.05, 0.12, steel, TW, 0); }

  // =====================================================================
  // 5. BOX ANTI-SHIP MISSILE LAUNCHER (rear right)
  // =====================================================================
  const LN = group(-6.6, YR, 5.2);
  add(cyl(1.5,1.75,0.5,24), armorD, 0, 0.25, 0, LN);
  add(cyl(1.4,1.4,0.16,24), armor, 0, 0.58, 0, LN);
  for(const sz of [-1.45, 1.45]){
    extrude([[-1.05,0.6],[1.05,0.6],[0.35,2.75],[-0.35,2.75]], 0.26, armor, sz, LN, 0.04);
    add(zcyl(0.3,0.3,14), armorD, 0, 2.4, sz*1.2, LN);
  }
  add(zcyl(0.18,3.4,12), steel, 0, 2.4, 0, LN);
  const LBOX = group(0, 2.4, 0, LN); LBOX.rotation.z = 0.45;
  add(box(4.8,1.5,2.55,0.08), armor, 0, 0, 0, LBOX);
  // reinforcing bands around the box
  for(const x of [-1.9,-0.6,0.7,1.9]) add(box(0.14,1.58,2.63,0.03), armorD, x, 0, 0, LBOX);
  // four canister front covers (2 x 2) and rear blow-out caps
  for(const cy of [-0.36,0.36]) for(const cz of [-0.62,0.62]){
    add(box(0.06,0.62,1.1,0.02), armorL, 2.42, cy, cz, LBOX);
    add(box(0.04,0.5,0.98,0.01), team, 2.46, cy, cz, LBOX);
    add(box(0.05,0.58,1.06,0.02), armorD, -2.42, cy, cz, LBOX);
  }
  // elevation ram
  rod(V3(-0.9,0.66,0.9), V3(0.6,2.0,0.9), 0.1, steel, LN);
  rod(V3(-0.9,0.66,-0.9), V3(0.6,2.0,-0.9), 0.1, steel, LN);

  // =====================================================================
  // 6. AMMUNITION HOIST HOUSINGS (either side of the barbette)
  // =====================================================================
  const HB = [[-1.5,-1.2],[1.5,-1.2],[1.5,1.2],[-1.5,1.2]];
  const HOIST = [];
  for(const sz of [-1,1]){
    const H = group(1.0, YR, sz*7.2);
    const HD = sz>0 ? [0.25,0.25,0.55,0.25] : [0.55,0.25,0.25,0.25];
    frustum(HB, offsetPoly(HB, HD), 0, 2.5, armor, H);
    add(box(2.6,1.3,1.6,0.06), armorD, 0, 0.65, -sz*1.7, H);       // trunk into the barbette
    add(box(3.1,0.18,2.5,0.04), concL, 0, 0.09, 0, H);              // plinth
    HOIST.push({H, sz, f: faceFrames(HB, HD, 0, 2.5)[sz>0?2:0], fr: faceFrames(HB, HD, 0, 2.5)[3]});
  }

  // =====================================================================
  // 7. CIWS SECONDARY TURRET (front right) in a sandbag ring
  // =====================================================================
  const CW = group(7.0, YR, 6.9);
  add(cyl(1.15,1.3,0.7,18), armorD, 0, 0.35, 0, CW);
  add(box(1.6,0.9,1.5,0.08), armor, 0, 1.15, 0, CW);
  add(cyl(0.72,0.72,1.3,16), concL, -0.15, 2.25, 0, CW);
  const dome = add(new THREE.SphereGeometry(0.72,16,8,0,PI*2,0,PI/2), concL, -0.15, 2.9, 0, CW);
  add(box(0.9,0.7,0.5,0.05), armorL, 0.1, 1.3, 0.95, CW);           // ammo drum housing
  add(xcyl(0.24,0.28,0.5,10), steel, 0.75, 1.7, 0, CW);
  for(let k=0;k<6;k++){ const a=k/6*PI*2; add(xcyl(0.045,0.045,2.3,6), dark, 2.1, 1.7+Math.sin(a)*0.13, Math.cos(a)*0.13, CW); }
  add(xcyl(0.2,0.2,0.12,10), steel, 2.0, 1.7, 0, CW);
  add(xcyl(0.18,0.18,0.12,10), steel, 3.15, 1.7, 0, CW);

  // =====================================================================
  // 8. CAMOUFLAGE NETTING over the front-left roof
  // =====================================================================
  const NX0=3.2, NX1=9.0, NZ0=-9.8, NZ1=-4.6;
  const POLES = [[5.0,-7.8,2.3],[7.6,-6.4,2.0],[7.4,-8.9,1.8],[4.4,-5.5,1.9]];
  const netH = (x,z) => { let h = 0.12; for(const [px,pz,ph] of POLES){ const d=Math.hypot(x-px,z-pz); h = Math.max(h, ph*Math.max(0,1-d/2.6)); }
    const e = Math.min(x-NX0, NX1-x, z-NZ0, NZ1-z); return Math.max(0.12, h*Math.min(1, e/0.6+0.15)); };
  {
    const g = new THREE.PlaneGeometry(NX1-NX0, NZ1-NZ0, 18, 16); g.rotateX(-PI/2);
    const p = g.attributes.position;
    for(let i=0;i<p.count;i++){ const x=p.getX(i)+(NX0+NX1)/2, z=p.getZ(i)+(NZ0+NZ1)/2;
      const wob = 0.06*Math.sin(x*3.1+z*2.3)+0.05*Math.cos(x*1.7-z*3.7);
      p.setY(i, YR+netH(x,z)+wob); p.setX(i,x); p.setZ(i,z); }
    g.computeVertexNormals();
    const m = add(g, net, 0, 0, 0); m.name = 'camo net';
    for(const [px,pz,ph] of POLES){ add(cyl(0.05,0.06,ph,6), steel, px, YR+ph/2, pz); add(cyl(0.18,0.2,0.08,8), steel, px, YR+0.04, pz); }
  }

  // =====================================================================
  // 9. REAR PORTAL: armoured double doors with a ramp
  // =====================================================================
  const PZ = 3.8;
  add(box(2.7,6.8,PZ*2,0.15), conc, -10.35, Y0+3.4, 0);                // portal block
  frustum([[-11.7,-PZ],[-9.0,-PZ],[-9.0,PZ],[-11.7,PZ]], [[-11.2,-PZ+0.4],[-9.0,-PZ+0.4],[-9.0,PZ-0.4],[-11.2,PZ-0.4]], Y0+6.8, Y0+7.3, concL);
  // armoured air-intake grille above the doors
  add(box(0.16,1.0,3.4,0.03), armorD, -11.74, 6.0, 0);
  for(let k=0;k<5;k++) add(box(0.26,0.07,3.2,0.01), armor, -11.8, 5.64+k*0.18, 0);
  for(const z of [-1.6,1.6]) for(const y of [5.58,6.42]) add(cyl(0.05,0.05,0.08,6).rotateZ(PI/2), steel, -11.84, y, z);
  add(box(0.12,3.8,5.3,0.02), black, -11.72, 2.95, 0);                  // opening
  for(const sz of [-1,1]){
    add(box(0.2,3.55,2.45,0.04), armorD, -11.8, 2.92, sz*1.27);         // door leaf
    for(const y of [1.6, 2.9, 4.2]) add(box(0.1,0.3,0.2,0.02), steel, -11.92, y, sz*2.55);   // hinges
    add(box(0.08,0.4,2.1,0.02), team, -11.93, 3.9, sz*1.27);            // team band on the doors
  }
  add(box(0.3,0.5,5.9,0.05), concL, -11.85, 4.95, 0);                   // lintel
  // ramp up to the door sill
  extrude([[-13.9,Y0],[-11.6,Y0],[-11.6,1.12],[-12.3,1.12],[-13.9,Y0+0.12]], 5.0, concL, 0, undefined, 0.04);
  for(const sz of [-1,1]) extrude([[-13.9,Y0],[-11.6,Y0],[-11.6,1.55],[-12.3,1.55],[-13.9,Y0+0.5]], 0.4, concD, sz*2.7, undefined, 0.04);
  // =====================================================================
  // 10. DETAIL PASS
  // =====================================================================
  let seed = 11; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
  const panelMats = [conc, conc, concL, paint(0x7d796d), paint(0x8b8779)];
  const discG = r => { const g = cyl(r, r, 0.08, 8); g.rotateX(PI/2); return g; };
  const boltG = discG(0.05), coneG = discG(0.055), rivG = discG(0.04);

  // --- casemate footing step with anchor bolts
  frustum(offsetPoly(CB,-0.35), offsetPoly(CB,-0.18), Y0, Y0+0.45, concL);
  {
    const FB = offsetPoly(CB,-0.27);
    for(let i=0;i<FB.length;i++){ const a=FB[i], b=FB[(i+1)%FB.length]; const L=Math.hypot(b[0]-a[0],b[1]-a[1]); const n=Math.max(1,Math.round(L/1.4));
      for(let k=0;k<n;k++){ const q=(k+0.5)/n; const x=a[0]+(b[0]-a[0])*q, z=a[1]+(b[1]-a[1])*q;
        if(x < -11 && Math.abs(z) < 4.2) continue;            // ramp / portal
        add(cyl(0.07,0.07,0.12,6), steel, x, Y0+0.47, z); } }
  }

  // --- precast armour panels with form-tie cones on every casemate face
  F.forEach((f, fi) => {
    const rows = 6, h = f.slant/rows;
    for(let r=0;r<rows;r++){
      const t = h*(r+0.5), [l0,r0] = f.range(h*r+0.1), [l1,r1] = f.range(h*(r+1)-0.1);
      const L = Math.max(l0,l1)+0.12, R = Math.min(r0,r1)-0.12, W = R-L; if(W < 0.8) continue;
      const nc = Math.max(1, Math.round(W/2.1)), pw = W/nc;
      for(let c=0;c<nc;c++){
        const s = L + pw*(c+0.5);
        onF(f, s, t, pw-0.14, h-0.14, 0.06, panelMats[Math.floor(rnd()*panelMats.length)], undefined, 0.02, 0.03);
        for(const ds of [-pw*0.28, pw*0.28]) for(const dt of [-h*0.26, h*0.26]) onFg(f, s+ds, t+dt, 0.04, coneG, concD);
      }
    }
  });

  // --- team-colour band, segmented, along both long sides and the chamfered corners
  for(const fi of [1,2,3,5,6,7]){
    const f = F[fi], t = 3.3, [l,r] = f.range(t+0.4), W = r-l-0.6, n = Math.max(1, Math.round(W/2.8)), sw = W/n;
    for(let k=0;k<n;k++) onF(f, l+0.3+sw*(k+0.5), t, sw-0.35, 0.62, 0.1, team);
  }

  // --- front observation slit with armoured shutters and concrete visor
  {
    const f = F[0], s0 = f.len/2;
    const slit = (t, W, n) => {
    onF(f, s0, t, W, 0.55, 0.11, black);
    onF(f, s0, t+0.5, W+0.8, 0.32, 0.95, concL, undefined, 0.02, 0.06);     // visor
    onF(f, s0, t-0.42, W+0.8, 0.22, 0.4, concL, undefined, 0.02, 0.04);     // sill
    for(const e of [-1,1]) onF(f, s0+e*(W/2+0.25), t, 0.5, 1.0, 0.45, concL, undefined, 0.02, 0.05);   // cheeks
    for(let k=0;k<=n;k++) onF(f, s0-W/2+W*k/n, t, 0.14, 0.58, 0.16, armorD);                 // mullions
    for(let k=0;k<n;k++) if(k%3!==1) onF(f, s0-W/2+W*(k+0.5)/n, t+0.1, W/n-0.2, 0.3, 0.13, armor);   // shutters (some open)
    for(let k=0;k<=9;k++) onF(f, s0-W/2-0.4+k*(W+0.8)/9, t+0.33, 0.14, 0.28, 0.82, concD, undefined, 0.02, 0.02);   // visor brackets
    };
    slit(7.9, 15.0, 14);      // upper observation gallery
    slit(5.0, 12.6, 12);      // lower observation gallery
    // lower firing embrasures
    for(const s of [3.2, 7.4, 12.6, 16.8]){
      onF(f, s, 1.75, 1.5, 0.95, 0.2, concL, undefined, 0.02, 0.05);
      onF(f, s, 1.75, 1.0, 0.42, 0.24, black);
      onF(f, s, 2.05, 1.12, 0.12, 0.3, armorD);
      for(const ds of [-0.62,0.62]) onFg(f, s+ds, 1.75, 0.2, boltG, steel);
    }
  }

  // --- louvred ventilation grilles on the side and rear walls
  const vent = (f, s, t) => {
    onF(f, s, t, 1.5, 1.0, 0.2, armorD);
    for(let k=0;k<5;k++) onF(f, s, t-0.36+k*0.18, 1.32, 0.07, 0.3, armor);
    for(const ds of [-0.68,0.68]) for(const dt of [-0.42,0.42]) onFg(f, s+ds, t+dt, 0.2, boltG, steel);
  };
  for(const s of [3.2, 9.2, 15.2]){ vent(F[2], s, 7.4); vent(F[6], s, 7.4); }
  vent(F[4], 2.6, 7.2); vent(F[4], 17.4, 7.2); vent(F[4], 2.6, 4.6); vent(F[4], 17.4, 4.6);
  // side gallery: firing slits with concrete hoods on both long walls
  const sideSlit = (f, s, t) => {
    onF(f, s, t, 1.7, 1.0, 0.2, concL, undefined, 0.02, 0.05);
    onF(f, s, t, 1.2, 0.42, 0.24, black);
    onF(f, s, t+0.34, 1.9, 0.18, 0.5, concL, undefined, 0.02, 0.04);
    onF(f, s, t+0.08, 1.12, 0.12, 0.3, armorD);
    for(const ds of [-0.7,0.7]) onFg(f, s+ds, t, 0.2, boltG, steel);
  };
  for(const s of [3.2, 9.2, 15.2]){ sideSlit(F[2], s, 5.3); sideSlit(F[6], s, 5.3); }

  // --- floodlights on brackets
  const light = (f, s, t) => {
    onF(f, s, t, 0.4, 0.5, 0.08, steel);
    onF(f, s, t, 0.1, 0.1, 0.6, steel);
    const p = fpos(f, s, t+0.05, 0.62); const hd = add(box(0.4,0.32,0.36,0.04), armorD, p.x,p.y,p.z); hd.quaternion.copy(f.q);
    onFg(f, s, t-0.02, 0.81, discG(0.12), lamp);
  };
  light(F[4], 5.6, 8.4); light(F[4], 14.4, 8.4);
  light(F[2], 1.0, 8.6); light(F[2], 17.4, 8.6); light(F[6], 1.0, 8.6); light(F[6], 17.4, 8.6);
  light(F[1], F[1].len/2, 8.4); light(F[7], F[7].len/2, 8.4);
  light(F[3], F[3].len/2, 8.4); light(F[5], F[5].len/2, 8.4);

  // --- roof drain spouts with water stains
  for(const fi of [2,4,6]){ const f = FC[fi], g = F[fi];
    for(const q of [0.25, 0.75]){ const s = f.len*q; onF(f, s, 0.25, 0.24, 0.18, 0.55, steel);
      const sg = fpos(f, s, 0.25, 0).sub(g.b0).dot(g.u);
      onF(g, sg, g.slant-1.1, 0.3, 2.0, 0.075, paint(0x6f6a5f)); } }

  // --- wall ladders (both sides and rear) with stand-offs and roof grab rails
  const ladder = (f, s) => {
    const off = 0.19, top = f.slant+0.55;
    for(const sd of [-0.3,0.3]){
      onF(f, s+sd, top/2-0.05, 0.08, top+0.1, 0.08, steel, undefined, -off+0.04);
      for(let t=0.6; t<f.slant; t+=2.3) onF(f, s+sd, t, 0.07, 0.07, 0.26, steel, undefined, 0.02);
      onF(f, s+sd, f.slant-0.4, 0.07, 0.07, 0.26, steel, undefined, 0.02);
      const a = fpos(f, s+sd, top-0.05, off), inw = V3(-f.n.x,0,-f.n.z).normalize();
      const b = V3(a.x+inw.x*1.0, YR+1.05, a.z+inw.z*1.0);
      rod(a, b, 0.04, steel); rod(b, V3(b.x, YR, b.z), 0.04, steel); add(box(0.16,0.04,0.16,0.01), steel, b.x, YR+0.02, b.z);
    }
    for(let t=0.25;t<top-0.2;t+=0.32) onF(f, s, t, 0.62, 0.05, 0.05, steel, undefined, -off+0.025);
  };
  ladder(F[2], 12.9); ladder(F[6], 5.4); ladder(F[4], 16.0);

  // --- roof railing on the sides and rear
  {
    const RG = offsetPoly(RF, 0.3);
    for(const i of [2,3,4,5,6]){
      const a = RG[i], b = RG[(i+1)%RG.length], L = Math.hypot(b[0]-a[0], b[1]-a[1]), n = Math.max(1, Math.round(L/1.6));
      for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n, z=a[1]+(b[1]-a[1])*k/n;
        add(cyl(0.04,0.04,1.1,6), steel, x, YR+0.55, z); add(box(0.16,0.04,0.16,0.01), steel, x, YR+0.02, z); }
      for(const y of [0.55, 1.08]) rod(V3(a[0],YR+y,a[1]), V3(b[0],YR+y,b[1]), 0.035, steel);
      rod(V3(a[0],YR+0.1,a[1]), V3(b[0],YR+0.1,b[1]), 0.05, yellow, undefined, 4);
    }
  }

  // --- sandbag courses (front parapet, CIWS ring, hoist walls)
  const sbMats = [sand, sandD, paint(0x8f8259)];
  const bag = (x, y, z, yaw, p) => { const m = add(box(0.56,0.24,0.34,0.08), sbMats[Math.floor(rnd()*3)], x, y, z, p); m.rotation.y = yaw; return m; };
  const bagLine = (x0, z0, x1, z1, courses, p, y0=0) => {
    const L = Math.hypot(x1-x0, z1-z0), n = Math.floor(L/0.58), yaw = -Math.atan2(z1-z0, x1-x0);
    for(let c=0;c<courses;c++) for(let k=0;k<n-(c%2);k++){ const q=(k+0.5+(c%2)*0.5)/n; bag(x0+(x1-x0)*q, y0+0.12+c*0.23, z0+(z1-z0)*q, yaw, p); }
  };
  bagLine(9.2, -4.2, 9.2, 4.2, 3, undefined, YR);
  for(const sz of [-1,1]) bagLine(-0.9, sz*9.2, 3.0, sz*9.2, 3, undefined, YR);
  for(let c=0;c<3;c++){ const n = 21; for(let k=0;k<n;k++){ const a = (k+(c%2)*0.5)/n*PI*2;
    if(Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - PI) < 0.45 && c > 0) continue;     // gap at the rear
    bag(Math.cos(a)*2.05, 0.12+c*0.23, Math.sin(a)*2.05, -a+PI/2, CW); } }

  // --- roof slab expansion joints and tie-down rings
  for(const x of [-8.2, -3.6, 5.8]) add(box(0.1,0.04,2*10.4-1.2*(x<-8?1:0),0.01), concD, x, YR+0.01, 0);
  for(const z of [-8.5, 8.5]) add(box(18.4,0.04,0.1,0.01), concD, 0.2, YR+0.01, z);
  for(let x=-8; x<=9; x+=3.4) for(const z of [-9.7, 9.7]){ add(new THREE.TorusGeometry(0.1,0.025,5,8), steel, x, YR+0.05, z).rotation.x = PI/2; add(cyl(0.06,0.06,0.04,6), steel, x, YR+0.02, z); }

  // --- roof hatches and mushroom ventilators
  const hatch = (x, z, r=0.5) => {
    add(cyl(r+0.1,r+0.12,0.16,16), concL, x, YR+0.08, z);
    add(cyl(r,r,0.12,16), armorD, x, YR+0.2, z);
    add(box(0.18,0.1,0.32,0.02), steel, x-r-0.02, YR+0.21, z);
    add(box(0.42,0.06,0.06,0.01), steel, x+0.05, YR+0.29, z);
    for(let k=0;k<6;k++){ const a=k/6*PI*2; add(cyl(0.035,0.035,0.05,6), steel, x+Math.cos(a)*(r-0.08), YR+0.28, z+Math.sin(a)*(r-0.08)); }
  };
  hatch(-3.2, -6.0); hatch(-9.0, 1.2, 0.45); hatch(4.8, 3.8, 0.45); hatch(-2.4, 7.6, 0.45);
  const mush = (x, z) => { add(cyl(0.16,0.18,0.7,10), steel, x, YR+0.35, z); add(cyl(0.38,0.3,0.2,12), armorD, x, YR+0.78, z); add(cyl(0.3,0.3,0.06,12), dark, x, YR+0.65, z); };
  for(const [x,z] of [[-9.0,-2.2],[-9.0,4.0],[-4.2,-9.0],[-4.2,9.0],[8.0,-2.8],[8.0,2.8],[3.4,9.6],[-1.0,-9.6]]) mush(x, z);

  // --- cable conduits on the roof (tower -> barbette, launcher -> barbette) with clamps
  const conduit = (pts) => { for(let i=0;i<pts.length-1;i++){ const a=V3(pts[i][0],YR+0.12,pts[i][1]), b=V3(pts[i+1][0],YR+0.12,pts[i+1][1]); rod(a,b,0.09,armorD);
      const L=a.distanceTo(b), n=Math.max(1,Math.floor(L/0.9)); for(let k=0;k<=n;k++){ const q=k/n; add(box(0.12,0.16,0.3,0.02), steel, a.x+(b.x-a.x)*q, YR+0.08, a.z+(b.z-a.z)*q).rotation.y = -Math.atan2(b.z-a.z,b.x-a.x); } } };
  conduit([[-4.75,-5.3],[-3.0,-3.6]]);
  conduit([[-5.0,4.7],[-3.0,3.6]]);
  conduit([[-6.6,-3.4],[-6.6,3.0]]);

  // --- turret detail: panels, bolts, team bands, sight hood, periscopes, vents, handrails
  TF.forEach((f, fi) => {
    if(fi === 7) return;
    const [l,r] = f.range(f.slant*0.55), W = r-l;
    const n = W > 5 ? 2 : 1, pw = (W-0.6)/n;
    for(let k=0;k<n;k++){ const s = l+0.3+pw*(k+0.5);
      onF(f, s, f.slant*0.32, pw-0.3, f.slant*0.32, 0.05, armorL, TR, 0.02, 0.02);
      for(const ds of [-(pw-0.5)/2,(pw-0.5)/2]) for(const dt of [-f.slant*0.13, f.slant*0.13]) onFg(f, s+ds, f.slant*0.32+dt, 0.05, rivG, armorD, TR);
    }
  });
  for(const fi of [1,5,0,6]){ const f = TF[fi], t = f.slant*0.74, [l,r] = f.range(t+0.25); onF(f, (l+r)/2, t, (r-l)-0.5, 0.42, 0.07, team, TR); }
  // nose gun port frame
  { const f = TF[7]; onF(f, f.len/2, 1.5, 2.5, 2.1, 0.12, armorD, TR); for(const ds of [-1.1,1.1]) for(const dt of [0.6,2.4]) onFg(f, f.len/2+ds, dt, 0.12, boltG, steel, TR); }
  // rear face vent louvres + door
  { const f = TF[3]; const s0 = f.len/2;
    onF(f, s0-1.0, 1.6, 1.4, 2.2, 0.08, armorD, TR); onF(f, s0-0.5, 1.6, 0.12, 0.08, 0.14, steel, TR, 0);
    onF(f, s0+1.2, 2.0, 1.4, 1.1, 0.12, armorD, TR);
    for(let k=0;k<5;k++) onF(f, s0+1.2, 1.6+k*0.2, 1.25, 0.06, 0.18, armor, TR);
  }
  // roof gear
  const TYT = TTOP + 0.7;     // turret roof top relative to TR
  add(box(1.3,0.7,1.2,0.08), armorD, 1.2, TTOP+0.35, 1.2, TR);       // sight hood
  add(box(0.06,0.32,0.9,0.01), glass, 1.86, TTOP+0.42, 1.2, TR);
  add(box(0.5,0.06,1.1,0.01), armor, 1.95, TTOP+0.72, 1.2, TR);
  for(const z of [-1.0, -2.0]){ add(box(0.35,0.4,0.3,0.03), armorD, 1.6, TTOP+0.2, z, TR); add(box(0.05,0.14,0.22,0.01), glass, 1.78, TTOP+0.28, z, TR); }
  add(cyl(0.55,0.55,0.14,14), armorD, -1.8, TTOP+0.07, -1.0, TR);    // commander hatch
  add(box(0.2,0.1,0.3,0.02), steel, -2.4, TTOP+0.12, -1.0, TR);
  add(box(1.6,0.3,1.2,0.04), armorD, -2.2, TTOP+0.15, 1.2, TR);      // ventilation grille
  for(let k=0;k<6;k++) add(box(0.08,0.08,1.1,0.01), black, -2.85+k*0.26, TTOP+0.32, 1.2, TR);
  for(const [x,z] of [[2.0,-1.9],[-2.8,-2.0],[2.0,2.1],[-3.0,2.1]]){ const e = add(new THREE.TorusGeometry(0.12,0.04,5,10), steel, x, TTOP+0.12, z, TR); e.rotation.y = PI/2; }
  add(cyl(0.07,0.09,0.15,8), steel, -3.0, TTOP+0.08, 0, TR); rod(V3(-3.0,TTOP+0.1,0), V3(-3.0,TTOP+3.2,0), 0.025, dark, TR, 5);
  // handrails along the turret sides
  for(const fi of [1,5]){ const f = TF[fi], [l,r] = f.range(f.slant*0.5);
    const a = fpos(f, l+1.0, f.slant*0.5, 0.18), b = fpos(f, r-1.0, f.slant*0.5, 0.18);
    rod(a, b, 0.035, steel, TR);
    for(const s of [l+1.0, (l+r)/2, r-1.0]) onF(f, s, f.slant*0.5, 0.06, 0.06, 0.22, steel, TR, 0.02);
  }
  // turret ring and barbette bolts
  for(let k=0;k<40;k++){ const a=k/40*PI*2; add(cyl(0.05,0.05,0.08,6), steel, Math.cos(a)*4.45, 0.27, Math.sin(a)*4.45, TR); }
  for(let k=0;k<36;k++){ const a=(k+0.5)/36*PI*2; add(cyl(0.07,0.07,0.1,6), steel, Math.cos(a)*5.18, 0.05, Math.sin(a)*5.18, barb).position.y = 0.36; }
  // gun detail: boot bellows, barrel clamps, muzzle slots
  for(const x of [1.25,1.55,1.85]) add(xcyl(0.6-(x-1.25)*0.2,0.6-(x-1.25)*0.2,0.1,16), armor, x, 0, 0, GUN);
  for(const x of [2.8, 3.4, 6.0, 7.0, 7.8]) add(xcyl(0.42,0.42,0.12,14), armorD, x, 0, 0, GUN);
  for(const sz of [-1,1]) for(const x of [8.6, 8.95]) add(box(0.18,0.32,0.08,0.02), black, x, 0, sz*0.43, GUN);
  add(xcyl(0.48,0.48,0.1,16), armorD, 9.18, 0, 0, GUN);

  // --- hoist housing detail
  for(const {H, sz, f, fr} of HOIST){
    const s0 = f.len/2;
    onF(f, s0, 1.05, 1.4, 1.8, 0.1, armorD, H);
    onF(f, s0+0.45, 1.05, 0.14, 0.1, 0.14, steel, H, 0);
    for(const ds of [-0.85,0.85]) for(const t of [0.35,1.05,1.75]) onFg(f, s0+ds, t, 0.05, boltG, steel, H);
    onF(f, s0, 2.15, 1.2, 0.28, 0.06, yellow, H);
    for(let k=0;k<4;k++) onF(f, s0-0.45+k*0.3, 2.15, 0.12, 0.28, 0.07, black, H);
    onF(fr, fr.len/2, 1.4, 1.2, 0.8, 0.1, armorD, H);
    for(let k=0;k<4;k++) onF(fr, fr.len/2, 1.13+k*0.18, 1.05, 0.06, 0.16, armor, H);
    add(cyl(0.42,0.42,0.12,14), armorD, 0.2, 2.56, 0, H);
    add(box(0.2,0.1,0.3,0.02), steel, -0.28, 2.6, 0, H);
  }

  // --- launcher detail: walkway step, cable reel housing, rivets
  add(box(0.8,0.5,0.6,0.04), armorD, -1.4, 0.75, 0, LN);
  for(let k=0;k<14;k++){ const a=k/14*PI*2; add(cyl(0.05,0.05,0.06,6), steel, Math.cos(a)*1.6, 0.51, Math.sin(a)*1.6, LN); }
  for(const x of [-1.25,0,1.25]) for(const sz of [-1,1]) add(cyl(0.045,0.045,0.06,6).rotateX(PI/2), steel, x, 0.55, sz*1.29, LBOX);

  // --- rear portal: door rivets, locking bars, kerb railings, anti-slip grooves
  for(const sz of [-1,1]){
    for(let i=0;i<4;i++) for(let j=0;j<3;j++) add(cyl(0.04,0.04,0.06,6).rotateZ(PI/2), steel, -11.92, 1.5+i*0.9, sz*(0.5+j*0.75));
    add(box(0.1,0.12,2.2,0.02), steel, -11.93, 2.6, sz*1.27);
    for(const x of [-13.7,-12.9,-12.1]){ const y = x < -12.3 ? Y0+0.5+(x+13.9)/1.6*(1.05) : 1.55; add(cyl(0.04,0.04,1.0,6), steel, x, y+0.5, sz*2.7); }
    rod(V3(-13.7, Y0+0.6+0.13+1.0, sz*2.7), V3(-12.3, 2.55, sz*2.7), 0.035, steel);
    rod(V3(-12.3, 2.55, sz*2.7), V3(-11.75, 2.55, sz*2.7), 0.035, steel);
  }
  for(let k=0;k<5;k++){ const x = -13.6+k*0.28; const y = Y0+0.12+(x+13.9)/1.6*0.7; const g = add(box(0.06,0.04,4.8,0.01), concD, x, y+0.01, 0); g.rotation.z = Math.atan2(0.7,1.6); }
  add(box(0.5,0.4,0.3,0.04), armorD, -11.8, 5.4, 2.6); add(box(0.08,0.3,0.24,0.01), mats.red, -11.98, 5.4, 2.6);   // door control box

  // --- camouflage net garnish strips and tie-down ropes
  {
    const gm = [netD, paint(0x6b5f3e), paint(0x5b6338), paint(0x3a4029)];
    for(let k=0;k<240;k++){
      const x = NX0+0.25+rnd()*(NX1-NX0-0.5), z = NZ0+0.25+rnd()*(NZ1-NZ0-0.5);
      const y = YR+netH(x,z)+0.06*Math.sin(x*3.1+z*2.3)+0.05*Math.cos(x*1.7-z*3.7);
      const g = add(box(0.55+rnd()*0.4, 0.05, 0.14, 0.01), gm[k%4], x, y+0.02, z); g.rotation.y = rnd()*PI; g.rotation.z = (rnd()-0.5)*0.4;
    }
    const anchors = [];
    for(let k=0;k<=5;k++){ const x = NX0+(NX1-NX0)*k/5; anchors.push([x, NZ0, x, NZ0-0.35], [x, NZ1, x, NZ1+0.35]); }
    for(let k=1;k<4;k++){ const z = NZ0+(NZ1-NZ0)*k/4; anchors.push([NX0, z, NX0-0.35, z], [NX1, z, NX1+0.35, z]); }
    for(const [ex,ez,ax,az] of anchors){ const ey = YR+netH(ex,ez)+0.04*Math.sin(ex*3.1+ez*2.3);
      rod(V3(ex,ey,ez), V3(ax,YR+0.06,az), 0.02, netD, undefined, 4); add(cyl(0.07,0.08,0.1,6), steel, ax, YR+0.05, az); }
  }

  // --- riprap boulders around the footing
  {
    const rockG = new THREE.DodecahedronGeometry(1, 0);
    const placeRock = (x, z) => { const r = 0.34+rnd()*0.16; const m = add(rockG, rnd()<0.5?rock:rockD, x, Y0+0.02, z); m.scale.set(r*(1+rnd()*0.25), r*0.6, r*(1+rnd()*0.25)); m.rotation.y = rnd()*PI; };
    for(let z=-13.0; z<=13.0; z+=0.75) placeRock(13.2+(rnd()-0.5)*0.2, z+(rnd()-0.5)*0.3);
    for(let x=-12.6; x<=12.6; x+=0.8){ placeRock(x+(rnd()-0.5)*0.3, 13.2+(rnd()-0.5)*0.15); placeRock(x+(rnd()-0.5)*0.3, -13.2+(rnd()-0.5)*0.15); }
    for(let z=-13.0; z<=13.0; z+=0.8) if(Math.abs(z) > 3.4) placeRock(-13.2+(rnd()-0.5)*0.15, z+(rnd()-0.5)*0.3);
  }
  // =====================================================================
  // 11. SECOND DETAIL PASS
  // =====================================================================
  // --- precast panels on the fire-control tower too
  WF.forEach((f) => {
    const rows = 4, h = (f.slant-0.2)/rows;
    for(let r=0;r<rows;r++){
      const t = 0.1+h*(r+0.5), [l0,r0] = f.range(h*r+0.15), [l1,r1] = f.range(h*(r+1)+0.05);
      const L = Math.max(l0,l1)+0.08, R = Math.min(r0,r1)-0.08, W = R-L; if(W < 0.5) continue;
      const nc = Math.max(1, Math.round(W/1.5)), pw = W/nc;
      for(let c=0;c<nc;c++){ const s = L+pw*(c+0.5);
        onF(f, s, t, pw-0.1, h-0.1, 0.05, panelMats[Math.floor(rnd()*panelMats.length)], TW, 0.02, 0.02);
        for(const ds of [-pw*0.28, pw*0.28]) onFg(f, s+ds, t+h*0.25, 0.035, coneG, concD, TW);
      }
    }
  });
  for(const i of [0,2,4,6]){ const f = WF[i]; const tb = WH-0.75; const [l,r] = f.range(tb+0.25); onF(f, (l+r)/2, tb, (r-l)-0.3, 0.45, 0.1, team, TW); }
  // tower observation slits (two levels) on the front and both sides
  for(const i of [0,2,6]) for(const t of [2.6, 4.2]){ const f = WF[i]; if(i===2 && t<3) continue;
    onF(f, f.len/2, t, 1.6, 0.6, 0.12, concL, TW, 0.02, 0.03); onF(f, f.len/2, t, 1.2, 0.3, 0.16, black, TW);
    onF(f, f.len/2, t+0.36, 1.8, 0.12, 0.4, concL, TW, 0.02, 0.03); }

  // --- coping segments along the chamfered roof edge
  FC.forEach(f => { const n = Math.max(1, Math.round(f.len/1.9)), w = f.len/n;
    for(let k=0;k<n;k++){ const s = w*(k+0.5), [l,r] = f.range(f.slant/2); if(s < l+0.1 || s > r-0.1) continue;
      onF(f, s, f.slant/2, Math.min(w-0.1, (r-l)-0.2), f.slant-0.12, 0.05, concL, undefined, 0.02, 0.02); } });

  // --- sandbag revetment round the missile launcher (open toward the gun)
  for(let c=0;c<2;c++){ const n = 24; for(let k=0;k<n;k++){ const a = (k+(c%2)*0.5)/n*PI*2;
    if(Math.cos(a) > 0.82) continue;
    bag(Math.cos(a)*2.3, 0.12+c*0.23, Math.sin(a)*2.3, -a+PI/2, LN); } }
  for(let k=0;k<16;k++){ const a=k/16*PI*2; add(cyl(0.05,0.05,0.06,6), steel, Math.cos(a)*1.02, 0.72, Math.sin(a)*1.02, CW); }

  // --- vertical service pipes with clamps and junction boxes on the side walls
  const pipeRun = (f, s) => {
    const L = f.slant+0.25;
    onFg(f, s, L/2-0.05, 0.15, cyl(0.075,0.075,L,8), steel);
    for(let t=0.5; t<f.slant; t+=0.75) onF(f, s, t, 0.26, 0.08, 0.22, armorD);
    onF(f, s, 0.85, 0.55, 0.7, 0.26, armorD); onF(f, s, 0.85, 0.4, 0.5, 0.3, armor);
    onFg(f, s+0.12, 0.85, 0.31, discG(0.04), mats.red);
  };
  pipeRun(F[2], 6.2); pipeRun(F[2], 12.2); pipeRun(F[6], 6.2); pipeRun(F[6], 12.2);

  // --- concrete ribs round the barbette
  for(let k=0;k<36;k++){ const a = k/36*PI*2, c = Math.cos(a), s = Math.sin(a);
    beam(V3(5.3*c, 0.02, 5.3*s), V3(5.0*c, 0.68, 5.0*s), 0.14, concD, barb); }

  // --- turret base weld seam and nose armour bolts
  TF.forEach((f, fi) => { const [l,r] = f.range(0.3); onF(f, (l+r)/2, 0.3, (r-l)-0.3, 0.1, 0.04, armorD, TR); });
  { const f = TF[7]; for(let k=0;k<5;k++) for(const dt of [0.35, 2.9]) onFg(f, 0.4+k*(f.len-0.8)/4, dt, 0.04, boltG, armorD, TR); }

  // --- visor support brackets over the observation slit

  // --- ammunition loading hatches on the roof by each hoist
  for(const sz of [-1,1]){
    const x = 3.4, z = sz*7.6;
    add(box(1.7,0.16,1.3,0.04), concL, x, YR+0.08, z);
    for(const dx of [-0.41,0.41]) add(box(0.78,0.1,1.16,0.03), armorD, x+dx, YR+0.21, z);
    for(const dz of [-0.4,0.4]) add(box(0.14,0.12,0.18,0.02), steel, x-0.86, YR+0.22, z+dz);
    for(const dx of [-0.41,0.41]) add(box(0.3,0.06,0.06,0.01), steel, x+dx, YR+0.29, z);
  }

  // --- stencil plates and warning signs
  const white = M(0xe6e2d6);
  add(box(0.06,0.5,0.8,0.01), white, -11.73, 3.0, -3.25);
  for(const {H, f} of HOIST) onF(f, f.len/2-0.9, 1.9, 0.5, 0.3, 0.12, white, H);

  // --- whip antennas on the rear roof corners
  for(const [x,z] of [[-8.6,-8.4],[-8.6,8.2]]){ add(box(0.5,0.2,0.5,0.03), armorD, x, YR+0.1, z); add(cyl(0.08,0.1,0.3,8), steel, x, YR+0.35, z); rod(V3(x,YR+0.45,z), V3(x,YR+4.4,z), 0.025, dark, undefined, 5); }

  // --- extra bolts on hoist plinths
  for(const {H} of HOIST) for(const x of [-1.4,-0.5,0.5,1.4]) for(const z of [-1.15,1.15]) add(cyl(0.05,0.05,0.06,6), steel, x, 0.19, z, H);
  // =====================================================================
  // 12. THIRD DETAIL PASS
  // =====================================================================
  // --- steel corner guards on every casemate arris, with brackets
  for(let i=0;i<CB.length;i++){
    const a = V3(CB[i][0], Y0, CB[i][1]), b = V3(CT[i][0], Y1, CT[i][1]);
    beam(a, b, 0.24, armorD);
    for(let k=1;k<=10;k++){ const p = a.clone().lerp(b, k/11); add(box(0.34,0.1,0.34,0.02), steel, p.x, p.y, p.z); }
  }
  // --- weep holes along the foot of every wall
  F.forEach(f => { const [l,r] = f.range(0.5); const n = Math.max(1, Math.round((r-l-0.6)/1.25));
    for(let k=0;k<=n;k++){ const s = l+0.3+(r-l-0.6)*k/n; if(f === F[4] && Math.abs(s-f.len/2) < 4.3) continue; onFg(f, s, 0.52, 0.04, discG(0.08), black); } });
  // --- louvred vents on the chamfered corners
  for(const fi of [1,3,5,7]){ vent(F[fi], F[fi].len/2, 6.2); vent(F[fi], F[fi].len/2, 4.6); }
  // --- climbing rungs and cable on the radar mast
  for(let k=0;k<15;k++){ const q = (k+0.5)/15, y = MB+0.3+(MT-MB-0.5)*q, rr = r0+(r1-r0)*(y-MB)/(MT-MB);
    add(box(0.05,0.05,rr*2,0.01), steel, MX-rr-0.02, y, 0, TW); }
  rod(V3(MX+0.05, MB+0.2, 0.05), V3(MX+0.05, MT, 0.05), 0.03, black, TW, 5);
  // --- roof gutter grilles inside the edge (sides and rear)
  {
    const RG = offsetPoly(RF, 0.75);
    for(const i of [2,4,6]){
      const a = RG[i], b = RG[(i+1)%RG.length], L = Math.hypot(b[0]-a[0], b[1]-a[1]), n = Math.round(L/1.7), yaw = -Math.atan2(b[1]-a[1], b[0]-a[0]);
      for(let k=0;k<n;k++){ const q=(k+0.5)/n; const x=a[0]+(b[0]-a[0])*q, z=a[1]+(b[1]-a[1])*q;
        if(Math.hypot(x+6.6, z-5.2) < 2.6 || Math.hypot(x+6.6, z+5.4) < 2.7) continue;
        add(box(1.5,0.05,0.3,0.01), black, x, YR+0.02, z).rotation.y = yaw; }
    }
  }
  // --- turret roof edge bolts
  for(let i=0;i<TT2.length;i++){ const a = TT2[i], b = TT2[(i+1)%TT2.length], L = Math.hypot(b[0]-a[0], b[1]-a[1]), n = Math.max(1, Math.round(L/0.9));
    for(let k=0;k<n;k++){ const q=(k+0.5)/n; const x=a[0]+(b[0]-a[0])*q, z=a[1]+(b[1]-a[1])*q; const cx = x*0.94, cz = z*0.94;
      add(cyl(0.05,0.05,0.06,6), steel, cx+(0.06), TTOP+0.02, cz, TR); } }
  // --- launcher: top stiffeners and trunnion bolts
  for(const x of [-1.25,0,1.25]) add(box(0.5,0.08,2.4,0.02), armorL, x, 0.79, 0, LBOX);
  for(const sz of [-1,1]) for(let k=0;k<6;k++){ const a=k/6*PI*2; add(cyl(0.05,0.05,0.06,6).rotateX(PI/2), steel, Math.cos(a)*0.22, 2.4+Math.sin(a)*0.22, sz*1.62, LN); }
  // --- sandbags along the ledge above the rear portal
  bagLine(-10.65, -3.3, -10.65, 3.3, 2, undefined, Y0+7.3);
  // --- railing on the front chamfered corners too
  {
    const RG = offsetPoly(RF, 0.3);
    for(const i of [1,7]){
      const a = RG[i], b = RG[(i+1)%RG.length], n = 2;
      for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n, z=a[1]+(b[1]-a[1])*k/n;
        add(cyl(0.04,0.04,1.1,6), steel, x, YR+0.55, z); add(box(0.16,0.04,0.16,0.01), steel, x, YR+0.02, z); }
      for(const y of [0.55, 1.08]) rod(V3(a[0],YR+y,a[1]), V3(b[0],YR+y,b[1]), 0.035, steel);
      rod(V3(a[0],YR+0.1,a[1]), V3(b[0],YR+0.1,b[1]), 0.05, yellow, undefined, 4);
    }
  }
  // --- climbing steps on the turret rear face
  { const f = TF[3]; for(let k=0;k<5;k++){ const t = 0.45+k*0.6; const s = f.len/2-2.4;
      const a = fpos(f, s-0.25, t, 0.18), b = fpos(f, s+0.25, t, 0.18); rod(a, b, 0.03, steel, TR, 6);
      for(const ds of [-0.25,0.25]) onF(f, s+ds, t, 0.05, 0.05, 0.22, steel, TR, 0.02); } }
  // --- director cabin roof: guard rail and aerials
  { const e = 1.7, yb = WH+1.7;
    const cs = [[e,e],[e,-e],[-e,-e],[-e,e]];
    for(const [x,z] of cs){ add(cyl(0.035,0.035,0.85,6), steel, x, yb+0.42, z, TW); }
    for(let i=0;i<4;i++){ const [x0,z0]=cs[i], [x1,z1]=cs[(i+1)%4]; if(i===2) continue;
      rod(V3(x0,yb+0.82,z0), V3(x1,yb+0.82,z1), 0.03, steel, TW, 6);
      const xm=(x0+x1)/2, zm=(z0+z1)/2; add(cyl(0.035,0.035,0.85,6), steel, xm, yb+0.42, zm, TW); }
    for(const [x,z] of [[1.45,-1.45],[1.45,1.45]]){ add(cyl(0.09,0.11,0.2,8), steel, x, yb+0.1, z, TW); rod(V3(x,yb+0.2,z), V3(x,yb+2.6,z), 0.022, dark, TW, 5); }
  }
  // --- portal door frame bolts
  for(let k=0;k<8;k++){ const y = 1.25+k*0.5; for(const sz of [-1,1]) add(cyl(0.05,0.05,0.06,6).rotateZ(PI/2), steel, -11.74, y, sz*2.95); }
  for(let k=0;k<9;k++) add(cyl(0.05,0.05,0.06,6).rotateZ(PI/2), steel, -11.74, 4.85+0.15, -2.4+k*0.6).position.x = -12.02;
  // --- final touches: barrel straps, embrasure shutter hinges, CIWS band, launcher cable, roof lifting anchors
  for(const x of [2.2, 4.0, 5.3, 7.4]) add(xcyl(0.4,0.4,0.06,14), armorD, x, 0, 0, GUN);
  for(const s of [3.2, 7.4, 12.6, 16.8]) for(const ds of [-0.4,0.4]) onF(F[0], s+ds, 2.16, 0.16, 0.12, 0.34, steel);
  add(cyl(1.24,1.24,0.18,18), team, 0, 0.52, 0, CW);
  for(const [x,z] of [[-7.0,-9.9],[-1.5,-9.9],[4.0,-9.9],[-7.0,9.9],[-1.5,9.9],[1.5,9.9],[-8.7,-6.0],[-8.7,6.0],[9.1,-6.0],[9.1,6.0]]){
    add(box(0.3,0.06,0.3,0.01), steel, x, YR+0.03, z); }
}});
