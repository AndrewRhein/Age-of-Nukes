// Iranian gates, 1 × 6 tiles: ir-gate and ir-gate-open (in the citadel wall, ir-reinforced), ir-wall-gate and ir-wall-gate-open (in the brick wall, ir-wall).
// Kept from `gate`: two towers with lit guard rooms, a portal over the opening with lamps, two heavy sliding leaves on a ground rail that run into pockets in the
// towers, signal lights, hazard corners; the lighter gate between square piers with telescopic palisade leaves. Same length, opening, leaf sizes and joints.
// Iranian: round earth towers with merlons, tile and pointed windows; the portal is a flat pointed arch covered in tile with a raised middle and the board دروازه
// (gate); the leaves are walnut with brass bosses. The lighter gate stands between two short wind towers, its palisade in turquoise with brass tips.
// Every model runs along Z from -14.4 to +14.4 (ends flush). The opening is exactly |z| < 9.6. Both faces are the same.
{
// ---- citadel wall parts: THE SAME TEXT STANDS IN reinforced.js AND gate.js, change both together (metres, shared by every state) ----
const HL=2.4;                                   // half the segment length; ends at z = ±2.4
const TOE=.72, TW=2.35;                         // toe top and half width
const Y0=TOE, Y1=6.2, B0=1.98, T0=1.32;         // leaning core: from y0 (half width b0) to y1 (half width t0)
const hw=y=>B0+(y-Y0)*(T0-B0)/(Y1-Y0), LEAN=Math.atan((B0-T0)/(Y1-Y0));
const PAR=6.72, DECK=6.3;                       // top of the parapet, walkway
const MW=1.0, MH=1.1, MD=.44;                   // merlons in the bays: one to a bay, so 2.4 m apart, the buttress crowns between them
const BX=1.3, BR0=1.0, BR1=.66, BT=7.15;        // buttress towers: centre, radius at the foot and the head, head
const TEAM=5.0, TILE=5.62;                      // team strip, tile band
const PR=2.12, PT=1.94, PH=8.3;                 // corner tower: radius at the foot and the head, deck
const PI2=Math.PI*2;

const kit=(H,C)=>{
  const {bb,at,GEO,shade,pick,mesh,m,bg,R,J,PI,THREE,face}=H, {flip}=C, MUD=C.MUD, SM=C.soot(C.MUD), edge=z=>Math.abs(Math.abs(z)-HL)<1e-6;
  const lean=sd=>(u,v,k)=>[sd*(hw(v)+k*Math.cos(LEAN)),v+k*Math.sin(LEAN),u];           // map of a leaning face: u = z, v = y
  const onFace=(L,sd,y,h,z0,z1,d,o,q)=>L.push([at(GEO(d,h,z1-z0),sd*(hw(y)+o+d/2),y,(z0+z1)/2,0,0,sd*LEAN),q]);
  const HV=[[-1.2,0],[1.2,0]];
  const toe=(z0,z1,o={})=>{ [face('x',TW-.33),flip(face('x',-TW+.33))].forEach(F=>C.wall(F,z0,z1,0,TOE,'base',{k:.76,...o})); H.bx(-TW+.3,TW-.3,.01,TOE-.03,z0+.3,z1-.3,m.black); const L=[]; [1,-1].forEach(sd=>{ const n=Math.max(1,Math.round((z1-z0)/1.6)),w=(z1-z0)/n; for(let i=0;i<n;i++) bb(L,sd>0?1.7:-TW+.12,sd>0?TW-.12:-1.7,TOE-.06,TOE+.02,z0+i*w+.01,z0+(i+1)*w-.01,shade(pick(o.cols||C.BASE),.1)); }); mesh(L); };
  const endtoe=(z,o={})=>{ const e=Math.sign(z); C.wall(e>0?face('z',z-.33):flip(face('z',z+.33)),-TW+.33,TW-.33,0,TOE,'base',{k:.76,...o}); };
  // earth skin on both faces between z0 and z1, black core behind it
  const skin=(z0,z1,top=PAR,{cols=MUD,on}={})=>{ [1,-1].forEach(sd=>C.shell(lean(sd),z0,z1,TOE,top,{len:1.6,h:1.0,cols,v:.07,gap:0,rough:.035,k0:-.4,back:0,on:on&&((u,v)=>on(u,v,sd))})); };
  const core=(z0,z1,top)=>{ const g=new THREE.ExtrudeGeometry(new THREE.Shape([[-B0+.1,Y0-.05],[B0-.1,Y0-.05],[hw(top)-.1,top],[-hw(top)+.1,top]].map(p=>new THREE.Vector2(...p))),{depth:z1-z0,bevelEnabled:false}); g.translate(0,0,z0); H.add(g,m.black); };
  // the open end of a run, in earth (vanishes once a neighbour joins)
  const end=(z,top=PAR,cols=MUD)=>{ const e=Math.sign(z),L=[],n=Math.round((top-TOE)/.95),h=(top-TOE)/n; for(let j=0;j<n;j++){ const y0=TOE+j*h,y1=y0+h,w=hw((y0+y1)/2)-.02,k=3+(j%2); for(let i=0;i<k;i++) bb(L,-w+i*2*w/k,-w+(i+1)*2*w/k,y0,y1,e>0?z-.16-R()*.02:z,e>0?z:z+.16+R()*.02,shade(pick(cols),.07)); } mesh(L,C.MM()); };
  // half-round buttress tower at z on one side; at a tile edge only the half inside the tile is drawn
  const arc=(z,sd)=>{ const q=PI/2; return z<-HL+.1?(sd>0?[0,q]:[q,PI]):z>HL-.1?(sd>0?[-q,0]:[PI,PI+q]):(sd>0?[-q,q]:[q,PI+q]); };
  const butt=(z,{top=BT,cols=MUD,crown=1,burnt=0,sides=[1,-1],tile=1,on}={})=>sides.forEach(sd=>{ const [a0,a1]=arc(z,sd),M=C.conemap(sd*BX,z,BR0,BR1,TOE,BT),rr=y=>BR0+(BR1-BR0)*(y-TOE)/(BT-TOE); C.shell(M,a0*BR0,a1*BR0,TOE-.02,top,{len:.8,h:.95,cols,v:.07,gap:0,rough:.03,k0:-.5,back:0,on:on&&((u,v)=>on(u/BR0,v))}); if(burnt) return;
    const L=[]; L.push([at(new THREE.CylinderGeometry(rr(top)+.1,rr(top)+.02,.2,14,1,false,PI/2-a1,a1-a0),sd*BX,top,z),shade(pick(cols),.06)]); mesh(L,C.MM());
    if(tile){ const r=rr(TILE)+.12; C.tiles(C.cylmap(sd*BX,z,r),[a0*r,a1*r,TILE-.27,TILE+.27],{pat:'chain',size:.54,ny:1}); const E=[]; [-.33,.33].forEach(o=>E.push([at(new THREE.CylinderGeometry(r+.05,r+.05,.12,14,1,false,PI/2-a1,a1-a0),sd*BX,TILE+o,z),shade(C.CREAM[0],.04)])); mesh(E); }
    if(crown){ const Q=[],q=()=>shade(pick(cols),.09),c0=z<-HL+.1?0:-1,c1=z>HL-.1?0:1,w=1.02; [[1,0,.4],[.66,.4,.76],[.3,.76,1.12]].forEach(([k,u,v])=>bb(Q,sd>0?BX-.05:-BX-.5,sd>0?BX+.5:-BX+.05,top+.1+u,top+.1+v+.01,z+c0*w*k/2,z+c1*w*k/2,q())); mesh(Q,C.BM()); } });
  // parapet strip, walkway and the merlon of each bay
  const crown=(z0,z1,bays,{cols=MUD,mer=1,gone}={})=>{ const L=[]; [1,-1].forEach(sd=>{ const n=Math.max(1,Math.round((z1-z0)/1.2)),w=(z1-z0)/n; for(let i=0;i<n;i++) bb(L,sd>0?hw(PAR)-.42:-hw(PAR)-.1,sd>0?hw(PAR)+.1:-hw(PAR)+.42,PAR-.1,PAR+.08,z0+i*w,z0+(i+1)*w,shade(pick(cols),.06)); if(mer) bays.forEach(z=>[[1,0,.4],[.66,.4,.76],[.3,.76,1.1]].forEach(([k,u,v])=>{ const x=hw(PAR)+.04; bb(L,sd>0?x-MD:-x,sd>0?x:-x+MD,PAR+.08+u,PAR+.09+v,z-MW*k/2,z+MW*k/2,shade(pick(cols),.09)); })); }); const n=Math.round((z1-z0)/1.2),w=(z1-z0)/n; for(let i=0;i<n;i++) for(let j=0;j<2;j++) bb(L,-1.02+j*1.02+.01,j*1.02-.01,DECK-.1,DECK,z0+i*w+.01,z0+(i+1)*w-.01,shade(pick(C.STRAW),.08)); mesh(L,C.MM()); };
  // tile band, team strip in cream, slit and palm beams on both faces of the bay between z0 and z1
  const dress=(z0,z1,{tile=1,team=1,beams=1,slit=1}={})=>[1,-1].forEach(sd=>{ const L=[],K=[],T=[],E=[],c=(z0+z1)/2; if(tile){ onFace(K,sd,TILE,.66,z0,z1,.06,.03,[20,20,20]); C.tiles(lean(sd),[z0,z1,TILE-.27,TILE+.27],{pat:'chain',size:.54,ny:1,k:.12}); [-.33,.33].forEach(o=>onFace(E,sd,TILE+o,.12,z0,z1,.17,0,shade(C.CREAM[0],.05))); }
    if(team){ onFace(K,sd,TEAM,.34,z0,z1,.08,0,[20,20,20]); onFace(T,sd,TEAM,.28,z0+.02,z1-.02,.05,.08,[1,1,1]); [-.23,.23].forEach(o=>onFace(E,sd,TEAM+o,.13,z0,z1,.16,0,shade(C.CREAM[1],.05))); }
    if(slit){ onFace(K,sd,3.0,1.2,c-.15,c+.15,.06,.08,[10,9,8]); [-.23,.23].forEach(o=>onFace(E,sd,3.0,1.3,c+o-.08,c+o+.08,.18,0,shade(C.CREAM[1],.06))); onFace(E,sd,2.32,.14,c-.34,c+.34,.22,0,shade(C.CREAM[1],.06)); { const g=GEO(.18,.36,.36); g.rotateX(PI/4); E.push([at(g,sd*(hw(3.66)+.08),3.66,c,0,0,sd*LEAN),shade(C.CREAM[1],.06)]); } }
    if(beams) [c-.36,c+.36].forEach(z=>E.push([bg([sd*(hw(4.3)-.2),4.3,z],[sd*(hw(4.3)+.62),4.34,z],.085,.085,6),shade(pick(C.WALNUT),.15)])); if(K.length) mesh(K); if(T.length) mesh(T.map(e=>e[0]),m.team); if(E.length) mesh(E); });
  const mast=(z,y0=DECK,h=2.4)=>{ const L=[],Q=[],T=[],DK=[62,56,46]; L.push([bg([0,y0,z],[0,y0+h,z],.1,.07,8),C.CREAM[1]]); bb(L,-.24,.24,y0,y0+.14,z-.24,z+.24,DK); bb(L,-.66,.66,y0+h-.06,y0+h+.06,z-.07,z+.07,DK); for(const sd of [1,-1]){ bb(L,sd*.52-.18,sd*.52+.18,y0+h-.38,y0+h-.06,z-.26,z+.26,DK); Q.push([at(GEO(.05,.24,.42),sd*.71,y0+h-.24,z,0,0,sd*.5),[255,226,160]]); } bb(T,-.14,.14,y0+h-.95,y0+h-.5,z-.14,z+.14,[1,1,1]); mesh(L); mesh(Q,m.sign); mesh(T.map(e=>e[0]),m.team); };
  // broken earth: lumps over the whole thickness, cut to a ragged height
  const ragged=(z0,z1,hf)=>{ const L=[],n=Math.max(1,Math.round((z1-z0)/.6)),w=(z1-z0)/n; for(let i=0;i<n;i++) for(let j=0;j<4;j++){ const a=z0+i*w,top=hf(a+w/2,j)+J(.8); for(let y=TOE;y<top;y+=.7){ const W=hw(y+.35)-R()*.05; bb(L,-W+j*W/2,-W+(j+1)*W/2,y,Math.min(y+.71,top+.1),a,a+w,shade(pick(SM),.13)); } } mesh(L,C.MM()); };
  const merl=(p,r)=>C.lay(()=>{ const L=[]; [[1,0,.42],[.66,.42,.8],[.3,.8,1.15]].forEach(([k,u,v])=>bb(L,-.22,.22,u,v,-.55*k,.55*k,shade(pick(SM),.12))); mesh(L,C.MM()); },p,r);   // a merlon knocked off the crown
  const heap=(x0,x1,z0,z1,h,n,{ember=0,y0=0,tile=.08}={})=>{ const L=[],T=[],Q=[],HC=[...SM,...C.MUD.map(q=>q.map(v=>v*.86))]; for(let i=0;i<n;i++){ const u=R(),v=R(),f=Math.sin(PI*u)*Math.sin(PI*(.12+.76*v)),k=R(),w=k<.4?.7+R()*.7:.35+R()*.4,d=k<.4?.3+R()*.35:.2+R()*.3,l=k<.4?.6+R()*.5:.3+R()*.3,r=Math.hypot(w,l,d)*.5,x=x0+r+(x1-x0-2*r)*u,z=z0+r+(z1-z0-2*r)*v,y=y0+Math.max(d/2,h*f*(.35+R()*.6)),t=R()<tile; (t?T:L).push([at(t?GEO(.44,.1,.38):GEO(w,d,l),x,y+(t?.16:0),z,J(.8),R()*3,J(.8)),shade(pick(t?[...C.TURQ,...C.CREAM,...C.OCHRE]:HC),.24)]); if(R()<ember) Q.push([at(GEO(.34,.1,.26),x,y+.16,z,0,R()*3,0),[255,122,32]]); } mesh(L,C.MM()); if(T.length) mesh(T,C.TM()); if(Q.length) mesh(Q,m.sign); };
  const burn=(x0,x1,z0,z1,n=24)=>{ const L=[]; for(let i=0;i<n;i++){ const r=.35+R()*.6; L.push([at(new THREE.CylinderGeometry(r,r,.04,7),x0+r+(x1-x0-2*r)*R(),.02+i*.0005,z0+r+(z1-z0-2*r)*R(),0,R()*3,0),shade([46,42,36],.4)]); } mesh(L); };
  const pile=(x,y,z,{nx=2,ny=3,nz=4,cols=C.RAW,w=.5,h=.24,d=.34}={})=>{ const L=[]; bb(L,x-nx*w/2,x+nx*w/2,y,y+.1,z-nz*d/2,z+nz*d/2,[176,134,84]); for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) for(let k=0;k<nz;k++) bb(L,x+(i-nx/2)*w+.015,x+(i+1-nx/2)*w-.015,y+.1+j*h+.012,y+.1+(j+1)*h-.012,z+(k-nz/2)*d+.015,z+(k+1-nz/2)*d-.015,shade(pick(cols),.18)); mesh(L,C.BM()); };
  const board=(x,z,y=TOE-.05,ry=0)=>C.lay(()=>{ const L=[]; [-.5,.5].forEach(o=>bb(L,-.06,.06,0,1.9,o-.06,o+.06,[222,226,226])); mesh(L); H.bx(-.06,.08,1.0,1.9,-.64,.64,m.team); },[x,y,z],[0,ry,0]);
  const frameTop=(z0,z1,y,cols=C.RAW)=>{ const L=[],n=Math.round((z1-z0)/.6),w=(z1-z0)/n,W=hw(y)-.05; for(let i=0;i<n;i++) for(let j=0;j<4;j++) bb(L,-W+j*W/2+.01,-W+(j+1)*W/2-.01,y-.2,y+R()*.08,z0+i*w+.01,z0+(i+1)*w-.01,shade(pick(cols),.12)); mesh(L,C.BM()); };
  return {lean,onFace,toe,endtoe,skin,core,end,butt,crown,dress,mast,ragged,heap,burn,pile,board,frameTop,merl,SM};
};
// ---- end of the citadel text ----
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

