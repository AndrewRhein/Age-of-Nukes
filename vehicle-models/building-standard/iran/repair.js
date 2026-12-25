// Iranian repair depot (ir-repair), 4 × 4 tiles: the same plan as `repair`. Kept: the tall open service hall, the open crane bay in front of it with the
// yellow overhead crane lifting the turret off a tank raised on a scissor lift, the workshop block behind with its shutter and spanner sign, the engine
// test cell with its tall stack.
// Iranian: the hall is two pointed work bays under two turquoise tiled barrel vaults with tiled gables, on open pointed arches in pale stone, the board
// تعمیرگاه (repair shop) over them; the workshop in red earth with merlons, pointed windows and small brick domes; a round brick stack with rings of
// tile; a round-turret tank in sand and brown.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI, CX0=-6, CX1=13, CZ0=-13, CM=-1, CZ1=11;      // service hall (CZ0..CM) and open crane bay (CM..CZ1)
const COLZ=[-13,-7,-1], RUNZ=[5,11], RY=10.4;                  // column lines of hall and crane bay, crane runway height
const LX=4.2, LZ=5, LY=2.4;                                    // scissor lift: centre and deck height
const BX=LX+.6, HY=7.9;                                        // crane bridge line (x) and the turret's height on the hook
const OX0=-15, OX1=-6, OZ0=-13, OZ1=3, OE=10.5;                // workshop and stores block
const TX0=-15, TX1=-8.4, TZ0=3, TZ1=10.4, TE=6.4, SKX=-12.6, SKZ=7.4, SKH=24;   // engine test cell and its silencer stack
const RF=12.6, VH=3.7, AT=9.9, VX1=CX1+.35;                       // hall: springing and rise of its two vaults, top of the arches, front plane
const DK=[52,60,66], LT=[255,226,160], Yq=[222,160,38], TAN=[[214,190,144],[202,178,132],[224,202,158]], OD=[196,168,118];
const shop={x0:OX0,x1:OX1,z0:OZ0,z1:OZ1}, cell={x0:TX0,x1:TX1,z0:TZ0,z1:TZ1}, SDM=-7.7, SDW=6.2, SDH=7, ZB=[-10,-4];   // workshop door: middle, width, height; middles of the two work bays
const ROOF={ shop:{kind:'flat',...shop,y:OE,over:.35,p:.8,bh:.34,ax:'z',merlons:{w:1.35,h:1}}, cell:{kind:'flat',...cell,y:TE,over:.25,p:.55,bh:.28,ax:'z'}, hall:{kind:'vault',x0:CX0,x1:VX1,z0:CZ0,z1:CM,y:RF,h:VH,ax:'x',n:2,ov:.3} };

