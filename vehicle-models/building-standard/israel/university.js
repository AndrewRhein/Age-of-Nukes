// Israeli university (il-university), 4 × 4 tiles: the same plan as `university`. Kept: the tall clock tower over the library in the sunlit
// corner, the two lecture halls whose roofs step up like the seating inside them with clerestory glass in each riser, the atrium with its glass
// ridge roof joining them, the entrance to the sun and the paths over the small lawn.
// Israeli: rough golden Jerusalem stone with a deep arcade along the small hall and tall arches in the big one, flat pale treads with long rows of
// solar water heaters, a library as a deep grid of pale concrete cells, a concrete portico on slim columns with the board אוניברסיטה (university),
// a stone tower with ladder windows, a white clock stage and a flat sun-shade cap on concrete fins with an aerial.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const AX0=-20, AX1=-3, AZ0=-20, AZ1=4, AH0=10, ADH=2.4, AN=4;     // big lecture hall: rakes up toward -X
const BX0=-20, BX1=8, BZ0=7, BZ1=20, BH0=7, BDH=2.2, BN=3;        // small lecture hall: rakes up toward -Z
const AD=1.15, BW=BZ1-AD, BA=7;                                   // depth of the arcade, the wall behind it, its arches
const IX0=-3, IX1=13, IZ0=-11, IZ1=7, IE=9.5, IR=12.4, IRZ=-2;    // atrium: box, eaves, ridge height, ridge line
const LX0=-3, LX1=12.5, LZ0=-20, LZ1=-11, LH=19;                  // library block
const TX0=12.5, TX1=20, TZ0=-20, TZ1=-12.5, TS=31, TC=36.4, TL=41.4, SPIRE=55;   // tower: shaft top, clock stage top, lantern top, tip of the aerial
const TCX=(TX0+TX1)/2, TCZ=(TZ0+TZ1)/2;
const PX=16.4, PZ0=-10.4, PZ1=6.6, PC=(PZ0+PZ1)/2, PE=5.4, PT=8.9;   // portico: front line, span, centre, underside and top of its beam
const DOOR=[PC-2.6,PC+2.6];                                       // atrium doors
const DK=[52,60,66], LT=[255,226,160], BRONZE=[96,78,54];
const aw=(AX1-AX0)/AN, bw=(BZ1-BZ0)/BN, FOY=[[17.0,3.6],[13.5,6.2],[9.2,8.2]];     // arches of the foyer: place, height
const AT=[0,1,2,3].map(i=>({x0:AX1-(i+1)*aw,x1:AX1-i*aw,z0:AZ0,z1:AZ1,h:AH0+i*ADH})), BT=[0,1,2].map(i=>({x0:BX0,x1:BX1,z0:BZ1-(i+1)*bw,z1:BZ1-i*bw,h:BH0+i*BDH}));
const ah=x=>AH0+ADH*Math.min(AN-1,Math.max(0,Math.floor((AX1-x)/aw))), bh=z=>BH0+BDH*Math.min(BN-1,Math.max(0,Math.floor((BZ1-z)/bw)));
const lib={x0:LX0,x1:LX1,z0:LZ0,z1:LZ1}, tow={x0:TX0,x1:TX1,z0:TZ0,z1:TZ1}, porch={x0:IX1-.4,x1:PX,z0:PZ0,z1:PZ1}, atr={x0:IX0,x1:IX1,z0:IZ0,z1:IZ1};
const RF={ a:AT.map((o,i)=>({kind:'flat',...o,y:o.h,over:.32,p:i===3?.8:.42,band:i===3||!i?1:0,bh:.34,ax:'z'})), b:BT.map((o,i)=>({kind:'flat',...o,y:o.h,over:.32,p:i===2?.8:.42,band:i===1?0:1,bh:.34,ax:'x'})),
  lib:{kind:'flat',...lib,y:LH,over:.6,p:.95,ax:'x'}, cap:{kind:'flat',...tow,y:TL,over:.7,p:.5,bh:.3,t:1.8}, porch:{kind:'flat',...porch,y:PT,over:.22,p:.45,ax:'z',bh:.3} };

