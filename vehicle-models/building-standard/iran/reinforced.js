// Iranian reinforced wall (ir-reinforced), 1 × 1 tile per segment, and its corner tower (ir-reinforced-corner): same section, heights and joints as `reinforced`.
// Kept: the wide toe, the leaning core that fills its tile, a buttress every half tile (half a one at each tile edge), the walkway with its
// floodlight mast, the big corner tower both runs butt into, both faces alike, flush ends.
// Iranian: the rampart of a desert citadel in smooth earth: half-round buttress towers that rise over the walkway, stepped merlons that repeat evenly
// over every joint, palm beams sticking out, a slit in every bay and a narrow band of tile. The corner is a fat round tower with merlons and a tile crown.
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
const ZB=[-HL,0,HL], BAY=[[-HL+BR1,-BR1],[BR1,HL-BR1]], BC=[-1.2,1.2];

registerBuilding({ id:'ir-reinforced', name:'Iranian Citadel Wall', role:'Heavy armoured wall, segments join in a line · 1 × 1 tile', dist:17, ty:3.8, seed:45,
build(H){ const C=IR(H), K=kit(H,C); K.toe(-HL,HL); K.endtoe(-HL); K.endtoe(HL); K.core(-HL+.2,HL-.2,DECK-.1); K.skin(-HL,HL); K.end(-HL); K.end(HL); ZB.forEach(z=>K.butt(z)); K.crown(-HL,HL,BC); BAY.forEach(([a,b])=>K.dress(a,b)); K.mast(0); },

// 1: the toe laid, the first courses of raw brick, stubs of the buttress towers, bricks and tiles delivered
build1(H){ const C=IR(H), K=kit(H,C); K.toe(-HL,HL); K.endtoe(-HL); K.endtoe(HL); K.core(-HL+.2,HL-.2,1.3); K.skin(-HL,HL,1.45,{cols:C.RAW}); K.frameTop(-HL,HL,1.42); K.end(-HL,1.42,C.RAW); K.end(HL,1.42,C.RAW); ZB.forEach((z,i)=>K.butt(z,{top:[2.4,2.1,1.9][i],cols:C.RAW,crown:0,tile:0})); K.pile(0,1.45,-1.0,{nx:3}); K.pile(0,1.45,1.3,{nx:2,ny:2,cols:[...C.TURQ,...C.CREAM]}); K.board(-.9,.2,1.42); },

// 2: raw brick to full height on one half, half way on the other, the towers up
build2(H){ const C=IR(H), K=kit(H,C), P=[]; K.toe(-HL,HL); K.endtoe(-HL); K.endtoe(HL); K.core(-HL+.2,0,5.8); K.core(0,HL-.2,3.7); K.skin(-HL,0,6.0,{cols:C.RAW}); K.skin(0,HL,3.9,{cols:C.RAW}); K.frameTop(-HL,0,5.98); K.frameTop(0,HL,3.88); K.end(-HL,5.98,C.RAW); K.end(HL,3.88,C.RAW); K.butt(-HL,{top:6.4,cols:C.RAW,crown:0,tile:0}); K.butt(0,{top:6.4,cols:C.RAW,crown:0,tile:0}); K.butt(HL,{top:4.4,cols:C.RAW,crown:0,tile:0}); K.pile(0,3.95,1.5,{nx:2,nz:3}); H.mesh([...[.35,2.2].flatMap(z=>[1,-1].map(sd=>[H.bg([sd*1.05,3.8,z],[sd*1.05,6.4,z],.06,.06,5),[176,134,84]])),...[1,-1].map(sd=>[H.bg([sd*1.05,6.2,.2],[sd*1.05,6.2,2.3],.05,.05,5),[176,134,84]])]); K.board(-.4,-1.2,5.95); },

// 3: plastered in earth, one bay still without its tile, merlons and strip, scaffold on the walkway
build3(H){ const C=IR(H), K=kit(H,C); K.toe(-HL,HL); K.endtoe(-HL); K.endtoe(HL); K.core(-HL+.2,HL-.2,DECK-.1); K.skin(-HL,0); K.skin(0,HL,PAR,{cols:C.RAW}); K.end(-HL); K.end(HL,PAR,C.RAW); K.butt(-HL); K.butt(0); K.butt(HL,{cols:C.RAW,crown:0,tile:0}); K.crown(-HL,0,[-1.2]); K.crown(0,HL,[],{cols:C.RAW,mer:0}); K.dress(...BAY[0]); K.dress(...BAY[1],{tile:0,team:0,beams:0}); H.scaffold({bb:(L,s0,s1,y0,y1,d0,d1,q)=>H.bb(L,-.55+d0,-.55+d1,DECK+y0,DECK+y1,s0,s1,q)},.55,2.3,1.4,0); K.board(-.3,-1.2,DECK); },

// 1: just hit: the top torn open in the middle, one bay and its tower still stand with tile and merlon, burnt
destroyed1(H){ const C=IR(H), K=kit(H,C), SB=C.soot(C.BASE); K.burn(-2.35,2.35,-2.4,2.4); K.toe(-HL,HL,{cols:SB}); K.endtoe(-HL,{cols:SB}); K.endtoe(HL,{cols:SB}); K.ragged(-HL,HL,(z,j)=>z<-1.4?6.2:z<-.3?5.2-(z+1.4)*1.9:z<1.2?2.6+Math.sin(z*4+j)*.5:3.9); K.butt(-HL,{cols:K.SM,burnt:1,on:(a,v)=>v<6.3-Math.abs(Math.sin(a*5))*.7}); K.butt(0,{cols:K.SM,burnt:1,top:3.4,on:(a,v)=>v<3.1-Math.abs(Math.sin(a*4))*.8}); K.butt(HL,{cols:K.SM,burnt:1,top:5,on:(a,v)=>v<4.7-Math.abs(Math.sin(a*4))*.9});
  C.tiles(K.lean(1),[-1.72,-.85,TILE-.6-.27,TILE-.6+.27],{pat:'chain',size:.54,ny:1,k:.06,burnt:1}); { const T=[]; K.onFace(T,1,4.3,.26,-1.7,-.9,.05,.03,[1,1,1]); H.mesh(T.map(e=>e[0]),H.m.team); }
  K.merl([1.3,1.5,.55],[.3,.5,-.9]); K.heap(-2.35,2.35,-2.35,2.35,1.7,150,{ember:.05,y0:TOE-.15}); },

// 2: the toe and stumps of earth, a merlon and tiles in the heap, no team colour
destroyed2(H){ const C=IR(H), K=kit(H,C), SB=C.soot(C.BASE); K.burn(-2.35,2.35,-2.4,2.4); K.toe(-HL,HL,{cols:SB}); K.endtoe(-HL,{cols:SB}); K.endtoe(HL,{cols:SB}); K.ragged(-HL,HL,z=>1.25+.5*Math.sin(z*2+.7)); K.butt(-HL,{cols:K.SM,burnt:1,top:2.6,on:(a,v)=>v<2.4-Math.abs(Math.sin(a*4))*.8}); K.butt(0,{cols:K.SM,burnt:1,top:2,on:(a,v)=>v<1.8-Math.abs(Math.sin(a*4))*.6});
  K.merl([1.0,1.45,.7],[.3,.4,-1.0]); K.heap(-2.35,2.35,-2.35,2.35,1.05,150,{y0:TOE-.15,tile:.13}); }
});

