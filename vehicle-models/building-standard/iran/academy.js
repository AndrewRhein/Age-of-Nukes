// Iranian officer school (ir-academy), 4 × 4 tiles: the same plan as `academy`. Kept: the formal parade front with a tall six-columned
// portico and steps to the sun, the lecture hall whose curved roof sweeps up behind it, the glazed link, the long classroom wing, the tall
// drill tower with its openings, balconies, davits and ropes, the flag over the entrance and the gun on its plinth.
// Iranian: a Persepolis porch of six fluted columns with double-bull capitals, relief band and stepped merlons, over it the board دانشکده افسری
// (officer school) and a large turquoise dome; pale travertine front with three rows of pointed windows; classroom wing in brick with three
// floors of deep pointed bays; hall in brick under a sand concrete shell with turquoise ribs; drill tower with bands of tile and merlons.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI, FX0=5, FX1=14, FZ0=-12, FZ1=21, FL=4.6, FB=1.2, FE=FB+3*FL;   // parade front block: 3 tall floors on a stone plinth
const PZ0=-1.5, PZ1=10.5, PX=19.4, ZC=(PZ0+PZ1)/2;                               // portico: span on the facade, front line, centre line
const QX0=6.6, QX1=17.0, QD=2.4, QZ0=PZ0-1.3, QZ1=PZ1+1.3, QT=21.6, QH=15.6, QR=.62;  // portico block: back, wall behind the columns, depth of the porch, width, top, height of the porch, column radius
const DX=11.6, DR=4.7, DD=2;                                                      // dome on it: centre x, radius, height of the drum
const HX0=-20.5, HX1=4.6, HZ0=-1, HZ1=20.5, HL=8, HH=16.5;                       // lecture hall: curved roof from HL at +X up to HH at the back
const hy=x=>HL+(HH-HL)*Math.sin(Math.min(1,Math.max(0,(HX1-x)/(HX1-HX0)))*PI/2);
const WX0=-21, WX1=9.4, WZ0=-21, WZ1=-12.6, WFL=3.8, WE=1.0+4*WFL;               // classroom wing: 4 floors
const KX0=-20.5, KX1=4.6, KZ0=-12.6, KZ1=-1, KE=8.4;                             // glazed link between hall and wing
const TX0=10.6, TX1=17.2, TZ0=-21, TZ1=-14.6, TE=33.5, TC=TE+3.5;                 // drill tower shaft, its canopy
const TOP=[3.8,9.4,15,20.6,26.2], OZ=[[-20.1,-18.3],[-17.4,-15.6]];               // drill opening levels on the tower (bottom), their places
const SA=[-10.3,-7.2,-4.1], SB2=[13.3,16.4,19.5], SZW=[6.9,9.7,12.4];             // window columns: lit face left and right of the portico, shaded face
const HWIN=[[-17.2,14.2],[-12.2,13.3],[-7.2,11.4],[-2.3,8.8]];                   // hall windows: centre x, head
const BAYZ=[0,1,2,3,4].map(i=>QZ0+QR*2.4+(QZ1-QZ0-QR*4.8)*(i+.5)/5);              // between the columns
const front={x0:FX0,x1:FX1,z0:FZ0,z1:FZ1}, port={x0:QX0,x1:QX1,z0:QZ0,z1:QZ1}, wing={x0:WX0,x1:WX1,z0:WZ0,z1:WZ1}, tow={x0:TX0,x1:TX1,z0:TZ0,z1:TZ1}, link={x0:KX0,x1:KX1,z0:KZ0,z1:KZ1};
const RF={ front:{kind:'flat',...front,y:FE+.2,over:.45,p:1.0,ax:'z',merlons:{w:1.6,h:1.15}}, port:{kind:'flat',...port,y:QT,over:.4,p:.8,ax:'z'}, wing:{kind:'flat',...wing,y:WE,over:.7,p:.9,frieze:.95,merlons:{w:1.6,h:1.1}}, tow:{kind:'flat',...tow,y:TE,over:.3,p:1.0}, link:{kind:'flat',...link,y:KE,over:.1,p:.6,band:0}, can:{kind:'flat',...tow,y:TC,over:.6,p:.4,bh:.26,t:1.7,merlons:{w:1.3,h:1}} };
const DK=[52,60,66], LT=[255,226,160], OD=[150,142,112], RAWF={glass:0,raw:1};