const kit=H=>{
  const C=IR(H), {flip}=C, {m,bb,bg,bx,at,cy,GEO,mesh,shade,pick,face,block,hazard,shutter,YEL,R}=H, FX=face('x',OX1), FZ=face('z',OZ1);
  ROOF.shop.cols=ROOF.shop.merlons.cols=C.REDMUD; ROOF.cell.cols=C.REDMUD;
  const floor=(cols=[[182,174,156],[172,164,146],[190,182,164]])=>{ const L=[]; for(let i=0;i<8;i++) for(let j=0;j<10;j++) bb(L,CX0+i*(CX1-CX0+.6)/8+.04,CX0+(i+1)*(CX1-CX0+.6)/8-.04,0,.22,CZ0+j*(CZ1-CZ0)/10+.04,CZ0+(j+1)*(CZ1-CZ0)/10-.04,shade(pick(cols),.12)); mesh(L); };
  // cast white columns: tall ones carry the girders, short ones the crane runway. hf(i,j) = height reached
  const columns=(L,hf=()=>99,cols=C.BETON)=>[CX0+.4,CX1-.4].forEach((x,i)=>COLZ.concat(RUNZ).forEach((z,j)=>{ const t=Math.min(hf(i,j),z>CM?RY+1.2:RF),s=i?-1:1; for(let y=0;y<t-.1;y+=2.05) bb(L,x-.36,x+.36,y+.015,Math.min(t,y+2.05)-.015,z-.36,z+.36,shade(pick(cols),.09)); bb(L,x-.6,x+.6,0,.45,z-.6,z+.6,shade(C.BETON[3],.1)); if(t>RY) bb(L,Math.min(x,x+s*1.3),Math.max(x,x+s*1.3),RY-1.3,RY-.42,z-.3,z+.3,shade(cols[0],.08)); }));
  const runway=(L,q=TAN)=>[CX0+1.3,CX1-1.3].forEach(x=>{ for(let z=CZ0-.3;z<CZ1+.2;z+=2.46) bb(L,x-.35,x+.35,RY-.4,RY+.5,z+.01,Math.min(CZ1+.3,z+2.46)-.01,shade(pick(q),.1)); bb(L,x-.1,x+.1,RY+.5,RY+.7,CZ0-.3,CZ1+.3,[60,64,66]); });
  // the hall: open pointed arches to the sun (two work bays) and to the crane bay (three), pale stone and tile over them. raw = bare new brick
  const FH=face('x',VX1-1), SH=face('z',CM-.9), HX=face('x',VX1), hall=({raw=0,top=1,cols=raw?C.RAW:C.TRAV,gone=0,nx=2,nz=3}={})=>{ const o={ny:1,glass:0,sill:0,cols,gone,...(raw?{ring:C.RAW,tile:0}:{})}, e=(CM-CZ0-.9)/2, zb=CZ0+.9+e*nx, w=(CX1-CX0-1)/3, xa=CX1-1-w*nz; C.eggcrate(FH,CZ0,zb,.1,AT,{...o,nx,d:1,t:.9}); C.eggcrate(SH,xa,CX1,.1,AT,{...o,nx:nz,d:.9,t:1}); if(!top) return; block(VX1-1,VX1-.02,CZ0,CM,AT,RF,m.black); block(CX0,CX1,CM-.9,CM-.02,AT,RF,m.black); C.wall(HX,CZ0,CM,AT,RF,raw?'buff':'trav',{cols}); C.wall(face('z',CM),CX0,VX1,AT,RF,raw?'buff':'trav',{cols}); if(!raw) C.frieze(face('z',CM),CX0,VX1,(AT+RF)/2,{h:1.1,d:.3,size:1.1}); };
  // block in red earth: a big pointed door, windows to the sun and to the yard. glass 0 = openings only, front 0 = sunlit wall left out
  const WA=[[-.9,5.6],[1.4,5.6]], DA=[[.3,.05]], WB=[[-7.2,6.9]], shopwall=(glass=1,front=1)=>{ block(OX0,OX1,OZ0,OZ1,0,OE,m.black); if(front){ C.archwins(FX,WA,1.6,3,{glass,warm:.3}); C.archwins(FX,DA,2.2,4,{fill:'dark',sill:0}); if(glass) C.doors(FX,.3,1.6,2.7); C.wall(FX,OZ0,OZ1,.02,OE,'redmud',{holes:[...C.archholes([[SDM,.02]],SDW,SDH),...C.archholes(WA,1.6,3),...C.archholes(DA,2.2,4)]}); C.frieze(FX,OZ0,OZ1,OE-.8,{h:.95,d:.25,size:.95}); }
    C.archwins(FZ,WB,1.5,2.6,{glass,warm:.3}); C.wall(FZ,OX0,OX1,.02,OE,'redmud',{holes:C.archholes(WB,1.5,2.6)}); C.wall(flip(face('x',OX0)),OZ0,OZ1,.02,OE,'redmud',{k:1.1}); C.wall(flip(face('z',OZ0)),OX0,OX1,.02,OE,'redmud',{k:1.1}); };
  const shopdoor=(shut=1)=>{ C.archwins(FX,[[SDM,.02]],SDW,SDH,{fill:'dark',sill:0,rw:.42}); const a=SDM-SDW/2,b=SDM+SDW/2; if(shut) shutter(FX,a+.05,b-.05,.1,4.4,[44,140,130]); hazard(FX,a-.55,a-.02,0,4.4,0,.5,1); hazard(FX,b+.02,b+.55,0,4.4,0,.5,1); };
  // spanner sign on a tile board over the workshop door
  const spanner=()=>{ const c=SDM,y=8.35,L=[],G=[],q=[236,232,218]; FX.bx(c-1.9,c+1.9,y-.8,y+.8,.05,.3,m.black); [[c-1.9,c,0],[c,c+1.9,1]].forEach(([a,b])=>FX.bb(G,a+.01,b-.01,y-.8,y+.8,.28,.32,shade(C.SIGNTEAL,.08))); [[c-2.1,c+2.1,y+.8,y+1],[c-2.1,c+2.1,y-1,y-.8],[c-2.1,c-1.9,y-.8,y+.8],[c+1.9,c+2.1,y-.8,y+.8]].forEach(v=>FX.bb(L,...v,0,.45,C.CREAM[0])); mesh(L); FX.bb(G,c-1,c+1,y-.2,y+.2,.32,.46,q); [[-1,1],[1,-1]].forEach(([e])=>{ const x=c+e*1.15; FX.bb(G,x-.32,x+.32,y-.6,y-.2,.32,.46,q); FX.bb(G,x-.32,x+.32,y+.2,y+.6,.32,.46,q); FX.bb(G,x-e*.32-.12,x-e*.32+.12,y-.2,y+.2,.32,.46,q); }); mesh(G,m.sign); };
  // engine test cell: red earth, arched door, dark pointed vents
  const CD=[[(TZ0+TZ1)/2,.02]],CLV=[[-13,1.6],[-10.4,1.6]],cellwall=(glass=1)=>{ const X=face('x',TX1),Z=face('z',TZ1),c=CD[0][0]; C.box(cell,.02,TE,'redmud',{core:m.black,hZ:0,hx:C.archholes(CD,4,5.2),hz:C.archholes(CLV,1.7,3.2)}); C.archwins(X,CD,4,5.2,{fill:'dark',sill:0}); C.archwins(Z,CLV,1.7,3.2,{fill:'dark'}); if(glass){ shutter(X,c-1.95,c+1.95,.1,3,[44,140,130]); CLV.forEach(([s])=>C.louvres(Z,s-.8,s+.8,1.7,3.7)); } hazard(X,c-2.5,c-2.02,0,3.1,0,.45,1); hazard(X,c+2.02,c+2.5,0,3.1,0,.45,1); };
  // round brick stack with rings of tile. h = height reached
  const stackup=(h=SKH,{part='done',y0=TE+.1}={})=>C.bstack(SKX,SKZ,h,1.35,{y0,full:SKH,taper:.74,rings:[.25,.5,.72],part,band:part==='done'&&h>=SKH});
  // scissor lift with a yellow linkage
  const lift=()=>{ const L=[]; bb(L,LX-5.2,LX+5.2,.22,.6,LZ-2.6,LZ+2.6,[60,64,66]); [-1,1].forEach(s=>{ const z=LZ+s*2.3; for(let k=0;k<2;k++) L.push([bg([LX-4.4+k*.5,.6,z],[LX+4.4-k*.5,LY-.3,z],.16,.16,4),Yq],[bg([LX+4.4-k*.5,.6,z],[LX-4.4+k*.5,LY-.3,z],.16,.16,4),Yq]); L.push([at(cy(.18,.18,4.8,8),LX,(LY+.3)/2,LZ,PI/2),[70,70,70]]); }); L.push([bg([LX-2.5,.6,LZ],[LX-.6,LY-.4,LZ],.32,.32,10),[200,204,204]],[bg([LX-2.5,.6,LZ],[LX-1.9,1.2,LZ],.42,.42,10),Yq]); bb(L,LX-5.4,LX+5.4,LY-.3,LY,LZ-2.8,LZ+2.8,[78,84,88]); for(let i=0;i<14;i++) bb(L,LX-5.4+i*.78,LX-5.0+i*.78,LY-.3,LY+.02,LZ+2.78,LZ+2.86,i%2?[26,24,20]:YEL); [LZ-2.75,LZ+2.75].forEach(z=>[LX-5.3,LX+5.3].forEach(x=>H.c8(L,x,LY,z,.08,1.1,YEL))); mesh(L); };
  // fallen girder of the crane bridge in plates, stiffeners between them
  const bridge=(L,A,B,w,q,n=8)=>{ const p=t=>A.map((v,j)=>v+(B[j]-v)*t); for(let i=0;i<n;i++){ C.beam(L,p((i+.02)/n),p((i+.97)/n),w,w*1.35,shade(q,.2)); C.beam(L,p((i+.94)/n),p((i+1)/n),w*1.14,w*1.5,shade(q.map(a=>a*.72),.1)); } };
  const slabs=(mt=m.slab)=>{ block(OX0,OX1,OZ0,OZ1,0,.5,mt); block(TX0,TX1,TZ0,TZ1,0,.5,mt); };
  const inn=(o,g=.3)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g});
  return {C,flip,FX,FZ,FH,SH,HX,floor,columns,runway,hall,shopwall,shopdoor,spanner,cellwall,stackup,lift,bridge,slabs,inn};
};

