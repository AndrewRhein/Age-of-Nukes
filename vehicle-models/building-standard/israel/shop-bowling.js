// Bowling Hall (il-shop-bowling), 4 × 4 tiles: the Israeli counterpart of the Bowling Alley on the same plan.
// Kept: the long lane hall under a low barrel vault, the glass lobby on the sunlit front under a folded roof whose zig-zag sweeps up to the street on
// V-shaped columns, the board on the end of the vault, the picture of pins and ball, the tall pylon with its chasing bulbs, arrow, giant pin and ball.
// Israeli: roofs of pale cast concrete, a ribbed shell over the lanes and white folded plates over the lobby, hall walls painted mulberry between white
// ribs, lobby walls in golden stone, the word באולינג down the pylon and on the vault, solar water heaters along the crest.
{
// ---------- shared by every state (metres) ----------
const HX0=-19, HX1=4, HZ0=-15, HZ1=13, HE=9, RISE=3.6;           // lane hall box, wall top, vault rise
const VC=(HZ0+HZ1)/2, VH=(HZ1-HZ0)/2+.4;                          // vault centre line and half span
const LX0=HX1, LX1=14, LF=16, LZ0=-12, LZ1=10, FW=5.5;            // lobby: back, glass line, roof front edge, ends, fold width
const YV0=7.0, SL=.15, FR=2.2;                                    // lobby roof: valley height at the back, upsweep per metre, fold depth
const PX=13.2, PZ=-14.2, PT=20.2, PS=1.2;                         // sign pylon foot, platform height, pin scale
const DOOR=[-2.6,.6], ARY=14.4, ARX=-7.6;                         // lobby entrance (z), arrow: height and end of its shaft (z)
const tri=z=>{ const t=((z-LZ0)/FW)%1; return 1-Math.abs(t*2-1); };
const roofY=(x,z)=>YV0+(x-LX0)*SL+FR*tri(z);                      // top of the folded plate
const vaultY=z=>HE+RISE*Math.sqrt(Math.max(0,1-((z-VC)/VH)**2));   // top of the lane hall vault
const MUL=[[158,62,98],[146,54,90],[170,72,108],[138,50,84]], CORAL=[232,112,74], W=[242,240,233], DK=[46,50,54], LT=[255,226,160], BULB=[255,214,120], BULD=[118,104,82];
const SHELL=[[204,196,176],[194,186,166],[214,206,187],[184,176,157]], RIBS=[-14.4,-8.6,-2.8], RX=[-18.6,-15.2,-11.4,-7.6,-3.8,0,3.6];   // ribs on the vault, ribs on the walls
const PROF=[[0,.61],[.45,.84],[.9,1.02],[1.35,1.16],[1.8,1.28],[2.25,1.37],[2.7,1.43],[3.15,1.42],[3.6,1.36],[4.05,1.24],[4.5,1.06],[4.95,.84],[5.4,.65],[5.75,.56],[6.0,.54],[6.2,.55],[6.45,.58],[6.7,.62],[7.15,.69],[7.6,.74],[8.05,.76],[8.5,.71],[8.8,.56],[9.0,.18]];
const RED_ROWS=[13,15];                                           // neck stripes on the pin
const hall={x0:HX0,x1:HX1,z0:HZ0,z1:HZ1}, DZ=[[-16.6,-14.6,0,3.2],[-1.2,.8,0,3.2]], PIC=[-12.8,-3.2,3.5,8.0];      // exits and picture sign on +Z

const kit=H=>{ const C=IL(H), {THREE,m,PI,R,cy,at,bg,shade,pick,mesh,GEO,bb,face,add,merge,group,root,glaze}=H, {flip}=C;
  // a slab between four top corners, t thick
  const hex=(L,T,t,q)=>{ const B=T.map(([x,y,z])=>[x,y-t,z]),c=[0,1,2].map(i=>(T.concat(B)).reduce((a,p)=>a+p[i],0)/8),pos=[],tr=(a,b,d)=>{ const u=[0,1,2].map(i=>b[i]-a[i]),v=[0,1,2].map(i=>d[i]-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],k=n[0]*(a[0]-c[0])+n[1]*(a[1]-c[1])+n[2]*(a[2]-c[2]); pos.push(...a,...(k>0?[...b,...d]:[...d,...b])); },quad=(a,b,d,e)=>{ tr(a,b,d); tr(a,d,e); }; quad(...T); quad(...B); for(let i=0;i<4;i++) quad(T[i],T[(i+1)%4],B[(i+1)%4],B[i]); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.computeVertexNormals(); L.push([g,q]); };
  const stand=(fn,x,y,z,ry=0,rx=0,rz=0)=>{ const n=root.children.length; fn(); const K=root.children.slice(n),g=group(x,y,z); K.forEach(k=>g.add(k)); g.rotation.order='YXZ'; g.rotation.set(rx,ry,rz); return g; };
  const pin=(x,y,z,{par,burnt=0,upto=PROF.length-1,from=0}={})=>{ const g=group(x,y,z,par), L=[], n=14, C=[], WH=burnt?[[196,190,180],[150,144,136],[214,208,198],[120,114,108]]:[[244,242,236],[236,234,228],[250,248,244],[230,228,222]], RD=burnt?[[120,56,44]]:[[204,46,36],[190,40,32]]; g.scale.setScalar(PS);
    for(let j=from;j<Math.min(upto,PROF.length-1);j++){ const [y0,r0]=PROF[j],[y1,r1]=PROF[j+1], q=RED_ROWS.includes(j)?RD:WH;
      for(let i=0;i<n;i++){ const p=(i+(j%2)*.5)/n*2*PI; L.push([new THREE.LatheGeometry([new THREE.Vector2(r0,y0+.02),new THREE.Vector2(r1,y1-.02)],1,p,2*PI/n*.96),shade(pick(q),.1)]); }
      C.push(new THREE.Vector2(Math.max(.05,r0*.97),y0),new THREE.Vector2(Math.max(.05,r1*.97),y1)); }
    add(merge(L),m.any,0,0,0,g); if(C.length) add(new THREE.LatheGeometry(C,n),burnt?m.dark:m.steel,0,0,0,g); if(upto>=PROF.length-1) add(new THREE.SphereGeometry(.3,10,6),m.white,0,8.95,0,g); return g; };
  const F={x:face('x',HX1),z:face('z',HZ1),b:flip(face('x',HX0)),n:flip(face('z',HZ0)),lx:face('x',LX1),lz:face('z',LZ1),ln:flip(face('z',LZ0))};
  const zOf=t=>VC-Math.cos(PI*t)*(VH+.35), yOf=t=>HE+Math.sin(PI*t)*RISE;
  // cast shell over the lanes from x a to b, with a dark body under it
  const shellroof=(a=HX0-.4,b=HX1+.35,{ribs=1,cols=SHELL,on=()=>1,v=.09}={})=>{ const L=[],n=15,k=Math.max(1,Math.round((b-a)/1.75)),e=(b-a)/k; for(let i=0;i<k;i++) for(let j=0;j<n;j++){ if(!on(i,j)) continue; const s=(j%2)*0,x0=a+i*e+.02+s,x1=a+(i+1)*e-.02,t0=j/n,t1=(j+1)/n-.003; hex(L,[[x0,yOf(t0)+.2,zOf(t0)],[x1,yOf(t0)+.2,zOf(t0)],[x1,yOf(t1)+.2,zOf(t1)],[x0,yOf(t1)+.2,zOf(t1)]],.2,shade(pick(cols),v)); }
    if(ribs) [a+.2,...RIBS,b-.2].filter(x=>x>=a&&x<=b).forEach(x=>arch(L,x,()=>shade(pick(C.WHITEB),.04),.36,.42)); [HZ0-.42,HZ1+.42].forEach(z=>{ for(let i=0;i<k;i++) bb(L,a+i*e+.01,a+(i+1)*e-.01,HE-.35,HE+.3,z-.2,z+.2,shade(pick(C.WHITEB),.05)); }); mesh(L); };
  const arch=(L,x,q,w=.3,up=.3,t0=0,t1=1)=>{ const n=18; for(let k=0;k<n;k++){ const a=t0+(t1-t0)*k/n,b=t0+(t1-t0)*(k+1)/n; C.beam(L,[x,yOf(a)+up,zOf(a)],[x,yOf(b)+up,zOf(b)],w*1.3,w,q()); } };
  const body=(a=HX0+.05,b=HX1-.05)=>{ const P=[]; for(let i=0;i<=16;i++) P.push([zOf(i/16)*.985,yOf(i/16)-.1]); const g=H.extrude(P.reverse(),b-a,m.black,0,root,0); g.rotation.y=-PI/2; g.position.x=(a+b)/2; };
  const paint=(f,s0,s1,o={})=>C.wall(f,s0,s1,2.0,o.h||HE,o.cols||MUL,{len:1.9,h:1.4,gap:.05,v:.08,holes:o.holes||[],...(o.top?{top:o.top}:{})}), foot=(f,s0,s1,holes=[],h=2.0)=>C.wall(f,s0,s1,.02,h,'conc',{holes});
  const ribs=(f,S,h=HE-.35)=>{ const L=[]; S.forEach(s=>{ for(let y=.02;y<h-.1;y+=1.8) f.bb(L,s-.26,s+.26,y+.01,Math.min(h,y+1.8)-.01,0,.5,shade(pick(C.WHITEB),.05)); }); mesh(L); };
  // folded concrete plates of the lobby, folds f0..f1
  const plates=(f0=0,f1=4,{cols=C.WHITEB,dy=()=>0,x1=LF,on=()=>1,v=.08}={})=>{ const L=[],D=[],k=7; for(let f=f0;f<f1;f++) for(let s=0;s<2;s++){ const z0=LZ0+f*FW+s*FW/2,z1=z0+FW/2,Y=(x,z,top)=>YV0+(x-LX0)*SL+(top?FR:0)+dy(x,f)+.18; hex(D,[[LX0,Y(LX0,z0,s)-.12,z0],[x1-.1,Y(x1-.1,z0,s)-.12,z0],[x1-.1,Y(x1-.1,z1,!s)-.12,z1],[LX0,Y(LX0,z1,!s)-.12,z1]],.16,[40,42,44]); for(let i=0;i<k;i++) for(let j=0;j<2;j++){ if(!on(i,j,f,s)) continue; const a=LX0+(x1-LX0)*i/k+.02,b=LX0+(x1-LX0)*(i+1)/k-.02,za=z0+(z1-z0)*j/2+.01,zb=z0+(z1-z0)*(j+1)/2-.01,y=(x,z)=>{ const t=(z-z0)/(z1-z0),u=s?1-t:t; return YV0+(x-LX0)*SL+FR*u+dy(x,f)+.2; }; hex(L,[[a,y(a,za),za],[b,y(b,za),za],[b,y(b,zb),zb],[a,y(a,zb),zb]],.13,shade(pick(cols),v)); } } mesh(D); mesh(L); };
  const edge=(f0=0,f1=4,q=W,dy=()=>0)=>{ const L=[]; for(let i=f0;i<f1;i++){ const z=LZ0+i*FW; [[z,0,z+FW/2,1],[z+FW/2,1,z+FW,0]].forEach(([a,u,b,v])=>C.beam(L,[LF+.02,YV0+(LF-LX0)*SL+FR*u+dy(LF,i)+.02,a],[LF+.02,YV0+(LF-LX0)*SL+FR*v+dy(LF,i)+.02,b],.3,.55,shade(q,.04))); } mesh(L); };
  const vees=(q=W,h=()=>1)=>{ const L=[]; for(let i=0;i<=4;i++){ const z=Math.min(LZ1-.9,Math.max(LZ0+.9,LZ0+i*FW)),x=LF-1.1; [-1,1].forEach(o=>{ const zt=z+o*.95,k=h(i,o); L.push([bg([x-.25,.2,z],[x-.25+.6*k,.2+(roofY(x+.35,zt)-.05)*k,z+(zt-z)*k],.19,.15,8),shade(q,.06)]); }); bb(L,x-.6,x+.1,0,.28,z-.38,z+.38,shade(C.BETON[1],.08)); } mesh(L); };
  // the pylon: masts, board with the word running down, bulbs, arrow, platform, pin and ball
  const pylon=({board=1,words=1,lit=1,top=1,pinUp=PROF.length-1,h=PT,team=1}={})=>{ const L=[],f=face('x',PX+.62); C.box({x0:PX-1.9,x1:PX+1.9,z0:PZ-1.9,z1:PZ+1.9},0,1.0,'stone',{k:.7,core:m.slab}); bb(L,PX-2.0,PX+2.0,1.0,1.16,PZ-2.0,PZ+2.0,shade(C.JERP[0],.05)); [-1.45,1.45].forEach(o=>{ for(let y=1.1;y<h-.1;y+=2.4) bb(L,PX-.35,PX+.35,y+.01,Math.min(h,y+2.4)-.01,PZ+o-.3,PZ+o+.3,shade(pick(C.WHITEB),.05)); }); for(let y=2.2;y<h;y+=5.8) bb(L,PX-.4,PX+.4,y,y+.3,PZ-1.8,PZ+1.8,shade(C.STEELB[1],.05));
    if(board){ for(let i=0;i<13;i++) [0,1].forEach(j=>{ const y=3.6+i*15.4/13; bb(L,PX+.15,PX+.55,y+.01,y+15.4/13-.01,PZ-1.2+j*1.2+.01,PZ+j*1.2-.01,shade(C.SIGNTEAL,.09)); bb(L,PX-.3,PX+.1,y+.01,y+15.4/13-.01,PZ-1.2+j*1.2+.01,PZ+j*1.2-.01,shade(pick(MUL),.09)); }); [[19.0,19.3],[3.3,3.6]].forEach(([a,b])=>bb(L,PX-.36,PX+.64,a,b,PZ-1.6,PZ+1.6,W)); }
    if(words){ const G=[]; C.letters(G,f,PZ,18.75,'באולינג',1.42,C.WHT,{d0:-.08,d1:.12,vert:1,weight:.2}); mesh(G,m.sign); }
    if(team) H.trim(f,PZ-1.2,PZ+1.2,2.75,.25);
    if(lit){ const c={on:[[],[],[]],off:[[],[],[]]}; let k=0; for(let y=4;y<19;y+=.75,k++) [-1.08,1.08].forEach(o=>{ const p=(300-k)%3; [[c.on,BULB],[c.off,BULD]].forEach(([M,q])=>bb(M[p],PX+.55,PX+.7,y,y+.18,PZ+o-.09,PZ+o+.09,q)); }); chase(c);
      const A=face('x',PX-.15),G=[],yc=ARY,s0=PZ+1.75,s1=ARX,d={on:[[],[],[]],off:[[],[],[]]}; for(let i=0;i<5;i++) A.bb(G,s0+(s1-s0)*i/5+.005,s0+(s1-s0)*(i+1)/5-.005,yc-.55,yc+.55,0,.5,shade(CORAL,.06)); [[-.75,-.55],[.55,.75]].forEach(([a,b])=>A.bb(G,s0,s1,yc+a,yc+b,0,.5,W)); for(let i=0;i<12;i++){ const y0=yc-1.5+i*.25,e=1-Math.abs(y0+.125-yc)/1.5; A.bb(G,s1-.05,s1+2.1*e+.05,y0,y0+.25,0,.5,e<.12?W:shade(CORAL,.05)); }
      k=0; for(let s=s0+.3;s<s1-.1;s+=.7,k++) [yc-.65,yc+.65].forEach(y=>{ A.bb(d.on[k%3],s-.09,s+.09,y-.09,y+.09,.5,.62,BULB); A.bb(d.off[k%3],s-.09,s+.09,y-.09,y+.09,.5,.62,BULD); }); mesh(G); chase(d); L.push([bg([PX+.1,PT-1.2,PZ+1.4],[PX+.1,yc+.7,s1-.6],.06,.06,4),DK],[bg([PX+.1,yc-.75,PZ+1.4],[PX+.1,yc-.75,PZ+1.9],.2,.2,4),DK]); }
    if(top){ for(let k=0;k<12;k++) L.push([at(GEO(1.12,.5,.5),PX+Math.cos((k+.5)/6*PI)*2.0,PT+.25,PZ+Math.sin((k+.5)/6*PI)*2.0,0,PI/2-(k+.5)/6*PI,0),shade(pick(C.WHITEB),.06)]); L.push([at(cy(1.95,1.8,.52,24),PX,PT+.25,PZ),shade(C.BETON[1],.05)]); if(team) add(cy(1.75,1.7,.14,24),m.team,PX,PT-.05,PZ); if(pinUp) pin(PX-.25,PT+.5,PZ,{upto:pinUp}); }
    mesh(L); if(top&&pinUp>=PROF.length-1) ball(PX+1.05,PT+.5+1.35,PZ+.55); };
  const chase=c=>[0,1,2].forEach(p=>{ if(!c.on[p].length) return; const a=mesh(c.on[p],m.sign),b=mesh(c.off[p],m.any); a.name='chaseOn'+p; b.name='chaseOff'+p; b.visible=false; });
  const ball=(x,y,z,r=1.35,burnt=0)=>{ const L=[]; for(let j=0;j<8;j++) for(let i=0;i<14;i++) L.push([at(new THREE.SphereGeometry(r,2,2,(i+(j%2)*.5)/14*2*PI,2*PI/14*.97,PI*j/8+.01,PI/8*.96),x,y,z),shade(burnt?[70,40,50]:pick(MUL).map(a=>a*.9),.12)]); L.push([at(new THREE.SphereGeometry(r*.96,14,10),x,y,z),[28,14,20]]); [[.45,.2],[.2,-.3],[-.05,.15]].forEach(([a,b])=>L.push([at(new THREE.SphereGeometry(.18,8,6),x+r*.55+a*.3,y+r*.62+b*.2,z+r*.45+a*.2),[14,12,14]])); mesh(L); };
  const stoneEnds=(cols)=>{ C.wall(F.lz,LX0,LX1,.02,9.2,'stone',{k:.95,top:x=>roofY(x,LZ1)-.05}); C.wall(F.ln,LX0,LX1,.02,9.2,'stone',{k:.95,top:x=>roofY(x,LZ0)-.05}); };
  return {C,hex,stand,pin,F,zOf,yOf,shellroof,arch,body,paint,foot,ribs,plates,edge,vees,pylon,ball,stoneEnds}; };

registerBuilding({ id:'il-shop-bowling', name:'Bowling Hall', role:'Lane hall under a concrete shell with a giant pin sign · 4 × 4 tiles', dist:94, ty:10.5, seed:121,
// the pylon's bulbs chase: down both edges of the board and along the arrow to the doors, one in three dark at a time
anim:{ frames:12, fps:6, run(root,t){ const f=Math.round(t*12)%3; root.traverse(o=>{ const r=/^chase(On|Off)(\d)$/.exec(o.name); if(r){ const off=+r[2]===f; o.visible=r[1]==='On'?!off:off; } }); } },

build(H){
  const K=kit(H), {C,F}=K, {m,bb,bx,mesh,shade,pick,glaze,trim,unit,shutter,block,face,pipe}=H, L=[], Q=[], G=[];
  // ---------- lane hall: concrete foot, mulberry walls between white ribs, ribbed shell ----------
  block(HX0+.02,HX1-.02,HZ0+.02,HZ1-.02,0,HE,m.black); K.body(); K.foot(F.z,HX0,HX1,DZ); K.paint(F.z,HX0,HX1,{holes:[...DZ,PIC]}); K.foot(F.b,HZ0,HZ1,[[-4,0,0,4.2],[4.2,5.8,0,2.8]]); K.paint(F.b,HZ0,HZ1,{h:12.4,top:z=>Math.max(HE,vaultY(z)-.2),holes:[[-4,0,0,4.2],[4.2,5.8,0,2.8]]}); K.foot(F.n,HX0,HX1); K.paint(F.n,HX0,HX1); K.foot(F.x,HZ0,LZ0); K.foot(F.x,LZ1,HZ1); K.paint(F.x,HZ0,HZ1,{h:12.4,top:z=>Math.max(HE,vaultY(z)-.2)}); K.shellroof();
  K.ribs(F.z,RX.filter(x=>x<PIC[0]-.2||x>PIC[1]+.2)); K.ribs(F.n,RX); K.ribs(F.b,[-14.6,-9.8,-5,1.4,7.4,12.6]); K.ribs(F.x,[-14.6,-12.4,10.4,12.6]); trim(F.z,HX0,HX1+.1,HE-.95,.42); [[HZ0,LZ0],[LZ1,HZ1]].forEach(([a,b])=>trim(F.x,a,b,HE-.95,.42)); C.hsign(face('x',HX1+.3),VC,11.0,'באולינג',{size:1.5,pad:.65});
  { const y=vaultY(VC)+.35; C.solar(-11.4,VC-2.7,y-.18,{n:3,k:1.45}); C.solar(-5.6,VC-2.7,y-.18,{n:3,k:1.45}); C.solar(-11.4,VC+4.2,y-.55,{n:2,k:1.45}); unit(-16.8,y-.2,VC,2.8,1.3,3.4,2); unit(.8,y-.2,VC-3.6,2.4,1.2,2.6,1); C.coolers(-5.6,VC+3.4,y-.42,{n:2,k:1.35}); }
  // ---------- street side: three pins and a ball, two exits under brows ----------
  { const [a,b,c,d]=PIC; for(let i=0;i<8;i++) for(let j=0;j<3;j++) F.z.bb(G,a+(b-a)*i/8+.01,a+(b-a)*(i+1)/8-.01,c+(d-c)*j/3+.01,c+(d-c)*(j+1)/3-.01,0,.3,shade(C.SIGNTEAL,.09)); [[a-.2,b+.2,d,d+.22],[a-.2,b+.2,c-.22,c],[a-.2,a,c,d],[b,b+.2,c,d]].forEach(p=>F.z.bb(L,...p,0,.5,W));
    [-11.4,-9.5,-7.6].forEach(s=>{ const P=[[0,.26],[.24,.4],[.6,.52],[.95,.47],[1.3,.31],[1.65,.21],[2.0,.24],[2.35,.31],[2.7,.31],[3.05,.17],[3.2,0]]; for(let i=0;i<P.length-1;i++){ const r=P[i][1]; F.z.bb(G,s-r,s+r,c+.65+P[i][0],c+.65+P[i+1][0],.3,.44,i===5||i===6?[214,58,44]:[246,242,234]); } }); { const s=-4.85,y=c+1.75,r=1.12; for(let k=0;k<8;k++){ const h=r*Math.sqrt(1-((k+.5)/4-1)**2); F.z.bb(G,s-h,s+h,y-r+k*r/4,y-r+(k+1)*r/4,.3,.44,shade(CORAL,.04)); } [[.3,.45],[-.1,.5],[.15,.05]].forEach(([p,q])=>F.z.bb(G,s+p-.12,s+p+.12,y+q-.12,y+q+.12,.44,.47,[60,28,24])); }
    DZ.forEach(([p,q])=>{ F.z.bb(L,p,q,0,3.2,0,.16,W); F.z.bb(L,p+.15,q-.15,.05,3.0,.1,.28,C.SIGNTEAL); F.z.bb(L,(p+q)/2-.03,(p+q)/2+.03,.05,3.0,.26,.32,W); C.brow(F.z,p-.5,q+.5,3.4,{d:1.4}); F.z.bb(Q,p+.4,q-.4,3.28,3.4,.5,.9,LT); }); }
  shutter(F.b,-4,0,.1,4.2,C.STEELB[1]); F.b.bb(L,4.2,5.8,.05,2.8,.02,.25,C.SIGNTEAL); C.brow(F.b,-4.4,.4,4.3,{d:1.0}); C.brow(F.b,3.8,6.2,3.0,{d:1.0});
  // ---------- lobby: glass front, stone ends, folded plates on white V columns ----------
  { const X=F.lx; block(LX0,LX1,LZ0,LZ1,0,.4,m.slab); block(LX0,LX1-.15,LZ0+.15,LZ1-.15,.4,YV0-.2,m.inW); [[LZ0+.4,DOOR[0]-.4],[DOOR[1]+.4,LZ1-.4]].forEach(([a,b])=>glaze(X,a,b,.5,7.1,6,4,{warm:.28,fr:0})); glaze(X,DOOR[0]+.1,DOOR[1]-.1,3.6,7.1,3,2,{warm:.3,fr:0}); X.bb(L,DOOR[0]-.4,DOOR[1]+.4,0,3.5,0,.3,W); glaze(X,DOOR[0]-.1,DOOR[1]+.1,.45,3.2,4,1,{warm:.55,d:.32,fr:0});
    for(let i=0;i<16;i++) X.bb(L,LZ0+i*22/16+.01,LZ0+(i+1)*22/16-.01,7.1,8.1,0,.45,shade(pick(C.WHITEB),.05)); X.bb(L,LZ0,LZ1,.25,.5,0,.5,W); [LZ0+.25,-6.5,DOOR[0]-.4,DOOR[1]+.4,4.5,LZ1-.25].forEach(z=>X.bb(L,z-.16,z+.16,.5,7.1,0,.42,W)); trim(X,LZ0,LZ1,7.6,.5);
    { const P=[]; for(let z=LZ0+.1;z<LZ1-.4;z+=.92) for(let y=8.15;y<roofY(LX1,z+.45)-.15;y+=.95) X.bb(P,z+.03,z+.89,y,Math.min(roofY(LX1,z+.45)-.1,y+.91),0,.1,shade(pick([[92,142,150],[54,96,110],[122,166,168],[216,150,120]]),.12)); X.bx(LZ0,LZ1,8.1,8.8,-.3,0,m.black); mesh(P,m.pane); }
    K.stoneEnds(); K.plates(); K.edge(); K.vees(); bb(L,LX1,LX1+1.6,0,.18,DOOR[0]-1.2,DOOR[1]+1.2,shade(C.BETON[2],.05)); [-5.4,3.2].forEach(z=>{ X.bb(L,z-.4,z+.4,6.8,7.0,.4,1.2,DK); X.bb(Q,z-.32,z+.32,6.7,6.8,.45,1.15,LT); }); trim(F.lz,LX0,LX1,4.4,.36); C.planter(15.0,3.4,{kind:'box',w:1.5,h:.8,cols:C.JERP}); }
  K.pylon(); mesh(L); mesh(Q,m.sign); mesh(G,m.sign);
},

// 1: slabs, first column stubs with starter bars, stone foot of the pylon, maple lane boards and form boards on site
build1(H){
  const K=kit(H), {C,F}=K, {m,bb,mesh,shade,pick,siteboard,block}=H, L=[], WD=[[214,176,124],[200,162,112],[224,188,138]];
  block(HX0,HX1,HZ0,HZ1,0,.4,m.slab); block(LX0,LX1,LZ0,LZ1,0,.38,m.slab); C.paving(L,hall,.36,.46,{t:2.2,cols:C.BETON}); C.paving(L,{x0:LX0,x1:LX1,z0:LZ0,z1:LZ1},.34,.44,{t:2.2,cols:C.BETON}); const st=(x,z)=>{ bb(L,x-.3,x+.3,.4,1.7,z-.3,z+.3,shade(pick(C.BETON),.1)); [-1,1].forEach(e=>bb(L,x+e*.18-.04,x+e*.18+.04,1.6,2.7,z-.04,z+.04,C.REBAR)); }; RX.forEach(x=>[HZ0+.4,HZ1-.4].forEach(z=>st(x,z))); [-8,0,7].forEach(z=>st(HX0+.4,z)); for(let i=0;i<=4;i++) st(LX1-.4,Math.min(LZ1-.4,Math.max(LZ0+.4,LZ0+i*FW))); K.foot(F.b,HZ0,HZ1,[],1.4); K.foot(F.n,HX0,HX1,[],1.4); F.b.bx(HZ0+.05,HZ1-.05,.3,1.35,-.4,-.02,m.slab); F.n.bx(HX0+.05,HX1-.05,.3,1.35,-.4,-.02,m.slab);
  for(let k=0;k<4;k++) for(let j=0;j<5;j++) bb(L,-15,-5,.45+k*.24,.66+k*.24,-9+j*.5,-8.55+j*.5,shade(pick(WD),.2)); for(let k=0;k<4;k++) for(let j=0;j<3;j++) bb(L,-14,-4,.45+k*.2,.63+k*.2,4+j*.9,4.8+j*.9,shade(pick(C.WOOD),.2)); for(let k=0;k<3;k++) for(let i=0;i<3;i++) bb(L,6.2+i*1.3,7.4+i*1.3,.44+k*.42,.84+k*.42,4.2,5.6,shade(pick(C.JER),.14)); mesh(L); K.pylon({board:0,words:0,lit:0,top:0,h:3.6,team:0}); siteboard(12.4,6.4,.4);
},

// 2: concrete columns, arches of the shell on yellow props, part of it boarded, ribs of the folded roof, bare masts
build2(H){
  const K=kit(H), {C,F}=K, {m,bb,bg,mesh,shade,pick,siteboard,scaffold,block}=H, L=[], c=()=>shade(pick(C.BETON),.1), Y=[222,168,52];
  block(HX0,HX1,HZ0,HZ1,0,.4,m.slab); block(LX0,LX1,LZ0,LZ1,0,.38,m.slab); C.paving(L,hall,.36,.46,{t:2.2,cols:C.BETON}); C.paving(L,{x0:LX0,x1:LX1,z0:LZ0,z1:LZ1},.34,.44,{t:2.2,cols:C.BETON}); K.foot(F.z,HX0,HX1,DZ); K.foot(F.b,HZ0,HZ1); K.foot(F.n,HX0,HX1); [[F.z,HX0,HX1],[F.b,HZ0,HZ1],[F.n,HX0,HX1]].forEach(([f,a,b])=>f.bx(a+.05,b-.05,.3,1.95,-.4,-.02,m.slab));
  RX.forEach((x,i)=>{ [HZ0+.35,HZ1-.35].forEach(z=>{ for(let y=.4;y<HE-.1;y+=2.2) bb(L,x-.3,x+.3,y+.01,Math.min(HE,y+2.2)-.01,z-.3,z+.3,c()); }); K.arch(L,Math.max(HX0+.2,Math.min(HX1-.2,x)),c,.42,-.1); }); [HZ0+.35,HZ1-.35].forEach(z=>bb(L,HX0,HX1,HE-.4,HE+.1,z-.3,z+.3,c())); [.2,.35,.5,.65,.8].forEach(t=>bb(L,HX0+.2,HX1-.2,K.yOf(t)-.32,K.yOf(t)-.02,K.zOf(t)-.13,K.zOf(t)+.13,c())); { const n=15; for(let i=0;i<5;i++) for(let j=1;j<n-1;j++) K.hex(L,[[-19+i*1.5,K.yOf(j/n)+.2,K.zOf(j/n)],[-17.55+i*1.5,K.yOf(j/n)+.2,K.zOf(j/n)],[-17.55+i*1.5,K.yOf((j+.96)/n)+.2,K.zOf((j+.96)/n)],[-19+i*1.5,K.yOf((j+.96)/n)+.2,K.zOf((j+.96)/n)]],.16,shade(pick(C.WOOD),.2)); }
  for(const x of [-17,-13.4,-9.6,-5.8,-2]) for(const t of [.35,.5,.65]) L.push([bg([x,.4,K.zOf(t)],[x,K.yOf(t)-.3,K.zOf(t)],.09,.09,6),shade(Y,.1)]);
  for(let i=0;i<=8;i++){ const z=LZ0+i*FW/2,zc=Math.min(LZ1-.05,z); C.beam(L,[LX0,roofY(LX0,zc),z],[LF,roofY(LF,zc),z],.24,.3,c()); } [LX0+.2,LX1,LF-.1].forEach(x=>{ for(let i=0;i<8;i++){ const a=LZ0+i*FW/2,b=a+FW/2; C.beam(L,[x,YV0+(x-LX0)*SL+FR*(i%2),a],[x,YV0+(x-LX0)*SL+FR*(1-i%2),b],.22,.28,c()); } }); for(let i=0;i<=4;i++){ const z=Math.min(LZ1-.2,Math.max(LZ0+.2,LZ0+i*FW)); bb(L,LX1-.22,LX1+.22,.4,YV0+1.6,z-.22,z+.22,c()); } K.plates(0,1,{cols:C.WOOD,v:.2}); K.vees(C.BETON[1]);
  mesh(L); K.pylon({board:0,words:0,lit:0,top:0,team:0}); scaffold(F.z,-18.6,-6,HE-1.5); siteboard(12.4,6.4,.4);
},

// 3: shell cast over two thirds, walls painted at one end, two folds of the lobby roof done, the board up and half a pin in its lifting frame
build3(H){
  const K=kit(H), {C,F}=K, {m,bb,mesh,shade,pick,siteboard,scaffold,block,trim,glaze,face}=H, L=[], c=()=>shade(pick(C.BETON),.1), GB=C.BLOCK.map(q=>C.K(q,1.5)), Y=[222,170,44];
  block(HX0+.02,HX1-.02,HZ0+.02,HZ1-.02,0,HE,m.black); K.body(-9,HX1-.05); K.foot(F.z,HX0,HX1,DZ); K.paint(F.z,-9,HX1,{holes:DZ}); C.wall(F.z,HX0,-9,2,6.6,GB,{len:1.1,h:.55,d1:.06,holes:DZ}); K.ribs(F.z,RX); K.foot(F.b,HZ0,HZ1); C.wall(F.b,HZ0,HZ1,2,HE,GB,{len:1.1,h:.55,d1:.06}); K.foot(F.n,HX0,HX1); K.paint(F.n,HX0,HX1); K.foot(F.x,HZ0,LZ0); K.foot(F.x,LZ1,HZ1); K.paint(F.x,HZ0,HZ1,{h:12.4,top:z=>Math.max(HE,vaultY(z)-.2)}); K.shellroof(-9,HX1+.35);
  RX.slice(0,3).forEach(x=>K.arch(L,Math.max(HX0+.2,x),c,.42,-.1)); { const n=15; for(let i=0;i<4;i++) for(let j=0;j<n;j++) if(i>1||j>5) K.hex(L,[[-15+i*1.5,K.yOf(j/n)+.12,K.zOf(j/n)],[-13.55+i*1.5,K.yOf(j/n)+.12,K.zOf(j/n)],[-13.55+i*1.5,K.yOf((j+.96)/n)+.12,K.zOf((j+.96)/n)],[-15+i*1.5,K.yOf((j+.96)/n)+.12,K.zOf((j+.96)/n)]],.16,shade(pick(C.WOOD),.2)); } [.2,.5,.8].forEach(t=>bb(L,HX0+.2,-9,K.yOf(t)-.32,K.yOf(t)-.02,K.zOf(t)-.13,K.zOf(t)+.13,c())); trim(F.x,LZ1,HZ1,HE-.95,.42);
  { const X=F.lx; block(LX0,LX1,LZ0,LZ1,0,.4,m.slab); block(LX0,LX1-.15,LZ0+.15,LZ1-.15,.4,YV0-.2,m.inW); glaze(X,LZ0+.4,DOOR[0]-.4,.5,7.1,6,4,{warm:.1,fr:0}); X.bx(DOOR[0]-.4,LZ1,.4,7.1,0,.1,m.black); X.bb(L,LZ0,LZ1,7.1,8.1,0,.45,c()); for(let i=0;i<=4;i++){ const z=Math.min(LZ1-.2,Math.max(LZ0+.2,LZ0+i*FW)); X.bb(L,z-.2,z+.2,.4,YV0+1.3,0,.42,c()); } K.plates(0,2); K.edge(0,2); for(let i=4;i<=8;i++){ const z=LZ0+i*FW/2; C.beam(L,[LX0,YV0+FR*(i%2),z],[LF,YV0+(LF-LX0)*SL+FR*(i%2),z],.24,.3,c()); } [LX0+.2,LX1,LF-.1].forEach(x=>{ for(let i=4;i<8;i++){ const a=LZ0+i*FW/2,b=a+FW/2; C.beam(L,[x,YV0+(x-LX0)*SL+FR*(i%2),a],[x,YV0+(x-LX0)*SL+FR*(1-i%2),b],.22,.28,c()); } }); K.vees(C.BETON[1]); C.wall(F.lz,LX0,9,.02,9.2,'stone',{k:.95,top:x=>roofY(x,LZ1)-.05}); }
  K.pylon({words:0,lit:0,pinUp:9,team:0}); for(let k=0;k<4;k++){ const a=k*Math.PI/2+Math.PI/4,x=PX-.25+Math.cos(a)*1.9,z=PZ+Math.sin(a)*1.9; bb(L,x-.08,x+.08,PT+.4,PT+6,z-.08,z+.08,Y); } for(let i=0;i<4;i++) bb(L,PX-2.2,PX+1.7,PT+5.9,PT+6.1,PZ-1.9+i*1.0,PZ-1.0+i*1.0,shade(Y,.06)); mesh(L); scaffold(F.z,HX0+.4,-9,HE-1); siteboard(12.4,6.4,.4);
},

// hit: the shell broken in with two arches still standing, mulberry walls flaked to the block, folds of the lobby down, the pin on the grass in front
destroyed1(H){
  const K=kit(H), {C,F}=K, {m,PI,bb,bg,mesh,shade,pick,rubble,scorch,block,trim,face,group,J,at,GEO}=H, L=[], SM=C.soot(MUL), SB=C.soot(C.BETON), HEAP={cols:[...SB,...SM.slice(0,4),[60,54,50]]}, FL={kind:MUL,cols:C.BLOCK.map(q=>C.K(q,1.3)).concat(SM.slice(0,4)),keep:.66};
  scorch(HX0,LF,HZ0,HZ1); block(HX0,HX1,HZ0,HZ1,0,.4,m.slab); block(LX0,LX1,LZ0,LZ1,0,.38,m.slab);
  C.brokenwall(F.z,HX0,HX1,s=>s<-15?7.8:s<-11?3.4+Math.sin(s*1.3)*1.1:s<-5?6-Math.abs(s+8)*.4:s<0?2.8:6.4,{...FL,holes:DZ}); C.brokenwall(F.x,HZ0,HZ1,s=>s>LZ1?7.4:s<LZ0?6.4:10.8-Math.abs(s-VC)*.42,FL); C.brokenwall(F.b,HZ0,HZ1,s=>6.8-Math.abs(s)*.14,FL); C.brokenwall(F.n,HX0,HX1,s=>7+Math.sin(s*.5)*1.4,FL); RX.forEach((x,i)=>[HZ0+.35,HZ1-.35].forEach((z,j)=>bb(L,x-.3,x+.3,.4,[8.6,4.4,7.8,3.6,6.6,8.8,8.6][(i+j*3)%7],z-.3,z+.3,shade(pick(SB),.15)))); trim(F.z,1,HX1,5.4,.3);
  // what is left of the shell: one bay at the far end, two arches, slabs hanging in
  K.shellroof(HX0-.3,-13.2,{ribs:0,cols:SB,v:.2,on:(i,j)=>j<6-i*1.5||j>12+i}); K.arch(L,HX0+.2,()=>shade(pick(SB),.15),.42,-.05,0,.5); K.arch(L,-14.4,()=>shade(pick(SB),.15),.42,-.05,0,.8); K.arch(L,-2.8,()=>shade(pick(SB),.15),.42,-.05,0,.55); for(let i=0;i<9;i++) L.push([at(GEO(1.9,.22,2.2),-11.5+(i%4)*3.3,2.2+(i%3)*.5,-9+i*2.1,.5*Math.sin(i*2),i,.55*Math.cos(i*3)),shade(pick(SB),.2)]);
  // lobby: burnt posts, two folds sagging, two on the floor
  C.brokenwall(F.lz,LX0,LX1,s=>roofY(s,LZ1)-2-Math.abs(s-9)*.3,{kind:'stone',cols:C.soot(C.JER)}); F.lx.bx(LZ0,LZ1,.4,1.0,0,.3,m.black); for(let i=0;i<=4;i++){ const z=Math.min(LZ1-.2,Math.max(LZ0+.2,LZ0+i*FW)); bb(L,LX1-.2,LX1+.2,.4,i%2?6.2:3.8,z-.2,z+.2,shade(SB[2],.2)); } K.plates(2,4,{cols:SB,v:.2,x1:LF-1.2,dy:(x,f)=>-1.2-(3-f)*.5-(x-LX0)*.1,on:(i,j,f,s)=>(i*3+j*5+f*2+s)%8!==0}); K.vees(SB[1],(i,o)=>i>1?.72:.4+.1*o);
  for(let i=0;i<7;i++) L.push([at(GEO(3.8,.24,2.4),7.6+(i%2)*2.6,.8+i*.14,-10.6+i*1.6,(i%2?.5:-.45),.2*i,.2),shade(pick(SB),.2)]); mesh(L);
  // pylon snapped at 11 m, the pin rolled off across the front
  { const M=[],G=[]; C.box({x0:PX-1.9,x1:PX+1.9,z0:PZ-1.9,z1:PZ+1.9},0,1.0,'stone',{k:.7,core:m.slab,cols:C.soot(C.JER)}); [-1.45,1.45].forEach((o,k)=>bb(M,PX-.35,PX+.35,1.0,k?11.2:9.4,PZ+o-.3,PZ+o+.3,shade(SB[1],.15))); for(let i=0;i<6;i++) [0,1].forEach(j=>{ const y=3.6+i*1.15; if(i<5||j) bb(M,PX+.1,PX+.55,y,y+1.12,PZ-1.2+j*1.2+.01,PZ+j*1.2-.01,shade([28,50,54],.15)); }); C.letters(G,face('x',PX+.62),PZ,10.2,'ינג',1.42,[150,142,124],{d0:-.08,d1:.12,vert:1,weight:.2}); mesh(M); mesh(G); H.trim(face('x',PX+.62),PZ-1.2,PZ+.4,2.75,.25); const g=group(14.25,1.62,-12.0); g.rotation.order='YXZ'; g.rotation.set(PI/2-.04,-.06,0); K.pin(0,0,0,{par:g,burnt:1}); K.ball(15.2,1.35,2.6,1.35,1); }
  rubble(HX0+.6,HX1-.6,HZ0+.6,HZ1-.6,3.4,190,{ember:.1,...HEAP}); rubble(LX0+.2,LX1-.2,LZ0+.4,LZ1-.4,2.0,70,{ember:.08,...HEAP});
},

// low heap of pale concrete with scraps of mulberry, stubs of the columns, the pylon foot and the scorched pin in front
destroyed2(H){
  const K=kit(H), {C,F}=K, {m,PI,bb,mesh,shade,pick,rubble,scorch,block,group}=H, L=[], SM=C.soot(MUL), SB=C.soot(C.BETON), HEAP={cols:[...SB,...SB,...C.BETON.map(q=>C.K(q,.85)),...MUL.map(q=>C.K(q,.8)),[60,54,50]]}, FL={kind:MUL,cols:C.BLOCK.map(q=>C.K(q,1.3)).concat(SM.slice(0,4)),keep:.6};
  scorch(HX0,LF,HZ0,HZ1); block(HX0,HX1,HZ0,HZ1,0,.4,m.slab); block(LX0,LX1,LZ0,LZ1,0,.35,m.slab); C.brokenwall(F.b,HZ0,HZ1,s=>2.4,FL); C.brokenwall(F.n,HX0,HX1,s=>2.8-Math.max(0,s)*.08,FL); C.brokenwall(F.z,HX0,-8,s=>1.8,FL); C.brokenwall(F.lz,LX0,LX1-3,s=>1.6,{kind:'stone',cols:C.soot(C.JER)}); RX.forEach((x,i)=>bb(L,x-.3,x+.3,.3,1.4+(i*7%5)*.35,HZ1-.65,HZ1-.05,shade(pick(SB),.15)));
  rubble(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,2.6,340,HEAP); rubble(LX0,LX1,LZ0+.3,LZ1-.3,1.6,130,HEAP); C.box({x0:PX-1.9,x1:PX+1.9,z0:PZ-1.9,z1:PZ+1.9},0,.9,'stone',{k:.7,core:m.slab,cols:C.soot(C.JER)}); [-1.45,1.45].forEach((o,k)=>bb(L,PX-.35,PX+.35,.9,k?3.4:2.4,PZ+o-.3,PZ+o+.3,shade(SB[1],.15))); mesh(L); const g=group(14.6,1.3,-4.6); g.rotation.order='YXZ'; g.rotation.set(0,.35,PI/2); K.pin(0,0,0,{par:g,burnt:1,upto:17});
}});
}
