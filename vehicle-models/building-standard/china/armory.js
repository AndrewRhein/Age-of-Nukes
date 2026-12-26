// Chinese armory (cn-armory), 4 × 4 tiles: the same plan as `armory`. Kept: massive windowless arsenal hall with stepped buttresses, blast-door
// portal with one leaf rolled open and a missile coming out, glazed research block on the roof, tall hoist tower with its yellow jib crane, armor test plate.
// Chinese: cream stone on a granite base under a plain stone parapet, the research block is a red-framed pavilion under a green
// hip-and-gable roof, the portal is a tiled gatehouse with studded red doors and the board 军火库, tiled eaves round the hoist house.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const HX0=-14, HX1=9, HZ0=-12, HZ1=10, HE=14;                // arsenal hall: walls and eaves
const UX0=-13, UX1=-1, UZ0=-11, UZ1=2, UE=7.5;               // research block on the hall roof, its height above the roof
const TX0=-19.5, TX1=-12.5, TZ0=-17.5, TZ1=-10.5, TH=34;     // hoist tower
const DZ0=-1.5, DZ1=7.5, DH=10.5, PD=1.8, PJ=1.7, PL=4.2;    // blast door opening, its height, portal depth, jamb width, lintel height
const LF=(DZ1-DZ0)/2;                                        // one door leaf: half the opening
const RX0=11.5, RX1=19.5, RZ0=-15.5, RZ1=-5.5;              // armor test range
const PX=16.2, PZ=(RZ0+RZ1)/2, PT=.42;                       // test plate centre, its tilt back
const MZ=5.4, MX0=HX1-1.6, MX1=MX0+9.2;                       // missile trailer rolling out of the open half of the door
const BUT=[-11,-6,-1,4];                                     // buttress positions along both long walls
const JIB=13, CJ=5;                                          // tower jib reach toward +X, counter jib

const PVY=HE+6.5;                                            // eave of the research pavilion
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREEN_TILE}; return {
  pav:{x0:UX0,x1:UX1,z0:UZ0,z1:UZ1,y:PVY,h:4.4,over:1.15,lift:1.1,kind:'hipgable',ax:'z',ins:2.8,...g},
  gate:{x0:HX1-1.5,x1:HX1+PD,z0:DZ0-PJ,z1:DZ1+PJ,y:DH+PL,h:2.3,over:.95,lift:.8,kind:'hipgable',ax:'z',ins:1.7,tw:.9,th:.9,...g},
  hoist:{x0:TX0-.8,x1:TX1+.8,z0:TZ0-.8,z1:TZ1+.8,y:TH+4.1,h:1.5,run:1.4,over:1.1,lift:1.0,kind:'skirt',tw:.95,...g},
  hut:{x0:RX0+.3,x1:RX0+2.9,z0:RZ1-3.2,z1:RZ1-.9,y:2.8,h:1.2,over:.5,lift:.35,kind:'hip',tw:.6,th:.6,rs:.6,...g} }; };

