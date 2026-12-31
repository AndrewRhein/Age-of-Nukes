// German reinforced wall (de-reinforced), 1 × 1 tile per segment, and its corner tower (de-reinforced-corner): same section, heights and joints as `reinforced`.
// Kept: thick leaning core on a wide toe that fills the tile, a buttress on both faces, a covered walk on top, the big corner pier both runs butt into, flush ends
// so that segments join (stones, posts and tiles repeat evenly over every joint).
// German: a medieval town wall as at Rothenburg. Brown rubble, red sandstone slits, an open oak gallery with braces under a red tiled roof; the corner is a round
// rubble tower with a half-timbered top and a red cone.
{
// ---------- every number (metres) ----------
const HL=2.4, TOE=.72, TW=2.35;                 // half the segment length; toe plinth: top, half width
const Y1=5.1, B0=2.0, T0=1.42;                  // leaning core: top, half width at the foot and the head
const hw=y=>B0+(y-TOE)*(T0-B0)/(Y1-TOE), LEAN=Math.atan((B0-T0)/(Y1-TOE));
const GY=7.05, RH=1.65, GX=1.62;                // gallery: eave, rise of the roof, half width
const PR=2.14, PH=7.2, PT=8.9;                   // corner tower: radius, corbels, eave
const RUB=[[158,140,118],[146,128,107],[172,154,130],[136,119,100],[164,150,132]], FOOT=[[128,116,102],[118,106,92],[138,126,112]], LT=[255,226,160];

registerBuilding({ id:'de-reinforced', name:'German Reinforced Wall', role:'Heavy town wall with a covered walk, segments join in a line · 1 × 1 tile', dist:17, ty:3.8, seed:45,
build(H){ const C=DE(H), {m,bb,at,GEO,shade,pick,mesh,face,THREE,R}=H, S=C.SAND, L=[], N=[];
  // toe and leaning rubble on both faces, stones end flush with the tile
  for(const sd of [1,-1]){ for(let i=0;i<4;i++) bb(L,sd>0?1.7:-TW,sd>0?TW:-1.7,0,TOE,-HL+i*1.2+(i?.02:0),-HL+(i+1)*1.2-(i<3?.02:0),shade(pick(FOOT),.2));
    const n=9,h=(Y1-TOE)/n/Math.cos(LEAN); for(let j=0;j<n;j++){ const y=TOE+(j+.5)*(Y1-TOE)/n,w=.6; for(let i=-1;i<8;i++){ const a=Math.max(-HL,-HL+(i+(j%2)*.5)*w),b=Math.min(HL,-HL+(i+1+(j%2)*.5)*w); if(b-a<.1||(Math.abs((a+b)/2)>.95&&Math.abs((a+b)/2)<1.45&&y>2.55&&y<4.05)) continue; const d=.2+R()*.07; L.push([at(GEO(d,h-.04,b-a-.04),sd*(hw(y)+d/2-.06),y,(a+b)/2,0,0,sd*LEAN),shade(pick(RUB),.28)]); } }
    // slits in red sandstone, buttress in the middle with a sloping cap
    for(const z of [-1.2,1.2]){ const o=(y,hh,zz,w,d,q,k=0)=>L.push([at(GEO(d,hh,w),sd*(hw(y)+d/2+k),y,z+zz,0,0,sd*LEAN),q]); o(3.3,1.0,0,.34,.05,[12,12,14],-.02); o(3.95,.24,0,.86,.26,shade(S[2],.1)); o(2.66,.24,0,.86,.26,shade(S[2],.1)); [-.28,.28].forEach(e=>o(3.3,1.06,e,.22,.22,shade(S[0],.12))); }
    for(let j=0;j<6;j++){ const y=TOE+(j+.5)*.6,d=.52-j*.055; L.push([at(GEO(d,.57,.84+(j%2)*.1),sd*(hw(y)+d/2),y,0,0,0,sd*LEAN),shade(pick(C.QUADER),.22)]); } L.push([at(GEO(.5,.16,1.05),sd*(hw(4.4)+.16),4.38,0,0,0,-sd*.75),shade(S[2],.08)]); }
  { const g=new THREE.ExtrudeGeometry(new THREE.Shape([[-B0+.02,.1],[B0-.02,.1],[T0-.02,Y1],[-T0+.02,Y1]].map(p=>new THREE.Vector2(...p))),{depth:2*HL-.3,bevelEnabled:false}); g.translate(0,0,-HL+.15); H.add(g,m.black); }
  for(const e of [1,-1]) for(let j=0;j<8;j++){ const y0=j*Y1/8,y1=y0+Y1/8,w=j?hw(Math.max(TOE,y1))-.03:TW-.05,n=3+(j%2); for(let i=0;i<n;i++) bb(L,-w+i*2*w/n+.02,-w+(i+1)*2*w/n-.02,y0+.02,y1-.02,e>0?HL-.16:-HL,e>0?HL:-HL+.16,shade(pick(j?RUB:FOOT),.25)); }
  // gallery: plank floor on beam ends, boarded breast, posts with braces, plate
  for(let i=0;i<8;i++) bb(L,-GX-.05,GX+.05,Y1,Y1+.14,-HL+i*.6+(i?.02:0),-HL+(i+1)*.6-(i<7?.02:0),shade(pick(C.HOLZ),.2)); bb(L,-.12,.12,Y1+.1,GY+RH*.7,-HL,HL,[24,20,18]);
  for(const sd of [1,-1]){ const X=(a,b)=>sd>0?[a,b]:[-b,-a], P=(a,b,y0,y1,z0,z1,q)=>bb(L,...X(a,b),y0,y1,z0,z1,q), T=()=>shade(C.EICHE,.2); for(let i=0;i<6;i++) P(1.3,GX+.24,Y1-.24,Y1,-2.1+i*.84-.09,-2.1+i*.84+.09,T());
    P(GX-.1,GX+.06,Y1+.02,Y1+.18,-HL,HL,T()); P(GX-.1,GX+.08,Y1+.88,Y1+1.02,-HL,HL,shade(C.HOLZ[2],.1)); P(GX-.12,GX+.08,GY-.2,GY,-HL,HL,T()); for(let i=0;i<4;i++) P(GX-.06,GX,Y1+.18,Y1+.88,-HL+i*1.2,-HL+(i+1)*1.2,shade(pick(C.CREMEF),.1));
    [[-HL,-HL+.1],[-1.29,-1.11],[-.09,.09],[1.11,1.29],[HL-.1,HL]].forEach(([a,b])=>P(GX-.12,GX+.07,Y1,GY,a,b,T())); const F=sd>0?face('x',GX-.04):C.flip(face('x',-GX+.04)); [-HL,-1.2,0,1.2].forEach((a,i)=>{ F.bar(L,[a+.1,Y1+.2],[a+1.1,Y1+.86],.1,.1,T()); F.bar(L,[a+.1,Y1+.86],[a+1.1,Y1+.2],.1,.1,T()); }); [-1.2,0,1.2].forEach(z=>[-1,1].forEach(e=>F.bar(L,[z,GY-.65],[z+e*.45,GY-.18],.1,.1,T()))); [-HL,HL].forEach(z=>F.bar(L,[z,GY-.65],[z-Math.sign(z)*.45,GY-.18],.1,.1,T()));
    P(GX-.7,GX-.3,GY-.4,GY-.3,-.2,.2,C.STAHL); bb(N,...X(GX-.66,GX-.34),GY-.46,GY-.4,-.16,.16,LT); }
  C.seamroof({kind:'gable',mat:'biber',x0:-GX,x1:GX,z0:-HL+.14,z1:HL-.14,y:GY,h:RH,over:.24,overl:.03,verge:0,ax:'z',gable:'bretter',fine:.62,s:.55});
  mesh(L); mesh(N,m.sign); } });

registerBuilding({ id:'de-reinforced-corner', name:'German Reinforced Wall Corner', role:'Round tower joining two runs · 1 × 1 tile', dist:21, ty:4.6, seed:55,
build(H){ const C=DE(H), {m,PI,mesh,add,cy,bb,shade,glaze}=H, S=C.SAND, L=[], B=[], a4=[0,1,2,3].map(i=>i*PI/2+PI/4);
  // square toe, round rubble shaft, corbels
  for(let i=0;i<4;i++) for(let j=0;j<4;j++) if(i%3===0||j%3===0) bb(L,-2.32+i*1.16+.02,-2.32+(i+1)*1.16-.02,0,TOE,-2.32+j*1.16+.02,-2.32+(j+1)*1.16-.02,shade(H.pick(FOOT),.22)); bb(L,-1.6,1.6,0,TOE-.05,-1.6,1.6,FOOT[1]);
  C.rundturm(0,0,PR,TOE-.05,PH,{cols:RUB,h:.48,len:.72,slits:a4.flatMap(a=>[[a-.14,2.9,.34,1.05],[a+.14,5.4,.34,1.05]])}); C.ringbox(B,0,0,TOE+.12,PR,{h:.26,d:.22,n:18,q:C.QUADER[3]}); C.ringbox(B,0,0,4.2,PR-.03,{h:.2,d:.18,n:18,q:S[1]}); mesh(B); C.kragsteine(0,0,PH-.6,PH+.1,PR-.05,PR+.08,{n:16,q:S[2]});
  // half-timbered lookout, team ring, red cone
  { const n=8,r=PR-.07,w=r*Math.tan(PI/n); add(cy(r/Math.cos(PI/n)-.06,r/Math.cos(PI/n)-.06,PT-PH-.1,n).rotateY(PI/8),m.black,0,(PH+PT)/2+.05,0); for(let k=0;k<n;k++){ const F=C.facet(0,0,r-.12,k*PI/4),P=[[0,PH+1.05]]; C.fachwerk(F,-w+.02,w-.02,PH+.1,PT,{step:1.2,w:.13,d:.17,holes:C.holes(P,.62,.75)}); C.fenster(F,P,.62,.75,{rahmen:'holz',k:.55,warm:.45}); } }
  C.kegel(0,0,PT+.1,PR-.03,2.6,{mat:'biber',n:18,fine:.62,ball:0}); { const K=[]; K.push([H.bg([0,PT+2.55,0],[0,PT+2.95,0],.05,.02,6),C.KUPFER]); mesh(K); }
  mesh(L); } });
}
