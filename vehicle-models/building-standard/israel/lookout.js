// Israeli observation tower (il-lookout), 1 × 1 tile: the same plan as `lookout`. Kept: the small guard house at the foot, the slender round shaft with
// its caged ladder and landings, the cab with balcony and optics, the mast with the flashing red light (`beacon`), dish and radome, the same height and lot.
// Israeli: a pillbox tower. The shaft is stacked from round precast rings in warm sand, the cab is a round concrete pillbox with a hooded viewing slit
// all the way round under a flat white roof with solar water heaters; the guard house is golden stone with a flat roof and white parapet.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const SR0=1.95, SR1=1.6, SH=21;                  // shaft: radius at foot and head, top of the rings
const KY=23.0;                                   // cab floor underside
const CY=23.35, CH=4.2, CR=3.3;                  // cab: floor, wall height, radius
const SLIT=[1.2,2.7];                           // viewing slit above the cab floor
const RY=CY+CH, RR=3.85, BR=4.12;                // roof slab underside, roof radius, balcony radius
const PV=3.1, PE=5.0;                            // guard house: half size, roof height
const PL=3.75;                                   // plinth half size
const LA=Math.PI/4;                              // ladder side: straight at the camera
const MAST=7.2, MX=-.9, MZ=-.9;                  // antenna mast above the roof, its place
const PI2=Math.PI*2;
const HOUSE={x0:-PV,x1:PV,z0:-PV,z1:PV}, RF={kind:'flat',...HOUSE,y:PE,over:.3,p:.6,bh:.28,t:1.5};
const WX=[-1.95,1.95].map(s=>[s,2.85]), WZ=[-1.45,1.45].map(s=>[s,2.85]), WW=.95, WHT=1.5, DR=[-.75,.75];
const RINGC=[[228,208,166],[218,197,153],[236,218,180],[210,188,144]], CABC=[[232,222,198],[224,213,188],[240,231,210]];
const kit=H=>H.ilKit||(H.ilKit=IL(H));
// the cab overhang would black the shaft out in the kit's contact shade, so its rings take a softer one
const SHM=H=>H.m._ishaft||(H.m._ishaft=H.m.W(0xffffff,{vc:1,gain:1.3,amt:.4,occ:.3}));
const shaftR=y=>SR0+(SR1-SR0)*Math.min(1,Math.max(0,y/SH)), P=(t,r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r];

// ---------- parts ----------
// blocks round a circle: n pieces from y0 to y1, face at radius r (r2 at the top), d deep; on(t) leaves some out
function round(H,L,r,y0,y1,d,cols,{n=16,off=0,r2=r,on=null,v=.1,gap=.05}={}){ const {at,GEO,shade,pick,PI}=H, q=Array.isArray(cols[0])?cols:[cols], lean=Math.atan2(r-r2,y1-y0), rm=(r+r2)/2; for(let i=0;i<n;i++){ const t=(i+.5+off)/n*PI2; if(on&&!on(t)) continue; const h=on?Math.min(1,+on(t)):1; if(h<=0) continue; L.push([at(GEO(d,(y1-y0)*h-gap,2*rm*Math.tan(PI/n)-gap),Math.cos(t)*(rm-d/2),y0+(y1-y0)*h/2,Math.sin(t)*(rm-d/2),0,-t,lean),shade(pick(q),v)]); } }
// flat round deck in sectors
function disc(H,L,r0,r1,y,cols,{n=16,h=.1,on=null}={}){ const {at,GEO,shade,pick,PI}=H; for(let i=0;i<n;i++){ const t=(i+.5)/n*PI2; if(on&&!on(t)) continue; L.push([at(GEO(r1-r0-.03,h,2*(r0+r1)/2*Math.tan(PI/n)-.04),Math.cos(t)*(r0+r1)/2,y,Math.sin(t)*(r0+r1)/2,0,-t,0),shade(pick(cols),.12)]); } }
// precast ring shaft: tall rings with a dark joint and a pale lip on every other one. hf(t) = ragged top for the wreck
const RH=1.75;
function shaft(H,y0,y1,{burnt=0,hf=null,core=null}={}){ const {mesh,add,cy,m}=H, C=kit(H), L=[], cols=burnt?C.soot(RINGC).concat(RINGC.map(q=>q.map(v=>v*.7))):RINGC, rows=Math.max(1,Math.round((y1-y0)/RH)), e=(y1-y0)/rows;
  for(let j=0;j<rows;j++){ const a=y0+j*e,r=shaftR(a+e/2)+.1; round(H,L,r,a,a+e,.22,cols,{n:12,off:j%2/2,gap:.05,on:hf?t=>Math.max(0,(hf(t)-a)/e):null}); if(j&&!hf) round(H,L,r+.1,a-.13,a+.13,.3,burnt?C.soot(CABC):CABC,{n:12,gap:.01}); }
  const top=core??y1; add(cy(shaftR(top)-.04,shaftR(y0)-.04,top-y0-.04,20),m.black,0,(y0+top)/2,0); mesh(L,SHM(H)); }
