// Road (game id `road`), 1 × 1 tile. Replaces B-048. Ground surface: no construction or destroyed art.
// A modern two-lane street: asphalt laid in paving strips, broken yellow centre line with amber road studs, solid
// white edge lines, precast concrete gutter and kerb units, a narrow slab footway each side.
// Team colour: the road-facing face of every other kerb unit is painted in the team colour (thin, segmented).
// Pieces, one for every neighbour mask (engine/barriers.mjs tileFrame picks them, bake.cjs bakes them in that order):
//   road / road-x    straight along Z / along X
//   road-corner      bend joining -Z and +X (the bake turns it for the other three bends)
//   road-tee         T-junction: through road along Z, side road to +X (turned for the other three)
//   road-cross       crossroads
//   road-end         dead end: the road arrives from -Z and ends in a rounded turning head (turned for the others)
//   road-stub        a lone tile: a round turning circle
// Tiling: every piece meets a tile edge with the same cross-section (asphalt to |x| = 3.4, gutter to 3.85, kerb to 4.1,
// footway to 5, edge lines 0.24 to 0.42 inside the asphalt edge, the centre line on the axis). Dashes stop 1 m short of
// every tile edge (3 m dash, 2 m gap), so no dash is ever cut, and repeating units divide 10 m with shades chosen by
// position, so pieces join without a seam. Bends and junction corners are true arcs. Footprint 10 × 10 m, 0.37 m high.
{
// ---------- shared dimensions (metres) ----------
const HL=5, U=1.25;                                     // half the tile, unit length of every repeating part (8 per tile)
const YB=.12, YA=.22, YG=.205, YC=.37, YW=.35;          // base slab, asphalt top, gutter top, kerb top, footway top
const XA=3.4, XG=3.85, XC=4.1, XW=5;                    // asphalt edge, gutter back, kerb back, footway edge (each side)
const RR=HL-XA;                                         // kerb return radius at a junction corner (asphalt edge)
const ASP=[[66,68,71],[72,74,77],[62,64,67],[76,78,81],[69,71,73]];
const GUT=[[168,166,160],[176,174,168],[160,158,152]], KERB=[[186,184,178],[194,192,186],[178,176,170]], WALK=[[172,170,164],[182,180,174],[164,162,157],[188,186,180]];
const WHITE=[236,236,230], YELLOW=[226,174,38], STUD=[214,210,198], AMBER=[240,170,40], BASE=[40,41,43], COURSE=[50,52,54];

// deterministic shade: the same strip and unit index always gets the same colour, so pieces cut at a tile end match
const hash=(a,b)=>{ let h=(a*374761393+b*668265263)|0; h=(h^(h>>>13))*1274126177|0; return ((h^(h>>>16))>>>0)/4294967296; };
const tone=(L,a,b,v=.07)=>{ const q=L[Math.floor(hash(a,b+91)*L.length)], k=1-v/2+hash(a+17,b)*v; return q.map(c=>Math.min(255,c*k)); };
// lay pieces of length u along b from offset o (counted from the tile edge), clipped to [b0,b1]; joint gap only on real
// joints, never at a clip, so a stretch split in two looks the same as one
const run=(u,o,b0,b1,f)=>{ const n=Math.round(10/u); for(let k=-1;k<=n;k++){ const a=-HL+o+k*u, b=a+u, a1=Math.max(b0,a), e1=Math.min(b1,b); if(e1-a1<.02) continue; f(a1,e1,((k%n)+n)%n,a1===a,e1===b); } };

// plan shapes extruded up: shape (x, y) is world (x, z)
function ext(H,S,y0,y1,len){ const g=new H.THREE.ExtrudeGeometry(S,{depth:y1-y0,bevelEnabled:false,curveSegments:Math.max(2,Math.ceil(len/.3))}); g.rotateX(Math.PI/2); g.translate(0,y1,0); return g; }
// annular sector around (cx,cz) from radius r0 to r1 and angle a0 to a1 (r0 = 0 gives a pie slice)
function sector(H,cx,cz,r0,r1,a0,a1,y0,y1){ const S=new H.THREE.Shape(), C=Math.cos, N=Math.sin;
  S.moveTo(cx+r1*C(a0),cz+r1*N(a0)); S.absarc(cx,cz,r1,a0,a1,a1<a0);
  if(r0>.001){ S.lineTo(cx+r0*C(a1),cz+r0*N(a1)); S.absarc(cx,cz,r0,a1,a0,a0<a1); } else S.lineTo(cx,cz);
  S.closePath(); return ext(H,S,y0,y1,Math.abs(a1-a0)*r1); }
// cut the arc a0..a1 at radius r into units about u long, shifted by o units; f(t0,t1,k,joint0,joint1) in angles,
// joint flags only where a unit meets another unit, never at the ends of the arc (those are tile edges)
const arun=(r,a0,a1,u,o,f)=>{ const n=Math.max(1,Math.round(Math.abs(a1-a0)*r/u)), d=(a1-a0)/n, lo=Math.min(a0,a1), hi=Math.max(a0,a1), e=1e-7, inside=t=>t>lo+e&&t<hi-e;
  for(let k=0;k<=n;k++){ const t0=a0+(k-1+o)*d, t1=t0+d, c0=Math.min(Math.max(t0,lo),hi), c1=Math.min(Math.max(t1,lo),hi); if(Math.abs(c1-c0)*r<.02) continue; f(c0,c1,k,inside(t0),inside(t1)); } };

// ---------- the parts bag: one list per material ----------
function bag(){ return {B:[],A:[],P:[],S:[],T:[],I:[]}; }
function draw(H,P){ const {mesh,m}=H; for(const k of 'BAPSI') if(P[k].length) mesh(P[k]); if(P.T.length) mesh(P.T,m.team); }

// A straight stretch in local (a across, b along) coordinates. `axis` 'z' maps (a,b) to world (x,z), 'x' maps it to
// (b,-a) like road-x. sides: which sides (-1, 1) get gutter, kerb, footway and an edge line. centre: 'dash', 'stub'
// (solid line from |b| = 3.75 out to the tile edge, for a junction arm) or none. stop: stop line on the inbound lane
// of a stub arm (traffic keeps right).
function straight(H,P,axis,b0,b1,{sides=[-1,1],centre='dash',stop=false}={}){
  const {bb}=H, put=axis==='z'?(L,a0,a1,y0,y1,c0,c1,q)=>bb(L,a0,a1,y0,y1,c0,c1,q):(L,a0,a1,y0,y1,c0,c1,q)=>bb(L,c0,c1,y0,y1,-a1,-a0,q);
  put(P.B,sides.includes(-1)?-XW:-XA,sides.includes(1)?XW:XA,0,YB,b0,b1,BASE); put(P.B,-XA,XA,YB,YA-.03,b0,b1,COURSE);
  // asphalt: each lane laid as four paving strips, cut into 2.5 m units staggered between strips, the wheel paths darker
  for(let s=0;s<8;s++){ const x0=-XA+s*.85+(s===4?.02:.006), x1=-XA+(s+1)*.85-(s===3?.02:.006), wear=s%4===1||s%4===2?.94:1;
    run(2.5,[0,1.3,.55,1.85,.95,2.2,.3,1.6][s],b0,b1,(a,b,k,ja,jb)=>put(P.A,x0,x1,YB,YA+(hash(s,k)-.5)*.008,a+(ja?.008:0),b-(jb?.008:0),tone(ASP,s,k,.06).map(c=>c*wear))); }
  // markings: solid white edge lines, broken yellow centre line (3 m dash, 2 m gap, 1 m short of each tile edge)
  for(const s of sides) put(P.P,s>0?XA-.42:-XA+.24,s>0?XA-.24:-XA+.42,YA,YA+.022,b0,b1,WHITE);
  if(centre==='dash'){ for(const z0 of [-4,1]){ const c0=Math.max(b0,z0), c1=Math.min(b1,z0+3); if(c1-c0>.2) put(P.P,-.08,.08,YA,YA+.022,c0,c1,YELLOW); }
    if(b0<-.1&&b1>.1){ put(P.P,-.09,.09,YA,YA+.05,-.07,.07,STUD); put(P.P,-.06,.06,YA+.01,YA+.06,-.08,.08,AMBER); } }
  if(centre==='stub'){ const out=b1>0?1:-1, c0=out>0?3.75:-HL, c1=out>0?HL:-3.75; put(P.P,-.08,.08,YA,YA+.022,c0,c1,YELLOW);
    if(stop){ const f0=out>0?3.75:-4.15, f1=out>0?4.15:-3.75; put(P.P,out>0?.14:-3.2,out>0?3.2:-.14,YA,YA+.022,f0,f1,WHITE); } }
  for(const s of sides) for(const z of [-3.75,1.25]) if(z-.07>b0&&z+.07<b1) put(P.P,s*(XA-.62)-.07,s*(XA-.62)+.07,YA,YA+.045,z-.07,z+.07,[226,224,216]);
  // precast gutter units, kerb units (road face painted team / white in turn), footway slabs
  for(const s of sides){ const X=(a,b)=>s>0?[a,b]:[-b,-a];
    run(U,0,b0,b1,(a,b,k,ja,jb)=>{ const [g0,g1]=X(XA,XG); put(P.S,g0,g1,YB,YG,a+(ja?.025:0),b-(jb?.025:0),tone(GUT,s+5,k)); });
    run(U,.625,b0,b1,(a,b,k,ja,jb)=>{ const [c0,c1]=X(XG,XC), [f0,f1]=X(XG-.015,XG); const a1=a+(ja?.03:0), b2=b-(jb?.03:0);
      put(P.S,c0,c1,YB,YC,a1,b2,tone(KERB,s+9,k,.05)); put(P.S,c0,c1,YC-.04,YC,a1,b2,[212,210,204]);                          // arris along the top
      if(b2-a1>.1){ if(k%2) put(P.T,f0,f1,YG+.02,YC-.05,a1+.04,b2-.04,[255,255,255]); else put(P.S,f0,f1,YG+.02,YC-.05,a1+.04,b2-.04,[228,228,222]); } });
    run(U,.3,b0,b1,(a,b,k,ja,jb)=>{ const [w0,w1]=X(XC,XW); put(P.S,w0,w1,YB,YW+(hash(s+20,k)-.5)*.01,a+(ja?.025:0),b-(jb?.025:0),tone(WALK,s+13,k,.08)); });
  }
}

// Kerb line along an arc around (cx,cz). R is the asphalt edge radius; out=1 when the kerb lies outside the arc (the
// road is inside, as on the outer edge of a bend), out=-1 when it lies inside (a junction corner, a bend's inner edge).
// Gutter, kerb and footway keep the straight cross-section; the footway runs to radius `foot` (0 fills the inner pie).
function arcSide(H,P,cx,cz,R,a0,a1,out,{foot=out>0?R+(XW-XA):0,id=0}={}){
  const g0=R, g1=R+out*(XG-XA), k0=g1, k1=R+out*(XC-XA), f0=k1;
  const piece=(L,ra,rb,t0,t1,y0,y1,q)=>L.push([sector(H,cx,cz,Math.min(ra,rb),Math.max(ra,rb),t0,t1,y0,y1),q]);
  piece(P.B,R,foot,a0,a1,0,YB,BASE);
  piece(P.P,R-out*.42,R-out*.24,a0,a1,YA,YA+.022,WHITE);                                                                  // edge line follows the kerb
  const gap=(j,rad)=>j?.025/rad:0;
  arun((g0+g1)/2,a0,a1,U,0,(t0,t1,k,ja,jb)=>{ const d=Math.sign(t1-t0), rm=(g0+g1)/2; piece(P.S,g0,g1,t0+d*gap(ja,rm),t1-d*gap(jb,rm),YB,YG,tone(GUT,id+5,k)); });
  arun((k0+k1)/2,a0,a1,U,.5,(t0,t1,k,ja,jb)=>{ const d=Math.sign(t1-t0), rm=(k0+k1)/2, s0=t0+d*gap(ja,rm)*1.2, s1=t1-d*gap(jb,rm)*1.2;
    piece(P.S,k0,k1,s0,s1,YB,YC,tone(KERB,id+9,k,.05)); piece(P.S,k0,k1,s0,s1,YC-.04,YC,[212,210,204]);
    const fr=k0-out*.015, e=d*.04/rm; if(Math.abs(s1-s0)*rm>.15){ if(k%2) piece(P.T,fr,k0,s0+e,s1-e,YG+.02,YC-.05,[255,255,255]); else piece(P.S,fr,k0,s0+e,s1-e,YG+.02,YC-.05,[228,228,222]); } });
  const rm=(f0+foot)/2;
  if(rm<.8) piece(P.S,f0,foot,a0,a1,YB,YW,tone(WALK,id+13,1,.08));
  else arun(rm,a0,a1,U,.25,(t0,t1,k,ja,jb)=>{ const d=Math.sign(t1-t0); piece(P.S,f0,foot,t0+d*gap(ja,rm),t1-d*gap(jb,rm),YB,YW+(hash(id+20,k)-.5)*.01,tone(WALK,id+13,k,.08)); });
}
// asphalt laid in rings around (cx,cz) between radius r0 and r1, units about 2.5 m long, staggered between rings
function arcAsphalt(H,P,cx,cz,r0,r1,a0,a1,id){
  const n=Math.max(1,Math.round((r1-r0)/.85)), w=(r1-r0)/n;
  P.B.push([sector(H,cx,cz,r0,r1,a0,a1,0,YB),BASE],[sector(H,cx,cz,r0,r1,a0,a1,YB,YA-.03),COURSE]);
  for(let s=0;s<n;s++){ const ra=r0+s*w+(s?.006:0), rb=r0+(s+1)*w-(s<n-1?.006:0), rm=(ra+rb)/2, wear=s%4===1||s%4===2?.94:1;
    if(rm<1.1){ P.A.push([sector(H,cx,cz,ra,rb,a0,a1,YB,YA),tone(ASP,id+s,0,.06)]); continue; }
    arun(rm,a0,a1,2.5,[0,.52,.22,.74,.38,.88,.12,.64][s%8],(t0,t1,k,ja,jb)=>{ const d=Math.sign(t1-t0), g=.008/rm;
      P.A.push([sector(H,cx,cz,ra,rb,t0+(ja?d*g:0),t1-(jb?d*g:0),YB,YA+(hash(id+s,k)-.5)*.008),tone(ASP,id+s,k,.06).map(c=>c*wear)]); }); }
}
// broken centre line along an arc of radius r: two dashes and one gap in 3:2 proportion between 1 m end gaps
function arcDash(H,P,cx,cz,r,a0,a1){
  const L=Math.abs(a1-a0)*r, d=Math.sign(a1-a0), at=s=>a0+d*s/r, dash=(L-2)*3/8, gap=dash*2/3;
  for(const s of [1,1+dash+gap]) P.P.push([sector(H,cx,cz,r-.08,r+.08,at(s),at(s+dash),YA,YA+.022),YELLOW]);
  const t=at(L/2), x=cx+r*Math.cos(t), z=cz+r*Math.sin(t); H.bb(P.P,x-.09,x+.09,YA,YA+.05,z-.07,z+.07,STUD); H.bb(P.P,x-.06,x+.06,YA+.01,YA+.06,z-.08,z+.08,AMBER);
}
// junction corner (sx, sz = ±1): asphalt fillet in the corner square outside a kerb return of radius RR
function corner(H,P,sx,sz,id){ const S=new H.THREE.Shape(), cx=sx*HL, cz=sz*HL;
  const p0=[cx-sx*RR,cz], p1=[cx,cz-sz*RR];
  let b0=Math.atan2(p1[1]-cz,p1[0]-cx), b1=Math.atan2(p0[1]-cz,p0[0]-cx); if(Math.abs(b1-b0)>Math.PI){ if(b1<b0) b1+=2*Math.PI; else b0+=2*Math.PI; }
  S.moveTo(p0[0],p0[1]); S.lineTo(cx-sx*RR,cz-sz*RR); S.lineTo(p1[0],p1[1]); S.absarc(cx,cz,RR,b0,b1,b1<b0); S.closePath();
  P.B.push([ext(H,S,0,YB,3),BASE],[ext(H,S,YB,YA-.03,3),COURSE]); P.A.push([ext(H,S,YB,YA-.004,3),tone(ASP,id,3,.06)]);
  const ad=Math.atan2(-sz,-sx); arcSide(H,P,cx,cz,RR,ad-Math.PI/4,ad+Math.PI/4,-1,{id}); }

// street furniture set into the surface
function grate(H,P,x,z,t=0){ const L=[], w=(XG-XA)/2-.04; H.bb(L,-w,w,YG-.02,YG+.005,-.5,.5,[22,22,22]); for(let i=0;i<7;i++) H.bb(L,-w+.03+i*.05,-w+.06+i*.05,YG,YG+.02,-.46,.46,[70,72,72]);
  H.bb(L,-w,w,YG,YG+.025,-.52,-.46,[70,72,72]); H.bb(L,-w,w,YG,YG+.025,.46,.52,[70,72,72]); L.forEach(e=>{ e[0].rotateY(t); e[0].translate(x,0,z); }); P.I.push(...L); }
function manhole(H,x,z){ const {bb,mesh,m,cy}=H; H.add(cy(.42,.42,.03,20),m.dark,x,YA+.008,z); const L=[]; for(let i=-2;i<=2;i++) bb(L,x+i*.14-.03,x+i*.14+.03,YA+.015,YA+.035,z-.3,z+.3,[86,92,96]); mesh(L); }

// ---------- the pieces ----------
function road(H){ const P=bag(); straight(H,P,'z',-HL,HL);
  grate(H,P,(XA+XG)/2,1.875); H.bb(P.I,XG-.02,XG+.02,YG+.005,YG+.1,1.875-.45,1.875+.45,[18,18,18]);
  draw(H,P); manhole(H,-1.7,-2.5); }

// bend from -Z to +X around the tile corner (5,-5): centre line radius 5, asphalt 1.6 to 8.4, footway out to 10,
// grass beyond it in the outer corner of the tile
function bend(H){ const P=bag(), cx=HL, cz=-HL, a0=Math.PI/2, a1=Math.PI, rc=HL;
  arcAsphalt(H,P,cx,cz,rc-XA,rc+XA,a0,a1,40);
  arcSide(H,P,cx,cz,rc+XA,a0,a1,1,{id:1});
  arcSide(H,P,cx,cz,rc-XA,a0,a1,-1,{id:2});
  arcDash(H,P,cx,cz,rc,a0,a1);
  for(const r of [rc+XA-.62,rc-XA+.62]) for(const f of [.25,.75]){ const t=a0+(a1-a0)*f, x=cx+r*Math.cos(t), z=cz+r*Math.sin(t); H.bb(P.P,x-.07,x+.07,YA,YA+.045,z-.07,z+.07,[226,224,216]); }
  { const t=a0+(a1-a0)*.62, r=rc+XA+(XG-XA)/2; grate(H,P,cx+r*Math.cos(t),cz+r*Math.sin(t),-t); }
  draw(H,P); manhole(H,cx+3*Math.cos(2.4),cz+3*Math.sin(2.4)); }

// T-junction: through road along Z, side road to +X
function tee(H){ const P=bag();
  straight(H,P,'z',-HL,HL,{sides:[-1]});
  straight(H,P,'x',XA,HL,{sides:[],centre:'stub',stop:true});
  corner(H,P,1,-1,3); corner(H,P,1,1,4);
  grate(H,P,-(XA+XG)/2,1.875); H.bb(P.I,-XG-.02,-XG+.02,YG+.005,YG+.1,1.875-.45,1.875+.45,[18,18,18]);
  draw(H,P); manhole(H,1.7,2.2); }

// crossroads: four kerb returns, a zebra crossing on every arm, no lines in the box
function cross(H){ const P=bag();
  straight(H,P,'z',-HL,HL,{sides:[],centre:null});
  for(const [b0,b1] of [[-HL,-XA],[XA,HL]]) straight(H,P,'x',b0,b1,{sides:[],centre:null});
  // a zebra crossing over each arm, between the corner footways
  for(const out of [-1,1]) for(const ax of ['z','x']) for(let i=0;i<9;i++){ const a0=-XA+.25+i*.75, b0=out>0?3.6:-4.9;
    if(ax==='z') H.bb(P.P,a0,a0+.45,YA,YA+.022,b0,b0+1.3,WHITE); else H.bb(P.P,b0,b0+1.3,YA,YA+.022,a0,a0+.45,WHITE); }
  for(const sx of [-1,1]) for(const sz of [-1,1]) corner(H,P,sx,sz,5+sx+2*sz);
  draw(H,P); manhole(H,0,0); }

// dead end: road from -Z, a rounded turning head at +Z
function dead(H){ const P=bag();
  straight(H,P,'z',-HL,0,{centre:null});
  H.bb(P.P,-.08,.08,YA,YA+.022,-4,-1,YELLOW);
  arcAsphalt(H,P,0,0,0,XA,0,Math.PI,60);
  arcSide(H,P,0,0,XA,0,Math.PI,1,{id:7,foot:HL});
  grate(H,P,0,XA+(XG-XA)/2,Math.PI/2);
  draw(H,P); manhole(H,0,1.4); }

// a lone tile: a round turning circle
function stub(H){ const P=bag();
  for(const [a0,a1] of [[0,Math.PI],[Math.PI,2*Math.PI]]){ arcAsphalt(H,P,0,0,0,XA,a0,a1,70); arcSide(H,P,0,0,XA,a0,a1,1,{id:8,foot:HL}); }
  draw(H,P); manhole(H,0,0); }

const turn=H=>{ const M=new H.THREE.Matrix4().makeRotationY(H.PI/2); H.root.children.slice().forEach(o=>{ if(o.name!=='terrain') o.applyMatrix4(M); }); };
const V={dist:26, ty:.2, seed:48};
registerBuilding({ id:'road', name:'Road', role:'Speeds up ground movement, runs along Z · 1 × 1 tile', ...V, build(H){ road(H); } });
registerBuilding({ id:'road-x', name:'Road (along X)', role:'Speeds up ground movement, runs along X · 1 × 1 tile', ...V, build(H){ road(H); turn(H); } });
registerBuilding({ id:'road-corner', name:'Road (bend)', role:'Bend joining -Z and +X · 1 × 1 tile', ...V, build(H){ bend(H); } });
registerBuilding({ id:'road-tee', name:'Road (T-junction)', role:'Through road along Z, side road to +X · 1 × 1 tile', ...V, build(H){ tee(H); } });
registerBuilding({ id:'road-cross', name:'Road (crossroads)', role:'Crossroads · 1 × 1 tile', ...V, build(H){ cross(H); } });
registerBuilding({ id:'road-end', name:'Road (dead end)', role:'Road from -Z ending in a turning head · 1 × 1 tile', ...V, build(H){ dead(H); } });
registerBuilding({ id:'road-stub', name:'Road (lone tile)', role:'Turning circle on a lone tile · 1 × 1 tile', ...V, build(H){ stub(H); } });
}
