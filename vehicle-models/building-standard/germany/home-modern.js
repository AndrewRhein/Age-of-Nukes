// Bauhaus villa (de-home-modern), 2 × 2 tiles: the same plan as `home-modern`. Kept: ground floor box, long upper box turned across it and reaching far out to the sun,
// stair tower, roof terrace, garden deck with a small pool under the overhang.
// German: the white modern style of 1930. Everything in lime-white render, long black ribbon windows, a glass corner without a post, a half-round glass stair tower,
// ship's rails on two roof decks, a white roof pavilion, a balcony with round ends, slim round columns, a red front door.
{
// ---------- every number (metres): the same as `home-modern` ----------
const GX0=-7, GX1=3, GZ0=-6, GZ1=6, GE=5.4;                  // ground floor
const UX0=-4.5, UX1=9.2, UZ0=-8.2, UZ1=.6, UE=10.6;           // upper box
const TX=-5.0, TZ=3.4, TR=2.0, TE=14.2;                       // stair tower: middle of its half round, radius, top
const RX0=-4.5, RX1=.6, RZ0=-7.4, RZ1=-2.2, RE=13.2;          // roof pavilion
const DX1=9.4, DZ1=6.0, PX0=4.0, PX1=9.0, PZ0=1.9, PZ1=5.2;   // deck, pool
const W=[[246,245,240],[239,238,232],[250,249,245]], BK=[34,37,40], RAIL=[232,234,232], LT=[255,226,170];

registerBuilding({ id:'de-home-modern', name:'Bauhaus Villa', role:'White modern villa with ribbon windows and roof decks · 2 × 2 tiles', dist:52, ty:6.4, seed:94,
build(H){
  const C=DE(H), {flip}=C, {m,PI,cy,at,add,GEO,bb,bg,bx,shade,pick,face,mesh,block,bush,stairs,glaze}=H, L=[], N=[];
  const box=(x0,x1,z0,z1,y0,y1,ho={},cap=1)=>{ block(x0+.04,x1-.04,z0+.04,z1-.04,y0,y1,m.slab); [['x',face('x',x1),z0,z1],['z',face('z',z1),x0,x1],['X',flip(face('x',x0)),z0,z1],['Z',flip(face('z',z0)),x0,x1]].forEach(([k,F,a,b])=>{ C.wall(F,a,b,y0,y1,W,{k:.9,holes:ho[k]||[]}); if(cap) F.bb(L,a-.12,b+.12,y1-.04,y1+.16,-.35,.24,shade([206,208,206],.05)); }); };
  const deck=(x0,x1,z0,z1,y,q)=>{ block(x0,x1,z0,z1,y-.15,y,m.deck); const n=Math.round((x1-x0)/.95),k=Math.round((z1-z0)/.95); for(let i=0;i<n;i++) for(let j=0;j<k;j++) bb(L,x0+(x1-x0)*i/n+.03,x0+(x1-x0)*(i+1)/n-.03,y,y+.07,z0+(z1-z0)*j/k+.03,z0+(z1-z0)*(j+1)/k-.03,shade(q||[176,172,162],.18)); };
  // ship's rail: posts and four tubes through a list of points
  const rail=(P,y)=>{ for(let i=0;i<P.length-1;i++){ const [a,b]=[P[i],P[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/1.4)); [.3,.55,.8,1.08].forEach((h,k)=>L.push([bg([a[0],y+h,a[1]],[b[0],y+h,b[1]],k===3?.065:.04,k===3?.065:.04,6),RAIL])); for(let j=0;j<=n;j++){ const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n; L.push([bg([x,y,z],[x,y+1.08,z],.05,.05,6),RAIL]); } } };
  // ---------- ground floor ----------
  { const F=face('x',GX1), G=face('z',GZ1), hx=C.bandfenster(F,GZ0+.8,3.4,1.1,4.2,{ny:3,w:1.0,q:BK,warm:.25}), hz=C.bandfenster(G,-2.6,GX1-.5,1.4,3.9,{ny:2,w:1.0,q:BK}), hb=C.bandfenster(flip(face('x',GX0)),-4.5,3.5,1.8,3.6,{ny:2,q:BK}), hn=C.bandfenster(flip(face('z',GZ0)),-6,1.8,1.8,3.6,{ny:2,q:BK}); box(GX0,GX1,GZ0,GZ1,0,GE,{x:[hx,[4.0,5.5,0,3.1]],z:[hz],X:[hb],Z:[hn]}); C.doors(F,4.75,1.2,2.8,{n:1,q:[176,44,36],fr:BK}); F.bb(L,3.7,5.9,3.2,3.38,0,1.4,W[0]); F.bb(N,4.1,5.4,3.14,3.2,.2,1.2,LT); [[F,GZ0,GZ1],[G,GX0,GX1]].forEach(([f,a,b])=>f.bb(L,a,b,0,.35,0,.2,BK));
    deck(GX0+.2,GX1-.2,UZ1+.1,GZ1-.2,GE+.05); deck(GX0+.2,UX0-.1,GZ0+.2,UZ1+.1,GE+.05); rail([[TX+1.9,GZ1-.12],[GX1-.12,GZ1-.12],[GX1-.12,UZ1+.1]],GE+.12); rail([[GX0+.12,1.2],[GX0+.12,GZ0+.12],[UX0-.1,GZ0+.12]],GE+.12); }
  // ---------- upper box: ribbon windows running into a glass corner ----------
  { const X=face('x',UX1), Z=face('z',UZ1), a=GE+1.35, b=UE-1.15, hx=[UZ0+1.6,UZ1,a-.1,b+.1], hz=[3.6,UX1,a-.1,b+.1]; C.glashaut(X,UZ0+1.6,UZ1,a,b,{w:1.0,floor:4,rows:3,q:BK,d:.14,warm:.18}); C.glashaut(Z,3.6,UX1,a,b,{w:1.0,floor:4,rows:3,q:BK,d:.14,warm:.18}); const h2=C.bandfenster(Z,-3.6,-.4,a,b,{ny:2,w:1,q:BK,warm:.4}), hn=C.bandfenster(flip(face('z',UZ0)),-3,8,GE+1.7,GE+3.5,{ny:2,q:BK}), hb=C.bandfenster(flip(face('x',UX0)),-7,-1,GE+1.7,GE+3.5,{ny:2,q:BK}); box(UX0,UX1,UZ0,UZ1,GE,UE,{x:[hx],z:[hz,h2],Z:[hn],X:[hb]});
    H.trim(X,UZ0,UZ1,UE-.42,.16); H.trim(Z,UX0,UX1,UE-.42,.16); C.rundbalkon(Z,1.5,GE+.4,{w:3.4,d:1.25,q:W[0],rail:RAIL}); C.portefen(Z,1.5,1.5,2.5,{y0:GE+.4,q:[240,240,236],fr:BK,warm:.6});
    deck(RX1+.1,UX1-.3,UZ0+.3,UZ1-.3,UE+.05,[190,186,176]); deck(UX0+.2,RX1,RZ1,UZ1-.3,UE+.05,[190,186,176]); rail([[UX0+.15,UZ1-.12],[UX1-.12,UZ1-.12],[UX1-.12,UZ0+.12],[RX1,UZ0+.12]],UE+.12); for(const z of [UZ0+1,-3.8,UZ1-.8]) L.push([bg([UX1-1.1,.2,z],[UX1-1.1,GE,z],.17,.17,12),[236,236,232]]); { const S=[]; for(let z=UZ0+.1;z<UZ1-.1;z+=.8) for(let x=GX1+.1;x<UX1-.6;x+=1.2) bb(S,x,x+1.15,GE-.1,GE,z,z+.76,shade(W[1],.06)); mesh(S); } }
  // ---------- roof pavilion with a thin flying roof ----------
  { const X=face('x',RX1), h=C.bandfenster(X,RZ0+.6,RZ1-.5,UE+.7,UE+2.0,{ny:1,w:1,q:BK,warm:.3}), hz=C.bandfenster(face('z',RZ1),RX0+.6,RX1-.5,UE+.7,UE+2.0,{ny:1,w:1,q:BK,warm:.3}); box(RX0,RX1,RZ0,RZ1,UE,RE,{x:[h],z:[hz]},0); block(RX0-.1,RX1+2.3,RZ0-.1,RZ1+.6,RE,RE+.2,m.slab); const n=6; for(let i=0;i<n;i++) for(let j=0;j<5;j++) bb(L,RX0-.1+i*(RX1-RX0+2.4)/n+.02,RX0-.1+(i+1)*(RX1-RX0+2.4)/n-.02,RE+.2,RE+.27,RZ0-.1+j*1.18+.02,RZ0-.1+(j+1)*1.18-.02,shade(W[1],.1)); [RZ0+.2,RZ1+.3].forEach(z=>L.push([bg([RX1+2,UE,z],[RX1+2,RE,z],.08,.08,8),RAIL])); C.schornstein(RX0+1,RZ0+1,RE,RE+1.6,{w:.8,d:.8,cols:W,hut:0}); }
  // ---------- half-round stair tower in glass and white rings ----------
  { add(cy(TR-.12,TR-.12,TE,28),m.black,TX,TE/2,TZ); const n=20,w=TR*Math.tan(PI/n); for(let i=0;i<n;i++){ const F=C.facet(TX,TZ,TR-.05,(i+.5)*2*PI/n), lit=i<9||i>17; if(lit){ F.bb(L,-w,w,0,1.2,-.05,.08,shade(pick(W),.05)); glaze(F,-w+.02,w-.02,1.2,TE-1.3,1,14,{warm:.2,fr:0,d:.02}); F.bb(L,-w-.04,-w+.05,1.2,TE-1.3,0,.16,BK); } else for(let j=0;j<12;j++) F.bb(L,-w+.01,w-.01,j*TE/12+.02,(j+1)*TE/12-.02,-.05,.1,shade(pick(W),.06)); [GE,UE-.6].forEach(y=>F.bb(L,-w-.01,w+.01,y,y+.55,0,.2,shade(pick(W),.05))); F.bb(L,-w-.01,w+.01,TE-1.3,TE,-.05,.1,shade(pick(W),.05)); F.bb(L,-w-.03,w+.03,TE,TE+.18,-.4,.24,[206,208,206]); }
    const B=[]; C.ringbox(B,TX,TZ,TE-.55,TR+.05,{h:.3,d:.08,n:20,q:[1,1,1],gap:.1}); mesh(B.map(e=>e[0]),m.team); add(cy(TR-.1,TR-.1,.1,24),m.deck,TX,TE+.05,TZ); L.push([bg([TX,TE,TZ],[TX,TE+1.1,TZ],.05,.03,6),RAIL]); }
  // ---------- deck, pool, planting ----------
  { deck(GX1+.05,DX1,UZ0+.2,PZ0-.3,.16,[206,202,192]); deck(GX1+.05,PX0-.3,PZ0-.3,DZ1,.16,[206,202,192]); deck(PX0-.3,DX1,PZ1+.3,DZ1,.16,[206,202,192]); block(PX0,PX1,PZ0,PZ1,0,.12,m.dark); add(GEO(PX1-PX0-.1,.05,PZ1-PZ0-.1),m.signG,(PX0+PX1)/2,.13,(PZ0+PZ1)/2); [[PX0-.3,PX1+.3,PZ0-.3,PZ0],[PX0-.3,PX1+.3,PZ1,PZ1+.3],[PX0-.3,PX0,PZ0,PZ1],[PX1,PX1+.3,PZ0,PZ1]].forEach(([a,b,c,d])=>bb(L,a,b,0,.3,c,d,W[1])); [0,1].forEach(k=>bb(L,DX1+k*.35,DX1+.35+k*.35,0,.16-k*.08,UZ0+1,UZ0+3,[200,198,192]));
    const G=[]; for(let z=GZ0+.4;z<1;z+=.7) bush(G,GX0-.45,0,z,.35,.7,.3,2); mesh(G,m.leaf); H.tufts([[GX1+1,GZ1+.4],[GX1+2.2,GZ1+.4]]); }
  mesh(L); mesh(N,m.sign);
} });
}
