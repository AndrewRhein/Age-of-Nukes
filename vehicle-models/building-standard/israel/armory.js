// Israeli armory (il-armory), 4 × 4 tiles: the same plan as `armory`. Kept: the massive hall braced by stepped buttresses, the blast-door
// portal with one leaf shut, the other rolled aside and a missile on its trailer coming out, the research block on the roof, the tall hoist
// tower with its yellow jib crane, and the armour test plate between two low blast walls.
// Israeli: a hardened store in cast concrete with walls of earth-filled baskets between the buttresses and before the front, slit windows in deep
// hoods, a camouflage net over half the roof, a white research block with round corners and window ribbons, a sand-coloured hoist tower with a
// white round-cornered hoist house, T-walls and baskets round the test plate, the board נשקייה (armory), rows of solar water heaters.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const HX0=-14, HX1=9, HZ0=-12, HZ1=10, HE=14;                // arsenal hall: walls and eaves
const UX0=-13, UX1=-1, UZ0=-11, UZ1=2, UE=7.5;               // research block on the hall roof, its height above the roof
const TX0=-19.5, TX1=-12.5, TZ0=-17.5, TZ1=-10.5, TH=34;     // hoist tower
const DZ0=-1.5, DZ1=7.5, DH=10.5, PD=1.8, PJ=1.7, PL=3.6;    // blast door opening, its height, portal depth, jamb width, lintel height
const LF=(DZ1-DZ0)/2;                                        // one door leaf: half the opening
const RX0=11.5, RX1=19.5, RZ0=-15.5, RZ1=-5.5;              // armor test range
const PX=16.2, PZ=(RZ0+RZ1)/2, PT=.42;                       // test plate centre, its tilt back
const MZ=5.4, MX0=HX1-1.6, MX1=MX0+9.2;                       // missile trailer rolling out of the open half of the door
const BUT=[-11,-6,-1,4];                                     // buttress positions along both long walls
const JIB=13, CJ=5;                                          // tower jib reach toward +X, counter jib
const HD=5;                                                  // hoist house height
const hall={x0:HX0,x1:HX1,z0:HZ0,z1:HZ1}, lab={x0:UX0,x1:UX1,z0:UZ0,z1:UZ1,r:{pp:3,pn:1.4,np:1.4}}, tow={x0:TX0,x1:TX1,z0:TZ0,z1:TZ1}, hoist={x0:TX0-.6,x1:TX1+.6,z0:TZ0-.6,z1:TZ1+.6,r:1.6};
const RF={ hall:{kind:'flat',...hall,y:HE,over:.4,p:1.1}, lab:{kind:'flat',...lab,y:HE+UE,over:.6,p:.85}, tow:{kind:'flat',...tow,y:TH,over:.2,p:.4,band:0}, hoist:{kind:'flat',...hoist,y:TH+HD,over:.35,p:.6} };
const DK=[52,60,66], LT=[255,226,160], DOORC=[[146,142,118],[136,132,108],[156,152,128]], SN=[[230,205,160],[221,195,149],[237,214,173],[212,186,140]];
const PI2=Math.PI/2, SOOT=[[96,92,84],[82,77,70],[108,102,92],[72,67,61]];