const kit=H=>{
  const C=IR(H), {flip}=C, {m,bb,bg,at,cy,GEO,shade,pick,face,mesh,block,R,J,YEL}=H; RF.front.cols=RF.port.cols=C.TRAV; RF.front.merlons.cols=C.TRAV; RF.can.cols=RF.tow.cols=C.CONCS; const PALE=C.TRAV.map(q=>q.map(v=>Math.min(255,v*1.16+8))), SHELL=C.CONCS.map(q=>C.K(q,.92)), FX=face('x',FX1), FZ=face('z',FZ1);
  // the travertine front: three rows of pointed windows. S = window places; glass 0 = openings only
  const wallrow=(F,a,b,S,{skip=[],glass=1,top=FE,raw=0}={})=>{ const A=S.map(s=>[s,FB+.6]), B=S.map(s=>[s,FB+FL+.7]), D=S.map(s=>[s,FB+2*FL+.7]), hs=[...skip], o={glass,warm:.18,ny:2,...(raw?{tile:0,cols:C.RAW,ring:C.RAW}:{})}, k=raw?{cols:C.RAW}:{}; [[A,1.95,3.4],[B,1.75,3.1],[D,1.75,2.9]].forEach(([W,w,h],i)=>{ if(top>FB+(i+1)*FL-.3){ C.archwins(F,W,w,h,o); hs.push(...C.archholes(W,w,h)); } });
    C.wall(F,a,b,.02,FB,'base',{holes:skip}); C.wall(F,a,b,FB,top,raw?'buff':'trav',{...k,holes:hs}); [FB+FL,FB+2*FL].filter(y=>y<top).forEach(y=>[[a,skip.length?skip[0][0]:b],...(skip.length?[[skip[0][1],b]]:[])].forEach(([p,q])=>C.stringcourse(F,p,q,y+.1,{h:.36,d:.42}))); };
  const mid=[QZ0-.05,QZ1+.05,0,FE+2];
  // portico: six double-bull columns on a wide stair, travertine block behind them with tall windows between the columns
  const steps=()=>{ block(QX1,PX+.1,QZ0-.1,QZ1+.1,0,FB,m.slab); C.wall(face('x',PX+.1),QZ0-.1,QZ1+.1,.02,FB,'base',{k:.7}); [face('z',QZ1+.1),flip(face('z',QZ0-.1))].forEach(G=>C.wall(G,QX1,PX+.1,.02,FB,'base',{k:.7})); const S=[]; for(let i=0;i<4;i++) for(let j=0;j<6;j++) bb(S,PX+.1,PX+.1+.3*(4-i),0,FB*(i+1)/4,PZ0-.4+j*2.13+.01,PZ0-.4+(j+1)*2.13-.01,shade(C.TRAV[1],.07)); [QZ0+.2,QZ1-.2].forEach(z=>bb(S,PX-.1,PX+1.3,0,FB+.5,z-.35,z+.35,C.TRAV[0])); mesh(S); };
  const portico=(part='done',{glass=1}={})=>{ const F=face('x',QX1), raw=part==='frame', W=BAYZ.map(z=>[z,FB+.3]), A=[[15.6,FB+.6]], U=[8.6,11.8,15].map(x=>[x,FE+1.9]), o={glass:glass&&!raw,warm:.35,ny:6,...(raw?{tile:0,cols:C.RAW,ring:C.RAW}:{})}, top=raw?QT-3:QT; block(QX0,QX1,QZ0,QZ1,0,top,m.slab); steps(); C.archwins(F,W,1.6,9.4,o); C.wall(F,QZ0,QZ1,FB,top,raw?'buff':'trav',{holes:C.archholes(W,1.6,9.4),...(raw?{cols:C.RAW}:{})}); C.persepolis(F,QZ0,QZ1,6,FB,QH,{d:QD,r:QR,part:raw?'frame':'done',back:0,cols:PALE});
    const G=face('z',QZ1),hs=[...C.archholes(A,1.9,9.6),...C.archholes(U,1.7,2.9)]; C.archwins(G,A,1.9,9.6,o); C.archwins(G,U,1.7,2.9,{...o,ny:1}); [G,flip(face('z',QZ0))].forEach((E,i)=>{ const k={holes:i?[]:hs,...(raw?{cols:C.RAW}:{})},kd=raw?'buff':'trav'; C.wall(E,FX1,QX1,FB,FE,kd,k); C.wall(E,QX0,QX1,FE,top,kd,k); }); C.wall(flip(face('x',QX0)),QZ0,QZ1,FE,top,raw?'buff':'trav',raw?{cols:C.RAW}:{}); if(!raw&&glass){ C.frieze(G,QX0,QX1,QT-1.35,{h:1,d:.2}); C.frieze(F,QZ0,-1.6,QT-1.85,{h:1,d:.2}); C.frieze(F,10.6,QZ1,QT-1.85,{h:1,d:.2}); } };
  // turquoise dome on the block
  const cap=(part='done',share=.45)=>C.dome(DX,ZC,QT+.14,DR,{drum:DD,part,share});
  const fallen=(fn,p,r,k=.5)=>C.lay(fn,p,r).traverse(o=>{ const a=o.geometry&&o.geometry.attributes.color; if(a){ for(let i=0;i<a.array.length;i++) a.array[i]*=k; a.needsUpdate=true; } });
  // sand concrete shell of the hall with turquoise ribs, i0..i1 of 12 strips from the low edge
  const SN=12, sx=i=>HX1-(HX1-HX0)*i/SN, shell=(i0=0,i1=SN,{cols=SHELL,keep=1,k=1,drop=0}={})=>{ const L=[],nz=10,z0=HZ0-.6,e=(HZ1-HZ0+1.3)/nz; for(let i=i0;i<i1;i++){ let xa=sx(i),xb=sx(i+1),ya=hy(xa)*k,yb=hy(xb)*k; if(!i){ const t=(ya-yb)/(xa-xb); xa+=1.0; ya+=t; } if(i===SN-1) xb-=.5; const l=Math.hypot(xa-xb,ya-yb),an=Math.atan2(ya-yb,xa-xb); for(let j=0;j<nz;j++){ if(keep<1&&R()>keep) continue; for(let u=0;u<3;u++){ const g=GEO(l+.02,.3,e/3-.05); g.rotateZ(an+(drop?J(.12):0)); g.translate((xa+xb)/2,(ya+yb)/2+.18-(drop?R()*drop:0),z0+(j+(u+.5)/3)*e); L.push([g,shade(pick(cols),.12)]); } if(j&&!drop&&j%2===0){ const h=GEO(l+.04,.34,.42); h.rotateZ(an); h.translate((xa+xb)/2,(ya+yb)/2+.42,z0+j*e); L.push([h,shade(C.TURQ[j%3],.05)]); } } } mesh(L); };
  const ribs=(i0=0,i1=SN,{cols=C.BETON,n=6,k=1,w=.5}={})=>{ const L=[],q=()=>shade(pick(cols),.14); for(let j=0;j<n;j++){ const z=HZ0+.5+j*(HZ1-HZ0-1)/(n-1); for(let i=i0;i<i1;i++) C.beam(L,[sx(i),hy(sx(i))*k-.1,z],[sx(i+1),hy(sx(i+1))*k-.1,z],w,w,q()); if(i1===SN) bb(L,HX0+.05,HX0+.6,0,HH*k,z-w/2,z+w/2,q()); if(!i0) bb(L,HX1-.6,HX1-.05,0,HL*k,z-w/2,z+w/2,q()); } mesh(L); };
  const D=[1.2,3.6,0,3.3], hallwall=(glass=1)=>{ const F=face('z',HZ1), top=x=>hy(x)-.15, hs=[D]; HWIN.forEach(([x,t])=>{ const w=[[x,2.7]],h=t-3.9; C.archwins(F,w,2.3,h,{glass,ny:Math.round(h/1.5),warm:.2}); hs.push(...C.archholes(w,2.3,h)); }); C.wall(F,HX0,HX1,.02,1.6,'base',{holes:hs}); C.wall(F,HX0,HX1,1.6,HH,'buff',{top,holes:hs}); if(glass) C.doors(F,2.4,2.0,2.9,{}); else F.bx(D[0],D[1],.05,3.2,-.05,.05,m.black); C.wall(flip(face('x',HX0)),HZ0,HZ1,.02,HH-.1,'buff',{glaze:5}); C.wall(flip(face('z',HZ0)),HX0,HX1,.02,HH,'buff',{top}); };
  const hallcore=()=>{ const P=[]; for(let i=0;i<=SN;i++) P.push([sx(i),hy(sx(i))-.05]); H.extrude([[HX0,0],[HX1,0],...P],HZ1-HZ0,m.slab,(HZ0+HZ1)/2,H.root,0); };
  // classroom wing: pointed windows in brick at the foot, three floors of deep pointed bays over them
  const wingwall=(glass=1)=>{ [[face('z',WZ1),WX0,WX1,11],[face('x',WX1),WZ0,WZ1,3]].forEach(([F,a,b,n],k)=>{ const W=C.spread(a+.3,b-.3,n).map(s=>[s,1.3]),on=glass===1; C.archwins(F,W,1.6,2.8,{glass:on,warm:.2}); C.wall(F,a,b,.02,1,'base',{}); C.wall(F,a,b,1,1+WFL,'buff',{holes:C.archholes(W,1.6,2.8)}); C.eggcrate(F,a+.05,b-(k?.05:-.6),1+WFL,WE-1.2,{nx:n,ny:3,d:.7,cols:C.TRAV,glass:on,tile:on}); if(!on) F.bx(a+.1,b-.1,1.4+WFL,WE-1.8,-.05,.03,m.black); C.wall(F,a,b,WE-1.2,WE,'buff',{}); }); [[flip(face('z',WZ0)),WX0,WX1],[flip(face('x',WX0)),WZ0,WZ1]].forEach(([F,a,b])=>C.wall(F,a,b,.02,WE,'buff',{glaze:5})); };
  // drill tower: pale concrete on a stone foot, openings to the sun
  const HXT=[], HZT=TOP.map(y=>[12.8,14.8,y+.4,y+2.0]); TOP.forEach((y,k)=>OZ.forEach(([a,b],i)=>{ if((k+i)%2===0||k===4) HXT.push([a,b,y,y+2.4]); }));
  const shaft=(T=TE,{core=1,open=1}={})=>{ if(core) block(TX0,TX1,TZ0,TZ1,0,T,m.slab); const hx=HXT.filter(h=>h[3]<T), hz=HZT.filter(h=>h[3]<T); C.box(tow,.02,3.2,'base',{core:0,hz:[[11.3,13.1,0,2.8]]}); C.box(tow,3.2,T,'conc',{core:0,hx,hz}); const B=[],L=[]; hx.forEach(([a,b,c,d])=>{ F1.bb(B,a,b,c,d,-.5,.03,[14,14,16]); F1.bb(L,a-.2,b+.2,c-.2,c,0,.5,C.BETON[2]); F1.bb(L,a-.2,b+.2,d,d+.2,0,.6,C.BETON[2]); }); hz.forEach(([a,b,c,d])=>F2.bb(B,a,b,c,d,-.3,.03,[14,16,18])); if(B.length) mesh(B); if(L.length) mesh(L); if(open&&hz.length) C.windows(F2,hz.map(h=>[(h[0]+h[1])/2,(h[2]+h[3])/2]),1.9,1.55,{warm:.2,ny:1}); if(open) [7.6,18.8,30].forEach(y=>C.friezering(tow,y,{h:1,d:.2})); }, F1=face('x',TX1), F2=face('z',TZ1);
  const slabs=()=>{ block(FX0,FX1,FZ0,FZ1,0,.6,m.slab); block(QX1-3,PX,QZ0,QZ1,0,.6,m.slab); block(HX0,HX1,HZ0,HZ1,0,.4,m.slab); block(WX0,WX1,WZ0,WZ1,0,.6,m.slab); block(KX0,KX1,KZ0,KZ1,0,.4,m.slab); };
  return {C,flip,FX,FZ,wallrow,mid,portico,steps,cap,fallen,shell,ribs,hallwall,hallcore,wingwall,shaft,slabs,sx};
};