registerBuilding({ id:'ir-repair', name:'Iranian Repair Depot', role:'Repairs vehicles · 4 × 4 tiles', dist:80, ty:9, seed:211,
// the crane trolley runs slowly along the bridge with the turret on its hook, two metres each way over the hull and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('trolley'); if(g) g.position.x+=2.0*Math.sin(2*Math.PI*t); } },

build(H){
  const K=kit(H), {C,FX}=K, {THREE,add,group,m,cy,at,bg,bb,shade,pick,face,trim,unit,mesh,GEO,pipe,YEL,RED,c8,drum,cont,wheel,tufts}=H, L=[], Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.9,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.84,LT); };

  // ---------- floor with painted bay lines ----------
  { K.floor(); const P=[]; [[LX-6,LX+6,LZ-3.6,LZ-3.45],[LX-6,LX+6,LZ+3.45,LZ+3.6],[LX+5.85,LX+6,LZ-3.6,LZ+3.6]].forEach(([a,b,c,d])=>bb(P,a,b,.22,.25,c,d,YEL)); for(let i=0;i<10;i++) bb(P,CX1+.2,CX1+.5,.05,.26,CZ0+1+i*2.2,CZ0+2+i*2.2,i%2?[26,24,20]:YEL); for(let i=0;i<8;i++) bb(P,CX0+1+i*2.1,CX0+2.7+i*2.1,.22,.25,LZ+5.6,LZ+5.9,[60,58,54]); mesh(P); }

  // ---------- service hall: two pointed work bays under turquoise vaults, crane runway, name board ----------
  { const S=[]; K.columns(S,(i,j)=>j<3?0:99); K.runway(S); [CX0+1.3,CX1-1.3].forEach(x=>bb(S,x-.4,x+.4,RY+.5,RY+1.4,CZ1-.6,CZ1-.1,[40,40,40])); mesh(S); K.hall(); C.barrel(CX0,VX1,CZ0,CM,RF,{ax:'x',n:2,h:VH,kind:'turq',pattern:'ribs',ends:'tile',ov:.3,team:0,lights:3}); C.teamline(K.HX,CZ0+.1,CM-.1,RF-.22,{d:.42,h:.4}); C.teamline(face('z',CM),CX0+.2,VX1-.2,RF-.22,{d:.42,h:.4}); C.wall(C.flip(face('z',CZ0)),CX0,VX1,.02,RF,'trav',{k:1.2}); H.bx(CX0,VX1,.1,RF,CZ0+.02,CZ0+.4,m.black); C.hsign(K.HX,-7,(AT+RF)/2-.2,'تعمیرگاه',{size:9.4/(C.textw('تعمیرگاه',1)+.7),pad:.35}); C.merlons(face('z',CM+.2),CX0+.3,VX1-.2,RF+.12,{w:1.1,h:.8,d:.4,cols:C.TRAV}); [ZB[0],ZB[1]].forEach(z=>H.bx(2,10,RF-.35,RF-.2,z-.2,z+.2,m.lamp)); }

  // ---------- lift with the tank on it, turret off; a truck in for service ----------
  K.lift(); C.tank(LX,LZ,0,{y:LY,turret:0}); H.truck(9.4,ZB[1],0,OD,'tarp');

  // ---------- overhead crane: yellow box bridge on end trucks, trolley, the turret on the hook ----------
  { const B=[],x0=CX0+1.3,x1=CX1-1.3; [x0,x1].forEach(x=>{ bb(B,x-.6,x+.6,RY+.7,RY+1.6,LZ-2.2,LZ+2.2,Yq); [-1.6,1.6].forEach(o=>B.push([at(cy(.36,.36,.4,10),x,RY+.75,LZ+o,0,0,PI/2),[40,40,40]])); }); [[-1.4,-.4],[.4,1.4]].forEach(([a,b])=>{ for(let i=0;i<8;i++) bb(B,x0+i*(x1-x0)/8+.01,x0+(i+1)*(x1-x0)/8-.01,RY+1.0,RY+2.4,LZ+a,LZ+b,shade(Yq,.08)); }); for(let i=0;i<10;i++){ const x=x0+.8+i*1.6; bb(B,x-.06,x+.06,RY+1.1,RY+2.3,LZ+1.38,LZ+1.48,shade(Yq,.15)); } [x0+.2,x1-.2].forEach(x=>bb(B,x-.3,x+.3,RY+2.4,RY+2.6,LZ-1.5,LZ+1.5,[200,146,36])); [x0+.7,x1-.7].forEach(x=>{ for(let i=0;i<5;i++) bb(B,x-.62,x+.62,RY+.75+i*.18,RY+.84+i*.18,LZ+2.2,LZ+2.26,i%2?[26,24,20]:YEL); }); mesh(B);
    // trolley and hoist: their own group with the pendant, lamp and the turret on the hook, so it can run along the bridge
    const T=[],tg=group(0,0,0); tg.name='trolley'; bb(T,BX-1.3,BX+1.3,RY+2.4,RY+3.4,LZ-1.6,LZ+1.6,[60,64,66]); T.push([at(cy(.55,.55,2.4,12),BX,RY+3.0,LZ,PI/2),[90,96,100]]); bb(T,BX-1.4,BX+1.4,RY+3.4,RY+3.55,LZ-1.7,LZ+1.7,C.CONCS[1]); [-.3,.3].forEach(o=>T.push([bg([BX+o,RY+1.0,LZ],[BX+o,HY+2.6,LZ],.05,.05,4),[40,40,40]])); bb(T,BX-.5,BX+.5,HY+1.8,HY+2.6,LZ-.35,LZ+.35,YEL); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>T.push([bg([BX,HY+1.8,LZ],[BX+a*1.1,HY+.9,LZ+b*1.0],.04,.04,4),[40,40,40]]));
    T.push([bg([BX+1.2,RY+2.4,LZ+1.2],[BX+1.2,4.4,LZ+1.2],.03,.03,4),[30,30,30]]); bb(T,BX+1.0,BX+1.4,3.6,4.4,LZ+1.0,LZ+1.4,YEL); tg.add(mesh(T)); add(new THREE.SphereGeometry(.25,8,6),m.lamp,BX,RY+3.8,LZ,tg); trim(face('z',LZ+1.4),x0+.4,x1-.4,RY+1.7,.12); const t=C.turret(); t.scale.setScalar(1.12); t.position.set(BX+.4,HY,LZ); t.rotation.y=.3; tg.add(t); }

  // ---------- workshop block: small domes, coolers and plant on the roof, spanner board ----------
  { K.shopwall(); K.shopdoor(); const y=C.seamroof(ROOF.shop).top; [-.9,-4.7].forEach(z=>C.skydome(-8.4,z,y,1.55,{cols:'brick'})); C.evapcoolers(-12.4,.4,y,{n:2,k:1.25}); C.evapcoolers(-12.4,-5,y,{n:2,k:1.25}); unit(-11.8,y,-10,3,1.3,3.4,2); C.watertanks(-8.2,-9.4,y,{n:2,k:1.2}); [-3.2,-1.2].forEach(s=>lampAt(FX,s,4.6)); }
  K.spanner();

  // ---------- engine test cell and stack ----------
  { K.cellwall(); const y=C.seamroof(ROOF.cell).top; K.stackup(); pipe(L,[[TX1-1.2,y+.2,TZ0+1.6],[TX1-1.2,y+1.2,TZ0+1.6],[SKX+1.2,y+1.2,SKZ-.6]],.36,C.CONCS[0]); C.evapcoolers(TX1-1.6,TZ1-1.8,y,{n:1,k:1.1}); }

  // ---------- parts racking along the back of the hall, containers, parts yard under a net ----------
  { const P=[],z0=CZ0+.6,z1=CZ0+2.0; for(let i=0;i<5;i++){ const xa=-4.6+i*3.4,xb=xa+3.2; [xa,xb].forEach(x=>[z0,z1].forEach(z=>bb(P,x-.07,x+.07,.22,5.6,z-.07,z+.07,[120,104,80]))); [1.6,3.4,5.4].forEach(y=>[z0,z1].forEach(z=>bb(P,xa,xb,y,y+.16,z-.06,z+.06,[214,130,50]))); [.22,1.76,3.56].forEach((y,k)=>{ const kind=(i+k)%3; if(kind===0) bb(P,xa+.3,xb-.3,y,y+1.1,z0+.15,z1-.15,shade([170,142,98],.25)); else if(kind===1) for(let w=0;w<3;w++) P.push([at(cy(.55,.55,.3,12),xa+.7+w*.9,y+.6,(z0+z1)/2,PI/2),[34,32,30]]); else for(let w=0;w<4;w++) bb(P,xa+.25+w*.7,xa+.85+w*.7,y,y+.9,z0+.2,z1-.2,shade(pick([OD,[196,176,136],[150,150,146]]),.2)); }); }
    for(let k=0;k<4;k++) bb(P,CX1+1.4,CX1+3.2,.0+k*.28,.24+k*.28,CZ0+.4,CZ0+2.6,shade([60,58,56],.2)); wheel(P,CX1+1.7,CZ1-1.2,4); wheel(P,CX1+1.6,CZ1-3.2,2); wheel(P,CX1+1.6,CM+1.6,3); [[CX1+1.4,LZ-3.2,[196,176,136]],[CX1+2.4,LZ-3.6,RED],[CX1+1.5,LZ-4.4,[196,176,136]]].forEach(q=>drum(P,...q)); bb(P,CX1-2.6,CX1-1.2,.22,1.3,LZ+3.9,LZ+4.8,[198,48,34]); bb(P,CX1-2.7,CX1-1.1,1.3,1.4,LZ+3.85,LZ+4.85,[40,40,40]); mesh(P);
    cont(-3.7,.22,6.4,[196,172,126],1); cont(-3.7,.22,-6.6,[44,140,130],1); }
  mesh(L); mesh(Q,m.sign); tufts([[OX0-.4,OZ0-.6],[CX1+1,CZ0-.4],[TX0-.4,TZ1+1.2],[CX1+2.8,CZ1+.2]]);
},

