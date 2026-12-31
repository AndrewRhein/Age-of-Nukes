// German mine (de-mine), 2 × 2 tiles: the same plan as `mine`. Kept: the tall headframe over the shaft with turning winding wheels, moving skips and ropes
// down to the winder house, the ore bin on its sunny side feeding the inclined gallery, the ore heap, the two-storey camp cabins, fan and haul truck.
// German: a Ruhr colliery ("Zeche"). The headframe is the twin winding tower of Zollverein in oxide red, raking legs on both sides and four wheels; winder
// house, collar house and bin are strict cubes of red brick in a black steel grid with a long ribbon of glass; the yellow board ZECHE; a small white office.
{
const PI=Math.PI, HX=2, HZ=0, HW=3, TOPH=43, SR=2.4;                              // headframe: middle over the shaft, height, wheels
const WX0=-17.5, WX1=-10, WZ0=-7, WZ1=7, WH=13.2;                                // winder house
const OX0=HX+HW, OX1=HX+HW+4.2, OZ0=HZ-2.6, OZ1=HZ+2.6, OY0=12, OY1=21;            // ore bin
const PX=13.6, PZ=-11.4, PR=5.2, PH=6.4, CA=[OX1-.2,17.2,HZ-1.2], CB=[PX,PH+3.4,PZ]; // ore heap, conveyor gallery
const KX0=-12.4, KX1=-2.4, KZ0=8.6, KZ1=14.6, KH=3.1;                             // cabins
const OXR=[158,66,46], ORE=[[104,98,92],[92,86,80],[118,110,100],[84,78,74],[126,104,88]], LT=[255,226,160], W=[238,235,226], WHL=['sheave0','sheave1','sheave2','sheave3'];

registerBuilding({ id:'de-mine', name:'German Colliery', role:'Hoists ore from a deep shaft · 2 × 2 tiles', dist:96, ty:14, seed:83,
// in the game the winder runs: one skip rises in the headframe while the other drops, and the winding wheels turn
// against each other with the ropes, then the winder reverses.
anim:{ frames:16, fps:6, run(root,t){ const d=2.3*(1-Math.cos(2*Math.PI*t))/2, a=d/SR; root.getObjectByName('skip0').position.y=d; root.getObjectByName('skip1').position.y=-d; WHL.forEach((n,i)=>{ root.getObjectByName(n).rotation.z=i%2?-a:a; }); } },

build(H){
  const C=DE(H), {flip}=C, {THREE,add,frustum,m,V,cy,at,bg,bb,shade,pick,face,trim,hazard,shutter,unit,mesh,GEO,block,flat,lattice,pipe,YEL,RED,drum,wheels,place,tufts}=H, ST=[C.STAHL,C.K(C.STAHL,1.15)], DK=C.STAHL;
  const lamp=(L,Q,F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.9,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.84,LT); };
  // a cube of brick in a black steel grid; ribbon = rows of the grid that are glass
  const cube=(x0,x1,z0,z1,y0,y1,{nx,nz,ny,ribbon=[],holes=[[],[]],p=.5,back=1,warm=.2})=>{ block(x0+.05,x1-.05,z0+.05,z1-.05,y0,y1,m.slab); const cell=(i,j)=>ribbon.includes(j)?'g':'b'; [[face('x',x1),z0,z1,nz,holes[0]],[face('z',z1),x0,x1,nx,holes[1]],...(back?[[flip(face('x',x0)),z0,z1,nz],[flip(face('z',z0)),x0,x1,nx]]:[])].forEach(([F,a,b,n,h=[]])=>C.stahlfach(F,a,b,y0+.05,y1,{nx:n,ny,cell,holes:h,warm})); return flat(x0,x1,z0,z1,y1,{p,o:.2}); };

  // ---------- twin winding tower ----------
  { const T=C.foerderturm(HX,HZ,TOPH,{b:10.4,w:4.2,r:SR,q:OXR}), L=[], D=T.deck; T.wheels.forEach((g,i)=>{ g.name=WHL[i]; const p=g.position; L.push([bg([p.x-SR*.9,p.y+SR*.42,p.z],[WX1+.3,WH-2.4,p.z*1.7],.07,.07,4),[30,30,32]]); if(i<2) L.push([bg([p.x+(i?-1:1)*SR,p.y,p.z],[p.x+(i?-1:1)*SR,26,p.z],.06,.06,4),[30,30,32]]); });
    [12,24].forEach(y=>bb(L,HX-1.5,HX+1.5,y-.25,y,HZ-1.5,HZ+1.5,[96,104,110])); for(let y=6.8;y<D;y+=.5) bb(L,HX+1.62,HX+1.7,y,y+.07,HZ+.5,HZ+1.2,DK); [.5,1.2].forEach(o=>bb(L,HX+1.62,HX+1.72,6.4,D,HZ+o-.04,HZ+o+.04,DK));
    [[25,28.6,HZ-1.25,HZ-.15,C.GELB],[26.5,30,HZ+.15,HZ+1.25,[214,168,34]]].forEach(([y0,y1,z0,z1,q],i)=>{ const K=[],g=H.group(0,0,0); g.name='skip'+i; bb(K,HX-1.0,HX+1.25,y0,y1,z0,z1,q); add(H.merge(K),m.any,0,0,0,g); });
    mesh(L); [-1,1].forEach(e=>{ const x=HX+e*(SR*1.25+1.2); add(cy(.06,.06,1.7,5),m.dark,x,D+.85,HZ+2.1); add(new THREE.SphereGeometry(.26,8,6),m.lamp,x,D+1.8,HZ+2.1); }); }

  // ---------- collar house over the shaft mouth ----------
  { const x0=HX-HW-.4,x1=HX+HW+.4,z0=HZ-HW-.4,z1=HZ+HW+.4,E=6.4,FX=face('x',x1),FZ=face('z',z1),L=[],Q=[]; cube(x0,x1,z0,z1,0,E,{nx:3,nz:3,ny:2,ribbon:[1],holes:[[[HZ-2.2,HZ+2.2,0,4.2]],[[HX-1.6,HX+1.6,0,4.2]]]});
    shutter(FX,HZ-1.6,HZ+1.6,.1,3.9,C.MOOS); hazard(FX,HZ-2.2,HZ-1.6,0,4,0,.5,1); hazard(FX,HZ+1.6,HZ+2.2,0,4,0,.5,1); FX.bx(HZ-2.3,HZ+2.3,3.9,4.3,0,.7,m.steel);
    FZ.bx(HX-1.5,HX+1.5,0,4.0,0,.1,m.black); for(let i=0;i<8;i++) FZ.bb(L,HX-1.4+i*.36,HX-1.24+i*.36,.1,3.9,.1,.24,C.GELB); FZ.bb(L,HX-1.8,HX+1.8,4.0,4.35,0,.6,DK);
    [-.5,.5].forEach(o=>bb(L,x1,x1+6.4,0,.18,HZ+o-.06,HZ+o+.06,[110,114,116])); for(let i=0;i<9;i++) bb(L,x1+.2+i*.7,x1+.5+i*.7,0,.08,HZ-.8,HZ+.8,[96,80,64]); bb(L,x1+2.6,x1+4.6,.4,1.6,HZ-.75,HZ+.75,[214,170,46]); bb(L,x1+2.7,x1+4.5,1.6,1.9,HZ-.65,HZ+.65,pick(ORE)); [[x1+3.0],[x1+4.2]].forEach(([x])=>[-1,1].forEach(s=>L.push([at(cy(.3,.3,.12,10),x,.32,HZ+s*.5,PI/2),[40,42,44]])));
    lamp(L,Q,FX,HZ+2.8,3.4); lamp(L,Q,FZ,HX-2.5,3.4); mesh(L); mesh(Q,m.sign); trim(FX,z0,z1,E+.0,.36); trim(FZ,x0,x1,E+.0,.36); }

  // ---------- ore bin: a brick cube hung in the legs, hopper and chute below ----------
  { const FX=face('x',OX1),FZ=face('z',OZ1),L=[]; cube(OX0,OX1,OZ0,OZ1,OY0,OY1,{nx:2,nz:2,ny:3,ribbon:[1],p:.4,warm:.35}); trim(FX,OZ0,OZ1,OY1-.05,.34); trim(FZ,OX0,OX1,OY1-.05,.34);
    frustum([[OX0,OZ0],[OX1,OZ0],[OX1,OZ1],[OX0,OZ1]],[[OX0,OZ0],[OX1,OZ0],[OX1,OZ1],[OX0,OZ1]],OY0-.4,OY0,m.dark); frustum([[OX0+1.4,HZ-.8],[OX1-1.2,HZ-.8],[OX1-1.2,HZ+.8],[OX0+1.4,HZ+.8]],[[OX0+.2,OZ0+.2],[OX1-.2,OZ0+.2],[OX1-.2,OZ1-.2],[OX0+.2,OZ1-.2]],OY0-4,OY0-.4,m.plateG);
    [OZ0+.3,OZ1-.3].forEach(z=>{ const x=OX1-.3; bb(L,x-.3,x+.3,0,OY0-.4,z-.3,z+.3,shade(OXR,.1)); L.push([bg([x,.5,z],[OX0,OY0-.6,z],.13,.13,4),OXR]); bb(L,x-.6,x+.6,0,.4,z-.6,z+.6,C.BETON[1]); }); bb(L,OX0+1.6,OX1-1.4,OY0-6,OY0-4,HZ-.5,HZ+.5,C.GELB); mesh(L); }

  // ---------- inclined conveyor gallery from the bin house out over the ore heap ----------
  { const L=[],A=V(...CA),B=V(...CB),d=B.clone().sub(A),len=d.length(),u=d.clone().normalize(),s=V(-u.z,0,u.x).normalize(),up=new THREE.Vector3().crossVectors(s,u).normalize(), P=(t,a,b)=>A.clone().addScaledVector(u,t).addScaledVector(s,a).addScaledVector(up,b).toArray();
    lattice(L,CA,CB,up.toArray(),s.toArray(),.75,[176,182,186],.1);
    // roof hood of small sheets and a belt with ore on it
    const n=Math.round(len/1.3); for(let i=0;i<n;i++){ [-1,1].forEach(k=>{ const p=P((i+.5)*len/n,k*.55,1.25), R=new THREE.Matrix4().makeRotationAxis(u,k*.42); const G=GEO(1.24,.12,1.15).applyMatrix4(new THREE.Matrix4().makeBasis(u,up,s)).applyMatrix4(R).translate(...p); L.push([G,shade(pick(C.SCHIEFER),.3)]); }); }
    for(let i=0;i<n*2;i++){ const p=P((i+.5)*len/(2*n),-.1,.85); L.push([at(GEO(.5,.28,.42),...p,i*.7,i*1.3,i*.5),shade(pick(ORE),.3)]); }
    for(let i=0;i<=n;i++){ const p=P(i*len/n,.85,1.05),q=P(i*len/n,.85,.45); L.push([bg(q,p,.04,.04,4),YEL]); } L.push([bg(P(0,.85,1.05),P(len,.85,1.05),.05,.05,4),YEL]);
    // trestle under the lower third, head pulley and discharge hood over the heap
    const T=P(len*.62,0,-.8); [[-1.1,-1.1],[1.1,-1.1],[-1.1,1.1],[1.1,1.1]].forEach(([a,b])=>{ L.push([bg([T[0]+a,0,T[2]+b],[T[0]+a*.5,T[1],T[2]+b*.5],.18,.18,4),shade(ST[0],.1)]); bb(L,T[0]+a-.5,T[0]+a+.5,0,.4,T[2]+b-.5,T[2]+b+.5,[150,148,142]); }); for(let y=3;y<T[1];y+=3) L.push([bg([T[0]-1,y,T[2]-1],[T[0]+1,y,T[2]+1],.08,.08,4),ST[1]],[bg([T[0]+1,y,T[2]-1],[T[0]-1,y,T[2]+1],.08,.08,4),ST[1]]);
    bb(L,PX-1.2,PX+1.2,PH+2.2,PH+4.6,PZ-1.2,PZ+1.2,[200,206,208]); L.push([at(cy(.5,.5,1.8,10),PX,PH+3.4,PZ,PI/2,Math.atan2(u.x,u.z),0),[60,64,66]]); mesh(L); }

  // ---------- ore heap: a cone of broken rock under the gallery ----------
  { const L=[]; add(new THREE.ConeGeometry(PR,PH,18),m.dark,PX,PH/2,PZ).scale.set(1,1,1); for(let i=0;i<420;i++){ const a=i*2.399,r=PR*Math.sqrt((i+.5)/420),y=PH*(1-r/PR); L.push([at(GEO(.55+(i%5)*.12,.35+(i%3)*.12,.5+(i%4)*.1),PX+Math.cos(a)*r,Math.max(.15,y-.1),PZ+Math.sin(a)*r,i*.7,i*1.1,i*.3),shade(pick(ORE),.35)]); } mesh(L); }

  // ---------- winder house: the big brick cube, a ribbon of glass round it, solar rows on top ----------
  { const FX=face('x',WX1),FZ=face('z',WZ1),L=[],Q=[],rp=[HZ-2.6,HZ+2.6,WH-3.2,WH-1.5],dr=[WX1-3.3,WX1-1.5,0,3.1]; const y=cube(WX0,WX1,WZ0,WZ1,0,WH,{nx:3,nz:5,ny:5,ribbon:[2],holes:[[rp],[dr]],p:.7});
    FX.bx(rp[0],rp[1],rp[2],rp[3],0,.1,m.black); FX.bb(L,rp[0]-.3,rp[1]+.3,rp[3],rp[3]+.3,0,1.3,DK); [-1,1].forEach(s=>FX.bb(L,HZ+s*2.75-.15,HZ+s*2.75+.15,rp[2]-.2,rp[3],0,.6,DK)); C.doors(FZ,WX1-2.4,1.4,2.7,{n:1,q:C.TANNE}); lamp(L,Q,FZ,WX1-2.4,3.5);
    C.hsign(C.off(FZ,.36),(WX0+WX1)/2,WH-2.0,'ZECHE',{size:1.42,pad:.4}); trim(FX,WZ0,WZ1,WH+.05,.42); trim(FZ,WX0,WX1,WH+.05,.42); C.pvreihen(WX0+.9,WX1-.9,WZ0+.9,3.4,WH+.15,{step:2.0,d:1.4,w:1.1}); unit(-13.7,WH+.1,5.2,2.2,1.1,1.8,1); C.downpipe(FZ,[WX0+.25],.1,WH-.3,{q:[92,98,102]}); mesh(L); mesh(Q,m.sign); }

  // ---------- pit office: two white storeys with ribbon windows, outside stair ----------
  { const L=[],Q=[], off=(x0,x1,z0,z1,y0,k)=>{ const y1=y0+KH, FZ=face('z',z1),FX=face('x',x1); block(x0,x1-.02,z0,z1-.02,y0,y1,m.slab); const a=C.bandfenster(FZ,x0+(k?.7:2.6),x1-.6,y0+1.15,y0+2.45,{ny:1,warm:.35}), b=C.bandfenster(FX,z0+.7,z1-.7,y0+1.15,y0+2.45,{ny:1,warm:.35}), d=k?[]:[[x0+.7,x0+2.1,0,2.7]], kd=k?'weiss':'klinker', o=k?{}:{cols:C.ZECHE};
      C.wall(FZ,x0,x1,y0+.02,y1,kd,{...o,holes:[a,...d]}); C.wall(FX,z0,z1,y0+.02,y1,kd,{...o,holes:[b]}); C.wall(flip(face('x',x0)),z0,z1,y0+.02,y1,kd,o); C.wall(flip(face('z',z0)),x0,x1,y0+.02,y1,kd,o); for(let i=0,n=Math.round((x1-x0)/1.7);i<n;i++) for(let j=0;j<3;j++) bb(L,x0-.3+i*(x1-x0+.6)/n+.02,x0-.3+(i+1)*(x1-x0+.6)/n-.02,y1,y1+.26,z0-.3+j*(z1-z0+.6)/3+.02,z0-.3+(j+1)*(z1-z0+.6)/3-.02,shade(W,.08)); };
    off(KX0,KX1,KZ0,KZ1,0,0); off(KX0,KX1-2.4,KZ0+1.4,KZ1-1.6,KH+.2,1); C.doors(face('z',KZ1),KX0+1.4,1.1,2.4,{n:1,q:C.TANNE}); lamp(L,Q,face('z',KZ1),KX0+2.6,2.6);
    for(let i=0;i<10;i++) bb(L,KX1+.1,KX1+1.5,i*.33,i*.33+.14,KZ1-(i+1)*.42,KZ1-i*.42+.05,[150,156,160]); L.push([bg([KX1+1.55,0,KZ1],[KX1+1.55,KH+.2,KZ1-4.2],.07,.07,4),DK],[bg([KX1+1.55,1.1,KZ1],[KX1+1.55,KH+1.3,KZ1-4.2],.06,.06,4),DK]); bb(L,KX1,KX1+1.6,KH-.0,KH+.25,KZ1-5.6,KZ1-4.2,W);
    [[KX1+.15,KZ0-.1,KX1+.15,KZ1-5.7],[KX1+.15,KZ1-4.1,KX1+.15,KZ1+.15],[KX1+.15,KZ1+.15,KX0-.1,KZ1+.15]].forEach(([a,b,c,d])=>{ [.45,.8,1.15].forEach(h=>L.push([bg([a,KH+.2+h,b],[c,KH+.2+h,d],.05,.05,4),W])); const n=Math.max(1,Math.round(Math.hypot(c-a,d-b)/1.4)); for(let k=0;k<=n;k++) L.push([bg([a+(c-a)*k/n,KH+.2,b+(d-b)*k/n],[a+(c-a)*k/n,KH+1.35,b+(d-b)*k/n],.05,.05,4),W]); });
    unit(KX0+2.4,KH*2+.46,KZ0+3.2,1.6,.9,1.6,1); mesh(L); mesh(Q,m.sign); trim(face('z',KZ1-1.6),KX0,KX1-2.4,KH*2-.1,.28); trim(face('x',KX1-2.4),KZ0+1.4,KZ1-1.6,KH*2-.1,.28); }

  // ---------- yard: mine ventilation fan with its flared stack, transformer, haul truck, loader, drums ----------
  { const L=[]; const fx=-5.6,fz=-12.2; bb(L,fx-2.6,fx+2.6,0,.4,fz-2.4,fz+2.4,[160,158,152]); L.push([at(cy(1.5,1.5,3.6,16),fx-.4,2.0,fz,0,0,PI/2),[176,182,186]],[at(cy(1.0,1.0,1.2,12),fx-2.7,2.0,fz,0,0,PI/2),C.TANNE]);
    for(let i=0;i<6;i++){ const r0=1.5+i*.32,r1=1.5+(i+1)*.32; L.push([at(new THREE.CylinderGeometry(r1,r0,1.3,18,1,true),fx+1.8,1.6+i*1.32+.65,fz),shade([196,202,204],.2)]); } add(cy(3.3,3.3,.3,18),m.dark,fx+1.8,9.6,fz); add(new THREE.CylinderGeometry(3.2,1.45,7.8,18),m.black,fx+1.8,5.5,fz);
    bb(L,fx+.6,fx+3,0,2.6,fz-1.2,fz+1.2,[176,182,186]);
    // transformer and switch cabinet by the winder house
    bb(L,-16.4,-12.4,0,.4,-12.2,-9.2,[160,158,152]); bb(L,-15.8,-13.4,.4,3,-11.8,-9.6,[106,122,108]); for(let i=0;i<5;i++) bb(L,-13.4,-13.1,.8,2.6,-11.6+i*.45,-11.4+i*.45,[124,140,126]); [-15.2,-14.4,-13.6].forEach(x=>L.push([at(cy(.14,.18,1.2,8),x,3.6,-10.7),[200,190,170]])); bb(L,-12.2,-10.6,.4,2.6,-11.8,-10.2,[176,182,184]);
    drum(L,14.8,4.2,C.MOOS); drum(L,15.9,3.6,RED); drum(L,15.7,5.0,C.MOOS); mesh(L); }
  // haul truck with a load of ore, headed out of the yard
  { const T=[],Y=[226,168,40],Y2=[200,146,32],BK=[30,30,30]; bb(T,-4.4,3.4,1.5,2.3,-1.6,1.6,[60,62,64]); bb(T,1.8,4.2,2.3,3.4,-2.2,2.2,Y2); bb(T,2.2,4.0,3.4,5.0,-2.2,-.6,Y); bb(T,2.3,3.9,3.9,4.8,-2.25,-.7,[92,148,162]); bb(T,4.0,4.3,2.4,3.3,-1.8,1.8,[54,56,58]);
    bb(T,-4.8,2.2,2.3,2.7,-2.5,2.5,Y2); [-1,1].forEach(k=>bb(T,-4.8,2.2,2.7,4.4,k*2.5-.2,k*2.5+.2,Y)); bb(T,1.8,2.3,2.7,4.4,-2.6,2.6,Y); bb(T,1.8,2.6,4.4,5.4,-2.7,2.7,Y2); for(let i=0;i<5;i++) bb(T,-4.6+i*1.4,-4.4+i*1.4,2.4,4.4,-2.8,2.8,Y2); bb(T,-4.9,-4.5,2.4,3.4,-2.6,2.6,Y2);
    for(let i=0;i<60;i++) T.push([at(GEO(.55,.4,.5),-4.2+(i%10)*.65,4.3+((i*7)%5)*.12,-2.1+((i*3)%7)*.66,i,i*2,i*3),shade(pick(ORE),.3)]);
    [[2.6,1.15,.9],[-2.8,1.15,1.6]].forEach(([x,r,o])=>[-1,1].forEach(s=>{ T.push([at(cy(r,r,o*.9,16),x,r,s*(1.7+o*.4),PI/2),BK],[at(cy(r*.5,r*.5,o*.9+.06,12),x,r,s*(1.7+o*.4),PI/2),[200,160,50]]); }));
    bb(T,4.1,4.25,2.9,3.2,-1.4,1.4,[255,240,200]); place(T,9.8,10.6,-.18,1.0); }
  // small wheel loader working the heap
  { const P=[],Y=[226,168,40],BK=[30,30,30]; bb(P,-2.4,1.4,.9,2.0,-1.0,1.0,Y); bb(P,-2.2,-.8,2.0,2.4,-.9,.9,[52,58,62]); bb(P,-.9,.8,2.0,3.6,-.85,.85,[92,148,162]); bb(P,-1.1,1.0,3.6,3.85,-1.0,1.0,Y); wheels(P,[[-1.6,-1.1],[-1.6,1.1],[1.0,-1.1],[1.0,1.1]],.85,.55); [-.7,.7].forEach(o=>P.push([bg([1.0,2.0,o],[3.3,1.2,o],.18,.16,4),Y])); bb(P,3.1,3.5,.2,1.9,-1.3,1.3,[90,88,84]); bb(P,3.5,4.4,.2,.4,-1.3,1.3,[90,88,84]); place(P,7.2,-13.2,0,1.1); }
  tufts([[-17.8,9.6],[-1.2,15.4],[16.8,4],[18.2,-6],[-8,-15.6]]);
} });
}