// narrow stair slits with concrete hoods up the shaded side
function slits(H,lit=1){ const {mesh,at,GEO,shade}=H, L=[],B=[]; [[1.95,9.4],[1.95,14.6],[1.95,18.6],[-.25,12]].forEach(([t,y])=>{ const r=shaftR(y)+.12; L.push([at(GEO(.34,1.25,.75),...P(t,r+.03,y),0,-t,0),shade(CABC[2],.05)],[at(GEO(.6,.14,.95),...P(t,r+.18,y+.62),0,-t,0),shade(CABC[1],.05)]); B.push([at(GEO(.1,.85,.34),...P(t,r+.17,y-.03),0,-t,0),[14,16,18]]); }); mesh(L); mesh(B,H.m.black); }
// caged ladder up the shaft
function ladder(H,y0,y1){ const {bg,bb,mesh,at,GEO,YEL}=H, L=[], q=[74,80,80], s=Math.sin(LA),c=Math.cos(LA), D=(y,o,sd)=>{ const r=shaftR(y)+o; return [s*r+c*sd,y,c*r-s*sd]; };
  [-.3,.3].forEach(sd=>L.push([bg(D(y0,.42,sd),D(y1,.42,sd),.045,.045,4),q])); for(let y=y0+.35;y<y1;y+=.45) L.push([bg(D(y,.42,-.3),D(y,.42,.3),.03,.03,4),q]);
  for(let y=y0+2.4;y<y1-.2;y+=1.1){ const pts=[-.42,-.36,0,.36,.42].map((sd,k)=>D(y,[.42,.82,1.05,.82,.42][k],sd)); for(let k=0;k<4;k++) L.push([bg(pts[k],pts[k+1],.035,.035,4),q]); } [[.82,-.36],[1.05,0],[.82,.36]].forEach(([o,sd])=>L.push([bg(D(y0+2.4,o,sd),D(y1-.3,o,sd),.03,.03,4),q]));
  [11.2,16.4].forEach(y=>{ const r=shaftR(y)+.7,X=s*r,Z=c*r; bb(L,X-.7,X+.7,y-.05,y+.06,Z-.7,Z+.7,[150,146,132]); [[-.7,.7],[.7,.7],[.7,-.7]].forEach(([a,b])=>L.push([bg([X+a,y,Z+b],[X+a,y+1.1,Z+b],.035,.035,4),YEL])); [[[-.7,.7],[.7,.7]],[[.7,.7],[.7,-.7]]].forEach(([a,b])=>L.push([bg([X+a[0],y+1.1,Z+a[1]],[X+b[0],y+1.1,Z+b[1]],.04,.04,4),YEL])); }); mesh(L); }