const kit=H=>{
  const C=IL(H), {flip}=C, {THREE,m,PI,bb,bg,at,cy,GEO,add,shade,pick,face,mesh,block,glaze,R}=H;
  const sides=[[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1],[flip(face('x',TX0)),TZ0,TZ1],[flip(face('z',TZ0)),TX0,TX1]];
  // stepped front of the big hall: one tall arch in every tread
  const frontA=(glass=1,{cols=C.JER,top=0}={})=>AT.forEach((o,i)=>{ const F=face('z',AZ1),c=(o.x0+o.x1)/2,h=o.h-4.2,P=[[c,2.4]]; C.archwins(F,P,2.1,h,{glass,warm:.22,ny:Math.round(h/1.5)}); C.wall(F,o.x0,o.x1,.02,o.h-.25,'stone',{k:1.15,holes:C.archholes(P,2.1,h)}); });
  const backs=()=>{ AT.forEach(o=>C.wall(flip(face('z',AZ0)),o.x0,o.x1,.02,o.h-.25,'stone',{k:1.3})); C.wall(flip(face('x',AX0)),AZ0,AZ1,.02,AT[3].h-.25,'stone',{k:1.3}); BT.forEach(o=>C.wall(flip(face('x',BX0)),o.z0,o.z1,.02,o.h-.25,'stone',{k:1.3})); C.wall(flip(face('z',BZ0)),BX0,BX1,.02,BT[2].h-.25,'stone',{k:1.3}); };
  // small hall: deep arcade on the long front, three arches that grow with the seating on the foyer end
  const blocksB=()=>BT.forEach((o,i)=>block(BX0,BX1,o.z0,i?o.z1:BW,0,o.h,m.slab));
  const frontB=(glass=1)=>{ const F=face('z',BW),X=face('x',BX1); block(BX0,BX1,BW,BZ1,0,.3,m.slab); C.arcade(F,BX0,BX1,BA,.3,BH0-.55,{d:AD,pier:1.05,ah:5.2,back:glass?'glass':'dark',warm:.35}); C.wall(X,BW,BZ1,5.5,BH0-.25,'stone',{k:1}); C.wall(flip(face('x',BX0)),BW,BZ1,.3,BH0-.25,'stone',{k:1}); block(BX0,BX1,BW-.1,BZ1-.05,BH0-.4,BH0-.05,m.slab);
    FOY.forEach(([s,h],i)=>{ const P=[[s,.35]],w=i?2.7:2.0,o=BT[i],z1=i?o.z1:BW; C.archwins(X,P,w,h,{glass,warm:.35,sill:0,ny:Math.round(h/1.5)}); C.wall(X,o.z0,z1,.02,o.h-.25,'stone',{k:1.15,holes:C.archholes(P,w,h)}); }); };
  // riser glass of the halls; glass 0 = dark strips
  const risers=(glass=1)=>{ const L=[]; AT.slice(0,3).forEach(o=>{ const F=face('x',o.x0); if(glass) glaze(F,AZ0+.5,AZ1-.5,o.h+.6,o.h+ADH-.32,18,1,{warm:.22,fr:0}); else F.bx(AZ0+.5,AZ1-.5,o.h+.6,o.h+ADH-.32,0,.06,m.black); F.bb(L,AZ0,AZ1,o.h+.3,o.h+.6,0,.4,C.WHITEB[1]); }); BT.slice(0,2).forEach(o=>{ const F=face('z',o.z0); if(glass) glaze(F,BX0+.5,BX1-.5,o.h+.6,o.h+BDH-.32,21,1,{warm:.22,fr:0}); else F.bx(BX0+.5,BX1-.5,o.h+.6,o.h+BDH-.32,0,.06,m.black); F.bb(L,BX0,BX1,o.h+.3,o.h+.6,0,.4,C.WHITEB[1]); }); mesh(L); };
  // library: grid of deep concrete cells above the atrium roof
  const library=(glass=1)=>{ block(LX0,LX1,LZ0,LZ1,0,LH,m.slab); const F=face('z',LZ1),B=flip(face('z',LZ0)),G=face('x',LX1); const e=C.eggcrate(F,LX0,LX1,11.6,LH-.35,{nx:7,ny:3,d:.6,t:.34,sill:0,glass,warm:.22}); C.wall(F,LX0,LX1,IE-1,11.6,'conc'); const g=C.eggcrate(B,LX0,LX1,4,LH-.35,{nx:7,ny:5,d:.5,t:.34,glass}); C.wall(B,LX0,LX1,.02,4,'conc'); C.wall(flip(face('x',LX0)),LZ0,LZ1,10,LH-.2,'conc'); };
  // atrium: glass to the sun and to the shade, ridge roof of small panes on a white frame
  const atrium=()=>{ const FX=face('x',IX1),FZ=face('z',IZ1),L=[],W=C.WHT; block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); H.bx(IX0+.5,IX1-.6,.3,IE-.2,IZ0+.5,IZ1-.5,m.inC); H.bx(IX0+.5,IX1-1.4,4.6,4.9,IZ0+.5,IZ1-.5,m.slab);
    glaze(FX,IZ0+.2,DOOR[0]-.2,.4,IE-.5,5,5,{warm:.2,fr:0}); glaze(FX,DOOR[1]+.2,IZ1-.2,.4,IE-.5,5,5,{warm:.2,fr:0}); glaze(FX,DOOR[0],DOOR[1],3.4,IE-.5,4,3,{warm:.25,fr:0}); glaze(FX,DOOR[0]+.2,DOOR[1]-.2,.4,3.2,4,1,{warm:.55,fr:0}); glaze(FZ,BX1+.2,IX1-.2,.3,IE-.5,4,5,{warm:.2,fr:0});
    [IZ0+.2,DOOR[0]-.1,DOOR[1]+.1,IZ1-.2].forEach(s=>FX.bb(L,s-.18,s+.18,0,IE,0,.4,W)); [BX1+.2,IX1-.2].forEach(s=>FZ.bb(L,s-.18,s+.18,0,IE,0,.4,W)); FZ.bb(L,BX1,IX1,4.5,4.75,0,.42,W); FX.bb(L,IZ0-.3,IZ1+.3,IE-.5,IE+.1,0,.55,W); FZ.bb(L,BX1,IX1+.3,IE-.5,IE+.1,0,.55,W); mesh(L); H.trim(FX,IZ0,IZ1,IE+.4,.45); H.trim(FZ,BX1,IX1,IE+.4,.45); glassroof(); };
  const glassroof=()=>{ const G=[],D=[],S=[],span=[IZ0-.3,IRZ,IZ1+.3],W=C.WHT; [[span[0],span[1],-1],[span[1],span[2],1]].forEach(([za,zb,sd])=>{ const len=Math.hypot(zb-za,IR-IE),a=Math.atan2(IR-IE,zb-za)*sd,rows=Math.round(len/1.3),nx=13,w=(IX1-IX0+.6)/nx; for(let j=0;j<rows;j++) for(let i=0;i<nx;i++){ const t=(j+.5)/rows,z=za+t*(zb-za),y=sd>0?IR-t*(IR-IE):IE+t*(IR-IE); G.push([at(GEO(w-.12,.1,len/rows-.12),IX0-.3+(i+.5)*w,y+.12,z,a,0,0),shade(pick([[92,142,150],[72,120,132],[118,160,164],[132,172,172]].slice(0,(i*7+j*3)%13?3:4)),.3)]); } D.push(at(GEO(IX1-IX0+.6,.12,len),(IX0+IX1)/2,(IE+IR)/2,(za+zb)/2,a,0,0)); });
    mesh(G,m.pane); add(H.merge(D),m.black); bb(S,IX0-.4,IX1+.4,IR-.05,IR+.35,IRZ-.25,IRZ+.25,W); for(let x=IX0;x<=IX1;x+=3.2) S.push([bg([x,IE+.1,IZ1+.2],[x,IR+.1,IRZ],.12,.12,4),W],[bg([x,IE+.1,IZ0-.2],[x,IR+.1,IRZ],.12,.12,4),W]); mesh(S); const E=[]; const gb=(z0,z1,t)=>E.push([at(GEO(.1,t-IE-.2,z1-z0-.15),IX1-.1,(IE+t)/2,(z0+z1)/2),[92,142,150]]); for(let k=0;k<14;k++){ const z0=IZ0+k*(IZ1-IZ0)/14,z1=z0+(IZ1-IZ0)/14,c=(z0+z1)/2; gb(z0,z1,c<IRZ?IE+(IR-IE)*(c-IZ0)/(IRZ-IZ0):IR-(IR-IE)*(c-IRZ)/(IZ1-IRZ)); } mesh(E,m.pane); };
  // portico: concrete beam with the name on slim columns
  const COLS=[PZ0+.7,PZ0+5.2,PC,PZ1-5.2,PZ1-.7].filter((z,i)=>i!==2);
  const portico=(sign=1)=>{ const X=PX-.75; block(IX1,PX+.5,PZ0,PZ1,0,.4,m.slab); C.pilotis(COLS.map(z=>[X,z]),.4,PE,{r:.36,q:C.BETON}); block(IX1-.3,PX-.02,PZ0+.02,PZ1-.02,PE,PT,m.slab); C.wall(face('x',PX),PZ0,PZ1,PE,PT-.2,'conc',{k:.9}); C.wall(face('z',PZ1),IX1,PX,PE,PT-.2,'conc',{k:.9}); if(sign){ C.hsign(face('x',PX),PC,PE+1.62,'אוניברסיטה',{size:1.72,pad:.5}); const S=[]; COLS.concat(PC).forEach(z=>bb(S,X-.7,X-.1,PE-.1,PE,z-.6,z+.6,LT)); mesh(S,m.sign); } };
  // tower shaft up to top in golden stone, a ladder window up the middle of every face
  const shaft=(top,{glass=1,door=1}={})=>sides.forEach(([F,a,b],i)=>{ const c=(a+b)/2,y0=i===2?LH+2:i?6.4:7.2,y1=TS-1.6,hs=[],P=[[c,.3]]; if(top>y1){ if(glass) hs.push(C.thermo(F,c,y0,y1,{w:2.3,d:.6,step:1.25,warm:.24})); else { hs.push([c-1.2,c+1.2,y0,y1]); F.bx(c-1.2,c+1.2,y0,y1,0,.05,m.black); } } if(!i&&door&&top>5){ C.archwins(F,P,2.4,4.6,{glass,warm:.5,sill:0,ny:3}); hs.push(...C.archholes(P,2.4,4.6)); } C.wall(F,a,b,.02,Math.min(top,2),'base',{k:.9,holes:hs}); if(top>2) C.wall(F,a,b,2,top,'stone',{k:1.15,holes:hs}); });
  const clockat=(F,c,y,r,{dead=0}={})=>{ const K=[],q=dead?[120,114,102]:[250,247,238],n=11,D=(L,rr,d0,d1,t)=>{ for(let i=0;i<n;i++){ const o=-rr+2*rr*(i+.5)/n,k=rr*Math.sqrt(1-(o/rr)**2); F.bb(L,c+o-rr/n-.01,c+o+rr/n+.01,y-k,y+k,d0,d1,t); } }; D(K,r+.3,.1,.42,dead?[60,54,48]:BRONZE); mesh(K); const W=[],T=[]; D(W,r,.42,.5,q); mesh(W,dead?m.any:m.sign); for(let i=0;i<12;i++){ const t=i/12*2*PI,u=[Math.sin(t),Math.cos(t)],l=i%3?.4:.7,w=i%3?.2:.3; F.bar(T,[c+u[0]*(r-.2),y+u[1]*(r-.2)],[c+u[0]*(r-.2-l),y+u[1]*(r-.2-l)],w,.58,[30,32,34]); } F.bar(T,[c-.1,y],[c+r*.42,y+r*.46],.26,.6,[30,32,34]); F.bar(T,[c+.1,y],[c-r*.7,y+r*.2],.2,.62,[30,32,34]); mesh(T); };
  // clock stage in white, slightly proud
  const cl={x0:TX0-.12,x1:TX1+.12,z0:TZ0-.12,z1:TZ1+.12}, clockstage=(done=1)=>{ C.solid(tow,TS,TS+.55,m.slab,.4); C.ring(tow,TS+.27,{h:.55,d:.5,q:C.WHITEB[1]}); C.box(cl,TS+.55,TC,'white',{core:m.slab,len:1.5,h:1.2}); if(done) [[face('x',cl.x1),TCZ],[face('z',cl.z1),TCX],[flip(face('x',cl.x0)),TCZ],[flip(face('z',cl.z0)),TCX]].forEach(([F,c])=>clockat(F,c,(TS+.55+TC)/2,2.15)); };
  // open top: glazed core between upright concrete fins under the cap
  const lantern=(glass=1)=>{ C.ring(tow,TC+.2,{h:.4,d:.42,q:C.WHITEB[2]}); C.solid(tow,TC,TC+.38,m.slab,.35); const o={x0:TX0+1.5,x1:TX1-1.5,z0:TZ0+1.5,z1:TZ1-1.5}; if(glass){ C.solid(o,TC+.3,TL,m.black); C.glassband(o,TC+.5,TL-.4,{rows:3,w:1.1,core:0,warm:.5}); } const L=[],n=6; for(let i=0;i<=n;i++) [0,1,2,3].forEach(k=>{ if(k>1&&(i===0||i===n)) return; const s=(k%2?TX0:TZ0)+.25+i*7/n; for(let j=0;j<2;j++){ const y0=TC+.38+j*(TL-TC-.38)/2,y1=TC+.38+(j+1)*(TL-TC-.38)/2-.02,q=shade(pick(C.BETON),.1),e=i===0||i===n?.3:.17; k%2?bb(L,s-e,s+e,y0,y1,k===1?TZ1-1.0:TZ0+.05,k===1?TZ1-.05:TZ0+1.0,q):bb(L,k===0?TX1-1.0:TX0+.05,k===0?TX1-.05:TX0+1.0,y0,y1,s-e,s+e,q); } }); mesh(L); };
  const slabs=(mt=m.slab)=>{ block(AX0,AX1,AZ0,AZ1,0,.5,mt); block(BX0,BX1,BZ0,BZ1,0,.4,mt); block(IX0,IX1,IZ0,IZ1,0,.3,mt); block(LX0,LX1,LZ0,LZ1,0,.5,mt); block(TX0,TX1,TZ0,TZ1,0,.6,mt); block(IX1,PX+.5,PZ0,PZ1,0,.4,mt); };
  // sooty concrete panels over the flat top of a fallen piece
  const lid=(o,y,cols)=>{ const G=[]; C.paving(G,o,y,y+.16,{t:1.7,cols,v:.24}); mesh(G); };
  const inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g});
  return {C,flip,sides,frontA,frontB,blocksB,backs,risers,library,atrium,glassroof,portico,COLS,shaft,clockat,clockstage,lantern,slabs,lid,inn};
};

