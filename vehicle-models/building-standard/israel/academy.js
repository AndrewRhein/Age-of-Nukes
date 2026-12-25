// Israeli military academy (il-academy), 4 × 4 tiles: the same plan as `academy`. Kept: the formal parade front with a tall six-pillared
// portico and steps to the sun, the lecture hall whose curved roof sweeps up behind it, the glazed link, the long classroom wing with ribbon
// windows, the tall drill tower with its openings, balconies, davits and ropes, the flag over the entrance and the gun on its plinth.
// Israeli: rough golden Jerusalem stone with three rows of arched windows, the portico as five tall arches under the board אקדמיה (academy), a wide
// glazed drum with a very shallow white concrete cap, the hall in white render with ladder windows under a shell of cast white panels, a
// white classroom wing with lying sun-shade slats, flat pale roofs with rows of solar water heaters.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI, FX0=5, FX1=14, FZ0=-12, FZ1=21, FL=4.6, FB=1.2, FE=FB+3*FL;   // parade front block: 3 tall floors on a stone plinth
const PZ0=-1.5, PZ1=10.5, PX=19.4, ZC=(PZ0+PZ1)/2;                               // portico: span on the facade, front line, centre line
const QX0=6.6, QX1=17.0, QD=2.1, QZ0=PZ0-1.3, QZ1=PZ1+1.3, QT=19.6, QA=12.6, QN=5;   // portico block: back, wall behind the arches, their depth, width, top, height of the arches, how many
const DX=11.4, DR=4.1, DB=1.75, DH=1.5;                                           // drum on it: centre x, radius, height of the glass, height of the cap
const HX0=-20.5, HX1=4.6, HZ0=-1, HZ1=20.5, HL=8, HH=16.5;                       // lecture hall: curved roof from HL at +X up to HH at the back
const hy=x=>HL+(HH-HL)*Math.sin(Math.min(1,Math.max(0,(HX1-x)/(HX1-HX0)))*PI/2);
const WX0=-21, WX1=9.4, WZ0=-21, WZ1=-12.6, WFL=3.8, WE=1.0+4*WFL;               // classroom wing: 4 floors
const KX0=-20.5, KX1=4.6, KZ0=-12.6, KZ1=-1, KE=8.4;                             // glazed link between hall and wing
const TX0=10.6, TX1=17.2, TZ0=-21, TZ1=-14.6, TE=33.5, TC=TE+3.5;                 // drill tower shaft, its canopy
const TOP=[3.8,9.4,15,20.6,26.2], OZ=[[-20.1,-18.3],[-17.4,-15.6]];               // drill opening levels on the tower (bottom), their places
const SA=[-10.3,-7.2,-4.1], SB2=[13.3,16.4,19.5], SZW=[6.9,9.7,12.4];             // window columns: lit face left and right of the portico, shaded face
const HWIN=[[-17.2,14.2],[-12.2,13.3],[-7.2,11.4],[-2.3,8.8]];                   // hall windows: centre x, head
const front={x0:FX0,x1:FX1,z0:FZ0,z1:FZ1}, port={x0:QX0,x1:QX1+QD,z0:QZ0,z1:QZ1}, wing={x0:WX0,x1:WX1,z0:WZ0,z1:WZ1}, tow={x0:TX0,x1:TX1,z0:TZ0,z1:TZ1}, link={x0:KX0,x1:KX1,z0:KZ0,z1:KZ1};
const RF={ front:{kind:'flat',...front,y:FE+.2,over:.5,p:1.05,ax:'z'}, port:{kind:'flat',...port,y:QT,over:.4,p:.8,ax:'z'}, wing:{kind:'flat',...wing,y:WE,over:.5,p:.9}, tow:{kind:'flat',...tow,y:TE,over:.3,p:1.0}, link:{kind:'flat',...link,y:KE,over:.1,p:.6,band:0}, can:{kind:'flat',...tow,y:TC,over:.75,p:.4,bh:.26,t:1.7} };
const SHELL=[[164,161,150],[153,150,139],[173,170,160],[144,141,131]];   // cast concrete panels of the shell
const DK=[52,60,66], LT=[255,226,160], OD=[150,142,112];