function plinth(H,mt){ const {m,bx,bb,mesh,shade,pick}=H, C=kit(H), L=[]; bx(-PL,PL,0,.35,-PL,PL,mt||m.slab); if(mt) return; for(let i=0;i<5;i++) for(let j=0;j<5;j++) bb(L,-PL+i*PL*.4+.03,-PL+(i+1)*PL*.4-.03,.3,.4,-PL+j*PL*.4+.03,-PL+(j+1)*PL*.4-.03,shade(pick(C.BETON),.12)); mesh(L); }
// guard house walls in golden stone up to height h
function house(H,h,{fit=1}={}){ const {m,face,mesh}=H, C=kit(H), X=face('x',PV),Z=face('z',PV), hx=[...C.holes(WX,WW,WHT),[DR[0],DR[1],.35,2.95]], hz=C.holes(WZ,WW,WHT);
  C.solid(HOUSE,.35,h,m.slab,-.02); C.box(HOUSE,.36,Math.min(1.35,h),'base',{core:0,k:.55,hx,hz}); if(h>1.6) C.box(HOUSE,1.35,h,'stone',{core:0,k:.66,rough:.1,hx,hz});
  if(!fit){ if(h>4){ [[X,WX],[Z,WZ]].forEach(([F,Pt])=>Pt.forEach(([s,y])=>F.bx(s-WW/2,s+WW/2,y-WHT/2,y+WHT/2,0,.05,m.black))); } X.bx(DR[0],DR[1],.36,Math.min(h,2.95),0,.04,m.black); return; }
  C.windows(X,WX,WW,WHT,{style:'deep',k:.7,warm:.25}); C.windows(Z,WZ,WW,WHT,{style:'deep',k:.7,warm:.25}); C.doors(X,0,1.25,2.4,{y0:.4,q:C.GREENDK,n:1}); C.brow(X,-1.05,1.05,3.1,{d:.9,h:.2}); }
// flared concrete ring under the cab, balcony slab and rail
function deck(H,{rail=1,on=null,burnt=0}={}){ const {mesh,add,cy,m,bg}=H, C=kit(H), L=[], K=burnt?C.soot(CABC):CABC; add(cy(CR-.2,SR1-.05,KY-SH+.1,20),burnt?m.rub:m.black,0,(SH+KY)/2,0);
  round(H,L,SR1+.18,SH-.1,SH+.72,.3,K,{n:12,r2:SR1+.75,on}); round(H,L,SR1+.82,SH+.74,SH+1.42,.3,K,{n:14,r2:SR1+1.5,on}); round(H,L,SR1+1.55,SH+1.42,KY,.3,K,{n:16,r2:CR+.35,on});
  if(!on) add(cy(BR-.06,BR-.06,CY-KY-.02,24),m.dark,0,(KY+CY)/2,0); round(H,L,BR,KY-.02,CY+.06,.4,burnt?K:C.WHITEB,{n:20,on,gap:.02}); disc(H,L,CR-.1,BR-.1,CY+.01,burnt?K:C.DECK,{n:20,on}); mesh(L,SHM(H));
  if(rail){ const G=[],q=[224,170,40],n=20; for(let i=0;i<n;i++){ const t=i/n*PI2,u=(i+1)/n*PI2; if(rail!==1&&!rail(t)) continue; G.push([bg(P(t,BR-.12,CY),P(t,BR-.12,CY+1.12),.04,.04,4),q]); [.6,1.12].forEach(h=>G.push([bg(P(t,BR-.12,CY+h),P(u,BR-.12,CY+h),.04,.04,4),q])); } mesh(G); } }
// the pillbox cab: thick wall, slit with panes set back between piers, projecting hood ring
function cab(H,{upper=1,glass=1,on=null}={}){ const {mesh,add,cy,m,shade,pick,at,GEO,PI,R}=H, C=kit(H), L=[],G=[], a=CY+SLIT[0], b=CY+SLIT[1]; add(cy(CR-.4,CR-.4,CH,24),m.black,0,CY+CH/2,0); if(!upper) add(cy(CR-.12,CR-.12,SLIT[0]-.04,24),m.black,0,CY+SLIT[0]/2,0); else [[CY,a-.02],[b+.02,RY]].forEach(([y0,y1])=>add(cy(CR-.12,CR-.12,y1-y0,24),m.black,0,(y0+y1)/2,0));
  round(H,L,CR,CY,CY+.68,.22,CABC,{n:14}); round(H,L,CR,CY+.68,a,.22,CABC,{n:14,off:.5}); round(H,L,CR+.12,a-.1,a+.08,.55,C.WHITEB,{n:20,gap:.01});
  for(let i=0;i<10;i++){ const t=(i+.5)/10*PI2; if(on&&!on(t)) continue; L.push([at(GEO(.4,b-a,.26),...P(t,CR-.16,(a+b)/2),0,-t,0),shade(pick(CABC),.08)]); }
  if(glass) for(let i=0;i<30;i++){ const t=(i+.5)/30*PI2; if(typeof glass==='function'&&!glass(t)) continue; G.push([at(GEO(.08,b-a-.24,2*(CR-.34)*Math.tan(PI/30)-.05),...P(t,CR-.34,(a+b)/2),0,-t,0),shade(pick(R()<.12?H.WARM:H.GLASS),.35)]); }
  if(upper){ round(H,L,CR,b+.12,RY,.22,CABC,{n:14,off:.5,on}); round(H,L,CR+.4,b,b+.2,.7,C.WHITEB,{n:20,gap:.01,on}); } mesh(L); if(G.length) mesh(G,m.pane); }