// 1: floor slab, first metres of the brick piers and concrete columns, earth walls starting, bricks, tiles and bars on site
build1(H){
  const K=kit(H), {C}=K, {m,block,siteboard,mesh,bb,shade,pick,face}=H, L=[]; K.floor(C.CONCS); K.slabs(); K.columns(L,(i,j)=>j<3?0:1.4); [CX0+.4,CX1-.4].forEach(x=>RUNZ.forEach(z=>[-.2,.2].forEach(o=>bb(L,x+o-.04,x+o+.04,1.35,2.3,z-.04,z+.04,C.REBAR))));
  const pier=(x0,x1,z0,z1,h)=>{ block(x0+.05,x1-.05,z0+.05,z1-.05,.1,h-.1,m.slab); C.wall(face('x',x1),z0,z1,.1,h,'buff',{cols:C.RAW}); C.wall(face('z',z1),x0,x1,.1,h,'buff',{cols:C.RAW}); }; [[CZ0,3.2],[-7.45,2.4],[CM-.9,1.9]].forEach(([z,h])=>pier(VX1-1,VX1,z,z+.9,h)); [[CX0,2.4],[CX0+6,1.8],[CX0+12,1.4]].forEach(([x,h])=>pier(x,x+1,CM-.9,CM,h));
  block(OX1-.6,OX1-.02,OZ0,OZ1,.4,1.7,m.slab); C.wall(K.FX,OZ0,OZ1,.02,1.8,'redmud'); C.box(cell,.5,1.6,'redmud',{core:m.slab,hZ:0}); C.cframe(K.inn(shop),[5],{y0:.5,upto:.42,slabs:0,props:0});
  for(let k=0;k<4;k++) for(let i=0;i<7;i++) bb(L,LX-4,LX+3,.5+k*.18,.61+k*.18,LZ-1+i*.24,LZ-.9+i*.24,shade(C.REBAR,.3)); [LX-2.6,LX+1.6].forEach(x=>bb(L,x-.15,x+.15,.22,.5,LZ-1.2,LZ+.8,[150,116,74])); for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,-1+i*1.4,.3+i*1.4,.22+k*.5,.68+k*.5,7.6,8.8,shade(pick(C.RAW),.14)); for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,6.4+i*.9,7.2+i*.9,.22+k*.36,.54+k*.36,7.6,9.2,shade(pick(i%2?C.TURQ:C.TEAL),.14)); mesh(L); siteboard(CX1+1.6,CZ1-2.4,0);
},