const kit=H=>{
  const C=IL(H), {flip}=C, {m,bb,bg,at,cy,GEO,shade,pick,face,mesh,block,R,J,YEL}=H, FX=face('x',FX1), FZ=face('z',FZ1);
  // one stone front: tall arches below, arched windows above, square ones on top. S = window places; glass 0 = openings only
  const wallrow=(F,a,b,S,{skip=[],glass=1,top=FE}={})=>{ const A=S.map(s=>[s,FB+.5]), B=S.map(s=>[s,FB+FL+.95]), D=S.map(s=>[s,FB+2*FL+2.35]), hs=[...skip]; C.archwins(F,A,1.8,3.3,{glass,warm:.2,ny:2}); hs.push(...C.archholes(A,1.8,3.3)); if(top>FB+2*FL-.2){ C.archwins(F,B,1.6,2.9,{glass,warm:.16,ny:2,rw:.34}); hs.push(...C.archholes(B,1.6,2.9)); } if(top>FE-1){ if(glass) C.windows(F,D,1.5,2.1,{style:'stone',warm:.14}); else D.forEach(([s,y])=>F.bx(s-.75,s+.75,y-1.05,y+1.05,-.05,.05,m.black)); hs.push(...C.holes(D,1.5,2.1)); }
    C.wall(F,a,b,.02,FB,'base',{k:.8,holes:skip}); C.wall(F,a,b,FB,top,'stone',{k:1.1,holes:hs}); [FB+FL,FB+2*FL].filter(y=>y<top).forEach(y=>[[a,skip.length?skip[0][0]:b],...(skip.length?[[skip[0][1],b]]:[])].forEach(([p,q])=>C.stringcourse(F,p,q,y+.1,{h:.36,d:.42}))); };
  const mid=[QZ0-.05,QZ1+.05,0,FE+2];
  // portico: five tall arches on six piers, stone block behind them, steps
  const portico=(done=1,h=QT-FB)=>{ const F=face('x',QX1), cols=done===2?C.soot(C.JER):C.JER; block(QX0,QX1,QZ0,QZ1,0,FB+h,m.slab); block(QX1,PX+.1,QZ0-.1,QZ1+.1,0,FB,m.slab); C.arcade(F,QZ0,QZ1,QN,FB,h,{d:QD,pier:.92,ah:QA,back:done===1?'glass':'dark',warm:.45}); C.wall(face('x',PX+.1),QZ0-.1,QZ1+.1,.02,FB,'base',{k:.6}); const sh=sidewin(done); [face('z',QZ1),flip(face('z',QZ0))].forEach((G,i)=>{ const holes=i?[]:sh; C.wall(G,FX1,QX1+QD,.02,FE,'stone',{k:1.1,holes}); C.wall(G,QX0,QX1+QD,FE,FB+h,'stone',{k:1.1,holes}); }); C.wall(flip(face('x',QX0)),QZ0,QZ1,FE,FB+h,'stone',{k:1.1});
    const S=[]; for(let i=0;i<4;i++) for(let j=0;j<6;j++) bb(S,PX+.1,PX+.1+.3*(4-i),0,FB*(i+1)/4,PZ0-.4+j*2.13+.01,PZ0-.4+(j+1)*2.13-.01,shade(C.JERP[1],.07)); [QZ0+.2,QZ1-.2].forEach(z=>bb(S,PX-.1,PX+1.3,0,FB+.5,z-.35,z+.35,C.JERP[0])); mesh(S); if(done===1){ const L=[]; [-1,1].forEach(o=>F.bb(L,ZC+o*.55-.5,ZC+o*.55+.5,FB+.05,FB+2.9,.08,.34,C.GREENDK)); F.bb(L,ZC-1.2,ZC+1.2,FB+2.9,FB+3.2,.05,.45,C.WHT); mesh(L); } };
  // side of the portico: a tall arch below, small arches above the roof of the front
  const sidewin=(glass=1)=>{ const G=face('z',QZ1),A=[[16.6,FB+.6]],B=[8.6,11.4,14.2,17.0].map(x=>[x,FE+1.7]); C.archwins(G,A,1.9,10.4,{glass,warm:.25,ny:6}); C.archwins(G,B,1.3,2.1,{glass,warm:.3,ny:1,rw:.3}); return [...C.archholes(A,1.9,10.4),...C.archholes(B,1.3,2.1)]; };
  // wide glazed drum with its shallow cap
  const cap=(part='done',y=QT+.14)=>{ const o={x0:DX-DR,x1:DX+DR,z0:ZC-DR,z1:ZC+DR,r:DR-.01}; if(part==='done'){ C.solid(o,y,y+DB,m.black,-.1); C.ring(o,y+.2,{h:.45,d:.3,q:C.WHITEB[1]}); C.glassband(o,y+.45,y+DB,{rows:1,w:1.0,core:0,warm:.3,post:2}); C.ring(o,y+DB+.14,{h:.32,d:.75,q:C.WHITEB[2]}); plates(DX,y+DB+.3,ZC,DR+.05); return; }
    if(part==='frame'){ const L=[]; for(let i=0;i<12;i++){ const a=i/12*2*PI; bb(L,DX+Math.cos(a)*(DR-.2)-.16,DX+Math.cos(a)*(DR-.2)+.16,y-.2,y+DB+.1,ZC+Math.sin(a)*(DR-.2)-.16,ZC+Math.sin(a)*(DR-.2)+.16,shade(pick(C.BETON),.1)); } mesh(L); C.ring(o,y+DB+.14,{h:.32,d:.3,q:C.BETON[2]}); C.dome(DX,ZC,y+DB+.28,DR-.1,{h:DH,drum:0,n:18,part:'frame'}); } };
  // shallow cap from small plates, no gaps to a dark core
  const plates=(x,y,z,r,{keep=1,cols=C.WHITEB,h=DH}={})=>{ const L=[],n=18,rows=5; if(keep===1) H.add(new H.THREE.SphereGeometry(1,24,8,0,2*PI,0,PI/2).scale(r-.12,h-.12,r-.12).translate(x,y,z),m.slab); for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ if(R()>keep) continue; const t0=j/rows*PI/2*.96,t1=(j+1)/rows*PI/2*.96,tm=(t0+t1)/2,a=(i+(j%2)/2)/n*2*PI,ra=r*Math.cos(t0),rb=r*Math.cos(t1),ya=h*Math.sin(t0),yb=h*Math.sin(t1),l=Math.hypot(ra-rb,yb-ya),g=GEO(l+.04,.14,2*PI*r*Math.cos(tm)/n-.05); g.rotateZ(-Math.atan2(yb-ya,ra-rb)); g.translate((ra+rb)/2,(ya+yb)/2,0); g.rotateY(-a); g.translate(x,y,z); L.push([g,shade(pick(cols),.1)]); } L.push([at(cy(r*.16,r*.2,.35,12),x,y+h,z),C.STEELB[0]]); mesh(L); };
  // shell of the hall in cast white panels, i0..i1 of 12 strips from the low edge
  const SN=12, sx=i=>HX1-(HX1-HX0)*i/SN, shell=(i0=0,i1=SN,{cols=SHELL,keep=1,k=1,drop=0}={})=>{ const L=[],nz=10,z0=HZ0-.6,e=(HZ1-HZ0+1.3)/nz; for(let i=i0;i<i1;i++){ let xa=sx(i),xb=sx(i+1),ya=hy(xa)*k,yb=hy(xb)*k; if(!i){ const t=(ya-yb)/(xa-xb); xa+=1.0; ya+=t; } if(i===SN-1) xb-=.5; const l=Math.hypot(xa-xb,ya-yb),an=Math.atan2(ya-yb,xa-xb); for(let j=0;j<nz;j++){ if(keep<1&&R()>keep) continue; const g=GEO(l+.02,.3,e-.06); g.rotateZ(an+(drop?J(.12):0)); g.translate((xa+xb)/2,(ya+yb)/2+.18-(drop?R()*drop:0),z0+(j+.5)*e); L.push([g,shade(pick(cols),.12)]); if(j&&!drop&&j%2===0){ const h=GEO(l+.04,.3,.22); h.rotateZ(an); h.translate((xa+xb)/2,(ya+yb)/2+.42,z0+j*e); L.push([h,shade(C.WHITEB[2],.05)]); } } } mesh(L); };
  const ribs=(i0=0,i1=SN,{cols=C.BETON,n=6,k=1,w=.5}={})=>{ const L=[],q=()=>shade(pick(cols),.14); for(let j=0;j<n;j++){ const z=HZ0+.5+j*(HZ1-HZ0-1)/(n-1); for(let i=i0;i<i1;i++) C.beam(L,[sx(i),hy(sx(i))*k-.1,z],[sx(i+1),hy(sx(i+1))*k-.1,z],w,w,q()); if(i1===SN) bb(L,HX0+.05,HX0+.6,0,HH*k,z-w/2,z+w/2,q()); if(!i0) bb(L,HX1-.6,HX1-.05,0,HL*k,z-w/2,z+w/2,q()); } mesh(L); };
  const D=[1.2,3.6,0,3.3], hallwall=(glass=1)=>{ const F=face('z',HZ1), top=x=>hy(x)-.15, hs=[D]; HWIN.forEach(([x,t])=>{ if(glass) hs.push(C.thermo(F,x,2.7,t-.8,{w:2.0,d:.55,step:1.15,warm:.2})); else { hs.push([x-1,x+1,2.6,t-.6]); F.bx(x-1,x+1,2.6,t-.6,-.05,.05,m.black); } }); C.wall(F,HX0,HX1,.02,2.0,'stone',{k:1.0,holes:hs}); C.wall(F,HX0,HX1,2.0,HH,'white',{len:1.6,h:1.5,top,holes:hs}); if(glass) C.doors(F,2.4,2.0,2.9,{}); else F.bx(D[0],D[1],.05,3.2,-.05,.05,m.black); C.wall(flip(face('x',HX0)),HZ0,HZ1,.02,HH-.1,'white',{}); C.wall(flip(face('z',HZ0)),HX0,HX1,.02,HH,'white',{top}); };
  const hallcore=()=>{ const P=[]; for(let i=0;i<=SN;i++) P.push([sx(i),hy(sx(i))-.05]); H.extrude([[HX0,0],[HX1,0],...P],HZ1-HZ0,m.slab,(HZ0+HZ1)/2,H.root,0); };
  // classroom wing: white bands, ribbon windows, slats lying in front of them on the lit end, upright on the shaded side
  const wingwall=(glass=1)=>{ const O=[[face('z',WZ1),WX0,WX1,24],[face('x',WX1),WZ0,WZ1,6],[flip(face('z',WZ0)),WX0,WX1,24],[flip(face('x',WX0)),WZ0,WZ1,6]]; O.forEach(([F,a,b,n],k)=>{ const hs=[]; for(let f=0;f<4;f++){ const y=1.0+f*WFL+1.05; hs.push([a+.55,b-.55,y,y+2.0]); if(glass) H.glaze(F,a+.6,b-.6,y+.02,y+1.98,n,1,{warm:.2,fr:0}); else F.bx(a+.55,b-.55,y,y+2,-.05,.05,m.black); if(k<2&&glass!==2) C.brow(F,a+.2,b-.2,y+2.05,{d:.85,h:.24}); } C.wall(F,a,b,.02,1.5,'stone',{k:1.0}); C.wall(F,a,b,1.5,WE,'white',{holes:hs}); if(!k){ const L=[]; for(let f=0;f<4;f++){ const y=1.0+f*WFL+1.05; for(let s=a+2.5;s<b-1;s+=2.53) F.bb(L,s-.14,s+.14,y-.35,y+2.05,0,.7,shade(pick(C.WHITEB),.06)); } mesh(L); } }); };
  // drill tower: pale concrete on a stone foot, openings to the sun
  const HXT=[], HZT=TOP.map(y=>[12.8,14.8,y+.4,y+2.0]); TOP.forEach((y,k)=>OZ.forEach(([a,b],i)=>{ if((k+i)%2===0||k===4) HXT.push([a,b,y,y+2.4]); }));
  const shaft=(T=TE,{core=1,open=1}={})=>{ if(core) block(TX0,TX1,TZ0,TZ1,0,T,m.slab); const hx=HXT.filter(h=>h[3]<T), hz=HZT.filter(h=>h[3]<T); C.box(tow,.02,3.2,'stone',{core:0,k:1.0,hz:[[11.3,13.1,0,2.8]]}); C.box(tow,3.2,T,'conc',{core:0,hx,hz}); const B=[],L=[]; hx.forEach(([a,b,c,d])=>{ F1.bb(B,a,b,c,d,-.5,.03,[14,14,16]); F1.bb(L,a-.2,b+.2,c-.2,c,0,.5,C.BETON[2]); F1.bb(L,a-.2,b+.2,d,d+.2,0,.6,C.BETON[2]); }); hz.forEach(([a,b,c,d])=>F2.bb(B,a,b,c,d,-.3,.03,[14,16,18])); if(B.length) mesh(B); if(L.length) mesh(L); if(open&&hz.length) C.windows(F2,hz.map(h=>[(h[0]+h[1])/2,(h[2]+h[3])/2]),1.9,1.55,{style:'deep',k:.9,q:C.BETON[2],warm:.2,roll:0}); }, F1=face('x',TX1), F2=face('z',TZ1);
  const slabs=()=>{ block(FX0,FX1,FZ0,FZ1,0,.6,m.slab); block(QX1-3,PX,QZ0,QZ1,0,.6,m.slab); block(HX0,HX1,HZ0,HZ1,0,.4,m.slab); block(WX0,WX1,WZ0,WZ1,0,.6,m.slab); block(KX0,KX1,KZ0,KZ1,0,.4,m.slab); };
  return {plates,C,flip,FX,FZ,wallrow,mid,portico,cap,shell,ribs,hallwall,hallcore,wingwall,shaft,slabs,sx};
};