// ---------- the gates (metres) ----------
const GL=14.4, OP=9.6, CZ=12;                    // half length, half opening, middle of the end tile
const GR0=2.16, GR1=1.98, GH=9.4;                // gate tower: radius at the foot and the head, deck
const SILL=.1, LT=.15, LY0=.42, LY1=5.9, LL=9.6, LS=4.4;   // sill; leaf half thickness, bottom, top, length shut and run back: as in `gate`
const JX=1.6, JZ0=9.6, JZ1=12, JH=7.3, PL=5, PB=4.7, PO=4.75;   // wall gate: pier half depth, z range, height; palisade section shut, second section start, run back
const AX=.6, AW=19.2, AT=9.3, WT=10.2, MT=12.5, MZ=4.4, TB=.6;  // portal arch: half depth, span, tip, top of the wings, top and half width of the raised middle, border
const rg=y=>GR0+(GR1-GR0)*y/GH;
const DK=[58,54,46], BRASS=[186,140,66], LAMP=[255,226,160], HZ=i=>i%2?[26,24,22]:[226,170,38];
const JAMB=1.22, JT=7.0;                         // brick jamb of the opening in front of the tower: half depth, height

const parts=(H,C)=>{
  const {bb,at,bg,GEO,shade,pick,mesh,m,R,J,PI,THREE,face}=H, {flip}=C, K=kit(H,C), W=bwall(H,C), SM=C.soot(C.MUD), SB=C.soot(C.BUFF);
  const two=(l,x0,x1,y0,y1,z0,z1,q)=>{ bb(l,x0,x1,y0,y1,z0,z1,q); bb(l,-x1,-x0,y0,y1,z0,z1,q); };
  // draw something written for the +z end at both ends (or at one)
  const ends=(fn,which=[1,-1])=>which.forEach(sz=>C.lay(()=>fn(sz),[0,0,0],[0,sz>0?0:PI,0]));
  // apron in panels, ground rail into both pockets, painted hazard edges, road studs
  const sill=(op,{rail=1,paint=1,burnt=0}={})=>{ const L=[],Q=[],n=8; for(let i=0;i<n;i++) for(const x of [-1,1]){ const za=-op+i*2*op/n,zb=za+2*op/n; bb(L,x>0?.03:-2.21,x>0?2.21:-.03,0,SILL,za+.03,zb-.03,shade(burnt?[104,96,82]:pick(C.CONCS),.08)); }
    if(rail){ bb(L,-.22,.22,SILL,SILL+.03,-op-.3,op+.3,[96,98,92]); bb(L,-.06,.06,SILL+.03,SILL+.13,-op-.3,op+.3,[170,168,154]); }
    if(paint) for(const x of [-1,1]){ const k=Math.round(2*op/.6); for(let i=0;i<k;i++) bb(L,x>0?1.69:-1.99,x>0?1.99:-1.69,SILL,SILL+.02,-op+i*2*op/k,-op+(i+1)*2*op/k,HZ(i)); for(let i=0;i<9;i++){ const z=-op+.9+i*(2*op-1.8)/8; bb(Q,x*.75-.08,x*.75+.08,SILL,SILL+.04,z-.05,z+.05,[255,230,150]); } } mesh(L); if(Q.length) mesh(Q,m.sign); };
  // a short piece of the citadel wall between the tower and the tile edge, so a neighbour's half buttress is completed
  const stub=({y=PAR,raw=0,done=1,burnt=0}={})=>C.lay(()=>{ const A=HL-1.2,cols=raw?C.RAW:burnt?SM:C.MUD,tq=burnt?{cols:C.soot(C.BASE)}:{}; K.toe(A,HL,tq); K.endtoe(HL,tq); if(burnt){ K.ragged(A,HL,()=>y); K.butt(HL,{cols,burnt:1,top:y+.6,on:(a,v)=>v<y+.4-Math.abs(Math.sin(a*4))*.8}); return; } K.core(A,HL-.2,y-.5); K.skin(A,HL,y,{cols}); K.end(HL,y,cols); K.butt(HL,done&&!raw?{}:{top:Math.min(BT,y+.4),cols,crown:0,tile:0}); if(done&&!raw){ K.crown(A,HL,[]); K.dress(A,HL-BR1,{beams:0,slit:0}); } else K.frameTop(A,HL,y-.02); },[0,0,CZ]);
  // pointed windows round a tower: [angles], middle y. lit
  const ringwins=(rad,ys,n,w=.72,h=1.25,{burnt=0,a0=0}={})=>{ const L=[],K2=[],G=[]; ys.forEach(y=>{ for(let i=0;i<n;i++){ const a=a0+i/n*2*PI,r=rad(y)+.03,p=(o,yy,d)=>[Math.cos(a)*(r+d)-Math.sin(a)*o,yy,CZ+Math.sin(a)*(r+d)+Math.cos(a)*o],q=()=>shade(burnt?[120,106,84]:pick(C.CREAM),.05); const dia=s=>GEO(.14,s,s).applyMatrix4(new THREE.Matrix4().makeRotationX(PI/4));
      L.push([at(dia((w+.36)*.707),...p(0,y+h/2,.02),0,-a,0),q()],[at(GEO(.2,h,w+.36),...p(0,y,.0),0,-a,0),q()],[at(GEO(.34,.14,w+.5),...p(0,y-h/2-.06,.03),0,-a,0),q()]); K2.push([at(dia(w*.707),...p(0,y+h/2,.05),0,-a,0),[14,12,10]],[at(GEO(.2,h,w),...p(0,y,.04),0,-a,0),[14,12,10]]); if(!burnt) for(const o of [-1,1]) for(let j=0;j<2;j++) G.push([at(GEO(.2,h/2-.08,w/2-.07),...p(o*w/4,y-h/4+j*h/2,.06),0,-a,0),shade(pick(j?C.ORO:H.WARM),.1)]); } }); mesh(L); mesh(K2); if(G.length) mesh(G,m.pane); };
  // round gate tower: earth on a stone foot, tile bands, slits, a guard room with pointed windows, merlons
  const tower=({top=GH,raw=0,done=1,lim=0,mast=0,core=2.8}={})=>{ const M=C.conemap(0,CZ,GR0,GR1,0,GH),cols=raw?C.RAW:lim?SM:C.MUD; C.shell(C.conemap(0,CZ,GR0+.14,GR0+.1,0,.75),0,PI2*(GR0+.14),0,.75,{len:1.3,h:.38,cols:lim?C.soot(C.BASE):C.BASE,closed:1,k0:-.3});
    C.shell(M,0,PI2*GR0,.7,top,{len:lim?1.0:1.6,h:lim?.62:1.05,cols,v:lim?.14:.07,gap:0,rough:lim?.12:.04,k0:lim?-.95:-.45,closed:1,back:0,on:lim?(u,v)=>v<lim(u/GR0):null}); H.add(H.cy(rg(lim?3:top)-(lim?.6:.12),GR0-.3,lim?core:top-.1,20),lim?m.dark:m.black,0,lim?core/2:(top-.1)/2+.0,CZ); if(lim||raw&&!done){ if(raw) mesh([[at(H.cy(rg(top)-.1,rg(top)-.1,.16,22),0,top,CZ),C.CONCS[0]]]); return; }
    const band=(y,h)=>{ const r=rg(y)+.14; C.tiles(C.cylmap(0,CZ,r),[0,PI2*r,y-h/2,y+h/2],{pat:'chain',size:h,ny:1}); const E=[]; [-1,1].forEach(o=>C.hoop(E,0,CZ,y+o*(h/2+.07),.14,r+.07,C.CREAM[0],.25)); mesh(E); }; band(6.35,.72); band(1.75,.6); C.teamring(0,CZ,rg(5.65)+.06,5.65,{h:.34}); ringwins(rg,[7.95],10); ringwins(rg,[3.6],4,.34,1.0,{a0:0});
    const L=[]; L.push([at(H.cy(GR1+.2,GR1+.06,.34,26),0,GH,CZ),shade(C.MUD[1],.05)],[at(H.cy(GR1-.2,GR1-.2,.1,22),0,GH+.2,CZ),shade(C.STRAW[0],.05)]); for(let i=0;i<14;i++){ const a=(i+.5)/14*PI2,r=rg(4.8); L.push([bg([Math.cos(a)*(r-.2),4.8,CZ+Math.sin(a)*(r-.2)],[Math.cos(a)*(r+.28),4.83,CZ+Math.sin(a)*(r+.28)],.085,.085,6),shade(pick(C.WALNUT),.15)]); } mesh(L);
    C.shell(C.cylmap(0,CZ,GR1+.02),0,PI2*GR1,GH+.15,GH+.7,{len:1.2,h:.55,cols:C.MUD,v:.07,gap:0,k0:-.4,closed:1,back:0}); C.merlonring(0,CZ,GR1+.12,GH+.7,{w:1.22,h:1.1,d:.46,cols:C.MUD});
    if(mast){ const Q=[],y0=GH+.2; Q.push([bg([0,y0,CZ],[0,y0+3.6,CZ],.1,.05,6),C.CREAM[1]]); bb(Q,-.5,.5,y0+2.5,y0+2.6,CZ-.04,CZ+.04,DK); mesh(Q); H.bx(-.2,.2,y0+2.75,y0+3.2,CZ-.2,CZ+.2,m.team); mesh([[at(GEO(.16,.16,.16),0,y0+3.65,CZ),[255,60,40]]],m.sign); }
    else { const Q=[],G=[]; for(const x of [-1,1]){ Q.push([bg([x*.7,GH+.2,CZ],[x*.7,GH+1.9,CZ],.07,.06,6),C.CREAM[1]]); bb(Q,x*.7-.26,x*.7+.26,GH+1.8,GH+2.15,CZ-.34,CZ+.34,DK); G.push([at(GEO(.05,.28,.52),x*.98,GH+1.96,CZ,0,0,x*.5),LAMP]); } mesh(Q); mesh(G,m.sign); } };
  // brick jamb of the opening with the leaf pocket, rollers, hazard corners and signal lights
  const jamb=({top=JT,raw=0,fit=1,signal='red',burnt=0}={})=>{ const L=[],Q=[],B=[],cols=raw?C.RAW:burnt?SB:C.BUFF,z1=OP+1.1; W.courses(L,flip(face('z',OP+.0)),-JAMB,JAMB,.6,top,-.9,0,{cols}); for(const x of [-1,1]) W.courses(L,x>0?face('x',JAMB):flip(face('x',-JAMB)),OP,z1,.6,top,-.6,.02,{cols}); for(const [a,b] of [[-JAMB-.12,0],[0,JAMB+.12]]) bb(L,a+.01,b-.01,0,.62,OP-.12,z1,shade(pick(burnt?C.soot(C.BASE):C.BASE),.08)); bb(L,-JAMB-.02,JAMB+.02,top-.1,top,OP+.02,z1,shade(pick(cols),.08)); mesh(L,C.BM()); if(!fit) return;
    bb(B,-.3,.3,SILL,LY1+.25,OP-.05,OP+.02,[12,11,10]); const T=[]; for(const x of [-.38,.38]) bb(T,x-.08,x+.08,SILL,LY1+.35,OP-.1,OP+.02,C.CREAM[1]); bb(T,-.46,.46,LY1+.27,LY1+.43,OP-.12,OP+.02,C.CREAM[0]); for(const y of [1.1,LY1-.2]) for(const x of [-.24,.24]) bb(T,x-.07,x+.07,y-.17,y+.17,OP-.22,OP-.06,DK);
    for(const x of [-1,1]){ for(let i=0;i<6;i++) bb(T,x>0?JAMB-.34:-JAMB-.1,x>0?JAMB+.1:-JAMB+.34,.72+i*.48,.72+(i+1)*.48,OP-.1,OP+.1,HZ(i)); } for(const x of [-.72,.72]){ bb(T,x-.18,x+.18,3.9,4.8,OP-.22,OP-.02,DK); bb(Q,x-.12,x+.12,4.45,4.67,OP-.25,OP-.2,signal==='red'?[230,40,28]:[60,60,56]); bb(Q,x-.12,x+.12,4.03,4.25,OP-.25,OP-.2,signal==='green'?[60,230,90]:[52,60,56]); } mesh(B); mesh(T); mesh(Q,m.sign); };
  // heavy sliding leaf from z = a to a + LL: iron frame, walnut boards with brass bosses, hazard stripes on the bottom rail and leading stile, team strip
  const leaf=(L,T,a,{len=LL,burnt=0}={})=>{ const b=a+len,FR=burnt?[44,40,36]:[70,60,46],n=Math.round(len/.52),B=LT+.09; bb(L,-LT,LT,LY0,LY0+.32,a,b,FR); bb(L,-LT,LT,LY1-.3,LY1,a,b,FR); bb(L,-LT,LT,LY0,LY1,a,a+.22,FR); bb(L,-LT,LT,LY0,LY1,b-.22,b,FR); bb(L,-LT+.03,LT-.03,LY0,LY1,a,b,[34,28,22]);
    for(let i=0;i<n;i++){ const z0=a+.22+i*(len-.44)/n,z1=z0+(len-.44)/n; for(const [y0,y1] of [[LY0+.32,2.2],[2.42,4.0],[4.22,LY1-.3]]) two(L,LT-.02,LT+.05,y0+.02,y1-.02,z0+.02,z1-.02,shade(burnt?pick([[64,50,38],[52,42,34]]):pick([[124,78,44],[112,69,39],[136,87,50]]),.14)); } for(const y of [2.31,4.11]) two(L,LT-.02,LT+.08,y-.11,y+.11,a,b,shade(burnt?FR:[154,112,56],.05));
    const k=Math.round(len/1.05); if(!burnt) for(let i=0;i<k;i++) for(const y of [1.45,2.31,3.2,4.11,4.9]) two(L,LT+.03,B+.05,y-.13,y+.13,a+(i+.5)*len/k-.13,a+(i+.5)*len/k+.13,BRASS);
    const h=Math.round(len/.6); for(let i=0;i<h;i++) two(L,LT,LT+.04,LY0+.04,LY0+.28,a+i*len/h,a+(i+1)*len/h,HZ(i)); for(let i=0;i<9;i++) two(L,LT,LT+.07,LY0+.32+i*(LY1-LY0-.62)/9,LY0+.32+(i+1)*(LY1-LY0-.62)/9,a+.02,a+.2,HZ(i)); if(!burnt) two(T,LT+.02,LT+.05,LY1-.23,LY1-.07,a+.34,b-.34,[1,1,1]);
    for(const z of [a+.7,b-.7]){ L.push([at(new THREE.CylinderGeometry(.2,.2,.18,12),0,SILL+.2,z,0,0,PI/2),[40,42,44]]); bb(L,-.12,.12,SILL+.2,LY0+.05,z-.25,z+.25,DK); } };
  const putleaf=(a,o)=>{ const L=[],T=[]; leaf(L,T,a,o); mesh(L); if(T.length) mesh(T.map(e=>e[0]),m.team); };

  // ---- the portal: a flat pointed arch over the whole opening, tiled, with a raised middle that carries the board ----
  const hd=C.headline('persian',AW,AT,2.9), roof=z=>Math.abs(z)<MZ?MT:WT;
  const arch=({z0=-OP,z1=OP,raw=0,tiled=1,burnt=0,sign=1,crown=1,lamps=1,cols}={})=>{ const N=Math.max(4,Math.round((z1-z0)/.4)),w=(z1-z0)/N,L=[],c0=cols||(raw?C.RAW:burnt?SB:C.BUFF),tq=tiled&&!raw,Tt=u=>u<z0+(z1-z0)*tiled;
    for(let i=0;i<N;i++){ const a=z0+i*w,b=a+w,yb=hd.yy((a+b)/2),yt=roof((a+b)/2); bb(L,-AX+.02,AX-.02,yb,yt-.02,a,b,shade(pick(c0),.1)); if(!tq||!Tt((a+b)/2)) for(const sd of [1,-1]){ const n=Math.max(1,Math.round((yt-yb)/.42)); for(let j=0;j<n;j++) bb(L,sd>0?AX-.05:-AX-.05-R()*.03,sd>0?AX+.05+R()*.03:-AX+.05,yb+(yt-yb)*j/n+.012,yb+(yt-yb)*(j+1)/n-.012,a+(j%2)*.0+.01,b-.01,shade(pick(c0),.16)); } } mesh(L,C.BM());
    for(const F of [face('x',AX),flip(face('x',-AX))]){ const M=C.fmap(F,.0),E=[],on=burnt?u=>u<z0+(z1-z0)*tiled:Tt; if(tq){ const P=[],bo=TB; for(let i=0;i<N;i++){ const a=z0+i*w,b=a+w,yt=roof((a+b)/2)-bo,ya=hd.yy(a),yb=hd.yy(b); if(yt-Math.max(ya,yb)>.05) P.push([[a,ya],[b,yb],[b,yt],[a,yt]]); } C.tiles(M,{polys:P,box:[z0,z1,6.2,MT-bo]},{pat:'star',size:1.7,on,burnt}); const bnd=(a,b,y)=>{ a=Math.max(a,z0); b=Math.min(b,z1); if(b-a>.3) C.tiles(M,[a,b,y-bo,y],{pat:'chain',size:bo,ny:1,k:.07,on,burnt}); }; bnd(-MZ,MZ,MT); bnd(-OP,-MZ,WT); bnd(MZ,OP,WT); [[-MZ,0],[MZ-bo,0]].forEach(([a])=>{ if(a>=z0&&a+bo<=z1) C.tiles(M,[a,a+bo,WT-.1,MT-bo],{pat:'chain',size:bo,nx:1,k:.07,on,burnt}); });
        const li=(a,b,y0,y1)=>{ a=Math.max(a,z0); b=Math.min(b,z1); if(b-a>.02&&on((a+b)/2)) F.bb(E,a,b,y0,y1,0,.15,shade(burnt?C.soot(C.CREAM)[0]:pick(C.CREAM),.05)); }; for(let i=0;i<8;i++){ const a=-MZ+bo+i*(2*MZ-2*bo)/8; li(a,a+(2*MZ-2*bo)/8-.02,MT-bo-.12,MT-bo); } [-1,1].forEach(s=>{ for(let i=0;i<4;i++){ const a=MZ+i*(OP-MZ)/4,b=a+(OP-MZ)/4-.02; s>0?li(a,b,WT-bo-.12,WT-bo):li(-b,-a,WT-bo-.12,WT-bo); } li(s*(MZ-.06)-.08,s*(MZ-.06)+.08,WT,MT); li(s*(MZ-bo)-.06,s*(MZ-bo)+.06,WT-.2,MT-bo); }); }
      const RB=[],RT=[]; for(let i=0;i<N;i++){ const a=z0+i*w,b=a+w; F.bar(RB,[a,hd.yy(a)+.12],[b,hd.yy(b)+.12],.26,.4,shade(raw?pick(C.RAW):burnt?pick(SB):pick(C.CREAM),.06)); if(tq&&Tt((a+b)/2)&&!burnt) F.bar(RT,[a,hd.yy(a)+.4],[b,hd.yy(b)+.4],.26,.24,shade(pick(C.TURQ),.08)); } mesh([...E,...RB]); if(RT.length) mesh(RT,C.TM());
      if(tq&&!burnt&&tiled===1){ [[-OP+.35,-MZ-.1],[MZ+.1,OP-.35]].forEach(([a,b])=>C.teamline(F,a,b,WT+.18,{h:.3,d:.1})); C.teamline(F,-MZ,MZ,MT+.18,{h:.3,d:.1}); if(sign) C.hsign(C.off(F,.1),0,11.05,'دروازه',{size:1.22,pad:.3}); } }
    if(!burnt){ const Q=[]; [[-OP+.3,-MZ,WT],[-MZ,MZ,MT],[MZ,OP-.3,WT]].forEach(([a,b,y])=>{ a=Math.max(a,z0); b=Math.min(b,z1); if(b-a<.5) return; const n=Math.round((b-a)/1.3); for(let i=0;i<n;i++) bb(Q,-AX-.16,AX+.16,y+(tq?.38:0),y+(tq?.52:.14),a+(b-a)*i/n+.01,a+(b-a)*(i+1)/n-.01,shade(pick(raw?C.RAW:C.CREAM),.05)); bb(Q,-AX+.02,AX-.02,y-.05,y+.4,a,b,shade(pick(c0),.05)); if(crown&&tq&&tiled===1) C.merlons(face('x',.36),a,b,y+.5,{w:1.12,h:1.0,d:.72,step:1.3,cols:C.BUFF}); }); mesh(Q); }
    if(lamps&&!burnt&&!raw){ const Q=[],G=[]; for(const z of [-6.8,-3.4,3.4,6.8]){ const y=hd.yy(z); bb(Q,-.03,.03,6.95,y,z-.03,z+.03,BRASS); bb(Q,-.24,.24,6.9,7.0,z-.24,z+.24,BRASS); bb(G,-.17,.17,6.45,6.9,z-.17,z+.17,[255,220,140]); bb(Q,-.24,.24,6.36,6.45,z-.24,z+.24,BRASS); } mesh(Q); mesh(G,m.sign); } };
  // timber centring the arch is built on: posts on the apron, ribs along the arch line
  const centring=(z0=-OP,z1=OP)=>{ const L=[],q=()=>shade(pick(C.WOOD),.18),n=16,w=(z1-z0)/n; for(const x of [-AX,AX]){ for(let i=0;i<n;i++){ const a=z0+i*w,b=a+w; L.push([bg([x,hd.yy(a)-.14,a],[x,hd.yy(b)-.14,b],.1,.1,4),q()]); if(i%2===0&&i) L.push([bg([x,SILL,a],[x,hd.yy(a)-.2,a],.11,.11,5),q()]); if(i%4===0&&i) L.push([bg([x,3.4,a],[x,hd.yy(a+2*w)-.3,a+2*w],.07,.07,4),q()],[bg([x,3.4,a],[x,hd.yy(a-2*w)-.3,a-2*w],.07,.07,4),q()]); } L.push([bg([x,3.4,z0+.3],[x,3.4,z1-.3],.08,.08,4),q()]); } for(let i=0;i<=24;i++){ const z=z0+(z1-z0)*i/24; bb(L,-AX-.2,AX+.2,hd.yy(z)-.12,hd.yy(z)-.04,z-.17,z+.17,q()); } mesh(L); };

  // ---- the lighter gate: a short wind tower as gate pier ----
  // y: height built so far (raw brick), burnt: broken off at y
  const pier=({y=0,burnt=0,fit=1,signal='red'}={})=>{ const zm=(JZ0+JZ1)/2, L=[]; const HX=[[-JX-.16,0],[0,JX+.16]]; for(const [a,b] of HX) for(const [c,d] of [[JZ0-.12,zm],[zm,JZ1]]) bb(L,a+.012,b-.012,0,BW.foot,c+.012,d-.012,shade(pick(burnt?C.soot(C.BASE):C.BASE),.08)); mesh(L); const o={x0:-JX+.1,x1:JX-.1,z0:JZ0+.1,z1:JZ1-.06};
    if(burnt){ const Q=[]; for(let i=0;i<7;i++) for(let j=0;j<5;j++){ const a=-JX+.1+i*(2*JX-.2)/7,c=JZ0+.1+j*2.24/5,ed=i===0||i===6||j===0||j===4,t=y+(ed?.9*Math.sin(i*1.4+j)+J(.6):-.9+J(.5)); for(let v=BW.foot;v<t;v+=.4) bb(Q,a+.012,a+(2*JX-.2)/7-.012,v,Math.min(v+.39,t+.1),c+.012,c+2.24/5-.012,shade(pick(SB),.22)); } mesh(Q,C.BM()); return; }
    if(y){ C.box(o,BW.foot,y,'buff',{k:.62,cols:C.RAW}); mesh([[at(GEO(2*JX-.3,.14,2.1),0,y,zm),shade(C.RAW[1],.05)]]); return; }
    C.badgir(0,zm,JH+1.0,{w:2*JX-.2,d:JZ1-JZ0-.14,y0:BW.foot,kind:'buff',slots:2,head:.3,k:.75}); { const Q=[],G=[]; C.paving(Q,{x0:-1.45,x1:1.45,z0:zm-1.05,z1:zm+1.05},JH+1.1,JH+1.17,{t:1.0,cols:C.STRAW}); Q.push([at(new THREE.CylinderGeometry(.2,.26,.2,10),0,JH+1.26,zm),BRASS]); G.push([at(new THREE.CylinderGeometry(.15,.15,.32,10),0,JH+1.5,zm),[255,170,40]]); mesh(Q); mesh(G,m.sign); } for(const F of [face('x',JX-.1),flip(face('x',-JX+.1))]){ C.archwins(F,[[zm,1.35]],1.1,2.5,{fill:'lattice',q:C.TURQ,nx:2,rw:.18}); C.teamline(F,JZ0+.08,JZ1-.06,4.75,{h:.3,d:.12}); W.lamp(C.off(F,.06),JZ0+.32,3.2); W.lamp(C.off(F,.06),JZ1-.32,3.2); }
    if(!fit) return; const B=[],T=[],Q=[]; bb(B,-.42,.42,SILL,LY1-.8,JZ0-.05,JZ0+.12,[12,11,10]); for(const x of [-.5,.5]) bb(T,x-.08,x+.08,SILL,LY1-.75,JZ0-.1,JZ0+.12,C.CREAM[1]); bb(T,-.58,.58,LY1-.8,LY1-.65,JZ0-.12,JZ0+.12,C.CREAM[0]); for(const x of [-1,1]) for(let i=0;i<6;i++) bb(T,x>0?JX-.42:-JX-.0,x>0?JX+.0:-JX+.42,BW.foot+i*.45,BW.foot+(i+1)*.45,JZ0-.08,JZ0+.12,HZ(i)); for(const x of [-.92,.92]){ bb(T,x-.17,x+.17,3.5,4.3,JZ0-.14,JZ0+.1,DK); bb(Q,x-.1,x+.1,3.98,4.18,JZ0-.17,JZ0-.12,signal==='red'?[230,40,28]:[60,60,56]); bb(Q,x-.1,x+.1,3.6,3.8,JZ0-.17,JZ0-.12,signal==='green'?[60,230,90]:[52,60,56]); } mesh(B); mesh(T); mesh(Q,m.sign); };
  // telescopic palisade section, in turquoise with brass tips; x: which of the two tracks
  const palisade=(L,T,a,len,side,burnt=0)=>{ const b=a+len,x=side*.17,FR=burnt?[48,52,48]:[20,96,94],P=burnt?[[58,66,60],[50,54,50]]:[[52,158,146],[44,146,136],[64,170,156]]; bb(L,x-.07,x+.07,LY0,LY0+.26,a,b,FR); bb(L,x-.07,x+.07,4.45,4.65,a,b,FR); bb(L,x-.07,x+.07,LY0,4.65,a,a+.14,FR); bb(L,x-.07,x+.07,LY0,4.65,b-.14,b,FR); bb(L,x-.06,x+.06,2.4,2.55,a,b,FR);
    const n=Math.round(len/.26); for(let i=1;i<n;i++){ const z=a+i*len/n; bb(L,x-.05,x+.05,LY0+.26,4.45,z-.045,z+.045,shade(pick(P),.1)); bb(L,x-.05,x+.05,4.65,4.95,z-.03,z+.03,burnt?P[1]:BRASS); } for(let i=0;i<6;i++){ const za=a+i*len/6; bb(L,x-.09,x+.09,LY0+.03,LY0+.23,za,za+len/6,HZ(i)); }
    const k=Math.round(len/1.6); for(let i=0;i<k;i++){ const c=a+.14+(i+.5)*(len-.28)/k,s=(len-.28)/k/2-.05; for(const sd of [1,-1]) L.push(...[[0,1.0],[PI/4,1.0]].map(([t,f])=>{ const g=GEO(.05,1.0*f,1.0*f); g.rotateX(t); return [at(g,x+sd*.06,1.56,c),shade(burnt?P[0]:C.CREAM[0],.05)]; }),...[[0,.8],[PI/4,.8]].map(([t,f])=>{ const g=GEO(.05,f,f); g.rotateX(t); return [at(g,x+sd*.08,1.56,c),shade(burnt?P[1]:C.TEAL[0],.05)]; })); }
    if(!burnt) bb(T,x-.1,x+.1,4.48,4.62,a+.24,b-.24,[1,1,1]); for(const z of [a+.5,b-.5]) L.push([at(new THREE.CylinderGeometry(.16,.16,.14,12),x,SILL+.16,z,0,0,PI/2),[40,42,44]]); };
  const putpal=(...a)=>{ const L=[],T=[]; palisade(L,T,...a); mesh(L); if(T.length) mesh(T.map(e=>e[0]),m.team); };
  return {K,W,ends,sill,stub,tower,jamb,putleaf,arch,centring,pier,putpal,SM,SB};
};

