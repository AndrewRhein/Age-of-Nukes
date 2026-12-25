// French arsenal (fr-armory), 4 × 4 tiles: the same plan as `armory`. Kept: the massive hall braced by stepped buttresses, the blast-door
// portal with one leaf shut, the other rolled aside and a missile on its trailer coming out, the research block on the roof, the tall hoist
// tower with its yellow jib crane, and the armour test plate between two low blast walls.
// French: brick and stone in the manner of 1610. Rose-red brick with heavy toothed corner stones, stone buttresses and stone window arches, steep
// blue-grey slate roofs with stone dormers on all three masses, a portal wholly of dressed stone under a slate gable, the sign ARSENAL,
// grey-green iron doors with big numbers, a white missile with a dark nose.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const HX0=-14, HX1=9, HZ0=-12, HZ1=10, HE=14;                // arsenal hall: walls and eaves
const UX0=-13, UX1=-1, UZ0=-11, UZ1=2, UE=7.5;               // research block on the hall roof, its height above the roof
const TX0=-19.5, TX1=-12.5, TZ0=-17.5, TZ1=-10.5, TH=34;     // hoist tower
const DZ0=-1.5, DZ1=7.5, DH=10.5, PD=1.8, PJ=1.7, PL=3.0;    // blast door opening, its height, portal depth, jamb width, lintel height
const LF=(DZ1-DZ0)/2;                                        // one door leaf: half the opening
const RX0=11.5, RX1=19.5, RZ0=-15.5, RZ1=-5.5;              // armor test range
const PX=16.2, PZ=(RZ0+RZ1)/2, PT=.42;                       // test plate centre, its tilt back
const MZ=5.4, MX0=HX1-1.6, MX1=MX0+9.2;                       // missile trailer rolling out of the open half of the door
const BUT=[-11,-6,-1,4];                                     // buttress positions along both long walls
const HWL=[-9.6,-5.6];
const JIB=13, CJ=5;                                          // tower jib reach toward +X, counter jib

const WB=[2.6,7.6,12.9];                                     // pale brick courses on the hall
const RED3=[[176,92,72],[162,82,63],[190,104,82],[150,74,57],[180,96,75]];          // rose-red brick
const STN=[[214,202,174],[206,193,164],[222,211,186],[198,186,158]];                  // dressed stone
const DOORG=[[92,110,106],[83,100,97],[101,119,115]];
// every slate roof, shared by all states
const RF={ hall:{x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:HE,h:3.0,run:2.0,over:.6,kind:'skirt',mat:'slate'},
  lab:{x0:UX0,x1:UX1,z0:UZ0,z1:UZ1,y:HE+UE,h:4.5,h1:3.3,run:1.5,over:.6,kind:'mansard',mat:'slate',crest:.7},
  hoist:{x0:TX0-.4,x1:TX1+.4,z0:TZ0-.4,z1:TZ1+.4,y:TH+5,h:2.0,run:1.4,over:.45,kind:'skirt',mat:'slate',fine:.85} };