registerBuilding({ id:'il-academy', name:'Israeli Military Academy', role:'Trains officers and elite infantry · 4 × 4 tiles', dist:114, ty:13, seed:79,

build(H){
  const K=kit(H), {C,flip,FX,FZ}=K, {THREE,add,m,cy,at,bg,bb,shade,face,unit,mesh,GEO,block,flag,YEL,c8,tufts}=H, L=[], Q=[];
  const lamp=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.95,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.88,LT); };

  // ---------- parade front: golden stone, three rows of windows on each side of the arches ----------
  { block(FX0,FX1,FZ0,FZ1,0,FE+.2,m.slab); K.wallrow(FX,FZ0,FZ1,[...SA,...SB2],{skip:[K.mid]}); K.wallrow(FZ,FX0,FX1,SZW); [[flip(face('x',FX0)),FZ0,FZ1],[flip(face('z',FZ0)),FX0,FX1]].forEach(([F,a,b])=>C.wall(F,a,b,.02,FE,'stone',{k:1.1}));
    const y=C.seamroof({...RF.front,cols:C.JERP}).top; C.solar(11.6,-7.4,y,{n:3,k:1.35}); C.solar(11.6,16.7,y,{n:3,k:1.35}); C.coolers(7.6,-5.4,y,{n:3,k:1.25}); C.coolers(7.6,15.2,y,{n:2,k:1.25}); unit(7.8,y,-9.6,2.4,1.2,2.6,1); }

  // ---------- portico: five tall arches, name board, drum with the shallow cap, flag ----------
  { K.portico(1); C.hsign(face('x',QX1+QD),ZC,FB+QA+2.75,'אקדמיה',{size:1.62,pad:.75}); C.seamroof({...RF.port,cols:C.JERP}); K.cap(); flag(QX1+QD-1.2,QZ0+1.3,8.0,QT+.1,.85); const S=[]; for(let i=0;i<4;i++) bb(S,QX1+.4,QX1+1.4,FB+QA-.6,FB+QA-.5,PZ0+1.2+i*2.7,PZ0+1.9+i*2.7,LT); mesh(S,m.sign); }

  // ---------- lecture hall: white shell sweeping up from behind the front, ladder windows on the shaded face ----------
  { K.hallcore(); K.shell(); K.hallwall(); const F=face('z',HZ1), k=x=>(hy(x+.1)-hy(x-.1))/.2; H.trim(F,HX0+.2,.8,2.25,.42); C.brow(F,.6,4.2,3.45,{d:1.4});
    { const S=[]; for(let i=0;i<8;i++) for(let j=0;j<2;j++){ const x=-6.6-j*1.2; S.push([at(GEO(1.05,.24,1.5),x,hy(x)+.5,HZ0+2.4+i*2.15,0,0,Math.atan(k(x))),shade([70,104,118],.35)]); } mesh(S,m.pane); }
    [[-14.4,4],[-14.4,14.4]].forEach(([x,z])=>{ bb(L,x-.9,x+.9,hy(x)-.6,hy(x)+1.3,z-.9,z+.9,C.WHITEB[1]); bb(L,x-1.1,x+1.1,hy(x)+1.3,hy(x)+1.5,z-1.1,z+1.1,C.STEELB[3]); }); [-9.7,-14.7].forEach(x=>lamp(F,x,4.8));
    for(let i=0;i<12;i++){ const a=K.sx(i),b=K.sx(i+1); F.bar(L,[a+(i?0:.9),hy(a)-(i?.12:.55)],[b,hy(b)-.12],.42,.5,shade(C.WHITEB[i%3],.05)); } }

  // ---------- glazed link between hall and wing ----------
  { block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); const y=C.seamroof(RF.link).top,S=[],M=[]; for(let i=0;i<8;i++) for(let j=0;j<4;j++) bb(S,-14+i*1.6+.06,-14+(i+1)*1.6-.06,y,y+.5,-10.4+j*1.9+.06,-10.4+(j+1)*1.9-.06,shade([80,116,128],.35)); mesh(S,m.pane); bb(M,-14.2,-1,y,y+.3,-10.6,-2.6,C.WHITEB[1]); mesh(M); C.wall(face('x',KX1),KZ0,KZ1,.02,KE,'stone',{k:1.1}); }

  // ---------- classroom wing: white, four floors of ribbon windows under slats, two long rows of water heaters ----------
  { block(WX0,WX1,WZ0,WZ1,0,WE,m.slab); K.wingwall(); const y=C.seamroof(RF.wing).top; C.solar(5.6,-15.0,y,{n:3,ax:'x',k:1.35}); C.solar(-4.6,-15.0,y,{n:3,ax:'x',k:1.35}); C.solar(-14.8,-15.0,y,{n:3,ax:'x',k:1.35}); C.solar(.6,-18.8,y,{n:4,ax:'x',k:1.35}); C.solar(-12.4,-18.8,y,{n:3,ax:'x',k:1.35}); C.coolers(6.8,-19,y,{n:2,ax:'x',k:1.25}); unit(-18.6,y,-18.4,2.8,1.4,3.0,1); C.downpipe(face('z',WZ1),[WX0+.25],.1,WE-.8); }

  // ---------- drill tower: concrete shaft, openings and balconies to the sun, davits and ropes, flat sun roof ----------
  { const F1=face('x',TX1), F2=face('z',TZ1); K.shaft();
    [TOP[1],TOP[3]].forEach(y=>{ const d1=1.6; for(let i=0;i<5;i++) F1.bb(L,TZ0+.4+i*1.16+.03,TZ0+.4+(i+1)*1.16-.03,y-.2,y,0,d1,shade(C.BETON[2],.08)); F1.bb(L,TZ0+.3,TZ1-.3,y-.45,y-.2,0,d1,C.BETON[3]); [TZ0+.4,TZ1-.4].forEach(z=>L.push([bg([TX1,y-1.6,z],[TX1+d1-.1,y-.3,z],.08,.08,4),DK])); [.55,1.1].forEach(h=>{ F1.bb(L,TZ0+.4,TZ1-.4,y+h-.05,y+h+.05,d1-.1,d1,YEL); [TZ0+.4,TZ1-.4].forEach(z=>F1.bb(L,z-.05,z+.05,y+h-.05,y+h+.05,0,d1,YEL)); }); for(let i=0;i<=4;i++) F1.bb(L,TZ0+.4+i*1.45-.05,TZ0+.4+i*1.45+.05,y,y+1.1,d1-.1,d1,YEL); });
    const y=C.seamroof({...RF.tow}).top, cx=(TX0+TX1)/2, cz=(TZ0+TZ1)/2; [[TX0+.35,TZ0+.35],[TX1-.35,TZ0+.35],[TX0+.35,TZ1-.35],[TX1-.35,TZ1-.35]].forEach(([x,z])=>bb(L,x-.26,x+.26,TE,TC,z-.26,z+.26,shade(C.WHITEB[1],.05))); C.solid(tow,TC-.45,TC-.2,m.white,.55); const yt=C.seamroof({...RF.can,band:0}).top; C.solar(cx+.6,cz,yt,{n:2,k:1.25}); C.aerials(cx-2.4,cz-1.6,yt,{n:2,h:5,ax:'x',step:1.2});
    [-19.6,-16.0].forEach(z=>{ L.push([bg([TX1-.6,y+1.4,z],[TX1+2.0,y+1.4,z],.12,.12,6),YEL],[bg([TX1-.2,y,z],[TX1+1.4,y+1.4,z],.08,.08,4),YEL]); c8(L,TX1+1.9,y+.9,z,.16,.5,DK); L.push([bg([TX1+1.9,y+1.0,z],[TX1+1.9,.15,z+.25],.045,.045,3),[40,38,36]]); }); L.push([bg([TX1+1.9,TOP[3]+1.2,-17.8],[TX1+1.9,.15,-17.5],.045,.045,3),[40,38,36]]);
    L.push([bg([cx,yt-.2,cz],[cx,yt+5.2,cz],.1,.06,6),[196,204,208]]); add(new THREE.SphereGeometry(.22,8,6),m.lamp,cx,yt+5.3,cz); for(let i=0;i<3;i++) bb(L,TX1+.6,TX1+3.0,0,.45,TZ0+.5+i*1.95,TZ0+2.35+i*1.95,shade([150,138,96],.12)); C.doors(F2,12.2,1.4,2.6,{n:1}); C.brow(F2,11.0,13.4,2.9,{d:1.2,cols:C.BETON}); lamp(F2,15,3.6); }

  // ---------- finish: downpipes, lamps, the gun on its plinth ----------
  { C.downpipe(FX,[FZ0+.3,FZ1-.3],.1,FE-.4,{d:.35}); [-5.65,14.85].forEach(z=>lamp(FX,z,FB+FL-.7)); lamp(FZ,8.3,FB+FL-.7);
    const gx=17.4,gz=16.6,y0=1.0; for(let i=0;i<4;i++) bb(L,gx-2.6+i*1.3+.01,gx-1.3+i*1.3-.01,0,y0-.15,gz-1.7,gz+1.7,shade(C.JER[i%4],.1)); bb(L,gx-2.75,gx+2.75,y0-.15,y0,gz-1.85,gz+1.85,C.JERP[0]); [-1,1].forEach(o=>{ L.push([at(cy(.62,.62,.22,14),gx+.3,y0+.62,gz+o*1.05,PI/2),[40,40,38]],[at(cy(.3,.3,.3,10),gx+.3,y0+.62,gz+o*1.05,PI/2),OD],[bg([gx+.2,y0+.55,gz+o*.35],[gx-2.3,y0+.1,gz+o*1.1],.12,.12,4),OD]); }); bb(L,gx-.2,gx+.9,y0+.6,y0+1.2,gz-.6,gz+.6,OD); bb(L,gx+.7,gx+.8,y0+.6,y0+1.9,gz-1.0,gz+1.0,OD); L.push([bg([gx,y0+1.15,gz],[gx+2.4,y0+1.85,gz],.16,.13,10),OD],[bg([gx+2.3,y0+1.82,gz],[gx+2.6,y0+1.9,gz],.2,.2,10),[116,108,82]]); }
  mesh(L); mesh(Q,m.sign); tufts([[-20.8,21],[18.6,-12.6],[16.6,20.4],[4.8,20.8]]);
},