// 2: columns and runways up, the arches of the hall turned in raw brick with the timber ribs of the vaults; concrete frame of the block with its roof in boards, cell walls half up
build2(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,face,mesh,block}=H, L=[]; K.floor(C.CONCS); K.slabs(); K.columns(L,(i,j)=>j<3?0:99); K.runway(L); mesh(L); K.hall({raw:1}); C.roofframe({...ROOF.hall,part:.28}); scaffold(K.HX,CZ0+.4,ZB[0]+2.4,RF-1,.3);
  C.cframe(K.inn(shop),[5.2],{y0:.5,nx:2,nz:4}); C.cframe(K.inn(shop),[OE-.4],{y0:5.2,nx:2,nz:4,slabs:0,props:0}); C.roofframe({...ROOF.shop,part:.35}); const a=SDM-SDW/2,b=SDM+SDW/2; block(OX1-.6,OX1-.02,OZ0,a,.4,3.9,m.slab); block(OX1-.6,OX1-.02,b,OZ1,.4,3.9,m.slab); C.wall(K.FX,OZ0,OZ1,.02,4,'redmud',{holes:[[a,b,0,6]]}); C.box(cell,.5,3.6,'redmud',{core:m.black,hZ:0,hx:C.archholes([[(TZ0+TZ1)/2,.02]],4,5.2)}); scaffold(face('z',OZ1),TX1+.2,OX1,OE-1); siteboard(CX1+1.6,CZ1-2.4,0);
},