registerBuilding({ id:'ir-academy', name:'Iranian Military Academy', role:'Trains officers and elite infantry · 4 × 4 tiles', dist:114, ty:13, seed:79,

build(H){
  const K=kit(H), {C,flip,FX,FZ}=K, {THREE,add,m,cy,at,bg,bb,shade,face,unit,mesh,GEO,block,flag,YEL,c8,tufts}=H, L=[], Q=[];
  const lamp=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.95,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.88,LT); };

  // ---------- parade front: golden stone, three rows of windows on each side of the arches ----------
  { block(FX0,FX1,FZ0,FZ1,0,FE+.2,m.slab); K.wallrow(FX,FZ0,FZ1,[...SA,...SB2],{skip:[K.mid]}); K.wallrow(FZ,FX0,FX1,SZW); [[flip(face('x',FX0)),FZ0,FZ1],[flip(face('z',FZ0)),FX0,FX1]].forEach(([F,a,b])=>C.wall(F,a,b,.02,FE,'trav',{}));
    const y=C.seamroof(RF.front).top; C.evapcoolers(11.4,-7.6,y,{n:2,k:1.45}); C.evapcoolers(11.4,16.8,y,{n:2,k:1.45}); C.watertanks(7.4,-7.4,y,{n:2,k:1.3}); C.skydome(7.7,17,y,1.7,{cols:'brick'}); }

  // ---------- portico: five tall arches, name board, drum with the shallow cap, flag ----------
  { K.portico(); C.hsign(face('x',QX1+.12),ZC,QT-1.75,'دانشکده افسری',{size:1.42,pad:.4}); C.seamroof(RF.port); K.cap(); flag(QX1-1.1,QZ0+1.2,8.0,QT+.1,.85); const S=[]; BAYZ.forEach(z=>bb(S,QX1+.4,QX1+1.4,FB+QH-3.1,FB+QH-3,z-.4,z+.4,LT)); mesh(S,m.sign); }

  // ---------- lecture hall: white shell sweeping up from behind the front, ladder windows on the shaded face ----------
  { K.hallcore(); K.shell(); K.hallwall(); const F=face('z',HZ1), k=x=>(hy(x+.1)-hy(x-.1))/.2; C.teamline(F,HX0+.2,.8,1.95,{d:.3}); C.brow(F,.6,4.2,3.45,{d:1.4});
    { const S=[]; for(let i=0;i<8;i++) for(let j=0;j<2;j++){ const x=-6.6-j*1.2; S.push([at(GEO(1.05,.24,1.5),x,hy(x)+.5,HZ0+2.4+i*2.15,0,0,Math.atan(k(x))),shade([70,104,118],.35)]); } mesh(S,m.pane); }
    [[-14.4,4],[-14.4,14.4]].forEach(([x,z])=>{ bb(L,x-.9,x+.9,hy(x)-.6,hy(x)+1.3,z-.9,z+.9,C.COOL[0]); bb(L,x-1.1,x+1.1,hy(x)+1.3,hy(x)+1.5,z-1.1,z+1.1,C.TURQ[1]); }); [-9.7,-14.7].forEach(x=>lamp(F,x,4.8));
    for(let i=0;i<12;i++){ const a=K.sx(i),b=K.sx(i+1); F.bar(L,[a+(i?0:.9),hy(a)-(i?.12:.55)],[b,hy(b)-.12],i%2?.42:.42,.5,shade(C.CREAM[i%3],.05)); } }

  // ---------- glazed link between hall and wing ----------
  { block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); const y=C.seamroof(RF.link).top,S=[],M=[]; for(let i=0;i<8;i++) for(let j=0;j<4;j++) bb(S,-14+i*1.6+.06,-14+(i+1)*1.6-.06,y,y+.5,-10.4+j*1.9+.06,-10.4+(j+1)*1.9-.06,shade([80,116,128],.35)); mesh(S,m.pane); bb(M,-14.2,-1,y,y+.3,-10.6,-2.6,C.WHITEB[1]); mesh(M); C.wall(face('x',KX1),KZ0,KZ1,.02,KE,'buff',{}); }

  // ---------- classroom wing: white, four floors of ribbon windows under slats, two long rows of water heaters ----------
  { block(WX0,WX1,WZ0,WZ1,0,WE,m.slab); K.wingwall(); const y=C.seamroof(RF.wing).top; C.evapcoolers(4.4,-15.0,y,{n:3,ax:'x',k:1.45}); C.evapcoolers(-6.4,-15.0,y,{n:3,ax:'x',k:1.45}); C.evapcoolers(-16.4,-15.0,y,{n:2,ax:'x',k:1.45}); C.watertanks(-.6,-18.8,y,{n:3,ax:'x',k:1.3}); C.evapcoolers(-12,-18.8,y,{n:3,ax:'x',k:1.45}); C.downpipe(face('z',WZ1),[WX0+.25],.1,WE-.8); }

  // ---------- drill tower: concrete shaft, openings and balconies to the sun, davits and ropes, flat sun roof ----------
  { const F1=face('x',TX1), F2=face('z',TZ1); K.shaft();
    [TOP[1],TOP[3]].forEach(y=>{ const d1=1.6; for(let i=0;i<5;i++) F1.bb(L,TZ0+.4+i*1.16+.03,TZ0+.4+(i+1)*1.16-.03,y-.2,y,0,d1,shade(C.BETON[2],.08)); F1.bb(L,TZ0+.3,TZ1-.3,y-.45,y-.2,0,d1,C.BETON[3]); [TZ0+.4,TZ1-.4].forEach(z=>L.push([bg([TX1,y-1.6,z],[TX1+d1-.1,y-.3,z],.08,.08,4),DK])); [.55,1.1].forEach(h=>{ F1.bb(L,TZ0+.4,TZ1-.4,y+h-.05,y+h+.05,d1-.1,d1,YEL); [TZ0+.4,TZ1-.4].forEach(z=>F1.bb(L,z-.05,z+.05,y+h-.05,y+h+.05,0,d1,YEL)); }); for(let i=0;i<=4;i++) F1.bb(L,TZ0+.4+i*1.45-.05,TZ0+.4+i*1.45+.05,y,y+1.1,d1-.1,d1,YEL); });
    const y=C.seamroof({...RF.tow}).top, cx=(TX0+TX1)/2, cz=(TZ0+TZ1)/2; [[TX0+.35,TZ0+.35],[TX1-.35,TZ0+.35],[TX0+.35,TZ1-.35],[TX1-.35,TZ1-.35]].forEach(([x,z])=>bb(L,x-.26,x+.26,TE,TC,z-.26,z+.26,shade(C.WHITEB[1],.05))); C.solid(tow,TC-.45,TC-.2,m.white,.45); const yt=C.seamroof({...RF.can,band:0}).top; C.evapcoolers(cx+1,cz,yt,{n:2,k:1.2}); C.aerials(cx-2.4,cz-1.6,yt,{n:2,h:5,ax:'x',step:1.2});
    [-19.6,-16.0].forEach(z=>{ L.push([bg([TX1-.6,y+1.4,z],[TX1+2.0,y+1.4,z],.12,.12,6),YEL],[bg([TX1-.2,y,z],[TX1+1.4,y+1.4,z],.08,.08,4),YEL]); c8(L,TX1+1.9,y+.9,z,.16,.5,DK); L.push([bg([TX1+1.9,y+1.0,z],[TX1+1.9,.15,z+.25],.045,.045,3),[40,38,36]]); }); L.push([bg([TX1+1.9,TOP[3]+1.2,-17.8],[TX1+1.9,.15,-17.5],.045,.045,3),[40,38,36]]);
    L.push([bg([cx,yt-.2,cz],[cx,yt+5.2,cz],.1,.06,6),[196,204,208]]); add(new THREE.SphereGeometry(.22,8,6),m.lamp,cx,yt+5.3,cz); for(let i=0;i<3;i++) bb(L,TX1+.6,TX1+3.0,0,.45,TZ0+.5+i*1.95,TZ0+2.35+i*1.95,shade([150,138,96],.12)); C.doors(F2,12.2,1.4,2.6,{n:1}); C.brow(F2,11.0,13.4,2.9,{d:1.2,cols:C.BETON}); lamp(F2,15,3.6); }

  // ---------- finish: downpipes, lamps, the gun on its plinth ----------
  { C.downpipe(FX,[FZ0+.3,FZ1-.3],.1,FE-.4,{d:.35}); [-5.65,14.85].forEach(z=>lamp(FX,z,FB+FL-.7)); lamp(FZ,8.3,FB+FL-.7);
    const gx=17.4,gz=16.6,y0=1.0; for(let i=0;i<4;i++) bb(L,gx-2.6+i*1.3+.01,gx-1.3+i*1.3-.01,0,y0-.15,gz-1.7,gz+1.7,shade(C.TURQ[i%3],.1)); bb(L,gx-2.75,gx+2.75,y0-.15,y0,gz-1.85,gz+1.85,C.JERP[0]); [-1,1].forEach(o=>{ L.push([at(cy(.62,.62,.22,14),gx+.3,y0+.62,gz+o*1.05,PI/2),[40,40,38]],[at(cy(.3,.3,.3,10),gx+.3,y0+.62,gz+o*1.05,PI/2),OD],[bg([gx+.2,y0+.55,gz+o*.35],[gx-2.3,y0+.1,gz+o*1.1],.12,.12,4),OD]); }); bb(L,gx-.2,gx+.9,y0+.6,y0+1.2,gz-.6,gz+.6,OD); bb(L,gx+.7,gx+.8,y0+.6,y0+1.9,gz-1.0,gz+1.0,OD); L.push([bg([gx,y0+1.15,gz],[gx+2.4,y0+1.85,gz],.16,.13,10),OD],[bg([gx+2.3,y0+1.82,gz],[gx+2.6,y0+1.9,gz],.2,.2,10),[116,108,82]]); }
  mesh(L); mesh(Q,m.sign); tufts([[-20.8,21],[18.6,-12.6],[16.6,20.4],[4.8,20.8]]);
},