// ---------- corner: a fat round tower of earth; the runs butt into two short pieces of the same wall ----------
const A0=-HL, A1=-1.2;
const arms=(C,fn)=>{ fn(0); C.lay(()=>fn(1),[0,0,0],[0,-Math.PI/2,0]); };
const rr=y=>PR+(PT-PR)*y/PH, MAP=C=>C.conemap(0,0,PR,PT,0,PH);
const shaft=(H,C,{top=PH,cols=C.MUD,on,back=1}={})=>{ C.shell(MAP(C),0,PI2*PR,TOE,top,{len:on?1.05:1.6,h:on?.62:1.05,cols,v:on?.14:.07,gap:0,rough:on?.12:.04,k0:on?-.95:-.45,closed:1,back:0,on}); if(back) H.add(H.cy(rr(top)-.12,PR-.15,top-TOE,20),H.m.black,0,(top+TOE)/2,0); };
const foot=(H,C,o={})=>C.shell(C.conemap(0,0,PR+.16,PR+.12,0,TOE),0,PI2*(PR+.16),0,TOE,{len:1.4,h:.36,cols:C.BASE,closed:1,k0:-.3,...o});
const band=(H,C,y,h=.6)=>{ const r=rr(y)+.14; C.tiles(C.cylmap(0,0,r),[0,PI2*r,y-h/2,y+h/2],{pat:'chain',size:h,ny:1}); const E=[]; [-1,1].forEach(o=>C.hoop(E,0,0,y+o*(h/2+.07),.14,r+.07,C.CREAM[0],.25)); H.mesh(E); };
const top=(H,C,o={})=>{ const L=[]; L.push([H.at(H.cy(PT+.2,PT+.06,.34,26),0,PH,0),H.shade(C.MUD[1],.05)],[H.at(H.cy(PT-.2,PT-.2,.1,22),0,PH+.2,0),H.shade(C.STRAW[0],.05)]); H.mesh(L,C.MM()); C.shell(C.cylmap(0,0,PT+.02),0,PI2*PT,PH+.15,PH+.7,{len:1.2,h:.55,cols:C.MUD,v:.07,gap:0,k0:-.4,closed:1,back:0}); C.merlonring(0,0,PT+.14,PH+.7,{w:1.22,h:1.1,d:.46,cols:C.MUD,...o}); };
const slits=(H,C,ys=[3.0,5.2])=>{ const L=[],K=[],{at,GEO,THREE,PI,bg,shade,pick}=H; ys.forEach((y,j)=>[0,1,2,3].forEach(i=>{ const a=i*PI/2+(j?PI/4:.0),p=(r,Y,o=0)=>[Math.cos(a)*r-Math.sin(a)*o,Y,Math.sin(a)*r+Math.cos(a)*o]; K.push([at(GEO(.12,1.15,.3),...p(rr(y)+.08,y),0,-a,0),[10,9,8]]); [-.24,.24].forEach(o=>L.push([at(GEO(.2,1.25,.16),...p(rr(y)+.05,y,o),0,-a,0),C.CREAM[1]])); L.push([at(GEO(.26,.15,.72),...p(rr(y)+.07,y-.68),0,-a,0),C.CREAM[1]],[at(GEO(.22,.38,.38).applyMatrix4(new THREE.Matrix4().makeRotationX(PI/4)),...p(rr(y)+.04,y+.66),0,-a,0),C.CREAM[1]]); })); for(let i=0;i<12;i++){ const a=(i+.5)/12*PI2,r=rr(6.35); L.push([bg([Math.cos(a)*(r-.2),6.35,Math.sin(a)*(r-.2)],[Math.cos(a)*(r+.5),6.38,Math.sin(a)*(r+.5)],.085,.085,6),shade(pick(C.WALNUT),.15)]); } H.mesh(L); H.mesh(K); };

