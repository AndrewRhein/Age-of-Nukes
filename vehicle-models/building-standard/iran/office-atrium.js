// Iranian atrium office (ir-office-atrium), 3 × 3 tiles: the same plan as `office-atrium`. Kept: the tall slab at the back, the lower slab on the shaded
// street, the glass atrium between them whose roof slopes down to the sunlit street, the lift core that closes it at the back and rises over all, the
// low pavilion in the front corner.
// Iranian: the tall slab is a wall of sea-green glass with one giant pointed arch cut right through it, its frame and hollow covered in tile; the lift core
// is a brick wind tower; the lower slab is travertine in deep pointed bays; the pavilion stands under three turquoise vaults.
{
// ---------- shared by every state (metres) ----------
const GF=5.2, FH=3.9, lvl=i=>i?GF+(i-1)*FH:0;         // ground storey, upper storey, floor level of storey i
const NN=13, NS=8, EN=lvl(NN), ES=lvl(NS);            // storeys: tall slab, lower slab; their roofs 52.0 and 32.5
const N={x0:-17,x1:17,z0:-15,z1:-5.5}, S={x0:-17,x1:5,z0:5.5,z1:14.8}, K0={x0:-17,x1:-11,z0:-5.5,z1:.5}, KH=61, P={x0:5,x1:17,z0:5.5,z1:14.8}, PH=8.4;
const AX=3.6, AW=15, AH=45.5, AR=9.5, FR=2.1;         // the giant arch: middle, width, tip, rise; width of its tiled frame
const A={xa:-11,ya:27,xb:16.4,yb:6.6}, ys=x=>A.ya+(x-A.xa)*(A.yb-A.ya)/(A.xb-A.xa);   // glass roof: top edge at the core, foot at the street
const SEA=[[40,84,92],[52,104,110],[30,68,78],[70,128,130],[26,58,70],[46,94,100]];
const RF={ n:{kind:'flat',...N,y:EN,over:.4,p:1.0,ax:'x',bh:.45}, s:{kind:'flat',...S,y:ES,over:.4,p:.95,ax:'x',bh:.42} };
// ---------- helpers shared by the Iranian offices (same text) ----------
const office=H=>{
  const C=IR(H), {THREE,m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,add,lattice,R,J}=H, flip=C.flip, DK=[52,60,66];
  // window holes for a burnt wall: nx by ny openings, each fx by fy of its cell
  const gaps=(s0,s1,y0,y1,nx,ny,fx=.62,fy=.6)=>{ const o=[],e=(s1-s0)/nx,f=(y1-y0)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) o.push([s0+(i+.5-fx/2)*e,s0+(i+.5+fx/2)*e,y0+(j+.5-fy/2)*f,y0+(j+.5+fy/2)*f]); return o; };
  // everything fn draws, turned and moved as one piece
  const tip=(fn,p,r,o='YXZ')=>{ const n=H.root.children.length; fn(); const g=H.group(...p); H.root.children.slice(n).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.set(...r,o); return g; };
  // rubble never dips under the ground; y lifts it onto a plinth
  const rub=(x0,x1,z0,z1,h,n,{y=0,...o}={})=>{ const k=H.root.children.length; H.rubble(x0,x1,z0,z1,h,n,o); const b=new THREE.Box3(),K=H.root.children.slice(k); K.forEach(c=>b.expandByObject(c)); const d=Math.max(0,-b.min.y); K.forEach(c=>c.position.y+=d+y); };
  // tower crane; jib runs from the mast along [ux,uz] for `len`
  const crane=(X,Z,top,[ux,uz],len,load=.6)=>{ const A=[],Y=[222,160,38],b=(u0,u1,y0,y1,w,q)=>ux?bb(A,X+Math.min(u0*ux,u1*ux),X+Math.max(u0*ux,u1*ux),y0,y1,Z-w,Z+w,q):bb(A,X-w,X+w,y0,y1,Z+Math.min(u0*uz,u1*uz),Z+Math.max(u0*uz,u1*uz),q),p=(u,y)=>[X+u*ux,y,Z+u*uz]; lattice(A,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.8,Y,.13); lattice(A,p(-4.6,top+1),p(len,top+1),ux?[0,0,1]:[1,0,0],[0,1,0],.6,Y,.11); bb(A,X-1.4,X+1.4,0,.6,Z-1.4,Z+1.4,[140,138,130]); b(-4.8,-2.6,top,top+1.8,1,[200,200,196]); b(.2,1.3,top-.5,top+1.2,.6,Y); A.push([bg(p(-3.4,top+1.6),p(0,top+4.2),.06,.06,4),DK],[bg(p(len*.7,top+1.6),p(0,top+4.2),.06,.06,4),DK],[bg([X,top+1.4,Z],[X,top+4.3,Z],.16,.1,6),Y]); const l=len*load; A.push([bg(p(l,top+.5),p(l,top-5),.06,.06,4),[40,40,40]]); b(l-1,l+1,top-6.2,top-5,.8,shade(C.CREAM[0],.1)); mesh(A); add(cy(.24,.24,.4,8),m.team,...p(-3.7,top+2)); };
  // yellow climbing form round the head of a concrete core
  const form=(o,y0,y1)=>{ const L=[]; block(o.x0+.1,o.x1-.1,o.z0+.1,o.z1-.1,y0,y1,m.black); [[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]].forEach(([F,a,b])=>{ const n=Math.max(2,Math.round((b-a)/1.15)); for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.03,a+(b-a)*(i+1)/n-.03,y0,y1,-.05,.22,shade([222,160,38],.16)); F.bb(L,a-.3,b+.3,y0+.4,y0+.62,.2,.36,DK); F.bb(L,a-.3,b+.3,y1-.7,y1-.48,.2,.36,DK); F.bb(L,a-.7,b+.7,y0-.4,y0-.15,0,.95,shade([176,140,90],.2)); }); C.paving(L,o,y1-.05,y1+.1,{t:1.3,cols:[[222,160,38],[208,148,34]],v:.12}); mesh(L); };
  // pallets of stone or blocks, a bundle of bars
  const pallet=(x,z,y,cols)=>{ const L=[]; bb(L,x-1.1,x+1.1,y,y+.15,z-1.1,z+1.1,[176,140,90]); for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,x-1.05+i*.71,x-.38+i*.71,y+.17+k*.52,y+.66+k*.52,z-1.04+j*1.05,z-.02+j*1.05,shade(pick(cols),.14)); mesh(L); };
  const bars=(x,z,y,l=6)=>{ const L=[]; for(let k=0;k<4;k++) for(let i=0;i<6;i++) bb(L,x+i*.24,x+.1+i*.24,y+.3+k*.2,y+.42+k*.2,z,z+l,shade(C.REBAR,.3)); [.2,.8].forEach(t=>bb(L,x-.3,x+1.7,y,y+.3,z+l*t-.15,z+l*t+.15,[150,116,74])); mesh(L); };
  // floor plates left hanging in a burnt frame
  const plates=(o,lv,keep=.6,cols)=>{ const L=[],q=cols||C.soot(C.CONCS),nx=Math.max(2,Math.round((o.x1-o.x0)/3.4)),nz=Math.max(2,Math.round((o.z1-o.z0)/3.4)),w=(o.x1-o.x0)/nx,d=(o.z1-o.z0)/nz; lv.forEach((y,k)=>{ for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) if(R()<keep-k*.03) L.push([at(GEO(w-.1,.34,d-.1),o.x0+(i+.5)*w,y-.2+J(.25),o.z0+(j+.5)*d,J(.09),0,J(.09)),shade(pick(q),.2)]); }); mesh(L); };
  // burnt posts of the frame, all round
  const posts=(o,nx,nz,hf,w=.5,cols)=>{ const L=[],q=cols||C.soot(C.CONCS); for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){ if(i%nx&&j%nz) continue; const x=o.x0+(o.x1-o.x0)*i/nx,z=o.z0+(o.z1-o.z0)*j/nz,h=hf(x,z)+J(1.6); for(let y=0;y<h;y+=3) bb(L,x-w/2,x+w/2,y,Math.min(h,y+3)-.03,z-w/2,z+w/2,shade(pick(q),.2)); [-1,1].forEach(e=>L.push([bg([x+e*.12,h-.2,z],[x+e*.12+J(.7),h+.9,z+J(.7)],.05,.04,4),C.REBAR])); } mesh(L); };
  const mast=(x,z,y,h)=>{ const L=[]; L.push([bg([x,y,z],[x,y+h,z],.14,.05,7),[214,218,218]]); [.45,.62,.78].forEach((t,k)=>[[1,0],[0,1]].forEach(([a,b])=>{ const r=1-k*.22; L.push([bg([x-a*r,y+h*t,z-b*r],[x+a*r,y+h*t,z+b*r],.05,.05,4),[190,196,198]]); })); mesh(L); add(new THREE.SphereGeometry(.2,8,6),m.flame,x,y+h+.15,z); };
  const inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g});
  const sides=o=>[[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]];
  return {sides,C,flip,gaps,tip,rub,crane,form,pallet,bars,plates,posts,mast,inn};
};
const kit=H=>{
  const O=office(H), {C,flip,sides}=O, {m,mesh,bb,bg,at,GEO,shade,pick,face,block,glaze,add,R,THREE}=H;
  const hd=C.headline('persian',AW,AH,AR), FX0=AX-AW/2-FR, FX1=AX+AW/2+FR, FT=AH+FR+.5, inA=(x,y)=>Math.abs(x-AX)<AW/2&&y<hd.yy(x-AX), inF=(x,y)=>x>FX0&&x<FX1&&y<FT;
  const top0=x=>x<K0.x1?ES-6:Math.abs(x)<=A.xb?ys(Math.max(A.xa,Math.min(A.xb,x)))-.6:0;
  // one long front of the tall slab: panes between cream floor lines and slim fins, left out where the arch and its frame are. to: how far up
  const long=(F,near,{glass=1,to=EN-.3,cols=C.TRAV}={})=>{ const G=[],L=[],n=20,e=(N.x1-N.x0)/n,k=NN; for(let j=0;j<k;j++){ const y0=lvl(j),y1=Math.min(EN-.3,lvl(j+1)); if(y1>to+.1) break; for(let i=0;i<n;i++){ const a=N.x0+i*e,b=a+e,c=(a+b)/2; if(near&&y1<top0(c)) continue; const p=y0>FT-.2?[a,b]:a<FX0&&b>FX0?[a,FX0]:a<FX1&&b>FX1?[FX1,b]:[a,b]; if(inF((p[0]+p[1])/2,(y0+y1)/2)){ if(y1<=FT||y0>=FT) { if(y0<FT) continue; } else { if(glass) F.bb(G,p[0]+.05,p[1]-.05,FT+.1,y1-.3,.02,.14,shade(pick(SEA),.28)); F.bb(L,a,b,y1-.26,y1+.2,0,.42,shade(pick(cols),.07)); continue; } }
        if(p[1]-p[0]<.15) continue; if(glass) for(let v=0;v<2;v++) F.bb(G,p[0]+.05,p[1]-.05,y0+.25+v*(y1-y0-.45)/2,y0+.19+(v+1)*(y1-y0-.45)/2,.02,.14,shade(R()<.09?H.WARM[1]:pick(SEA),.28)); F.bb(L,p[0]+.01,p[1]-.01,y1-.26,y1+.2,0,.42,shade(pick(cols),.07)); if(p[0]===a&&i%2===0) F.bb(L,a-.16,a+.16,y0+.2,y1-.26,0,.36,shade(pick(cols),.07)); } } if(G.length) mesh(G,m.pane); mesh(L); };
  // solid body of the tall slab with the arch left open
  const bodyN=(to=EN,mt=m.black)=>{ block(N.x0+.05,AX-AW/2-.02,N.z0+.05,N.z1-.05,0,to,mt); block(AX+AW/2+.02,N.x1-.05,N.z0+.05,N.z1-.05,0,to,mt); const n=30,w=AW/n; for(let i=0;i<n;i++){ const a=AX-AW/2+i*w,y=Math.max(hd.yy(a-AX),hd.yy(a+w-AX),i===14||i===15?AH:0)+.08; if(to>y+.1) block(a,a+w,N.z0+.05,N.z1-.05,y,to,mt); } };
  // tile of the arch: rectangular frame and corners on both fronts, the hollow lined all round. share: how high it is laid
  const archtile=({share=1,burnt=0,keep=null,far=1,cut=null}={})=>{ const yt=FT*share,on=keep||((u,v)=>v<yt), RB=[], back=(F,a,b,u,v)=>{ if(cut) v=Math.min(v,cut((a+b)/2)-1.4); if(v<=u) return; const w=Math.min(v,yt); if(w>u) F.bx(a,b,u,w,0,.1,m.black); if(share<1&&v>yt) for(let y=Math.max(u,yt);y<v-.05;y+=.9) F.bb(RB,a+.01,b-.01,y+.02,Math.min(v,y+.9)-.02,0,.16+R()*.04,shade(pick(C.RAW),.16)); }; [[face('z',N.z1),1],...(far?[[flip(face('z',N.z0)),0]]:[])].forEach(([F,near])=>{ const M=C.fmap(F,.12),PL=[],n=24,w=AW/n,y1=FT-FR*.62; back(F,FX0,AX-AW/2,0,FT); back(F,AX+AW/2,FX1,0,FT); for(let i=0;i<n;i++){ const a=AX-AW/2+i*w,b=a+w; back(F,a,b,Math.max(hd.yy(a-AX),hd.yy(b-AX))+.05,FT); PL.push([[a,hd.yy(a-AX)],[b,hd.yy(b-AX)],[b,y1],[a,y1]]); }
        const bo=FR*.62; [[FX0+bo,AX-AW/2],[AX+AW/2,FX1-bo]].forEach(([a,b])=>PL.push([[a,0],[b,0],[b,y1],[a,y1]])); C.tiles(M,{polys:PL.map(q=>q),box:[FX0+bo,FX1-bo,0,y1]},{pat:'star',size:3.1,burnt,on}); [[FX0,FX0+bo],[FX1-bo,FX1]].forEach(([a,b])=>C.tiles(M,[a,b,0,y1],{pat:'chain',size:bo,nx:1,k:.06,burnt,on})); C.tiles(M,[FX0,FX1,y1,FT],{pat:'chain',size:bo,ny:1,k:.06,burnt,on});
        const L=[],T=[],q=()=>shade(burnt?pick(C.soot(C.CREAM)):pick(C.CREAM),.05),ln=(a,b,u,v)=>{ if(!on((a+b)/2,(u+v)/2)) return; F.bb(L,a,b,u,v,0,.5,q()); }; for(let i=0;i<12;i++){ const u=FT*i/12,v=FT*(i+1)/12-.02; [FX0,FX1].forEach(s=>ln(s-.22,s+.22,u,v)); [FX0+bo,FX1-bo].forEach(s=>v<y1&&ln(s-.13,s+.13,u,v)); } for(let i=0;i<9;i++){ const a=FX0+(FX1-FX0)*i/9,b=FX0+(FX1-FX0)*(i+1)/9-.02; ln(a,b,FT-.05,FT+.4); ln(a,b,y1-.13,y1+.13); }
        if(!burnt&&share===1){ C.ringbars(L,F,AX,0,hd,AW,{rw:.9,d:.75,cols:C.CREAM,n:28}); C.ringbars(T,F,AX,0,hd,AW,{rw:.6,d:.5,cols:[C.TURQ[1],C.TURQ[2]],n:28,o:-.6}); } mesh(L); if(T.length) mesh(T,C.TM()); });
      if(RB.length) mesh(RB,C.BM());
      // hollow: u runs up one jamb, over the arch and down the other, v through the slab
      const pts=[[AX-AW/2,0],[AX-AW/2,hd.hr]]; for(let i=1;i<=28;i++){ const o=-Math.cos(Math.PI*i/28)*AW/2; pts.push([AX+o,hd.yy(o)]); } pts.push([AX+AW/2,0]); const U=[0]; for(let i=1;i<pts.length;i++) U.push(U[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])); const M2=(u,v,k)=>{ let i=1; while(i<U.length-1&&u>U[i]) i++; const t=(u-U[i-1])/(U[i]-U[i-1]),x=pts[i-1][0]+(pts[i][0]-pts[i-1][0])*t,y=pts[i-1][1]+(pts[i][1]-pts[i-1][1])*t,dx=AX-x,dy=hd.hr*.6-y,l=Math.hypot(dx,y>hd.hr?dy:0)||1; return [x+dx/l*(k+.03),y+(y>hd.hr?dy/l*(k+.03):0),v]; };
      C.tiles(M2,[0,U[U.length-1],N.z0+.1,N.z1-.05],{pat:'lattice',size:3.0,burnt,on:(u,v)=>{ const y=M2(u,v,0)[1]; return on(u<U[U.length-1]/2?AX-AW/2:AX+AW/2,y); }}); };
  const short=(o={})=>[face('x',N.x1),flip(face('x',N.x0))].forEach((F,i)=>{ if(i&&o.near) return; C.eggcrate(F,N.z0+.2,N.z1-.2,.05,(o.to||EN)-.35,{nx:3,ny:o.ny||NN,d:.5,t:.55,sill:.2,cols:C.TRAV,glass:o.glass??1,tile:o.raw?0:1,ring:o.raw?null:C.CREAM,warm:.16}); });
  const slabN=(o={})=>{ bodyN(o.to||EN); long(face('z',N.z1),1,o); long(flip(face('z',N.z0)),0,o); short(o); };
  // lower slab: travertine, ground arcade, seven storeys of deep pointed bays
  const slabS=({glass=1,raw=0,to=ES}={})=>{ const cols=raw?C.CONCS:C.TRAV,k={cols,glass,tile:raw?0:1,ring:raw?null:C.CREAM,d:.75,t:.6,warm:.15},ny=Math.round((to-GF)/FH); block(S.x0+.05,S.x1-.05,S.z0+.05,S.z1-.05,0,to,m.black); [[face('z',S.z1),S.x0,S.x1,6,1],[face('x',S.x1),S.z0,S.z1,3,0],[flip(face('x',S.x0)),S.z0,S.z1,3,1],[flip(face('z',S.z0)),S.x0,S.x1,6,0]].forEach(([F,a,b,nx,g],i)=>{ if(g) C.eggcrate(F,a,b,.05,GF,{...k,nx,ny:1,sill:0}); if(i===3) return C.wall(F,a,b,.05,to-.3,'trav',{k:1.2,cols}); C.eggcrate(F,a,b,i===1?PH+1.8:GF,to-1.3,{...k,nx,ny:i===1?ny-1:ny}); if(!raw) C.frieze(C.off(F,.35),a,b,to-.75,{h:.9,d:.2}); }); { const L=[]; [[S.x1,S.z1],[S.x0,S.z1]].forEach(([x,z])=>{ for(let y=0;y<to-1.4;y+=2.6) bb(L,x>0?x-.1:x-.75,x>0?x+.75:x+.1,y+.02,Math.min(to-1.3,y+2.58),z-.1,z+.75,shade(pick(cols),.07)); }); mesh(L); } };
  // the lift core as a wind tower; rises over the tall slab
  const core=(o={})=>C.badgir((K0.x0+K0.x1)/2,(K0.z0+K0.z1)/2,KH,{w:6,d:6,kind:'buff',slots:3,head:.2,k:1.5,...o});
  const shaft=(o={})=>{ const X=face('x',K0.x1); for(let y=34;y<KH*.8-3;y+=5.4) C.lattice(X,(K0.z0+K0.z1)/2,y+1.7,2.6,3.2,{q:C.TURQ,fq:C.CREAM,size:1.3}); };
  // sloping glass roof with its walnut ribs, and the glass front of pointed arches at its foot
  const slope=({panes=1,upto=1,front:fr=1}={})=>{ const dx=A.xb-A.xa,dy=A.yb-A.ya,l=Math.hypot(dx,dy),an=Math.atan2(dy,dx),z0=N.z1+.5,z1=S.z0-.1,rows=26,cols=8,du=l/rows,dw=(z1-z0)/cols,G=[],L=[],put=(g,t,o,z)=>{ g.rotateZ(an); g.translate(A.xa+dx*t-dy/l*o,A.ya+dy*t+dx/l*o,z); return g; };
    if(panes){ for(let i=0;i<rows;i++) if((i+.5)/rows<upto) for(let j=0;j<cols;j++) G.push([put(GEO(du-.13,.1,dw-.13),(i+.5)/rows,.14,z0+(j+.5)*dw),shade(R()<.07?pick(C.ORO):pick([[104,176,172],[126,194,188],[86,156,154],[150,208,200]]),.24)]); mesh(G,m.pane); add(put(GEO(l*upto,.1,z1-z0),upto/2,.03,(z0+z1)/2),m.black); }
    for(let j=0;j<=cols;j+=2) for(let i=0;i<9;i++) L.push([put(GEO(l/9-.03,.55,.26),(i+.5)/9,.1,z0+j*dw),shade(pick(C.CREAM),.08)]); for(let i=0;i<=rows;i+=4) L.push([put(GEO(.24,.4,z1-z0),i/rows,.1,(z0+z1)/2),shade(pick(C.CREAM),.08)]); mesh(L);
    if(fr){ const F=face('x',A.xb); C.eggcrate(F,z0,z1,.1,A.yb-.1,{nx:3,ny:1,d:.7,t:.55,sill:0,cols:C.TRAV,ring:C.TURQ,warm:.5}); C.frieze(C.off(F,.7),z0-.1,z1+.1,A.yb+.35,{h:.7,d:.15}); C.teamline(C.off(F,.7),z0-.1,z1+.1,A.yb+1.05,{h:.34,d:.12}); block(A.xb-.6,A.xb+.7,z0-.1,z1+.1,A.yb-.1,A.yb+1.2,m.slab); C.doors(C.off(F,.1),(z0+z1)/2,2.2,3.4); } };
  // pavilion: buff brick with glazed diamonds, pointed windows, three turquoise vaults with tiled gables to the sun
  const VR={ax:'x',n:3,h:2.9,kind:'turq',ends:'tile'};
  const pavilion=(glass=1)=>{ block(P.x0,P.x1-.05,P.z0,P.z1-.05,0,PH,m.slab); const e=(P.z1-P.z0)/3,Q=[0,1,2].map(i=>[P.z0+(i+.5)*e,.4]),Qz=C.spread(P.x0+.4,P.x1-.4,4).map(s=>[s,.4]); [[face('x',P.x1),Q,P.z0,P.z1],[face('z',P.z1),Qz,P.x0,P.x1]].forEach(([F,q,a,b])=>{ C.archwins(F,q,1.75,4.9,{glass,warm:.35,sill:0,ny:3}); C.wall(F,a,b,.02,.9,'base',{k:.8,holes:C.archholes(q,1.75,4.9)}); C.wall(F,a,b,.9,PH-.05,'buff',{glaze:1,holes:C.archholes(q,1.75,4.9)}); C.frieze(F,a,b,PH-1.1,{h:.95,d:.2}); }); };
  const cap=(o,y,cols=C.RAW)=>{ const L=[]; C.paving(L,o,y-.05,y+.1,{t:1.2,cols}); mesh(L,C.BM()); };
  const slabs=(mt=m.slab)=>{ block(-17.2,17.2,-15.2,15.2,0,.35,mt); };
  return {...O,hd,long,bodyN,archtile,short,slabN,slabS,core,shaft,slope,pavilion,VR,cap,slabs};
};