// flat roof slab with a low white parapet; band = team strip
function lid(H,{band=1,parapet=1}={}){ const {mesh,add,cy,m,at,GEO,PI}=H, C=kit(H), L=[]; add(cy(RR-.05,RR-.05,.4,24),m.dark,0,RY+.2,0); round(H,L,RR,RY-.04,RY+.46,.4,parapet?C.WHITEB:C.BETON,{n:18,gap:.02}); [[0,1.2],[1.2,2.45],[2.45,RR-.3]].forEach(([a,b],i)=>disc(H,L,a,b,RY+.44,C.DECK,{n:[6,12,18][i]})); if(parapet){ round(H,L,RR,RY+.46,RY+.95,.26,C.WHITEB,{n:18,gap:.02}); round(H,L,RR+.05,RY+.93,RY+1.05,.38,[250,248,241],{n:18,gap:.01}); } mesh(L);
  if(band){ const T=[]; for(let i=0;i<22;i++){ const t=(i+.5)/22*PI2; T.push(at(GEO(.1,.36,2*(RR+.05)*Math.tan(PI/22)-.1),...P(t,RR+.05,RY+.38),0,-t,0)); } add(H.merge(T),m.team); const K=[]; round(H,K,RR+.03,RY+.14,RY+.62,.05,[24,26,28],{n:22,gap:0}); mesh(K); } }