// 3: vaults closed in raw brick two thirds along, runway in but no crane; block faced with dark openings and roofed, cell done, stack half up
build3(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,face,mesh,bb,shade}=H, L=[]; K.floor(); K.columns(L,(i,j)=>j<3?0:99); K.runway(L); for(let i=0;i<4;i++) bb(L,LX-5.2,LX+5.2,.22+i*.3,.48+i*.3,LZ-2.6,LZ+2.6,shade([78,84,88],.2)); mesh(L); K.hall(); C.roofframe({...ROOF.hall,part:.66}); K.shopwall(0); K.shopdoor(0); C.seamroof({...ROOF.shop,merlons:0}); K.cellwall(0); C.seamroof({...ROOF.cell,band:0}); K.stackup(14); scaffold(face('z',OZ1),TX1+.2,OX1,OE-1,.5); siteboard(CX1+1.6,CZ1-2.4,0);
},

// hit: vaults broken open with their tile on the floor, one work bay still standing, the crane bridge down across the lift, tank burnt, block ragged, stack snapped
destroyed1(H){
  const K=kit(H), {C,flip}=K, {m,face,block,rubble,scorch,mesh,bb,bg,shade,cy,add,J}=H, L=[], BW=C.soot(C.CONCS), BT=TAN.map(q=>q.map(a=>a*.56)), BR=C.soot(C.REDMUD), HP={cols:[...C.HEAP,...BR]}, w={glass:0,burnt:1};
  scorch(OX0,CX1+2,CZ0,CZ1); K.floor([[92,88,80],[78,74,68],[108,102,92]]); K.columns(L,(i,j)=>[[0,0,0,10,11.4],[0,0,0,4.4,9.4]][i][j],BW); [[0,3,10],[1,3,4.4],[1,4,9.4]].forEach(([i,j,h])=>{ const x=i?CX1-.4:CX0+.4,z=COLZ.concat(RUNZ)[j]; [-.22,0,.22].forEach(o=>L.push([bg([x+o,h-.1,z],[x+o+J(.8),h+.9,z+J(.8)],.04,.04,4),C.REBAR])); });
  // hall: the inner bay and two arches of the side stand, a torn piece of the vault over them
  { const BA=C.soot(C.TRAV); C.eggcrate(K.FH,CZ0,CZ0+6.45,.1,AT,{nx:1,ny:1,glass:0,sill:0,cols:BA,d:1,t:.9,gone:.001}); C.eggcrate(K.SH,CX0,CX0+7,.1,AT,{nx:1,ny:1,glass:0,sill:0,cols:BA,d:.9,t:1,gone:.001}); C.brokenwall(K.HX,CZ0,CZ0+6.45,s=>RF-.4-Math.abs(s+11)*.3,{kind:'trav',y0:AT,t:.9}); C.brokenwall(face('z',CM),CX0,CX0+7,s=>RF-Math.abs(s+4)*.35,{kind:'trav',y0:AT,t:.8}); C.brokenwall(K.HX,CM-.9,CM,s=>5.4,{kind:'trav',t:.9}); C.brokenwall(face('z',CM),CX1-1,VX1,s=>5.2,{kind:'trav',t:.9}); C.brokenwall(face('z',CM),CX0+12,CX0+13,s=>3,{kind:'trav',t:.9}); C.brokenwall(flip(face('z',CZ0)),CX0,VX1,s=>RF-1.2,{kind:'trav',t:.5});
    C.brokenroof({...ROOF.hall,cols:[...C.TURQ,...C.BUFF],z1:CZ0+6,n:1,y:RF-.3}); C.lay(()=>C.barrel(-4,4,-2.6,2.6,0,{ax:'x',h:3,kind:'turq',pattern:0,part:'broken',ends:0}),[5.6,.5,-4.4],[.16,.14,.1]); C.teamline(K.HX,CZ0+.4,CZ0+3.4,AT+.5,{d:.2}); C.sherds(CX0+1,CX1+2,CZ0+2,3,110,{h:1.3,k:1.5}); }
  bb(L,CX0+.95,CX0+1.65,RY-.4,RY+.5,CM,CZ1+.3,BT[1]); [[LZ-1,.7],[LZ+.6,.6]].forEach(([z,r],k)=>K.bridge(L,[CX0+1.3,RY+1,z],[CX1-.6,1.4,z+1.6],r*1.5,k?[142,106,40]:[166,124,42]));
  bb(L,LX-5.2,LX+5.2,.1,.6,LZ-2.6,LZ+2.6,[50,52,54]); bb(L,LX-5.4,LX+3,.6,1.2,LZ-2.8,LZ+2.8,[60,58,56]); mesh(L); { const t=C.tank(LX,LZ,.1,{y:.9,turret:0,hull:m.dark,dark:m.rub,team:0}); t.rotation.z=.08; const u=C.turret(m.dark,m.rub,m.rub,0); u.position.set(LX+3.2,.4,LZ+3.4); u.rotation.set(.3,-.6,.1); }
  // block: red earth torn round its pointed door
  { const D=[[SDM,.02]],h=s=>s>-11&&s<-4.4?(s<-7.6?9.6:8.4):8.8-Math.abs(s+1)*.3; C.archwins(K.FX,D,SDW,SDH,{...w,sill:0}); C.archwins(K.FX,[[-.9,5.6]],1.6,3,w); C.brokenwall(K.FX,OZ0,OZ1,h,{kind:'redmud',cols:BR,t:.6,holes:[...C.archholes(D,SDW,SDH),...C.archholes([[-.9,5.6]],1.6,3)]}); C.brokenwall(K.FZ,OX0,OX1,s=>9.2-Math.abs(s+10)*.3,{kind:'redmud',cols:BR,t:.6}); C.brokenwall(face('x',OX0+.6),OZ0,OZ1,s=>9.6,{kind:'redmud',cols:BR,t:.6}); C.brokenwall(face('z',OZ0+.6),OX0,OX1,s=>9.2,{kind:'redmud',cols:BR,t:.6}); C.cframe({x0:OX0+.8,x1:OX1-.8,z0:OZ0+.8,z1:OZ1-.8},[5,8.2],{y0:.2,nx:2,nz:4,slabs:0,props:0}); C.brokenroof({...ROOF.shop,y:OE-2,keep:.44,drop:7}); C.evapcoolers(-12.4,-1,OE-1.8,{n:2,k:1.2,burnt:1}); }
  // cell and stack: stack snapped and lying over the block
  { const D=[[(TZ0+TZ1)/2,.02]]; block(TX0+.5,TX1-.6,TZ0,TZ1-.6,.1,3.4,m.rub); C.archwins(face('x',TX1),D,4,5.2,{...w,sill:0}); C.brokenwall(face('x',TX1),TZ0,TZ1,s=>6.2-Math.abs(s-5)*.3,{kind:'redmud',cols:BR,t:.5,holes:C.archholes(D,4,5.2)}); C.brokenwall(face('z',TZ1),TX0,TX1,s=>5-1.2*Math.abs(Math.sin(s*.8)),{kind:'redmud',cols:BR,t:.5}); K.stackup(12.6,{part:'broken',y0:.3}); C.lay(()=>{ C.shell(C.conemap(0,0,1.15,1,0,11),0,2*PI*1.15,0,11,{closed:1,len:.95,h:.62,cols:C.soot(C.BUFF)}); [2.6,7.4].forEach(y=>C.tiles(C.cylmap(0,0,1.24),[0,2*PI*1.24,y,y+1.1],{pat:'lattice',size:1.1,ny:1,dim:.7})); add(cy(.95,1.05,10.8,12),m.dark,0,5.5,0); },[SKX+.6,9.6,SKZ-2.4],[-PI/2+.12,-.18,0]); }
  rubble(OX0+.5,OX1-.5,OZ0+.5,OZ1-.5,3,110,{ember:.1,...HP}); rubble(CX0+.5,CX1-.5,CZ0+.5,CZ1-.5,1.6,120,{ember:.08,...HP}); rubble(TX0+.4,TX1-.4,TZ0+.4,TZ1-.4,3,50,HP);
},