// shared parts, drawn from the same dimensions in every state
function kit(H){
  const C=IL(H), {flip}=C, {m,bb,bg,at,cy,GEO,mesh,add,group,shade,pick,face,hazard,block,CONC,YEL,THREE,PI}=H;
  const FX=face('x',HX1), FZ=face('z',HZ1), BX=flip(face('x',HX0)), BZ=flip(face('z',HZ0));
  // stepped concrete buttress against a long wall: three set-back lifts. sgn: +1 on the +Z wall, -1 on the -Z wall
  const buttress=(x,sgn,{h=HE-1.5,cols=C.BETON}={})=>{ const L=[],z=sgn>0?HZ1:HZ0,q=()=>shade(pick(cols),.12); [[2.6,0,h*.4],[1.8,h*.4,h*.72],[1.0,h*.72,h]].forEach(([d,y0,y1])=>{ const z0=sgn>0?z:z-d,z1=sgn>0?z+d:z,n=Math.max(1,Math.round((y1-y0)/1.25)); for(let i=0;i<n;i++) bb(L,x-.8,x+.8,y0+(y1-y0)*i/n+.02,y0+(y1-y0)*(i+1)/n-.02,z0,z1,q()); bb(L,x-.76,x+.76,y0,y1,sgn>0?z0:z0+.05,sgn>0?z1-.05:z1,[92,88,80]); bb(L,x-.9,x+.9,y1-.1,y1+.14,sgn>0?z0:z0-.1,sgn>0?z1+.1:z1,cols===C.BETON?C.WHITEB[1]:q()); }); mesh(L,m.any); };
  // earth baskets between the buttresses and before the lit front
  const baskets=(o={})=>{ [[-9.9,-7.1],[-4.9,-2.1],[.1,2.9]].forEach(([a,b])=>C.hesco(a,HZ1+1.0,b,HZ1+1.0,{rows:4,h:1.2,w:1.35,...o})); C.hesco(HX1+1.0,HZ0+.2,HX1+1.0,DZ0-PJ-.2,{rows:4,h:1.2,w:1.35,...o}); C.hesco(HX1+2.3,HZ0+.2,HX1+2.3,DZ0-PJ-1.4,{rows:2,h:1.2,w:1.35,...o}); };
  // hall walls: cast concrete, slit windows in deep hoods high up
  const SLZ=[-8.5,-3.5,1.5,6.7].map(x=>[x,HE-2.9]), SLX=[-10,-7.2,-4.6].map(z=>[z,HE-2.9]), DOOR=[HX1-3.1,HX1-1.5,0,2.75], hallwalls=(glass=1)=>{ const w=2.3,h=1.3,hz=[...C.holes(SLZ,w,h),DOOR],hx=[...C.holes(SLX,1.7,h),[DZ0-PJ,DZ1+PJ,0,HE]]; if(glass){ C.windows(FZ,SLZ,w,h,{style:'deep',k:1.2,q:C.BETON[2],warm:.2,ny:1,roll:0}); C.windows(FX,SLX,1.7,h,{style:'deep',k:1.2,q:C.BETON[2],warm:.2,ny:1,roll:0}); } else [[FZ,SLZ,w],[FX,SLX,1.7]].forEach(([F,P,e])=>P.forEach(([s,y])=>F.bx(s-e/2,s+e/2,y-h/2,y+h/2,-.05,.05,m.black)));
    C.wall(FZ,HX0,HX1,.02,HE,'conc',{holes:hz}); C.wall(FX,HZ0,HZ1,.02,HE,'conc',{holes:hx}); C.wall(BX,HZ0,HZ1,.02,HE,'conc',{}); C.wall(BZ,HX0,HX1,.02,HE,'conc',{}); if(glass) C.doors(FZ,HX1-2.3,1.4,2.6,{n:1}); else FZ.bx(DOOR[0],DOOR[1],.05,2.7,-.05,.05,m.black); C.stringcourse(FZ,HX0,HX1,HE-1.5,{h:.34,d:.36,q:C.WHITEB[1]}); C.stringcourse(FX,HZ0,DZ0-PJ,HE-1.5,{h:.34,d:.36,q:C.WHITEB[1]}); };
  // the blast-door portal: projecting white concrete frame, deep reveal, heavy lintel for the board
  const portal=({lintel=1,burnt=0,h=DH+PL}={})=>{ const x0=HX1,x1=HX1+PD,z0=DZ0-PJ,z1=DZ1+PJ,o={cols:burnt?SOOT:C.WHITEB,len:1.7,h:1.2,rough:burnt?.2:.03,v:burnt?.24:.1},hf=s=>burnt?h-2+1.8*Math.abs(Math.sin(s*2.3)):h, T=burnt?{...o,top:hf}:o, F=face('x',x1); block(x0,x1,z0,DZ0,0,burnt?h-2:h,burnt?m.rub:m.slab); block(x0,x1,DZ1,z1,0,burnt?h-2:h,burnt?m.rub:m.slab); if(lintel) block(x0-1.4,x1,DZ0,DZ1,DH,h,m.slab); C.wall(F,z0,DZ0,.02,h,'white',T); C.wall(F,DZ1,z1,.02,h,'white',T); if(lintel) C.wall(F,DZ0,DZ1,DH,h,'white',o); C.wall(face('z',z1),x0,x1,.02,h,'white',T); C.wall(flip(face('z',z0)),x0,x1,.02,h,'white',T);
    const L=[]; [DZ0,DZ1].forEach((z,k)=>{ for(let y=0;y<Math.min(h,DH)-.1;y+=2.1) bb(L,x0-.2,x1,y+.02,Math.min(h,DH,y+2.1)-.02,k?z-.12:z,k?z:z+.12,shade([86,88,84],.1)); }); if(lintel) bb(L,x0-.2,x1,DH-.12,DH,DZ0,DZ1,[70,74,76]); mesh(L); if(lintel&&!burnt){ C.ring({x0:x0-1.4,x1,z0,z1},h+.12,{h:.3,d:.3,q:C.WHITEB[2]}); block(x0-1.4,x1,z0,z1,h-.1,h+.2,m.slab); } if(!burnt&&h>DH-1){ hazard(F,DZ0-.6,DZ0,0,DH,0,.36,1); hazard(F,DZ1,DZ1+.6,0,DH,0,.36,1); } return F; };
  // one ribbed steel door leaf, about a metre thick
  const leaf=(z0,z1,{x=HX1+.5,cols=DOORC,stripe=1}={})=>{ const L=[],h=DH-.1;
    bb(L,-.5,.5,0,h,z0,z1,shade(pick(cols),.05)); for(let yy=.55;yy<h-.3;yy+=1.05) bb(L,.5,.78,yy,yy+.55,z0+.15,z1-.15,shade(pick(cols),.14));
    [z0+.35,(z0+z1)/2,z1-.35].forEach(s=>bb(L,.5,.86,.2,h-.2,s-.18,s+.18,shade(pick(cols),.1).map(a=>a*.88)));
    if(stripe){ const n=Math.round(h/.62); for(let i=0;i<n;i++) bb(L,.5,.9,i*h/n,(i+1)*h/n,z1-.5,z1-.05,i%2?[30,30,30]:[222,170,40]); }
    const g=mesh(L); g.position.set(x,0,0); return g; };
  // a ballistic missile: white body, olive bands, nose cone, four fins, along +X from x0
  const missile=(L,x0,y,z,{len=8.6,r=.56,burnt=0}={})=>{ const Wt=burnt?[82,78,74]:[232,228,214], Ol=burnt?[60,58,56]:[150,142,112], k=q=>shade(q,.05);
    L.push([at(cy(r,r,len-2.2,18),x0+(len-2.2)/2,y,z,0,0,PI/2),k(Wt)],[at(new THREE.ConeGeometry(r,2.2,18),x0+len-1.1,y,z,0,0,-PI/2),k(Wt)]);
    [.8,len*.55].forEach(o=>L.push([at(cy(r+.02,r+.02,.5,18),x0+o,y,z,0,0,PI/2),k(Ol)])); L.push([at(cy(r*.8,r*.95,.4,16),x0-.2,y,z,0,0,PI/2),[50,50,50]]);
    for(let i=0;i<4;i++){ const a=i*PI/2+PI/4; L.push([at(GEO(1.2,.08,.9),x0+.7,y+Math.sin(a)*(r+.4),z+Math.cos(a)*(r+.4),a,0,0),k(Ol)]); } };
  // missile transport trailer: low frame, cradle saddles, six wheels, drawbar toward +X
  const trailer=(L,{burnt=0}={})=>{ const F=burnt?[52,50,48]:[140,132,102], X0=MX0, X1=MX1, y=1.15;
    bb(L,X0,X1,y-.35,y,MZ-1.1,MZ+1.1,F); [-1.05,1.05].forEach(o=>bb(L,X0,X1,y-.55,y,MZ+o-.12,MZ+o+.12,F.map(a=>a*.85)));
    [X0+1.4,X0+4.6,X0+7.6].forEach(x=>{ bb(L,x-.3,x+.3,y,y+.85,MZ-.95,MZ+.95,F); bb(L,x-.32,x+.32,y+.85,y+.97,MZ-.6,MZ+.6,[40,40,40]); });
    [X0+.9,X0+2.1,X0+7.0].forEach(x=>[-1,1].forEach(s=>{ L.push([at(cy(.62,.62,.5,14),x,.62,MZ+s*1.32,PI/2),[30,28,27]]); if(!burnt) L.push([at(cy(.3,.3,.56,10),x,.62,MZ+s*1.32,PI/2),[120,118,110]]); }));
    L.push([bg([X1,y-.3,MZ],[X1+1.6,.7,MZ],.12,.12,4),F]); bb(L,X1+1.4,X1+1.9,0,.7,MZ-.2,MZ+.2,[60,60,58]); };
  // the armor test plate on its yellow stand, facing +X, pocked with hits
  const plate=({burnt=0,down=0}={})=>{ const L=[],Q=[],w=6.2,h=4.6,t=.55, P=burnt?[60,58,56]:[78,84,88], Y=burnt?[50,48,46]:[222,160,38];
    for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,-t/2,t/2,j*h/3+.03,(j+1)*h/3-.03,-w/2+i*w/4+.03,-w/2+(i+1)*w/4-.03,shade(P,.12));
    bb(L,-t/2-.1,t/2+.1,-.15,0,-w/2-.1,w/2+.1,Y); bb(L,-t/2-.1,t/2+.1,h,h+.15,-w/2-.1,w/2+.1,Y);
    [[.9,-1.6],[1.6,.8],[2.7,-.4],[3.4,1.7],[2.2,2.2],[1.1,1.9],[3.6,-2.1],[.7,.2]].forEach(([y,z],i)=>{ const r=.16+(i%3)*.06; L.push([at(cy(r+.12,r+.12,.06,10),t/2+.02,y,z,0,0,PI/2),burnt?[44,42,40]:[176,170,160]]); Q.push([at(cy(r,r,.08,10),t/2+.04,y,z,0,0,PI/2),[24,22,20]]); });
    const g=group(down?PX-1:PX,down?.3+t/2+.1:1.3,PZ); g.rotation.z=down?PI/2:PT; add(H.merge(L),m.any,0,0,0,g); add(H.merge(Q),m.any,0,0,0,g); return g; };
  const stand=(burnt)=>{ const L=[],Y=burnt?[70,64,56]:YEL; [PZ-3.0,PZ+3.0].forEach(z=>{ L.push([bg([PX-2.4,.7,z],[PX-.5,4.6,z],.16,.16,6),Y],[bg([PX+1.0,.7,z],[PX+.2,1.5,z],.16,.16,6),Y]); bb(L,PX-2.8,PX+1.4,.3,.7,z-.3,z+.3,Y); }); bb(L,PX-.6,PX+.6,.3,1.3,PZ-3.3,PZ+3.3,burnt?[60,56,52]:[96,100,102]); mesh(L); };
  // the hoist tower shaft up to y1: sand render, a louvre slot, pale floor ledges
  const shaft=(y1,{burnt=0,slot=1}={})=>{ const FS=[[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1],[flip(face('x',TX0)),TZ0,TZ1],[flip(face('z',TZ0)),TX0,TX1]],F=FS[0][0],s0=TZ0+2.1,s1=TZ1-2.7;
    if(burnt){ block(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,0,y1-1.8,m.rub); const hf=s=>y1-3.2+Math.abs(Math.sin(s*.55+1))*3.6; FS.forEach(([f,a,b])=>C.brokenwall(f,a,b,hf,{kind:SN,t:.5})); return; }
    block(TX0,TX1,TZ0,TZ1,0,y1,m.slab); const top=Math.min(y1-2,TH-3), sl=slot&&y1>8?[[s0,s1,4,top]]:[]; C.wall(F,TZ0,TZ1,.02,3.4,'conc',{}); C.wall(F,TZ0,TZ1,3.4,y1,SN,{holes:sl}); C.wall(FS[1][0],TX0,HX0,.02,Math.min(y1,HE),SN,{}); if(y1>HE) C.wall(FS[1][0],TX0,TX1,HE+.05,y1,SN,{}); C.wall(FS[2][0],TZ0,TZ1,.02,y1,SN,{}); C.wall(FS[3][0],TX0,TX1,.02,y1,SN,{});
    if(sl.length) C.louvres(F,s0,s1,4,top,{step:.6,q:[[196,190,172],[184,178,160]],post:2.4}); const L=[]; for(let y=6.4;y<y1-.5;y+=6.4) FS.forEach(([f,a,b],k)=>{ if(k===1&&y<HE) return; const n=4; for(let i=0;i<n;i++) f.bb(L,a-.05+(b-a+.1)*i/n+.01,a-.05+(b-a+.1)*(i+1)/n-.01,y-.16,y+.16,0,.42,shade(C.WHITEB[i%3],.05)); }); if(L.length) mesh(L); };
  const net=(o={})=>C.net(.6,8.4,-11.2,-1.2,HE+3.1,{h:1.0,step:4,y0:HE+.14,skirt:1.0,t:.8,...o});
  return {C,flip,FX,FZ,BX,BZ,buttress,baskets,hallwalls,portal,leaf,missile,trailer,plate,stand,shaft,net};
}