registerBuilding({ id:'il-university', name:'Israeli University', role:'Researches new technology · 4 × 4 tiles', dist:116, ty:17, seed:211,

build(H){
  const K=kit(H), {C}=K, {THREE,add,m,at,bg,bb,shade,face,mesh,GEO,block,stairs,unit,tufts}=H, L=[], Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };

  // ---------- big lecture hall: golden stone, flat pale treads with glass in every riser, a long row of water heaters on the top one ----------
  { AT.forEach((o,i)=>{ block(o.x0,o.x1,AZ0,AZ1,0,o.h,m.slab); C.seamroof(RF.a[i]); }); K.frontA(); K.backs(); C.solar(AX0+2.1,-10.7,AT[3].h+.14,{n:6,k:1.35}); C.coolers(AX0+2,1.4,AT[3].h+.14,{n:2,k:1.3}); C.solar(AX1-1.9,-14.6,AT[0].h+.14,{n:3,k:1.2}); }

  // ---------- small lecture hall: arcade, foyer arches, water heaters on the top tread ----------
  { K.blocksB(); BT.forEach((o,i)=>C.seamroof(RF.b[i])); K.frontB(); C.solar(-12.8,BZ0+1.9,BT[2].h+.14,{n:4,ax:'x',k:1.35}); C.solar(1.2,BZ0+1.9,BT[2].h+.14,{n:4,ax:'x',k:1.35}); C.doors(face('x',BX1),13.5,1.9,2.8,{y0:.35}); stairs(face('x',BX1),12,15,0,2,.17,.6,C.JERP[1]); [11.35,15.6].forEach(z=>lampAt(face('x',BX1),z,4.0)); }
  K.risers();

  // ---------- library, atrium, portico ----------
  { K.library(); const y=C.seamroof(RF.lib).top; C.solar(1.2,-13.4,y,{n:3,ax:'x',k:1.35}); C.solar(8.4,-17.2,y,{n:2,ax:'x',k:1.35}); C.coolers(8.8,-13.2,y,{n:3,ax:'x',k:1.3}); unit(.2,y,-17.4,2.8,1.4,2.8,1); C.aerials(4.4,-18.8,y,{n:2,h:4,ax:'x'}); }
  K.atrium(); K.portico(); C.seamroof(RF.porch); stairs(face('x',PX+.5),PZ0+1,PZ1-1,0,2,.18,.55,C.JERP[1]);

  // ---------- clock tower ----------
  { block(TX0,TX1,TZ0,TZ1,0,TS,m.slab); K.shaft(TS); K.clockstage(); H.trim(face('x',TX1+.45),TZ0-.45,TZ1+.45,TS+.27,.18); H.trim(face('z',TZ1+.45),TX0-.45,TX1+.45,TS+.27,.18); K.lantern(); const y=C.seamroof(RF.cap).top; C.box({x0:TCX-1.5,x1:TCX+1.5,z0:TCZ-1.5,z1:TCZ+1.5},y,y+2.4,'conc',{len:1,h:.8}); block(TCX-1.7,TCX+1.7,TCZ-1.7,TCZ+1.7,y+2.4,y+2.65,m.white); C.solar(TX1-1.2,TCZ+.4,y,{n:2,k:1.05});
    L.push([bg([TCX,y+2.6,TCZ],[TCX,SPIRE,TCZ],.2,.06,8),[214,218,218]]); [y+5.4,y+7.6,y+9.4].forEach((h,k)=>{ const r=1.3-k*.3; [[1,0],[0,1]].forEach(([a,b])=>L.push([bg([TCX-a*r,h,TCZ-b*r],[TCX+a*r,h,TCZ+b*r],.06,.06,4),[190,196,198]])); }); add(new THREE.SphereGeometry(.28,8,6),m.flame,TCX,SPIRE+.2,TCZ); lampAt(face('x',TX1),TCZ-2.6,3.8); lampAt(face('x',TX1),TCZ+2.6,3.8); }

  // ---------- quad: paths, lamps, a cypress and a bougainvillea ----------
  { const S=[], path=(x0,x1,z0,z1)=>{ const nx=Math.max(1,Math.round((x1-x0)/1.5)),nz=Math.max(1,Math.round((z1-z0)/1.5)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(S,x0+i*(x1-x0)/nx+.03,x0+(i+1)*(x1-x0)/nx-.03,0,.1,z0+j*(z1-z0)/nz+.03,z0+(j+1)*(z1-z0)/nz-.03,shade([206,188,148],.16)); };
    path(PX+1.7,20.2,PC-2.6,PC+2.6); path(BX1+1.3,17.4,12.0,15.0); path(17.4,20.2,PC+2.6,15.0); [[BX1+1.3,17.2,11.75]].forEach(([a,b,z])=>bb(S,a,b,0,.3,z-.15,z+.15,C.JERP[0])); mesh(S);
    [[19.0,16.8],[12,17.2]].forEach(([x,z])=>{ add(bg([x,0,z],[x,4.4,z],.1,.07,6),m.dark); add(GEO(.7,.22,.7),m.dark,x,4.5,z); add(GEO(.5,.1,.5),m.lamp,x,4.36,z); }); C.planter(14.6,9.4,{kind:'cypress',plant:6.4,w:1.5}); C.planter(10.6,9.4,{kind:'boug',w:1.4}); }
  mesh(L); mesh(Q,m.sign); tufts([[19.6,19.6],[-20,20.8],[20.2,-20.6],[17.2,10.6]]);
},

// 1: slabs, piers of the arcade, first courses of stone, the tower's concrete core, first columns, blocks on site
build1(H){
  const K=kit(H), {C}=K, {m,block,face,siteboard,mesh,bb,shade,pick,YEL}=H, L=[]; K.slabs();
  C.box({x0:TX0+.7,x1:TX1-.7,z0:TZ0+.7,z1:TZ1-.7},.6,6.4,'conc',{core:m.slab}); AT.forEach((o,i)=>C.cframe(K.inn(o),[o.h],{y0:.5,nx:1,nz:5,upto:.2+i*.04,slabs:0,props:0})); C.cframe(K.inn(lib),[4.6],{y0:.5,upto:.6});
  { const e=(BX1-BX0-1.05)/BA; for(let i=0;i<=BA;i++){ const a=BX0+i*e,n=[3,3,2,3,2,1,1,1][i]; for(let j=0;j<n;j++) bb(L,a+.02,a+1.03,.4+j*.8,1.17+j*.8,BW,BZ1-.05,shade(pick(C.JER),.2)); } } C.wall(face('x',BX1),BZ0,BW,.02,1.7,'stone',{k:1.15}); block(BX1-.6,BX1-.02,BZ0,BW,.3,1.6,m.slab); C.wall(face('z',AZ1),AX0,AX1,.02,1.7,'stone',{k:1.15}); block(AX0,AX1,AZ1-.6,AZ1-.02,.4,1.6,m.slab);
  [[2,-2],[5,-2],[2,2],[5,2]].forEach(([x,z])=>{ bb(L,x-1.2,x+1.2,.3,.45,z-1.2,z+1.2,[176,140,90]); for(let k=0;k<3;k++) for(let j=0;j<3;j++) bb(L,x-1.1+j*.75,x-.4+j*.75,.47+k*.55,.98+k*.55,z-1.1,z+1.1,shade(pick(C.JER),.14)); }); for(let k=0;k<4;k++) for(let i=0;i<7;i++) bb(L,8+i*.24,8.1+i*.24,.4+k*.2,.52+k*.2,-6,2,shade(C.REBAR,.3)); [-4.5,.5].forEach(z=>bb(L,7.8,9.9,.3,.4,z-.15,z+.15,[150,116,74]));
  [[BX1-.3,BZ1-1.4],[PX,PZ1-.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,2,z-.12,z+.12,YEL)); mesh(L); siteboard(18.6,8.6,0);
},

// 2: concrete skeletons step up under the halls, the arcade stands with empty arches, tower core with its yellow form, library cells begun, white frame of the atrium
build2(H){
  const K=kit(H), {C}=K, {m,block,face,siteboard,scaffold,mesh,bb,bg,shade,pick}=H, L=[]; K.slabs();
  AT.forEach((o,i)=>{ C.cframe(K.inn(o),[5,o.h-.35],{y0:.5,nx:1,nz:5,props:0,slabs:0}); C.roofframe({...RF.a[i],part:i<2?.4:0,prop:3}); }); BT.forEach((o,i)=>{ if(i) C.cframe(K.inn(o),[o.h-.35],{y0:.4,nx:7,nz:1,slabs:0,props:0}); C.roofframe({...RF.b[i],part:i?0:.45,prop:2.6}); });
  block(BX0,BX1,BW-.5,BW,.3,BH0-.6,m.slab); K.frontB(0); BT.slice(1).forEach(o=>{}); block(BX1-.5,BX1-.02,BZ0,BW,.3,4.2,m.slab);
  { const F=face('z',AZ1); block(AX0,AX1,AZ1-.5,AZ1-.02,.4,5.2,m.slab); const P=AT.map(o=>[(o.x0+o.x1)/2,2.4]); C.wall(F,AX0,AX1,.02,5.4,'stone',{k:1.15,holes:P.map(([s])=>[s-1.05,s+1.05,2.4,6])}); P.forEach(([s])=>F.bx(s-1.05,s+1.05,2.4,5.2,0,.05,m.black)); }
  C.cframe(K.inn(lib),[4.6,9.2,13.8],{y0:.5}); C.cframe(K.inn(lib),[LH-.4],{y0:13.8,slabs:0,props:0}); C.roofframe({...RF.lib,part:.3}); C.eggcrate(face('z',LZ1),LX0,LX1,11.6,14.0,{nx:7,ny:1,d:.6,t:.34,glass:0});
  C.box({x0:TX0+.7,x1:TX1-.7,z0:TZ0+.7,z1:TZ1-.7},.5,TS-3,'conc',{core:m.slab}); C.wall(face('x',TX1),TZ0,TZ1,.02,3.4,'stone',{k:1.15,holes:[[TCZ-1.2,TCZ+1.2,0,4]]}); block(TX1-.7,TX1-.02,TZ0,TCZ-1.2,.4,3.3,m.slab); block(TX1-.7,TX1-.02,TCZ+1.2,TZ1,.4,3.3,m.slab);
  bb(L,TX0+.3,TX1-.3,TS-3,TS-.2,TZ0+.3,TZ1-.3,[222,160,38]); for(let i=0;i<6;i++){ bb(L,TX1-.3,TX1-.1,TS-2.95,TS-.25,TZ0+.3+i*1.15+.04,TZ0+.3+(i+1)*1.15-.04,shade([180,148,100],.2)); bb(L,TX0+.3+i*1.15+.04,TX0+.3+(i+1)*1.15-.04,TS-2.95,TS-.25,TZ1-.3,TZ1-.1,shade([180,148,100],.2)); } bb(L,TX0-.3,TX1+.3,TS-3.4,TS-3,TZ0-.3,TZ1+.3,[60,64,66]);
  H.steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:5,nz:5,floors:2,brace:0,cols:C.WHITEB}); for(let x=IX0+.3;x<=IX1;x+=3.1) [[IZ0,IRZ],[IZ1,IRZ]].forEach(([p,q])=>L.push([bg([x,IE,p],[x,IR,q],.16,.16,4),shade(C.WHITEB[0],.1)])); bb(L,IX0,IX1,IR-.2,IR+.2,IRZ-.2,IRZ+.2,C.WHITEB[1]);
  C.pilotis(K.COLS.map(z=>[PX-.75,z]),.4,PE,{r:.36,q:C.BETON}); K.COLS.forEach(z=>[-.15,.15].forEach(o=>bb(L,PX-.75+o-.04,PX-.75+o+.04,PE,PE+.9,z-.04,z+.04,C.REBAR))); mesh(L); scaffold(face('x',BX1),BZ0+.3,BW-.3,8.4); siteboard(18.6,9.4,0);
},