// 1: slabs, first courses of golden stone, concrete columns, the tower's first lift under its yellow form, stone and bars on site
build1(H){
  const K=kit(H), {C,FX,FZ}=K, {m,block,face,siteboard,mesh,bb,shade,pick}=H; K.slabs();
  C.cframe({x0:FX0+.4,x1:FX1-.4,z0:FZ0+.4,z1:FZ1-.4},[FE],{y0:.6,nx:2,nz:8,upto:.2}); C.cframe({x0:WX0+.4,x1:WX1-.4,z0:WZ0+.4,z1:WZ1-.4},[WE],{y0:.6,nx:7,nz:2,upto:.16});
  [[FX,FZ0,FZ1,1.9],[FZ,FX0,FX1,2.6],[face('x',PX),QZ0,QZ1,.75]].forEach(([F,a,b,h],i)=>C.wall(F,a,b,.02,h,'base',{k:.8})); block(FX1-.6,FX1-.02,FZ0+.05,FZ1-.05,.5,1.85,m.slab); block(FX0+.05,FX1-.05,FZ1-.6,FZ1-.02,.5,2.55,m.slab); C.wall(face('z',HZ1),HX0,HX1,.02,.9,'stone',{k:1}); block(HX0+.05,HX1-.05,HZ1-.5,HZ1-.02,.3,.85,m.slab);
  K.shaft(4.4,{open:0}); const L=[]; bb(L,TX0-.25,TX1+.25,4.4,5.5,TZ0-.25,TZ1+.25,[222,160,38]); for(let i=0;i<6;i++) [TZ0+.4,TZ1-.4].forEach(z=>bb(L,TX0+.4+i*1.1,TX0+.48+i*1.1,5.5,6.3,z-.04,z+.04,C.REBAR));
  for(let i=0;i<4;i++) for(let k=0;k<3;k++) for(let j=0;j<2;j++) bb(L,-2+i*1.6,-.6+i*1.6,.4+k*.62,.96+k*.62,5+j*1.4,6.25+j*1.4,shade(pick(C.JER),.14)); for(let k=0;k<3;k++) for(let i=0;i<9;i++) bb(L,-15,-6,.42+k*.2,.52+k*.2,10+i*.28,10.1+i*.28,shade(C.REBAR,.3)); mesh(L); siteboard(18.6,15,0);
},