registerBuilding({ id:'il-armory', name:'Israeli Armory', role:'Stores munitions and researches weapons and armor · 4 × 4 tiles', dist:118, ty:18, seed:288,

build(H){
  const {STEEL,add,m,PI,cy,at,bg,bb,bx,shade,face,trim,unit,mesh,block,rounds,drum,forklift,lattice,YEL,RED,tufts,THREE}=H;
  const K=kit(H), {C,FX,FZ}=K, L=[], Q=[], lamp=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };

  // ---------- arsenal hall: cast concrete, slit windows, stepped buttresses with earth baskets between them ----------
  { block(HX0,HX1,HZ0,HZ1,0,HE,m.slab); K.hallwalls(); BUT.forEach(x=>{ K.buttress(x,1); K.buttress(x,-1); }); K.baskets(); [-8.5,-3.5,1.5].forEach(x=>lamp(FZ,x,HE-4.9)); lamp(FZ,HX1-2.3,3.0); [-8.6,-5.8].forEach(z=>lamp(FX,z,HE-4.9));
    const ry=C.seamroof(RF.hall).top; K.net(); unit(3.4,ry,-6.6,3.0,1.2,3.0,2); C.solar(6.6,4.0,ry,{n:4,k:1.4}); C.solar(2.2,4.0,ry,{n:4,k:1.4}); C.coolers(-2.4,6.6,ry,{n:3,ax:'x',k:1.25}); const V=[]; [-7,-9.6,-12.2].forEach(x=>V.push([at(cy(.32,.38,1.2,10),x,ry+.6,6.6),C.WHITEB[1]],[at(cy(.52,.52,.16,10),x,ry+1.25,6.6),C.STEELB[3]])); mesh(V); }

  // ---------- research block on the roof: white, round corners, two window ribbons under sun-shade rings ----------
  { const y0=HE+.14, y1=HE+UE; C.solid(lab,y0,y1,m.black,-.05); [[y0,1.3],[3.4,4.7],[6.5,UE]].forEach(([a,b],i)=>C.box(lab,i?HE+a:a,HE+b,'white',{core:0,len:1.6,h:1.0})); [[1.3,3.4],[4.7,6.5]].forEach(([a,b])=>{ C.glassband(lab,HE+a,HE+b,{rows:1,w:1.25,core:0,warm:.25,post:2}); C.ring(lab,HE+b+.1,{h:.24,d:.85,q:C.WHITEB[2]}); C.ring(lab,HE+a-.08,{h:.2,d:.3,q:C.WHITEB[1]}); });
    const ry=C.seamroof(RF.lab).top; C.solar(-3.4,-6.0,ry,{n:4,k:1.35}); C.solar(-7.4,-6.4,ry,{n:3,k:1.35}); C.coolers(-10.8,-3.6,ry,{n:4,k:1.2}); C.aerials(-9.4,.3,ry,{n:3,h:5,ax:'x'}); unit(-10.8,ry,-9,2.2,1.1,2.2,1); }

  // ---------- the blast door: white portal with the board, one leaf shut, the other rolled out along an outside track ----------
  { const P=K.portal(); K.leaf(DZ0,DZ0+LF); K.leaf(DZ1+PJ+.1,DZ1+PJ+.1+LF,{x:HX1+PD+.55,stripe:0}); C.hsign(face('x',HX1+PD+.1),(DZ0+DZ1)/2,DH+2.25,'נשקייה',{size:1.46,pad:.6}); { const N=[]; C.letters(N,face('x',HX1+PD+1.35),DZ1+PJ+.1+LF/2,DH*.56,'2',2.4,C.WHT,{d0:0,d1:.12}); C.letters(N,face('x',HX1+1.3),DZ0+LF/2-.1,DH*.56,'1',2.4,C.WHT,{d0:0,d1:.12}); mesh(N,m.sign); }
    bx(HX1-6,HX1+.05,0,DH,DZ0+LF,DZ1,m.black); for(let k=1;k<3;k++){ const x=HX1-1.4-k*1.8; [0,1,2,3].forEach(j=>{ const y=.3+j*1.8; bb(L,x-.6,x+.6,y,y+.12,DZ0+LF+.2,DZ1-.4,[110,116,96]); for(let i=0;i<6;i++) L.push([at(cy(.22,.24,1.1,8),x,y+.68,DZ0+LF+.6+i*.62),shade([214,160,52],.25)]); }); } bb(Q,HX1-5.8,HX1-5.6,DH-1.2,DH-1.0,DZ0+LF+.4,DZ1-.4,LT);
    const T=[]; bb(T,HX1+PD+.05,HX1+PD+1.1,DH-.1,DH+.35,DZ0,DZ1+PJ+LF+.4,STEEL[1]); bb(T,HX1+PD+.2,HX1+PD+1.0,0,.12,DZ0,DZ1+PJ+LF+.4,[60,62,64]); bb(T,HX1+PD+.1,HX1+PD+1.1,0,DH+.35,DZ1+PJ+LF+.25,DZ1+PJ+LF+.55,STEEL[0]); mesh(T); [DZ0-PJ*.5,DZ1+PJ*.5].forEach(z=>{ L.push([at(cy(.22,.22,.4,10),HX1+PD+.25,DH+PL-.7,z,0,0,PI/2),[60,60,58]]); add(new THREE.SphereGeometry(.24,8,6),m.flame,HX1+PD+.5,DH+PL-.7,z); }); }

  // ---------- missile on its trailer, rolled half out of the open door ----------
  { K.trailer(L); K.missile(L,MX0-.8,2.8,MZ,{len:9.6,r:.64}); bx(MX0+2.7,MX0+3.3,2.12,3.48,MZ-.68,MZ+.68,m.team); }

  // ---------- armor test range: T-walls and baskets, the pocked plate on its stand, a camera mast and booth ----------
  { block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.slab); C.twall(RX0,RZ0,RX1,RZ0,{h:3.6}); C.hesco(RX0+3.4,RZ1,RX1-.1,RZ1,{rows:2,h:1.25,w:1.4}); K.stand(0); K.plate(); L.push([bg([RX1-1.0,0,RZ1-1.6],[RX1-1.0,7.5,RZ1-1.6],.12,.08,6),[196,204,208]]); bb(L,RX1-1.6,RX1-.4,7.2,7.9,RZ1-2.0,RZ1-1.2,[222,160,38]); bb(L,RX1-1.65,RX1-1.55,7.35,7.75,RZ1-1.85,RZ1-1.35,[30,30,30]); bb(L,RX1-1.5,RX1-.5,0,.4,RZ1-2.1,RZ1-1.1,C.BETON[1]); C.gatehouse(face('x',RX0+3),RZ1-2,2.3,2.4,3.0,{}); }

  // ---------- hoist tower: sand shaft, white hoist house with round corners, yellow jib crane on top ----------
  { K.shaft(TH); const y=TH; C.solid(hoist,y-.4,y+HD,m.black,-.05); C.ring(hoist,y-.2,{h:.4,d:.25,q:C.WHITEB[1]}); C.box(hoist,y,y+1.7,'white',{core:0,len:1.4,h:.85}); C.glassband(hoist,y+1.7,y+3.5,{rows:1,w:1.15,core:0,warm:.3,post:2}); C.box(hoist,y+3.5,y+HD,'white',{core:0,len:1.4,h:.8}); C.ring(hoist,y+3.6,{h:.24,d:.7,q:C.WHITEB[2]}); C.teamband(hoist,y+.8,{h:.5,g:.18}); const yt=C.seamroof({...RF.hoist,band:0}).top;
    // slewing jib crane: short lattice mast, jib out toward the sun, counter jib with ballast, hook
    const cx=(TX0+TX1)/2, cz=(TZ0+TZ1)/2, J=[], jy=yt+4.2; bb(J,cx-1.2,cx+1.2,yt,yt+.6,cz-1.2,cz+1.2,[96,100,102]); lattice(J,[cx,yt+.6,cz],[cx,jy+2.4,cz],[1,0,0],[0,0,1],.7,[222,160,38],.12);
    lattice(J,[cx-CJ,jy,cz],[cx+JIB,jy,cz],[0,1,0],[0,0,1],.5,[222,160,38],.1); bb(J,cx-CJ-.2,cx-CJ+1.8,jy-1.6,jy-.3,cz-.8,cz+.8,[160,158,150]); [cx+JIB-.5,cx-CJ+.5].forEach(x=>J.push([bg([cx,jy+2.4,cz],[x,jy+.5,cz],.05,.05,4),[50,48,44]]));
    bb(J,cx+.9,cx+2.3,jy-1.8,jy-.4,cz+.6,cz+1.9,[214,154,42]); bb(J,cx+1.0,cx+2.4,jy-1.4,jy-.6,cz+.7,cz+2.0,[80,134,148]); const hx=cx+JIB-1.6, hy=jy-3.2; bb(J,hx-.5,hx+.5,jy-.9,jy-.4,cz-.5,cz+.5,[52,56,60]); [-.2,.2].forEach(o=>J.push([bg([hx+o,jy-.9,cz],[hx+o,hy+.5,cz],.04,.04,4),[40,40,40]])); bb(J,hx-.4,hx+.4,hy,hy+.5,cz-.3,cz+.3,YEL); mesh(J);
    add(cy(.9,.9,.5,14),m.team,cx,jy+2.0,cz); add(new THREE.SphereGeometry(.24,8,6),m.lamp,cx,jy+2.6,cz); C.solar(cx-1.9,cz,yt,{n:2,k:1.1});
    // ladder cage up the sunny face of the shaft
    const s=TZ1-1.3, FT=face('x',TX1); for(let yy=.6;yy<TH-.6;yy+=.5) FT.bb(L,s-.4,s+.4,yy,yy+.07,.35,.45,DK); [s-.42,s+.42].forEach(o=>FT.bb(L,o-.05,o+.05,.5,TH-.4,.3,.5,DK)); for(let yy=3;yy<TH-1;yy+=1.6) FT.bb(L,s-.6,s+.6,yy,yy+.08,.4,1.2,YEL); }

  // ---------- finish: shells on pallets along the shaded wall, drums, forklift at the door ----------
  { const P=[]; rounds(P,1.4,HZ1+3.8); rounds(P,-3.6,HZ1+3.8,1.2); drum(P,HX1+PD+1.0,HZ1+4.4,[150,142,112]); drum(P,6.0,HZ1+1.6,RED); drum(P,HX0+.6,HZ1+3.2,[150,142,112]); mesh(P); forklift(HX1+PD+4.6,DZ0-PJ-1.2,PI*.5); }
  mesh(L); mesh(Q,m.sign); tufts([[HX0-.6,HZ1+.6],[RX1+.4,RZ0-.6],[TX0-.8,TZ1+.8],[HX1+.4,HZ1+4.6]]);
},