registerBuilding({ id:'ir-office-atrium', name:'Great Arch Tower', role:'Office jobs for citizens · 3 × 3 tiles', dist:152, ty:29, seed:1051,
build(H){
  const K=kit(H), {C}=K, {m,face}=H; K.slabs(); K.slabN(); K.archtile(); { const y=C.seamroof({...RF.n,cols:C.TRAV,merlons:{w:1.9,h:1.4,d:.6}}).top; C.evapcoolers(-10.4,-10,y,{n:3,ax:'x',k:1.5}); C.evapcoolers(11,-10,y,{n:4,ax:'x',k:1.5}); C.watertanks(1.4,-10.6,y,{n:3,ax:'x',k:1.6}); C.aerials(-14.6,-12.6,y,{n:2,h:5,ax:'x'}); }
  K.slabS(); { const y=C.seamroof({...RF.s,cols:C.TRAV,merlons:{w:1.6,h:1.2,d:.5}}).top; C.evapcoolers(-12,10.2,y,{n:3,ax:'x',k:1.5}); C.evapcoolers(1.6,10,y,{n:2,k:1.5}); C.watertanks(-4.6,8.6,y,{n:2,ax:'x',k:1.5}); C.pomegranate(-4.6,12.2,{y,k:1.0}); }
  K.core(); K.shaft(); K.slope(); K.pavilion(); C.barrel(P.x0+.1,P.x1,P.z0,P.z1,PH,K.VR); H.stairs(face('x',P.x1),6.6,13.6,0,2,.17,.4,C.TRAV[1]);
},
// 1: slab, frame feet of the tall slab, the two feet of the arch in brick, first bays of the lower slab, tiles on site
build1(H){
  const K=kit(H), {C}=K, {m,face}=H; K.slabs(); C.cframe({...K.inn(N,.5),x1:AX-AW/2-.6},[GF,GF+FH],{y0:.35,nx:3,nz:2,upto:.8,w:.7}); C.cframe({...K.inn(N,.5),x0:AX+AW/2+.6},[GF,GF+FH],{y0:.35,nx:2,nz:2,upto:.8,w:.7}); [[AX-AW/2-FR,AX-AW/2],[AX+AW/2,AX+AW/2+FR]].forEach(([a,b],i)=>{ const o={x0:a,x1:b,z0:N.z0,z1:N.z1}; C.box(o,.35,[8.6,6.4][i],'buff',{cols:C.RAW,k:1.2}); K.cap(o,[8.6,6.4][i]); }); C.box(K0,.35,7,'buff',{cols:C.RAW,k:1.2}); K.cap(K0,7); C.eggcrate(face('z',S.z1),S.x0,-6,.3,GF,{nx:3,ny:1,d:.75,t:.6,sill:0,cols:C.CONCS,ring:null,tile:0,glass:0}); C.wall(face('x',P.x1),P.z0,P.z1,.3,1.9,'buff',{cols:C.RAW}); H.block(P.x1-.6,P.x1-.02,P.z0,P.z1,.3,1.8,m.slab); K.pallet(0,1,.35,C.TURQ); K.pallet(3,1,.35,C.CREAM); K.pallet(0,-2,.35,C.TEAL); K.bars(7,-3,.35); H.siteboard(15.8,2,.35);
},
// 2: concrete frames, the giant arch in raw brick with its timber centring, the lower slab in cast arches, crane
build2(H){
  const K=kit(H), {C}=K, {m,mesh,face,bg,bb,shade,pick,at,GEO}=H; K.slabs(); const lv=a=>NLV.slice(a[0],a[1]); C.cframe({...K.inn(N,.4),x1:AX-AW/2-FR},NLV.slice(0,10),{y0:.35,nx:3,nz:2,w:.6}); C.cframe({...K.inn(N,.4),x0:AX+AW/2+FR},NLV.slice(0,8),{y0:.35,nx:1,nz:2,w:.6});
  { const L=[],W=[],n=26,q=()=>shade(pick(C.RAW),.16); const seg=(x0,x1,y0,y1)=>{ for(let y=y0;y<y1-.1;y+=1.5) for(let k=0;k<4;k++) bb(L,x0+.01,x1-.01,y+.02,Math.min(y1,y+1.5)-.02,N.z0+k*(N.z1-N.z0)/4+.02,N.z0+(k+1)*(N.z1-N.z0)/4-.02,q()); }; seg(AX-AW/2-FR,AX-AW/2,.35,K.hd.hr+6); seg(AX+AW/2,AX+AW/2+FR,.35,K.hd.hr+3); for(let i=0;i<n;i++){ const a=AX-AW/2+AW*i/n,b=a+AW/n,y=K.hd.yy((a+b)/2-AX); if(i<8||i>20) seg(a,b,y,y+2.6); } mesh(L,C.BM());
    for(const z of [N.z0+1,-10.2,N.z1-1]) for(let i=0;i<14;i++){ const a=-AW/2+AW*i/14,b=a+AW/14; W.push([bg([AX+a,K.hd.yy(a)-.3,z],[AX+b,K.hd.yy(b)-.3,z],.22,.22,4),shade(pick(C.WOOD),.2)]); if(i%2===0&&i) W.push([bg([AX+a,K.hd.hr-2,z],[AX+a,K.hd.yy(a)-.3,z],.18,.18,4),shade(pick(C.WOOD),.2)]); if(i%7===0) ; } for(const z of [N.z0+1,N.z1-1]){ W.push([bg([AX-AW/2,K.hd.hr-2,z],[AX+AW/2,K.hd.hr-2,z],.24,.24,4),shade(pick(C.WOOD),.2)]); for(const o of [-4.6,0,4.6]) W.push([bg([AX+o,.4,z],[AX+o,K.hd.hr-2,z],.2,.2,5),[222,170,60]]); } mesh(W); }
  K.slabS({glass:0,raw:1,to:GF+4*FH+1.3}); C.cframe(K.inn(S,.4),NLV.slice(5,NS),{y0:NLV[4],nx:4,nz:2,w:.55}); C.badgir(-14,-2.5,KH,{w:6,d:6,kind:'buff',head:.2,k:1.5,part:'frame'}); C.box(P,.35,PH-.3,'buff',{cols:C.RAW,k:1.2}); K.cap(P,PH-.3); K.cap(S,GF+4*FH+1.3,C.CONCS); C.barrel(P.x0+.1,P.x1,P.z0,P.z1,PH,{...K.VR,part:'frame',share:.4}); K.crane(-2,1.6,EN+9,[1,0],14,.55); H.scaffold(face('z',S.z1+.7),S.x0,-4,GF+3*FH,.1); H.siteboard(15.8,2,.35);
},
// 3: glass up to the ninth storey, the arch closed and tiled to half its height, travertine on the lower slab, ribs of the glass roof
build3(H){
  const K=kit(H), {C}=K, {m,face}=H; K.slabs(); K.bodyN(EN-1); K.long(face('z',N.z1),1,{to:lvl(9)}); K.long(C.flip(face('z',N.z0)),0,{to:lvl(9)}); K.long(face('z',N.z1),1,{glass:0}); K.short({}); K.archtile({share:.62}); C.roofframe({...RF.n,over:0,part:.6}); K.slabS(); C.seamroof({...RF.s,cols:C.TRAV}); C.badgir(-14,-2.5,KH,{w:6,d:6,kind:'buff',head:.2,k:1.5}); K.slope({upto:.45,front:0}); K.pavilion(0); C.barrel(P.x0+.1,P.x1,P.z0,P.z1,PH,{...K.VR,part:'frame',share:.72}); H.scaffold(face('z',N.z1+.5),AX-AW/2-FR,AX-AW/2+1,FT0(K),.1); K.crane(-2,1.6,EN+9,[1,0],14,.4); H.siteboard(15.8,2,.35);
},
// hit: the arch broken through at its tip, both halves still standing with their tile, glass gone, the wind tower snapped, vaults fallen in
destroyed1(H){
  const K=kit(H), {C,gaps}=K, {m,face,mesh,bb,shade,pick,R}=H, ST=C.soot(C.TRAV), TL=C.TRAV.map(q=>C.K(q,.72)), SB=C.soot(C.BUFF), HP={cols:[...ST,...C.HEAP]}; H.scorch(-17,17,-15,15); K.slabs(m.deck);
  const cut=x=>x<AX?49-Math.max(0,x+3)*1.4+Math.sin(x*1.7)*1.4:41-Math.max(0,AX+6-x)*2.4+Math.sin(x*1.3)*1.6, keep=(u,v)=>v<cut(u)-1.2;
  { const L=[],n=26,w=(N.x1-N.x0)/n; for(let i=0;i<n;i++){ const a=N.x0+i*w,c=a+w/2,y0=Math.abs(c-AX)<AW/2?K.hd.yy(c-AX):.3,t=cut(c); for(let y=y0;y<t-.3;y+=2.4) for(let k=0;k<3;k++){ if(y>t-4&&R()<.3) continue; bb(L,a+.02,a+w-.02,y+.02,Math.min(t,y+2.4)-.02,N.z0+k*3.17+.1,N.z0+(k+1)*3.17-.0,shade(pick(ST),.2)); } } mesh(L); }
  [[face('z',N.z1+.1),1],[C.flip(face('z',N.z0-.1)),0]].forEach(([F,near])=>{ const hs=gaps(N.x0,FX0A,GF,EN,4,12,.72,.6),h2=gaps(FX1A,N.x1,GF,EN,2,12,.72,.6); C.brokenwall(F,N.x0,FX0A,s=>cut(s),{kind:'trav',cols:TL,t:.4,holes:hs}); C.brokenwall(F,FX1A,N.x1,s=>cut(s),{kind:'trav',cols:TL,t:.4,holes:h2}); }); C.eggcrate(face('x',N.x1),N.z0+.2,N.z1-.2,.3,lvl(9),{nx:3,ny:9,d:.5,t:.55,cols:TL,glass:0,ring:null,tile:0,gone:.12}); K.archtile({burnt:1,keep,cut});
  C.badgir(-14,-2.5,KH,{w:6,d:6,kind:'buff',head:.2,k:1.5,part:'broken'}); H.block(S.x0+1,S.x1-1,S.z0+1,S.z1-1,.3,14,m.dark); C.eggcrate(face('z',S.z1-.6),S.x0,S.x1,.3,GF+4*FH,{nx:6,ny:5,d:.75,t:.6,cols:TL,glass:0,ring:null,tile:0,gone:.16}); C.eggcrate(face('x',S.x1-.6),S.z0,S.z1,PH,GF+4*FH,{nx:3,ny:3,d:.75,t:.6,cols:TL,glass:0,ring:null,tile:0,gone:.25}); C.brokenwall(C.flip(face('x',S.x0)),S.z0,S.z1,s=>26+Math.sin(s),{kind:'trav',cols:TL}); C.brokenroof({...RF.s,over:0,y:GF+4*FH,keep:.5,drop:4,cols:C.TRAV}); K.posts(K.inn(S,.7),4,2,(x,z)=>x<-6?28:22); K.plates(K.inn(S,.9),[GF+4*FH+3.4],.45);
  C.brokenwall(face('x',P.x1),P.z0,P.z1,s=>PH-1+Math.sin(s*1.4),{kind:'buff',holes:[0,1,2].map(i=>[P.z0+(i+.5)*3.1-.9,P.z0+(i+.5)*3.1+.9,.4,5])}); C.brokenwall(face('z',P.z1),P.x0,P.x1,s=>PH-1.4+Math.sin(s),{kind:'buff',holes:C.spread(P.x0+.4,P.x1-.4,4).map(s=>[s-.9,s+.9,.4,5])}); H.block(P.x0+.6,P.x1-.6,P.z0+.6,P.z1-.6,.3,3,m.dark); C.barrel(P.x0+.1,P.x1-.4,P.z0+.3,P.z1-.3,PH-1.6,{...K.VR,part:'broken'});
  { const L=[]; for(let j=0;j<4;j++) L.push([H.bg([A.xa,A.ya-1,-4+j*2.8],[A.xa+9+j*3,ys(A.xa+9+j*3)-3-j,-4+j*2.8],.22,.22,4),C.K(C.CREAM[0],.5)]); mesh(L); } H.trim(face('z',S.z1+.2),S.x0+1,S.x0+6,GF+4*FH-.6,.2); K.rub(-10,16.4,-5,5,6,240,{ember:.06,...HP}); K.rub(AX-7,AX+7,N.z0,N.z1,5,110,HP); K.rub(P.x0,P.x1,P.z0,P.z1,3,60,HP); C.sherds(-8,16.4,-5,5,120,{h:5,k:1.8});
},
// low heap: the two feet of the arch still wear their tile, a row of pointed bays lies on the front
destroyed2(H){
  const K=kit(H), {C}=K, {m,face}=H, ST=C.soot(C.TRAV), TL=C.TRAV.map(q=>C.K(q,.72)), HG={cols:[...ST,...C.TRAV.map(q=>C.K(q,.85)),...C.HEAP,...SEA.slice(0,2)]}; H.scorch(-17,17,-15,15); K.slabs(m.deck);
  [[FX0A,AX-AW/2,11],[AX+AW/2,FX1A,7.4]].forEach(([a,b,h],i)=>{ H.block(a+.2,b-.2,N.z0+.4,N.z1-.4,0,h-2.4,m.dark); C.brokenwall(face('z',N.z1),a,b,s=>h+Math.sin(s*2)*.8,{kind:'tile',t:.8}); C.brokenwall(C.flip(face('z',N.z0)),a,b,s=>h-1,{kind:'tile',t:.8}); C.brokenwall(face('x',b),N.z0,N.z1,s=>h-1+Math.sin(s)*.9,{kind:'tile',t:.8}); C.brokenwall(C.flip(face('x',a)),N.z0,N.z1,s=>h-1+Math.sin(s)*.9,{kind:'buff',t:.8}); });
  C.brokenwall(face('z',S.z1),S.x0,S.x1,s=>3.2+Math.sin(s*.8)*1.2,{kind:'trav',t:.6}); C.brokenwall(face('x',N.x1),N.z0,N.z1,s=>4.2+Math.sin(s),{kind:'trav',t:.6}); C.brokenwall(face('x',P.x1),P.z0,P.z1,s=>2.6+Math.sin(s),{kind:'buff',t:.6}); C.badgir(-14,-2.5,17,{w:6,d:6,kind:'buff',head:.2,k:1.5,part:'broken'}); K.rub(-16.6,16.6,-14.8,14.6,6.4,600,HG);
  K.tip(()=>C.eggcrate(face('z',0),-7,7,-3.8,3.8,{nx:4,ny:2,d:.75,t:.6,cols:TL,glass:0,ring:null,tile:0}),[-6.4,4.6,8.6],[-1.1,.16,.06]); C.sherds(-6,14,-14,4,170,{h:4.4,k:2});
}});
const NLV=[...Array(NN)].map((_,i)=>lvl(i+1)), FX0A=AX-AW/2-FR, FX1A=AX+AW/2+FR, FT0=K=>30;
}
