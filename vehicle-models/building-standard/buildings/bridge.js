// Bridge (game id `bridge`), 1 × 1 tile. Replaces B-049. Ground surface: no construction or destroyed art.
// One 10 m bay of a modern low river viaduct: the same two-lane carriageway as the road (asphalt strips, broken yellow
// centre line, white edge lines, studs) on a concrete deck slab, carried by four painted steel plate girders with
// stiffeners and cross frames. Under the middle of the bay stands a wall pier with pointed cutwaters (facing the
// water flowing across the bridge), a pier cap, bearings, a drain pipe and a pile cap. Concrete safety barriers with
// a steel rail run along both edges; a thin segmented team band runs along each barrier's outer face.
// Tiling: `bridge` runs along Z from z = -5 to +5, `bridge-x` is the same bay turned to run along X. Everything that
// repeats (girders, rails, barrier joints every 2.5 m, posts, stiffeners, markings) divides 10 m, so bays join without
// a seam and the piers land every 10 m. Footprint 10 m along the road × 9 m wide; road surface at y = 3.0, rail top 4.35.
{
// ---------- shared dimensions (metres) ----------
const HL=5, YD=3.6, YS=3.25, YGT=2.1, YBR=1.95, YPC=1.25;   // half bay, road surface, slab soffit, girder bottom, bearing seat, pier cap bottom
const XA=3.4, XE=3.7, XO=4.5;                              // asphalt edge, barrier inner foot, outer face of barrier and fascia
const GX=[-3.3,-1.1,1.1,3.3];                              // girder lines
const ASP=[[66,68,71],[72,74,77],[62,64,67],[76,78,81],[69,71,73]], CONC=[[176,174,168],[186,184,178],[166,164,158],[192,190,184]];
const GIRD=[[128,138,146],[136,146,154],[122,132,140]], WHITE=[236,236,230], YELLOW=[226,174,38], RAIL=[[176,184,188],[168,176,180]];
const hash=(a,b)=>{ let h=(a*374761393+b*668265263)|0; h=(h^(h>>>13))*1274126177|0; return ((h^(h>>>16))>>>0)/4294967296; };
const tone=(L,a,b,v=.07)=>{ const q=L[Math.floor(hash(a,b+91)*L.length)], k=1-v/2+hash(a+17,b)*v; return q.map(c=>Math.min(255,c*k)); };
// units of length u along z from offset o, clipped to the bay, joint gap only on real joints
const run=(u,o,f)=>{ const n=Math.round(10/u); for(let k=-1;k<=n;k++){ const a=-HL+o+k*u, b=a+u, a1=Math.max(-HL,a), b1=Math.min(HL,b); if(b1-a1<.02) continue; f(a1,b1,((k%n)+n)%n,a1===a,b1===b); } };

function bridge(H){
  const {bb,mesh,m,at,THREE,GEO,cy,bg}=H, D=[], A=[], P=[], C=[], G=[], S=[], T=[], K=[];
  // deck slab and the asphalt laid on it in the same strips as the road
  bb(D,-XO+.2,XO-.2,YS,YD-.1,-HL,HL,[150,148,142]); bb(K,-XA,XA,YD-.1,YD-.03,-HL,HL,[50,52,54]);
  for(let s=0;s<8;s++){ const x0=-XA+s*.85+(s===4?.02:.006), x1=-XA+(s+1)*.85-(s===3?.02:.006), wear=s%4===1||s%4===2?.94:1;
    run(2.5,[0,1.3,.55,1.85,.95,2.2,.3,1.6][s],(a,b,k,ja,jb)=>bb(A,x0,x1,YD-.1,YD+(hash(s,k)-.5)*.008,a+(ja?.008:0),b-(jb?.008:0),tone(ASP,s,k,.06).map(c=>c*wear))); }
  for(const s of [-1,1]) bb(P,s>0?XA-.42:-XA+.24,s>0?XA-.24:-XA+.42,YD,YD+.022,-HL,HL,WHITE);
  for(const z0 of [-4.5,.5]) bb(P,-.08,.08,YD,YD+.022,z0,z0+3,YELLOW);
  for(const z of [-.5,4.5]){ bb(P,-.09,.09,YD,YD+.05,z-.07,z+.07,[214,210,198]); bb(P,-.06,.06,YD+.01,YD+.06,z-.08,z+.08,[240,170,40]); }
  // finger expansion joint across the deck over the pier
  bb(K,-XA,XA,YD-.02,YD+.004,-.16,.16,[34,34,34]); for(let i=0;i<27;i++){ const x=-XA+.13+i*.25; bb(G,x-.06,x+.06,YD-.01,YD+.008,-.16,.03,[96,100,104]); bb(G,x+.065,x+.185,YD-.01,YD+.008,-.03,.16,[104,108,112]); }
  // each edge: gutter strip, safety barrier in 2.5 m units, fascia beam, steel rail on posts, team band, scuppers
  for(const s of [-1,1]){ const X=(a,b)=>s>0?[a,b]:[-b,-a];
    run(1.25,0,(a,b,k,ja,jb)=>{ const [g0,g1]=X(XA,XE); bb(C,g0,g1,YD-.1,YD-.008,a+(ja?.02:0),b-(jb?.02:0),tone(CONC,s+5,k,.05)); });
    run(2.5,1.25,(a,b,k,ja,jb)=>{ const a1=a+(ja?.02:0), b1=b-(jb?.02:0), q=tone(CONC,s+9,k,.05);
      const [u0,u1]=X(XE,XO), [c0,c1]=X(XE-.03,XO+.03), [f0,f1]=X(XO-.2,XO);
      bb(C,u0,u1,YD-.1,YD+.36,a1,b1,q); bb(C,c0,c1,YD+.36,YD+.42,a1,b1,[204,202,196]); bb(C,f0,f1,YS-.35,YD-.1,a1,b1,q.map(c=>c*.97));     // upstand, coping, fascia
      bb(C,...X(XO,XO+.04),YS-.38,YS-.3,a1,b1,[198,196,190]);                                                                             // drip edge
      const [d0,d1]=X(XO,XO+.025); bb(K,d0,d1,YD+.02,YD+.2,a1+.06,b1-.06,[20,20,20]); bb(T,...X(XO+.005,XO+.03),YD+.05,YD+.17,a1+.1,b1-.1,[255,255,255]); });
    const RX=s*(XO-.2);
    run(1.25,.625,(a,b,k)=>{ const z=(a+b)/2; if(b-a<1.2) return; bb(G,RX-.06,RX+.06,YD+.42,YD+1.32,z-.06,z+.06,RAIL[0]); bb(G,RX-.11,RX+.11,YD+.42,YD+.46,z-.1,z+.1,[120,126,130]); });
    for(const [y,w] of [[YD+1.3,.07],[YD+.92,.04],[YD+.56,.04]]) bb(G,RX-w,RX+w,y-.04,y+.04,-HL,HL,y>YD+1.2?[198,204,206]:RAIL[1]);
    run(.25,.125,(a,b)=>{ if(b-a<.24) return; const z=(a+b)/2; bb(G,RX-.015,RX+.015,YD+.56,YD+1.28,z-.015,z+.015,[150,158,162]); });
    for(const z of [-2.5,2.5]){ const x=s*(XE-.15); bb(K,x-.12,x+.12,YD-.11,YD-.004,z-.2,z+.2,[24,24,24]); }                    // scupper grates
  }
  // steel plate girders: web, flanges, stiffeners every 1.25 m, cross frames at the quarter points and over the pier
  for(const [i,x] of GX.entries()){ const q=tone(GIRD,i,3,.04);
    bb(G,x-.05,x+.05,YGT+.06,YS-.06,-HL,HL,q); bb(G,x-.28,x+.28,YGT,YGT+.06,-HL,HL,q.map(c=>c*.92)); bb(G,x-.25,x+.25,YS-.06,YS,-HL,HL,q.map(c=>c*.92));
    run(1.25,.625,(a,b,k)=>{ const z=(a+b)/2; if(b-a<1.2) return; for(const d of [-1,1]) bb(G,d>0?x+.05:x-.2,d>0?x+.2:x-.05,YGT+.06,YS-.06,z-.025,z+.025,q.map(c=>c*1.06)); });
    bb(G,x-.32,x+.32,YBR,YGT,-.35,.35,[60,64,68]); bb(K,x-.36,x+.36,YBR-.04,YBR+.05,-.4,.4,[30,30,30]); }
  for(let g=0;g<3;g++) for(const z of [-2.5,0,2.5]){ const x0=GX[g]+.05, x1=GX[g+1]-.05, q=[110,118,124];
    G.push([bg([x0,YGT+.15,z],[x1,YS-.15,z],.05,.05,4),q],[bg([x0,YS-.15,z],[x1,YGT+.15,z],.05,.05,4),q]); bb(G,x0,x1,YGT+.08,YGT+.16,z-.04,z+.04,q); bb(G,x0,x1,YS-.16,YS-.08,z-.04,z+.04,q); }
  // wall pier with pointed cutwaters, cap beam, pile cap; drain pipe down its +X nose
  { const W=.5, L=3.3, n=Math.round(2*L/1.32);
    bb(D,-L-1.3,L+1.3,0,.3,-1.0,1.0,[146,144,138]); for(let i=0;i<8;i++){ const w=(2*L+2.3)/8, x=-L-1.15+i*w; bb(C,x+.02,x+w-.02,.3,.34,-.96,.96,tone(CONC,22,i,.05)); }
    bb(D,-L,L,.34,YPC,-W+.03,W-.03,[150,148,142]); for(let i=0;i<n;i++){ const x0=-L+i*2*L/n, x1=x0+2*L/n; for(const d of [-1,1]) bb(C,x0+.02,x1-.02,.36,YPC,d>0?W-.04:-W,d>0?W:-W+.04,tone(CONC,23+d,i,.06)); }
    for(const d of [-1,1]){ const g=new THREE.CylinderGeometry(W,W,YPC-.34,4,1); g.rotateY(Math.PI/4); g.scale(1.9,1,1); D.push([at(g,d*L,(YPC+.34)/2,0),tone(CONC,30+d,1,.05)]);
      const n2=new THREE.ConeGeometry(W*.98,.25,4); n2.rotateY(Math.PI/4); n2.scale(1.9,1,1); D.push([at(n2,d*L,YPC+.02,0),[184,182,176]]); }
    bb(D,-XO+.25,XO-.25,YPC,YBR-.04,-.7,.7,[156,154,148]); for(let i=0;i<6;i++){ const x0=-XO+.25+i*(2*XO-.5)/6, x1=x0+(2*XO-.5)/6; bb(C,x0+.02,x1-.02,YPC+.03,YBR-.06,.7,.74,tone(CONC,40,i,.05)); bb(C,x0+.02,x1-.02,YPC+.03,YBR-.06,-.74,-.7,tone(CONC,41,i,.05)); }
    bb(C,-XO+.21,XO-.21,YBR-.06,YBR-.02,-.74,.74,[198,196,190]);
    for(const [a,b] of [[[3.62,YS-.25,.3],[3.62,YPC+.1,.3]],[[3.62,YPC+.1,.3],[3.62,.4,.62]]]) G.push([bg(a,b,.06,.06,6),[60,64,68]]);
    for(const y of [YPC+.6,.6]) bb(G,3.56,3.7,y-.04,y+.04,.24,.36,[90,94,98]); }
  mesh(D); mesh(K); mesh(A); mesh(P); mesh(C); mesh(G); mesh(T,m.team);
}
const turn=H=>{ const M=new H.THREE.Matrix4().makeRotationY(H.PI/2); H.root.children.slice().forEach(o=>{ if(o.name!=='terrain') o.applyMatrix4(M); }); };

registerBuilding({ id:'bridge', name:'Bridge', role:'Carries ground units over water, runs along Z · 1 × 1 tile', dist:26, ty:2, seed:49, build(H){ bridge(H); } });
registerBuilding({ id:'bridge-x', name:'Bridge (along X)', role:'Carries ground units over water, runs along X · 1 × 1 tile', dist:26, ty:2, seed:49, build(H){ bridge(H); turn(H); } });
}
