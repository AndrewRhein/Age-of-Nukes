registerVehicle({ id:'wall', name:'Concrete wall', nation:'United States', role:'Basic defensive wall segment', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, M, mats} = K;
  const team = mats.team;

  // ---- tiling spec: runs z = -10..+10 (flush ends), faces +X, footing within x = -2..+2, underside y = 0 ----
  const LEN = 20, NP = 10, PW = LEN / NP;          // ten 2 m precast T-wall panels
  const FOOT = 0.2;                                  // footing strip top
  const B = 0.06;                                    // extrude bevel (kit grows the outline by this much)
  const TOP = 6.2;                                   // finished top of panels
  // stem half-thickness (finished surface) at height y
  const Y0 = 1.05, T0 = 0.42, T1 = 0.26;             // stem foot / top half-thickness (incl. bevel)
  const half = y => T0 + (T1 - T0) * (y - Y0) / (TOP - Y0);
  const LEAN = Math.atan((T0 - T1) / (TOP - Y0));    // face lean from vertical

  const conc  = [paint(0xaba69b), paint(0xa39e93), paint(0xb1ab9f)];
  const footM = paint(0x8e8a81);
  const stain = paint(0x8c877d);
  const seal  = M(0x3a3936);
  const white = M(0xe9e5da, {roughness:0.8});
  const steel = mats.steel, dark = mats.dark;
  const galv  = M(0x7d8184, {roughness:0.55, metalness:0.2});

  // put a part flat on a stem face. side = +1 (front, +X) or -1 (rear). d = part thickness normal to face.
  function onFace(geo, mat, side, y, z, d, out=0){
    const m = add(geo, mat, side * (half(y) + d/2 - 0.004 + out), y, z);
    m.rotation.z = side * LEAN;
    return m;
  }

  // ---------- footing strip: 5 cast slabs, 4 m each, flush with the segment ends ----------
  for(let s=0;s<5;s++) add(box(3.8, FOOT, 4.0, 0.03), footM, 0, FOOT/2, -8 + s*4).name = 'footing';

  // ---------- T-wall panels ----------
  // inverted-T profile in (x, y); the kit's bevel grows it by B, so the outline is drawn B inside the finished size
  const prof = [
    [-1.55+B, FOOT-0.05], [1.55-B, FOOT-0.05], [1.55-B, 0.66-B], [1.32, 0.74-B],
    [T0-B, Y0], [T1-B, TOP-B], [-(T1-B), TOP-B], [-(T0-B), Y0], [-1.32, 0.74-B], [-(1.55-B), 0.66-B]
  ];
  const zc = i => -LEN/2 + PW/2 + i*PW;
  for(let i=0;i<NP;i++){
    const p = extrude(prof, PW, conc[i%3], zc(i), undefined, B);
    p.name = 'panel';
  }

  // ---------- team-colour stencil band, both faces, one painted block per panel ----------
  for(let i=0;i<NP;i++) for(const sd of [1,-1]){
    onFace(box(0.03, 1.0, PW-0.26, 0.01), team, sd, 3.9, zc(i), 0.03).name = 'teamband';
  }
  // deterministic jitter
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- white stencil panel numbers on the team band ("T-01" ... "T-10"), both faces ----------
  const SEG = { a:[0, 1, 'h'], b:[1, 0.5, 'v'], c:[1, -0.5, 'v'], d:[0, -1, 'h'], e:[-1, -0.5, 'v'], f:[-1, 0.5, 'v'], g:[0, 0, 'h'] };
  const DIG = ['abcdef','1','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
  const CW = 0.12, CH = 0.2, ST = 0.06;            // half width / half height of a glyph, stroke
  function glyph(ch, sd, y, z, dir){
    const parts = [];
    if(ch === 'T'){ parts.push([0, 1, 'h'], [0, 0, 'V']); }
    else if(ch === '-'){ parts.push(SEG.g); }
    else if(ch === '1'){ parts.push([0.2, 0, 'V'], [-0.25, 0.8, 's']); }
    else DIG[+ch].split('').forEach(k => parts.push(SEG[k]));
    for(const [u, v, o] of parts){
      const geo = o === 'h' ? box(0.012, ST, CW*2 + ST, 0.004)
                : o === 'v' ? box(0.012, CH + ST, ST, 0.004)
                : o === 's' ? box(0.012, ST, CW*0.9, 0.004)
                :             box(0.012, CH*2 + ST, ST, 0.004);
      onFace(geo, white, sd, y + v*CH, z + dir*u*CW, 0.012, 0.026).name = 'stencil';
    }
  }
  for(let i=0;i<NP;i++) for(const sd of [1,-1]){
    const txt = 'T-' + String(i+1).padStart(2,'0');
    const dir = -sd;                                   // reading direction along z, seen from that face
    txt.split('').forEach((ch, k) => glyph(ch, sd, 3.9, zc(i) + dir*(k - 1.5)*0.37, dir));
  }

  // ---------- per-panel casting details ----------
  for(let i=0;i<NP;i++){
    const z = zc(i);
    for(const sd of [1,-1]){
      // form-tie holes (dark plugs), 2 columns x 3 rows
      for(const dz of [-0.55, 0.55]) for(const y of [1.9, 2.9, 5.0]){
        const h = onFace(cyl(0.05, 0.05, 0.02, 8), dark, sd, y, z + dz, 0.02);
        h.rotation.z = sd*LEAN + Math.PI/2; h.name = 'tiehole';
      }
      // drainage slots through the base flange
      for(const dz of [-0.45, 0.45]) add(box(0.03, 0.2, 0.42, 0.006), dark, sd*(1.55 + 0.004), FOOT + 0.1, z + dz).name = 'drain';
      // mortar bed along the flange toe
      add(box(0.07, 0.05, PW - 0.12, 0.01), seal, sd*1.565, FOOT + 0.025, z).name = 'mortar';
      // anchor bolts + washers in the footing strip, just outside the flange
      for(const dz of [-0.5, 0.5]){
        add(cyl(0.075, 0.075, 0.015, 8), galv, sd*1.72, FOOT + 0.0075, z + dz).name = 'washer';
        add(cyl(0.045, 0.045, 0.07, 6), steel, sd*1.72, FOOT + 0.045, z + dz).name = 'bolt';
      }
      // weather streaks running down from the cap
      const n = 1 + (rnd() < 0.5 ? 1 : 0);
      for(let k=0;k<n;k++){
        const L = 0.9 + rnd()*1.6, dz = (rnd() - 0.5) * 1.5;
        onFace(box(0.012, L, 0.08 + rnd()*0.08, 0.004), stain, sd, TOP - 0.06 - L/2, z + dz, 0.012).name = 'streak';
      }
    }
    // lifting hole through the stem near the top
    const lh = add(cyl(0.075, 0.075, half(5.65)*2 + 0.02, 10), dark, 0, 5.65, z); lh.rotation.z = Math.PI/2; lh.name = 'lifthole';
    // rebar lifting loops on the cap, each with a cast-in plate
    for(const dz of [-0.6, 0.6]){
      add(box(0.26, 0.02, 0.26, 0.005), steel, 0, TOP + 0.01, z + dz).name = 'loopplate';
      const lp = add(new THREE.TorusGeometry(0.11, 0.024, 5, 8, Math.PI), steel, 0, TOP + 0.015, z + dz);
      lp.rotation.y = Math.PI/2; lp.name = 'liftloop';
    }
  }

  // ---------- vertical joints: sealant strip in each V-groove, steel clamp across the cap ----------
  for(let k=1;k<NP;k++){
    const z = -LEN/2 + k*PW;
    for(const sd of [1,-1]){
      const j = add(box(0.03, TOP - 1.25, 0.05, 0.005), seal, sd*(half(3.6) - 0.02), 3.6, z); j.rotation.z = sd*LEAN; j.name = 'joint';
      const jf = add(box(0.03, 0.36, 0.05, 0.005), seal, sd*1.535, FOOT + 0.25, z); jf.name = 'joint';
    }
    add(box(0.34, 0.03, 0.34, 0.008), galv, 0, TOP + 0.015, z).name = 'clamp';
    for(const dz of [-0.1, 0.1]) add(cyl(0.035, 0.035, 0.05, 6), steel, 0, TOP + 0.045, z + dz).name = 'clampbolt';
  }

  // half-width sealant at both ends, so a neighbouring segment completes the joint
  for(const ez of [-1, 1]) for(const sd of [1,-1]){
    const j = add(box(0.03, TOP - 1.25, 0.025, 0.004), seal, sd*(half(3.6) - 0.02), 3.6, ez*(LEN/2 - 0.0125)); j.rotation.z = sd*LEAN; j.name = 'joint';
    add(box(0.03, 0.36, 0.025, 0.004), seal, sd*1.535, FOOT + 0.25, ez*(LEN/2 - 0.0125)).name = 'joint';
  }

  // ---------- concertina razor wire on Y-brackets ----------
  const RR = 0.42, TILT = 0.32, CY = TOP + 0.36 + RR*Math.cos(TILT);
  for(let i=0;i<NP;i++){
    const z = zc(i);
    add(box(0.36, 0.03, 0.2, 0.008), galv, 0, TOP + 0.015, z).name = 'bracketbase';
    add(box(0.06, 0.32, 0.06, 0.01), galv, 0, TOP + 0.19, z).name = 'bracketpost';
    add(box(0.34, 0.04, 0.08, 0.01), galv, 0, TOP + 0.35, z).name = 'saddle';
    for(const sx of [1,-1]){
      const arm = add(box(0.05, 0.36, 0.05, 0.01), galv, sx*0.27, TOP + 0.5, z);
      arm.rotation.z = -sx*0.5; arm.name = 'bracketarm';
    }
  }
  const NR = 98;
  for(let r=0;r<NR;r++){
    const z = -9.7 + r * (19.4 / (NR - 1));
    const g = group(0, CY, z); g.rotation.x = (r % 2 ? 1 : -1) * TILT;
    add(new THREE.TorusGeometry(RR, 0.03, 4, 14), galv, 0, 0, 0, g).name = 'coil';
    for(let b=0;b<3;b++){
      const th = (b / 3) * Math.PI*2 + (r % 3) * 0.7 + 0.4;
      const barb = add(box(0.11, 0.03, 0.05, 0.006), galv, RR*Math.cos(th), RR*Math.sin(th), 0, g);
      barb.rotation.z = th + Math.PI/2; barb.name = 'barb';
    }
  }
  for(const [x, y] of [[RR, CY], [-RR, CY], [0, CY - RR*Math.cos(TILT)]]){
    const w = add(cyl(0.026, 0.026, 19.9, 5), galv, x, y, 0); w.rotation.x = Math.PI/2; w.name = 'linewire';
  }

  // ---------- floodlights on brackets ----------
  function flood(sd, z){
    const ym = 5.45;
    onFace(box(0.05, 0.6, 0.32, 0.01), galv, sd, ym, z, 0.05).name = 'lampplate';
    const hx = half(ym);
    add(box(0.75, 0.09, 0.09, 0.015), galv, sd*(hx + 0.37), ym + 0.2, z).name = 'lamparm';
    const br = add(box(0.06, 0.55, 0.06, 0.01), galv, sd*(hx + 0.2), ym - 0.02, z); br.rotation.z = sd*0.75; br.name = 'lampbrace';
    // yoke
    for(const dz of [-0.23, 0.23]) add(box(0.06, 0.3, 0.035, 0.008), galv, sd*(hx + 0.7), ym + 0.06, z + dz).name = 'yoke';
    add(box(0.08, 0.04, 0.5, 0.008), galv, sd*(hx + 0.7), ym + 0.23, z).name = 'yoke';
    // lamp head, aimed down and out
    const g = group(sd*(hx + 0.7), ym - 0.04, z); g.rotation.z = -sd*0.5;
    add(box(0.26, 0.34, 0.42, 0.03), dark, 0, 0, 0, g).name = 'lamphead';
    add(box(0.03, 0.27, 0.35, 0.006), mats.lamp, sd*0.135, 0, 0, g).name = 'lens';
    add(box(0.16, 0.025, 0.46, 0.006), dark, sd*0.1, 0.18, 0, g).name = 'visor';
    for(const fz of [-0.12, 0, 0.12]) add(box(0.05, 0.28, 0.025, 0.005), dark, -sd*0.15, 0, fz, g).name = 'fin';
    // conduit down the wall face to a junction box
    const cz = z + 0.12;
    onFace(cyl(0.028, 0.028, 2.75, 6), galv, sd, 3.95, cz, 0.056, 0.03).name = 'conduit';
    onFace(box(0.09, 0.34, 0.26, 0.015), galv, sd, 2.45, cz, 0.09, 0.0).name = 'junction';
    for(const y of [3.2, 4.6]) onFace(box(0.03, 0.06, 0.12, 0.005), steel, sd, y, cz, 0.03, 0.056).name = 'strap';
  }
  for(const i of [1, 4, 8]) flood(1, zc(i) + 0.35);
  for(const i of [2, 6]) flood(-1, zc(i) + 0.35);
}});