// 2: concrete skeleton of front and wing, stone climbing round empty arches, piers of the portico rising, bare ribs of the shell, the tower under its form
build2(H){
  const K=kit(H), {C,flip,FX,FZ}=K, {m,face,block,siteboard,scaffold,mesh,bb,shade,pick}=H, inn=(o,g=.3)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g}); K.slabs();
  C.cframe(inn(front),[FB+FL,FB+2*FL],{y0:.6,nx:2,nz:8}); C.cframe(inn(front),[FE-.2],{y0:FB+2*FL,nx:2,nz:8,slabs:0,props:0}); C.roofframe({...RF.front,part:.3,cols:C.JERP}); C.cframe(inn(wing),[1,2,3].map(f=>1+f*WFL),{y0:.6,nx:7,nz:2}); C.cframe(inn(wing),[WE-.3],{y0:1+3*WFL,nx:7,nz:2,slabs:0,props:0}); C.roofframe({...RF.wing,part:.35});
  block(FX1-.6,FX1-.02,FZ0+.05,QZ0-.05,.5,FB+FL-.2,m.slab); block(FX1-.6,FX1-.02,QZ1+.05,FZ1-.05,.5,FB+FL-.2,m.slab); block(FX0+.05,FX1-.05,FZ1-.6,FZ1-.02,.5,FB+FL-.2,m.slab); K.wallrow(FX,FZ0,FZ1,[...SA,...SB2],{skip:[K.mid],glass:0,top:FB+FL}); K.wallrow(FZ,FX0,FX1,SZW,{glass:0,top:FB+FL});
  { const L=[],e=(QZ1-QZ0-.92)/QN; block(QX1-3,PX+.1,QZ0-.1,QZ1+.1,0,FB,m.slab); C.wall(face('x',PX+.1),QZ0-.1,QZ1+.1,.02,FB,'base',{k:.6}); for(let i=0;i<=QN;i++){ const h=[10.4,10.4,8,6.4,4.8,3.2][i],a=QZ0+i*e; for(let y=0;y<h-.1;y+=.8) bb(L,QX1,QX1+QD,FB+y+.02,FB+y+.78,a+.02,a+.9,shade(pick(C.JER),.18)); } mesh(L); C.cframe({x0:QX0+.3,x1:QX1-.3,z0:QZ0+.3,z1:QZ1-.3},[QT-.4],{y0:.6,nx:2,nz:3,slabs:0,props:0}); C.roofframe({...RF.port,cols:C.JERP}); K.cap('frame'); }
  K.ribs(); { const L=[]; for(let i=0;i<=12;i+=3) bb(L,K.sx(i)-.2,K.sx(i)+.2,hy(K.sx(i))-.45,hy(K.sx(i))+.05,HZ0+.3,HZ1-.3,shade(pick(C.BETON),.1)); mesh(L); C.wall(face('z',HZ1),HX0,HX1,.02,2.0,'stone',{k:1}); block(HX0+.05,HX1-.05,HZ1-.5,HZ1-.02,.3,1.95,m.slab); }
  { const T=TE*.62; K.shaft(T,{open:0}); const L=[]; bb(L,TX0-.4,TX1+.4,T,T+2.6,TZ0-.4,TZ1+.4,[222,160,38]); for(let i=0;i<6;i++){ bb(L,TX1+.4,TX1+.6,T+.05,T+2.55,TZ0-.5+i*1.1+.04,TZ0-.5+(i+1)*1.1-.04,shade([180,148,100],.2)); bb(L,TX0-.5+i*1.25+.04,TX0-.5+(i+1)*1.25-.04,T+.05,T+2.55,TZ1+.4,TZ1+.6,shade([180,148,100],.2)); } bb(L,TX0-1.0,TX1+1.0,T-.3,T,TZ0-.5,TZ1+1.0,[150,154,156]); for(let i=0;i<6;i++) bb(L,TX0-1.0+i*1.7,TX0-.9+i*1.7,T,T+1.1,TZ1+.9,TZ1+1.0,[224,170,40]); mesh(L); }
  scaffold(FX,FZ0+.2,QZ0-.3,FE-1.5,.6); siteboard(18.6,15,0);
},