const kitC=H=>H.frKit||(H.frKit=FR(H));
const W=[232,229,219], DK=[52,60,66], LT=[255,226,160];
const SOOT=[[84,78,72],[70,66,62],[96,90,84],[62,58,55]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

// shared parts, drawn from the same dimensions in every state
function kit(H){
  const {m,bb,bg,at,cy,GEO,mesh,add,group,shade,pick,face,skin,hazard,block,CONC,YEL,THREE,PI}=H;
  const C=kitC(H), panels={cols:RED3}, WH=C.ST, wallb=(F,a,b,y0,y1,o={})=>C.brick(F,a,b,y0,y1,{cols:RED3,bands:WB,...o});
  const FX=face('x',HX1), FZ=face('z',HZ1), BX=flip(face('x',HX0)), BZ=flip(face('z',HZ0));
  // stepped concrete buttress against a long wall: three set-back lifts. sgn: +1 on the +Z wall, -1 on the -Z wall
  const buttress=(x,sgn,{h=HE-1.5,burnt=0}={})=>{ const L=[],z=sgn>0?HZ1:HZ0,lifts=[[2.6,0,h*.4],[1.8,h*.4,h*.72],[1.0,h*.72,h]];
    lifts.forEach(([d,y0,y1],k)=>{ const z0=sgn>0?z:z-d,z1=sgn>0?z+d:z,wd=.8; bb(L,x-wd+.06,x+wd-.06,y0,y1,sgn>0?z0:z0+.08,sgn>0?z1-.08:z1,burnt?[60,54,50]:[112,104,90]); const n=Math.max(1,Math.round((y1-y0)/.72)),e=(y1-y0)/n; for(let i=0;i<n;i++){ const pale=!burnt&&i===n-1, c=()=>shade(pick(burnt?C.burn(STN):STN),.16), a=y0+i*e+.03,b=y0+(i+1)*e-.03; (i%2?[[-wd,.05],[.09,wd]]:[[-wd,-.3],[-.26,.3],[.34,wd]]).forEach(([p,q])=>bb(L,x+p,x+q,a,b,z0,z1,c())); }
      bb(L,x-.92,x+.92,y1-.05,y1+.2,sgn>0?z0:z0-.14,sgn>0?z1+.14:z1,burnt?[104,98,92]:shade(WH,.06)); if(!k&&!burnt) bb(L,x-.95,x+.95,0,1.2,sgn>0?z0:z0-.16,sgn>0?z1+.16:z1,shade(pick(C.GRANIT),.1)); }); mesh(L,m.any); };
  // the blast-door portal: projecting concrete frame, deep reveal, heavy lintel
  const portal=(cols=0,{lintel=1,burnt=0,sign=1}={})=>{ const x0=HX1,x1=HX1+PD,z0=DZ0-PJ,z1=DZ1+PJ,T={cols:burnt?C.burn(STN):STN,len:1.7,h:.8,gap:.08,d1:.22},top=DH+PL;
    block(x0,x1,z0,DZ0,0,top,burnt?m.rub:m.slab); block(x0,x1,DZ1,z1,0,top,burnt?m.rub:m.slab); if(lintel) block(x0,x1,DZ0,DZ1,DH,top,m.slab);
    const F=face('x',x1); [[z0,DZ0],[DZ1,z1]].forEach(([a,b])=>C.brick(F,a,b,0,top,T)); if(lintel) C.brick(F,DZ0,DZ1,DH,top,T); C.brick(face('z',z1),x0,x1,0,top,T); C.brick(C.flip(face('z',z0)),x0,x1,0,top,T);
    const L=[]; [DZ0,DZ1].forEach((z,k)=>bb(L,x0-.2,x1,0,DH,k?z-.12:z,k?z:z+.12,[70,74,76])); if(lintel) bb(L,x0-.2,x1,DH-.12,DH,DZ0,DZ1,[70,74,76]);
    if(!burnt) [[z0-.16,DZ0-.62],[DZ1+.62,z1+.16]].forEach(([a,b])=>F.bb(L,a,b,0,1.2,0,.42,C.GRANIT[0]));
    if(!burnt&&lintel){ // cornice and a steep slate gable with a round window in dressed stone
      C.cornice(F,z0,z1,top+.45,{h:.8,d:.5,bs:1.2,e0:1,e1:1}); block(x0-1.6,x1-.02,z0,z1,top-.1,top+.42,m.slab); C.seamroof({x0:x0-1.8,x1,z0,z1,y:top+.45,h:3.6,over:.35,kind:'gable',ax:'x',gable:'render',gcols:STN,mat:'slate',fine:.85,s:.8,band:0}); C.ovale(face('x',x1+.03),[[(z0+z1)/2,top+1.7]],1.3,1.3,{}); }
    mesh(L); if(!burnt){ hazard(F,DZ0-.6,DZ0,0,DH,0,.36,1); hazard(F,DZ1,DZ1+.6,0,DH,0,.36,1); if(sign) C.hsign(face('x',x1+.16),(DZ0+DZ1)/2,DH+1.35,'ARSENAL',{size:1.3,bg:C.SIGNBURG,pad:.55}); } return F; };
  // one ribbed steel door leaf, about a metre thick
  const leaf=(z0,z1,{x=HX1+.5,cols=DOORG,stripe=1}={})=>{ const L=[],h=DH-.1;
    bb(L,-.5,.5,0,h,z0,z1,shade(pick(cols),.05)); for(let yy=.55;yy<h-.3;yy+=1.05) bb(L,.5,.78,yy,yy+.55,z0+.15,z1-.15,shade(pick(cols),.14));
    [z0+.35,(z0+z1)/2,z1-.35].forEach(s=>bb(L,.5,.86,.2,h-.2,s-.18,s+.18,shade(pick(cols),.1).map(a=>a*.88)));
    if(stripe){ const n=Math.round(h/.62); for(let i=0;i<n;i++) bb(L,.5,.9,i*h/n,(i+1)*h/n,z1-.5,z1-.05,i%2?[30,30,30]:[222,170,40]); }
    const g=mesh(L); g.position.set(x,0,0); return g; };
  // a ballistic missile: white body, grey-green bands, dark nose cone, four fins, along +X from x0
  const missile=(L,x0,y,z,{len=8.6,r=.56,burnt=0}={})=>{ const Wt=burnt?[66,66,58]:[230,228,218], Ol=burnt?[60,58,56]:[82,100,92], Rd=burnt?[70,64,60]:[60,70,76], k=q=>shade(q,.05);
    L.push([at(cy(r,r,len-2.2,18),x0+(len-2.2)/2,y,z,0,0,PI/2),k(Wt)],[at(new THREE.ConeGeometry(r,2.2,18),x0+len-1.1,y,z,0,0,-PI/2),k(Rd)]);
    [.8,len*.55].forEach(o=>L.push([at(cy(r+.02,r+.02,.3,18),x0+o,y,z,0,0,PI/2),k(Ol)])); L.push([at(cy(r*.8,r*.95,.4,16),x0-.2,y,z,0,0,PI/2),[50,50,50]]);
    for(let i=0;i<4;i++){ const a=i*PI/2+PI/4; L.push([at(GEO(1.2,.08,.9),x0+.7,y+Math.sin(a)*(r+.4),z+Math.cos(a)*(r+.4),a,0,0),k(Ol)]); } };
  // missile transport trailer: low frame, cradle saddles, six wheels, drawbar toward +X
  const trailer=(L,{burnt=0}={})=>{ const F=burnt?[52,50,48]:[74,82,58], X0=MX0, X1=MX1, y=1.15;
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
  // a low concrete blast wall along x at z, h high, with a coping; hf gives a ragged height
  const blastwall=(z,h,{cols=CONC,x0=RX0,x1=RX1,hf=null}={})=>{ const L=[],n=Math.round((x1-x0)/2.3); for(let i=0;i<n;i++){ const a=x0+i*(x1-x0)/n,b=a+(x1-x0)/n,hh=hf?hf((a+b)/2):h; for(let y=0;y<hh-.05;y+=1.5) bb(L,a+.03,b-.03,y+.03,Math.min(hh,y+1.5),z-.6,z+.6,shade(pick(cols),.12)); if(!hf) bb(L,a,b,hh,hh+.2,z-.7,z+.7,shade([196,192,182],.06)); } mesh(L,m.any); };
  // the hoist tower shaft up to y1, with a louvre slot and floor ledges
  const shaft=(y1,{burnt=0,slot=1}={})=>{ const FS=[[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1],[flip(face('x',TX0)),TZ0,TZ1],[flip(face('z',TZ0)),TX0,TX1]], F=FS[0][0], s0=TZ0+2.3, s1=TZ1-2.3, bands=[]; for(let y=6.4;y<y1-.5;y+=6.4) bands.push(y);
    if(burnt){ block(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,0,y1-1.6,m.rub); const hf=s=>y1-3.2+Math.abs(Math.sin(s*.55+1))*3.6; FS.forEach(([F,a,b])=>C.brokenwall(F,a,b,hf,{bands,cols:C.burn(RED3)})); return; }
    block(TX0,TX1,TZ0,TZ1,0,y1,m.slab); const top=Math.min(y1-2,TH-3), sl=slot&&y1>8?[[s0,s1,4,top]]:[]; FS.forEach(([F,a,b],k)=>C.brick(F,a,b,k===1&&y1>HE?HE-1:0,y1,{cols:RED3,holes:k?[]:sl,len:1.3,h:.5})); if(y1>HE) C.brick(FS[1][0],TX0,HX0,0,HE-1,{cols:RED3,len:1.3,h:.5});
    if(sl.length){ const L=[]; F.bx(s0,s1,4,top,-.05,.05,m.black); for(let y=4.2;y<top-.2;y+=.6) F.bb(L,s0,s1,y,y+.3,.05,.3,shade(DOORG[1],.14)); [s0,s1].forEach(s=>F.bb(L,s-.17,s+.17,4,top,0,.42,W)); F.bb(L,s0-.35,s1+.35,3.7,4,0,.5,W); F.bb(L,s0-.35,s1+.35,top,top+.35,0,.5,W); mesh(L); }
    bands.forEach(y=>FS.forEach(([F,a,b],k)=>{ C.stringcourse(F,a-.2,(k===1&&y<HE?HX0:b)+.2,y,{h:.55,d:.36}); })); C.quoins(TX1,TZ1,HE+2,y1,1,1,{l:1.4,h:.85}); C.quoins(TX1,TZ0,1,y1,1,-1,{l:1.4,h:.85}); C.quoins(TX0,TZ1,HE+2,y1,-1,1,{l:1.4,h:.85}); };
  // finished brick walls of the hall: stone foot, stone-arched windows between the buttresses
  const HWZ=[-8.5,-3.5,1.5], HWX=[-9.6,-5.6], WW=2.1, WHT=3.5, WS=8.4;
  const hallwalls=(glass=1)=>{ const pz=HWZ.map(s=>[s,WS]), px=HWX.map(s=>[s,WS]), o={cols:RED3,ring:[WH,C.LIME[0]],glass};
    [[FZ,HX0,HX1,[...C.archholes(pz,WW,WHT),[5.9,7.5,0,2.75]]],[FX,HZ0,DZ0-PJ,C.archholes(px,WW,WHT)],[FX,DZ1+PJ,HZ1,[]],[BX,HZ0,HZ1,[]],[BZ,HX0,HX1,[]]].forEach(([F,a,b,holes])=>{ wallb(F,a,b,1.2,HE,{holes}); C.rustic(F,a,b,0,1.2,{cols:C.LIME,holes:holes.filter(h=>h[2]<1),h:.6}); });
    C.archwins(FZ,pz,WW,WHT,o); C.archwins(FX,px,WW,WHT,o); };
  return {panels,FX,FZ,BX,BZ,buttress,portal,leaf,missile,trailer,plate,stand,blastwall,shaft,C,wallb,hallwalls};
}

registerBuilding({ id:'fr-armory', name:'French Armory', role:'Stores munitions and researches weapons and armor · 4 × 4 tiles', dist:118, ty:18, seed:288,

build(H){
  const {skin,STEEL,add,m,PI,cy,at,bg,bb,bx,face,trim,glaze,unit,mesh,block,flat,pdoor,rounds,drum,forklift,lattice,YEL,RED,BLU,tufts,THREE}=H;
  const K=kit(H), {C,FX,FZ,BX,BZ}=K, {shade,pick}=H, lamp=(L,Q,F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };

  // ---------- arsenal hall: brick walls, high arched windows, stepped stone buttresses, slate roof round a flat deck ----------
  { block(HX0,HX1,HZ0,HZ1,0,HE,m.slab); K.hallwalls(); C.quoins(HX1,HZ1,1.3,HE-1,1,1,{h:.8,l:1.4}); C.quoins(HX1,HZ0,1.3,HE-1,1,-1,{h:.8,l:1.4}); C.quoins(HX0,HZ1,1.3,HE-1,-1,1,{h:.8,l:1.4});
    BUT.forEach(x=>{ K.buttress(x,1); K.buttress(x,-1); });
    pdoor(FZ,6.7,[52,84,68],{w:1.4,h:2.5}); C.cornice(FZ,HX0,HX1,HE-.05,{h:.9,d:.42,bs:1.3}); C.cornice(FX,HZ0,DZ0-PJ,HE-.05,{h:.9,d:.42,bs:1.3});
    C.seamroof(RF.hall); [-8.5,-3.5,1.5,6.2].forEach(x=>C.lucarne(RF.hall,'z+',x,{t:.05,w:1.6,h:2.0})); HWL.forEach(z=>C.lucarne(RF.hall,'x+',z,{t:.05,w:1.6,h:2.0})); const ry=HE+RF.hall.h; { const D=[]; for(let i=0;i<8;i++) for(let j=0;j<8;j++){ const a=HX0+2.05,b=HX1-2.05,c=HZ0+2.05,d=HZ1-2.05; bb(D,a+i*(b-a)/8+.05,a+(i+1)*(b-a)/8-.05,ry-.02,ry+.1,c+j*(d-c)/8+.05,c+(j+1)*(d-c)/8-.05,shade([128,128,122],.18)); } mesh(D); }
    // corner fins and lamps
    const L=[],Q=[]; [-8.5,-3.5,1.5].forEach(x=>lamp(L,Q,FZ,x,7.0)); lamp(L,Q,FZ,6.7,3.0); HWL.forEach(z=>lamp(L,Q,FX,z,7.0)); mesh(L); mesh(Q,m.sign);
    // roof: plant, vents, a hatch toward the door end
    unit(3.0,ry,-6.6,3.0,1.2,3.0,2); unit(4.6,ry,-1.2,2.2,1.0,2.2,1); C.cheminee(2.2,3.2,ry-.2,ry+4.2,{w:1.1,d:2.6,cols:RED3});
    const V=[]; [[-1,5.6],[-4.4,5.6],[-7.8,5.6],[-11,5.6]].forEach(([x,z])=>{ V.push([at(cy(.32,.38,1.2,10),x,ry+.6,z),[176,182,186]],[at(cy(.52,.52,.16,10),x,ry+1.25,z),[120,126,130]]); }); bb(V,3.6,5.6,ry,ry+.6,4.6,6.2,[150,156,158]); mesh(V); }

  // ---------- research block on the roof: tall casements on both lit faces, slate mansard with dormers and an antenna ----------
  { const y0=HE+.1, y1=HE+UE, F=face('x',UX1), Z=face('z',UZ1);
    block(UX0,UX1,UZ0,UZ1,y0,y1,m.slab); const pz=C.grid(C.spread(UX0+.6,UX1-.6,3),[HE+4.9]), px=C.grid(C.spread(UZ0+.6,UZ1-.6,3),[HE+4.9]), ww=1.5, wh=2.9;
    [[F,UZ0,UZ1,px],[Z,UX0,UX1,pz],[flip(face('x',UX0)),UZ0,UZ1,[]],[flip(face('z',UZ0)),UX0,UX1,[]]].forEach(([f,a,b,P])=>{ C.brick(f,a,b,y0,y1,{cols:RED3,holes:C.holes(P,ww,wh),bands:[HE+2.4]}); if(P.length) C.fenetres(f,P,ww,wh,{style:'corniche',rail:1,warm:.2,k:.9}); C.cornice(f,a,b,y1,{h:.8,d:.4,bs:1.2}); });
    C.quoins(UX1,UZ1,y0+1.9,y1-.7,1,1,{l:1.2,h:.75}); C.quoins(UX1,UZ0,y0+1.9,y1-.7,1,-1,{l:1.2,h:.75}); C.quoins(UX0,UZ1,y0+1.9,y1-.7,-1,1,{l:1.2,h:.75});
    C.seamroof(RF.lab); C.spread(UZ0+.6,UZ1-.6,3).forEach(z=>C.lucarne(RF.lab,'x+',z,{t:.06,w:1.5,h:2.1})); C.spread(UX0+.6,UX1-.6,3).forEach(x=>C.lucarne(RF.lab,'z+',x,{t:.06,w:1.5,h:2.1})); C.cheminee(-11,-6.6,y1+1,y1+6.2,{w:1.0,d:2.6,cols:RED3}); const ry=y1+3.6; const A=[]; A.push([bg([-3.2,ry-.6,-2.4],[-3.2,ry+6,-2.4],.09,.04,5),[60,66,70]]); [2.2,4.0].forEach(h=>A.push([bg([-3.2,ry+h,-2.4],[-2.0,ry+h-.3,-2.4],.03,.03,4),[60,66,70]])); mesh(A); add(new THREE.SphereGeometry(.16,8,6),m.lamp,-3.2,ry+6.05,-2.4); }

  // ---------- the blast door: portal, one leaf shut, the other rolled out along an outside track ----------
  { const P=K.portal(); K.leaf(DZ0,DZ0+LF); K.leaf(DZ1+PJ+.1,DZ1+PJ+.1+LF,{x:HX1+PD+.55,stripe:0}); { const N=[]; C.letters(N,face('x',HX1+PD+1.35),DZ1+PJ+.1+LF/2,DH*.56,'2',2.5,C.LETTER,{d0:0,d1:.12,weight:.18}); mesh(N,m.sign); }
    // dark interior behind the open half: racks of shells under warm light
    bx(HX1-6,HX1+.05,0,DH,DZ0+LF,DZ1,m.black); const L=[],Q=[];
    for(let k=1;k<3;k++){ const x=HX1-1.4-k*1.8; [0,1,2,3].forEach(j=>{ const y=.3+j*1.8; bb(L,x-.6,x+.6,y,y+.12,DZ0+LF+.2,DZ1-.4,[44,98,150]); for(let i=0;i<6;i++) L.push([at(cy(.22,.24,1.1,8),x,y+.68,DZ0+LF+.6+i*.62),H.shade([214,160,52],.25)]); }); }
    bb(Q,HX1-5.8,HX1-5.6,DH-1.2,DH-1.0,DZ0+LF+.4,DZ1-.4,LT); mesh(L); mesh(Q,m.sign);
    // outside track and header for the rolling leaf, warning lamps, a number board on the lintel
    const T=[]; bb(T,HX1+PD+.05,HX1+PD+1.1,DH+.1,DH+.55,DZ0,DZ1+PJ+LF+.4,STEEL[1]); bb(T,HX1+PD+.2,HX1+PD+1.0,0,.12,DZ0,DZ1+PJ+LF+.4,[60,62,64]); bb(T,HX1+PD+.1,HX1+PD+1.1,0,DH+.55,DZ1+PJ+LF+.25,DZ1+PJ+LF+.55,STEEL[0]);
    [DZ0-PJ*.5,DZ1+PJ*.5].forEach(z=>T.push([at(cy(.22,.22,.4,10),HX1+PD+.25,DH+PL-.8,z,0,0,PI/2),[60,60,58]])); mesh(T);
    { const N=[]; C.letters(N,face('x',HX1+1.3),(DZ0+DZ0+LF)/2-.1,DH*.56,'1',2.5,C.LETTER,{d0:0,d1:.12,weight:.18}); mesh(N,m.sign); }
    [DZ0-PJ*.5,DZ1+PJ*.5].forEach(z=>add(new THREE.SphereGeometry(.24,8,6),m.flame,HX1+PD+.5,DH+PL-.8,z)); }

  // ---------- missile on its trailer, rolled half out of the open door ----------
  { const L=[]; K.trailer(L); K.missile(L,MX0-.8,2.8,MZ,{len:9.6,r:.64}); mesh(L); bx(MX0+2.7,MX0+3.3,2.12,3.48,MZ-.68,MZ+.68,m.team); }

  // ---------- armor test range: two low blast walls, the pocked plate on its stand, a camera mast and hut ----------
  { block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.slab); K.blastwall(RZ0,3.2); K.blastwall(RZ1,2.6,{x0:RX0+3.2}); K.stand(0); K.plate();
    const L=[],Q=[]; L.push([bg([RX1-1.0,0,RZ1-1.4],[RX1-1.0,7.5,RZ1-1.4],.12,.08,6),[196,204,208]]); bb(L,RX1-1.6,RX1-.4,7.2,7.9,RZ1-1.8,RZ1-1.0,[222,160,38]); bb(L,RX1-1.65,RX1-1.55,7.35,7.75,RZ1-1.65,RZ1-1.15,[30,30,30]); bb(L,RX1-1.5,RX1-.5,0,.3,RZ1-1.9,RZ1-.9,[180,180,174]);
    for(let j=0;j<6;j++) bb(L,RX0+.3,RX0+2.9,j*.52,j*.52+.5,RZ1-3.2,RZ1-.9,shade(j===5?W:RED3[j%3],.12)); bb(L,RX0+2.9,RX0+3.0,1.3,2.4,RZ1-2.7,RZ1-1.4,[96,160,178]); C.seamroof({kind:'hip',x0:RX0+.3,x1:RX0+2.9,z0:RZ1-3.2,z1:RZ1-.9,y:3.2,h:1.1,over:.35,mat:'slate',fine:.6,s:.5,band:0}); bb(Q,RX0+2.92,RX0+3.0,1.35,1.5,RZ1-2.6,RZ1-1.5,LT);
    L.push([bg([RX0+3.0,.5,RZ1-2],[PX-.6,.5,PZ+3.3],.06,.06,4),[30,30,30]]); mesh(L); mesh(Q,m.sign); }

  // ---------- hoist tower: brick shaft with corner stones, hoist house with a slate roof, yellow jib crane on top ----------
  { K.shaft(TH); const y=TH;
    block(TX0-.4,TX1+.4,TZ0-.4,TZ1+.4,y,y+5,m.slab);
    [[face('x',TX1+.4),TZ0-.4,TZ1+.4],[face('z',TZ1+.4),TX0-.4,TX1+.4],[flip(face('x',TX0-.4)),TZ0-.4,TZ1+.4],[flip(face('z',TZ0-.4)),TX0-.4,TX1+.4]].forEach(([f,a,b],k)=>{ const P=C.spread(a+.3,b-.3,2).map(s=>[s,y+1.3]); C.brick(f,a,b,y+.4,y+5,{cols:RED3,holes:C.archholes(P,1.6,2.7)}); C.archwins(f,P,1.6,2.7,{cols:RED3,ring:[C.ST,C.LIME[0]],warm:.3,nx:2}); C.cornice(f,a,b,y+.55,{h:1.0,d:.5,bs:1.0,e0:0,e1:0}); });
    [[1,1],[1,-1],[-1,1]].forEach(([i,j])=>C.quoins(i>0?TX1+.4:TX0-.4,j>0?TZ1+.4:TZ0-.4,y+.6,y+5,i,j,{l:1.0,h:.8})); const yt=C.seamroof(RF.hoist).top;
    // slewing jib crane: short lattice mast, jib out toward the sun, counter jib with ballast, hook
    const cx=(TX0+TX1)/2, cz=(TZ0+TZ1)/2, L=[], jy=yt+4.2; bb(L,cx-1.2,cx+1.2,yt,yt+.6,cz-1.2,cz+1.2,[96,100,102]); lattice(L,[cx,yt+.6,cz],[cx,jy+2.4,cz],[1,0,0],[0,0,1],.7,[222,160,38],.12);
    lattice(L,[cx-CJ,jy,cz],[cx+JIB,jy,cz],[0,1,0],[0,0,1],.5,[222,160,38],.1); bb(L,cx-CJ-.2,cx-CJ+1.8,jy-1.6,jy-.3,cz-.8,cz+.8,[160,158,150]); [cx+JIB-.5,cx-CJ+.5].forEach(x=>L.push([bg([cx,jy+2.4,cz],[x,jy+.5,cz],.05,.05,4),[50,48,44]]));
    bb(L,cx+.9,cx+2.3,jy-1.8,jy-.4,cz+.6,cz+1.9,[214,154,42]); bb(L,cx+1.0,cx+2.4,jy-1.4,jy-.6,cz+.7,cz+2.0,[80,134,148]);
    const hx=cx+JIB-1.6, hy=jy-3.2; bb(L,hx-.5,hx+.5,jy-.9,jy-.4,cz-.5,cz+.5,[52,56,60]); [-.2,.2].forEach(o=>L.push([bg([hx+o,jy-.9,cz],[hx+o,hy+.5,cz],.04,.04,4),[40,40,40]])); bb(L,hx-.4,hx+.4,hy,hy+.5,cz-.3,cz+.3,YEL); mesh(L);
    add(cy(.9,.9,.5,14),m.team,cx,jy+2.0,cz); add(new THREE.SphereGeometry(.24,8,6),m.lamp,cx,jy+2.6,cz);
    // ladder cage up the sunny face of the shaft
    const Q=[], s=TZ1-1.4, FT=face('x',TX1); for(let yy=.6;yy<TH;yy+=.5) FT.bb(Q,s-.4,s+.4,yy,yy+.07,.35,.45,DK); [s-.42,s+.42].forEach(o=>FT.bb(Q,o-.05,o+.05,.5,TH,.3,.5,DK)); for(let yy=3;yy<TH;yy+=2.1){ FT.bb(Q,s-.6,s+.6,yy,yy+.1,1.1,1.2,YEL); [s-.6,s+.5].forEach(o=>FT.bb(Q,o,o+.1,yy,yy+.1,.3,1.2,YEL)); } [s-.6,s,s+.5].forEach(o=>FT.bb(Q,o,o+.07,3,TH-1,1.12,1.18,YEL)); mesh(Q); }

  // ---------- finish: shells on pallets along the shaded wall, drums, forklift at the door ----------
  { const P=[]; rounds(P,1.0,HZ1+3.6); rounds(P,3.6,HZ1+3.6,1.2); rounds(P,-1.6,HZ1+3.6); drum(P,HX1+PD+1.0,HZ1+1.2,BLU); drum(P,HX1+PD+2.3,HZ1+1.4,RED); drum(P,HX0+.6,HZ1+3.2,BLU); mesh(P);
    forklift(HX1+PD+3.0,DZ0-PJ-1.8,PI*.5); tufts([[HX0-.6,HZ1+.6],[RX1+.4,RZ0-.6],[TX0-.8,TZ1+.8],[HX1+.4,HZ1+4.6]]); }
},

// 1: hall slab with the first lift of wall panels on the shaded side, tower foundation and first lift, portal footings, panels on site
build1(H){
  const {m,block,face,CONC,siteboard,mesh,bb,shade,pick,PRIMER,YEL}=H, K=kit(H), {C}=K;
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.slab); block(HX1,HX1+PD,DZ0-PJ,DZ1+PJ,0,1.2,m.slab);
  C.rustic(face('z',HZ1),HX0,HX1,0,1.2,{cols:C.LIME,h:.6}); C.brick(face('z',HZ1),HX0,HX1,1.2,2.6,{cols:RED3}); block(HX0,HX1,HZ1-.6,HZ1,.5,2.5,m.slab); C.wall(face('x',HX1+PD),DZ0-PJ,DZ0,0,1.2,'ashlar'); C.wall(face('x',HX1+PD),DZ1,DZ1+PJ,0,1.2,'ashlar');
  block(TX0,TX1,TZ0,TZ1,0,4.6,m.slab); C.brick(face('x',TX1),TZ0,TZ1,0,4.6,{cols:RED3}); C.brick(face('z',TZ1),TX0,TX1,0,4.6,{cols:RED3});
  const L=[]; BUT.forEach(x=>[HZ0+.4,HZ1-.4].forEach(z=>{ bb(L,x-.3,x+.3,.5,3.0,z-.3,z+.3,shade(pick(PRIMER),.2)); bb(L,x-.55,x+.55,.5,.75,z-.55,z+.55,[150,148,142]); }));
  for(let k=0;k<4;k++) for(let i=0;i<6;i++) for(let j=0;j<2;j++) bb(L,-6+i*1.1,-4.95+i*1.1,.5+k*.4,.86+k*.4,-6+j*1.1,-4.95+j*1.1,shade(pick(RED3),.25)); for(let k=0;k<5;k++) bb(L,RX0+1,RX0+6,.3+k*.3,.56+k*.3,RZ1-3.6,RZ1-1.4,shade(pick(CONC),.2));
  for(let i=0;i<8;i++) bb(L,-11,-3,.5+(i>>1)*.36,.82+(i>>1)*.36,3+(i%2)*.7,3.42+(i%2)*.7,shade(pick(PRIMER),.3)); [[HX1+.6,HZ1+.6],[HX0-.4,HZ1+.5]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L);
  siteboard(HX1+PD+1.4,HZ1+1.6,0);
},

// 2: full steel frame of the hall with the first wall panels, portal frame half poured, tower shaft half high in scaffold
build2(H){
  const {m,block,face,CONC,siteboard,steelframe,scaffold,mesh,bb,shade,pick}=H, K=kit(H), {C}=K, bands=WB;
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.slab);
  steelframe(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,HE,{nx:5,nz:4,floors:2}); C.roofframe({...RF.hall,deck:0,wood:0});
  C.rustic(face('z',HZ1),HX0,HX1,0,1.2,{cols:C.LIME,h:.6}); C.brick(face('z',HZ1),HX0,HX1,1.2,6.4,{cols:RED3,bands}); block(HX0,HX1,HZ1-.6,HZ1,.5,6.2,m.slab); BUT.forEach(x=>K.buttress(x,1,{h:5.6}));
  C.brick(flip(face('x',HX0)),HZ0,HZ1,0,HE,{cols:RED3,bands}); block(HX0,HX0+.6,HZ0,HZ1,.5,HE,m.slab);
  block(HX1,HX1+PD,DZ0-PJ,DZ0,0,6.5,m.slab); block(HX1,HX1+PD,DZ1,DZ1+PJ,0,6.5,m.slab); C.wall(face('x',HX1+PD),DZ0-PJ,DZ0,0,6.5,'ashlar'); C.wall(face('x',HX1+PD),DZ1,DZ1+PJ,0,6.5,'ashlar'); C.wall(face('z',DZ1+PJ),HX1,HX1+PD,0,6.5,'ashlar');
  K.shaft(18,{slot:0}); scaffold(face('x',TX1),TZ0,TZ1,19.2);
  const L=[]; for(let k=0;k<4;k++) bb(L,RX0+1,RX0+6,.3+k*.3,.56+k*.3,RZ1-3.6,RZ1-1.4,shade(pick(CONC),.2)); mesh(L); siteboard(HX1+PD+1.4,HZ1+1.6,0);
},

// 3: hall closed and roofed, portal finished without its doors, research block in frame with scaffold, tower at full height without its hoist house
build3(H){
  const {m,block,face,CONC,siteboard,steelframe,scaffold,flat,mesh,bb,bx,shade,pick}=H, K=kit(H), {C}=K;
  block(HX0,HX1,HZ0,HZ1,0,HE,m.slab); K.hallwalls();
  BUT.forEach(x=>{ K.buttress(x,1); K.buttress(x,-1); }); C.quoins(HX1,HZ1,1.3,HE-1,1,1,{h:.8,l:1.4}); C.quoins(HX0,HZ1,1.3,HE-1,-1,1,{h:.8,l:1.4}); C.seamroof(RF.hall);
  K.portal(0,{sign:0}); bx(HX1-1.2,HX1+.05,0,DH,DZ0,DZ1,m.black);
  steelframe(UX0+.2,UX1-.2,UZ0+.2,UZ1-.2,HE+UE,{nx:4,nz:3,floors:4}); bx(UX0,UX1,HE+.1,HE+2.1,UZ0,UZ1,m.deck); C.roofframe({...RF.lab,wood:0,part:.3});
  K.shaft(TH); flat(TX0,TX1,TZ0,TZ1,TH,{p:.5});
  block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.slab); K.blastwall(RZ0,3.2); K.stand(0);
  const L=[]; for(let k=0;k<3;k++) bb(L,RX0+1,RX0+6,.3+k*.3,.56+k*.3,RZ1-3.6,RZ1-1.4,shade(pick(CONC),.2)); mesh(L); siteboard(HX1+PD+1.4,HZ1+1.6,0);
},

