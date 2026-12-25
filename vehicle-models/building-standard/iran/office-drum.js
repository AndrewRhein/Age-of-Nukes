// Iranian drum office (ir-office-drum), 3 × 3 tiles: the same plan as `office-drum`. Kept: the round office tower on a square podium, seven storeys of
// windows all round it, the podium roof as a terrace round its foot, the entrance toward the front corner, the same height.
// Iranian: the open crown and the plant room give way to one broad ribbed turquoise dome over a ring of tile; the drum is pale travertine with seven rings
// of pointed windows; the podium is buff brick with glazed diamonds, an arcade of tall pointed arches and a tiled portal, wind towers at two corners.
{
// ---------- shared by every state (metres) ----------
const C0=.2, R0=13, PO={x0:-17.7,x1:17.7,z0:-17.7,z1:17.7}, PY=9.4, FL=3.8, NFL=7, DE=PY+NFL*FL;     // drum centre (x = z), radius; podium; storey, storeys, top of the wall 36.0
const RB=3.1, DR=12.75, DH=15.2, RIB=28, PI2=Math.PI*2, NW=28;                                 // ring of tile under the dome; radius, height and ribs of the dome; windows round the drum
const EZ=8.6, PW=10.2, PHH=15.4, PD=1.1;                                                       // portal
const BT=[[14.9,-14.9],[-14.9,14.9]], BH=19.5;                                                  // wind towers on the podium corners
const fl=i=>PY+i*FL, RF={ p:{kind:'flat',...PO,y:PY,over:.35,p:1.0,ax:'z',bh:.42} };
const PROF=[[1,0],[1.03,.1],[1.05,.2],[1.055,.3],[1.03,.42],[.97,.54],[.88,.66],[.76,.78],[.62,.89],[.47,1.0],[.32,1.1],[.18,1.2],[.08,1.29],[.015,1.37]].map(([a,b])=>[a,b/1.37]);
// ---------- helpers shared by the Iranian offices (same text) ----------
const office=H=>{
  const C=IR(H), {THREE,m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,add,lattice,R,J}=H, flip=C.flip, DK=[52,60,66];
  // window holes for a burnt wall: nx by ny openings, each fx by fy of its cell
  const gaps=(s0,s1,y0,y1,nx,ny,fx=.62,fy=.6)=>{ const o=[],e=(s1-s0)/nx,f=(y1-y0)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) o.push([s0+(i+.5-fx/2)*e,s0+(i+.5+fx/2)*e,y0+(j+.5-fy/2)*f,y0+(j+.5+fy/2)*f]); return o; };
  // everything fn draws, turned and moved as one piece
  const tip=(fn,p,r,o='YXZ')=>{ const n=H.root.children.length; fn(); const g=H.group(...p); H.root.children.slice(n).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.set(...r,o); return g; };
  // rubble never dips under the ground; y lifts it onto a plinth
  const rub=(x0,x1,z0,z1,h,n,{y=0,...o}={})=>{ const k=H.root.children.length; H.rubble(x0,x1,z0,z1,h,n,o); const b=new THREE.Box3(),K=H.root.children.slice(k); K.forEach(c=>b.expandByObject(c)); const d=Math.max(0,-b.min.y); K.forEach(c=>c.position.y+=d+y); };
  // tower crane; jib runs from the mast along [ux,uz] for `len`
  const crane=(X,Z,top,[ux,uz],len,load=.6)=>{ const A=[],Y=[222,160,38],b=(u0,u1,y0,y1,w,q)=>ux?bb(A,X+Math.min(u0*ux,u1*ux),X+Math.max(u0*ux,u1*ux),y0,y1,Z-w,Z+w,q):bb(A,X-w,X+w,y0,y1,Z+Math.min(u0*uz,u1*uz),Z+Math.max(u0*uz,u1*uz),q),p=(u,y)=>[X+u*ux,y,Z+u*uz]; lattice(A,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.8,Y,.13); lattice(A,p(-4.6,top+1),p(len,top+1),ux?[0,0,1]:[1,0,0],[0,1,0],.6,Y,.11); bb(A,X-1.4,X+1.4,0,.6,Z-1.4,Z+1.4,[140,138,130]); b(-4.8,-2.6,top,top+1.8,1,[200,200,196]); b(.2,1.3,top-.5,top+1.2,.6,Y); A.push([bg(p(-3.4,top+1.6),p(0,top+4.2),.06,.06,4),DK],[bg(p(len*.7,top+1.6),p(0,top+4.2),.06,.06,4),DK],[bg([X,top+1.4,Z],[X,top+4.3,Z],.16,.1,6),Y]); const l=len*load; A.push([bg(p(l,top+.5),p(l,top-5),.06,.06,4),[40,40,40]]); b(l-1,l+1,top-6.2,top-5,.8,shade(C.CREAM[0],.1)); mesh(A); add(cy(.24,.24,.4,8),m.team,...p(-3.7,top+2)); };
  // yellow climbing form round the head of a concrete core
  const form=(o,y0,y1)=>{ const L=[]; block(o.x0+.1,o.x1-.1,o.z0+.1,o.z1-.1,y0,y1,m.black); [[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]].forEach(([F,a,b])=>{ const n=Math.max(2,Math.round((b-a)/1.15)); for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.03,a+(b-a)*(i+1)/n-.03,y0,y1,-.05,.22,shade([222,160,38],.16)); F.bb(L,a-.3,b+.3,y0+.4,y0+.62,.2,.36,DK); F.bb(L,a-.3,b+.3,y1-.7,y1-.48,.2,.36,DK); F.bb(L,a-.7,b+.7,y0-.4,y0-.15,0,.95,shade([176,140,90],.2)); }); C.paving(L,o,y1-.05,y1+.1,{t:1.3,cols:[[222,160,38],[208,148,34]],v:.12}); mesh(L); };
  // pallets of stone or blocks, a bundle of bars
  const pallet=(x,z,y,cols)=>{ const L=[]; bb(L,x-1.1,x+1.1,y,y+.15,z-1.1,z+1.1,[176,140,90]); for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,x-1.05+i*.71,x-.38+i*.71,y+.17+k*.52,y+.66+k*.52,z-1.04+j*1.05,z-.02+j*1.05,shade(pick(cols),.14)); mesh(L); };
  const bars=(x,z,y,l=6)=>{ const L=[]; for(let k=0;k<4;k++) for(let i=0;i<6;i++) bb(L,x+i*.24,x+.1+i*.24,y+.3+k*.2,y+.42+k*.2,z,z+l,shade(C.REBAR,.3)); [.2,.8].forEach(t=>bb(L,x-.3,x+1.7,y,y+.3,z+l*t-.15,z+l*t+.15,[150,116,74])); mesh(L); };
  // floor plates left hanging in a burnt frame
  const plates=(o,lv,keep=.6,cols)=>{ const L=[],q=cols||C.soot(C.CONCS),nx=Math.max(2,Math.round((o.x1-o.x0)/3.4)),nz=Math.max(2,Math.round((o.z1-o.z0)/3.4)),w=(o.x1-o.x0)/nx,d=(o.z1-o.z0)/nz; lv.forEach((y,k)=>{ for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) if(R()<keep-k*.03) L.push([at(GEO(w-.1,.34,d-.1),o.x0+(i+.5)*w,y-.2+J(.25),o.z0+(j+.5)*d,J(.09),0,J(.09)),shade(pick(q),.2)]); }); mesh(L); };
  // burnt posts of the frame, all round
  const posts=(o,nx,nz,hf,w=.5,cols)=>{ const L=[],q=cols||C.soot(C.CONCS); for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){ if(i%nx&&j%nz) continue; const x=o.x0+(o.x1-o.x0)*i/nx,z=o.z0+(o.z1-o.z0)*j/nz,h=hf(x,z)+J(1.6); for(let y=0;y<h;y+=3) bb(L,x-w/2,x+w/2,y,Math.min(h,y+3)-.03,z-w/2,z+w/2,shade(pick(q),.2)); [-1,1].forEach(e=>L.push([bg([x+e*.12,h-.2,z],[x+e*.12+J(.7),h+.9,z+J(.7)],.05,.04,4),C.REBAR])); } mesh(L); };
  const mast=(x,z,y,h)=>{ const L=[]; L.push([bg([x,y,z],[x,y+h,z],.14,.05,7),[214,218,218]]); [.45,.62,.78].forEach((t,k)=>[[1,0],[0,1]].forEach(([a,b])=>{ const r=1-k*.22; L.push([bg([x-a*r,y+h*t,z-b*r],[x+a*r,y+h*t,z+b*r],.05,.05,4),[190,196,198]]); })); mesh(L); add(new THREE.SphereGeometry(.2,8,6),m.flame,x,y+h+.15,z); };
  const inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g});
  const sides=o=>[[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]];
  return {sides,C,flip,gaps,tip,rub,crane,form,pallet,bars,plates,posts,mast,inn};
};
const kit=H=>{
  const O=office(H), {C,flip,sides}=O, {m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,add,R,THREE}=H, SB=C.soot(C.TRAV);
  // ribbed dome: every rib is a swelling of its own. to(a) = share of its height standing at angle a, raw brick or tile, burnt
  const ribbed=(y,{to=null,cols=null,burnt=0,fin=1,r=DR,h=DH}={})=>{ const P=C.painter(),nc=RIB*4,nr=PROF.length-1,M=(a,j,k)=>{ const j0=Math.min(nr,Math.max(0,Math.floor(j))),j1=Math.min(nr,j0+1),t=j-j0,p=PROF[j0][0]+(PROF[j1][0]-PROF[j0][0])*t,q=PROF[j0][1]+(PROF[j1][1]-PROF[j0][1])*t,b=1+.07*Math.pow(Math.abs(Math.sin(a*RIB/2)),.7),rr=p*r*b+k; return [Math.cos(a)*rr,y+q*h,Math.sin(a)*rr]; };
    for(let j=0;j<nr;j++) for(let i=0;i<nc;i++){ const a0=i/nc*PI2,a1=(i+1)/nc*PI2,am=(a0+a1)/2; if(to&&PROF[j+1][1]>to(am)) continue; const rib=Math.floor(i/4),edge=i%4===0||i%4===3,q=cols?pick(cols):j===2?(rib%2?C.OCHRE[0]:C.CREAM[0]):j===1||j===3?C.TEAL[0]:rib%2?(edge?C.TURQ[1]:C.TURQ[0]):(edge?C.TURQ[0]:C.TURQ[4]); P.plate((u,v,k)=>M(u,v,k),a0,a1,j,j+1,burnt||to?-.5:-.1,.05,shade(burnt?q.map(v=>v*.62):q,.1)); } P.done(cols?C.BM():C.TM()); if(fin&&!to){ const L=[],yt=y+h; [[.2,.62],[1.1,.42],[1.75,.28]].forEach(([o,s])=>L.push([at(new THREE.SphereGeometry(s,12,8),0,yt+o,0),shade(C.GOLD,.05)])); L.push([at(cy(.05,.12,2.0,6),0,yt+2.6,0),C.GOLD]); mesh(L); } if(!to) add(cy(r*.5,r*.96,h*.5,28),m.black,0,y+h*.25,0); };
  const dome=(o={})=>C.lay(()=>ribbed(0,o),[C0,DE+RB,C0]);
  const ring=(y,h,r,q,g=.14)=>{ const L=[]; C.hoop(L,C0,C0,y,h,r+g,q,.5,48); mesh(L); };
  const tilering=({burnt=0,on}={})=>{ const r=R0+.1; C.tiles(C.cylmap(C0,C0,r+.06),[0,PI2*r,DE+.3,DE+RB-.3],{pat:'star',size:2.45,ny:1,burnt,on}); if(burnt) return; add(cy(r,r,RB,56),m.black,C0,DE+RB/2,C0); [DE+.15,DE+RB-.12].forEach(y=>ring(y,.36,r,C.CREAM[0],.24)); };
  // windows of storey i between angles; dark = no glass
  const windows=(i,{dark=0,on=null,burnt=0}={})=>{ const L=[],B=[],G=[],T=[],y=fl(i)+1.85,w=1.5,h=2.0; for(let k=0;k<NW;k++){ const a=(k+.5)/NW*PI2; if(on&&!on(a,y)) continue; const r=R0+.06,p=(o,yy,d)=>[C0+Math.cos(a)*(r+d)-Math.sin(a)*o,yy,C0+Math.sin(a)*(r+d)+Math.cos(a)*o],q=()=>shade(burnt?pick(C.soot(C.CREAM)):pick(C.CREAM),.05),dia=(s,d)=>GEO(d,s,s).applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI/4));
      L.push([at(dia((w+.62)*.707,.3),...p(0,y+h/2-.25,.08),0,-a,0),q()],[at(GEO(.3,h,w+.62),...p(0,y-.25,.08),0,-a,0),q()],[at(GEO(.6,.26,w+.9),...p(0,y-h/2-.36,.14),0,-a,0),q()]); if(!burnt) T.push([at(dia((w+.26)*.707,.3),...p(0,y+h/2-.25,.12),0,-a,0),shade(C.TURQ[1],.08)]); B.push([at(dia(w*.707,.3),...p(0,y+h/2-.4,.15),0,-a,0),[12,11,10]],[at(GEO(.3,h-.15,w),...p(0,y-.3,.15),0,-a,0),[12,11,10]]); if(!dark&&!burnt) for(const o of [-1,1]) for(let j=0;j<2;j++) G.push([at(GEO(.3,h/2-.12,w/2-.1),...p(o*w/4,y-.3-h/4+j*h/2,.2),0,-a,0),shade(R()<.13?pick(H.WARM):pick(H.GLASS),.3)]); } if(!L.length) return; mesh(L); mesh(B); if(T.length) mesh(T,C.TM()); if(G.length) mesh(G,m.pane); };
  // drum from the terrace up to storey n
  const drum=({n=NFL,dark=0}={})=>{ add(cy(R0-.1,R0-.1,n*FL+.4,56),m.slab,C0,PY+n*FL/2-.2,C0); C.shell(C.cylmap(C0,C0,R0),0,PI2*R0,PY-.2,fl(n),{len:1.9,h:FL/3,cols:C.TRAV,v:.1,gap:.035,closed:1,back:0}); for(let i=0;i<n;i++) windows(i,{dark}); for(let i=1;i<n;i++) ring(fl(i)-.02,.26,R0,C.CREAM[1]); C.teamring(C0,C0,R0+.1,fl(n)-.5,{h:.5,n:56}); };
  // podium: tall pointed arcade in buff brick on both streets, tile frieze
  const AX=[-15.3,-11.7,-8.1,-4.5,-.9,2.7,6.3,9.9,13.5], podium=({glass=1,raw=0,h=PY}={})=>{ block(PO.x0+.05,PO.x1-.05,PO.z0+.05,PO.z1-.05,0,h-.02,m.slab); sides(PO).forEach(([F,a,b],i)=>{ const Q=AX.map(s=>[s+.9,.9]).filter(([s])=>i?1:Math.abs(s-EZ)>PW/2+1.4), hs=[...(raw?[]:C.archholes(Q,2.2,5.2)),...(i?[]:[[EZ-PW/2+.3,EZ+PW/2-.3,0,PY+1]])]; if(!raw) C.archwins(F,Q,2.2,5.2,{glass,warm:.25,ny:3,rw:.36}); if(raw) Q.forEach(([s])=>F.bx(s-1.1,s+1.1,.9,Math.min(h,5),0,.05,m.black)); C.wall(F,a,b,.02,.95,'base',{holes:hs}); C.wall(F,a,b,.95,h,'buff',raw?{cols:C.RAW,k:1.3,holes:Q.map(([s])=>[s-1.1,s+1.1,.9,5])}:{glaze:1,k:1.05,holes:hs}); if(!raw) (i?[[a,b]]:[[a,EZ-PW/2],[EZ+PW/2,b]]).forEach(([p,q])=>C.frieze(F,p,q,PY-1.15,{h:1.1,d:.2})); }); };
  const portal=(o={})=>C.iwan(face('x',PO.x1-.3),EZ,PW,PHH,{d:PD+.3,bk:2.0,yb:PY,b:1.3,aw:5.4,ah:9.4,merlons:{w:1.4,h:1.05},team:1,...o});
  const winds=(o={})=>BT.forEach(([x,z])=>C.badgir(x,z,BH,{w:3.8,kind:'buff',y0:PY-.2,head:.55,...o}));
  // floors being cast: round plates on posts
  const plate=(y,{posts=1,cols=C.CONCS}={})=>{ const L=[]; add(cy(R0-.3,R0-.3,.4,48),m.slab,C0,y-.2,C0); if(posts) for(let k=0;k<18;k++){ const a=k/18*PI2; L.push([at(cy(.32,.32,FL-.4,8),C0+Math.cos(a)*(R0-1),y-FL/2-.2,C0+Math.sin(a)*(R0-1)),shade(pick(cols),.1)]); } for(let k=0;k<36;k++){ const a=(k+.5)/36*PI2; L.push([at(GEO(.5,.5,2*R0*Math.tan(Math.PI/36)-.05),C0+Math.cos(a)*(R0-.35),y-.2,C0+Math.sin(a)*(R0-.35),0,-a,0),shade(pick(cols),.1)]); } mesh(L); };
  // timber ribs of the dome
  const ribs=()=>{ const L=[],n=RIB/2; for(let i=0;i<n;i++){ const a=i/n*PI2; for(let j=0;j<PROF.length-1;j++){ const p=k=>[C0+Math.cos(a)*PROF[k][0]*(DR-.5),DE+RB+PROF[k][1]*DH,C0+Math.sin(a)*PROF[k][0]*(DR-.5)]; L.push([bg(p(j),p(j+1),.2,.2,5),shade(pick(C.WOOD),.2)]); } } for(const j of [3,6,9]) for(let i=0;i<n;i++){ const p=k=>{ const a=k/n*PI2; return [C0+Math.cos(a)*PROF[j][0]*(DR-.5),DE+RB+PROF[j][1]*DH,C0+Math.sin(a)*PROF[j][0]*(DR-.5)]; }; L.push([bg(p(i),p(i+1),.13,.13,4),shade(pick(C.WOOD),.2)]); } mesh(L); };
  const base=(mt=m.slab)=>C.solid(PO,0,.24,mt);
  return {...O,SB,ribbed,dome,ring,tilering,windows,drum,podium,portal,winds,plate,ribs,base};
};