// 3: stone front with empty arches, portico built but its board and glass missing, the drum still ribs, half of the shell cast, wing glazed without slats, tower topped out
build3(H){
  const K=kit(H), {C,flip,FX,FZ}=K, {m,face,block,siteboard,scaffold,mesh,bb,shade,pick}=H;
  block(FX0,FX1,FZ0,FZ1,0,FE+.2,m.slab); K.wallrow(FX,FZ0,FZ1,[...SA,...SB2],{skip:[K.mid],glass:0}); K.wallrow(FZ,FX0,FX1,SZW,{glass:0}); [[flip(face('x',FX0)),FZ0,FZ1],[flip(face('z',FZ0)),FX0,FX1]].forEach(([F,a,b])=>C.wall(F,a,b,.02,FE,'stone',{k:1.1})); C.seamroof({...RF.front,cols:C.JERP});
  K.portico(0); C.roofframe({...RF.port,part:.6,cols:C.JERP,prop:.5}); K.cap('frame'); scaffold(face('x',PX+.1),QZ0,QZ1,6.2,.2); scaffold(face('x',QX1+QD),ZC+.6,QZ1,QT-1,.3);
  K.hallcore(); K.hallwall(0); K.shell(0,6); K.ribs(6,12); block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); C.seamroof(RF.link); C.wall(face('x',KX1),KZ0,KZ1,.02,KE,'stone',{k:1.1});
  block(WX0,WX1,WZ0,WZ1,0,WE,m.slab); K.wingwall(2); C.seamroof(RF.wing); K.shaft(TE,{open:0}); C.seamroof({...RF.tow,band:0}); { const L=[]; [[TX0+.35,TZ0+.35],[TX1-.35,TZ0+.35],[TX0+.35,TZ1-.35],[TX1-.35,TZ1-.35]].forEach(([x,z])=>{ bb(L,x-.26,x+.26,TE,TC,z-.26,z+.26,shade(C.BETON[0],.08)); bb(L,x-.04,x+.04,TC,TC+.9,z-.04,z+.04,C.REBAR); }); mesh(L); }
  siteboard(18.6,15,0);
},