const W=[214,220,222], DK=[52,60,66], LT=[255,226,160];
const SOOT=[[84,78,72],[70,66,62],[96,90,84],[62,58,55]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

// shared parts, drawn from the same dimensions in every state
function kit(H){
  const {m,bb,bg,at,cy,GEO,mesh,add,group,shade,pick,face,skin,hazard,block,YEL,THREE,PI}=H, C=CN(H), RF=roofs(C), CONC=C.CREAM, {bx}=H;
  const panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  const RD=C.RED[0], GR={tw:1.8,th:1.0,cols:C.GRANITE,mt:m.any};
  // red window frame over a glazed band
  const mull=(F,a,b,c,d,n,k=.12)=>{ const L=[]; for(let i=0;i<=n;i++){ const s=a+(b-a)*i/n; F.bb(L,s-k,s+k,c-.1,d+.1,.05,.42,shade(RD,.14)); } F.bb(L,a-.2,b+.2,d,d+.22,0,.46,shade(RD,.12)); F.bb(L,a-.25,b+.25,c-.24,c,0,.55,shade(C.TRIM,.1)); mesh(L); };
  // stone parapet with a dark coping all round the hall roof; `on` leaves the coping out while it is being built
  const parapet=(on=()=>true)=>{ const L=[],y=HE,o=.4; bx(HX0,HX1,y-.2,y+.12,HZ0,HZ1,m.deck); [[HX0-o,HX1+o,HZ1-.4,HZ1+o],[HX1-.4,HX1+o,HZ0-o,HZ1+o],[HX0-o,HX1+o,HZ0-o,HZ0+.4],[HX0-o,HX0+.4,HZ0-o,HZ1+o]].forEach(([a,b,c,d],k)=>{ const ax=b-a>d-c, l=ax?b-a:d-c, nn=Math.round(l/2.3), n=Math.round(l/2.9);
      const put=(p,q,y0,y1,e,t)=>ax?bb(L,a+p,a+q,y0,y1,c-e,d+e,t):bb(L,a-e,b+e,y0,y1,c+p,c+q,t); for(let i=0;i<nn;i++) put(i*l/nn+.03,(i+1)*l/nn-.03,y,y+.85,0,shade(pick(CONC),.12));
      for(let i=0;i<nn;i++){ const z=ax?a+(i+.5)*l/nn:c+(i+.5)*l/nn; if((k===1&&z>DZ0-PJ-1.4)||!on(k,(i+.5)/nn)) continue; put(i*l/nn+.03,(i+1)*l/nn-.03,y+.85,y+1.12,.12,shade(C.GRANITE[1],.14)); } }); mesh(L,m.any); return y+.12; };
  // posts and rails of the research pavilion before its walls are in
  const pavframe=()=>{ const L=[],c=()=>shade(pick(H.PRIMER),.2); for(let i=0;i<=4;i++) for(let j=0;j<=4;j++){ if(i%4&&j%4) continue; const x=UX0+.2+i*(UX1-UX0-.4)/4,z=UZ0+.2+j*(UZ1-UZ0-.4)/4; bb(L,x-.18,x+.18,HE-.4,PVY,z-.18,z+.18,c()); } [HE+3.2,PVY-.1].forEach(y=>{ [UZ0+.2,UZ1-.2].forEach(z=>bb(L,UX0,UX1,y-.35,y,z-.15,z+.15,c())); [UX0+.2,UX1-.2].forEach(x=>bb(L,x-.15,x+.15,y-.35,y,UZ0,UZ1,c())); }); mesh(L); };
  const FX=face('x',HX1), FZ=face('z',HZ1), BX=flip(face('x',HX0)), BZ=flip(face('z',HZ0));
  // stepped concrete buttress against a long wall: three set-back lifts. sgn: +1 on the +Z wall, -1 on the -Z wall
  const buttress=(x,sgn,{h=HE-1.5,cols=CONC}={})=>{ const L=[],z=sgn>0?HZ1:HZ0,lifts=[[2.6,0,h*.4],[1.8,h*.4,h*.72],[1.0,h*.72,h]];
    lifts.forEach(([d,y0,y1])=>{ const z0=sgn>0?z:z-d,z1=sgn>0?z+d:z; bb(L,x-.8,x+.8,y0,y1,z0,z1,shade(pick(cols),.06)); for(let y=y0+1.5;y<y1-.2;y+=1.5) bb(L,x-.84,x+.84,y-.04,y,z0-.02,z1+.02,shade(pick(cols),.18).map(a=>a*.82));
      bb(L,x-.9,x+.9,y1-.1,y1+.12,sgn>0?z0:z0-.1,sgn>0?z1+.1:z1,cols===CONC?shade([196,192,182],.06):shade(pick(cols),.1)); }); mesh(L,m.any); };
  // the blast-door portal: projecting concrete frame, deep reveal, heavy lintel
  const portal=(cols=C.GRANITE,{lintel=1,burnt=0}={})=>{ const x0=HX1,x1=HX1+PD,z0=DZ0-PJ,z1=DZ1+PJ, T={tw:2.3,th:1.5,cols,mt:m.any};
    block(x0,x1,z0,DZ0,0,DH+PL,burnt?m.rub:m.slab); block(x0,x1,DZ1,z1,0,DH+PL,burnt?m.rub:m.slab); if(lintel) block(x0,x1,DZ0,DZ1,DH,DH+PL,m.slab);
    const F=face('x',x1); skin(F,z0+.05,DZ0-.05,.05,DH+PL-.05,T); skin(F,DZ1+.05,z1-.05,.05,DH+PL-.05,T); if(lintel) skin(F,DZ0,DZ1,DH+.05,DH+PL-.05,T);
    skin(face('z',z1),x0+.05,x1-.05,.05,DH+PL-.05,{...T,tw:1.8}); skin(flip(face('z',z0)),x0+.05,x1-.05,.05,DH+PL-.05,{...T,tw:1.8});
    const L=[]; [DZ0,DZ1].forEach((z,k)=>bb(L,x0-.2,x1,0,DH,k?z-.12:z,k?z:z+.12,[70,74,76])); if(lintel) bb(L,x0-.2,x1,DH-.12,DH,DZ0,DZ1,[70,74,76]);
    if(!burnt) [[z0,DZ0],[DZ1,z1]].forEach(([a,b])=>{ F.bb(L,a-.05,a+.25,0,DH+PL-.3,0,.3,shade(RD,.1)); F.bb(L,b-.25,b+.05,0,DH+PL-.3,0,.3,shade(RD,.1)); });
    mesh(L); if(!burnt){ hazard(F,DZ0-.6,DZ0,0,DH,0,.36,1); hazard(F,DZ1,DZ1+.6,0,DH,0,.36,1); } return F; };
  // one ribbed steel door leaf, about a metre thick
  const leaf=(z0,z1,{x=HX1+.5,cols=[[130,40,31],[118,34,28],[142,46,35]],stripe=1,studs=1}={})=>{ const L=[],h=DH-.1;
    if(studs) for(let yy=.95;yy<h-.3;yy+=1.05) for(let zz=z0+.65;zz<z1-.55;zz+=.62) bb(L,.78,.92,yy-.16,yy+.16,zz-.12,zz+.12,[196,156,72]);
    bb(L,-.5,.5,0,h,z0,z1,shade(pick(cols),.05)); for(let yy=.55;yy<h-.3;yy+=1.05) bb(L,.5,.78,yy,yy+.55,z0+.15,z1-.15,shade(pick(cols),.14));
    [z0+.35,(z0+z1)/2,z1-.35].forEach(s=>bb(L,.5,.86,.2,h-.2,s-.18,s+.18,shade(pick(cols),.1).map(a=>a*.88)));
    if(stripe){ const n=Math.round(h/.62); for(let i=0;i<n;i++) bb(L,.5,.9,i*h/n,(i+1)*h/n,z1-.5,z1-.05,i%2?[30,30,30]:[222,170,40]); }
    const g=mesh(L); g.position.set(x,0,0); return g; };
  // a ballistic missile: white body, olive bands, nose cone, four fins, along +X from x0
  const missile=(L,x0,y,z,{len=8.6,r=.56,burnt=0}={})=>{ const Wt=burnt?[82,78,74]:[112,124,88], Ol=burnt?[60,58,56]:[222,218,204], k=q=>shade(q,.05);
    L.push([at(cy(r,r,len-2.2,18),x0+(len-2.2)/2,y,z,0,0,PI/2),k(Wt)],[at(new THREE.ConeGeometry(r,2.2,18),x0+len-1.1,y,z,0,0,-PI/2),k(burnt?Wt:[176,58,42])]);
    [.8,len*.55].forEach(o=>L.push([at(cy(r+.02,r+.02,.5,18),x0+o,y,z,0,0,PI/2),k(Ol)])); L.push([at(cy(r*.8,r*.95,.4,16),x0-.2,y,z,0,0,PI/2),[50,50,50]]);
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
  const blastwall=(z,h,{cols=CONC,x0=RX0,x1=RX1,hf=null}={})=>{ const L=[],n=Math.round((x1-x0)/2.3); for(let i=0;i<n;i++){ const a=x0+i*(x1-x0)/n,b=a+(x1-x0)/n,hh=hf?hf((a+b)/2):h; for(let y=0;y<hh-.05;y+=1.5) bb(L,a+.03,b-.03,y+.03,Math.min(hh,y+1.5),z-.6,z+.6,shade(pick(cols),.12)); } mesh(L,m.any); if(!hf) C.tileroof({x0,x1,z0:z-.6,z1:z+.6,y:h,h:.65,over:.32,lift:.2,flare:.04,kind:'gable',ax:'x',cols:C.GREEN_TILE,tw:.66,th:.64,band:0,rs:.45,rafters:0}); };
  // the hoist tower shaft up to y1, with a louvre slot and floor ledges
  const shaft=(y1,{cols=CONC,slot=1}={})=>{ const T={tw:2.3,th:1.5,cols,mt:m.any}, F=face('x',TX1), Z=face('z',TZ1), s0=TZ0+2.2, s1=TZ1-2.2;
    if(cols!==CONC){ block(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,0,y1-1.2,m.rub); const hf=s=>y1-3.2+Math.abs(Math.sin(s*.55+1))*3.6;
      [face('x',TX1),face('z',TZ1),flip(face('x',TX0)),flip(face('z',TZ0))].forEach((F,k)=>H.broken(F,k%2?TX0:TZ0,k%2?TX1:TZ1,hf,{t:.5,cols})); return; }
    block(TX0,TX1,TZ0,TZ1,0,y1,m.slab); const sl=slot&&y1>8?[[s0,s1,4,Math.min(y1-2,TH-3)]]:[]; skin(F,TZ0+.05,TZ1-.05,.05,y1-.05,{...T,holes:sl}); if(y1>HE) skin(Z,TX0+.05,TX1-.05,HE+.1,y1-.05,T); skin(flip(face('x',TX0)),TZ0+.05,TZ1-.05,.05,y1-.05,T); skin(flip(face('z',TZ0)),TX0+.05,TX1-.05,.05,y1-.05,T);
    if(sl.length){ const L=[],top=sl[0][3]; F.bx(s0,s1,4,top,-.05,.05,m.black); for(let y=4.2;y<top-.2;y+=.45) F.bb(L,s0,s1,y,y+.22,.05,.3,[150,156,158]); [s0,s1].forEach(s=>F.bb(L,s-.17,s+.17,4,top,0,.45,shade(RD,.1))); [4,top].forEach(y=>F.bb(L,s0-.3,s1+.3,y-.15,y+.15,0,.5,shade(RD,.1))); mesh(L); }
    const L=[]; for(let y=6.4;y<y1-.5;y+=6.4){ F.bb(L,TZ0-.05,TZ1+.05,y-.12,y+.12,0,.45,cols===CONC?W:SOOT[0]); if(y>HE) Z.bb(L,TX0-.05,TX1+.05,y-.12,y+.12,0,.45,cols===CONC?W:SOOT[0]); } bb(L,TX1-.22,TX1+.28,0,y1,TZ1-.22,TZ1+.28,cols===CONC?W:SOOT[1]); mesh(L); };
  return {C,RF,CONC,RD,GR,mull,parapet,pavframe,panels,FX,FZ,BX,BZ,buttress,portal,leaf,missile,trailer,plate,stand,blastwall,shaft};
}

registerBuilding({ id:'cn-armory', name:'Chinese Armory', role:'Stores munitions and researches weapons and armor · 4 × 4 tiles', dist:118, ty:18, seed:288,

build(H){
  const {skin,STEEL,add,m,PI,cy,at,bg,bb,bx,face,trim,glaze,unit,mesh,block,flat,pdoor,rounds,drum,forklift,lattice,YEL,RED,BLU,tufts,THREE}=H;
  const K=kit(H), {C,RF,CONC,RD,GR,panels,FX,FZ,BX,BZ}=K, {shade}=H, lamp=(L,Q,F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };

  // ---------- arsenal hall: concrete walls, high armored slit windows, stepped buttresses, flat roof with parapet ----------
  { block(HX0,HX1,HZ0,HZ1,0,HE,m.slab);
    const slits=BUT.slice(0,-1).map((x,i)=>[x+1.3,BUT[i+1]-1.3,HE-3.4,HE-2.2]).concat([[BUT[3]+1.3,HX1-1.2,HE-3.4,HE-2.2]]);
    skin(FZ,HX0+.1,HX1-.1,2,HE-.05,{...panels,holes:slits}); skin(FZ,HX0+.1,HX1-.1,.05,2,GR); slits.forEach(([a,b,c,d])=>{ glaze(FZ,a+.1,b-.1,c+.1,d-.1,Math.round((b-a)/1.3),1,{warm:.18,fr:0}); K.mull(FZ,a+.1,b-.1,c+.1,d-.1,2); });
    skin(FX,HZ0+.1,HZ1-.1,2,HE-.05,{...panels,holes:[[DZ0-PJ,DZ1+PJ,0,HE]]}); skin(FX,HZ0+.1,HZ1-.1,.05,2,{...GR,holes:[[DZ0-PJ,DZ1+PJ,0,HE]]}); skin(BX,HZ0+.1,HZ1-.1,.05,HE-.05,panels); skin(BZ,HX0+.1,HX1-.1,.05,HE-.05,panels);
    BUT.forEach(x=>{ K.buttress(x,1); K.buttress(x,-1); });
    C.reddoors(FZ,HX1-2.6,1.6,2.6); C.pent(FZ,HX1-4.3,HX1-.9,3.3,1.3,{cols:C.GREEN_TILE});
    const ry=K.parapet(); trim(FZ,HX0,HX1,HE-1.3,.5); trim(FX,HZ0,DZ0-PJ,HE-1.3,.5); trim(FX,DZ1+PJ,HZ1,HE-1.3,.5);
    // corner fins and lamps
    const L=[],Q=[]; [[FX,HZ1-.35,HZ1+.05],[FX,HZ0-.05,HZ0+.35],[FZ,HX1-.35,HX1+.05],[FZ,HX0-.05,HX0+.35]].forEach(([F,a,b])=>F.bb(L,a,b,0,HE,0,.35,shade(C.TRIM,.06)));
    [-8.5,-3.5,1.5,6.5].forEach(x=>lamp(L,Q,FZ,x,HE-4.6)); [HZ0+3,HZ1-3].forEach(z=>lamp(L,Q,FX,z,HE-4.6)); mesh(L); mesh(Q,m.sign);
    // roof: plant, vents, a hatch toward the door end
    unit(3.4,ry,-8.4,3.0,1.2,3.0,2); unit(3.6,ry,-3.2,2.2,1.0,2.2,1); C.solarheater(-10,ry,6.6,{n:1,w:3}); C.solarheater(-6.8,ry,6.6,{n:1,w:3}); C.solarheater(-3.6,ry,6.6,{n:1,w:3});
    const V=[]; [[1.0,7.6],[3.0,7.6],[1.0,5.2],[3.0,5.2]].forEach(([x,z])=>{ V.push([at(cy(.32,.38,1.2,10),x,ry+.6,z),[176,182,186]],[at(cy(.52,.52,.16,10),x,ry+1.25,z),[120,126,130]]); }); V.push([bg([5.6,ry,-10],[5.6,ry+7,-10],.09,.04,5),[60,66,70]]); bb(V,5.2,6.0,ry,ry+.4,-10.4,-9.6,[150,156,158]); [2.2,4.4].forEach(h=>V.push([bg([5.6,ry+h,-10],[6.8,ry+h-.3,-10],.03,.03,4),[60,66,70]])); mesh(V); add(new THREE.SphereGeometry(.16,8,6),m.lamp,5.6,ry+7.05,-10); }

  // ---------- research block on the roof: a red-framed pavilion under a hip-and-gable roof, glazed on both lit faces ----------
  { const y0=HE+.1, F=face('x',UX1), Z=face('z',UZ1), rows=[[y0+1.0,y0+2.5],[y0+3.4,y0+4.9]];
    block(UX0,UX1,UZ0,UZ1,y0,PVY,m.slab); [[F,UZ0,UZ1],[Z,UX0,UX1]].forEach(([W1,a,b])=>{ C.wall(W1,a+.1,b-.1,y0,PVY-.05,'white',{holes:rows.map(([c,d])=>[a+.9,b-.9,c,d])}); rows.forEach(([c,d])=>{ glaze(W1,a+.9,b-.9,c,d,10,1,{warm:.32,fr:0}); K.mull(W1,a+.9,b-.9,c,d,5); }); const L=[]; [a+.35,a+(b-a)/3,b-(b-a)/3,b-.35].forEach(s=>W1.bb(L,s-.24,s+.24,y0,PVY-.3,0,.52,shade(RD,.1))); mesh(L); });
    [[flip(face('x',UX0)),UZ0,UZ1],[flip(face('z',UZ0)),UX0,UX1]].forEach(([W1,a,b])=>C.wall(W1,a+.1,b-.1,y0,PVY-.05,'white')); C.tileroof({...RF.pav,brackets:1,beasts:1}); }

  // ---------- the blast door: portal, one leaf shut, the other rolled out along an outside track ----------
  { const P=K.portal(); K.leaf(DZ0,DZ0+LF); K.leaf(DZ1+PJ+.1,DZ1+PJ+.1+LF,{x:HX1+PD+.55,stripe:0});
    // dark interior behind the open half: racks of shells under warm light
    bx(HX1-6,HX1+.05,0,DH,DZ0+LF,DZ1,m.black); const L=[],Q=[];
    for(let k=1;k<3;k++){ const x=HX1-1.4-k*1.8; [0,1,2,3].forEach(j=>{ const y=.3+j*1.8; bb(L,x-.6,x+.6,y,y+.12,DZ0+LF+.2,DZ1-.4,[92,104,72]); for(let i=0;i<6;i++) L.push([at(cy(.22,.24,1.1,8),x,y+.68,DZ0+LF+.6+i*.62),H.shade([214,160,52],.25)]); }); }
    bb(Q,HX1-5.8,HX1-5.6,DH-1.2,DH-1.0,DZ0+LF+.4,DZ1-.4,LT); mesh(L); mesh(Q,m.sign);
    // outside track and header for the rolling leaf, warning lamps, a number board on the lintel
    const T=[]; bb(T,HX1+PD+.05,HX1+PD+1.1,DH+.1,DH+.55,DZ0,DZ1+PJ+LF+.4,STEEL[1]); bb(T,HX1+PD+.2,HX1+PD+1.0,0,.12,DZ0,DZ1+PJ+LF+.4,[60,62,64]); bb(T,HX1+PD+.1,HX1+PD+1.1,0,DH+.55,DZ1+PJ+LF+.25,DZ1+PJ+LF+.55,STEEL[0]);
    [DZ0-PJ*.5,DZ1+PJ*.5].forEach(z=>T.push([at(cy(.22,.22,.4,10),HX1+PD+.25,DH+1.4,z,0,0,PI/2),[60,60,58]])); mesh(T); C.tileroof({...RF.gate,beasts:1}); C.hsign(face('x',HX1+PD+.2),(DZ0+DZ1)/2,DH+1.8,'军火库',{size:1.8});
    [DZ0-PJ*.5,DZ1+PJ*.5].forEach(z=>add(new THREE.SphereGeometry(.24,8,6),m.flame,HX1+PD+.5,DH+1.4,z)); }

  // ---------- missile on its trailer, rolled half out of the open door ----------
  { const L=[]; K.trailer(L); K.missile(L,MX0-.8,2.8,MZ,{len:9.6,r:.64}); mesh(L); bx(MX0+2.7,MX0+3.3,2.12,3.48,MZ-.68,MZ+.68,m.team); }

  // ---------- armor test range: two low blast walls, the pocked plate on its stand, a camera mast and hut ----------
  { block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.slab); K.blastwall(RZ0,3.2); K.blastwall(RZ1,2.6,{x0:RX0+3.2}); K.stand(0); K.plate();
    const L=[]; L.push([bg([RX1-1.0,0,RZ1-1.4],[RX1-1.0,7.5,RZ1-1.4],.12,.08,6),[196,204,208]]); bb(L,RX1-1.6,RX1-.4,7.2,7.9,RZ1-1.8,RZ1-1.0,[222,160,38]); bb(L,RX1-1.65,RX1-1.55,7.35,7.75,RZ1-1.65,RZ1-1.15,[30,30,30]); bb(L,RX1-1.5,RX1-.5,0,.3,RZ1-1.9,RZ1-.9,[180,180,174]);
    block(RX0+.3,RX0+2.9,RZ1-3.2,RZ1-.9,0,2.8,m.slab); C.wall(face('x',RX0+2.9),RZ1-3.2,RZ1-.9,.02,2.75,'greybrick',{holes:[[RZ1-2.75,RZ1-1.35,1.25,2.45]]}); C.wall(face('z',RZ1-.9),RX0+.3,RX0+2.9,.02,2.75,'greybrick'); C.tileroof({...RF.hut,band:0}); C.latwin(face('x',RX0+2.9),RZ1-2.7,RZ1-1.4,1.3,2.4,{nx:2,ny:1,warm:1});
    L.push([bg([RX0+3.0,.5,RZ1-2],[PX-.6,.5,PZ+3.3],.06,.06,4),[30,30,30]]); mesh(L); }

  // ---------- hoist tower: concrete shaft, steel hoist house, yellow jib crane on top ----------
  { K.shaft(TH); const y=TH, F=face('x',TX1+.8), Z=face('z',TZ1+.8);
    block(TX0-.8,TX1+.8,TZ0-.8,TZ1+.8,y,y+4.1,m.slab); [[F,TZ0-.8,TZ1+.8],[Z,TX0-.8,TX1+.8],[flip(face('x',TX0-.8)),TZ0-.8,TZ1+.8],[flip(face('z',TZ0-.8)),TX0-.8,TX1+.8]].forEach(([G,a,b],k)=>{ C.wall(G,a+.1,b-.1,y+.05,y+4.05,'white',{holes:k<2?[[a+.9,b-.9,y+.9,y+2.7]]:[]}); if(k<2){ glaze(G,a+.9,b-.9,y+.9,y+2.7,6,1,{warm:.35,fr:0}); K.mull(G,a+.9,b-.9,y+.9,y+2.7,3); } const E=[]; [a+.3,b-.3].forEach(s=>G.bb(E,s-.24,s+.24,y,y+3.8,0,.5,shade(RD,.1))); G.bb(E,a,b,y-.05,y+.25,0,.55,shade(C.TRIM,.08)); mesh(E); });
    const yt=C.tileroof(RF.hoist).top;
    // slewing jib crane: short lattice mast, jib out toward the sun, counter jib with ballast, hook
    const cx=(TX0+TX1)/2, cz=(TZ0+TZ1)/2, L=[], jy=yt+4.2; bb(L,cx-1.2,cx+1.2,yt,yt+.6,cz-1.2,cz+1.2,[96,100,102]); lattice(L,[cx,yt+.6,cz],[cx,jy+2.4,cz],[1,0,0],[0,0,1],.7,[222,160,38],.12);
    lattice(L,[cx-CJ,jy,cz],[cx+JIB,jy,cz],[0,1,0],[0,0,1],.5,[222,160,38],.1); bb(L,cx-CJ-.2,cx-CJ+1.8,jy-1.6,jy-.3,cz-.8,cz+.8,[160,158,150]); [cx+JIB-.5,cx-CJ+.5].forEach(x=>L.push([bg([cx,jy+2.4,cz],[x,jy+.5,cz],.05,.05,4),[50,48,44]]));
    bb(L,cx+.9,cx+2.3,jy-1.8,jy-.4,cz+.6,cz+1.9,[214,154,42]); bb(L,cx+1.0,cx+2.4,jy-1.4,jy-.6,cz+.7,cz+2.0,[80,134,148]);
    const hx=cx+JIB-1.6, hy=jy-3.2; bb(L,hx-.5,hx+.5,jy-.9,jy-.4,cz-.5,cz+.5,[52,56,60]); [-.2,.2].forEach(o=>L.push([bg([hx+o,jy-.9,cz],[hx+o,hy+.5,cz],.04,.04,4),[40,40,40]])); bb(L,hx-.4,hx+.4,hy,hy+.5,cz-.3,cz+.3,YEL); mesh(L);
    add(cy(.9,.9,.5,14),m.team,cx,jy+2.0,cz); add(new THREE.SphereGeometry(.24,8,6),m.lamp,cx,jy+2.6,cz);
    // ladder cage up the sunny face of the shaft
    const Q=[], s=TZ1-1.4, FT=face('x',TX1); for(let yy=.6;yy<TH;yy+=.5) FT.bb(Q,s-.4,s+.4,yy,yy+.07,.35,.45,DK); [s-.42,s+.42].forEach(o=>FT.bb(Q,o-.05,o+.05,.5,TH,.3,.5,DK)); for(let yy=3;yy<TH;yy+=1.2) FT.bb(Q,s-.6,s+.6,yy,yy+.08,.4,1.3,YEL); mesh(Q); }

  // ---------- finish: shells on pallets along the shaded wall, drums, forklift at the door ----------
  { const P=[]; rounds(P,1.0,HZ1+3.6); rounds(P,3.6,HZ1+3.6,1.2); rounds(P,-1.6,HZ1+3.6); drum(P,HX1+PD+1.0,HZ1+1.2,H.GRN); drum(P,HX1+PD+2.3,HZ1+1.4,RED); drum(P,HX0+.6,HZ1+3.2,H.GRN); mesh(P);
    forklift(HX1+PD+3.0,DZ0-PJ-1.8,PI*.5); tufts([[HX0-.6,HZ1+.6],[RX1+.4,RZ0-.6],[TX0-.8,TZ1+.8],[HX1+.4,HZ1+4.6]]); }
},

// 1: hall slab with the first lift of wall panels on the shaded side, tower foundation and first lift, portal footings, panels on site
build1(H){
  const {m,block,face,skin,siteboard,mesh,bb,shade,pick,PRIMER,YEL}=H, C=CN(H), RF=roofs(C), CONC=C.CREAM, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.slab); block(HX1,HX1+PD,DZ0-PJ,DZ1+PJ,0,1.2,m.slab);
  skin(face('z',HZ1),HX0+.1,HX1-.1,.05,2.0,panels); block(HX0,HX1,HZ1-.6,HZ1,.5,2.0,m.slab);
  block(TX0,TX1,TZ0,TZ1,0,4.6,m.slab); skin(face('x',TX1),TZ0+.05,TZ1-.05,.05,4.5,panels); skin(face('z',TZ1),TX0+.05,TX1-.05,.05,4.5,panels);
  const L=[]; BUT.forEach(x=>[HZ0+.4,HZ1-.4].forEach(z=>{ bb(L,x-.3,x+.3,.5,3.0,z-.3,z+.3,shade(pick(PRIMER),.2)); bb(L,x-.55,x+.55,.5,.75,z-.55,z+.55,[150,148,142]); }));
  for(let k=0;k<6;k++) bb(L,-6,1,.5+k*.3,.76+k*.3,-6,-3.8,shade(pick(CONC),.2)); for(let k=0;k<5;k++) bb(L,RX0+1,RX0+6,.3+k*.3,.56+k*.3,RZ1-3.6,RZ1-1.4,shade(pick(CONC),.2));
  for(let i=0;i<8;i++) bb(L,-11,-3,.5+(i>>1)*.36,.82+(i>>1)*.36,3+(i%2)*.7,3.42+(i%2)*.7,shade(pick(PRIMER),.3));
  // red columns and pallets of green tile for the pavilion waiting on the slab
  for(let i=0;i<5;i++) L.push([H.at(H.cy(.34,.34,6,10),2,.85+(i>2?.6:0),4+(i%3)*.72+(i>2?.36:0),0,0,Math.PI/2),shade(C.RED[0],.15)]); [[4.4,-6],[4.4,-3.4],[7,-6]].forEach(([x,z])=>{ bb(L,x-1,x+1,.5,.7,z-1,z+1,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x-.95+i*.48,x-.52+i*.48,.7+j*.42,1.08+j*.42,z-.95,z+.95,shade(pick(C.GREEN_TILE),.25)); });
  [[HX1+.6,HZ1+.6],[HX0-.4,HZ1+.5]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L);
  siteboard(HX1+PD+1.4,HZ1+1.6,0);
},

// 2: full steel frame of the hall with the first wall panels, portal frame half poured, tower shaft half high in scaffold
build2(H){
  const {m,block,face,skin,siteboard,steelframe,scaffold,mesh,bb,shade,pick}=H, C=CN(H), RF=roofs(C), CONC=C.CREAM, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, K=kit(H);
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.slab);
  steelframe(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,HE,{nx:5,nz:4,floors:2});
  skin(face('z',HZ1),HX0+.1,HX1-.1,.05,6.0,panels); block(HX0,HX1,HZ1-.6,HZ1,.5,6.0,m.slab); BUT.forEach(x=>K.buttress(x,1,{h:5.6}));
  skin(flip(face('x',HX0)),HZ0+.1,HZ1-.1,.05,HE-.05,panels); block(HX0,HX0+.6,HZ0,HZ1,.5,HE,m.slab);
  block(HX1,HX1+PD,DZ0-PJ,DZ0,0,6.5,m.slab); block(HX1,HX1+PD,DZ1,DZ1+PJ,0,6.5,m.slab); skin(face('x',HX1+PD),DZ0-PJ+.05,DZ0-.05,.05,6.4,panels); skin(face('x',HX1+PD),DZ1+.05,DZ1+PJ-.05,.05,6.4,panels);
  // steel posts carry the curved frame of the gate roof; the pavilion frame stands on the hall
  { const L=[]; [HX1-1.2,HX1+PD-.3].forEach(x=>[DZ0-PJ+.4,DZ0-.4,DZ1+.4,DZ1+PJ-.4].forEach(z=>bb(L,x-.2,x+.2,x>HX1?6.4:.4,DH+PL,z-.2,z+.2,shade(pick(H.PRIMER),.2)))); bb(L,HX1-1.5,HX1+PD,DH+PL-.4,DH+PL,DZ0-PJ,DZ0-PJ+.4,shade(pick(H.PRIMER),.2)); bb(L,HX1+PD-.5,HX1+PD,DH+PL-.5,DH+PL,DZ0-PJ,DZ1+PJ,shade(pick(H.PRIMER),.2)); mesh(L); } C.roofframe(RF.gate); K.pavframe(); C.roofframe(RF.pav);
  K.shaft(18,{slot:0}); scaffold(face('x',TX1),TZ0,TZ1,19.2);
  const L=[]; for(let k=0;k<4;k++) bb(L,RX0+1,RX0+6,.3+k*.3,.56+k*.3,RZ1-3.6,RZ1-1.4,shade(pick(CONC),.2)); mesh(L); siteboard(HX1+PD+1.4,HZ1+1.6,0);
},

// 3: hall closed and roofed, portal finished without its doors, research block in frame with scaffold, tower at full height without its hoist house
build3(H){
  const {m,block,face,skin,siteboard,steelframe,scaffold,flat,trim,mesh,bb,bx,shade,pick}=H, C=CN(H), RF=roofs(C), CONC=C.CREAM, K=kit(H), {panels,FX,FZ,BX,BZ}=K;
  block(HX0,HX1,HZ0,HZ1,0,HE,m.slab); skin(FZ,HX0+.1,HX1-.1,2,HE-.05,panels); skin(FZ,HX0+.1,HX1-.1,.05,2,K.GR); skin(FX,HZ0+.1,HZ1-.1,2,HE-.05,{...panels,holes:[[DZ0-PJ,DZ1+PJ,0,HE]]}); skin(FX,HZ0+.1,HZ1-.1,.05,2,{...K.GR,holes:[[DZ0-PJ,DZ1+PJ,0,HE]]}); skin(BX,HZ0+.1,HZ1-.1,.05,HE-.05,panels); skin(BZ,HX0+.1,HX1-.1,.05,HE-.05,panels);
  BUT.forEach(x=>{ K.buttress(x,1); K.buttress(x,-1); }); K.parapet((k,t)=>k===2||k===3||(k===0&&t<.55)); trim(FZ,HX0,HX1,HE-1.3,.5);
  K.portal(); C.roofframe({...RF.gate,part:.5}); bx(HX1-1.2,HX1+.05,0,DH,DZ0,DZ1,m.black);
  // pavilion: posts up, lower wall panels in, tiles on the far half
  K.pavframe(); bx(UX0,UX1,HE+.1,HE+.4,UZ0,UZ1,m.deck); block(UX0+.3,UX1-.3,UZ0+.3,UZ1-.3,HE+.3,HE+3.0,m.slab); C.wall(face('x',UX1-.3),UZ0+.3,UZ1-.3,HE+.3,HE+3,'white'); C.wall(face('z',UZ1-.3),UX0+.3,UX1-.3,HE+.3,HE+3,'white'); C.roofframe({...RF.pav,part:.52});
  K.shaft(TH); { const L=[]; [TX0-.5,TX1+.5].forEach(x=>[TZ0-.5,TZ1+.5].forEach(z=>bb(L,x-.2,x+.2,TH,TH+4.1,z-.2,z+.2,shade(C.RED[0],.15)))); mesh(L); block(TX0-.8,TX1+.8,TZ0-.8,TZ1+.8,TH-.1,TH+.4,m.slab); C.roofframe({...RF.hoist,deck:0}); }
  block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.slab); K.blastwall(RZ0,3.2); K.stand(0);
  const L=[]; for(let k=0;k<3;k++) bb(L,RX0+1,RX0+6,.3+k*.3,.56+k*.3,RZ1-3.6,RZ1-1.4,shade(pick(CONC),.2)); mesh(L); siteboard(HX1+PD+1.4,HZ1+1.6,0);
},

