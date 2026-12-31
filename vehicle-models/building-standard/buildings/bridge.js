// Bridge (game id `bridge`), 1 × 1 tile. Replaces B-049. Ground surface: no construction or destroyed art.
// One 10 m bay of a modern low river viaduct: the same two-lane carriageway as the road (asphalt strips, broken yellow
// centre line, white edge lines, studs) on a concrete deck slab, carried by four painted steel plate girders with
// stiffeners and cross frames. Under the middle of the bay stands a wall pier with pointed cutwaters (facing the
// water flowing across the bridge), a pier cap, bearings, a drain pipe and a pile cap. Concrete safety barriers with
// a steel rail run along both edges; a thin segmented team band runs along each barrier's outer face.
// Pieces (engine/barriers.mjs tileFrame picks them, bake.cjs bakes them in that order):
//   bridge / bridge-x   a span bay along Z / along X (both neighbours along the axis are bridge)
//   bridge-end          the approach: the deck ramps from road level at -Z (where it meets the road or the bank) up to
//                       the span at +Z, on a precast concrete abutment with wing walls (the bake turns it four ways)
//   bridge-bend         a level corner: the span bay bent a quarter turn, open at -Z and +X (the bake turns it four ways)
//   bridge-short        a lone bridge tile: a short hump-backed slab span on two abutments, road level at both ends
// Joins: the carriageway is the road's (asphalt to |x| = 3.4, edge lines 0.24 to 0.42 inside it, centre dashes 1 m
// short of each tile edge), and at a low end the asphalt top is the road's (y = 0.22), so road and bridge meet on one
// line. Everything that repeats (girders, rails, barrier joints every 2.5 m, posts, stiffeners, markings) divides 10 m,
// so bays join without a seam and the piers land every 10 m. Span bay 10 m along the road × 9 m wide, road surface at
// y = 3.6, rail top 4.9; the approach's wing walls widen to the road's 10 m at its low end.
{
// ---------- shared dimensions (metres) ----------
const HL=5, YD=3.6, YS=3.25, YGT=2.1, YBR=1.95, YPC=1.25;   // half bay, road surface, slab soffit, girder bottom, bearing seat, pier cap bottom
const XA=3.4, XE=3.7, XO=4.5;                              // asphalt edge, barrier inner foot, outer face of barrier and fascia
const YR=.22, YW=.35, XW=5;                                // the road's asphalt top, footway top, footway edge (buildings/road.js)
const HUMP=1.4;                                            // rise of the lone tile's deck above the road
const GX=[-3.3,-1.1,1.1,3.3];                              // girder lines
const ASP=[[66,68,71],[72,74,77],[62,64,67],[76,78,81],[69,71,73]], CONC=[[176,174,168],[186,184,178],[166,164,158],[192,190,184]];
const GIRD=[[128,138,146],[136,146,154],[122,132,140]], WHITE=[236,236,230], YELLOW=[226,174,38], RAIL=[[176,184,188],[168,176,180]];
const hash=(a,b)=>{ let h=(a*374761393+b*668265263)|0; h=(h^(h>>>13))*1274126177|0; return ((h^(h>>>16))>>>0)/4294967296; };
const tone=(L,a,b,v=.07)=>{ const q=L[Math.floor(hash(a,b+91)*L.length)], k=1-v/2+hash(a+17,b)*v; return q.map(c=>Math.min(255,c*k)); };
// units of length u along z from offset o, clipped to [z0,z1], joint gap only on real joints
const run=(u,o,f,z0=-HL,z1=HL)=>{ const n=Math.round(10/u); for(let k=-1;k<=n;k++){ const a=-HL+o+k*u, b=a+u, a1=Math.max(z0,a), b1=Math.min(z1,b); if(b1-a1<.02) continue; f(a1,b1,((k%n)+n)%n,a1===a,b1===b); } };

// Deck height along the bay for each piece: how far the deck sits below the span's YD at z.
const DROP={ mid:()=>0, bend:()=>0, end:z=>(YR-YD)*(HL-z)/(2*HL), short:z=>YR+HUMP*Math.cos(Math.PI*z/(2*HL))**2-YD };
// Bend a list of [geometry, colour] to the deck profile: cut every triangle until it spans at most 0.5 m along z,
// lower it by drop(z), and keep it above the water.
function warp(H,L,drop){ const {THREE}=H;
  for(const e of L){ let g=e[0]; if(g.index) g=g.toNonIndexed(); const p=g.attributes.position.array, out=[];
    const tri=(a,b,c,n)=>{ const z=[a[2],b[2],c[2]], d=[Math.abs(z[0]-z[1]),Math.abs(z[1]-z[2]),Math.abs(z[2]-z[0])], m=Math.max(...d);
      if(m<=.5||n>9){ out.push(...a,...b,...c); return; } const mid=(u,v)=>u.map((x,i)=>(x+v[i])/2);
      if(m===d[0]){ const q=mid(a,b); tri(a,q,c,n+1); tri(q,b,c,n+1); } else if(m===d[1]){ const q=mid(b,c); tri(a,b,q,n+1); tri(a,q,c,n+1); } else { const q=mid(c,a); tri(a,b,q,n+1); tri(q,b,c,n+1); } };
    for(let i=0;i<p.length;i+=9) tri([p[i],p[i+1],p[i+2]],[p[i+3],p[i+4],p[i+5]],[p[i+6],p[i+7],p[i+8]],0);
    for(let i=0;i<out.length;i+=3) out[i+1]=Math.max(0,out[i+1]+drop(out[i+2]));
    const w=new THREE.BufferGeometry(); w.setAttribute('position',new THREE.Float32BufferAttribute(out,3)); w.computeVertexNormals(); e[0]=w; } }
// Carry a straight bay round the corner at (+HL, -HL): z along the bay becomes the angle, x the distance from the corner.
function round(H,L){ warp(H,L,()=>0);
  for(const e of L){ const p=e[0].attributes.position; for(let i=0;i<p.count;i++){ const r=HL-p.getX(i), q=(p.getZ(i)+HL)/(2*HL)*Math.PI/2; p.setX(i,HL-r*Math.cos(q)); p.setZ(i,-HL+r*Math.sin(q)); } e[0].computeVertexNormals(); } }
// The pier keeps its shape and stands across the middle of the bend.
function swing(H,L){ const M=new H.THREE.Matrix4().makeRotationY(Math.PI/4), c=Math.SQRT1_2*HL;
  M.setPosition(HL-c,0,-HL+c);
  for(const e of L) e[0].applyMatrix4(M); }
// a box from the water up to a top that follows top(z) (exact for a straight ramp, close enough on the hump in 1 m units)
function wedge(H,L,x0,x1,z0,z1,top,q,y0=0){ const g=new H.THREE.BoxGeometry(x1-x0,1,z1-z0), p=g.attributes.position;
  for(let i=0;i<p.count;i++){ const z=p.getZ(i)+(z0+z1)/2; p.setXYZ(i,p.getX(i)+(x0+x1)/2,p.getY(i)>0?Math.max(y0+.01,top(z)):y0,z); }
  g.computeVertexNormals(); L.push([g,q]); }

function bridge(H,mode='mid'){
  const {bb,mesh,m,at,THREE,GEO,cy,bg}=H, D=[], A=[], P=[], C=[], G=[], T=[], K=[];
  const drop=DROP[mode], end=mode==='end', short=mode==='short', bend=mode==='bend';
  // where the rails stop: one post short of a low end, so the barrier runs out alone onto the road's kerb line
  const r0=end||short?-4.375:-HL, r1=short?4.375:HL;
  // deck slab and the asphalt laid on it in the same strips as the road
  bb(D,-XO+.2,XO-.2,YS,YD-.1,-HL,HL,[150,148,142]); bb(K,-XA,XA,YD-.1,YD-.03,-HL,HL,[50,52,54]);
  for(let s=0;s<8;s++){ const x0=-XA+s*.85+(s===4?.02:.006), x1=-XA+(s+1)*.85-(s===3?.02:.006), wear=s%4===1||s%4===2?.94:1;
    run(2.5,[0,1.3,.55,1.85,.95,2.2,.3,1.6][s],(a,b,k,ja,jb)=>bb(A,x0,x1,YD-.1,YD+(hash(s,k)-.5)*.008,a+(ja?.008:0),b-(jb?.008:0),tone(ASP,s,k,.06).map(c=>c*wear))); }
  for(const s of [-1,1]) bb(P,s>0?XA-.42:-XA+.24,s>0?XA-.24:-XA+.42,YD,YD+.022,-HL,HL,WHITE);
  for(const z0 of [-4,1]) bb(P,-.08,.08,YD,YD+.022,z0,z0+3,YELLOW);
  for(const s of [-1,1]) for(const z of [-3.75,1.25]) bb(P,s*(XA-.62)-.07,s*(XA-.62)+.07,YD,YD+.045,z-.07,z+.07,[226,224,216]);
  // finger expansion joint across the deck: over the pier on a span, where the approach meets the span at its top end
  { const zj=end?HL-.17:0; if(!short){ bb(K,-XA,XA,YD-.02,YD+.004,zj-.16,zj+.16,[34,34,34]); for(let i=0;i<27;i++){ const x=-XA+.13+i*.25; bb(G,x-.06,x+.06,YD-.01,YD+.008,zj-.16,zj+.03,[96,100,104]); bb(G,x+.065,x+.185,YD-.01,YD+.008,zj-.03,zj+.16,[104,108,112]); } } }
  // each edge: gutter strip, safety barrier in 2.5 m units, fascia beam, steel rail on posts, team band, scuppers
  for(const s of [-1,1]){ const X=(a,b)=>s>0?[a,b]:[-b,-a];
    run(1.25,0,(a,b,k,ja,jb)=>{ const [g0,g1]=X(XA,XE); bb(C,g0,g1,YD-.1,YD-.008,a+(ja?.02:0),b-(jb?.02:0),tone(CONC,s+5,k,.05)); });
    run(2.5,1.25,(a,b,k,ja,jb)=>{ const a1=a+(ja?.02:0), b1=b-(jb?.02:0), q=tone(CONC,s+9,k,.05);
      const [u0,u1]=X(XE,XO), [c0,c1]=X(XE-.03,XO+.03), [f0,f1]=X(XO-.2,XO);
      bb(C,u0,u1,YD-.1,YD+.36,a1,b1,q); bb(C,c0,c1,YD+.36,YD+.42,a1,b1,[204,202,196]); bb(C,f0,f1,YS-.35,YD-.1,a1,b1,q.map(c=>c*.97));     // upstand, coping, fascia
      bb(C,...X(XO,XO+.04),YS-.38,YS-.3,a1,b1,[198,196,190]);                                                                             // drip edge
      const [d0,d1]=X(XO,XO+.025); bb(K,d0,d1,YD+.02,YD+.2,a1+.06,b1-.06,[20,20,20]); bb(T,...X(XO+.005,XO+.03),YD+.05,YD+.17,a1+.1,b1-.1,[255,255,255]); });
    const RX=s*(XO-.2);
    run(1.25,.625,(a,b,k)=>{ const z=(a+b)/2; if(b-a<1.2||z<r0-.01||z>r1+.01||bend&&s>0&&k%4!==1) return; bb(G,RX-.06,RX+.06,YD+.42,YD+1.32,z-.06,z+.06,RAIL[0]); bb(G,RX-.11,RX+.11,YD+.42,YD+.46,z-.1,z+.1,[120,126,130]); });
    for(const [y,w] of [[YD+1.3,.07],[YD+.92,.04],[YD+.56,.04]]) bb(G,RX-w,RX+w,y-.04,y+.04,r0,r1,y>YD+1.2?[198,204,206]:RAIL[1]);
    run(.25,.125,(a,b)=>{ if(b-a<.24||bend&&s>0) return; const z=(a+b)/2; if(z<r0||z>r1) return; bb(G,RX-.015,RX+.015,YD+.56,YD+1.28,z-.015,z+.015,[150,158,162]); });
    for(const z of [-2.5,2.5]){ const x=s*(XE-.15); bb(K,x-.12,x+.12,YD-.11,YD-.004,z-.2,z+.2,[24,24,24]); }                    // scupper grates
  }
  if(bend) for(const L of [D,A,P,C,G,T,K]) round(H,L);
  else if(mode!=='mid') for(const L of [D,A,P,C,G,T,K]) warp(H,L,drop);
  const SD=[], SC=[], SG=[], KB=[];
  if(mode==='mid'||bend){
  // steel plate girders: web, flanges, stiffeners every 1.25 m, cross frames at the quarter points and over the pier
  for(const [i,x] of GX.entries()){ const q=tone(GIRD,i,3,.04);
    bb(SG,x-.05,x+.05,YGT+.06,YS-.06,-HL,HL,q); bb(SG,x-.28,x+.28,YGT,YGT+.06,-HL,HL,q.map(c=>c*.92)); bb(SG,x-.25,x+.25,YS-.06,YS,-HL,HL,q.map(c=>c*.92));
    run(1.25,.625,(a,b,k)=>{ const z=(a+b)/2; if(b-a<1.2) return; for(const d of [-1,1]) bb(SG,d>0?x+.05:x-.2,d>0?x+.2:x-.05,YGT+.06,YS-.06,z-.025,z+.025,q.map(c=>c*1.06)); });
    bb(SG,x-.32,x+.32,YBR,YGT,-.35,.35,[60,64,68]); bb(KB,x-.36,x+.36,YBR-.04,YBR+.05,-.4,.4,[30,30,30]); }
  for(let g=0;g<3;g++) for(const z of [-2.5,0,2.5]){ const x0=GX[g]+.05, x1=GX[g+1]-.05, q=[110,118,124];
    SG.push([bg([x0,YGT+.15,z],[x1,YS-.15,z],.05,.05,4),q],[bg([x0,YS-.15,z],[x1,YGT+.15,z],.05,.05,4),q]); bb(SG,x0,x1,YGT+.08,YGT+.16,z-.04,z+.04,q); bb(SG,x0,x1,YS-.16,YS-.08,z-.04,z+.04,q); }
  const girders=SG.splice(0); if(bend) round(H,girders);
  // wall pier with pointed cutwaters, cap beam, pile cap; drain pipe down its +X nose
  { const W=.5, L=3.3, n=Math.round(2*L/1.32);
    bb(SD,-L-1.3,L+1.3,0,.3,-1.0,1.0,[146,144,138]); for(let i=0;i<8;i++){ const w=(2*L+2.3)/8, x=-L-1.15+i*w; bb(SC,x+.02,x+w-.02,.3,.34,-.96,.96,tone(CONC,22,i,.05)); }
    bb(SD,-L,L,.34,YPC,-W+.03,W-.03,[150,148,142]); for(let i=0;i<n;i++){ const x0=-L+i*2*L/n, x1=x0+2*L/n; for(const d of [-1,1]) bb(SC,x0+.02,x1-.02,.36,YPC,d>0?W-.04:-W,d>0?W:-W+.04,tone(CONC,23+d,i,.06)); }
    for(const d of [-1,1]){ const g=new THREE.CylinderGeometry(W,W,YPC-.34,4,1); g.rotateY(Math.PI/4); g.scale(1.9,1,1); SD.push([at(g,d*L,(YPC+.34)/2,0),tone(CONC,30+d,1,.05)]);
      const n2=new THREE.ConeGeometry(W*.98,.25,4); n2.rotateY(Math.PI/4); n2.scale(1.9,1,1); SD.push([at(n2,d*L,YPC+.02,0),[184,182,176]]); }
    bb(SD,-XO+.25,XO-.25,YPC,YBR-.04,-.7,.7,[156,154,148]); for(let i=0;i<6;i++){ const x0=-XO+.25+i*(2*XO-.5)/6, x1=x0+(2*XO-.5)/6; bb(SC,x0+.02,x1-.02,YPC+.03,YBR-.06,.7,.74,tone(CONC,40,i,.05)); bb(SC,x0+.02,x1-.02,YPC+.03,YBR-.06,-.74,-.7,tone(CONC,41,i,.05)); }
    bb(SC,-XO+.21,XO-.21,YBR-.06,YBR-.02,-.74,.74,[198,196,190]);
    for(const [a,b] of [[[3.62,YS-.25,.3],[3.62,YPC+.1,.3]],[[3.62,YPC+.1,.3],[3.62,.4,.62]]]) SG.push([bg(a,b,.06,.06,6),[60,64,68]]);
    for(const y of [YPC+.6,.6]) bb(SG,3.56,3.7,y-.04,y+.04,.24,.36,[90,94,98]); }
  if(bend) for(const L of [SD,SC,SG,KB]) swing(H,L);
  SG.push(...girders); K.push(...KB);
  } else {
  // Abutments: precast concrete walls from the water up to the deck soffit, standing on a footing, closing the space
  // under the approach (end) or the two ends of the lone tile's opening (short).
  const soffit=z=>YS+drop(z)-.02, XI=XO-.22;
  const spans=end?[[-HL,HL]]:[[-HL,-3],[3,HL]];
  for(const [z0,z1] of spans){
    bb(SD,-XO-.15,XO+.15,0,.28,z0,z1,[146,144,138]);                                                                          // footing on the bed
    wedge(H,SD,-XI,XI,z0,z1,soffit,[150,148,142],.28);                                                                       // the fill core, hidden
    for(const s of [-1,1]){ const x0=s>0?XI-.05:-XI-.1, x1=s>0?XI+.1:-XI+.05; const n=Math.max(1,Math.round((z1-z0)/1.25));
      // panels 1.25 m wide and 1.5 m tall, stacked from the footing, the top row cut to the soffit
      for(let i=0;i<n;i++){ const a=z0+i*(z1-z0)/n, b=a+(z1-z0)/n, top=z=>soffit(z)-.06;
        for(let j=0;j<3;j++){ const y0=.28+j*1.5+(j?.03:0); if(Math.max(top(a),top(b))<y0+.12) break; const dx=s*(hash(i,j)<.5?.02:0);
          wedge(H,SC,x0+dx,x1+dx,a+.025,b-.025,z=>Math.min(top(z),.28+(j+1)*1.5-.03),tone(CONC,50+s+3*j,i,.1),y0); } } }
    // the bearing shelf faces the span: at the top end of the approach, at the inner ends of the lone tile's abutments
    const zf=end?null:(z0<0?z1:z0);
    if(zf!==null){ const d=z0<0?1:-1; for(let i=0;i<6;i++){ const x0=-XI+i*2*XI/6, x1=x0+2*XI/6; wedge(H,SC,x0+.02,x1-.02,d>0?zf-.01:zf-.03,d>0?zf+.03:zf+.01,z=>soffit(zf)-.04,tone(CONC,60,i,.06),.28); } }
  }
  if(end){ // wing walls at the low end widen the abutment to the road's footway line, footway-high
    for(const s of [-1,1]){ const [w0,w1]=s>0?[XO,XW]:[-XW,-XO]; bb(SD,w0,w1,0,YW,-HL,-3.75,[150,148,142]); bb(SC,w0-.02,w1+.02,YW-.04,YW+.02,-HL,-3.75,[198,196,190]);
      for(let i=0;i<2;i++){ const a=-HL+i*.625, b=a+.625; bb(SC,s>0?XW-.04:-XW,s>0?XW:-XW+.04,.3,YW-.04,a+.02,b-.02,tone(CONC,70+s,i,.06)); } }
    // the barrier ends on a sloped end block at road level
    for(const s of [-1,1]){ const g=new THREE.BoxGeometry(XO-XE,1,.6), p=g.attributes.position;
      for(let i=0;i<p.count;i++){ const z=p.getZ(i)-HL+.3; p.setXYZ(i,p.getX(i)+s*(XE+XO)/2,p.getY(i)>0?YR+.1+(z+HL)*.7:YR-.1,z); } g.computeVertexNormals(); SC.push([g,tone(CONC,80+s,0,.05)]); }
  }
  }
  mesh(D); mesh(K); mesh(A); mesh(P); mesh(C); mesh(G); mesh(T,m.team); if(SD.length) mesh(SD); if(SC.length) mesh(SC); if(SG.length) mesh(SG);
}
const turn=H=>{ const M=new H.THREE.Matrix4().makeRotationY(H.PI/2); H.root.children.slice().forEach(o=>{ if(o.name!=='terrain') o.applyMatrix4(M); }); };

const V={dist:26, ty:2, seed:49};
registerBuilding({ id:'bridge', name:'Bridge', role:'Carries ground units over water, runs along Z · 1 × 1 tile', ...V, build(H){ bridge(H); } });
registerBuilding({ id:'bridge-x', name:'Bridge (along X)', role:'Carries ground units over water, runs along X · 1 × 1 tile', ...V, build(H){ bridge(H); turn(H); } });
registerBuilding({ id:'bridge-end', name:'Bridge (approach)', role:'Ramps from road level at -Z up to the span · 1 × 1 tile', ...V, build(H){ bridge(H,'end'); } });
registerBuilding({ id:'bridge-bend', name:'Bridge (bend)', role:'A level corner, open at -Z and +X · 1 × 1 tile', ...V, build(H){ bridge(H,'bend'); } });
registerBuilding({ id:'bridge-short', name:'Bridge (lone tile)', role:'Short hump span, road level at both ends, along Z · 1 × 1 tile', ...V, build(H){ bridge(H,'short'); } });
}