// 1: slabs, first courses of golden stone, concrete columns, the tower's first lift under its yellow form, stone and bars on site
build1(H){
  const K=kit(H), {C,FX,FZ}=K, {m,block,face,siteboard,mesh,bb,shade,pick}=H; K.slabs();
  C.cframe({x0:FX0+.4,x1:FX1-.4,z0:FZ0+.4,z1:FZ1-.4},[FE],{y0:.6,nx:2,nz:8,upto:.2}); C.cframe({x0:WX0+.4,x1:WX1-.4,z0:WZ0+.4,z1:WZ1-.4},[WE],{y0:.6,nx:7,nz:2,upto:.16});
  [[FX,FZ0,FZ1,1.9],[FZ,FX0,FX1,2.6],[face('x',PX),QZ0,QZ1,.75]].forEach(([F,a,b,h],i)=>C.wall(F,a,b,.02,h,'base',{})); block(FX1-.6,FX1-.02,FZ0+.05,FZ1-.05,.5,1.85,m.slab); block(FX0+.05,FX1-.05,FZ1-.6,FZ1-.02,.5,2.55,m.slab); C.wall(face('z',HZ1),HX0,HX1,.02,.9,'base',{}); block(HX0+.05,HX1-.05,HZ1-.5,HZ1-.02,.3,.85,m.slab);
  K.shaft(4.4,{open:0}); const L=[]; bb(L,TX0-.25,TX1+.25,4.4,5.5,TZ0-.25,TZ1+.25,[222,160,38]); for(let i=0;i<6;i++) [TZ0+.4,TZ1-.4].forEach(z=>bb(L,TX0+.4+i*1.1,TX0+.48+i*1.1,5.5,6.3,z-.04,z+.04,C.REBAR));
  for(let i=0;i<4;i++) for(let k=0;k<3;k++) for(let j=0;j<2;j++) bb(L,-2+i*1.6,-.6+i*1.6,.4+k*.62,.96+k*.62,5+j*1.4,6.25+j*1.4,shade(pick(i===3?C.TURQ:C.TRAV),.14)); for(let k=0;k<3;k++) for(let i=0;i<9;i++) bb(L,-15,-6,.42+k*.2,.52+k*.2,10+i*.28,10.1+i*.28,shade(C.REBAR,.3)); mesh(L); siteboard(18.6,15,0);
},