// 1: hall slab, first concrete columns and the first lift of wall, tower foundation under its form, portal footings, empty baskets, bars and panels on site
build1(H){
  const {m,block,face,siteboard,mesh,bb,shade,pick,YEL}=H, K=kit(H), {C,FX,FZ}=K;
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.slab); block(HX1,HX1+PD,DZ0-PJ,DZ1+PJ,0,1.2,m.slab); C.wall(face('x',HX1+PD),DZ0-PJ,DZ1+PJ,.02,1.2,'white',{});
  C.cframe({x0:HX0+.4,x1:HX1-.4,z0:HZ0+.4,z1:HZ1-.4},[HE],{y0:.5,nx:5,nz:4,upto:.2,w:.8}); C.wall(FZ,HX0,HX1,.02,2.0,'conc',{}); block(HX0+.05,HX1-.05,HZ1-.7,HZ1-.02,.4,1.95,m.slab); K.shaft(4.2,{slot:0}); const L=[]; bb(L,TX0-.3,TX1+.3,4.2,5.3,TZ0-.3,TZ1+.3,[222,160,38]);
  for(let i=0;i<6;i++) [TZ0+.4,TZ1-.4].forEach(z=>bb(L,TX0+.4+i*1.2,TX0+.48+i*1.2,5.3,6.1,z-.04,z+.04,C.REBAR)); for(let k=0;k<5;k++) for(let i=0;i<3;i++) bb(L,-6+i*2.4,-3.7+i*2.4,.5+k*.3,.76+k*.3,-6,-3.8,shade(pick(C.BETON),.12)); for(let k=0;k<3;k++) for(let i=0;i<8;i++) bb(L,-11,-3,.52+k*.2,.62+k*.2,2+i*.28,2.1+i*.28,shade(C.REBAR,.3)); for(let k=0;k<4;k++) for(let i=0;i<2;i++) bb(L,RX0+1+i*2.5,RX0+3.4+i*2.5,.3+k*.3,.56+k*.3,RZ1-3.6,RZ1-1.4,shade(pick(C.WHITEB),.1)); [[HX1+.6,HZ1+.6],[HX0-.4,HZ1+.5]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L); C.hesco(HX1+1.0,HZ0+.2,HX1+1.0,-7.4,{rows:1,h:1.2,w:1.35}); siteboard(HX1+PD+1.4,HZ1+1.6,0);
},

