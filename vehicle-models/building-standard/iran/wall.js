// Iranian brick wall (ir-wall), 1 × 1 tile per segment, and its corner (ir-wall-corner): the same length, depth, height and joints as `wall`.
// Kept: a wide foot, panels between piers every 2.4 m, the coping, the lamp at the middle pier, the team strip, both faces alike, flush ends.
// Iranian: buff brick with a deep pointed niche in every bay and a lozenge of turquoise glazed brick in it, a band of tile under a cream coping, and in
// place of the wire a row of stepped merlons, four to a tile, so every joint falls between two merlons. The corner is a round brick tower.
{
// ---------- shared by every state (metres) ----------
const HL=2.4;                                   // half the segment length: ends at z = ±2.4
const MODS=[[-HL,0,1],[0,HL,1]];
// ---- brick wall parts: THE SAME TEXT STANDS IN wall.js AND gate.js, change both together ----
// Written along Z, both faces alike. One module is 2.4 m: a niche between two half piers, two merlons on top. Every joint falls between two merlons.
const BW={foot:.62, x:.92, back:.55, sill:.95, nw:1.62, nh:2.35, band:3.42, team:3.68, tile:4.34, cop:4.86, top:4.98, mw:1.06, mh:1.06, md:.84};
const bwall=(H,C)=>{
  const {bb,at,GEO,shade,pick,mesh,m,bg,R,J,PI,THREE,face}=H, {flip}=C, SF=[face('x',BW.x),flip(face('x',-BW.x))], BR=C.BUFF, SB=C.soot(C.BUFF), HPC=[...C.HEAP.slice(0,10),[196,150,96],[182,136,84]];
  // running brick courses filling a rectangle on a face, d0..d1 out of it
  const courses=(L,F,a,b,y0,y1,d0,d1,{cols=BR,len=.62,h=.3,v=.14}={})=>{ const n=Math.max(1,Math.round((y1-y0)/h)),e=(y1-y0)/n,k=Math.max(1,Math.round((b-a)/len)),w=(b-a)/k; for(let j=0;j<n;j++) for(let i=j%2&&k>1?-1:0;i<k;i++){ const o=j%2&&k>1?.5:0,p=Math.max(a,a+(i+o)*w),q=Math.min(b,a+(i+1+o)*w); if(q-p>.06) F.bb(L,p+.012,q-.012,y0+j*e+.015,y0+(j+1)*e-.015,d0,d1+R()*.025,shade(pick(cols),v)); } };
  // the niche: a pointed arch cut in the outer brick skin, on its back wall a lozenge of glazed brick
  const niche=(L,T,F,a,b,{cols=BR,glaze=1,ring=1,y1=BW.band}={})=>{ const c=(a+b)/2,w=BW.nw,y0=BW.sill,hd=C.headline('persian',w,BW.nh),G=C.off(F,BW.back-BW.x),N=10;
    courses(L,F,a,c-w/2,BW.foot,Math.min(y1,y0+BW.nh+.1),-.42,0,{cols,len:.6}); courses(L,F,c+w/2,b,BW.foot,Math.min(y1,y0+BW.nh+.1),-.42,0,{cols,len:.6}); if(y1<y0+BW.nh) { courses(L,G,c-w/2,c+w/2,BW.foot,Math.max(BW.foot+.3,y1-.6),0,.1,{cols}); return; }
    for(let i=0;i<N;i++){ const p=-w/2+w*i/N,q=p+w/N,u=y0+hd.yy((p+q)/2); F.bb(L,c+p,c+q,u,y0+BW.nh+.1,-.42,0,shade(pick(cols),.12)); } courses(L,F,a,b,y0+BW.nh+.1,y1,-.3,0,{cols}); courses(L,F,c-w/2,c+w/2,BW.foot,y0-.1,-.42,-.05,{cols}); F.bb(L,c-w/2-.05,c+w/2+.05,y0-.1,y0,-.4,.08,shade(pick(ring?C.CREAM:cols),.06));
    const nx=4,ny=8,e=w/nx,h=(BW.nh-.05)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ const x=c-w/2+i*e,y=y0+j*h; if(y>y0+hd.yy(x+e/2-c)+.1) continue; G.bb(L,x+.015,x+e-.015,y+.015,y+h-.015,0,.1,shade(pick(cols),.14)); }
    if(glaze){ const P=C.painter(),M=C.fmap(G,.1),my=y0+.98,loz=(a1,b1,q,k)=>P.poly([M(c-a1,my,k),M(c,my-b1,k),M(c+a1,my,k),M(c,my+b1,k)],q,M(c,my,-1)); [[.72,.92,C.TURQ[0],.03],[.5,.64,C.CREAM[0],.045],[.42,.54,C.TEAL[0],.06],[.2,.26,C.OCHRE[0],.075]].forEach(([a1,b1,q,k])=>loz(a1,b1,shade(q,.05),k)); P.done(C.TM()); }
    if(ring) C.ringbars(L,F,c,y0,hd,w,{rw:.2,d:.1,cols:C.CREAM,n:12}); };
  // end faces of a run (they vanish once a neighbour joins)
  const ends=(L,z,top,cols=BR)=>{ const e=Math.sign(z),F=e>0?face('z',z-.13):flip(face('z',z+.13)); courses(L,F,-BW.x+.01,BW.x-.01,BW.foot,Math.min(top,BW.band),0,.1,{cols}); if(top>BW.band) courses(L,F,-BW.x-.03,BW.x+.03,BW.band+.05,top,0,.125,{cols}); C.wall(e>0?face('z',z-.3):flip(face('z',z+.3)),-.9,.9,0,BW.foot,'base',{k:.62}); };
  const foot=(z0,z1,o={})=>{ [face('x',.87),flip(face('x',-.87))].forEach(F=>C.wall(F,z0,z1,0,BW.foot,'base',{k:.62,...o})); H.bx(-.9,.9,.01,BW.foot-.03,z0+.2,z1-.2,m.black); };
  const merl=(z0,z1,{cols=BR,gone=0,burnt=0}={})=>C.merlons(face('x',BW.md/2),z0,z1,BW.top,{w:BW.mw,h:BW.mh,d:BW.md,step:1.2,cols,gone,burnt});
  // a finished length from z0 to z1. mods: list of [from,to,niche]; free: ends to close; level 0..1 = how far it is dressed
  const run=(z0,z1,mods,{free=[],lamps=[],tile=1,team=1,crown=1,cols=BR}={})=>{ const L=[],T=[]; foot(z0,z1); H.bx(-BW.back+.02,BW.back-.02,BW.foot-.05,BW.cop-.06,z0+.14,z1-.14,m.black); H.bx(-BW.x+.32,BW.x-.32,BW.band-.05,BW.cop-.05,z0+.14,z1-.14,m.black);
    SF.forEach(F=>{ mods.forEach(([a,b,n])=>n?niche(L,T,F,a,b,{cols}):courses(L,F,a,b,BW.foot,BW.band,-.42,0,{cols})); if(!tile) courses(L,F,z0,z1,BW.band,BW.cop,-.32,0,{cols}); else { courses(L,F,z0,z1,BW.band,BW.cop,-.32,-.02,{cols}); C.frieze(F,z0,z1,BW.tile,{h:.6,d:.05,edge:.14}); } if(team) C.teamline(F,z0,z1,BW.team,{h:.3,d:.05}); });
    free.forEach(z=>ends(L,z,BW.cop,cols)); const n=Math.max(1,Math.round((z1-z0)/1.2)),e=(z1-z0)/n; for(let i=0;i<n;i++) bb(L,-1.04,1.04,BW.cop,BW.top,z0+i*e+(i?.01:0),z0+(i+1)*e-(i<n-1?.01:0),shade(pick(tile?C.CREAM:cols),.05)); if(crown) merl(z0,z1,{cols}); mesh(L,C.BM()); if(T.length) mesh(T,C.TM()); lamps.forEach(z=>SF.forEach(F=>lamp(F,z))); };
  // brass lantern on a bracket
  const lamp=(F,z,y=2.5)=>{ const L=[],Q=[],B=[150,108,52]; F.bb(L,z-.07,z+.07,y-.5,y+.62,0,.07,B); F.bb(L,z-.04,z+.04,y+.5,y+.58,.05,.26,B); F.bb(L,z-.17,z+.17,y+.3,y+.4,.05,.36,B); F.bb(L,z-.1,z+.1,y+.4,y+.48,.1,.3,B); F.bb(L,z-.17,z+.17,y-.22,y-.14,.05,.36,B); F.bb(Q,z-.12,z+.12,y-.14,y+.3,.09,.32,[255,214,130]); mesh(L); mesh(Q,m.sign); };
  // broken masonry: courses over the whole thickness, cut to a ragged height hf(z)
  const ragged=(z0,z1,hf,{x=BW.x,cols=SB,dress=0}={})=>{ const L=[],T=[],n=Math.max(1,Math.round((z1-z0)/.42)),w=(z1-z0)/n; for(let i=0;i<n;i++) for(const sd of [-1,0,1]){ const a=z0+i*w,top=hf(a+w/2,sd)+J(.5); for(let y=BW.foot;y<top;y+=.36){ const o=R()*.06; if(y>top-.36&&R()<.3) continue; bb(L,sd<0?-x+o:sd*.31-.3,sd>0?x-o:sd*.31+.3,y+.012,Math.min(y+.35,top+.2),a+.012,a+w-.012,shade(pick(cols),.22)); } } if(L.length) mesh(L,C.BM());
    if(dress) SF.forEach((F,k)=>dress.forEach(([a,b])=>C.tiles(C.fmap(F,-.06),[a,b,BW.tile-.3,BW.tile+.3],{pat:'chain',size:.6,ny:1,burnt:1,on:u=>hf(u,k?-1:1)>BW.tile+.35}))); };
  // a fallen lump of masonry w x h x d with its brick courses
  const lump=(p,r,w,h,d,{mer=0,glazed=0}={})=>C.lay(()=>{ const L=[]; courses(L,{bb:(l,s0,s1,y0,y1,d0,d1,q)=>bb(l,s0,s1,y0,y1,d0,d1,q)},-w/2,w/2,0,h,-d/2,d/2,{cols:SB,v:.2}); for(let i=0;i<mer;i++){ const c=-w/2+w*(i+.5)/mer,q=()=>shade(pick(SB),.2); [[1,0,.38],[.66,.38,.74],[.3,.74,1.1]].forEach(([k,a,b])=>bb(L,c-.5*k,c+.5*k,h+a,h+b,-d*.42,d*.42,q())); } mesh(L,C.BM()); if(glazed) C.tiles((u,v,k)=>[u,v,d/2+.05+k],[-w/2,w/2,h-.75,h-.15],{pat:'chain',size:.6,ny:1,burnt:1}); },p,r);
  // bricks and broken tile heaped inside a box
  const heap=(x0,x1,z0,z1,h,n,{ember=0,y0=0,tile=.1}={})=>{ const L=[],T=[],Q=[]; for(let i=0;i<n;i++){ const u=R(),v=R(),f=Math.sin(PI*u)*Math.sin(PI*(.12+.76*v)),k=R(),w=k<.3?.7+R()*.5:.32+R()*.35,d=k<.3?.3+R()*.2:.2+R()*.2,l=k<.3?.5+R()*.4:.25+R()*.25,r=Math.hypot(w,l,d)*.5,x=x0+r+(x1-x0-2*r)*u,z=z0+r+(z1-z0-2*r)*v,y=y0+Math.max(d/2,h*f*(.35+R()*.6)),t=R()<tile; (t?T:L).push([at(t?GEO(.4,.09,.34):GEO(w,d,l),x,y+(t?.12:0),z,J(.8),R()*3,J(.8)),shade(pick(t?[...C.TURQ,...C.CREAM,...C.OCHRE]:HPC),.26)]); if(R()<ember) Q.push([at(GEO(.3,.1,.24),x,y+.14,z,0,R()*3,0),[255,122,32]]); } mesh(L,C.BM()); if(T.length) mesh(T,C.TM()); if(Q.length) mesh(Q,m.sign); };
  const burn=(x0,x1,z0,z1,n=24)=>{ const L=[]; for(let i=0;i<n;i++){ const r=.35+R()*.6; L.push([at(new THREE.CylinderGeometry(r,r,.04,7),x0+r+(x1-x0-2*r)*R(),.02+i*.0005,z0+r+(z1-z0-2*r)*R(),0,R()*3,0),shade([46,42,36],.4)]); } mesh(L); };
  const pile=(x,y,z,{nx=2,ny=3,nz=4,cols=C.RAW,w=.5,h=.24,d=.34}={})=>{ const L=[]; bb(L,x-nx*w/2,x+nx*w/2,y,y+.1,z-nz*d/2,z+nz*d/2,[176,134,84]); for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) for(let k=0;k<nz;k++) bb(L,x+(i-nx/2)*w+.015,x+(i+1-nx/2)*w-.015,y+.1+j*h+.012,y+.1+(j+1)*h-.012,z+(k-nz/2)*d+.015,z+(k+1-nz/2)*d-.015,shade(pick(cols),.18)); mesh(L,cols===C.RAW?C.BM():C.TM()); };
  // timber centring under an arch of the niche, on the face F
  const centring=(F,a,b)=>{ const L=[],c=(a+b)/2,w=BW.nw-.1,q=()=>shade(pick(C.WOOD),.18); [c-w/2,c,c+w/2].forEach(s=>F.bb(L,s-.05,s+.05,BW.foot,BW.sill+1.35,-.1,.02,q())); F.bb(L,c-w/2,c+w/2,BW.sill+1.3,BW.sill+1.42,-.1,.04,q()); F.bar(L,[c-w/2,BW.sill+1.42],[c,BW.sill+BW.nh],.1,.1,q()); F.bar(L,[c+w/2,BW.sill+1.42],[c,BW.sill+BW.nh],.1,.1,q()); mesh(L); };
  const board=(x,z,y=0,w=.62)=>{ const L=[]; [-w+.13,w-.13].forEach(o=>bb(L,x-.06,x+.06,y,y+1.9,z+o-.06,z+o+.06,[222,226,226])); mesh(L); H.bx(x-.06,x+.08,y+1.0,y+1.9,z-w,z+w,m.team); };
  return {SF,courses,niche,ends,foot,merl,run,lamp,ragged,lump,heap,burn,pile,centring,board,SB,BR};
};
// ---- end of the shared text ----

