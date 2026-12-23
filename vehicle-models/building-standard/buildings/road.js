// Road (game id `road`), 1 × 1 tile. Replaces B-048. Ground surface: no construction or destroyed art.
// One straight 10 m piece of a modern two-lane street: asphalt laid in paving strips, broken yellow centre line with
// amber road studs, solid white edge lines, precast concrete gutter and kerb units, a narrow slab footway each side.
// Team colour: the road-facing face of every other kerb unit is painted in the team colour (thin, segmented).
// Tiling: `road` runs along Z from z = -5 to +5, `road-x` is the same piece turned to run along X. The ends are flat
// cuts, and every repeating part (asphalt strips, dashes, studs, kerb units, slabs) repeats on a spacing that divides
// 10 m, with shades chosen by position, so identical tiles join without a seam. Footprint 10 × 10 m, 0.37 m high.
{
// ---------- shared dimensions (metres) ----------
const HL=5, U=1.25;                                     // half the tile, unit length of every repeating part (8 per tile)
const YB=.12, YA=.22, YG=.205, YC=.37, YW=.35;          // base slab, asphalt top, gutter top, kerb top, footway top
const XA=3.4, XG=3.85, XC=4.1, XW=5;                    // asphalt edge, gutter back, kerb back, footway edge (each side)
const ASP=[[66,68,71],[72,74,77],[62,64,67],[76,78,81],[69,71,73]];
const GUT=[[168,166,160],[176,174,168],[160,158,152]], KERB=[[186,184,178],[194,192,186],[178,176,170]], WALK=[[172,170,164],[182,180,174],[164,162,157],[188,186,180]];
const WHITE=[236,236,230], YELLOW=[226,174,38];

// deterministic shade: the same strip and unit index always gets the same colour, so pieces cut at a tile end match
const hash=(a,b)=>{ let h=(a*374761393+b*668265263)|0; h=(h^(h>>>13))*1274126177|0; return ((h^(h>>>16))>>>0)/4294967296; };
const tone=(L,a,b,v=.07)=>{ const q=L[Math.floor(hash(a,b+91)*L.length)], k=1-v/2+hash(a+17,b)*v; return q.map(c=>Math.min(255,c*k)); };
// lay pieces of length U along z, starting at offset o, clipped to the tile; gap only on real joints, never at z = ±HL
const run2=(o,f)=>{ for(let k=-1;k<5;k++){ const a=-HL+o+k*2.5, b=a+2.5, a1=Math.max(-HL,a), b1=Math.min(HL,b); if(b1-a1<.02) continue; f(a1,b1,((k%4)+4)%4,a1===a,b1===b); } };
const run=(o,f)=>{ for(let k=-1;k<9;k++){ const a=-HL+o+k*U, b=a+U, a1=Math.max(-HL,a), b1=Math.min(HL,b); if(b1-a1<.02) continue; f(a1,b1,((k%8)+8)%8,a1===a,b1===b); } };

function road(H){
  const {bb,mesh,m,at,THREE,GEO,cy}=H, B=[], A=[], P=[], T=[], S=[], I=[];
  // base course under everything (only shows through the joints)
  bb(B,-XW,XW,0,YB,-HL,HL,[40,41,43]); bb(B,-XA,XA,YB,YA-.03,-HL,HL,[50,52,54]);
  // asphalt: each lane laid as four paving strips, cut into 2.5 m units staggered between strips, the wheel paths a shade darker
  for(let s=0;s<8;s++){ const x0=-XA+s*.85+(s===4?.02:.006), x1=-XA+(s+1)*.85-(s===3?.02:.006), wear=s%4===1||s%4===2?.94:1;
    run2([0,1.3,.55,1.85,.95,2.2,.3,1.6][s],(a,b,k,ja,jb)=>bb(A,x0,x1,YB,YA+(hash(s,k)-.5)*.008,a+(ja?.008:0),b-(jb?.008:0),tone(ASP,s,k,.06).map(c=>c*wear))); }
  // markings: solid white edge lines, broken yellow centre line (3 m dash, 2 m gap), amber studs in the gaps
  for(const s of [-1,1]) bb(P,s>0?XA-.42:-XA+.24,s>0?XA-.24:-XA+.42,YA,YA+.022,-HL,HL,WHITE);
  for(const z0 of [-4.5,.5]) bb(P,-.08,.08,YA,YA+.022,z0,z0+3,YELLOW);
  for(const z of [-.5,4.5]){ bb(P,-.09,.09,YA,YA+.05,z-.07,z+.07,[214,210,198]); bb(P,-.06,.06,YA+.01,YA+.06,z-.08,z+.08,[240,170,40]); }
  for(const s of [-1,1]) for(const z of [-3.75,1.25]) bb(P,s*(XA-.62)-.07,s*(XA-.62)+.07,YA,YA+.045,z-.07,z+.07,[226,224,216]);
  // precast gutter units, kerb units (road face painted team / white in turn), footway slabs
  for(const s of [-1,1]){ const X=(a,b)=>s>0?[a,b]:[-b,-a];
    run(0,(a,b,k,ja,jb)=>{ const [g0,g1]=X(XA,XG); bb(S,g0,g1,YB,YG,a+(ja?.025:0),b-(jb?.025:0),tone(GUT,s+5,k)); });
    run(.625,(a,b,k,ja,jb)=>{ const [c0,c1]=X(XG,XC), [f0,f1]=X(XG-.015,XG); const a1=a+(ja?.03:0), b1=b-(jb?.03:0);
      bb(S,c0,c1,YB,YC,a1,b1,tone(KERB,s+9,k,.05)); bb(S,c0,c1,YC-.04,YC,a1,b1,[212,210,204]);                            // arris along the top
      if(k%2) bb(T,f0,f1,YG+.02,YC-.05,a1+.04,b1-.04,[255,255,255]); else bb(S,f0,f1,YG+.02,YC-.05,a1+.04,b1-.04,[228,228,222]); });
    run(.3,(a,b,k,ja,jb)=>{ const [w0,w1]=X(XC,XW); bb(S,w0,w1,YB,YW+(hash(s+20,k)-.5)*.01,a+(ja?.025:0),b-(jb?.025:0),tone(WALK,s+13,k,.08)); });
  }
  // storm drain: grate in the +X gutter, inlet in the kerb; manhole cover in the -X lane
  { const z=1.875, x=(XA+XG)/2; bb(I,XA+.04,XG-.04,YG-.02,YG+.005,z-.5,z+.5,[22,22,22]); for(let i=0;i<7;i++) bb(I,XA+.07+i*.05,XA+.1+i*.05,YG,YG+.02,z-.46,z+.46,[70,72,72]);
    bb(I,XA+.04,XG-.04,YG,YG+.025,z-.52,z-.46,[70,72,72]); bb(I,XA+.04,XG-.04,YG,YG+.025,z+.46,z+.52,[70,72,72]); bb(I,XG-.02,XG+.02,YG+.005,YG+.1,z-.45,z+.45,[18,18,18]); }
  mesh(B); mesh(A); mesh(P); mesh(S); mesh(I); mesh(T,m.team);
  H.add(cy(.42,.42,.03,20),m.dark,-1.7,YA+.008,-2.5); { const L=[]; for(let i=-2;i<=2;i++) bb(L,-1.7+i*.14-.03,-1.7+i*.14+.03,YA+.015,YA+.035,-2.5-.3,-2.5+.3,[86,92,96]); mesh(L); }
}
const turn=H=>{ const M=new H.THREE.Matrix4().makeRotationY(H.PI/2); H.root.children.slice().forEach(o=>{ if(o.name!=='terrain') o.applyMatrix4(M); }); };

registerBuilding({ id:'road', name:'Road', role:'Speeds up ground movement, runs along Z · 1 × 1 tile', dist:26, ty:.2, seed:48, build(H){ road(H); } });
registerBuilding({ id:'road-x', name:'Road (along X)', role:'Speeds up ground movement, runs along X · 1 × 1 tile', dist:26, ty:.2, seed:48, build(H){ road(H); turn(H); } });
}