// 3: halls faced with dark window openings and half roofed, atrium part glazed, portico without its name, tower up to an empty clock stage
build3(H){
  const K=kit(H), {C}=K, {m,block,face,siteboard,scaffold,glaze,mesh,bb,bg,shade}=H, L=[];
  AT.forEach((o,i)=>{ block(o.x0,o.x1,AZ0,AZ1,0,o.h,m.slab); i<2?C.seamroof({...RF.a[i],band:0}):C.roofframe({...RF.a[i],part:i===2?.6:.2,prop:.4}); }); K.frontA(0); K.backs(); K.blocksB(); BT.forEach((o,i)=>i<2?C.seamroof(RF.b[i]):C.roofframe({...RF.b[i],part:.4,prop:.4})); K.frontB(0); K.risers(0);
  K.library(0); C.seamroof(RF.lib); H.steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:5,nz:5,floors:2,brace:0,cols:C.WHITEB}); block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); glaze(face('x',IX1-.3),IZ0+.4,DOOR[0],.4,IE-.6,5,5,{warm:.1}); for(let x=IX0+.3;x<=IX1;x+=3.1) [[IZ0,IRZ],[IZ1,IRZ]].forEach(([p,q])=>L.push([bg([x,IE,p],[x,IR,q],.16,.16,4),shade(C.WHITEB[0],.1)])); bb(L,IX0,IX1,IR-.2,IR+.2,IRZ-.2,IRZ+.2,C.WHITEB[1]);
  K.portico(0); C.roofframe({...RF.porch,part:.5,prop:.4}); block(TX0,TX1,TZ0,TZ1,0,TS,m.slab); K.shaft(TS,{glass:0}); K.clockstage(0); [[face('x',cx()),TCZ],[face('z',TZ1+.12),TCX]].forEach(([F,c])=>F.bx(c-1.9,c+1.9,TS+1.6,TC-1.1,.1,.2,m.black)); K.lantern(0); C.roofframe({...RF.cap,part:.5,prop:.4});
  mesh(L); scaffold(face('z',TZ1),TX0+.3,TX1-.3,TC-1,.7); siteboard(18.6,9.4,0); function cx(){ return TX1+.12; }
},