registerBuilding({ id:'ir-wall', name:'Iranian Brick Wall', role:'Blocks movement, segments join in a line · 1 × 1 tile', dist:14, ty:2.6, seed:44,
build(H){ const C=IR(H), W=bwall(H,C); W.run(-HL,HL,MODS,{free:[-HL,HL],lamps:[0]}); },

// 1: the stone foot laid, brick piers begun, bricks and tiles on pallets
build1(H){ const C=IR(H), W=bwall(H,C), L=[], y=[1.7,1.35,1.1]; W.foot(-HL,HL); [-HL,HL].forEach(z=>W.ends(L,z,.95,C.RAW));
  W.SF.forEach(F=>{ [[-HL,-2.0],[-.4,.4],[2.0,HL]].forEach(([a,b],i)=>W.courses(L,F,a,b,BW.foot,y[i],-BW.x,0,{cols:C.RAW,len:.45})); W.courses(L,F,-2.0,-.4,BW.foot,BW.sill,-.8,-.3,{cols:C.RAW}); W.courses(L,F,.4,2.0,BW.foot,BW.foot+.3,-.8,-.3,{cols:C.RAW}); }); H.mesh(L,C.BM());
  W.pile(0,BW.sill,-1.2,{nz:3}); W.pile(1.75,0,1.2,{nx:1,nz:5,ny:3,w:.8}); W.pile(1.75,0,-1.4,{nx:1,nz:3,ny:3,w:.7,h:.16,cols:[...C.TURQ,...C.CREAM]}); W.board(-1.7,0); },

// 2: raw brick up to the arches of one bay, the other still on its timber centring
build2(H){ const C=IR(H), W=bwall(H,C), L=[], T=[]; W.foot(-HL,HL); H.bx(-BW.back+.02,BW.back-.02,BW.foot-.05,3.3,-HL+.14,0,H.m.black); H.bx(-BW.back+.02,BW.back-.02,BW.foot-.05,2.1,0,HL-.14,H.m.black);
  W.SF.forEach(F=>{ W.niche(L,T,F,-HL,0,{cols:C.RAW,glaze:0,ring:0}); W.niche(L,T,F,0,HL,{cols:C.RAW,glaze:0,ring:0,y1:2.7}); W.centring(F,0,HL); }); W.ends(L,-HL,BW.band,C.RAW); W.ends(L,HL,2.6,C.RAW); W.courses(L,W.SF[0],-HL,0,BW.band-.02,BW.band+.02,-2*BW.x,0,{cols:C.RAW}); H.mesh(L,C.BM());
  W.pile(.1,2.2,1.2,{nz:3,ny:2}); W.board(-1.7,-1.3); },

// 3: brick closed and one half dressed with tile and merlons, scaffold on the sunny face
build3(H){ const C=IR(H), W=bwall(H,C); W.run(-HL,0,[MODS[0]],{free:[-HL]}); W.run(0,HL,[MODS[1]],{free:[HL],tile:0,team:0,crown:0,cols:C.RAW}); H.scaffold(H.face('x',1.15),.35,2.35,4.2,.05); W.pile(0,BW.top,1.0,{nz:3,ny:2}); W.board(-1.7,-1.3); },

// 1: just hit: one end still stands with its tile, the rest torn down to the niches, a piece of the crown on the ground
destroyed1(H){ const C=IR(H), W=bwall(H,C), hf=(z,s)=>z<-1.5?5.3:z<-.6?4.4-(z+1.5)*1.6:z<1.1?2.1+Math.sin(z*3+s)*.5:3.0; W.burn(-2.35,2.35,-2.4,2.4); W.foot(-HL,HL,{cols:C.soot(C.BASE)}); W.ragged(-HL,HL,hf,{dress:[[-HL,-.6]]}); C.merlons(H.face('x',BW.md/2),-HL,-1.2,4.75,{w:BW.mw,h:BW.mh,d:BW.md,step:1.2,burnt:1}); H.bx(BW.x,BW.x+.08,3.5,3.8,-2.3,-1.5,H.m.team);
  W.lump([1.85,.05,.75],[-.42,1.45,.08],1.35,1.0,.5,{mer:1,glazed:1}); W.lump([-1.85,.05,-.3],[.45,1.7,0],1.2,1.2,.45,{}); W.heap(-2.3,2.3,-2.35,2.35,1.4,150,{ember:.06}); },

// 2: a line of stumps and brick heaps, no team colour
destroyed2(H){ const C=IR(H), W=bwall(H,C); W.burn(-2.35,2.35,-2.4,2.4); W.foot(-HL,HL,{cols:C.soot(C.BASE)}); W.ragged(-HL,HL,z=>1.1+.45*Math.sin(z*2.3+1)); W.lump([1.9,.05,-1.0],[-.75,1.5,.1],1.3,.8,.45,{mer:1,glazed:1}); W.heap(-2.3,2.3,-2.35,2.35,1.15,170,{tile:.14}); }
});