// 2: concrete skeleton of front and wing, stone climbing round empty arches, piers of the portico rising, bare ribs of the shell, the tower under its form
build2(H){
  const K=kit(H), {C,flip,FX,FZ}=K, {m,face,block,siteboard,scaffold,mesh,bb,shade,pick}=H, inn=(o,g=.3)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g}); K.slabs();
  C.cframe(inn(front),[FB+FL,FB+2*FL],{y0:.6,nx:2,nz:8}); C.cframe(inn(front),[FE-.2],{y0:FB+2*FL,nx:2,nz:8,slabs:0,props:0}); C.roofframe({...RF.front,part:.3,merlons:0}); C.cframe(inn(wing),[1,2,3].map(f=>1+f*WFL),{y0:.6,nx:7,nz:2}); C.cframe(inn(wing),[WE-.3],{y0:1+3*WFL,nx:7,nz:2,slabs:0,props:0}); C.roofframe({...RF.wing,part:.35,merlons:0,frieze:0});
  block(FX1-.6,FX1-.02,FZ0+.05,QZ0-.05,.5,FB+FL-.2,m.slab); block(FX1-.6,FX1-.02,QZ1+.05,FZ1-.05,.5,FB+FL-.2,m.slab); block(FX0+.05,FX1-.05,FZ1-.6,FZ1-.02,.5,FB+FL-.2,m.slab); K.wallrow(FX,FZ0,FZ1,[...SA,...SB2],{skip:[K.mid],glass:0,raw:1,top:FB+FL}); K.wallrow(FZ,FX0,FX1,SZW,{glass:0,raw:1,top:FB+FL});
  K.portico('frame'); C.roofframe({...RF.port,y:QT-3,part:.6}); 
  K.ribs(); { const L=[]; for(let i=0;i<=12;i+=3) bb(L,K.sx(i)-.2,K.sx(i)+.2,hy(K.sx(i))-.45,hy(K.sx(i))+.05,HZ0+.3,HZ1-.3,shade(pick(C.BETON),.1)); mesh(L); C.wall(face('z',HZ1),HX0,HX1,.02,2.0,'buff',{cols:C.RAW}); block(HX0+.05,HX1-.05,HZ1-.5,HZ1-.02,.3,1.95,m.slab); C.wall(face('z',WZ1),WX0,WX1,.02,3,'buff',{cols:C.RAW}); block(WX0+.05,WX1-.05,WZ1-.6,WZ1-.02,.3,2.9,m.slab); }
  { const T=TE*.62; K.shaft(T,{open:0}); const L=[]; bb(L,TX0-.4,TX1+.4,T,T+2.6,TZ0-.4,TZ1+.4,[222,160,38]); for(let i=0;i<6;i++){ bb(L,TX1+.4,TX1+.6,T+.05,T+2.55,TZ0-.5+i*1.1+.04,TZ0-.5+(i+1)*1.1-.04,shade([180,148,100],.2)); bb(L,TX0-.5+i*1.25+.04,TX0-.5+(i+1)*1.25-.04,T+.05,T+2.55,TZ1+.4,TZ1+.6,shade([180,148,100],.2)); } bb(L,TX0-1.0,TX1+1.0,T-.3,T,TZ0-.5,TZ1+1.0,[150,154,156]); for(let i=0;i<6;i++) bb(L,TX0-1.0+i*1.7,TX0-.9+i*1.7,T,T+1.1,TZ1+.9,TZ1+1.0,[224,170,40]); mesh(L); }
  scaffold(FX,FZ0+.2,QZ0-.3,FE-1.5,.6); siteboard(18.6,15,0);
},