// 2: concrete skeleton of the hall with its first walls and buttresses, portal jambs half cast, floors of the research block, tower half high in scaffold
build2(H){
  const {m,block,face,siteboard,scaffold,mesh,bb,shade,pick}=H, K=kit(H), {C,FX,FZ,BX}=K;
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.slab); C.cframe({x0:HX0+.4,x1:HX1-.4,z0:HZ0+.4,z1:HZ1-.4},[7,HE-.4],{y0:.5,nx:5,nz:4,w:.8,slabs:0,props:0}); C.roofframe({...RF.hall,part:.45}); { const L=[]; [[HZ0+.4],[HZ1-.4]].forEach(([z])=>bb(L,HX0+.2,HX1-.2,6.5,7,z-.3,z+.3,C.BETON[1])); [HX0+.4,HX1-.4].forEach(x=>bb(L,x-.3,x+.3,6.5,7,HZ0+.2,HZ1-.2,C.BETON[0])); mesh(L); }
  C.wall(FZ,HX0,HX1,.02,5.6,'conc',{}); block(HX0+.05,HX1-.05,HZ1-.7,HZ1-.02,.4,5.5,m.slab); C.wall(FX,HZ0,DZ0-PJ,.02,4.2,'conc',{}); block(HX1-.7,HX1-.02,HZ0+.05,DZ0-PJ,.4,4.1,m.slab); C.wall(BX,HZ0,HZ1,.02,HE-.5,'conc',{}); block(HX0+.02,HX0+.6,HZ0+.05,HZ1-.05,.4,HE-.6,m.slab); BUT.forEach(x=>{ K.buttress(x,1,{h:5.6}); }); K.portal({lintel:0,h:6.5});
  C.cframe({x0:UX0+.4,x1:UX1-.4,z0:UZ0+.4,z1:UZ1-.4},[HE+3.7,HE+UE-.3],{y0:HE,nx:3,nz:3,slabs:0,props:0}); C.roofframe({...RF.lab,part:.3}); K.shaft(18,{slot:0}); { const L=[]; bb(L,TX0-.3,TX1+.3,18,20,TZ0-.3,TZ1+.3,[222,160,38]); for(let i=0;i<5;i++) bb(L,TX1+.3,TX1+.45,18,20.2,TZ0+.2+i*1.6,TZ0+.4+i*1.6,[60,60,60]); mesh(L); } scaffold(face('x',TX1),TZ0,TZ1,18.6);
  const L=[]; for(let k=0;k<4;k++) for(let i=0;i<2;i++) bb(L,RX0+1+i*2.5,RX0+3.4+i*2.5,.3+k*.3,.56+k*.3,RZ1-3.6,RZ1-1.4,shade(pick(C.WHITEB),.1)); mesh(L); siteboard(HX1+PD+1.4,HZ1+1.6,0);
},