// ---------- corner: a round brick tower, one bay of each run butting into it ----------
const TR=1.12, TH=5.7;                          // tower radius at the foot and its deck
const arms=(C,fn)=>{ fn(); C.lay(fn,[0,0,0],[0,-Math.PI/2,0]); };
const tower=(H,C,o={})=>C.roundtower(0,0,TR,TH,{kind:'buff',taper:.94,k:.62,slits:0,p:.35,merlons:0,...o});
const bands=(H,C)=>{ const r=y=>TR*(1-.06*y/TH); for(const [y,h] of [[BW.tile,.62],[1.5,.62]]){ C.tiles(C.cylmap(0,0,r(y)+.13),[0,2*Math.PI*(r(y)+.13),y-h/2,y+h/2],{pat:'chain',size:.6,ny:1}); const E=[]; [-.38,.38].forEach(o=>C.hoop(E,0,0,y+o,.14,r(y)+.19,C.CREAM[0],.25)); H.mesh(E); } C.teamring(0,0,r(BW.team)+.06,TH-.62,{h:.3}); };
const crown=(H,C,o={})=>C.merlonring(0,0,TR+.02,TH+.35,{w:.98,h:.95,d:.4,...o});
const slits=(H)=>{ const L=[],K=[]; for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]){ const p=(r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r]; K.push([H.at(H.GEO(.1,1.0,.3),...p(TR+.09,3.0),0,-a,0),[12,10,8]]); [-.22,.22].forEach(o=>L.push([H.at(H.GEO(.16,1.1,.14).translate(0,0,o),...p(TR+.06,3.0),0,-a,0),[242,232,206]])); L.push([H.at(H.GEO(.2,.14,.64),...p(TR+.07,2.42),0,-a,0),[242,232,206]],[H.at(H.GEO(.18,.34,.34).applyMatrix4(new H.THREE.Matrix4().makeRotationX(Math.PI/4)),...p(TR+.03,3.55),0,-a,0),[242,232,206]]); } H.mesh(L); H.mesh(K); };
const A0=-HL, A1=-1.0;                          // an arm: from the tile edge into the tower