// 3: stone front with empty arches, portico built but its board and glass missing, the drum still ribs, half of the shell cast, wing glazed without slats, tower topped out
build3(H){
  const K=kit(H), {C,flip,FX,FZ}=K, {m,face,block,siteboard,scaffold,mesh,bb,shade,pick}=H;
  block(FX0,FX1,FZ0,FZ1,0,FE+.2,m.slab); K.wallrow(FX,FZ0,FZ1,[...SA,...SB2],{skip:[K.mid],glass:0}); K.wallrow(FZ,FX0,FX1,SZW,{glass:0}); [[flip(face('x',FX0)),FZ0,FZ1],[flip(face('z',FZ0)),FX0,FX1]].forEach(([F,a,b])=>C.wall(F,a,b,.02,FE,'trav',{})); C.seamroof({...RF.front,merlons:0});
  K.portico('done',{glass:0}); C.seamroof({...RF.port,band:0}); K.cap('frame',.5); scaffold(face('x',QX1+QD),ZC+.8,QZ1,QT-1,.3);
  K.hallcore(); K.hallwall(0); K.shell(0,6); K.ribs(6,12); block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); C.seamroof(RF.link); C.wall(face('x',KX1),KZ0,KZ1,.02,KE,'buff',{});
  block(WX0,WX1,WZ0,WZ1,0,WE,m.slab); K.wingwall(2); C.seamroof({...RF.wing,merlons:0}); K.shaft(TE,{open:0}); C.seamroof({...RF.tow,band:0}); { const L=[]; [[TX0+.35,TZ0+.35],[TX1-.35,TZ0+.35],[TX0+.35,TZ1-.35],[TX1-.35,TZ1-.35]].forEach(([x,z])=>{ bb(L,x-.26,x+.26,TE,TC,z-.26,z+.26,shade(C.BETON[0],.08)); bb(L,x-.04,x+.04,TC,TC+.9,z-.04,z+.04,C.REBAR); }); mesh(L); }
  siteboard(18.6,15,0);
},