// hit: treads fallen into the halls, half of the arcade and the tall arches still standing, atrium a bare frame, tower broken under the clocks with its top across the lawn
destroyed1(H){
  const K=kit(H), {C,flip}=K, {m,face,block,rubble,scorch,trim,mesh,bb,bg,at,GEO,shade,pick,J}=H, BS=C.soot(C.JER), BB=C.soot(C.BETON), BWh=C.soot(C.WHITEB), RING=[[150,130,96],[128,110,82]], HP={cols:[...BB,...BS]}, L=[], w={glass:0,cols:BS,ring:RING};
  scorch(AX0,20,AZ0,BZ1); K.slabs(m.deck);
  AT.forEach((o,i)=>{ const F=face('z',AZ1),c=(o.x0+o.x1)/2,h=o.h-4.2,P=[[c,2.4]],t=o.h-1.2-[1.5,3.4,.6,0][i]; if(t>2.4+h+.4){ C.archwins(F,P,2.1,h,w); C.brokenwall(F,o.x0,o.x1,s=>t,{kind:'stone',t:.6,holes:C.archholes(P,2.1,h)}); } else C.brokenwall(F,o.x0,o.x1,s=>t-Math.abs(s-c)*1.2,{kind:'stone',t:.6,holes:[[c-1.05,c+1.05,2.4,20]]}); C.brokenwall(face('z',AZ0+.6),o.x0,o.x1,s=>o.h-1,{kind:'stone',t:.6}); C.brokenroof({...RF.a[i],y:o.h-2-(i===1?2:0),keep:.44,drop:8}); C.cframe({x0:o.x0+.5,x1:o.x1-.3,z0:AZ0+.8,z1:AZ1-1},[o.h-2.6],{y0:.4,nx:1,nz:4,slabs:0,props:0}); }); C.brokenwall(face('x',AX0+.6),AZ0,AZ1,s=>14.6-Math.abs(s+8)*.12,{kind:'stone',t:.6});
  // arcade: five arches stand
  { const e=(BX1-BX0-1.05)/BA; block(BX0,BX0+5*e+.9,BW-.6,BW,.3,5.6,m.dark); C.arcade(face('z',BW),BX0,BX0+5*e+1.05,5,.3,6.1,{d:AD,pier:1.05,ah:5.2,back:'dark',cols:BS,ring:RING}); [6,7].forEach((i,k)=>{ const a=BX0+i*e; for(let j=0;j<[4,2][k];j++) bb(L,a+.02,a+1.03,.32+j*.8,1.08+j*.8,BW,BZ1,shade(pick(BS),.2)); }); }
  C.brokenwall(face('x',BX1),BZ0,BW,s=>s>15?2.6:9.4-Math.abs(s-9)*.6,{kind:'stone',t:.6,holes:C.archholes([[13.5,.35]],2.7,6.2)}); C.archwins(face('x',BX1),[[9.2,.35]],2.4,5.2,{...w,sill:0}); C.brokenwall(face('x',BX0+.6),BZ0,BW,s=>8.6,{kind:'stone',t:.6}); C.brokenwall(face('z',BZ0+.4),BX0,IX0,s=>9.6,{kind:'stone',t:.5}); BT.slice(1).forEach((o,i)=>C.brokenroof({...RF.b[i+1],y:o.h-2.4,keep:.42,drop:6}));
  // library cells with gaps, bare atrium
  block(LX0+.3,LX1-.3,LZ0+.5,LZ1-.4,.4,11,m.dark); C.eggcrate(face('z',LZ1),LX0,LX1,11.6,LH-.8,{nx:7,ny:3,d:.6,t:.36,glass:0,cols:BB,gone:.42}); C.brokenwall(face('z',LZ1),LX0,LX1,s=>12.5,{kind:'conc',t:.5}); C.brokenwall(face('z',LZ0+.6),LX0,LX1,s=>17,{kind:'conc',t:.6}); C.brokenroof({...RF.lib,y:LH-2.6,keep:.42,drop:8}); H.steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:5,nz:5,floors:2,upto:.78,cols:[[104,100,94],[84,80,74]],brace:0});
  // portico: beam down at one end
  C.pilotis(K.COLS.slice(0,2).map(z=>[PX-.75,z]),.4,PE,{r:.36,q:BB}); { const n0=H.root.children.length; C.wall(face('x',1.6),-6.4,6.4,-1.5,1.6,'conc',{cols:BB,k:.9}); C.wall(face('z',6.4),-.6,1.6,-1.5,1.6,'conc',{cols:BB,k:.9}); block(-.6,1.58,-6.38,6.38,-1.5,1.55,m.dark); const g=H.group(PX-1.6,4.5,-2.6); H.root.children.slice(n0).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.set(.33,0,0); }
  // tower: shaft torn under the clock stage; the stage with a dial and the cap lie on the quad
  C.solid(tow,.4,TS-9,m.rub,-.35); K.lid({x0:TX0+.6,x1:TX1-.6,z0:TZ0+.6,z1:TZ1-.6},TS-9,BB); K.sides.forEach(([F,a,b],i)=>{ const c=(a+b)/2,hs=i<2?[[c-1.2,c+1.2,7,TS-3]]:[]; if(i<2){ F.bx(c-1.2,c+1.2,7,TS-9.2,-.3,-.2,m.black); const W=[]; for(let y=7.6;y<TS-8;y+=1.25) F.bb(W,c-1.2,c+1.2,y,y+.16,-.1,.4,shade([150,146,136],.2)); [-1.35,1.35].forEach(o=>{ for(let y=7;y<TS-8;y+=1.4) F.bb(W,c+o-.17,c+o+.17,y,y+1.36,0,.5,shade(pick(BWh),.2)); }); mesh(W); } C.brokenwall(F,a,b,s=>TS-[1.5,4.5,1,0][i]-Math.abs(s-c)*.9,{kind:'stone',t:.55,rough:.4,holes:hs}); });
  { const n0=H.root.children.length,o={x0:-3.7,x1:3.7,z0:-3.7,z1:3.7}; C.box(o,-2.4,2.4,'white',{core:m.dark,cols:BWh,len:1.5,h:1.2}); K.lid(o,2.36,BWh); K.clockat(face('x',3.7),0,0,2.15,{dead:1}); K.clockat(face('z',3.7),0,0,2.15,{dead:1}); const g=H.group(15.4,2.7,11.6); H.root.children.slice(n0).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.set(.12,.35,.34,'YXZ'); }
  L.push([bg([12.2,.4,17.4],[18.8,.9,18.8],.2,.06,6),[170,172,170]]); mesh(L); trim(face('x',TX1),TZ0+.3,TZ0+2.4,22,.3); C.solar(-17.4,-11,AT[3].h-2,{n:3,k:1.35,burnt:1});
  rubble(AX0+.5,AX1-.5,AZ0+.5,AZ1-.5,5,220,{ember:.1,...HP}); rubble(BX0+.4,BX1-.4,BZ0+.4,BW-.4,3.2,170,{ember:.08,...HP}); rubble(IX0+.4,IX1-.4,IZ0+.4,IZ1-.4,1.8,80,{ember:.06,...HP}); rubble(BX1,TX1,8,18,1.6,70,HP);
},