// 3: hall closed and roofed, portal finished without its doors or board, research block walled without glass, tower at full height without its hoist house, net poles only
build3(H){
  const {m,block,face,siteboard,scaffold,mesh,bb,bx,shade,pick,trim}=H, K=kit(H), {C,FX,FZ}=K;
  block(HX0,HX1,HZ0,HZ1,0,HE,m.slab); K.hallwalls(0); BUT.forEach(x=>{ K.buttress(x,1); K.buttress(x,-1); }); C.seamroof(RF.hall); K.net({part:'frame'}); K.portal({}); bx(HX1-1.2,HX1+.05,0,DH,DZ0,DZ1,m.black); C.hesco(HX1+1.0,HZ0+.2,HX1+1.0,DZ0-PJ-.2,{rows:2,h:1.2,w:1.35});
  C.solid(lab,HE+.14,HE+UE,m.black,-.4); [[.14,1.3],[3.4,4.7]].forEach(([a,b])=>C.box(lab,HE+a,HE+b,'white',{core:0,len:1.6,h:1.0})); C.cframe({x0:UX0+.4,x1:UX1-.4,z0:UZ0+.4,z1:UZ1-.4},[HE+UE-.3],{y0:HE+.2,nx:3,nz:3,slabs:0,props:0}); C.roofframe({...RF.lab,part:.6}); scaffold(face('x',UX1+.2),UZ0,UZ1-3,.1); 
  K.shaft(TH); C.seamroof(RF.tow); { const L=[]; C.segs(hoist,-.5,2.4).forEach(s=>bb(L,s.a[0]-.18,s.a[0]+.18,TH+.1,TH+2.6,s.a[1]-.18,s.a[1]+.18,shade(pick(C.BETON),.1))); mesh(L); }
  block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.slab); C.twall(RX0,RZ0,RX1,RZ0,{h:3.6}); K.stand(0); siteboard(HX1+PD+1.4,HZ1+1.6,0);
},