// hit hard: stone front torn with its arches still standing, three piers and two arches of the portico left, the cap of the drum on the steps, shell burst over bare ribs, tower split with its top fallen
destroyed1(H){
  const K=kit(H), {C,flip,FX,FZ}=K, {m,face,block,broken,rubble,scorch,trim,mesh,bb,bg,shade,pick}=H, BS=C.soot(C.JER), BB=C.soot(C.BETON), BW=C.soot(C.TRAV), HP={cols:C.HEAP};
  scorch(WX0,PX,WZ0,FZ1); K.slabs(); block(QX1-3,PX,QZ0,QZ1,0,FB,m.slab);
  const hf=s=>s<0?13.2-Math.abs(s+7)*.45:12.2-Math.abs(s-16)*.5, hz=s=>11-Math.abs(s-9)*.5;
  const torn=(F,a,b,S,h)=>{ const A=S.map(s=>[s,FB+.5]),B=S.filter(s=>h(s)>FB+FL+4.6).map(s=>[s,FB+FL+.7]),o={glass:0,burnt:1}; C.archwins(F,A,1.95,3.4,o); if(B.length) C.archwins(F,B,1.75,3.1,o); C.brokenwall(F,a,b,h,{kind:'trav',cols:C.soot(C.TRAV),t:.6,holes:[...C.archholes(A,1.95,3.4),...C.archholes(B,1.75,3.1)]}); };
  torn(FX,FZ0,QZ0,SA,hf); torn(FX,QZ1,FZ1,SB2,hf); torn(FZ,FX0,FX1,SZW,hz); C.brokenwall(face('x',FX0+.6),FZ0,FZ1,s=>s>0&&s<9?9:13.6,{kind:'trav',t:.6}); C.brokenwall(face('z',FZ0+.6),FX0,FX1,s=>12,{kind:'trav',t:.6}); C.cframe({x0:FX0+.8,x1:FX1-.9,z0:FZ0+.8,z1:FZ1-.8},[FB+FL,FB+2*FL,12.4],{y0:.5,nx:1,nz:7,slabs:0,props:0}); C.brokenroof({...RF.front,merlons:0,y:FE-2,keep:.45,drop:7});
  // portico: half of the porch stands with its bulls, stumps of the other columns, the dome burst and slid down on the steps
  { K.steps(); block(QX0+.4,QX1-.5,QZ0+.4,QZ1-.4,0,12,m.dark); const W=BAYZ.slice(0,3).map(z=>[z,FB+.3]); C.archwins(face('x',QX1),W,1.6,9.4,{glass:0,burnt:1}); C.brokenwall(face('x',QX1),QZ0,QZ1,s=>s<5?16.6-Math.abs(s)*.3:11-(s-5)*.7,{kind:'trav',holes:C.archholes(W,1.6,9.4),t:.5}); C.brokenwall(face('z',QZ1),QX0,QX1,s=>9.6-Math.abs(s-9)*.4,{kind:'trav',t:.5}); C.persepolis(face('x',QX1),QZ0,QZ1,6,FB,QH,{d:QD,r:QR,part:'broken',back:0});
    K.fallen(()=>C.dome(0,0,0,DR,{drum:.6,part:'broken',core:0}),[15.2,4.6,8.8],[.75,.3,.12],.85); C.solid({x0:12.2,x1:17,z0:5.4,z1:11.4},.6,4.4,m.dark); C.sherds(13,20,3,13,60,{h:.7,k:1.4}); }
  C.teamline(face('x',FX1),FZ0+.6,-6.4,10.4,{d:.4});
  // hall: torn brick walls, ribs standing over the rows of seats, panels of the shell left on the high side
  C.brokenwall(face('z',HZ1),HX0,HX1,s=>Math.min(hy(s)-1.4,7.6+Math.sin(s*.6)*2.4),{holes:HWIN.map(([x])=>[x-1.1,x+1.1,2.7,6.2])}); C.brokenwall(face('x',HX0+.6),HZ0,HZ1,s=>13-Math.abs(s-10)*.4,{}); C.brokenwall(face('z',HZ0+.6),HX0,HX1,s=>hy(s)*.74,{}); K.ribs(2,12,{cols:[[88,82,74],[72,66,60]],n:5,k:.84}); K.shell(5,12,{cols:C.soot(C.CONCS),keep:.34,k:.84,drop:.4}); { const L=[]; for(let r=0;r<6;r++) for(let j=0;j<6;j++) bb(L,HX1-4-r*2.2,HX1-2.6-r*2.2,0,.4+r*.45,HZ0+2+j*2.9,HZ0+4.7+j*2.9,shade([90,86,80],.25)); mesh(L); }
  // wing and link
  { const F=face('z',WZ1),W=C.spread(WX0+.3,WX1-.3,11).map(s=>[s,1.3]); C.archwins(F,W,1.6,2.8,{glass:0,burnt:1}); C.brokenwall(F,WX0,WX1,s=>4.8,{holes:C.archholes(W,1.6,2.8),t:.4,rough:.2}); C.eggcrate(F,WX0+.05,WX1,1+WFL,WE-3.6,{nx:11,ny:2,d:.7,cols:BW,glass:0,gone:.3}); C.brokenwall(face('x',WX1),WZ0,WZ1,s=>11,{}); C.brokenwall(face('z',WZ0+.6),WX0,WX1,s=>13.6,{}); C.brokenwall(face('x',WX0+.6),WZ0,WZ1,s=>12.6,{}); C.brokenwall(face('x',KX1),KZ0,KZ1,s=>4,{}); C.cframe({x0:WX0+.6,x1:WX1-.6,z0:WZ0+.6,z1:WZ1-.6},[1+WFL,1+2*WFL,12.2],{y0:.5,nx:7,nz:2,slabs:0,props:0}); C.brokenroof({...RF.wing,merlons:0,frieze:0,y:WE-2.6,keep:.45,drop:8}); C.evapcoolers(-6,-15.4,WE-2.4,{n:3,ax:'x',k:1.45,burnt:1}); }
  // tower: shaft broken off at mid height, the top section and its sun roof along the back of the wing
  { const T=TE*.56, o={kind:'conc',t:.5}; C.brokenwall(face('x',TX1),TZ0,TZ1,s=>T-Math.abs(s+17.8)*.8,{...o,holes:[[-20.1,-18.3,3.8,6.2],[-17.4,-15.6,9.4,11.8],[-20.1,-18.3,15,17.4]]}); C.brokenwall(face('z',TZ1),TX0,TX1,s=>T-2-Math.abs(s-14)*.6,{...o,holes:[[12.8,14.8,4.2,5.8],[12.8,14.8,9.8,11.4]]}); broken(flip(face('x',TX0)),TZ0,TZ1,s=>T-1,{cols:BB}); broken(flip(face('z',TZ0)),TX0,TX1,s=>T-3,{cols:BB}); block(TX0+.5,TX1-.5,TZ0+.5,TZ1-.5,0,T-4,m.rub);
    const L=[]; bb(L,-6,8.6,0,5.6,-20.6,-15.8,[118,114,108]); mesh(L); C.flatbroken({x0:-9.4,x1:-3,z0:-20.6,z1:-14.6,y:WE-.6,over:.4,keep:.9,p:.4,drop:2}); }
  rubble(FX0+.5,FX1-.5,FZ0+.5,FZ1-.5,3.6,170,{ember:.1,...HP}); rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,3.2,200,{ember:.1,...HP}); rubble(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,3.4,170,{ember:.1,...HP}); rubble(KX0+.5,KX1-.5,KZ0+.5,KZ1-.5,2.4,80,HP);
},