// 1: hit hard: roof and research block gone, walls ragged and burnt, tower snapped, the open leaf blown flat, missile and trailer burnt out
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,trim,mesh,bb}=H, K=kit(H), {C,RF}=K, BC=[[132,122,102],[114,104,88],[146,136,114],[92,86,76],[72,66,60]];
  scorch(HX0-2,RX1,TZ0,HZ1+4); block(HX0,HX1,HZ0,HZ1,0,.6,m.rub);
  broken(face('z',HZ1),HX0,HX1,s=>s>-4&&s<1?4:HE-2-Math.abs(s+2)*.35,{cols:BC}); broken(flip(face('x',HX0+.5)),HZ0,HZ1,s=>HE-1.5,{cols:BC}); broken(flip(face('z',HZ0+.5)),HX0,HX1,s=>HE-1-Math.max(0,s)*.3,{cols:BC}); broken(face('x',HX1),HZ0,HZ1,s=>s>DZ0-PJ&&s<DZ1+PJ?0:9-Math.abs(s)*.2,{cols:BC});
  BUT.forEach(x=>K.buttress(x,1,{h:HE-3.5,cols:SOOT})); trim(face('z',HZ1),HX0+.2,-8,HE-4,.3);
  K.portal(SOOT,{lintel:0,burnt:1}); K.leaf(DZ0,DZ0+LF,{cols:[[92,40,33],[76,36,31],[70,60,55]],stripe:0,studs:0});
  const L=[]; bb(L,HX1+PD+.1,HX1+PD+1.0,0,.9,DZ0+LF+.6,DZ1+PJ+LF,[70,72,74]); for(let z=DZ0+LF+.9;z<DZ1+PJ+LF-.3;z+=1.05) bb(L,HX1+PD+1.0,HX1+PD+1.4,0,.75,z,z+.5,[60,62,64]);
  rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,4.2,240,{ember:.12}); 
  // the pavilion has come down into the hall under its own roof; the gate roof sags on its two piers
  C.brokenroof({...RF.pav,y:7.6,h:4.2,sag:1.5,keep:.45,drop:7.6}); C.brokenroof({...RF.gate,y:DH+PL-.6,sag:.7,keep:.45,drop:3}); C.tilefall(HX1+PD+.2,HX1+PD+3.4,-6,-2,45,C.GREEN_TILE); C.tilefall(-6,3,HZ1+.4,HZ1+3.4,50,C.GREEN_TILE);
  // tower snapped with a ragged crown, the jib lying across the hall wreck
  K.shaft(20,{cols:SOOT,slot:0});
  const J=[]; H.lattice(J,[TX1+.4,20.5,(TZ0+TZ1)/2],[-1,1.8,-1.5],[0,1,0],[.6,0,.8],.5,[96,84,60],.1); mesh(J);
  K.trailer(L,{burnt:1}); K.missile(L,MX0-1.0,2.0,MZ,{burnt:1}); mesh(L); rubble(MX0,MX1,MZ-2,MZ+2,1.2,30,{ember:.15});
  block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.rub); K.blastwall(RZ0,3.2,{cols:SOOT,hf:x=>3.2-Math.abs(x-15)*.25}); K.stand(1); K.plate({burnt:1});
},