// hit hard: roof slabs down, concrete walls ragged and burnt, baskets torn, research block a burnt shell, tower snapped with its jib across the wreck, the open leaf blown flat, missile burnt out
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,trim,mesh,bb,at,cy}=H, K=kit(H), {C,FX,FZ,flip}=K, BB=C.soot(C.BETON), HP={cols:[...BB,...C.soot(C.SAND)]};
  scorch(HX0-2,RX1,TZ0,HZ1+4); block(HX0,HX1,HZ0,HZ1,0,.6,m.rub); const hz=C.holes([-8.5,-3.5,6.7].map(x=>[x,HE-2.9]),2.3,1.3).concat([[5.9,7.5,0,2.75]]);
  C.brokenwall(FZ,HX0,HX1,s=>s>-1&&s<4?5:HE-1.2-Math.abs(s+4)*.18,{kind:'conc',holes:hz}); C.brokenwall(FX,HZ0,DZ0-PJ,s=>11.4+Math.sin(s)*1.4,{kind:'conc',holes:C.holes([[-10,HE-2.9]],1.7,1.3)}); C.brokenwall(FX,DZ1+PJ,HZ1,s=>8,{kind:'conc'}); broken(flip(face('x',HX0+.5)),HZ0,HZ1,s=>HE-1.5,{cols:BB}); broken(flip(face('z',HZ0+.5)),HX0,HX1,s=>HE-1-Math.max(0,s)*.3,{cols:BB});
  C.cframe({x0:HX0+.8,x1:HX1-.8,z0:HZ0+.8,z1:HZ1-.8},[HE-2.6],{y0:.5,nx:4,nz:3,w:.7,slabs:0,props:0}); C.brokenroof({...RF.hall,y:HE-2.2,keep:.45,drop:8}); BUT.forEach((x,i)=>K.buttress(x,1,{h:i===2?6:HE-3,cols:SOOT})); K.baskets({burnt:1}); trim(face('z',HZ1+.2),HX0+.2,-9.4,HE-2.6,.3);
  // the white block on the roof, burnt out, its round corner still up
  C.box({...lab,z1:UZ1},HE-1.6,HE+1.2,'white',{core:0,cols:C.soot(C.WHITEB),rough:.2}); C.roundwall(UX1-3,UZ1-3,3,0,PI2,HE+1.2,HE+5.2,'white',{cols:C.soot(C.WHITEB),top:a=>HE+3.4+1.6*Math.sin(a*3)}); C.cframe({x0:UX0+.6,x1:UX1-.6,z0:UZ0+.6,z1:UZ1-.6},[HE+4.4],{y0:HE-2,nx:2,nz:2,slabs:0,props:0}); C.brokenroof({...RF.lab,r:0,y:HE+4.6,over:-.4,keep:.4,drop:5,p:.4}); rubble(UX0+1,UX1-1,UZ0+1,UZ1-1,HE+1,40,HP);
  K.portal({lintel:0,burnt:1,h:DH+1.6}); K.leaf(DZ0,DZ0+LF,{cols:SOOT,stripe:0}); const L=[]; bb(L,HX1+PD+.1,HX1+PD+1.0,0,.9,DZ0+LF+.6,DZ1+PJ+LF,[92,88,78]); for(let z=DZ0+LF+.9;z<DZ1+PJ+LF-.3;z+=1.05) bb(L,HX1+PD+1.0,HX1+PD+1.4,0,.75,z,z+.5,[78,74,66]);
  rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,4.2,240,{ember:.12,...HP}); K.shaft(21,{burnt:1}); const J=[]; H.lattice(J,[TX1+.4,20.5,(TZ0+TZ1)/2],[.4,HE-1.4,3.4],[0,1,0],[.6,0,.8],.5,[150,112,46],.12); H.lattice(J,[.4,HE-1.4,3.4],[1.4,3.4,HZ1+1.4],[1,0,0],[0,0,1],.5,[140,104,44],.12); mesh(J);
  K.trailer(L,{burnt:1}); K.missile(L,MX0-1.0,2.0,MZ,{burnt:1}); mesh(L); rubble(MX0+2,MX1,MZ-2,MZ+2,1.2,30,{ember:.15}); block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.rub); C.twall(RX0,RZ0,RX1,RZ0,{h:3.6,burnt:1}); C.hesco(RX0+3.4,RZ1,RX1-.1,RZ1,{rows:2,h:1.25,w:1.4,burnt:1}); K.stand(1); K.plate({burnt:1});
},

