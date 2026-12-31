// British university (gb-university), 4 × 4 tiles, finished building only: the same plan as `university`. Kept: big and small lecture halls, each a low front with a taller
// range behind, the library block, the round-lit hall in the middle where the atrium stands, the tall clock tower on the sunlit corner, the quad paths.
// British: an old college in Cotswold stone. Ranges with tall Gothic windows, buttresses and battlements, stone-slate roofs with chimney stacks; a round
// library with arches, paired columns and a pale lead dome; the tower a gate tower with corner turrets, small gilt dials and an eight-sided ogee cap.
{
const AX0=-20, AX1=-3, AZ0=-20, AZ1=4, AH0=10, ADH=2.4, AN=4;    // big lecture hall: rakes up toward -X
const BX0=-20, BX1=8, BZ0=7, BZ1=20, BH0=7, BDH=2.2, BN=3;       // small lecture hall: rakes up toward -Z
const IX0=-3, IX1=13, IZ0=-11, IZ1=7, IE=9.5, IR=12.2, IRZ=-2;  // atrium: box, eaves, ridge height, ridge line
const LX0=-3, LX1=12.5, LZ0=-20, LZ1=-11, LH=16;                 // library block
const TX0=12.5, TX1=20, TZ0=-20, TZ1=-12.5, TS=31, TC=36.4, TL=41.6; // tower: shaft top, clock stage top, lantern top
const TCX=(TX0+TX1)/2, TCZ=(TZ0+TZ1)/2, SPIRE=55;
const AXM=-11.4, AE=14, AR=4.4, BZM=13.6, BE=8.8, BR=3.9;        // taller ranges behind the two low fronts: line between them, eaves, roof rise
const RX=5, RZ=-2, RR=7.7;                                       // round library: middle, radius
const DOOR=[-4.6,-.4], DK=[40,42,44], LT=[255,226,160], K='cots';

registerBuilding({ id:'gb-university', name:'British University', role:'Researches new technology · 4 × 4 tiles', dist:116, ty:17, seed:211,

build(H){
  const C=GB(H), {flip}=C, {THREE,add,root,m,PI,cy,at,bg,bb,shade,pick,face,mesh,GEO,block,unit,tufts}=H, L=[],Q=[], FX=p=>face('x',p), FZ=p=>face('z',p);
  const par={kind:K,w:1.2,g:.85,h:1,cap:C.PORT[1]}, pf={kind:K,lights:3,butt:.8,bd:.7,pin:2.4,warm:.2};
  const roof=(x0,x1,z0,z1,y,h,ax)=>C.seamroof({x0,x1,z0,z1,y,h,ax,kind:'gable',over:.35,mat:'cotswold',fine:1,band:0,gable:'brick',gcols:C.COTS});

  // ---------- big lecture hall: battlemented front range, taller range with a stone-slate roof and three stacks ----------
  { const h=AH0+.4; block(AXM,AX1,AZ0,AZ1,0,h,m.slab); block(AX0,AXM,AZ0,AZ1,0,AE,m.slab); C.perp(FZ(AZ1),AXM,AX1,0,h,{n:2,floors:[[2.4,h-1]],...pf}); C.perp(FZ(AZ1),AX0,AXM,0,AE,{n:2,floors:[[2.4,h-1.6],[h-.4,AE-.8]],...pf,pin:0}); C.wall(FX(AX1),AZ0,AZ1,0,h,K); C.perp(FX(AXM),AZ0,AZ1,h,AE,{n:7,floors:[[h+1.2,AE-.5]],...pf,pin:0,bd:.4});
    C.wall(flip(FX(AX0)),AZ0,AZ1,0,AE,K,{bands:[7]}); C.wall(flip(FZ(AZ0)),AXM,AX1,0,h,K); C.wall(flip(FZ(AZ0)),AX0,AXM,0,AE,K); C.leadroof({x0:AXM,x1:AX1,z0:AZ0,z1:AZ1},h,{par:{...par,band:1}});
    roof(AX0,AXM,AZ0,AZ1,AE,AR,'z'); C.gablend(FZ(AZ1),(AX0+AXM)/2,AXM-AX0,AE,AR,{over:.35,n:1,round:0}); C.gablend(flip(FZ(AZ0)),(AX0+AXM)/2,AXM-AX0,AE,AR,{over:.35,n:1,round:0}); [-15,-7.5,0].forEach(z=>C.chim((AX0+AXM)/2,z,AE+AR-1,AE+AR+3,{w:1.1,d:2.8,kind:K,pots:5})); unit(-7,h+.1,-13,2.4,1.1,2.6); }

  // ---------- small lecture hall: long battlemented front, gabled range behind it with a door in the sunlit end ----------
  { const h=BH0+.5; block(BX0,BX1,BZM,BZ1,0,h,m.slab); block(BX0,BX1,BZ0,BZM,0,BE,m.slab); C.perp(FZ(BZ1),BX0,BX1,0,h,{n:8,floors:[[1.9,h-.9]],...pf}); C.perp(FX(BX1),BZM,BZ1,0,h,{n:2,floors:[[1.9,h-.9]],...pf,lights:2});
    const c=(BZ0+BZM)/2, D=[[c-1.7,c+1.7,0,5.4]]; C.archwins(FX(BX1),[[c,.2]],2.4,4.8,{cols:C.COTS,ring:C.PORT,rw:.5,warm:.6}); C.wall(FX(BX1),BZ0,BZM,0,BE,K,{holes:C.archholes([[c,.2]],2.4,4.8),bands:[6.4]}); C.wall(FZ(BZM),BX0,BX1,h,BE,K); C.wall(flip(FZ(BZ0)),BX0,BX1,0,BE,K); C.wall(flip(FX(BX0)),BZ0,BZM,0,BE,K); C.wall(flip(FX(BX0)),BZM,BZ1,0,h,K);
    C.leadroof({x0:BX0,x1:BX1,z0:BZM,z1:BZ1},h,{par:{...par,band:1}}); roof(BX0,BX1,BZ0,BZM,BE,BR,'x'); C.gablend(FX(BX1),c,BZM-BZ0,BE,BR,{over:.35,n:1,round:.9}); [-15,-6,3].forEach(x=>C.chim(x,c,BE+BR-1,BE+BR+2.8,{w:1.1,d:2.6,kind:K,pots:5})); C.oct(BX1-.2,BZ1-.2,1.05,0,h+2.6,{kind:K,cap:'ogee',ch:2.6,capc:C.LEAD}); }

  // ---------- library block: tall Gothic windows over the round hall, battlements ----------
  { const o={x0:LX0,x1:LX1,z0:LZ0,z1:LZ1}; block(LX0,LX1,LZ0,LZ1,0,LH,m.slab); C.perp(FZ(LZ1),LX0,LX1,0,LH,{n:4,floors:[[3,8],[9.6,LH-1]],...pf}); C.perp(flip(FZ(LZ0)),LX0,LX1,0,LH,{n:4,floors:[[3,8],[9.6,LH-1]],...pf,far:1}); C.wall(flip(FX(LX0)),LZ0,LZ1,AH0,LH,K); C.wall(FX(LX1),TZ1,LZ1,0,LH,K); C.leadroof(o,LH,{par:{...par,band:1}}); unit(9,LH+.1,-17.4,2.4,1.2,2.6); unit(1,LH+.1,-16.5,2,1,2.2); }

  // ---------- round library: arched foot, upper stage with paired columns, balustrade, pale lead dome with a lantern ----------
  { const n=14, y1=4.9, y2=11.2, r2=RR-.75, S=[]; block(IX0,RX,IZ0,IZ1,0,.3,m.slab); C.ringwall(RX,RZ,RR,RR,0,y1,{kind:K}); C.ringwall(RX,RZ,r2,r2,y1,y2,{kind:K});
    const spin=(a,f)=>{ const n0=root.children.length; f(); const g=H.group(RX,0,RZ); root.children.slice(n0).filter(o=>o!==g).forEach(o=>g.add(o)); g.rotation.y=a; };
    for(let i=0;i<n;i++){ const a=(i+.5)/n*2*PI, d=Math.abs(a-PI/2)<.3; spin(a,()=>{ C.archwins(FZ(RR+.03),[[0,d?.2:1.2]],d?2.1:1.7,d?4:2.9,{cols:C.COTS,ring:C.PORT,rw:.4,warm:d?1:.3,sill:d?0:1}); C.archwins(FZ(r2+.03),[[0,y1+1.2]],1.5,3.9,{cols:C.COTS,ring:C.PORT,rw:.36,warm:.25}); });
      [-.075,.075].forEach(o=>{ const t=i/n*2*PI+o, x=RX+Math.sin(t)*(r2+.42), z=RZ+Math.cos(t)*(r2+.42); S.push([bg([x,y1+.2,z],[x,y2-.5,z],.27,.22,10),C.PORT[2]],[at(GEO(.72,.35,.72),x,y1+.25,z,0,t,0),C.PORT[1]],[at(GEO(.7,.35,.7),x,y2-.45,z,0,t,0),C.PORT[1]]); }); }
    [[RR+.28,y1-.1,.45],[r2+.85,y2+.05,.55],[r2+.6,y2+1.35,.2]].forEach(([r,y,h],i)=>{ for(let k=0;k<28;k++) S.push([at(GEO(2*r*Math.tan(PI/28)-.04,h,.9),RX+Math.sin(k/14*PI)*(r-.45),y,RZ+Math.cos(k/14*PI)*(r-.45),0,k/14*PI,0),shade(C.PORT[i%2+1],.06)]); }); for(let k=0;k<56;k++){ const t=k/28*PI; S.push([at(cy(.13,.17,.9,6),RX+Math.sin(t)*(r2+.2),y2+.8,RZ+Math.cos(t)*(r2+.2)),C.PORT[k%3]]); } mesh(S);
    C.teamring(RX,RZ,r2+.42,y2-1.05,{h:.36}); add(cy(r2,r2,.3,28),m.deck,RX,y2+.3,RZ); C.ringwall(RX,RZ,6,6,y2,y2+1.7,{kind:'portland',len:1.4,h:.8}); H.dome(RX,y2+1.7,RZ,6.1,{q:C.LEAD,n:28,rows:8,sy:.82}); const R2=[]; for(let i=0;i<14;i++) for(let j=0;j<7;j++){ const p=v=>[RX+Math.sin(i/7*PI)*6.18*Math.cos(v),y2+1.7+6.18*.82*Math.sin(v),RZ+Math.cos(i/7*PI)*6.18*Math.cos(v)]; R2.push([bg(p(j/7*1.4),p((j+1)/7*1.4),.11,.11,4),shade(C.LEAD[2],.05)]); } mesh(R2);
    C.oct(RX,RZ,1.15,y2+6.4,y2+9,{kind:C.PORT,cap:'ogee',ch:1.8,capc:C.LEAD}); { const T=[]; for(let i=0;i<4;i++) bb(T,RX+RR-.3+0,RX+RR+2.1-i*.5,i*.16,(i+1)*.16,RZ-2,RZ+2,shade(C.PORT[1],.08)); mesh(T); } }

  // ---------- gate tower: ribbed shaft, corner turrets, name over the arch, dials, eight-sided belfry stage with an ogee cap ----------
  { const o={x0:TX0+.35,x1:TX1-.35,z0:TZ0+.35,z1:TZ1-.35},T=28.5,a=7.4; block(o.x0,o.x1,o.z0,o.z1,0,T,m.slab); C.faces(o).forEach(([F,s0,s1],i)=>{ const c=(s0+s1)/2, g=i===0?[[c-1.95,c+1.95,0,a]]:[]; C.perp(F,s0+.6,s1-.6,0,T,{n:2,floors:i===0?[[11.6,19.4]]:[[3,9.6],[11.6,19.4]],...pf,lights:2,pin:0,butt:.5,bd:.45,holes:[...g,[c-2.4,c+2.4,21,26.4]]}); F.bx(c-2.4,c+2.4,21,26.4,-.05,.1,m.slab); C.wall(F,c-2.4,c+2.4,21,26.4,K); C.dial(F,c,23.7,1.9); if(i<2) C.teamline(F,s0,s1,T-.9,{h:.5,d:.75}); C.stringcourse(F,s0,s1,20.6,{h:.4,d:.55}); });
    // open gate with a portcullis and the name above it
    { const F=FX(o.x1),c=TCZ,P=[]; C.archwins(F,[[c,.1]],3.1,a-.6,{cols:C.COTS,ring:C.PORT,rw:.5,glass:0,sill:0}); for(let i=0;i<6;i++) F.bb(P,c-1.3+i*.5-.06,c-1.3+i*.5+.06,2.6,5.2+Math.min(i,5-i)*.45,.1,.22,DK); [3,3.9,4.8].forEach(y=>F.bb(P,c-1.45,c+1.45,y,y+.12,.12,.24,DK)); mesh(P); C.hsign(FX(o.x1+.55),c,9.2,'COLLEGE',{size:1.14,pad:.28,bg:C.SIGNGRN}); }
    C.leadroof(o,T,{par}); [[o.x1,o.z1],[o.x1,o.z0],[o.x0,o.z1],[o.x0,o.z0]].forEach(([x,z])=>C.oct(x-Math.sign(x-TCX)*.35,z-Math.sign(z-TCZ)*.35,1.08,0,T+3,{kind:K,cap:'ogee',ch:3.4,capc:C.LEAD,bands:C.courses(0,T,7)}));
    const r=3.1, p=r*Math.cos(PI/8), y0=T+.1, y1=T+8.6; C.oct(TCX,TCZ,r,y0,y1,{kind:K,cap:'ogee',ch:9.4,capc:C.LEAD,slits:0,bands:[T+2]}); [FX(TCX+p),FZ(TCZ+p),flip(FX(TCX-p)),flip(FZ(TCZ-p))].forEach((F,i)=>C.archwins(F,[[i%2?TCX:TCZ,T+2.4]],1.5,4.9,{cols:C.COTS,ring:C.PORT,rw:.3,warm:.6})); for(let i=0;i<8;i++){ const t=(i+.5)/8*2*PI; C.pinnacle(TCX+Math.sin(t)*r,TCZ+Math.cos(t)*r,y1-.3,2.6,{r:.26,kind:K}); }
    mesh([[bg([TCX,y1+8.8,TCZ],[TCX,52.6,TCZ],.14,.06,6),C.GILTB]]); add(new THREE.SphereGeometry(.36,10,8),m.yel,TCX,52.7,TCZ); }

// ---------- quad: paths and lamp posts ----------
  { const S=[]; const path=(x0,x1,z0,z1)=>{ const nx=Math.max(1,Math.round((x1-x0)/1.5)),nz=Math.max(1,Math.round((z1-z0)/1.5)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(S,x0+i*(x1-x0)/nx+.03,x0+(i+1)*(x1-x0)/nx-.03,0,.1,z0+j*(z1-z0)/nz+.03,z0+(j+1)*(z1-z0)/nz-.03,shade([190,184,170],.16)); };
    path(IX1+3,19.6,DOOR[0]-.8,DOOR[1]+.8); path(BX1+.2,IX1+3,12.4,14.6); path(14.6,17,DOOR[1]+.8,12.4); path(BX1+.2,14.6,12.4,14.6);
    // low stone edging round the lawns and three lamp posts
    [[14.6,19.6,DOOR[1]+.8],[BX1,14.6,12.2]].forEach(([a,b,z])=>bb(S,a,b,0,.3,z-.15,z+.15,[200,194,180]));
    mesh(S); [[18.8,-7],[18.8,4.6],[11,16.8]].forEach(([x,z])=>{ add(bg([x,0,z],[x,4.4,z],.1,.07,6),m.dark); add(GEO2(.7,.22,.7),m.dark,x,4.5,z); add(GEO2(.5,.1,.5),m.lamp,x,4.36,z); });
    function GEO2(a,b,c){ return GEO(a,b,c); } }
  tufts([[19.6,19.6],[-20,20.2],[19.8,-20.2],[8.4,6.6],[13.6,-11.6]]);
} });
}