// low heap of golden stone and white panels; the stump of the tower, two piers on the steps and the cap of the drum remain
destroyed2(H){
  const K=kit(H), {C,flip,FX,FZ}=K, {m,face,block,broken,rubble,scorch,mesh,bb,at,GEO,shade,pick,R,J}=H, BS=C.soot(C.JER), BB=C.soot(C.BETON), HG={cols:C.HEAP}, HW=HG, BW=C.soot(C.TRAV);
  scorch(WX0,PX,WZ0,FZ1); [[FX0,FX1,FZ0,FZ1],[HX0,HX1,HZ0,HZ1],[WX0,WX1,WZ0,WZ1],[KX0,KX1,KZ0,KZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,.2,m.rub)); block(FX1,PX,QZ0,QZ1,0,FB,m.dark); C.wall(face('x',PX),QZ0,QZ1,.02,FB,'base',{k:.7,cols:C.soot(C.BASE)});
  broken(flip(face('x',WX0)),WZ0,HZ1,s=>2.2,{cols:BB}); broken(flip(face('z',WZ0)),WX0,WX1,s=>2.4,{cols:BB}); C.brokenwall(FX,FZ0,FZ1,s=>s>QZ0&&s<QZ1?.6:2.2,{kind:'trav'}); C.brokenwall(FZ,FX0,FX1,s=>2.4,{kind:'trav'}); C.brokenwall(face('z',HZ1),HX0,HX1,s=>1.6+Math.sin(s*.7),{});
  rubble(FX0+.3,FX1-.3,FZ0+.3,FZ1-.3,3.4,360,HG); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,3.2,440,HW); rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,3.4,320,HW); rubble(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,2.2,160,HG);
  const L=[]; for(let i=0;i<26;i++) L.push([at(GEO(1.8+R(),.28,1.9+R()),HX0+3+R()*18,1.2+R()*1.8,HZ0+2.5+R()*16,J(.6),R()*3,J(.6)),shade(pick(BW),.16)]); mesh(L); [[BAYZ[0]-1.3,5],[BAYZ[0]+1.4,3.4],[BAYZ[3]+1.3,2]].forEach(([z,h])=>C.shell(C.cylmap(QX1+1,z,.6),0,2*Math.PI*.6,FB,FB+h,{closed:1,len:.6,h:.9,cols:BW}));
  block(TX0,TX1,TZ0,TZ1,0,.4,m.rub); rubble(TX0+.2,TX1-.2,TZ0+.2,TZ1-.2,4.6,70,HW); C.brokenwall(face('x',TX1),TZ0,TZ1,s=>6.4-Math.abs(s+17.8)*.6,{kind:'conc',t:.5}); C.brokenwall(face('z',TZ1),TX0,TX1,s=>5.2-Math.abs(s-14)*.4,{kind:'conc',t:.5}); broken(flip(face('x',TX0)),TZ0,TZ1,s=>6.0,{t:.5,cols:BB}); broken(flip(face('z',TZ0)),TX0,TX1,s=>6.6,{t:.5,cols:BB});
  K.fallen(()=>C.dome(0,0,0,DR-.3,{h:5.6,drum:0,part:'broken',core:0}),[14.6,2.2,7.6],[.42,.3,-.4],.85); C.sherds(8,20,0,14,80,{h:1.8,k:1.5});
}});
function R1(a,b){ const s=Math.sin(a*12.9+b*78.2)*43758.5; return s-Math.floor(s); }
}