registerBuilding({ id:'il-lookout', name:'Israeli observation tower', role:'Long-range spotting · 1 × 1 tile', dist:66, ty:16.5, seed:361,
// the red obstruction light on top of the mast flashes: on for half a second in every two
anim:{ frames:8, fps:4, run(root,t){ const b=root.getObjectByName('beacon'); if(b) b.visible=t<.25; } },

build(H){
  const {THREE,m,add,mesh,bb,bg,at,cy,GEO,lattice,PI,shade,tufts,dishAt}=H, C=kit(H), DK=[52,60,66];
  plinth(H); house(H,PE); const ry=C.seamroof(RF).top; C.solar(2.45,-1.3,ry,{n:2,k:.72}); C.solar(-1.0,2.5,ry,{n:2,k:.72,ax:'x'}); C.coolers(-2.45,-2.3,ry,{n:1,k:.8});
  shaft(H,PE,SH); slits(H); ladder(H,PE+.4,SH-.3); deck(H); cab(H); lid(H);
  { const y=SH-3.2,r=shaftR(y)+.24; add(cy(r,r,.8,20),m.team,0,y,0); [-.52,.52].forEach(o=>add(cy(r+.03,r+.03,.24,20),m.signW,0,y+o,0)); }
  // roof gear: lattice mast with team sleeve and red light, dish, radome, two solar water heaters
  { const y0=RY+.45, top=y0+MAST, M=[]; lattice(M,[MX,y0,MZ],[MX,top,MZ],[1,0,0],[0,0,1],.36,[206,212,214],.08); bb(M,MX-.55,MX+.55,y0,y0+.2,MZ-.55,MZ+.55,C.BETON[1]); M.push([bg([MX,top,MZ],[MX,top+1.4,MZ],.05,.03,4),[210,214,214]]); for(let k=0;k<5;k++) M.push([bg([MX+(k-2)*.35,top-.9,MZ-.4],[MX+(k-2)*.35,top-.9,MZ+.4],.03,.03,4),DK]); M.push([bg([MX-.8,top-.9,MZ],[MX+.8,top-.9,MZ],.04,.04,4),DK]); mesh(M);
    add(cy(.4,.4,.8,12),m.team,MX,top-2.8,MZ); { const b=H.group(0,0,0); b.name='beacon'; b.add(mesh([[at(new THREE.SphereGeometry(.18,8,6),MX,top+1.45,MZ),[240,60,40]]],m.sign)); } dishAt(MX+.3,y0+3.2,MZ+.3,.6,PI/4,1.2);
    { const Rd=[],r=.85,x=-1.7,z=1.7,y=RY+1.35; Rd.push([at(cy(.6,.7,.5,12),x,RY+.7,z),C.BETON[3]]); for(let j=0;j<4;j++) for(let i=0;i<12;i++) Rd.push([at(new THREE.SphereGeometry(r,2,2,i/12*2*PI,2*PI/12*.94,j/4*PI*.55+.02,PI*.55/4*.92),x,y,z),shade([234,230,218],.1)]); mesh(Rd,m.dishV); add(new THREE.SphereGeometry(r*.97,16,8),m.black,x,y,z); }
    C.solar(1.9,.1,RY+.48,{n:2,k:.72}); }
  // balcony optics: the stabilised camera ball on the sunny side, the big binoculars on the shaded one, floodlights under the hood
  { const L=[],Gp=[]; const p=P(-.38,BR-.42,CY); bb(L,p[0]-.3,p[0]+.3,CY,CY+.9,p[2]-.3,p[2]+.3,C.SAND[1]); L.push([at(cy(.14,.14,.5,8),p[0],CY+1.15,p[2]),DK]); [-.38,.38].forEach(o=>bb(L,p[0]-.08,p[0]+.08,CY+1.35,CY+2.05,p[2]+o-.05,p[2]+o+.05,DK)); L.push([at(new THREE.SphereGeometry(.46,12,10),p[0],CY+1.9,p[2]),[214,210,194]]); Gp.push([at(cy(.2,.2,.12,10),p[0]+.4,CY+1.9,p[2],0,0,PI/2),[40,70,80]]);
    const q=P(1.95,BR-.45,CY); L.push([at(cy(.1,.16,1.05,8),q[0],CY+.52,q[2]),DK]); [-.17,.17].forEach(o=>L.push([at(cy(.15,.15,1.0,10),q[0]+o,CY+1.3,q[2]+.05,PI/2,0,0),[150,142,112]],[at(cy(.19,.19,.16,10),q[0]+o,CY+1.3,q[2]+.55,PI/2,0,0),[30,32,34]])); mesh(L); mesh(Gp,m.sign); }
  tufts([[-PL+.6,-PL+.3,.6],[-1.6,PL-.2,.6],[PL-.2,-2.6,.6]]);
},

// 1: plinth poured, first stone courses, the first ring of the shaft set with starter bars, more rings and blocks on site
build1(H){ const {mesh,bb,bg,shade,pick,siteboard,YEL}=H, C=kit(H), L=[]; plinth(H); house(H,1.6,{fit:0}); shaft(H,1.6,4.6); for(let i=0;i<14;i++){ const t=i/14*PI2,r=shaftR(4.5)-.1; L.push([bg(P(t,r,4.4),P(t,r,5.6+(i%3)*.15),.035,.035,4),C.REBAR]); }
  for(let k=0;k<6;k++) bb(L,-2.95+(k%2)*.7,-2.3+(k%2)*.7,1.62+(k>>1)*.42,2.0+(k>>1)*.42,2.0,2.95,shade(pick(C.JER),.14)); for(let k=0;k<2;k++){ round(H,L,.95,1.66+k*.72,2.34+k*.72,.2,RINGC,{n:10}); } L.splice(-20).forEach(([g,q])=>{ g.translate(2.0,0,-2.0); L.push([g,q]); }); [[PL-.2,PL-.2],[-PL+.2,PL-.2]].forEach(([x,z])=>bb(L,x-.1,x+.1,.35,1.8,z-.1,z+.1,YEL)); mesh(L); siteboard(PL-.03,-1.9,.35); },

// 2: stone house up under its boarded slab, all rings of the shaft stacked, the cab a concrete skeleton with a yellow work deck
build2(H){ const {mesh,bg,bb,shade,pick,siteboard,YEL,at,GEO,m,add,cy}=H, C=kit(H), L=[],W=[]; plinth(H); house(H,PE-.3,{fit:0}); C.roofframe({...RF,part:.3}); shaft(H,PE-.3,SH);
  add(cy(CR-.3,SR1-.05,KY-SH,20),m.slab,0,(SH+KY)/2,0); round(H,L,CR,KY-.1,CY,.5,C.BETON,{n:18,gap:.02}); add(cy(CR-.4,CR-.4,.3,20),m.slab,0,CY-.18,0); for(let i=0;i<8;i++){ const t=(i+.5)/8*PI2; L.push([at(GEO(.4,CH,.4),...P(t,CR-.25,CY+CH/2),0,-t,0),shade(pick(C.BETON),.12)]); L.push([bg(P(t,CR-.25,RY+.3),P(t,CR-.25,RY+1.1),.035,.035,4),C.REBAR]); L.push([bg(P(t,SR1+.2,SH-.6),P(t,CR+.5,KY-.05),.08,.08,4),[176,182,186]]); } round(H,L,CR,RY-.1,RY+.32,.5,C.BETON,{n:18,gap:.02}); round(H,W,CR-.5,RY+.05,RY+.2,CR-.6,C.WOOD||[[196,150,92]],{n:12});
  for(let i=0;i<16;i++){ const t=i/16*PI2,u=(i+1)/16*PI2,r=BR-.1; [CY+.15,CY+1.2].forEach(y=>L.push([bg(P(t,r,y),P(u,r,y),.05,.05,4),YEL])); L.push([bg(P(t,r,CY+.1),P(t,r,CY+1.2),.04,.04,4),YEL]); } disc(H,W,CR+.02,BR-.02,CY+.08,[[196,150,92],[180,134,80],[208,164,106]],{n:16,h:.08}); mesh(L); mesh(W); siteboard(PL-.03,-1.9,.35); },

// 3: house roofed, balcony cast, the pillbox wall up to its slit with the hood still open on the sunny side, roof slab bare, no mast
build3(H){ const {siteboard,mesh,bb,shade,pick,scaffold,face}=H, C=kit(H), sun=t=>!(Math.cos(t)>.45), L=[]; plinth(H); house(H,PE); C.seamroof({...RF,band:0}); shaft(H,PE,SH); slits(H); ladder(H,PE+.4,SH-.3); deck(H,{rail:t=>Math.cos(t)<.2}); cab(H,{on:sun,glass:sun}); lid(H,{band:0,parapet:0});
  for(let i=-2;i<=2;i++){ const p=P(i*.42,CR-.2,0); bb(L,p[0]-.12,p[0]+.12,CY+SLIT[1],RY,p[2]-.12,p[2]+.12,shade(pick(C.BETON),.12)); } { const p=P(.15,BR-.55,CY); bb(L,p[0]-.3,p[0]+.3,CY,CY+.9,p[2]-.6,p[2]+.6,[196,150,92]); } mesh(L); siteboard(PL-.03,-1.9,.35); },

// 1: hit: the pillbox burst open towards the sun, its roof slab tipped over, the shaft shot away on one side, stone walls ragged
destroyed1(H){ const {m,bx,bg,mesh,at,GEO,add,shade,pick,scorch,rubble,face,R,J,cy,group}=H, C=kit(H), BC=C.soot(CABC); scorch(-PL-.2,PL+.2,-PL-.2,PL+.2); plinth(H,m.dark);
  const hx=[...C.holes(WX,WW,WHT),[DR[0],DR[1],.35,2.95]],hz=C.holes(WZ,WW,WHT),o={kind:'stone',len:1.0,h:.48}; C.brokenwall(face('x',PV-.1),-PV,PV,s=>4.9-Math.abs(s+1)*.5,{...o,holes:hx}); C.brokenwall(face('z',PV-.1),-PV,PV,s=>5.2-Math.abs(s-1)*.6,{...o,holes:hz}); C.brokenwall(C.flip(face('x',-PV+.1)),-PV,PV,s=>4.6,o); C.brokenwall(C.flip(face('z',-PV+.1)),-PV,PV,s=>4.8-Math.max(0,s)*.5,o); C.brokenroof({...RF,y:PE-.7,keep:.5,drop:1.4,over:.1});
  shaft(H,.5,SH,{burnt:1,core:16.4,hf:t=>{ const d=Math.atan2(Math.sin(t-.5),Math.cos(t-.5)); return Math.abs(d)<1?16.4+Math.abs(d)*2.6:SH; }}); add(cy(SR1*.6,SR1*.6,5,9),m.rub,-.45,SH-2.2,-.4);
  const back=t=>Math.cos(t-.6)<.55, L=[],K=[],h=t=>Math.max(0,Math.min(1,.5-.55*Math.cos(t-.6)+.12*Math.sin(t*5))); deck(H,{rail:t=>back(t)&&Math.sin(t*3)>-.2,on:back,burnt:1});
  add(cy(CR-.5,CR-.5,.5,16),m.rub,-.6,CY+.2,-.4); round(H,L,CR,CY,CY+SLIT[0],.35,BC,{n:16,on:t=>back(t)?Math.min(1,h(t)+.35):0,v:.2}); round(H,L,CR+.1,CY+SLIT[0],CY+SLIT[0]+.2,.6,BC,{n:16,on:t=>Math.cos(t-.6)<.1,gap:.02}); [2.6,3.3,4.0,4.7].forEach(t=>L.push([at(GEO(.6,SLIT[1]-SLIT[0],.35),...P(t,CR-.2,CY+SLIT[0]+.52),0,-t,0),shade(pick(BC),.2)])); round(H,L,CR,CY+SLIT[1],RY-.2,.35,BC,{n:16,on:t=>Math.cos(t-3.7)>.62?.6+.4*Math.abs(Math.sin(t*4)):0,v:.2}); mesh(L,SHM(H));
  // the roof slab, slid down against the back wall
  { const g=group(.1,RY-1.2,.1); g.rotation.set(.18,0,-.42); const S=[]; [[0,1.2],[1.2,2.45],[2.45,RR-.2]].forEach(([a,b],i)=>disc(H,S,a,b,.2,C.soot(C.DECK),{n:[6,12,18][i],h:.16,on:t=>i<2||Math.sin(t*2+1)>-.7})); round(H,S,RR-.1,-.2,.35,.4,C.soot(C.WHITEB),{n:18,gap:.03,on:t=>Math.sin(t*2+1)>-.7?1:0}); g.add(mesh(S)); add(cy(2.6,2.6,.3,16),m.rub,0,0,0,g); }
  { const t=1.75; add(at(GEO(.12,.3,1.2),...P(t,BR+.05,KY+.2),0,-t,0),m.team); } for(let i=0;i<30;i++) K.push([at(GEO(.3+R()*.6,.12,.2+R()*.5),J(5),CY+.2,J(5)-.4,J(.6),R()*3,J(.6)),shade(pick(BC),.3)]); K.splice(0,K.length,...K.filter(([g])=>{ g.computeBoundingBox(); const b=g.boundingBox,x=(b.min.x+b.max.x)/2,z=(b.min.z+b.max.z)/2; return Math.hypot(x,z)<CR&&back(Math.atan2(z,x)); })); mesh(K);
  rubble(-PL+.3,PL-.3,-PL+.3,PL-.3,1.8,90,{ember:.1,cols:[...C.soot(C.JER),...BC]}); },

// 2: low heap of stone and concrete, the stump of the shaft, a cracked ring lying on top
destroyed2(H){ const {m,scorch,rubble,face,mesh,group,shade}=H, C=kit(H); scorch(-PL-.2,PL+.2,-PL-.2,PL+.2); plinth(H,m.dark);
  [face('x',PV-.1),face('z',PV-.1),C.flip(face('x',-PV+.1)),C.flip(face('z',-PV+.1))].forEach((F,i)=>C.brokenwall(F,-PV,PV,s=>[1.5,1.8,2.6,2.4][i]+Math.sin(s*2+i)*.6,{kind:'stone',len:1.0,h:.48}));
  shaft(H,.4,4.0,{burnt:1,core:1.6,hf:t=>2.4+Math.sin(t*2+1)*1.1}); rubble(-PL+.2,PL-.2,-PL+.2,PL-.2,2.2,170,{ember:.04,cols:[...C.soot(C.JER),...C.JER.map(q=>q.map(v=>v*.78)),...C.soot(CABC)]});
  { const g=group(1.1,1.7,.9); g.rotation.set(.35,.3,-.25); const S=[]; round(H,S,2.0,0,1.0,.3,CABC.map(q=>q.map(v=>v*.7)),{n:12,on:t=>Math.sin(t+1)>-.75?1:0,v:.2}); round(H,S,2.3,.95,1.15,.7,C.soot(C.WHITEB),{n:12,on:t=>Math.sin(t+1)>-.4?1:0,v:.2}); g.add(mesh(S)); } }
});
}
