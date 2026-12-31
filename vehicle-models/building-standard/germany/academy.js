// German military academy (de-academy), 4 × 4 tiles: the same plan as `academy`. Kept: the formal front to the sun with its projecting entrance and
// steps, the lecture hall whose curved roof sweeps up behind it, the glazed link, the classroom wing, the tall drill tower with openings, balconies,
// davits and ropes, the flag over the entrance and the gun on its plinth.
// German: an old cadet school. Pale sandstone front under a steep slate roof with small dormers; two short round towers with slate cones on both
// sides of one big arch, a curved gable between them and the board AKADEMIE; white rendered wing and hall under slate; the drill tower ends in a
// timbered cab on beam ends under a tall pointed slate roof.
{
// ---------- every number (metres) ----------
const FX0=5, FX1=14, FZ0=-12, FZ1=21, FB=1.2, FL=5.2, FE=FB+2*FL+.4, FR=8.2;   // front: two tall floors, eave, rise of the roof
const PX=19.4, ZC=4.5, GX=16.7, GW=6.4, GE=14.2, GT=24.2;                       // entrance: line of the steps, middle, gable wall, half width, foot and top of the gable
const TWZ=[-3.0,12.0], TWX=15.3, TWR=2.35, TWE=16.6;                            // round towers beside the arch
const HX0=-20.5, HX1=4.6, HZ0=-1, HZ1=20.5, HL=8, HH=16.5;                      // lecture hall: curved roof from HL at +X up to HH at the back
const hy=x=>HL+(HH-HL)*Math.sin(Math.min(1,Math.max(0,(HX1-x)/(HX1-HX0)))*Math.PI/2);
const WX0=-20.7, WX1=9.4, WZ0=-20.8, WZ1=-12.6, WFL=3.8, WE=1+3*WFL+.2, WR=6.8;  // classroom wing: three floors and a roof
const KX0=-20.5, KX1=4.6, KZ0=-12.6, KZ1=-1, KE=8.4;                            // glazed link
const TX0=10.6, TX1=17.2, TZ0=-21, TZ1=-14.6, TC=29.7, TE=34.0;                 // drill tower: cab floor, eave
const TOP=[3.8,9.4,15,20.6,26.2], OZ=[[-20.1,-18.3],[-17.4,-15.6]];             // drill openings
const DK=[48,52,56], LT=[255,226,160], OD=[86,98,70];

registerBuilding({ id:'de-academy', name:'German Military Academy', role:'Trains officers and elite infantry · 4 × 4 tiles', dist:114, ty:13, seed:79,

build(H){
  const C=DE(H), {flip}=C, {THREE,add,m,PI,cy,at,bg,bb,shade,pick,face,mesh,GEO,block,flat,stairs,flag,c8,tufts,YEL}=H, L=[], Q=[], ST=C.QUADER[2], SL={mat:'schiefer'};
  const lamp=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.95,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.88,LT); };
  const RF={ front:{...SL,kind:'hip',x0:FX0,x1:FX1,z0:FZ0,z1:FZ1,y:FE,h:FR,over:.55,ax:'z',ins:3.6}, mid:{...SL,kind:'gable',x0:8,x1:GX-.9,z0:ZC-GW+.5,z1:ZC+GW-.5,y:GE-.2,h:7.2,over:.3,overl:0,verge:0,gable:0,ax:'x',band:0}, wing:{...SL,kind:'hip',x0:WX0,x1:WX1,z0:WZ0,z1:WZ1,y:WE,h:WR,over:.5,ax:'x',ins:3.2} };

  // ---------- parade front: pale sandstone, two rows of tall stone windows, slate roof with dormers ----------
  { block(FX0,FX1,FZ0,FZ1,0,FE,m.slab); const FX=face('x',FX1), FZ=face('z',FZ1), BX=flip(face('x',FX0)), BZ=flip(face('z',FZ0));
    const row=(F,a,b,S,skip=[],far)=>{ const P=S.flatMap(s=>[[s,FB+2.45],[s,FB+FL+2.35]]); C.fenster(F,P,1.65,2.9,{rahmen:'sand',style:far?'plain':'stone',k:1.1,warm:.2}); C.wall(F,a,b,.02,FB,'bosse',{h:.6}); C.wall(F,a,b,FB,FE-.05,'quader',{holes:[...skip,...C.holes(P,1.65,2.9)]}); if(!far){ C.stringcourse(F,a,b,FB+FL-.1,{h:.35,d:.4,q:ST}); C.stringcourse(F,a,b,FE-.5,{h:.4,d:.45,q:ST}); } };
    row(FX,FZ0,FZ1,[-10.4,-7.6,-4.9+.0,14.9,17.2,19.6].filter(s=>s<-4.8||s>14.5)); row(FZ,FX0,FX1,[7.2,11.4]); row(BX,FZ0,FZ1,[-8],[],1); row(BZ,FX0,FX1,[7.2,11.4],[],1);
    [[FX1,FZ1,1,1],[FX1,FZ0,1,-1]].forEach(([x,z,i,j])=>C.quoins(x,z,FB,FE-.6,i,j,{h:.8,l:1.3,q:C.SAND[2]}));
    C.seamroof(RF.front); C.gauben(RF.front,'x+',[-8.6,-5.9,15.1,17.8],{t:.13,w:1.8,h:1.25}); C.gauben(RF.front,'x+',[-7.2,16.4],{t:.52,w:1.6,h:.85,kind:'fleder'}); C.gauben(RF.front,'z+',[9.5],{t:.13,w:1.8,h:1.25}); C.gauben(RF.front,'x-',[-7,-2,4,10,16],{t:.13,w:1.8,h:1.25}); [[7.6,-4.6],[7.6,14.4]].forEach(([x,z])=>C.schornstein(x,z,FE+3,FE+FR+1.6,{w:1.3,d:1.9})); }

  // ---------- entrance: one big arch between two short round towers, curved gable with the board ----------
  { const F=face('x',GX), a=ZC-GW, b=ZC+GW; block(FX1-2,GX-.02,a,b,0,GE,m.slab); block(FX1,PX,a-1.2,b+1.2,0,FB,m.slab); C.wall(face('x',PX),a-1.2,b+1.2,.02,FB,'bosse',{h:.6}); [face('z',b+1.2),flip(face('z',a-1.2))].forEach(G=>C.wall(G,FX1,PX,.02,FB,'bosse',{h:.6}));
    { const S=[]; for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(S,PX,PX+.32*(4-i),0,FB*(i+1)/4,ZC-3.9+j*2.6+.02,ZC-3.9+(j+1)*2.6-.02,shade(ST,.06)); [-4.4,4.4].forEach(o=>bb(S,PX-.3,PX+1.3,0,FB+.5,ZC+o-.4,ZC+o+.4,ST)); mesh(S); }
    const hs=[C.torbogen(F,ZC,4.2,7.4,{y0:FB,cols:C.SAND})], P=[[ZC-3.35,FB+3.4],[ZC+3.35,FB+3.4]]; C.fenster(F,P,.9,2.6,{rahmen:'sand'}); C.wall(F,a,b,FB,GE-.05,'quader',{holes:[...hs,...C.holes(P,.9,2.6)]}); [face('z',b),flip(face('z',a))].forEach(G=>C.wall(G,FX1-1,GX,FE-2,GE-.05,'quader',{})); C.wall(flip(face('x',FX1-2)),a,b,FE,GE-.05,'quader',{});
    C.hsign(F,ZC-.35,10.75,'AKADEMIE',{size:1.08,art:'dunkel',pad:.4}); C.stringcourse(F,a,b,GE,{h:.5,d:.55,q:C.SAND[1]}); H.trim(F,ZC-4.2,ZC+4.2,9.85,.42);
    C.seamroof(RF.mid); C.giebel(F,ZC-GW+.7,ZC+GW-.7,GE+.25,GT,{kind:'schweif',cols:C.QUADER,cap:C.SAND[2],t:.9,len:1.3}); const W=[[ZC-1.55,GE+2.7],[ZC+1.55,GE+2.7]]; C.fenster(F,W,1.35,2.3,{rahmen:'sand',style:'stone',k:1.1,warm:.5}); C.fenster(F,[[ZC,GE+6.1]],1.1,1.5,{rahmen:'sand',style:'stone',warm:.4});
    [-2.7,2.7].forEach(o=>{ F.bb(Q,ZC+o-.18,ZC+o+.18,5.6,6.4,.45,.8,LT); F.bb(L,ZC+o-.24,ZC+o+.24,6.4,6.55,0,.86,DK); });
    TWZ.forEach((z,k)=>{ C.rundturm(TWX,z,TWR,0,TWE,{cols:C.QUADER,h:.85,len:1.4,foot:1.6,slits:[[.05,4.4,.8,2.2],[.75,8.6,.8,2.2],[.1,12.8,.8,2.2],[1.45,4.4,.8,2.2],[1.4,12.8,.8,2.2],...(k?[]:[[-.8,8.6,.8,2.2]])]}); const R=[]; [[6.6,.3],[11.6,.3]].forEach(([y,h])=>C.ringbox(R,TWX,z,y,TWR-.04,{h,d:.24,n:16,q:C.SAND[1]})); mesh(R); C.kragsteine(TWX,z,TWE-1,TWE,TWR,TWR+.4,{n:14,q:C.SAND[2]}); C.kegel(TWX,z,TWE+.25,TWR+.85,9.4,{mat:'schiefer',n:18,fine:.95,ball:.9}); });
    flag(10.2,ZC,6.2,GE+6.6,.8); }

  // ---------- lecture hall: slate roof sweeping up behind the front, white walls, tall arched windows ----------
  { const n=7, sx=i=>HX1-(HX1-HX0)*i/n, P=[]; for(let i=0;i<=n;i++) P.push([sx(i),hy(sx(i))-.05]); H.extrude([[HX0,0],[HX1,0],...P],HZ1-HZ0-.1,m.slab,(HZ0+HZ1)/2,H.root,0);
    for(let i=0;i<n;i++){ let xa=sx(i),xb=sx(i+1),ya=hy(xa),yb=hy(xb); const t=(ya-yb)/(xa-xb); if(!i){ xa+=.9; ya+=.9*t; } if(i===n-1) xb-=.35; C.seamroof({...SL,kind:'lean',band:0,s:.6,A:[xa,ya+.12,HZ1+.5],B:[xa,ya+.12,HZ0-.5],C:[xb,yb+.12,HZ0-.5],D:[xb,yb+.12,HZ1+.5]}); }
    const S=[]; for(let i=0;i<8;i++) for(let j=0;j<2;j++){ const x=-7-j*1.35, a=Math.atan2(hy(x-.5)-hy(x+.5),1); S.push([at(GEO(1.2,.2,1.75),x,hy(x)+.62,HZ0+2.2+i*2.35,0,0,-a),shade(pick(H.GLASS),.3)]); } mesh(S,m.pane);
    const F=face('z',HZ1), top=x=>hy(x)-.15, W=[[-17.4,14.6],[-13.2,13.8],[-9,12.4],[-4.8,10.4]], hs=[[-.1,2.9,0,3.7]]; W.forEach(([x,t])=>{ const h=t-3.3; C.archwins(F,[[x,2.2]],2.1,h,{warm:.2,nx:2,ny:Math.round(h/1.6),cols:C.QUADER,ring:C.SAND}); hs.push(...C.archholes([[x,2.2]],2.1,h)); });
    C.wall(F,HX0,HX1,.02,1.4,'bosse',{h:.65,holes:hs}); C.wall(F,HX0,HX1,1.4,HH,'kalk',{top,holes:hs}); C.doors(F,1.4,2.2,3.0,{q:C.TANNE}); F.bb(L,-.1,2.9,3.4,3.65,0,1.4,DK); C.wall(flip(face('x',HX0)),HZ0,HZ1,.02,HH-.1,'kalk',{}); C.wall(flip(face('z',HZ0)),HX0,HX1,.02,HH,'kalk',{top}); C.quoins(HX0,HZ1,1.4,HH-.8,-1,1,{h:.8,l:1.3,q:ST}); [-15.3,-11.1,-6.9].forEach(x=>lamp(F,x,4.6)); H.trim(F,HX0+.1,-.3,1.65,.36); }

  // ---------- glazed link ----------
  { block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); const y=flat(KX0,KX1,KZ0,KZ1,KE,{p:.7}), S=[]; for(let i=0;i<8;i++) for(let j=0;j<4;j++) bb(S,-14+i*1.6+.06,-14+(i+1)*1.6-.06,y,y+.5,-10.4+j*1.9+.06,-10.4+(j+1)*1.9-.06,shade(pick(H.GLASS),.35)); mesh(S,m.pane); C.wall(face('x',KX1),KZ0,KZ1,.02,KE,'kalk',{}); C.wall(flip(face('x',KX0)),KZ0,KZ1,.02,KE,'kalk',{}); }

  // ---------- classroom wing: white render, stone corners, two rows of dormers in the slate ----------
  { block(WX0,WX1,WZ0,WZ1,0,WE,m.slab); [[face('z',WZ1),WX0,WX1,11],[face('x',WX1),WZ0,WZ1,3],[flip(face('z',WZ0)),WX0,WX1,11],[flip(face('x',WX0)),WZ0,WZ1,3]].forEach(([F,a,b,n],k)=>{ const P=C.spread(a+.4,b-.4,n).flatMap(s=>[0,1,2].map(f=>[s,1+f*WFL+2.0])); C.fenster(F,P,1.4,2.0,{rahmen:'sand',style:k<2?'seg':'plain',k:1,warm:.18}); C.wall(F,a,b,.02,1,'bosse',{h:.5}); C.wall(F,a,b,1,WE-.05,'kalk',{holes:C.holes(P,1.4,2.0)}); if(k<2) C.stringcourse(F,a,b,WE-.55,{h:.35,d:.36,q:ST}); });
    C.quoins(WX1,WZ1,1,WE-.7,1,1,{h:.8,l:1.2,q:ST}); C.seamroof(RF.wing); [['z+',1],['z-',1]].forEach(([s])=>{ C.gauben(RF.wing,s,[-16,-12,-8,-4,0,4],{t:.13,w:1.8,h:1.25}); C.gauben(RF.wing,s,[-14,-10,-6,-2,2],{t:.54,w:1.5,h:.8,kind:'fleder'}); }); [-13,1].forEach(x=>C.schornstein(x,-17.6,WE+4,WE+WR+1.8,{w:1.9,d:1.2})); }

  // ---------- drill tower: stone foot, white shaft with drill openings, timbered cab under a tall slate point ----------
  { const FX=face('x',TX1), FZ=face('z',TZ1), hx=[], hz=TOP.map(y=>[12.8,14.8,y+.4,y+2.0]); block(TX0,TX1,TZ0,TZ1,0,TC,m.slab); TOP.forEach((y,k)=>OZ.forEach(([a,b],i)=>{ if((k+i)%2===0||k===4) hx.push([a,b,y,y+2.4]); }));
    [[FX,TZ0,TZ1,hx],[FZ,TX0,TX1,[...hz,[11.3,13.1,0,2.9]]],[flip(face('x',TX0)),TZ0,TZ1,[]],[flip(face('z',TZ0)),TX0,TX1,[]]].forEach(([F,a,b,holes])=>{ C.wall(F,a,b,.02,3.2,'bosse',{h:.65,holes}); C.wall(F,a,b,3.2,TC-.05,'kalk',{holes}); C.stringcourse(F,a,b,3.2,{h:.35,d:.34,q:ST}); }); [[TX1,TZ1,1,1],[TX1,TZ0,1,-1],[TX0,TZ1,-1,1]].forEach(([x,z,i,j])=>C.quoins(x,z,3.5,TC-.6,i,j,{h:.8,l:1.25,q:C.SAND[2]}));
    { const B=[]; hx.forEach(([a,b,c,d])=>{ FX.bb(B,a,b,c,d,-.5,.03,[14,14,16]); FX.bb(L,a-.2,b+.2,c-.22,c,0,.42,ST); FX.bb(L,a-.2,b+.2,d,d+.25,0,.4,C.SAND[2]); }); mesh(B); C.fenster(FZ,hz.map(h=>[(h[0]+h[1])/2,(h[2]+h[3])/2]),1.9,1.6,{rahmen:'sand',k:1,warm:.2}); C.doors(FZ,12.2,1.6,2.7,{n:1,q:C.TANNE}); H.trim(FX,TZ0+.1,TZ1-.1,13.2,.42); H.trim(FZ,TX0+.1,TX1-.1,13.2,.42); }
    [TOP[1],TOP[3]].forEach(y=>{ const d1=1.6; for(let i=0;i<5;i++) FX.bb(L,TZ0+.4+i*1.16+.03,TZ0+.4+(i+1)*1.16-.03,y-.2,y,0,d1,shade(C.HOLZ[2],.2)); FX.bb(L,TZ0+.3,TZ1-.3,y-.45,y-.2,0,d1,DK); [TZ0+.4,TZ1-.4].forEach(z=>L.push([bg([TX1,y-1.6,z],[TX1+d1-.1,y-.3,z],.08,.08,4),DK])); [.55,1.1].forEach(h=>{ FX.bb(L,TZ0+.4,TZ1-.4,y+h-.05,y+h+.05,d1-.1,d1,YEL); [TZ0+.4,TZ1-.4].forEach(z=>FX.bb(L,z-.05,z+.05,y+h-.05,y+h+.05,0,d1,YEL)); }); for(let i=0;i<=4;i++) FX.bb(L,TZ0+.4+i*1.4-.05,TZ0+.4+i*1.4+.05,y,y+1.1,d1-.1,d1,YEL); });
    // cab: framed and jettied, ribbon of windows, davits for the ropes in front of it
    const o=.5; block(TX0-o,TX1+o,TZ0-o+.1,TZ1+o,TC,TE,m.slab); [[face('x',TX1+o),face('x',TX1),TZ0,TZ1],[face('z',TZ1+o),face('z',TZ1),TX0,TX1],[flip(face('x',TX0-o)),flip(face('x',TX0)),TZ0,TZ1],[flip(face('z',TZ0-o+.1)),flip(face('z',TZ0)),TX0,TX1]].forEach(([F,F0,a,b])=>{ const c=(a+b)/2,P=[-1.9,0,1.9].map(d=>[c+d,TC+2.55]); C.fachwerk(F,a-o,b+o,TC+.2,TE-.05,{step:1.9,w:.24,holes:C.holes(P,1.25,1.6)}); C.fenster(F,P,1.25,1.6,{rahmen:'holz',warm:.4}); C.vorkragung(F0,a-o,b+o,TC,o,{step:.8}); });
    const cx=(TX0+TX1)/2, cz=(TZ0+TZ1)/2; C.seamroof({...SL,kind:'tent',x:cx,z:cz,r:5.45,y:TE,h:8.6,n:4,finial:0}); C.wetterhahn(cx,TE+8.4,cz,1);
    { const D=[], y=TC+.3; [-19.6,-16.0].forEach(z=>{ D.push([bg([TX1+.4,y+.2,z],[TX1+1.95,y+.2,z],.13,.13,6),YEL],[bg([TX1+.4,y-1.2,z],[TX1+1.6,y+.1,z],.09,.09,4),YEL]); c8(D,TX1+1.9,y-.3,z,.16,.5,DK); D.push([bg([TX1+1.9,y-.2,z],[TX1+1.9,.15,z+.25],.045,.045,3),[40,38,36]]); }); D.push([bg([TX1+1.9,TOP[3]+1.2,-17.8],[TX1+1.9,.15,-17.5],.045,.045,3),[40,38,36]]); mesh(D); }
    for(let i=0;i<3;i++) bb(L,TX1+.6,TX1+3.0,0,.45,TZ0+.5+i*1.95,TZ0+2.35+i*1.95,shade([96,108,70],.15)); lamp(FZ,14.8,3.6); }

  // ---------- finish: gun on its plinth, lamps, downpipes ----------
  { const gx=17.4,gz=17.2,y0=1; bb(L,gx-2.6,gx+2.6,0,y0,gz-1.7,gz+1.7,ST); bb(L,gx-2.75,gx+2.75,y0-.15,y0,gz-1.85,gz+1.85,C.SAND[2]); [-1,1].forEach(o=>{ L.push([at(cy(.62,.62,.22,14),gx+.3,y0+.62,gz+o*1.05,PI/2),[40,40,38]],[at(cy(.3,.3,.3,10),gx+.3,y0+.62,gz+o*1.05,PI/2),OD],[bg([gx+.2,y0+.55,gz+o*.35],[gx-2.3,y0+.1,gz+o*1.1],.12,.12,4),OD]); }); bb(L,gx-.2,gx+.9,y0+.6,y0+1.2,gz-.6,gz+.6,OD); bb(L,gx+.7,gx+.8,y0+.6,y0+1.9,gz-1.0,gz+1.0,OD); L.push([bg([gx,y0+1.15,gz],[gx+2.4,y0+1.85,gz],.16,.13,10),OD],[bg([gx+2.3,y0+1.82,gz],[gx+2.6,y0+1.9,gz],.2,.2,10),[64,74,52]]);
    [-9,16.1].forEach(z=>lamp(face('x',FX1),z,FB+FL-.7)); C.downpipe(face('x',FX1),[FZ0+1.7,FZ1-1.7],.1,FE-.6,{q:[92,98,102]}); }
  mesh(L); mesh(Q,m.sign); tufts([[-20.8,21],[18.6,-12.6],[4.8,20.8]]);
} });
}