// low heap of red earth and pale stone with turquoise tile in it; a bent yellow crane girder over the burnt tank, one pier of the work bays, a piece of the vault and the foot of the stack are what is left
destroyed2(H){
  const K=kit(H), {C}=K, {m,face,rubble,scorch,mesh}=H, L=[], BW=C.soot(C.CONCS), BR=C.soot(C.REDMUD), HP={cols:[...C.HEAP,...BR,[214,200,170]]}, R1={kind:'redmud',cols:BR,t:.6};
  scorch(OX0,CX1+2,CZ0,CZ1); K.floor([[92,88,80],[78,74,68],[108,102,92]]); rubble(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,2.6,150,HP); rubble(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,1.8,60,HP); rubble(CX0+.4,CX1-.4,CZ0+.4,CZ1-.4,1.4,150,HP); C.brokenwall(face('x',OX0+.6),OZ0,OZ1,s=>2.2+1.2*Math.sin(s*.6),R1); C.brokenwall(face('z',OZ0+.6),OX0,OX1,s=>2.2+1.1*Math.sin(s),R1); C.brokenwall(K.FX,OZ0,OZ1,s=>s>-11&&s<-4.4?.3:1.9+Math.sin(s*2),R1); C.brokenwall(face('z',TZ1),TX0,TX1,s=>1.6+1.1*Math.sin(s*1.1),R1);
  C.brokenwall(K.HX,CZ0,CZ0+.9,s=>5.6,{kind:'trav',t:.9}); C.brokenwall(face('z',CZ0+.9),VX1-1,VX1,s=>5,{kind:'trav',t:.9}); C.brokenwall(face('z',CM),CX0,CX0+1.2,s=>4.2,{kind:'trav',t:.9}); K.stackup(4.4,{part:'broken',y0:.2});
  C.lay(()=>C.barrel(-3,3,-2.2,2.2,0,{ax:'x',h:2.4,kind:'turq',pattern:0,part:'broken',ends:0}),[4,.4,-6],[.1,.5,.12]); C.sherds(CX0+1,CX1+1,CZ0+1,2,90,{h:1.4,k:1.5});
  K.columns(L,(i,j)=>[[0,0,0,2.2,.6],[0,0,0,.6,1.6]][i][j],BW); { const t=C.tank(LX,LZ,.2,{y:.25,turret:0,hull:m.dark,dark:m.rub}); t.rotation.z=.04; } K.bridge(L,[CX0+1,.7,LZ-3],[CX1-1,2.9,LZ+1.4],.9,[150,112,42]); K.bridge(L,[CX1-1,2.9,LZ+1.4],[CX1+.4,.6,LZ+2.6],.85,[132,100,40],2); mesh(L);
}});
}