// ---------- the gate in the citadel wall. open: the leaves run back into the pockets, the lights go green ----------
const gateModel=(H,open)=>{ const C=IR(H), G=parts(H,C); G.sill(OP); G.ends(sz=>{ G.stub(); G.tower({mast:sz>0}); G.jamb({signal:open?'green':'red'}); open?G.putleaf(OP,{len:LS}):G.putleaf(0); }); G.arch(); };

registerBuilding({ id:'ir-gate', name:'Iranian Gate', role:'Lets friendly units through the wall · 1 × 6 tiles', dist:46, ty:4.6, seed:46,
build(H){ gateModel(H,false); },

// 1: apron cast, the round towers begun in raw brick, bricks and tiles on the apron
build1(H){ const C=IR(H), G=parts(H,C); G.sill(OP,{rail:0,paint:0}); G.ends(sz=>{ G.stub({y:1.5,raw:1,done:0}); G.tower({top:sz>0?2.6:2.0,raw:1,done:0}); G.jamb({top:1.7,raw:1,fit:0}); }); G.W.pile(-.4,SILL,-3.2,{nx:4,nz:7,ny:4}); G.W.pile(.3,SILL,1.4,{nx:4,nz:6,ny:3,cols:[...C.TURQ,...C.CREAM]}); G.W.pile(-.2,SILL,5.6,{nx:4,nz:6,ny:3}); C.lay(()=>H.siteboard(0,0,0),[1.9,SILL,-7.4]); },

// 2: one tower up to the guard room, the other half way inside a scaffold, the timber centring of the arch standing, first bricks on it
build2(H){ const C=IR(H), G=parts(H,C); G.sill(OP,{rail:0,paint:0}); G.ends(sz=>{ G.stub({y:sz>0?5.4:3.6,raw:1,done:0}); G.tower({top:sz>0?8.6:5.4,raw:1,done:0}); G.jamb({top:sz>0?JT:5.0,raw:1,fit:0}); }); G.centring(); G.arch({z0:5.6,z1:OP,raw:1,lamps:0}); H.scaffold(H.face('x',1.2),-GL+.4,-OP-.4,6.2,0); C.lay(()=>H.siteboard(0,0,0),[1.9,SILL,1.8]); },

// 3: towers finished, the arch closed and half of it tiled, rail laid, no leaves yet
build3(H){ const C=IR(H), G=parts(H,C); G.sill(OP,{paint:0}); G.ends(sz=>{ G.stub(sz>0?{}:{raw:1,done:0}); G.tower({}); G.jamb({signal:'off'}); }); G.arch({tiled:.55,lamps:0}); { const L=[]; for(const z of [-6.6,-3.2]) for(const x of [-.5,.5]) L.push([H.bg([x,SILL,z],[x,8.6-Math.abs(z)*.25,z],.1,.1,5),[176,134,84]]); H.mesh(L); } H.scaffold(H.face('x',.75),-9.0,-4.6,8.4,.05); C.lay(()=>H.siteboard(0,0,0),[1.9,SILL,1.6]); },

// 1: just hit: the towers torn open, the arch broken in the middle, its tiled centre on the apron, one leaf burnt and bent over
destroyed1(H){ const C=IR(H), G=parts(H,C); G.W.burn(-2.3,2.3,-GL,GL,60); G.sill(OP,{paint:0,burnt:1}); G.ends(sz=>{ G.stub({y:sz>0?4.8:3.0,burnt:1}); G.tower({lim:a=>(sz>0?8.6:6.4)-3.2*Math.max(0,Math.cos(a-(sz>0?.4:PI2/2+.3)))-Math.abs(Math.sin(a*2.4+1))*.7}); G.jamb({top:sz>0?6.6:4.6,fit:0,burnt:1}); });
  G.arch({z0:5.0,z1:OP,burnt:1}); C.lay(()=>C.lay(()=>G.arch({z0:-3.6,z1:3.4,burnt:1}),[0,-8.6,0]),[.9,.55,-1.2],[0,.1,.95]); H.bx(GR0-.0,GR0+.1,4.4,4.7,CZ-.6,CZ+.6,H.m.team); C.lay(()=>G.putleaf(0,{burnt:1}),[0,.1,0],[0,0,.34]); G.W.heap(-1.5,1.5,CZ-1.6,CZ+1.6,1.6,50,{y0:4.0,ember:.06}); G.W.heap(-1.5,1.5,-CZ-1.6,-CZ+1.6,1.6,50,{y0:2.4,ember:.06}); G.W.heap(-2.3,2.3,-OP,-3.2,1.5,110,{ember:.05,tile:.2}); G.W.heap(-2.3,2.3,3.2,OP,1.1,90,{tile:.2}); },

// 2: two stumps and heaps, a piece of the tiled arch across the apron, no team colour
destroyed2(H){ const C=IR(H), G=parts(H,C); G.W.burn(-2.3,2.3,-GL,GL,60); G.sill(OP,{rail:0,paint:0,burnt:1}); G.ends(sz=>{ G.stub({y:1.4,burnt:1}); G.tower({lim:a=>2.3-1.0*Math.cos(a-.6)-Math.abs(Math.sin(a*2.4+1))*.5,core:.9}); }); C.lay(()=>C.lay(()=>G.arch({z0:-3.4,z1:3.2,burnt:1}),[0,-8.8,0]),[1.0,.45,.6],[0,-.12,1.25]);
  G.W.heap(-1.9,1.9,CZ-2,CZ+2,1.6,70,{y0:.5}); G.W.heap(-1.9,1.9,-CZ-2,-CZ+2,1.6,70,{y0:.5}); G.W.heap(-2.3,2.3,-OP,-2.8,.9,90,{tile:.2}); G.W.heap(-2.3,2.3,3.4,OP,.9,90,{tile:.2}); }
});