registerBuilding({ id:'ir-reinforced-corner', name:'Iranian Citadel Wall Corner', role:'Round citadel tower joining two runs · 1 × 1 tile', dist:21, ty:4.6, seed:55,
build(H){ const C=IR(H), K=kit(H,C); arms(C,()=>{ K.toe(A0,A1); K.endtoe(A0); K.core(A0+.2,A1,DECK-.1); K.skin(A0,A1); K.end(A0); K.butt(A0); K.crown(A0,A1,[]); K.dress(A0+BR1,A1,{beams:0,slit:0}); });
  foot(H,C); shaft(H,C); band(H,C,7.55,.72); C.teamring(0,0,rr(6.85)+.06,6.85,{h:.34}); band(H,C,1.75); slits(H,C,[3.4,5.3]); top(H,C); K.mast(0,PH+.2,1.9); },

build1(H){ const C=IR(H), K=kit(H,C); arms(C,()=>{ K.toe(A0,A1); K.endtoe(A0); K.core(A0+.2,A1,1.2); K.skin(A0,A1,1.4,{cols:C.RAW}); K.frameTop(A0,A1,1.38); K.end(A0,1.38,C.RAW); K.butt(A0,{top:1.8,cols:C.RAW,crown:0,tile:0}); }); foot(H,C); shaft(H,C,{top:2.2,cols:C.RAW}); H.mesh([[H.at(H.cy(PR-.1,PR-.1,.16,22),0,2.2,0),C.CONCS[0]]]); K.pile(.3,2.26,.5,{nx:3}); K.pile(.2,2.26,-1.0,{nx:2,ny:2,nz:3,cols:[...C.TURQ,...C.CREAM]}); K.board(-1.0,.3,2.25,-Math.PI/4); },

build2(H){ const C=IR(H), K=kit(H,C); arms(C,i=>{ const y=i?4.4:5.4; K.toe(A0,A1); K.endtoe(A0); K.core(A0+.2,A1,y-.2); K.skin(A0,A1,y,{cols:C.RAW}); K.frameTop(A0+.1,A1-.1,y-.02); K.end(A0,y-.02,C.RAW); K.butt(A0,{top:y+.4,cols:C.RAW,crown:0,tile:0}); }); foot(H,C); shaft(H,C,{top:6.4,cols:C.RAW}); const L=[[H.at(H.cy(rr(6.4)-.1,rr(6.4)-.1,.16,22),0,6.4,0),C.CONCS[0]]]; for(let i=0;i<8;i++){ const a=i/8*PI2,b=(i+1)/8*PI2,r=rr(7)-.2,p=(q,y)=>[Math.cos(q)*r,y,Math.sin(q)*r]; L.push([H.bg(p(a,6.4),p(a,8.2),.07,.07,5),[176,134,84]],[H.bg(p(a,8.0),p(b,8.0),.06,.06,5),[176,134,84]]); } H.mesh(L); K.pile(.2,6.46,.2,{nx:3}); K.board(rr(3)+.16,0,2.2); },

build3(H){ const C=IR(H), K=kit(H,C); arms(C,i=>{ K.toe(A0,A1); K.endtoe(A0); K.core(A0+.2,A1,DECK-.1); const o=i?{}:{cols:C.RAW}; K.skin(A0,A1,PAR,o); K.end(A0,PAR,o.cols); K.butt(A0,i?{}:{cols:C.RAW,crown:0,tile:0}); K.crown(A0,A1,[],o); if(i) K.dress(A0+BR1,A1,{beams:0,slit:0}); }); foot(H,C); shaft(H,C); band(H,C,1.75); slits(H,C,[3.4,5.3]); top(H,C,{a0:1.4,a1:4.4}); C.scaffold; H.scaffold({bb:(L,s0,s1,y0,y1,d0,d1,q)=>H.bb(L,.1+d0,.1+d1,PH+.2+y0,PH+.2+y1,s0,s1,q)},-.9,.9,1.2,0); K.board(-.6,0,PH+.2); },

destroyed1(H){ const C=IR(H), K=kit(H,C), SB=C.soot(C.BASE); K.burn(-2.3,2.35,-2.35,2.3); arms(C,i=>{ K.toe(A0,A1,{cols:SB}); K.endtoe(A0,{cols:SB}); K.ragged(A0,A1,()=>i?2.6:4.6); K.butt(A0,{cols:K.SM,burnt:1,top:i?3:5.2,on:(a,v)=>v<(i?2.9:5)-Math.abs(Math.sin(a*4))*.9}); }); foot(H,C,{cols:SB});
  const lim=u=>7.6-3.6*Math.max(0,Math.cos(u/PR-.3))-Math.abs(Math.sin(u*1.1+1))*.7; shaft(H,C,{cols:K.SM,back:0,on:(u,v)=>v<lim(u)}); H.add(H.cy(PR-.7,PR-.5,3.2,18),H.m.dark,0,2.2,0); { const r=rr(1.75)+.14; C.tiles(C.cylmap(0,0,r),[.7*r,5.4*r,1.45,2.05],{pat:'chain',size:.6,ny:1,burnt:1}); const q=rr(6.2)+.14; C.tiles(C.cylmap(0,0,q),[2.1*q,4.4*q,5.75,6.35],{pat:'chain',size:.6,ny:1,burnt:1}); C.teamring; H.mesh([0,1,2].map(i=>H.at(H.GEO(.1,.34,.7),Math.cos(2.0+i*.34)*(rr(5.2)+.12),5.2,Math.sin(2.0+i*.34)*(rr(5.2)+.12),0,-(2.0+i*.34),0)),H.m.team); }
  K.heap(-1.5,1.6,-1.6,1.6,1.7,80,{ember:.06,y0:3.5}); K.heap(.2,2.4,.2,2.4,1.7,50,{ember:.05,tile:.12}); },

destroyed2(H){ const C=IR(H), K=kit(H,C), SB=C.soot(C.BASE); K.burn(-2.3,2.35,-2.35,2.3); arms(C,i=>{ K.toe(A0,A1,{cols:SB}); K.endtoe(A0,{cols:SB}); K.ragged(A0,A1,()=>1.4); K.butt(A0,{cols:K.SM,burnt:1,top:2,on:(a,v)=>v<1.9-Math.abs(Math.sin(a*4))*.6}); }); foot(H,C,{cols:SB}); shaft(H,C,{cols:K.SM,back:0,on:(u,v)=>v<2.6-1.3*Math.cos(u/PR-.7)-Math.abs(Math.sin(u*1.1+1))*.4}); H.add(H.cy(PR-.6,PR-.4,1,18),H.m.dark,0,.9,0); { const r=rr(1.75)+.14; C.tiles(C.cylmap(0,0,r),[2.3*r,5.0*r,1.4,2.0],{pat:'chain',size:.6,ny:1,burnt:1}); }
  K.heap(-2.0,2.0,-2.0,2.0,1.5,110,{y0:.7,tile:.13}); K.heap(0,2.35,0,2.35,1.3,40,{tile:.13}); }
});
}