// hit hard: stone front torn with its arches still standing, three piers and two arches of the portico left, the cap of the drum on the steps, shell burst over bare ribs, tower split with its top fallen
destroyed1(H){
  const K=kit(H), {C,flip,FX,FZ}=K, {m,face,block,broken,rubble,scorch,trim,mesh,bb,bg,shade,pick}=H, BS=C.soot(C.JER), BB=C.soot(C.BETON), BW=C.soot(C.WHITEB), RING=[[150,130,96],[128,110,82]], HP={cols:[...BB,...BS]};
  scorch(WX0,PX,WZ0,FZ1); K.slabs(); block(QX1-3,PX,QZ0,QZ1,0,FB,m.slab);
  const hf=s=>s<0?13.2-Math.abs(s+7)*.45:12.2-Math.abs(s-16)*.5, hz=s=>11-Math.abs(s-9)*.5;
  const torn=(F,a,b,S,h)=>{ const A=S.map(s=>[s,FB+.5]),B=S.filter(s=>h(s)>FB+FL+4.6).map(s=>[s,FB+FL+.95]),o={glass:0,cols:BS,ring:RING}; C.archwins(F,A,1.8,3.3,o); C.archwins(F,B,1.6,2.9,{...o,rw:.34}); C.brokenwall(F,a,b,h,{kind:'stone',t:.6,holes:[...C.archholes(A,1.8,3.3),...C.archholes(B,1.6,2.9)]}); };
  torn(FX,FZ0,QZ0,SA,hf); torn(FX,QZ1,FZ1,SB2,hf); torn(FZ,FX0,FX1,SZW,hz); C.brokenwall(face('x',FX0+.6),FZ0,FZ1,s=>s>0&&s<9?9:13.6,{kind:'stone',t:.6}); C.brokenwall(face('z',FZ0+.6),FX0,FX1,s=>12,{kind:'stone',t:.6}); C.cframe({x0:FX0+.8,x1:FX1-.9,z0:FZ0+.8,z1:FZ1-.8},[FB+FL,FB+2*FL,12.4],{y0:.5,nx:1,nz:7,slabs:0,props:0}); C.brokenroof({...RF.front,y:FE-2,keep:.45,cols:C.JERP,drop:7});
  // portico: two arches stand, stumps of the other piers, blocks and the cap of the drum over the steps
  { const e=(QZ1-QZ0-.92)/QN; block(QX1-.6,QX1,QZ0+.1,QZ0+2*e+.8,FB,FB+QA+.4,m.dark); C.arcade(face('x',QX1),QZ0,QZ0+2*e+.92,2,FB,QA+1.5,{d:QD,pier:.92,ah:QA,back:'dark',cols:BS,ring:RING}); const L=[]; [3,4,5].forEach((i,k)=>{ const h=[3.2,6.4,4][k],a=QZ0+i*e; for(let y=0;y<h-.1;y+=.8) bb(L,QX1,QX1+QD-R1(y,i)*.3,FB+y+.02,FB+y+.78,a+.02,a+.9,shade(pick(BS),.2)); }); mesh(L); C.brokenwall(face('x',QX1-.5),QZ0+2*e+1,QZ1,s=>8.4-Math.abs(s-9)*.7,{kind:'stone',t:.5});
    const n0=H.root.children.length; K.plates(0,.2,0,DR,{keep:.75,cols:BW}); C.ring({x0:-DR,x1:DR,z0:-DR,z1:DR,r:DR-.01},.1,{h:.4,d:.35,q:[168,164,152]}); const g=H.group(15.6,3.1,8.6); H.root.children.slice(n0).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.set(.34,.3,-.42,'YXZ'); C.solid({x0:12.2,x1:16.8,z0:6.4,z1:11.4},.6,2.6,m.dark); }
  trim(face('x',FX1+.3),FZ0+.6,-6.4,10.2,.3);
  // hall: torn white walls, ribs standing over the rows of seats, panels of the shell left on the high side
  C.brokenwall(face('z',HZ1),HX0,HX1,s=>Math.min(hy(s)-1.4,7.6+Math.sin(s*.6)*2.4),{kind:'white',holes:HWIN.map(([x])=>[x-1,x+1,2.7,5.6])}); C.wall(face('z',HZ1),HX0,HX1,.02,1.9,'stone',{cols:BS,rough:.3}); C.brokenwall(face('x',HX0+.6),HZ0,HZ1,s=>13-Math.abs(s-10)*.4,{kind:'white'}); C.brokenwall(face('z',HZ0+.6),HX0,HX1,s=>hy(s)*.74,{kind:'white'}); K.ribs(2,12,{cols:[[88,82,74],[72,66,60]],n:5,k:.84}); K.shell(5,12,{cols:BW,keep:.34,k:.84,drop:.4}); { const L=[]; for(let r=0;r<6;r++) for(let j=0;j<6;j++) bb(L,HX1-4-r*2.2,HX1-2.6-r*2.2,0,.4+r*.45,HZ0+2+j*2.9,HZ0+4.7+j*2.9,shade([90,86,80],.25)); mesh(L); }
  // wing and link
  { const h=s=>13-Math.abs(s+6)*.12, HS=[0,1,2].map(f=>[WX0+1.2,WX1-1.2,2.05+f*WFL,4.0+f*WFL]); C.brokenwall(face('z',WZ1),WX0,WX1,h,{kind:'white',holes:HS}); HS.slice(0,2).forEach(a=>face('z',WZ1).bx(a[0],a[1],a[2],a[3],-.4,-.3,m.black)); C.brokenwall(face('x',WX1),WZ0,WZ1,s=>11,{kind:'white'}); C.brokenwall(face('z',WZ0+.6),WX0,WX1,s=>13.6,{kind:'white'}); C.brokenwall(face('x',WX0+.6),WZ0,WZ1,s=>12.6,{kind:'white'}); C.brokenwall(face('x',KX1),KZ0,KZ1,s=>4,{kind:'stone'}); C.cframe({x0:WX0+.6,x1:WX1-.6,z0:WZ0+.6,z1:WZ1-.6},[1+WFL,1+2*WFL,12.2],{y0:.5,nx:7,nz:2,slabs:0,props:0}); C.brokenroof({...RF.wing,y:WE-2.6,keep:.45,drop:8}); C.solar(-6,-15.4,WE-2.4,{n:3,ax:'x',k:1.35,burnt:1}); }
  // tower: shaft broken off at mid height, the top section and its sun roof along the back of the wing
  { const T=TE*.56, o={kind:'conc',t:.5}; C.brokenwall(face('x',TX1),TZ0,TZ1,s=>T-Math.abs(s+17.8)*.8,{...o,holes:[[-20.1,-18.3,3.8,6.2],[-17.4,-15.6,9.4,11.8],[-20.1,-18.3,15,17.4]]}); C.brokenwall(face('z',TZ1),TX0,TX1,s=>T-2-Math.abs(s-14)*.6,{...o,holes:[[12.8,14.8,4.2,5.8],[12.8,14.8,9.8,11.4]]}); broken(flip(face('x',TX0)),TZ0,TZ1,s=>T-1,{cols:BB}); broken(flip(face('z',TZ0)),TX0,TX1,s=>T-3,{cols:BB}); block(TX0+.5,TX1-.5,TZ0+.5,TZ1-.5,0,T-4,m.rub);
    const L=[]; bb(L,-6,8.6,0,5.6,-20.6,-15.8,[118,114,108]); mesh(L); C.flatbroken({x0:-9.4,x1:-3,z0:-20.6,z1:-14.6,y:WE-.6,over:.4,keep:.9,p:.4,drop:2}); }
  rubble(FX0+.5,FX1-.5,FZ0+.5,FZ1-.5,3.6,170,{ember:.1,...HP}); rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,3.2,200,{ember:.1,cols:[...BB,...BW]}); rubble(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,3.4,170,{ember:.1,cols:[...BB,...BW]}); rubble(KX0+.5,KX1-.5,KZ0+.5,KZ1-.5,2.4,80,HP);
},