registerBuilding({ id:'ir-gate-open', name:'Iranian Gate (open)', role:'Gate with the leaves run back into the towers · 1 × 6 tiles', dist:46, ty:4.6, seed:46,
build(H){ gateModel(H,true); }});

// ---------- the gate in the brick wall. open: both telescopic leaves run back into the piers ----------
const wallGateModel=(H,open)=>{ const C=IR(H), G=parts(H,C); G.sill(JZ0); G.ends(()=>{ G.W.run(JZ1,GL,[[JZ1,GL,1]],{free:[GL]}); G.pier({signal:open?'green':'red'}); if(open){ G.putpal(JZ0+.05,PO-.1,1); G.putpal(JZ0+.05,PO-.1,-1); } else { G.putpal(.03,PL,1); G.putpal(PB,PL,-1); } }); };

registerBuilding({ id:'ir-wall-gate', name:'Iranian Gate in a Brick Wall', role:'Gate set in a brick wall run · 1 × 6 tiles', dist:48, ty:3.8, seed:54,
build(H){ wallGateModel(H,false); },

build1(H){ const C=IR(H), G=parts(H,C); G.sill(JZ0,{rail:0,paint:0}); G.ends(sz=>{ G.W.foot(JZ1,GL); const L=[]; G.W.ends(L,GL,1.3,C.RAW); G.W.SF.forEach(F=>G.W.courses(L,F,JZ1,GL,BW.foot,1.3,-BW.x,0,{cols:C.RAW})); H.mesh(L,C.BM()); G.pier({y:sz>0?2.4:1.8}); }); G.W.pile(-.4,SILL,-3.0,{nx:4,nz:6,ny:3}); G.W.pile(.3,SILL,.6,{nx:3,nz:5,ny:3,cols:[...C.TURQ,...C.CREAM]}); { const L=[]; for(let j=0;j<4;j++) H.bb(L,-.95,.95,SILL+.1+j*.11,SILL+.19+j*.11,3.2+j*.05,6.4-j*.05,H.shade([48,150,140],.1)); for(const z of [3.6,6.0]) H.bb(L,-.9,.9,SILL,SILL+.1,z-.08,z+.08,[176,134,84]); H.mesh(L); } C.lay(()=>H.siteboard(0,0,0),[1.9,SILL,-7.2]); },

build2(H){ const C=IR(H), G=parts(H,C); G.sill(JZ0,{rail:0,paint:0}); G.ends(sz=>{ const L=[],T=[]; G.W.foot(JZ1,GL); H.bx(-BW.back+.02,BW.back-.02,.55,sz>0?3.3:2.1,JZ1,GL-.14,H.m.black); G.W.SF.forEach(F=>{ G.W.niche(L,T,F,JZ1,GL,{cols:C.RAW,glaze:0,ring:0,y1:sz>0?BW.band:2.6}); if(sz<0) G.W.centring(F,JZ1,GL); }); G.W.ends(L,GL,sz>0?BW.band:2.5,C.RAW); H.mesh(L,C.BM()); G.pier({y:sz>0?6.2:4.4}); }); H.scaffold(H.flip?H.face('z',-JZ0):H.face('z',-JZ0),-JX,JX,4.4,.1); C.lay(()=>H.siteboard(0,0,0),[1.9,SILL,1.4]); },

build3(H){ const C=IR(H), G=parts(H,C); G.sill(JZ0); G.ends(sz=>{ G.W.run(JZ1,GL,[[JZ1,GL,1]],sz>0?{free:[GL]}:{free:[GL],tile:0,team:0,crown:0,cols:C.RAW}); G.pier({signal:'off'}); }); H.scaffold(H.face('z',-JZ0),-JX,JX,6.4,.1); C.lay(()=>H.siteboard(0,0,0),[1.9,SILL,1.4]); },

destroyed1(H){ const C=IR(H), G=parts(H,C); G.W.burn(-2.2,2.2,-GL,GL,60); G.sill(JZ0,{paint:0,burnt:1}); G.ends(sz=>{ G.W.foot(JZ1,GL,{cols:C.soot(C.BASE)}); G.W.ragged(JZ1,GL,z=>sz>0?4.9-(z-JZ1)*.9:1.9+Math.sin(z*3)*.4,sz>0?{dress:[[JZ1,JZ1+.9]]}:{}); G.pier({y:sz>0?5.6:3.4,burnt:1}); G.putpal(PB,PL,-1,1); });
  C.lay(()=>G.putpal(.03,PL,1,1),[0,0,0],[0,0,-.22]); C.lay(()=>C.lay(()=>G.putpal(-PL/2,PL,0,1),[0,-2.6,0]),[.1,.45,-2.6],[0,.2,1.5]); C.lay(()=>{ C.badgir(0,0,2.6,{w:2.0,d:1.5,y0:0,kind:'buff',slots:2,head:.99,k:.7,poles:0}); },[.4,.7,-7.2],[1.35,.25,.1]); G.W.heap(-1.4,1.4,JZ0+.1,JZ1,1.2,30,{y0:4.0,ember:.08}); G.W.heap(-2.1,2.1,5.6,JZ0+.3,1.3,70,{ember:.05,tile:.16}); G.W.heap(-2.1,2.1,-JZ0-.3,-5.0,1.3,80,{ember:.05,tile:.16}); },

destroyed2(H){ const C=IR(H), G=parts(H,C); G.W.burn(-2.2,2.2,-GL,GL,60); G.sill(JZ0,{rail:0,paint:0,burnt:1}); G.ends(sz=>{ G.W.foot(JZ1,GL,{cols:C.soot(C.BASE)}); G.W.ragged(JZ1,GL,z=>1.1+Math.sin(z*3)*.3); G.pier({y:1.5,burnt:1}); }); C.lay(()=>C.lay(()=>G.putpal(-PL/2,PL,0,1),[0,-2.6,0]),[-.1,.4,.6],[0,-.35,1.52]); C.lay(()=>{ C.badgir(0,0,2.4,{w:1.9,d:1.4,y0:0,kind:'buff',slots:2,head:.99,k:.7,poles:0}); },[.5,.6,-6.8],[1.4,.4,.1]);
  G.W.heap(-1.8,1.8,JZ0-.8,JZ1+.3,1.7,80,{tile:.14}); G.W.heap(-1.8,1.8,-JZ1-.3,-JZ0+.8,1.7,80,{tile:.14}); G.W.heap(-2.0,2.0,-8.4,-3.6,.9,60,{tile:.16}); G.W.heap(-2.0,2.0,3.6,8.6,.8,60,{tile:.16}); }
});

registerBuilding({ id:'ir-wall-gate-open', name:'Iranian Gate in a Brick Wall (open)', role:'Gate in a brick wall with the leaves run back into the piers · 1 × 6 tiles', dist:48, ty:3.8, seed:54,
build(H){ wallGateModel(H,true); }});
}