registerBuilding({ id:'ir-office-drum', name:'Turquoise Dome Office', role:'Round office drum under a ribbed turquoise dome · 3 × 3 tiles', dist:126, ty:19, seed:311,
build(H){
  const K=kit(H), {C}=K, {face}=H; K.base(); K.podium(); K.portal(); const y=C.seamroof({...RF.p,merlons:{w:1.7,h:1.2}}).top; K.drum(); K.tilering(); K.dome(); K.winds(); H.stairs(face('x',PO.x1+PD),EZ-3.4,EZ+3.4,0,2,.16,.36,C.TRAV[1]);
  C.evapcoolers(14.4,14.4,y,{n:1,k:1.5}); C.evapcoolers(-14.6,-14.4,y,{n:2,k:1.4}); C.pomegranate(15.0,-9.6,{y,k:1.1}); C.pomegranate(-9.6,15.0,{y,k:1.1}); C.planter(10.6,15.2,{kind:'cypress',y,w:1.3}); H.tufts([[18.6,-14],[-14,18.8]]);
},
// 1: slab, podium walls begun in raw brick, stubs of the drum, tiles on site
build1(H){
  const K=kit(H), {C}=K; K.base(); K.podium({raw:1,h:2.6}); { const L=[]; C.paving(L,K.inn(PO,.3),2.5,2.62,{t:2.2,cols:C.CONCS}); H.mesh(L); } C.shell(C.cylmap(C0,C0,R0),0,PI2*R0,2.5,5.4,{len:1.9,h:.6,cols:C.RAW,closed:1,k0:-.7,on:(u,v)=>v<4.2+Math.sin(u*.3)*1.1}); K.pallet(3,2,2.6,C.TURQ); K.pallet(0,2,2.6,C.TURQ); K.pallet(3,5,2.6,C.CREAM); K.bars(-4,-3,2.6); H.siteboard(18.0,-13.6,0);
},
// 2: podium in raw brick with its portal, concrete floors of the drum up to the ring, the timber ribs of the dome standing on it, crane
build2(H){
  const K=kit(H), {C}=K; K.base(); K.podium({raw:1}); C.roofframe({...RF.p,part:.7}); K.portal({part:'frame',merlons:0,team:0}); for(let i=1;i<=NFL;i++) K.plate(fl(i)); C.shell(C.cylmap(C0,C0,R0),0,PI2*R0,PY,fl(2),{len:1.7,h:.62,cols:C.RAW,closed:1}); C.shell(C.cylmap(C0,C0,R0-.1),0,PI2*R0,DE,DE+RB,{len:1.7,h:.62,cols:C.RAW,closed:1}); K.ribs(); C.lay(()=>K.ribbed(0,{to:a=>.24,cols:C.RAW}),[C0,DE+RB,C0]); K.winds({part:'frame'}); K.crane(C0,C0,DE+RB+DH+5,[1,0],15,.75); H.siteboard(18.0,-13.6,0);
},
// 3: drum faced with travertine but its windows dark, the ring tiled, the dome closed in brick with its first ribs glazed
build3(H){
  const K=kit(H), {C}=K; K.base(); K.podium({glass:0}); C.seamroof(RF.p); K.portal({part:'frame',tiled:.55,merlons:0,team:0}); K.drum({dark:1}); K.tilering(); K.ribs(); C.lay(()=>{ K.ribbed(0,{to:a=>.78,cols:C.RAW,r:DR-.12}); K.ribbed(0,{to:a=>.36}); },[C0,DE+RB,C0]); K.winds(); K.crane(C0,C0,DE+RB+DH+5,[1,0],15,.75); H.scaffold(H.face('z',PO.z1),-9,1,PY-1,.2); H.siteboard(18.9,-13.6,0);
},
// hit: the dome broken open like an egg, the drum torn down on the sunny side to its floors, half the portal left
destroyed1(H){
  const K=kit(H), {C,SB}=K, {m,mesh,shade,pick,at,GEO,add,cy}=H, HP={cols:[...SB,...C.HEAP]}; H.scorch(-17.6,17.6,-17.6,17.6); K.base(m.deck); const d=a=>Math.cos(a-.75), lim=a=>DE+RB-(d(a)>.1?(d(a)-.1)*21:0)+Math.sin(a*7)*1.3;
  H.block(PO.x0+1,PO.x1-1,PO.z0+1,PO.z1-1,0,PY-3,m.dark); const HL=[-15.3,-11.7,-8.1,-4.5,-.9,2.7,6.3,9.9,13.5].map(s=>[s-.2,s+2.0,.9,5.6]); K.sides(PO).forEach(([F,a,b],i)=>{ C.brokenwall(F,a,i?b:EZ-PW/2,s=>PY-1.4+Math.sin(s*.7+i)*1.5,{kind:'buff',holes:i<2?HL:[]}); if(!i) C.brokenwall(F,EZ+PW/2,b,s=>PY-2,{kind:'buff'}); }); C.brokenroof({...RF.p,y:PY-1.4,keep:.4,drop:3}); K.portal({part:'broken',merlons:0});
  add(cy(R0-1.6,R0-1.6,14,32),m.dark,C0,PY+4,C0); C.shell(C.cylmap(C0,C0,R0),0,PI2*R0,PY-1,DE+RB,{len:1.9,h:FL/3,cols:SB,v:.24,gap:.05,closed:1,back:0,k0:-.8,rough:.1,on:(u,v)=>v<lim(u/R0)}); for(let i=0;i<NFL;i++) K.windows(i,{burnt:1,on:(a,y)=>y+2<lim(a)}); K.tilering({burnt:1,on:(u,v)=>lim(u/(R0+.1))>DE+RB-1});
  { const L=[]; for(let i=1;i<=NFL;i++) for(let k=0;k<30;k++){ const a=k/30*PI2; if(lim(a)>fl(i)+1||H.R()<.24+i*.05) continue; for(const r of [10.6,8.2]) L.push([at(GEO(2.5,.45,2.2),C0+Math.cos(a)*r,fl(i)-.2+H.J(.3),C0+Math.sin(a)*r,H.J(.1),-a,H.J(.1)),shade(pick(C.soot(C.CONCS)),.2)]); } mesh(L); } K.posts({x0:C0-8.4,x1:C0+8.4,z0:C0-8.4,z1:C0+8.4},4,4,(x,z)=>x+z>6?20:30,.6);
  C.lay(()=>K.ribbed(0,{to:a=>.62-.75*Math.max(0,d(a))+Math.sin(a*5)*.1,burnt:1}),[C0,DE+RB-.2,C0]); C.lay(()=>K.ribbed(0,{to:a=>Math.cos(a)>.35?.62:0,burnt:1}),[4.6,PY-2,6.6],[.5,.4,-1.2],.72); K.winds({part:'broken'});
  C.teamring; { const T=[]; for(let i=0;i<6;i++){ const a=2.6+i*.12; T.push(at(GEO(.14,.5,1.4),C0+Math.cos(a)*(R0+.2),fl(6)-.4,C0+Math.sin(a)*(R0+.2),0,-a,0)); } add(H.merge(T),m.team); } K.rub(-4,16.6,-4,16.6,PY+1,240,{ember:.06,...HP}); K.rub(-15,15,-15,15,PY-1,160,HP); C.sherds(0,17,0,17,150,{h:PY,k:2});
},
// low heap: a third of the dome with its turquoise ribs lies over the ring of the drum, stumps of the podium arcade
destroyed2(H){
  const K=kit(H), {C,SB}=K, {m,add,cy}=H, HG={cols:[...SB,...C.HEAP,...C.TRAV.map(q=>C.K(q,.85)),C.TURQ[1]]}; H.scorch(-17.6,17.6,-17.6,17.6); K.base(m.deck); K.sides(PO).forEach(([F,a,b],i)=>C.brokenwall(F,a,i?b:EZ-PW/2,s=>3.6+Math.sin(s*.7+i)*1.6,{kind:'buff',holes:i<2?[-15.3,-11.7,-8.1,-4.5,-.9,2.7].map(s=>[s-.2,s+2,.9,6]):[]})); C.brokenwall(H.face('x',PO.x1),EZ+2.7,EZ+PW/2,s=>7+Math.sin(s),{kind:'tile',t:1.2}); C.brokenwall(H.face('x',PO.x1),EZ-PW/2,EZ-2.7,s=>4.4+Math.sin(s),{kind:'tile',t:1.2});
  C.shell(C.cylmap(C0,C0,R0),0,PI2*R0,.3,9.6,{len:1.9,h:1.2,cols:SB,v:.24,closed:1,back:0,k0:-.9,on:(u,v)=>v<5.6-2.8*Math.cos(u/R0-.75)+Math.sin(u*.8)*.9}); K.rub(-16.8,16.8,-16.8,16.8,6.6,560,HG); C.lay(()=>K.ribbed(0,{to:a=>Math.cos(a)>.1?.75:Math.cos(a)>-.3?.3:0,burnt:1}),[-1.6,5.4,-.6],[.35,-.5,-.95],.86); C.sherds(-10,16,-10,16,190,{h:5,k:2});
}});
}
