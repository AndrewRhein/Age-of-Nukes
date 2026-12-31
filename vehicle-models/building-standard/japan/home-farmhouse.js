// Japanese thatched farmhouse (jp-home-farmhouse), 2 × 2 tiles: the same plan as `home-farmhouse`.
// Kept: the big steep-roofed house with a veranda along the sunny front, the lower kitchen wing on +Z, the slim tower on the sunny corner, a turning
// `wheel` beside it (18 spokes, same speed, so the loop closes).
// Japanese: a very steep thatched roof with rows of lit paper windows in its gable, brown cedar walls, a white kitchen with a tiled roof, a timber
// fire-watch tower with a ladder, a bell and a small tiled hat, a wooden water wheel in a stone channel in place of the wind wheel.
{
const X0=-5.2, X1=3.9, Z0=-7.6, Z1=4.6, E=4.3, RH=9.9;        // house, eaves, rise of the thatch
const WX0=-4.6, WX1=1.8, WZ1=10.6, WE=4.0;                    // kitchen wing
const TX=7.6, TZ=-7.0, TH=14.4;                               // fire-watch tower
const WHX=7.5, WHY=1.95, WHZ=-3.0, WR=1.85;                   // water wheel

registerBuilding({ id:'jp-home-farmhouse', name:'Japanese Thatched Farmhouse', role:'Steep thatched house with a fire-watch tower and water wheel · 2 × 2 tiles', dist:54, ty:6.8, seed:963,
// the water wheel turns slowly; 18 paddles, so two paddle pitches loop seamlessly
anim:{ frames:8, fps:6, run(root,t){ const g=root.getObjectByName('wheel'); if(g) g.rotation.x+=2*Math.PI*(2/18)*t; } },

build(H){
  const C=JP(H), {flip}=C, {m,at,cy,bg,bb,shade,pick,face,mesh,block,GEO,PI}=H, L=[], P=()=>shade(C.POST,.1);
  const FX=face('x',X1), FZ=face('z',Z1), BK=flip(face('x',X0)), BN=flip(face('z',Z0));
  // ---------- house: cedar walls, veranda and paper screens along the front ----------
  block(X0+.05,X1-.05,Z0+.05,Z1-.05,0,E,m.black);
  { const g=[C.engawa(FX,-7.2,-1.9,{y:.75,h:2.6,d:1.8,rh:.9,n:5,roof:0}),C.engawa(FX,.9,4.4,{y:.75,h:2.6,d:1.8,rh:.9,n:3,roof:0}),C.koshi(FX,-1.4,.4,.3,3.2,{step:.36,warm:.9})]; C.wall(FX,Z0,Z1,.02,E,'sugi',{holes:g}); C.wall(BK,Z0,Z1,.02,E,'sugi',{holes:[-5.5,-2,1.5].map(z=>C.koshi(BK,z-.9,z+.9,1.4,3.0))}); C.wall(BN,X0,X1,.02,E,'sugi',{holes:[-2.6,1].map(x=>C.koshi(BN,x-.9,x+.9,1.4,3.0))}); C.wall(FZ,X0,X1,.02,E,'sugi',{}); for(const z of [Z0+.2,-1.7,.65,Z1-.2]) FX.bb(L,z-.18,z+.18,.05,E,0,.4,P()); }
  C.gassho({x0:X0,x1:X1,z0:Z0,z1:Z1},E,RH,{ax:'x',over:1.1,verge:1.0,band:1});
  { const c=(Z0+Z1)/2, w=(Z1-Z0)/2; [X1+.3,X0-.3].forEach(x=>[-1,1].forEach(s=>{ for(let i=0;i<5;i++){ const p=t=>[x,E+RH*t-.12,c+s*(w-.12)*(1-t)]; L.push([bg(p(i/5*.97),p((i+1)/5*.97),.44,.44,4),P()]); } })); }
  C.hisashi(FX,Z0+.1,Z1-.1,E-.05,2.2,{h:.7,cols:C.THATCH,tw:.6,band:0,posts:5});
  [[.4,.5],[.8,.25]].forEach(([d,h])=>bb(L,X1+1.8,X1+1.8+d,0,h,-1.6,.6,shade(C.ISHI[2],.1)));
  // ---------- kitchen wing: white plaster over boards, silver tiles, smoke vent ----------
  { const F=face('x',WX1), Z=face('z',WZ1); block(WX0+.05,WX1-.05,Z1,WZ1-.05,0,WE,m.black); const hz=[C.koshi(Z,-3.4,.6,1.5,3.0,{step:.38,warm:.7})], hx=[C.koshi(F,8.0,9.8,1.5,3.0,{step:.38}),C.shoji(F,5.6,7.2,.2,2.7,{n:2,kick:.4})]; [[Z,WX0,WX1,hz],[F,Z1,WZ1,hx],[flip(face('x',WX0)),Z1,WZ1,[]]].forEach(([G,a,b,h])=>{ C.wall(G,a,b,.02,1.3,'yaki',{holes:h}); C.wall(G,a,b,1.3,WE,'timber',{nx:3,foot:0,rails:[],holes:h}); }); C.tileroof({x0:WX0,x1:WX1,z0:Z1-.6,z1:WZ1,y:WE,h:2.6,over:.8,verge:.65,kind:'gable',ax:'z',eave:'wood',gable:'white',band:0,tw:.72,th:.64}); C.koshiyane((WX0+WX1)/2,8.0,WE+2.1,1.3,1.9,{h:1.2,tw:.5}); }
  // ---------- fire-watch tower: four timber legs, ladder, railed lookout, bell, tiled hat ----------
  { const w=y=>1.15-.45*y/TH, A=[[1,1],[1,-1],[-1,-1],[-1,1]], pt=(k,y)=>[TX+A[k%4][0]*w(y),y,TZ+A[k%4][1]*w(y)]; for(let k=0;k<4;k++){ L.push([bg(pt(k,0),pt(k,TH),.17,.14,5),P()]); bb(L,pt(k,0)[0]-.3,pt(k,0)[0]+.3,0,.3,pt(k,0)[2]-.3,pt(k,0)[2]+.3,C.ISHI[2]); for(let y=2.2;y<TH-2;y+=2.4){ L.push([bg(pt(k,y),pt(k+1,y),.09,.09,4),shade(pick(C.SUGI),.12)],[bg(pt(k,y),pt(k+1,y+2.4>TH-1.9?TH-2.2:y+2.4),.06,.06,4),shade(C.SUGI[1],.12)]); } }
    const x=TX+1.28; [-.3,.3].forEach(o=>L.push([bg([x,0,TZ+o],[TX+.85,TH-2.2,TZ+o],.06,.06,4),P()])); for(let y=.5;y<TH-2.3;y+=.5) L.push([bg([x-.43*y/(TH-2.2),y,TZ-.3],[x-.43*y/(TH-2.2),y,TZ+.3],.04,.04,4),P()]);
    const y=TH-2.2, o={x0:TX-1.15,x1:TX+1.15,z0:TZ-1.15,z1:TZ+1.15}; for(let i=0;i<6;i++) bb(L,o.x0-.1,o.x1+.1,y-.14,y,o.z0-.1+i*.42,o.z0+.28+i*.42,shade(pick(C.SUGI),.14)); [face('x',o.x1),face('z',o.z1),flip(face('x',o.x0)),flip(face('z',o.z0))].forEach((F,i)=>{ const c=i%2?TX:TZ; for(let k=0;k<6;k++) F.bb(L,c-1.15+k*.385,c-1.15+k*.385+.34,y,y+.8,-.1,.0,shade(pick(C.SUGI),.14)); F.bb(L,c-1.2,c+1.2,y+.8,y+.9,-.14,.04,P()); }); L.push([at(cy(.2,.34,.6,10),TX,TH-.55,TZ),[96,104,92]]); C.tileroof({x0:TX-.75,x1:TX+.75,z0:TZ-.75,z1:TZ+.75,y:TH,h:1.25,over:.65,kind:'hip',tw:.5,th:.45,rs:.5,band:1,eave:'wood'}); }
  // ---------- water wheel on a stone channel, driven from a timber flume ----------
  { const g=H.group(WHX,WHY,WHZ); g.name='wheel'; const W=[], n=18; for(let k=0;k<n;k++){ const a=k/n*2*PI, b=(k+1)/n*2*PI, q=(r,t)=>[Math.cos(t)*r,Math.sin(t)*r]; for(const x of [-.42,.42]){ const [y0,z0]=q(WR,a),[y1,z1]=q(WR,b); W.push([bg([x,y0,z0],[x,y1,z1],.085,.085,4),shade(C.SUGI[1],.08)]); if(k%3===0) W.push([bg([x,0,0],[x,y0,z0],.075,.065,4),shade(C.SUGI[0],.06)]); } W.push([at(GEO(.92,.42,.06),0,Math.cos(a)*(WR-.08),Math.sin(a)*(WR-.08),a,0,0),shade(C.SUGI[2],.08)]); } W.push([at(cy(.17,.17,1.3,8),0,0,0,0,0,PI/2),C.POST]); H.add(H.merge(W),m.any,0,0,0,g);
    [-.72,.72].forEach(e=>{ bb(L,WHX+e-.13,WHX+e+.13,0,WHY+.25,WHZ-.2,WHZ+.2,P()); for(let i=0;i<5;i++) bb(L,WHX+e*1.35-.28,WHX+e*1.35+.28,0,.55,WHZ-2.4+i*.96+.02,WHZ-2.4+(i+1)*.96-.02,shade(pick(C.ISHI),.16)); }); const Wt=[]; for(let i=0;i<8;i++) bb(Wt,WHX-.62,WHX+.62,.05,.3,WHZ-2.4+i*.6+.01,WHZ-2.4+(i+1)*.6-.01,shade([84,142,150],.18)); mesh(Wt,m.pane); }
  { const G=[]; [[5.9,3.0],[6.6,4.0],[3.2,6.4]].forEach(([x,z])=>H.bush(G,x,0,z,.5,.8,.4,4)); mesh(G,m.leaf); } mesh(L);
}});
}