registerBuilding({ id:'ir-wall-corner', name:'Iranian Brick Wall Corner', role:'Joins two wall runs at a right angle · 1 × 1 tile', dist:15, ty:2.6, seed:53,
build(H){ const C=IR(H), W=bwall(H,C); arms(C,()=>W.run(A0,A1,[[A0,A1,0]],{free:[A0]})); tower(H,C); bands(H,C); crown(H,C); slits(H); },

// The angle between the arms (x > 0, z < 0) is the work yard, as in the US corner.
build1(H){ const C=IR(H), W=bwall(H,C); arms(C,()=>{ W.foot(A0,A1); const L=[]; W.ends(L,A0,1.1,C.RAW); W.SF.forEach(F=>W.courses(L,F,A0,A1,BW.foot,1.15,-BW.x,0,{cols:C.RAW})); H.mesh(L,C.BM()); }); C.roundtower(0,0,TR,1.7,{kind:'buff',k:.62,taper:.94,part:'frame',cols:C.RAW,full:TH,slits:0}); W.pile(1.75,0,-1.8,{nx:1,nz:3,ny:3,w:.6}); W.pile(0,1.8,0,{nx:2,ny:2,nz:3,h:.16,cols:[...C.TURQ,...C.CREAM]}); W.board(2.25,-1.85,0,.45); },

build2(H){ const C=IR(H), W=bwall(H,C); [2.2,3.3].forEach((h,i)=>C.lay(()=>{ W.foot(A0,A1); const L=[]; W.ends(L,A0,h-.05,C.RAW); W.SF.forEach(F=>W.courses(L,F,A0,A1,BW.foot,h,-BW.x,0,{cols:C.RAW})); H.mesh(L,C.BM()); },[0,0,0],[0,-i*Math.PI/2,0])); C.roundtower(0,0,TR,4.4,{kind:'buff',k:.62,taper:.94,part:'frame',cols:C.RAW,full:TH,slits:0}); { const L=[]; for(const o of [-.09,.09]) L.push([H.bg([1.85+o,.1,-1.85+o],[.8+o,3.6,-.8+o],.05,.05,4),[176,134,84]]); H.bb(L,1.6,2.1,0,.12,-2.1,-1.6,[150,140,122]); H.mesh(L); } W.board(2.25,-1.85,0,.45); },

build3(H){ const C=IR(H), W=bwall(H,C); C.lay(()=>W.run(A0,A1,[[A0,A1,0]],{free:[A0],tile:0,team:0,crown:0,cols:C.RAW}),[0,0,0]); C.lay(()=>W.run(A0,A1,[[A0,A1,0]],{free:[A0]}),[0,0,0],[0,-Math.PI/2,0]); tower(H,C); bands(H,C); crown(H,C,{a0:-.6,a1:2.4}); slits(H); H.scaffold(H.face('x',1.2),-2.3,-1.3,4.2,.05); W.board(1.0,-1.75,0,.45); },

destroyed1(H){ const C=IR(H), W=bwall(H,C); W.burn(-1.2,2.4,-2.4,1.2); C.lay(()=>{ W.foot(A0,A1,{cols:C.soot(C.BASE)}); W.ragged(A0,A1,z=>1.9+Math.sin(z*4)*.4); },[0,0,0]); C.lay(()=>{ W.foot(A0,A1,{cols:C.soot(C.BASE)}); W.ragged(A0,A1,()=>4.2); W.merl; },[0,0,0],[0,-Math.PI/2,0]);
  C.shell(C.conemap(0,0,TR,TR*.94,0,TH),0,2*Math.PI*TR,.1,TH,{len:.7,h:.32,cols:W.SB,closed:1,back:0,k0:-.5,on:(u,v)=>v<4.9-1.9*Math.max(0,Math.cos(u/TR+.7))-Math.abs(Math.sin(u*5))*.6}); H.add(H.cy(TR*.7,TR*.8,2.6,12),H.m.dark,0,1.3,0); C.tiles(C.cylmap(0,0,TR+.09),[1.2*TR,4.4*TR,1.2,1.8],{pat:'chain',size:.6,ny:1,burnt:1}); C.tiles(C.cylmap(0,0,TR+.07),[1.6*TR,3.7*TR,BW.tile-.3,BW.tile+.3],{pat:'chain',size:.6,ny:1,burnt:1});
  H.add(H.GEO(.7,.3,.08),H.m.team,1.7,3.4,BW.x+.03); W.lump([1.4,.1,-1.3],[-.75,.75,.1],.8,.6,.35,{mer:1,glazed:1}); W.heap(1.0,2.2,-2.15,-1.0,1.2,40,{ember:.06}); W.heap(-1.1,1.2,-2.15,-.6,1.3,40,{ember:.05}); W.heap(.7,2.35,-.6,1.2,1.1,34); },

destroyed2(H){ const C=IR(H), W=bwall(H,C); W.burn(-1.2,2.4,-2.4,1.2); arms(C,()=>{ W.foot(A0,A1,{cols:C.soot(C.BASE)}); W.ragged(A0,A1,z=>1.0+Math.sin(z*5)*.25); }); C.shell(C.conemap(0,0,TR,TR*.94,0,TH),0,2*Math.PI*TR,.1,2.4,{len:.7,h:.32,cols:W.SB,closed:1,back:0,k0:-.5,on:(u,v)=>v<1.5+.7*Math.sin(u/TR+2.4)-Math.abs(Math.sin(u*5))*.4}); W.lump([1.45,.1,-1.35],[-.95,.75,.1],.8,.5,.35,{mer:1,glazed:1}); W.heap(1.0,2.35,-2.35,-1.0,.9,36,{tile:.15}); W.heap(-1.15,1.15,-2.35,-.4,1.1,40); W.heap(-1.1,1.15,-1.1,1.15,1.5,46,{tile:.15}); W.heap(.6,2.35,-1.1,1.15,1.1,40); }
});
}