// low heap of golden stone; the tower stump, two arches of the arcade and the clock lying on top remain
destroyed2(H){
  const K=kit(H), {C}=K, {m,face,block,broken,rubble,scorch,mesh,bb,shade,pick}=H, BS=C.soot(C.JER), BB=C.soot(C.BETON), BWh=C.soot(C.WHITEB), RING=[[150,130,96],[128,110,82]], HG={cols:[...BB,...BS,[214,184,128],[200,168,112]]}, L=[];
  scorch(AX0,20,AZ0,BZ1); K.slabs(m.deck); C.brokenwall(face('x',AX0+.6),AZ0,BZ1,s=>3,{kind:'stone',t:.6}); C.brokenwall(face('z',AZ0+.6),AX0,TX0,s=>3,{kind:'stone',t:.6}); C.brokenwall(face('z',AZ1),AX0,AX1,s=>2.6,{kind:'stone',t:.6}); C.brokenwall(face('x',BX1),BZ0,BW,s=>2,{kind:'stone',t:.6});
  K.sides.forEach(([F,a,b],i)=>C.brokenwall(F,a,b,s=>9.6-i*.6-Math.abs(s-(a+b)/2)*.8,{kind:'stone',t:.6,rough:.5})); C.solid(tow,.4,5.4,m.rub,-.5); rubble(TX0,TX1,TZ0,TZ1,7.4,60,HG);
  { const e=(BX1-BX0-1.05)/BA; block(BX0+e,BX0+3*e+1,BW-.5,BW,.3,5.2,m.dark); C.arcade(face('z',BW),BX0+e,BX0+3*e+1.05,2,.3,5.6,{d:AD,pier:1.05,ah:5.2,back:'dark',cols:BS,ring:RING}); [0,4,5,6].forEach(i=>{ const a=BX0+i*e; for(let j=0;j<1+i%3;j++) bb(L,a+.02,a+1.03,.32+j*.8,1.08+j*.8,BW,BZ1-.05,shade(pick(BS),.2)); }); mesh(L); }
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,3.8,300,HG); rubble(BX0,BX1,BZ0,BW,2.8,210,HG); rubble(LX0,LX1,LZ0,LZ1,3.4,150,HG); rubble(IX0,IX1,IZ0,IZ1,1.8,110,HG); rubble(TX0-1,TX1-1,TZ1,TZ1+6,2,60,HG);
  { const n0=H.root.children.length; C.box({x0:-3.4,x1:3.4,z0:-3.4,z1:3.4},-.6,.5,'white',{core:m.dark,cols:BWh,len:1.5,h:1.1}); K.lid({x0:-3.4,x1:3.4,z0:-3.4,z1:3.4},.36,BWh); const M=[],n=11,r=2.3; for(let i=0;i<n;i++){ const o=-r+2*r*(i+.5)/n,k=r*Math.sqrt(1-(o/r)**2); bb(M,o-r/n,o+r/n,.5,.72,-k,k,[188,182,166]); } for(let i=0;i<12;i++){ const t=i/12*6.283; bb(M,Math.sin(t)*1.85-.14,Math.sin(t)*1.85+.14,.7,.8,Math.cos(t)*1.85-.14,Math.cos(t)*1.85+.14,[34,34,34]); } mesh(M); const g=H.group(TCX-1.8,2.5,TZ1+4); H.root.children.slice(n0).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.set(.3,.4,-.16,'YXZ'); }
}});
}