// low heap of concrete: tower stump, stubs of the buttresses, half a door leaf, baskets and the plate down on its face
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,at,GEO,R,J,shade,pick}=H, K=kit(H), {C,FX,FZ,flip}=K, BB=C.soot(C.BETON), HP={cols:[...BB,...C.soot(C.SAND),[204,198,184],[190,184,168],[214,194,156]]};
  scorch(HX0-2,RX1,TZ0,HZ1+4); block(HX0,HX1,HZ0,HZ1,0,.5,m.rub); broken(flip(face('z',HZ0+.5)),HX0,HX1,s=>2.6-Math.max(0,s+4)*.06,{cols:BB}); broken(flip(face('x',HX0+.5)),HZ0,HZ1,s=>2.4,{cols:BB}); C.brokenwall(FZ,HX0,HX1,s=>s<-3?2.6:1.4,{kind:'conc'}); C.brokenwall(FX,HZ0,DZ0-PJ,s=>2.2,{kind:'conc'}); BUT.forEach((x,i)=>K.buttress(x,1,{h:[4.4,2.4,3.4,2][i],cols:SOOT}));
  rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,3.0,320,HP); const L=[]; for(let i=0;i<22;i++) L.push([at(GEO(2+R(),.32,2+R()),HX0+3+R()*17,1.2+R()*1.6,HZ0+3+R()*16,J(.6),R()*3,J(.6)),shade(pick(BB),.2)]); mesh(L); K.leaf(DZ0,DZ0+LF,{cols:SOOT,stripe:0}).scale.y=.28; K.shaft(6.6,{burnt:1}); rubble(TX0+.4,TX1+1,TZ0+.4,TZ1+1,2.0,50,HP); K.baskets({burnt:1,rows:2});
  C.twall(RX0,RZ0,RX1,RZ0,{h:3.0,burnt:1,gone:.7}); K.plate({burnt:1,down:1}); rubble(RX0,RX1,RZ0+1,RZ1,1.0,40,HP);
}}); }