// 1: hit hard: roof and research block gone, walls ragged and burnt, tower snapped, the open leaf blown flat, missile and trailer burnt out
destroyed1(H){
  const {m,block,face,rubble,scorch,trim,mesh,bb,steelframe}=H, K=kit(H), {C}=K, BR={cols:C.burn(RED3),bands:WB};
  scorch(HX0-2,RX1,TZ0,HZ1+4); block(HX0,HX1,HZ0,HZ1,0,.6,m.rub); const hz=C.archholes([-8.5,-3.5,1.5].map(s=>[s,8.4]),2.1,3.5).concat([[5.9,7.5,0,2.7]]);
  C.brokenwall(face('z',HZ1),HX0,HX1,s=>s>-4&&s<1?4:HE-1.4-Math.abs(s+2)*.3,{...BR,holes:hz}); C.brokenwall(flip(face('x',HX0+.5)),HZ0,HZ1,s=>HE-1.5,BR); C.brokenwall(flip(face('z',HZ0+.5)),HX0,HX1,s=>HE-1-Math.max(0,s)*.3,BR); C.brokenwall(face('x',HX1),HZ0,DZ0-PJ,s=>9.6-Math.abs(s)*.1,{...BR,holes:C.archholes(HWL.map(s=>[s,8.4]),2.1,3.5)}); C.brokenwall(face('x',HX1),DZ1+PJ,HZ1,s=>8,BR);
  BUT.forEach(x=>K.buttress(x,1,{h:HE-3.5,burnt:1})); trim(face('z',HZ1),HX0+.2,-8,HE-4,.3);
  C.brokenroof({...RF.hall,y:HE-1.2,keep:.42,drop:4}); C.tilefall(HX0+1,HX1-1,HZ0+1,HZ1-1,70,'slate',4.2); C.tilefall(HX1+3,RX1-1,HZ1-8,HZ1+2,24,'slate'); C.cheminee(-11,-6.6,8,HE+4,{w:1.0,d:2.6,cols:RED3,burnt:1});
  K.portal(0,{lintel:0,burnt:1}); K.leaf(DZ0,DZ0+LF,{cols:SOOT,stripe:0});
  const L=[]; bb(L,HX1+PD+.1,HX1+PD+1.0,0,.9,DZ0+LF+.6,DZ1+PJ+LF,[70,72,74]); for(let z=DZ0+LF+.9;z<DZ1+PJ+LF-.3;z+=1.05) bb(L,HX1+PD+1.0,HX1+PD+1.4,0,.75,z,z+.5,[60,62,64]);
  rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,4.2,240,{ember:.12}); C.brokenroof({...RF.lab,y:HE+.4,h:2.6,keep:.35,drop:6}); steelframe(UX0+.4,UX1-.4,UZ0+.4,UZ1-.4,HE-1,{nx:3,nz:2,floors:1,upto:.8,cols:[[84,70,62],[70,60,54]],brace:0});
  // tower snapped with a ragged crown, the jib lying across the hall wreck
  K.shaft(20,{burnt:1});
  const J=[]; H.lattice(J,[TX1+.4,20.5,(TZ0+TZ1)/2],[-1,1.8,-1.5],[0,1,0],[.6,0,.8],.5,[96,84,60],.1); mesh(J);
  K.trailer(L,{burnt:1}); K.missile(L,MX0-1.0,2.0,MZ,{burnt:1}); mesh(L); rubble(MX0,MX1,MZ-2,MZ+2,1.2,30,{ember:.15});
  block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.rub); K.blastwall(RZ0,3.2,{cols:SOOT,hf:x=>3.2-Math.abs(x-15)*.25}); K.stand(1); K.plate({burnt:1});
},