// low heap of golden stone and white panels; the stump of the tower, two piers on the steps and the cap of the drum remain
destroyed2(H){
  const K=kit(H), {C,flip,FX,FZ}=K, {m,face,block,broken,rubble,scorch,mesh,bb,at,GEO,shade,pick,R,J}=H, BS=C.soot(C.JER), BB=C.soot(C.BETON), BW=C.soot(C.WHITEB), HG={cols:[...BB,...BS,[214,184,128],[200,168,112]]}, HW={cols:[...BB,...BW,[214,210,198],[196,190,176]]};
  scorch(WX0,PX,WZ0,FZ1); [[FX0,FX1,FZ0,FZ1],[HX0,HX1,HZ0,HZ1],[WX0,WX1,WZ0,WZ1],[KX0,KX1,KZ0,KZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,.2,m.rub)); block(FX1,PX,QZ0,QZ1,0,FB,m.dark); C.wall(face('x',PX),QZ0,QZ1,.02,FB,'base',{k:.6,cols:BS});
  broken(flip(face('x',WX0)),WZ0,HZ1,s=>2.2,{cols:BB}); broken(flip(face('z',WZ0)),WX0,WX1,s=>2.4,{cols:BB}); C.brokenwall(FX,FZ0,FZ1,s=>s>QZ0&&s<QZ1?.6:2.2,{kind:'stone'}); C.brokenwall(FZ,FX0,FX1,s=>2.4,{kind:'stone'}); C.brokenwall(face('z',HZ1),HX0,HX1,s=>1.8,{kind:'stone'});
  rubble(FX0+.3,FX1-.3,FZ0+.3,FZ1-.3,3.4,360,HG); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,3.2,440,HW); rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,3.4,320,HW); rubble(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,2.2,160,HG);
  const L=[]; for(let i=0;i<26;i++) L.push([at(GEO(1.8+R(),.28,1.9+R()),HX0+3+R()*18,1.2+R()*1.8,HZ0+2.5+R()*16,J(.6),R()*3,J(.6)),shade(pick(BW),.16)]); [[QZ0,5],[QZ0+3.2,3]].forEach(([a,n])=>{ for(let j=0;j<n;j++) bb(L,QX1,QX1+QD,FB+j*.8+.02,FB+j*.8+.78,a+.02,a+.9,shade(pick(BS),.2)); }); mesh(L);
  block(TX0,TX1,TZ0,TZ1,0,.4,m.rub); rubble(TX0+.2,TX1-.2,TZ0+.2,TZ1-.2,4.6,70,HW); C.brokenwall(face('x',TX1),TZ0,TZ1,s=>6.4-Math.abs(s+17.8)*.6,{kind:'conc',t:.5}); C.brokenwall(face('z',TZ1),TX0,TX1,s=>5.2-Math.abs(s-14)*.4,{kind:'conc',t:.5}); broken(flip(face('x',TX0)),TZ0,TZ1,s=>6.0,{t:.5,cols:BB}); broken(flip(face('z',TZ0)),TX0,TX1,s=>6.6,{t:.5,cols:BB});
  { const n0=H.root.children.length; K.plates(0,.2,0,DR-.3,{keep:.6,cols:BW}); C.ring({x0:-DR+.3,x1:DR-.3,z0:-DR+.3,z1:DR-.3,r:DR-.31},.1,{h:.4,d:.35,q:[168,164,152]}); const g=H.group(15.2,1.9,8.4); H.root.children.slice(n0).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.set(.16,.3,-.2,'YXZ'); }
}});
function R1(a,b){ const s=Math.sin(a*12.9+b*78.2)*43758.5; return s-Math.floor(s); }
}
