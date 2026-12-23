// Runway (game id `runway`), 3 × 3 tiles. Replaces B-050. Ground surface: no construction or destroyed art.
// A complete short emergency landing and refuelling strip: an 18 m concrete runway in jointed slabs on asphalt
// shoulders, yellow-chevron blast pads at both ends, threshold bars, runway numbers, aiming point, touchdown zone and
// centre line markings, edge lights every 5 m, green / red threshold light bars, a PAPI unit, and on the sunlit +X side a compact
// fuel point (skid tank, dispenser and hose reel on a concrete pad) and a windsock as the one tall feature.
// Team colour: thin bands on the skid tank and the dispenser, and the windsock's stripes.
// Orientation: `runway` runs along Z (numbers 18 at the -Z end, 36 at the +Z end); `runway-x` runs along X with its
// own numbers (09 at the -X end, 27 at the +X end). Footprint 62 m along the runway × 33 m across
// (runway centre line at the across-centre minus 2.6 m), 9.4 m high at the windsock.
{
// ---------- shared dimensions (metres) ----------
const ZR=27.5, ZB=31, XR=9, XS=11;               // runway concrete half length and blast pad end, runway half width, shoulder edge
const Y0=.1, YR=.24, YSH=.2, YBP=.2, YM=.255;    // base, runway top, shoulder top, blast pad top, marking top
const FP={x0:11,x1:17.6,z0:-7,z1:7};             // fuel point pad
const SLAB=[[106,107,106],[112,113,112],[101,102,101],[116,117,116],[108,109,108]], ASP=[[70,72,75],[76,78,81],[66,68,71],[80,82,85]];
const WHITE=[238,238,234], YEL=[226,172,36], CONC=[[170,168,162],[180,178,172],[162,160,155]];
// segment digits on a 3 × 5 m cell: a top, b top right, c bottom right, d bottom, e bottom left, f top left, g middle
const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'};

function runway(H,nums){
  const {bb,mesh,m,at,THREE,GEO,cy,bg,shade,pick,R,J,add,merge}=H, B=[], S=[], P=[], Y=[], L=[], K=[], G=[], T=[], F=[];
  bb(B,-XS,XS,0,Y0,-ZB,ZB,[44,45,47]);
  // concrete slabs 4.5 × 3.44 m, every one its own shade, black joints
  for(let i=0;i<4;i++) for(let j=0;j<16;j++){ const x0=-XR+i*4.5, z0=-ZR+j*55/16; bb(S,x0+.04,x0+4.46,Y0,YR+J(.006),z0+.04,z0+55/16-.04,shade(pick(SLAB),.1)); }
  bb(K,-XR,XR,Y0,YR-.04,-ZR,ZR,[46,47,49]);
  // asphalt shoulders and blast pads, laid in strips
  for(const s of [-1,1]) for(let j=0;j<16;j++){ const z0=-ZR+j*55/16; for(let k=0;k<2;k++){ const xa=s*(XR+k), xb=s*(XR+k+1); bb(S,Math.min(xa,xb)+.02,Math.max(xa,xb)-.02,Y0,YSH,z0+.02+k*.8,Math.min(ZR,z0+55/16+k*.8)-.02,shade(pick(ASP),.08)); if(k) bb(S,Math.min(xa,xb)+.02,Math.max(xa,xb)-.02,Y0,YSH,z0+.02,z0+.78,shade(pick(ASP),.08)); } }
  for(const e of [-1,1]) for(let i=0;i<8;i++) for(let j=0;j<2;j++){ const x0=-XS+i*2.75, za=e*(ZR+j*1.75), zb=e*(ZR+(j+1)*1.75); bb(S,x0+.02,x0+2.73,Y0,YBP,Math.min(za,zb)+.02,Math.max(za,zb)-.02,shade(pick(ASP),.08)); }
  // blast pad chevrons pointing at the runway
  for(const e of [-1,1]) for(const c of [ZR+.45,ZR+1.75]) for(const s of [-1,1]) for(let k=0;k<9;k++){ const x=s*(.55+k*1.1), z=e*(c+Math.abs(x)*.18); if(Math.abs(z)>ZB-.3) continue; Y.push([at(GEO(1.12,.02,.42),x,YBP+.01,z,0,-s*e*.178,0),YEL]); }
  // edge lines, threshold bars, numbers, aiming points, centre line
  for(const s of [-1,1]) bb(P,s*(XR-.75)-.2,s*(XR-.75)+.2,YR,YM,-ZR+.3,ZR-.3,WHITE);
  for(const e of [-1,1]){ const z=v=>e*(ZR-v);                     // v measured from the threshold toward the middle
    for(const s of [-1,1]) for(let k=0;k<4;k++){ const x=s*(1.4+k*1.75); bb(P,x-.55,x+.55,YR,YM,Math.min(z(.8),z(5.2)),Math.max(z(.8),z(5.2)),WHITE); }
    bb(P,-XR+.6,XR-.6,YR,YM,Math.min(z(.25),z(.6)),Math.max(z(.25),z(.6)),WHITE);
    // the number reads from an aircraft landing over this threshold: up = toward the middle, right = -X at the -Z end
    const num=nums[e<0?0:1], ux=e<0?-1:1;
    [...num].forEach((d,i)=>{ const cu=(i?1:-1)*2.1, segs=SEG[d], w=3, h=5, t=.6, v0=7;
      const box=(u0,u1,a,b)=>{ const xa=ux*(cu+u0), xb=ux*(cu+u1); bb(P,Math.min(xa,xb),Math.max(xa,xb),YR,YM,Math.min(z(v0+a),z(v0+b)),Math.max(z(v0+a),z(v0+b)),WHITE); };
      if(segs.includes('a')) box(-w/2,w/2,h-t,h); if(segs.includes('g')) box(-w/2,w/2,h/2-t/2,h/2+t/2); if(segs.includes('d')) box(-w/2,w/2,0,t);
      if(segs.includes('f')) box(-w/2,-w/2+t,h/2,h); if(segs.includes('e')) box(-w/2,-w/2+t,0,h/2); if(segs.includes('b')) box(w/2-t,w/2,h/2,h); if(segs.includes('c')) box(w/2-t,w/2,0,h/2); });
    for(const s of [-1,1]) bb(P,s*4.2-.7,s*4.2+.7,YR,YM,Math.min(z(14.5),z(20.5)),Math.max(z(14.5),z(20.5)),WHITE);
    for(const s of [-1,1]) for(const x of [3.4,5.0]) bb(P,s*x-.3,s*x+.3,YR,YM,Math.min(z(23),z(25.6)),Math.max(z(23),z(25.6)),WHITE);          // touchdown zone pairs
  }
  for(let k=-2;k<=2;k++) bb(P,-.25,.25,YR,YM,k*5.2-1.6,k*5.2+1.6,WHITE);
  // edge lights every 5 m on the shoulder, threshold / end light bars across both ends
  const lens=(x,z,q)=>{ G.push([at(cy(.13,.17,.3,8),x,YSH+.15,z),[70,74,78]]); L.push([at(GEO(.22,.16,.22),x,YSH+.38,z),q]); };
  for(const s of [-1,1]) for(let k=0;k<=11;k++){ const z=-ZR+k*5; lens(s*(XR+.5),z,Math.abs(z)>ZR-10?[255,196,80]:[255,246,224]); }
  for(const e of [-1,1]) for(let k=0;k<12;k++){ const x=-8.25+k*1.5; G.push([at(GEO(.5,.06,.36),x,YBP+.03,e*(ZR+.25)),[60,62,64]]); L.push([at(GEO(.22,.12,.12),x,YBP+.1,e*(ZR+.18)),[80,236,120]],[at(GEO(.22,.12,.12),x,YBP+.1,e*(ZR+.32)),[240,60,40]]); }
  // PAPI: four light boxes on the +X side at the -Z touchdown zone
  for(let k=0;k<4;k++){ const x=XS+1.2+k*1.3, z=-ZR+12; G.push([at(GEO(.9,.6,.7),x,.55,z),[214,216,212]],[at(GEO(.7,.08,.5),x,.25,z),[90,92,94]]); for(const o of [-.25,.25]) G.push([bg([x+o,0,z],[x+o,.3,z],.05,.05,4),[90,92,94]]); L.push([at(GEO(.5,.3,.06),x,.6,z-.36),k<2?[255,246,224]:[240,60,40]]); }
  bb(F,XS+.6,XS+6.4,0,.1,-ZR+11.4,-ZR+12.6,[150,148,142]);
  // taxi / distance signs on the -X side: black faces with yellow blocks, frangible legs
  for(const z of [-10,10]){ const x=-XS-1.4; bb(G,x-.2,x+.2,.55,1.45,z-1.3,z+1.3,[24,24,24]); bb(Y,x+.2,x+.22,.75,1.25,z-.9,z-.2,YEL); bb(Y,x+.2,x+.22,.75,1.25,z+.2,z+.9,YEL); for(const o of [-1,1]) G.push([bg([x,0,z+o],[x,.6,z+o],.05,.05,4),[200,204,206]]); bb(F,x-.4,x+.4,0,.08,z-1.5,z+1.5,[150,148,142]); }
  // ---------- fuel point on the +X side ----------
  { const {x0,x1,z0,z1}=FP; for(let i=0;i<3;i++) for(let j=0;j<6;j++){ const xa=x0+i*(x1-x0)/3, za=z0+j*(z1-z0)/6; bb(F,xa+.03,xa+(x1-x0)/3-.03,0,.16,za+.03,za+(z1-z0)/6-.03,shade(pick(CONC),.08)); }
    bb(F,x0+.6,x1-.4,.16,.42,-5.2,5.2,[156,154,148]); for(const z of [-5.2,5.2]) bb(F,x0+.6,x1-.4,.16,.48,z-.12,z+.12,[176,174,168]);   // bund kerb
    // skid tank: horizontal cylinder in plate rings, saddles, team band, walkway and ladder
    const tx=14.8, ty=1.95, tr=1.3; for(let k=0;k<6;k++){ const z=-4.2+k*1.4; T.push([at(cy(tr,tr,1.36,20),tx,ty,z+.7,Math.PI/2),shade([214,216,212],.06)]); }
    T.push([at(cy(tr-.05,tr-.05,8.5,20),tx,ty,0,Math.PI/2),[60,62,64]]); for(const z of [-4.25,4.25]) T.push([at(new THREE.SphereGeometry(tr,16,8,0,Math.PI*2,0,Math.PI/2).scale(1,.35,1),tx,ty,z,z>0?Math.PI/2:-Math.PI/2),[204,206,202]]);
    for(const z of [-3,0,3]){ bb(G,tx-1.1,tx+1.1,.42,ty-.6,z-.18,z+.18,[96,102,108]); bb(G,tx-1.3,tx+1.3,.42,.56,z-.3,z+.3,[80,84,88]); }
    for(const z of [-2.5,2.5]) G.push([at(cy(tr+.02,tr+.02,.18,20),tx,ty,z,Math.PI/2),[40,40,40]]);
    G.push([at(cy(tr+.04,tr+.04,.12,20),tx,ty,-1.9,Math.PI/2),[40,40,40]]); const TB=[]; TB.push([at(cy(tr+.05,tr+.05,.1,20),tx,ty,-1.9,Math.PI/2),[255,255,255]]); add(merge(TB),m.team);
    bb(G,tx-.5,tx+.5,ty+tr-.05,ty+tr+.05,-3.6,3.6,[120,126,130]); for(const s of [-1,1]) for(let k=0;k<7;k++) G.push([bg([tx+s*.5,ty+tr,-3.5+k*1.17],[tx+s*.5,ty+tr+1.0,-3.5+k*1.17],.03,.03,4),YEL]);
    for(const s of [-1,1]) bb(G,tx+s*.5-.03,tx+s*.5+.03,ty+tr+.95,ty+tr+1.02,-3.5,3.5,YEL);
    for(let k=0;k<9;k++) bb(G,tx+tr+.12,tx+tr+.5,.6+k*.38,.64+k*.38,3.75,3.8,[150,156,160]); for(const o of [3.62,3.93]) bb(G,tx+tr+.12,tx+tr+.16,.42,ty+tr+1.0,o-.02,o+.02,[150,156,160]);
    G.push([bg([tx,ty+tr,1.4],[tx,ty+tr+.8,1.4],.12,.12,8),[90,96,100]],[at(cy(.22,.22,.12,10),tx,ty+tr+.86,1.4),[50,52,54]]);              // vent
    // dispenser cabinet and hose reel facing the runway, pipe from the tank, bollards, extinguisher
    bb(G,x0+.9,x0+2.1,.16,2.1,-1.1,1.1,[206,208,204]); bb(G,x0+.86,x0+.9,1.2,1.9,-.8,.8,[40,44,46]); bb(K,x0+.85,x0+.87,1.3,1.8,-.7,.7,[60,70,74]);
    bb(Y,x0+.86,x0+.9,.4,1.0,-.9,.9,YEL); bb(G,x0+.8,x0+2.2,2.1,2.22,-1.2,1.2,[150,156,160]); const DB=[]; bb(DB,x0+.85,x0+.88,1.98,2.06,-1.05,1.05,[255,255,255]); mesh(DB,m.team);
    G.push([at(cy(.55,.55,.35,16),x0+1.5,1.0,1.4,Math.PI/2),[40,40,40]],[at(cy(.6,.6,.06,16),x0+1.5,1.0,1.6,Math.PI/2),YEL],[at(cy(.6,.6,.06,16),x0+1.5,1.0,1.2,Math.PI/2),YEL]);
    G.push([bg([x0+2.1,.9,0],[tx-1.2,.9,0],.09,.09,6),[150,156,160]],[bg([tx-1.2,.9,0],[tx-1.2,ty-.8,0],.09,.09,6),[150,156,160]]);
    for(const [x,z] of [[x0+.45,-2],[x0+.45,2],[x0+.45,-6],[x0+.45,6]]){ G.push([at(cy(.13,.13,1.0,10),x,.66,z),YEL]); G.push([at(cy(.135,.135,.12,10),x,.9,z),[24,24,24]]); }
    bb(G,x0+2.4,x0+2.9,.16,1.3,4.2,4.7,[190,40,30]); bb(G,x0+2.35,x0+2.95,1.3,1.38,4.15,4.75,[150,156,160]);
  }
  // windsock on the +X side near the +Z threshold: lattice-free tapered mast, ring, team / white sock blowing toward -X
  { const x=13.6, z=18, h=7.6; bb(F,x-.9,x+.9,0,.18,z-.9,z+.9,[166,164,158]); G.push([at(cy(.1,.16,h,10),x,.18+h/2,z),[226,228,226]],[at(cy(.2,.2,.25,10),x,.3,z),[60,62,64]]);
    for(let k=0;k<3;k++) G.push([at(cy(.13,.13,.18,10),x,1.5+k*2.2,z),[60,62,64]]);
    G.push([bg([x,.18+h,z],[x-.35,.18+h,z],.04,.04,4),[60,62,64]]);
    const W=[]; for(let k=0;k<5;k++){ const r0=.62-k*.08, r1=.62-(k+1)*.08, g=cy(r1,r0,.68,14); g.rotateZ(Math.PI/2); const p=[x-.45-k*.68-.34,.18+h-.08-k*.07,z+k*.06]; (k%2?W:T.length?W:W).push([at(g,...p,0,.08,-.1),k%2?[240,240,236]:[255,255,255]]); if(!(k%2)) K.push([at(cy(r1+.004,r0+.004,.02,14).rotateZ(Math.PI/2),...p),[0,0,0]]); }
    const team=W.filter((e,i)=>i%2===0), white=W.filter((e,i)=>i%2===1); add(merge(team),m.team); mesh(white); G.push([at(cy(.64,.64,.06,14).rotateZ(Math.PI/2),x-.42,.18+h-.08,z),[60,62,64]]);
    for(let k=0;k<4;k++){ const a=k*Math.PI/2; G.push([bg([x,0,z],[x+Math.cos(a)*.8,0,z+Math.sin(a)*.8],.04,.04,4),[200,204,206]]); }
  }
  mesh(B); mesh(K); mesh(S); mesh(P); mesh(Y); mesh(F); mesh(G); mesh(T); mesh(L,m.sign);
}
const turn=H=>{ const M=new H.THREE.Matrix4().makeRotationY(H.PI/2); H.root.children.slice().forEach(o=>{ if(o.name!=='terrain') o.applyMatrix4(M); }); };

registerBuilding({ id:'runway', name:'Runway', role:'Emergency landing and refuelling strip, runs along Z · 3 × 3 tiles', dist:100, ty:1, seed:50, build(H){ runway(H,['18','36']); } });
registerBuilding({ id:'runway-x', name:'Runway (along X)', role:'Emergency landing and refuelling strip, runs along X · 3 × 3 tiles', dist:100, ty:1, seed:50, build(H){ runway(H,['09','27']); turn(H); } });
}
