// Thatched farmhouse (gb-home-farmhouse), 2 × 2 tiles, finished building only: the same plan as `home-farmhouse`. Kept: tall main block with twin gables on the sunlit
// front over a full-length porch, the lower kitchen wing on the shaded side, a chimney on the far gable, the windpump with its turning `wheel` and tank.
// British: a Cotswold house in honey rubble under deep thatch with a cut ridge, stone-framed windows, stone slates on the porch, a dry-stone garden wall.
{
const X0=-5, X1=4, Z0=-8, Z1=5, E=8.3, RI=5.3, CG=[[-4.6,1.9],[2.2,1.9]], CR=3.3, TH=[[122,106,82],[110,95,72],[134,117,92],[98,84,64]];      // main block, eaves, rise; twin gables: middle, half width, rise
const WX0=-4.3, WX1=1.5, WZ1=11.6, WE=4.9, WR=3.3;                                      // kitchen wing
const PX=6.7, PZ0=-7.9, PZ1=4.9, PY=4.9, PY1=3.9, DOOR=-1.2, CHT=15.6;                   // porch, front door, chimney top
const WP=[7.7,-6.6], WPH=16.4, WPB=1.15, WPT=.32, GALV=[[176,182,184],[164,170,172],[188,192,194]];   // windpump as in `home-farmhouse`
registerBuilding({ id:'gb-home-farmhouse', name:'Thatched Farmhouse', role:'Cotswold country house with porch and windpump · 2 × 2 tiles', dist:54, ty:6.8, seed:963,
anim:{ frames:8, fps:6, run(root,t){ const g=root.getObjectByName('wheel'); if(g) g.rotation.x+=2*Math.PI*(2/18)*t; } },
build(H){
  const C=GB(H), {flip}=C, {m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,bush,PI}=H, L=[], Q=[], ST=[[226,204,154],[218,194,142]], BRN=[96,72,48];
  // stone-mullioned casement with a drip stone
  const win=(F,s,y0,w,h,n=2)=>{ H.glaze(F,s-w/2,s+w/2,y0,y0+h,n*2,3,{warm:.12,fr:0,d:.05}); for(let i=0;i<=n;i++){ const p=s-w/2+w*i/n; F.bb(L,p-.09,p+.09,y0,y0+h,0,.24,shade(ST[0],.06)); } F.bb(L,s-w/2-.2,s+w/2+.2,y0-.22,y0,0,.34,shade(ST[1],.06)); F.bb(L,s-w/2-.32,s+w/2+.32,y0+h,y0+h+.24,0,.4,shade(ST[0],.06)); return [s-w/2-.05,s+w/2+.05,y0-.1,y0+h+.1]; };
  const slope=(c,hw,y,h)=>s=>y+h*(1-Math.abs(s-c)/hw)-.25;
  const FX=face('x',X1), FZ=face('z',Z1), NZ=flip(face('z',Z0)), BX=flip(face('x',X0)), mx=(X0+X1)/2;
  block(X0,X1,Z0,Z1,0,E,m.slab);
  { const hs=[[DOOR-.75,DOOR+.75,0,3.5],...[-6.3,-3.9,1.2,3.6].map(z=>win(FX,z,1.5,1.4,1.9)),...CG.map(([c])=>win(FX,c,5.8,2.1,2.2,3)),win(FX,DOOR,5.9,1.2,1.7)]; C.wall(FX,Z0,Z1,0,E,'cots',{len:.8,h:.36,holes:hs});
    CG.forEach(([c,w])=>{ const x1=X1+.95, F=face('x',x1); block(X1-.5,x1,c-w,c+w,5.0,E,m.slab); const h2=win(F,c,5.8,2.1,2.3,3); C.wall(F,c-w,c+w,5.0,E+CR,'cots',{len:.8,h:.36,holes:[h2],top:slope(c,w+.35,E,CR)}); C.prism(L,F,[[c-w,E-.1],[c+w,E-.1],[c,E+CR-.5]],-.5,-.02,[90,76,52]); [[face('z',c+w)],[flip(face('z',c-w))]].forEach(([G])=>C.wall(G,X1,x1,5,E,'cots',{len:.5,h:.36})); F.bb(L,c-w,c+w,4.95,5.15,0,.16,ST[1]); });
    C.wall(BX,Z0,Z1,0,E,'cots',{len:.8,h:.36,holes:[-5,-1.5,2].map(z=>win(BX,z,5.4,1.5,1.8))}); [[FZ,1],[NZ,0]].forEach(([F,k])=>{ const w=[win(F,mx,9.0,1.5,1.5),...(k?[win(F,2.9,5.6,1.1,1.8)]:[win(F,2.6,1.8,1.2,1.8)])]; C.wall(F,X0,X1,0,E+RI,'cots',{len:.8,h:.36,holes:w,top:slope(mx,5.2,E,RI)}); C.prism(L,F,[[X0,E-.1],[X1,E-.1],[mx,E+RI-.6]],-.6,-.02,[90,76,52]); }); }
  C.thatch({x0:X0,x1:X1,z0:Z0+.3,z1:Z1-.3,y:E-.25,h:RI+.4,over:.62,ax:'z',hip:.0,band:0,cols:TH}); CG.forEach(([c,w])=>C.thatch({x0:mx+.6,x1:X1+.85,z0:c-w,z1:c+w,y:E-.05,h:CR+.55,over:.42,ax:'x',hip:0,band:0,cols:TH}));
  // ---------- kitchen wing ----------
  { const F=face('x',WX1), G=face('z',WZ1), c=(WX0+WX1)/2, hw=(WX1-WX0)/2; block(WX0,WX1,Z1,WZ1,0,WE,m.slab); C.wall(F,Z1,WZ1,0,WE,'cots',{len:.8,h:.36,holes:[win(F,9.0,1.6,1.5,1.8),[6.1,7.4,0,3]]}); F.bb(L,6.2,7.3,0,2.9,.02,.16,C.DGREEN); [6.1,7.4].forEach(s=>F.bb(L,s-.14,s+.14,0,3,0,.26,ST[0])); F.bb(L,5.9,7.6,2.9,3.2,0,.36,ST[1]); C.wall(G,WX0,WX1,0,WE+WR,'cots',{len:.8,h:.36,holes:[win(G,c,1.6,2.3,1.9,3),win(G,c,5.1,1.2,1.3)],top:slope(c,hw+.6,WE,WR)}); C.prism(L,G,[[WX0,WE-.1],[WX1,WE-.1],[c,WE+WR-.5]],-.6,-.02,[90,76,52]); C.wall(flip(face('x',WX0)),Z1,WZ1,0,WE,'cots',{len:.8,h:.36});
    C.thatch({x0:WX0,x1:WX1,z0:Z1-.2,z1:WZ1-.3,y:WE-.2,h:WR+.4,over:.6,ax:'z',hip:0,band:0,cols:TH}); C.teamline(F,Z1+.1,WZ1-.1,WE-.62,{h:.24,d:.18}); }
  // ---------- porch: stone slates on oak posts and dwarf walls ----------
  { const F=face('x',PX); C.surf(C.quadmap([PX+.35,PY1-.1,PZ1+.2],[PX+.35,PY1-.1,PZ0-.2],[X1+.1,PY,PZ0-.2],[X1+.1,PY,PZ1+.2]),18,5,{cols:C.COTSR,stag:1,v:.24,mid:p=>[p[0],0,p[2]],lap:.1}); F.bb(L,PZ0,PZ1,PY1-.45,PY1-.15,-.3,-.02,BRN); C.teamline(face('x',PX-.05),PZ0,PZ1,PY1-.3,{h:.22,d:.12});
    [-7.7,-4.9,-2.3,-.1,2.4,4.7].forEach(z=>{ bb(L,PX-.35,PX-.08,.9,PY1-.3,z-.14,z+.14,shade(BRN,.12)); [-1,1].forEach(e=>L.push([bg([PX-.2,PY1-1.1,z],[PX-.2,PY1-.35,z+e*.7],.07,.07,4),BRN])); }); [[PZ0,-2.3],[-.1,PZ1]].forEach(([a,b])=>{ block(PX-.45,PX,a,b,0,.9,m.slab); C.wall(F,a,b,0,.95,'cots',{len:.6,h:.3}); for(let i=0;i<8;i++) bb(L,PX-.52,PX+.14,.95,1.08,a+(b-a)*i/8+.02,a+(b-a)*(i+1)/8-.02,shade(ST[1],.12)); }); for(const G of [face('z',PZ1),flip(face('z',PZ0))]) C.wall(G,X1,PX,0,.95,'cots',{len:.6,h:.3});
    for(let i=0;i<4;i++) for(let j=0;j<9;j++) bb(L,X1+i*.65+.02,X1+(i+1)*.65-.02,0,.16,PZ0+j*1.42+.02,PZ0+(j+1)*1.42-.02,shade([188,172,136],.16)); FX.bb(L,DOOR-.62,DOOR+.62,.1,3.0,.02,.16,shade(C.DGREEN,.1)); [-.75,.75].forEach(o=>FX.bb(L,DOOR+o-.14,DOOR+o+.14,0,3.1,0,.28,ST[0])); FX.bb(L,DOOR-.95,DOOR+.95,3.1,3.45,0,.38,ST[1]); }
  // ---------- chimneys ----------
  C.chim(mx,Z0+.5,E+3.2,CHT,{w:2.1,d:1.15,pots:3,kind:'cots'}); C.chim(mx,Z1-.7,E+3.6,CHT-.4,{w:1.6,d:1.0,pots:2,kind:'cots'}); C.chim((WX0+WX1)/2,WZ1-1.0,WE+2,WE+WR+2.4,{w:1.2,d:.95,pots:2,kind:'cots'});
  // ---------- windpump on the sunny corner, with its tank ----------
  { const [x,z]=WP, b=WPB, t=WPT, G=[], lv=n=>n/7*WPH, wd=y=>b+(t-b)*y/WPH, C=[[1,1],[1,-1],[-1,-1],[-1,1]];
    C.forEach(([i,j])=>{ G.push([bg([x+i*b,0,z+j*b],[x+i*t,WPH,z+j*t],.07,.07,4),GALV[0]]); bb(G,x+i*b-.22,x+i*b+.22,0,.35,z+j*b-.22,z+j*b+.22,[170,168,162]); });
    for(let n=1;n<=7;n++){ const y=lv(n),w=wd(y),y0=lv(n-1),w0=wd(y0); C.forEach(([i,j],k)=>{ const [p,q]=C[(k+1)%4]; G.push([bg([x+i*w,y,z+j*w],[x+p*w,y,z+q*w],.045,.045,4),GALV[1]],[bg([x+i*w0,y0,z+j*w0],[x+p*w,y,z+q*w],.03,.03,4),GALV[2]],[bg([x+p*w0,y0,z+q*w0],[x+i*w,y,z+j*w],.03,.03,4),GALV[2]]); }); }
    bb(G,x-.55,x+.55,WPH-.1,WPH+.05,z-.55,z+.55,[150,154,156]); for(let k=0;k<8;k++) G.push([bg([x,WPH-6+k*.75,z+.42],[x,WPH-6+k*.75,z+.62],.03,.03,4),GALV[0]]);
    // head, wheel facing +X, tail vane with the team band
    const hy=WPH+.75; bb(G,x-.4,x+.6,WPH+.05,hy+.25,z-.28,z+.28,[90,96,100]); G.push([bg([x+.6,hy,z],[x+1.05,hy,z],.14,.14,8),[70,74,78]]);
    const W=[]; for(let k=0;k<18;k++){ const a=k/18*PI*2; W.push([at(GEO(.06,1.5,.34),x+1.1,hy+Math.cos(a)*1.25,z+Math.sin(a)*1.25,a,.0,0),shade(GALV[2],.1)]); } for(const r of [.55,1.95]){ for(let k=0;k<18;k++){ const a=k/18*PI*2,a2=(k+1)/18*PI*2; W.push([bg([x+1.1,hy+Math.cos(a)*r,z+Math.sin(a)*r],[x+1.1,hy+Math.cos(a2)*r,z+Math.sin(a2)*r],.035,.035,4),GALV[1]]); } }
    { const g=H.group(x+1.1,hy,z); g.name='wheel'; const M=H.merge(W); M.translate(-(x+1.1),-hy,-z); H.add(M,m.any,0,0,0,g); } G.push([at(cy(.22,.22,.3,10),x+1.12,hy,z,0,0,PI/2),[60,62,64]]);
    G.push([bg([x-.4,hy,z],[x-3.0,hy+.2,z],.06,.06,4),[80,84,88]]); bb(G,x-3.9,x-2.5,hy-.55,hy+.75,z-.04,z+.04,[214,218,220]); mesh(G);
    { const T=face('z',z+.05),V=[]; T.bb(V,x-3.85,x-2.55,hy+.1,hy+.3,0,.06,[1,1,1]); T.bb(V,x-3.85,x-2.55,hy+.1,hy+.3,-.14,-.08,[1,1,1]); H.add(H.merge(V.map(e=>e[0])),m.team); H.bx(x-.6,x+.6,WPH-.08,WPH+.0,z-.6,z+.6,m.team); }
    // pump rod, pump head, galvanised stock tank
    L.push([bg([x,1.1,z],[x,WPH,z],.04,.04,4),[70,74,78]]); bb(L,x-.25,x+.25,0,1.4,z-.25,z+.25,C.DGREEN); L.push([bg([x,1.0,z+.2],[x,1.0,z+1.6],.07,.07,6),[70,74,78]]);
    const S=[]; for(let k=0;k<16;k++){ const a=k/16*PI*2; S.push([at(GEO(.42,.85,.08),x+Math.cos(a)*1.2,.43,z+2.6+Math.sin(a)*1.2,0,-a+PI/2,0),shade(pick(GALV),.12)]); } mesh(S); H.add(cy(1.18,1.18,.75,16),m.black,x,.4,z+2.6); H.add(cy(1.25,1.25,.08,16),m.steel,x,.86,z+2.6); H.add(cy(1.1,1.1,.04,16),m.signG,x,.72,z+2.6); }
  // ---------- dry-stone wall round the front garden ----------
  { const run=(x0,x1,z0,z1)=>{ block(x0,x1,z0,z1,0,.95,m.slab); C.faces({x0,x1,z0,z1}).forEach(([F,a,b])=>C.wall(F,a,b,0,1,'cots',{len:.5,h:.25,v:.32})); const lx=x1-x0>z1-z0,n=Math.round((lx?x1-x0:z1-z0)/.3); for(let i=0;i<n;i++){ const a=i/n,b=(i+1)/n; lx?bb(L,x0+(x1-x0)*a+.02,x0+(x1-x0)*b-.02,1,1.3+H.R()*.08,z0-.04,z1+.04,shade(pick(C.COTS),.26)):bb(L,x0-.04,x1+.04,1,1.3+H.R()*.08,z0+(z1-z0)*a+.02,z0+(z1-z0)*b-.02,shade(pick(C.COTS),.26)); } }; run(6.3,6.75,5.2,11.9); run(3.0,6.3,11.45,11.9); }
  [[5.3,5.9],[5.4,7.4],[5.2,9.2],[4.2,10.4]].forEach(([x,z])=>bush(L,x,.1,z,.8,.8,.6,8)); mesh(L); if(Q.length) mesh(Q,m.leaf);
} });
}