// 2: low heap: tower stump, the shut blast-door leaf knocked down in the rubble, the plate down on its face
destroyed2(H){
  const {m,block,face,broken,rubble,scorch}=H, K=kit(H);
  scorch(HX0-2,RX1,TZ0,HZ1+4); block(HX0,HX1,HZ0,HZ1,0,.5,m.rub);
  const {C}=K,BR={cols:C.burn(RED3)}; C.brokenwall(flip(face('z',HZ0+.5)),HX0,HX1,s=>2.6-Math.max(0,s+4)*.06,BR); C.brokenwall(flip(face('x',HX0+.5)),HZ0,HZ1,s=>2.4,BR); C.brokenwall(face('z',HZ1),HX0,HX1,s=>s<-6?1.8:.8,BR); C.tilefall(HX0+1,HX1-1,HZ0+1,HZ1-1,110,'slate',2.8); C.tilefall(TX0,TX1+2,TZ0,TZ1+2,30,'slate',2.2);
  { const L=[]; for(let i=0;i<110;i++) L.push([H.at(H.GEO(1.0,.42,.55),HX0+1+H.R()*(HX1-HX0-2),.6+H.R()*2.2,HZ0+1+H.R()*(HZ1-HZ0-2),H.J(.6),H.R()*6,H.J(.6)),H.shade(H.pick(BR.cols),.2)]); H.mesh(L); }
  rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,2.6,300); K.leaf(DZ0,DZ0+LF,{cols:SOOT,stripe:0}).scale.y=.28;
  K.shaft(6,{burnt:1}); rubble(TX0-1,TX1+1,TZ0-1,TZ1+1,2.0,50);
  K.blastwall(RZ0,1.4,{cols:SOOT,hf:x=>1.4+Math.sin(x*1.3)*.5}); K.plate({burnt:1,down:1}); rubble(RX0,RX1,RZ0+1,RZ1,1.0,40);
}}); }