// 2: low heap: tower stump, the shut blast-door leaf knocked down in the rubble, the plate down on its face
destroyed2(H){
  const {m,block,face,broken,rubble,scorch}=H, K=kit(H), {C,RF}=K;
  scorch(HX0-2,RX1,TZ0,HZ1+4); block(HX0,HX1,HZ0,HZ1,0,.5,m.rub);
  broken(flip(face('z',HZ0+.5)),HX0,HX1,s=>2.6-Math.max(0,s+4)*.06); broken(flip(face('x',HX0+.5)),HZ0,HZ1,s=>2.4); broken(face('z',HZ1),HX0,HX1,s=>s<-6?1.8:.8);
  rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,2.6,300); C.brokenroof({x0:-10,x1:-1,z0:-7,z1:3,y:1.4,h:3.2,over:1.1,lift:1,kind:'hipgable',ax:'z',cols:C.GREEN_TILE,keep:.5,sag:1.2,drop:1.4}); C.tilefall(HX0+1,HX1-1,HZ0+1,HZ1-1,90,C.GREEN_TILE,1.8); C.tilefall(HX1,HX1+4,-3,9,50,C.GREEN_TILE); K.leaf(DZ0,DZ0+LF,{cols:[[92,40,33],[76,36,31],[70,60,55]],stripe:0,studs:0}).scale.y=.28;
  K.shaft(6,{cols:SOOT,slot:0}); rubble(TX0-1,TX1+1,TZ0-1,TZ1+1,2.0,50);
  K.blastwall(RZ0,1.4,{cols:SOOT,hf:x=>1.4+Math.sin(x*1.3)*.5}); K.plate({burnt:1,down:1}); rubble(RX0,RX1,RZ0+1,RZ1,1.0,40);
}}); }
