registerVehicle({ id:'cn-type055', nation:'China', name:'Type 055 (Renhai class)', role:'Large guided-missile destroyer', naval:true, draft:6.6,
build(K){
const {THREE:T,root,add,plate,frustum,group,mats,M,paint}=K, PI=Math.PI, tm=mats.team, SD=[1,-1], G={};
const memo=(k,f)=>G[k]||(G[k]=f()), lerp=(a,b,t)=>a+(b-a)*t, clamp=v=>Math.max(0,Math.min(1,v)), V=(...a)=>new T.Vector3(...a);
const range=(a,b,st,f)=>{const n=Math.max(1,Math.round((b-a)/st));for(let i=0;i<=n;i++)f(a+(b-a)*i/n,i)};
// box / cylinder standing on y; tube along +X starting at x; bar between two points
const bx=(w,h,d,m,x,y,z,p=root,ry=0)=>{const o=add(memo('b'+[w,h,d].map(v=>v.toFixed(2)),()=>new T.BoxGeometry(w,h,d)),m,x,y+h/2,z,p);o.rotation.y=ry;return o};
const cy=(a,b,h,m,x,y,z,p=root,n=10)=>add(memo('c'+[a,b,h.toFixed(2),n],()=>new T.CylinderGeometry(a,b,h,n)),m,x,y+h/2,z,p);
const tube=(r0,r1,L,m,x,y,z,p=root,n=10)=>{const o=add(memo('c'+[r1,r0,L,n],()=>new T.CylinderGeometry(r1,r0,L,n)),m,x+L/2,y,z,p);o.rotation.z=-PI/2;return o};
const bar=(a,b,r,m,p=root,n=5)=>{const A=V(...a),D=V(...b).sub(A),L=D.length(),o=add(memo('u'+n,()=>new T.CylinderGeometry(1,1,1,n)),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,p);o.scale.set(r,L,r);o.quaternion.setFromUnitVectors(V(0,1,0),D.normalize());return o};
const ball=(r,m,x,y,z,p=root,sy=1)=>{const o=add(memo('s'+r,()=>new T.SphereGeometry(r,20,14)),m,x,y,z,p);o.scale.y=sy;return o};
const ring=(a,b,m,x,y,z,p=root,n=32)=>{const o=add(new T.RingGeometry(a,b,n),m,x,y,z,p);o.rotation.x=-PI/2;return o};
const N=(g,n)=>{g.name=n;return g};
const mesh=(pos,m,p=root)=>{const g=new T.BufferGeometry(),uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]+pos[i+2]*.7,pos[i+1]+pos[i+2]*.7);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return add(g,m,0,0,0,p)};
const quad=(o,a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d);
// loft through chamfered sections [x, yBottom, yTop, halfWidth]
const loft=(S,m,p=root,c=.35)=>{const o=[],R=S.map(([x,a,b,w])=>{const h=(b-a)*c,k=w*(1-c);return[[x,a,k],[x,a+h,w],[x,b-h,w],[x,b,k],[x,b,-k],[x,b-h,-w],[x,a+h,-w],[x,a,-k]]});
 for(let i=0;i<R.length-1;i++)for(let j=0;j<8;j++){const k=(j+1)%8;quad(o,R[i][j],R[i+1][j],R[i+1][k],R[i][k])}
 for(let j=1;j<7;j++){o.push(...R[0][0],...R[0][j],...R[0][j+1]);const e=R[R.length-1];o.push(...e[0],...e[j+1],...e[j])}return mesh(o,m,p)};
// hull surface: s 0 (stern) .. 1 (bow)
const half=(s,y)=>{s=clamp(s);const d=H.draft,k=H.yk(s);if(y>=d)return lerp(H.bw(s),H.bd(s),Math.pow(clamp((y-d)/(H.yd(s)-d)),.8));return H.bw(s)*Math.sqrt(1-Math.pow(1-clamp((y-k)/(d-k)),2.6))};
const hp=(s,y,o=0)=>[lerp(H.xs(y),H.xb(y),s),y,half(s,y)+o], sOf=(x,y)=>(x-H.xs(y))/(H.xb(y)-H.xs(y)), zAt=(x,y)=>half(sOf(x,y),y);
const dk=x=>{let y=H.yd(.5);for(let i=0;i<4;i++)y=H.yd(clamp(sOf(x,y)));return y};
const skin=(lo,hi,m,rows,s0=0,s1=1,ns=44,pw=1)=>{const o=[],P=(i,j)=>{const s=lerp(s0,s1,i/ns);return hp(s,lerp(lo(s),hi(s),Math.pow(j/rows,pw)))},f=a=>[a[0],a[1],-a[2]];
 for(let j=0;j<rows;j++){for(let i=0;i<ns;i++){const a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1);quad(o,a,b,c,d);quad(o,f(a),f(d),f(c),f(b))}if(!s0){const a=P(0,j),d=P(0,j+1);quad(o,f(a),a,d,f(d))}}return mesh(o,m)};
const deckCap=(m,ns=44)=>{const o=[],P=i=>hp(i/ns,H.yd(i/ns));for(let i=0;i<ns;i++){const a=P(i),b=P(i+1);quad(o,a,b,[b[0],b[1],-b[2]],[a[0],a[1],-a[2]])}return mesh(o,m)};
const fy=v=>typeof v=='function'?v:()=>v;
const patch=(x0,x1,ya,yb,m,sd,out,n=1)=>{const o=[],A=fy(ya),Bb=fy(yb),P=(i,j)=>{const x=lerp(x0,x1,i/n),y=j<2?A(x):Bb(x);return[x,y,sd*(zAt(x,y)+(j%3?out:0))]};
 for(let i=0;i<n;i++)for(let j=0;j<3;j++)sd>0?quad(o,P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)):quad(o,P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j));return mesh(o,m)};
const DG=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
const segs=(str,h,f)=>{const w=.58*h,t=.17*h,R={a:[0,w,h-t,h],d:[0,w,0,t],g:[0,w,(h-t)/2,(h+t)/2],f:[0,t,h/2,h],b:[w-t,w,h/2,h],e:[0,t,0,h/2],c:[w-t,w,0,h/2]};[...str].forEach((c,i)=>[...DG[+c]].forEach(k=>{const r=R[k];f(r[0]+i*h*.8,r[1]+i*h*.8,r[2],r[3])}))};
const hullNum=(str,x,y,h,m,sd,out)=>segs(str,h,(a,b,c,d)=>sd>0?patch(x+a,x+b,y+c,y+d,m,1,out):patch(x-b,x-a,y+c,y+d,m,-1,out));
const deckNum=(str,x,y,z,h,m,ry,t=.12,p=root)=>{const g=group(x,y,z,p);g.rotation.y=ry;const W=(str.length*.8-.22)*h/2;segs(str,h,(a,b,c,d)=>bx(b-a,t,d-c,m,(a+b)/2-W,0,h/2-(c+d)/2,g));return g};
const rail=(P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;bx(r*2,h,r*2,m,lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t))}}};
const edge=(x0,x1,st,ins,sd)=>{const P=[];range(x0,x1,st,x=>{const y=dk(x);P.push([x,y-.03,sd*(zAt(x,y)-ins)])});return P};
// superstructure block with sloped walls, and things hung on its walls
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const o=(e,f,g)=>ch?[[e,-g+ch],[e+ch*.85,-g],[f-ch*.85,-g],[f,-g+ch],[f,g-ch],[f-ch*.85,g],[e+ch*.85,g],[e,g-ch]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.3)=>{const c=y+h/2;return f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c),b.p)};
const row=(b,f,u0,u1,n,y,w,h,m,t)=>{for(let i=0;i<n;i++)hang(b,f,n>1?lerp(u0,u1,i/(n-1)):u0,y,w,h,m,t)};
// weathering and fine structure
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
const rust=M(0x6b4630,{transparent:true,opacity:.22,depthWrite:false}),grime=M(0x2e3230,{transparent:true,opacity:.22,depthWrite:false});
const streaks=(x0,x1,st,top,lo,o)=>SD.forEach(sd=>range(x0,x1,st,x=>{x+=R()*st*.7;const y=dk(x)-top-R()*.8,L=(y-lo)*(.25+R()*.6);patch(x,x+.1+R()*.22,y-L,y,R()<.6?rust:grime,sd,o)}));
const strip=(b,f,u0,u1,n,y,h,fr)=>{const L=u1-u0;hang(b,f,(u0+u1)/2,y,L,h,gl,.16);for(let i=0;i<=n;i++)hang(b,f,u0+L*i/n,y-.05,.12,h+.1,fr,.24);[y-.1,y+h].forEach(q=>hang(b,f,(u0+u1)/2,q,L+.12,.1,fr,.28))};
const door=(b,f,u,y)=>{hang(b,f,u,y,.95,1.95,trim,.14);hang(b,f,u,y+.12,.75,1.7,sup,.2);hang(b,f,u+.25,y+.9,.1,.25,steel,.28)};
const louv=(b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,dkg,.16);const n=Math.round(h/.28);for(let i=0;i<n;i++)hang(b,f,u,y+.06+i*h/n,w-.1,.09,trim,.26)};
const vent=(x,y,z,k=1)=>{cy(.22*k,.26*k,.7*k,sup,x,y-.05,z,root,8);cy(.4*k,.36*k,.22*k,trim,x,y+.62*k,z,root,8)};
const unit=(x,y,z,w,h,d)=>{bx(w,h,d,trim,x,y-.03,z);bx(w*.7,.08,d*.7,dkg,x,y+h-.03,z)};
const ladder=(x,y0,y1,z,ax)=>{for(const d of[-.25,.25])bar(ax?[x+d,y0,z]:[x,y0,z+d],ax?[x+d,y1,z]:[x,y1,z+d],.035,wire,root,4);for(let y=y0+.3;y<y1;y+=.45)ax?bx(.5,.05,.05,wire,x,y,z):bx(.05,.05,.5,wire,x,y,z)};
const seams=(xs,rows,o)=>SD.forEach(sd=>{xs.forEach(x=>patch(x-.03,x+.03,H.draft+.6,q=>dk(q)-.05,seam,sd,o));rows.forEach(t=>patch(H.xs(9)+.6,H.xb(H.draft)-3,q=>lerp(H.draft+.6,dk(q),t),q=>lerp(H.draft+.6,dk(q),t)+.05,seam,sd,o,36))});
const raft=(x,y,z,m)=>{tube(.32,.32,1.25,m,x-.62,y+.42,z,root,8);for(const d of[-.38,.38]){bx(.09,.68,.68,trim,x+d,y+.08,z);bx(.09,.2,.8,dkg,x+d,y-.03,z)}};
const hullM=paint(0x9ba4a8),sup=paint(0x9fa8ab),deck=paint(0x4b332c),fd=paint(0x45494a),low=paint(0x552824),trim=paint(0x868f93),dkg=paint(0x4b5256),lid=paint(0x505759),
 white=M(0xc9cbc8),blk0=M(0x1f2123),wire=M(0x8f979b),seam=M(0x848d91),gl=M(0x17262e,{roughness:.3}),arr=M(0x566167),dome=M(0xa9b0b1,{flatShading:false}),steel=mats.steel,bul=paint(0x9ba4a8,{side:T.DoubleSide});
const WL=6.6,DY=13.6,H={draft:WL,xs:y=>-90+Math.max(0,WL-y)*.8,xb:y=>y>WL?82+(y-WL)*.75:82-(WL-y)*.5,yd:s=>DY+(s>.55?3.7*Math.pow((s-.55)/.45,2):0),
 bw:s=>9.9*(s<.45?lerp(.86,1,Math.sin(s/.45*PI/2)):1-Math.pow((s-.45)/.55,1.9)),bd:s=>10.5*(s<.4?lerp(.94,1,s/.4):1-Math.pow((s-.4)/.6,3)),yk:s=>s<.32?4.3*Math.pow((.32-s)/.32,1.4):0};
skin(H.yk,()=>6.1,low,8,0,1,64,1.8);skin(()=>6.1,()=>7.3,blk0,1,0,1,64);skin(()=>7.3,H.yd,hullM,4,0,1,64);deckCap(deck,64);skin(H.yd,s=>H.yd(s)+1.25*clamp((s-.84)/.03),bul,1,.84,1,18);
{const b=add(new T.SphereGeometry(2.4,16,12),low,78,2.42,0);b.scale.x=2.4}
const xsm=[];range(-84,74,7.3,x=>xsm.push(x));seams(xsm,[.36,.68],.05);streaks(-88,70,9,1.2,7.4,.09);
SD.forEach(sd=>{const f=sd>0?'S':'P';
 patch(-89.6,85.5,q=>dk(q)-1.35,q=>dk(q)-.8,tm,sd,.16,56);
 for(let x=-66;x<52;x+=5){const y=dk(x)-2.6,o=cy(.2,.2,.24,gl,x,0,sd*zAt(x,y),root,8);o.rotation.x=PI/2;o.position.y=y}
 for(let x=-84;x<66;x+=8)patch(x,x+.6,q=>dk(q)-.55,q=>dk(q)-.25,dkg,sd,.12);
 for(let x=-52;x<30;x+=13.5)patch(x,x+.7,8.6,9.05,dkg,sd,.12);
 hullNum('101',sd>0?58.4:66.45,8.5,3.2,blk0,sd,.12);hullNum('101',sd>0?58.85:65.75,8.85,3.2,white,sd,.2);
 // mooring ports in the enclosed bow and quarter, anchor in its pocket
 [[70,72.4],[74,76],[-88.5,-86.4],[-85,-82.9],[-80,-78]].forEach(([a,b])=>{patch(a,b,q=>dk(q)-2.9,q=>dk(q)-1.75,trim,sd,.1);patch(a+.2,b-.2,q=>dk(q)-2.75,q=>dk(q)-1.9,blk0,sd,.16)});
 patch(76.6,79,q=>dk(q)-4.6,q=>dk(q)-2.8,dkg,sd,.12);{const y=dk(77.7)-5.1;bx(.35,2,.35,steel,77.8,y,sd*(zAt(77.8,y+1)+.2));bx(1.7,.45,.45,steel,77.8,y,sd*(zAt(77.8,y)+.25))}
 for(let i=0;i<6;i++)for(const x of[-88.4,71.4])patch(x,x+.5,7.4+i*.6,7.62+i*.6,white,sd,.12);
 patch(-30,26,1.5,1.75,low,sd,.9,10);bar([-81,2.4,sd*4.3],[-46,3,sd*4],.26,steel);[1,-1].forEach(d=>bar([-78,2.45,sd*4.3],[-77.6,5,sd*4.3+d*1.1],.2,low));
 const pr=N(group(-81,2.4,sd*4.3),'propeller_'+(sd>0?1:2));tube(.45,.3,1.2,mats.brass,-.8,0,0,pr);for(let i=0;i<5;i++){const q=group(0,0,0,pr);q.rotation.x=i*PI*2/5;bx(.16,1.95,.95,mats.brass,0,.2,0,q).rotation.y=.5}
 bx(2.3,4.4,.4,low,-85,.7,sd*4.3);
 rail(edge(27,72,5,.22,sd),1.1,wire,2.2,.04);
 {const y=dk(71);cy(.65,.72,.8,trim,72.2,dk(72)-.05,sd*1.5,root,12);cy(.86,.86,.2,steel,72.2,dk(72)+.7,sd*1.5,root,12);bar([72.8,dk(73)+.2,sd*1.45],[80,dk(80)+.14,sd*.9],.12,dkg)}
 for(const x of[81,76,68,54,33])for(const d of[0,.95])cy(.22,.26,.7,steel,x+d,dk(x)-.05,sd*Math.max(.6,zAt(x,dk(x))-1.05),root,8);
 // breakwater
 bx(.14,1.05,5.6,sup,66.8,dk(66.8)-.15,sd*2.5).rotation.y=sd*.42;for(let i=0;i<4;i++)bar([66.1-i*.5,dk(66)-.05,sd*(1+i*1.15)],[66.75-i*.5,dk(66)+.75,sd*(1+i*1.15)],.06,sup);
 {const o=bx(7,.12,.45,tm,58.2,dk(58.2)-.02,sd*6.1);o.rotation.z=.055;o.rotation.y=sd*.17}
 vent(69,dk(69),sd*3,1.2);vent(54,dk(54),sd*5.4,1.2);bx(1.2,.7,.8,trim,52.4,dk(52)-.05,sd*5);
 // walkway stripes on the foredeck
 for(let x=31;x<54;x+=3.2)bx(2.2,.05,.14,white,x,dk(x)-.0,sd*7).rotation.z=.01;
});
cy(.06,.08,3,wire,87.4,dk(87)-.1,0,root,5);[[79,0],[70,-.4],[55,4],[55,-4],[52.6,0]].forEach(q=>{bx(1.2,.32,1.2,trim,q[0],dk(q[0])-.06,q[1]);bx(.95,.1,.95,dkg,q[0],dk(q[0])+.24,q[1])});
range(32,78,4.6,x=>bx(.08,.06,zAt(x,dk(x))*1.8,seam,x,dk(x),0));
bx(.2,.5,17,tm,-90.02,12.3,0);{const g=deckNum('101',-90.05,8.4,0,1.7,white,0,.14);g.rotation.set(PI/2,0,PI/2)}[-6.8,-4.4,4.4,6.8].forEach(z=>{bx(.16,1.3,1.9,trim,-90,9.8,z);bx(.2,1.05,1.65,blk0,-90.02,9.92,z)});bx(.16,2.6,3,trim,-90,8.1+1.9,0);bx(.2,.06,2.8,dkg,-90.02,11.2,0);
// 130 mm gun: faceted stealth shield
{const k=1.12,x=60,y=dk(60);cy(2.2,2.3,.5,dkg,x,y-.15,0,root,20);const t=N(group(x,y+.3,0),'turret_1'),S=a=>a.map(q=>q.map(v=>v*k)),b0=S([[-2.6,-1.3],[-2,-1.75],[1.2,-1.75],[2.6,-.7],[2.6,.7],[1.2,1.75],[-2,1.75],[-2.6,1.3]]);
 frustum(b0,S([[-2.7,-1.35],[-2.1,-1.85],[1.1,-1.85],[2.5,-.75],[2.5,.75],[1.1,1.85],[-2.1,1.85],[-2.7,1.35]]),0,.7*k,sup,t);frustum(S([[-2.7,-1.35],[-2.1,-1.85],[1.1,-1.85],[2.5,-.75],[2.5,.75],[1.1,1.85],[-2.1,1.85],[-2.7,1.35]]),S([[-2.2,-.9],[-1.7,-1.1],[-.3,-1.1],[.7,-.45],[.7,.45],[-.3,1.1],[-1.7,1.1],[-2.2,.9]]),.7*k,2.75*k,sup,t);
 plate(S([[-1.8,-.7],[-.5,-.7],[-.5,.7],[-1.8,.7]]),2.73*k,2.73*k+.12,tm,t,0);bx(.1,1.3,.9,trim,-2.72*k,.5*k,0,t);
 const b=N(group(1.6*k,1.35*k,0,t),'barrel_1');b.rotation.z=.1;bx(1.4,.9,.8,dkg,0,-.45,0,b);tube(.32,.26,1.7,trim,.5,0,0,b,12);tube(.17,.13,6.6,dkg,2,0,0,b,12);tube(.19,.19,.5,dkg,4,0,0,b,12)}
// flush vertical launch cells, eight to a module
const vls=(x0,z0,nx,nz,y,p)=>{const mx=.5,my=.5,W=nx*p+(nx/4-1|0)*mx,D=nz*p+my;bx(W+1,.42,D+1,trim,x0+W/2,y,z0+D/2);let q=0;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=x0+(i+.5)*p+(i>>2)*mx,z=z0+(j+.5)*p+(j>=nz/2?my:0),g=N(group(x-p/2+.1,y+.42,z),'hatch_'+(++hn));bx(p-.16,.16,p-.16,lid,p/2-.1,-.03,0,g);bx(.14,.07,p*.5,dkg,.22,.11,0,g)}
 bx(W,.08,.2,dkg,x0+W/2,y+.4,z0+D/2);SD.forEach(s=>bx(W+1,.1,.2,tm,x0+W/2,y+.4,z0+D/2+s*(D/2+.36)))};let hn=0;
vls(36.4,-5.3,8,8,dk(41)-.12,1.26);
// close-in gun on its own deckhouse
const GB=blk(27.5,34.2,4,13.6,17.2,sup,0,.9,.5,1.6);roof(GB,deck,.1,.25);
{const x=30.4,y=17.3;cy(1.55,1.7,.5,trim,x,y-.05,0,root,18);const t=N(group(x,y+.45,0),'turret_2');frustum([[-1.6,-1.25],[1.1,-1.25],[1.5,-.8],[1.5,.8],[1.1,1.25],[-1.6,1.25]],[[-1.3,-1],[.6,-1],[.9,-.6],[.9,.6],[.6,1],[-1.3,1]],0,2.3,sup,t);SD.forEach(s=>{const c=cy(.75,.75,.6,trim,-.2,0,s*1.3,t,16);c.rotation.x=PI/2;c.position.y=1.15});
 cy(.4,.5,.5,trim,-.6,2.25,0,t,12);ball(.6,dome,-.6,3.2,0,t);bx(.5,.5,.6,trim,.45,2.25,.45,t);const b=N(group(1.1,1.3,0,t),'barrel_2');b.rotation.z=.1;tube(.42,.4,1,dkg,.1,0,0,b,14);for(let i=0;i<11;i++){const a=i/11*2*PI;tube(.055,.055,2.4,blk0,1,Math.sin(a)*.28,Math.cos(a)*.28,b,5)}tube(.36,.36,.14,dkg,2.2,0,0,b,14);tube(.36,.36,.14,dkg,3.2,0,0,b,14)}
// forward superstructure
const B1=blk(-6,28,9.7,13.5,17,sup,0,1.5,.6,4.6),T1=blk(-1,26,9.1,17,27,sup,1.6,2.3,1.5,5.2),BR=blk(4.4,23.7,7.6,27,30.3,sup,.6,.4,.35,5.2);
[B1,T1,BR].forEach(b=>roof(b,deck,.1,.3));
const wallAt=(b,f,s,y,tilt)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=tilt;return q};
const face=(q,w,h)=>{bx(.3,h+.6,w+.6,trim,.08,-h/2-.3,0,q);bx(.3,h,w,arr,.2,-h/2,0,q);for(let i=-2;i<=2;i++)bx(.3,h,.06,trim,.23,-h/2,i*w/5,q);for(let i=1;i<5;i++)bx(.3,.06,w,trim,.23,-h/2+i*h/5,0,q)};
[1,-1].forEach(f=>SD.forEach(s=>{const q=wallAt(T1,f,s,22.2,f>0?.265:.225);face(q,4.3,4.5);bx(.4,.14,4.9,trim,.05,2.45,0,q)}));
// bridge: window band on all faces with frames
strip(BR,'F',-2.2,2.2,5,28.1,1,trim);SD.forEach(s=>strip(BR,s>0?'S':'P',9.6,18.4,9,28.1,1,trim));SD.forEach(s=>{const q=wallAt(BR,1,s,28.6,.16);bx(.2,1,6.1,gl,.04,-.5,0,q);for(let i=-3;i<=3;i++)bx(.3,1.1,.12,trim,.06,-.55,i,q);[-.62,.52].forEach(y=>bx(.36,.1,6.3,trim,.05,y,0,q))});
bx(.8,.12,4.6,tm,22.7,30.4,0);SD.forEach(s=>{const o=bx(.8,.12,5.8,tm,21,30.38,s*4.55);o.rotation.y=-s*.705});
row(T1,'F',-2,2,4,25.2,.55,.55,gl,.14);door(BR,'A',0,27.1);
SD.forEach(s=>{const f=s>0?'S':'P';
 row(T1,f,6,20,8,25.2,.5,.5,gl,.14);row(T1,f,6,19,6,21.6,.42,.42,gl,.14);[5.6,19.6].forEach(x=>door(T1,f,x,17.1));louv(T1,f,12.4,17.8,4,2);louv(T1,f,8.4,18.1,1.8,1.4);door(T1,f,16.4,21.2);
 [-3,8,21.6].forEach(x=>door(B1,f,x,13.6));[2,14.6].forEach(x=>louv(B1,f,x,14.4,2.4,1.6));row(B1,f,-1,20,8,15.9,.4,.4,gl,.14);
 bar([-5,16.4,s*9.32],[23,16.4,s*9.32],.08,trim);bar([5,24.4,s*8.05],[20,24.4,s*8.05],.08,trim);range(4,21,2.4,x=>bar([x,17.1,s*9.12],[x,26.9,s*7.65],.04,seam));range(-5,22.6,2.6,x=>bar([x,13.6,s*9.72],[x,16.9,s*9.14],.04,seam));
 // side walkway, bridge wing
 bx(10,.16,1,trim,13,21,s*8.75);rail([[8,21.1,s*9.2],[18,21.1,s*9.2]],1.05,wire,1.7,.04);for(let x=8.6;x<18;x+=2.6)bar([x,21,s*9.1],[x,19.7,s*8.65],.07,trim);ladder(17.6,17.1,21,s*9,1);
 bx(3.4,.2,2.2,sup,17.4,26.95,s*8.5);bx(3.4,1.1,.1,sup,17.4,27.1,s*9.55);bx(.1,1.1,2,sup,19.05,27.1,s*8.6);bx(.1,1.1,2,sup,15.75,27.1,s*8.6);[16.2,18.6].forEach(x=>bar([x,27,s*9.2],[x,25.3,s*7.8],.09,sup));cy(.16,.2,1,dkg,18.4,27.15,s*9,root,6);bx(.45,.4,.45,trim,18.4,28.15,s*9);
 rail([[26.4,17.05,s*4.5],[22.6,17.05,s*9],[-5.6,17.05,s*9]],1.05,wire,1.9,.04);rail([[23.1,30.35,s*1.9],[18.9,30.35,s*7.05],[9.6,30.35,s*7.05],[5.3,30.35,s*2.2]],1,wire,1.8,.04);rail([[4.3,27.05,s*7.4],[1,27.05,s*3]],1,wire,1.8,.04);
 cy(.45,.55,.9,sup,19.4,30.35,s*3.9,root,12);ball(.7,dome,19.4,31.8,s*3.9);cy(.5,.6,.8,sup,2.6,27.05,s*3.9,root,12);ball(.85,dome,2.6,28.6,s*3.9);cy(.25,.3,.7,trim,20.4,30.35,s*1.6,root,8);bx(.5,.5,.4,dkg,20.4,31,s*1.6);
 // decoy launchers behind low bulwarks
 [[24.2,17.05,4.6],[-2.8,17.05,7.4]].forEach(([x,y,z],k)=>{const q=group(x,y,s*z);q.rotation.y=-s*(k?1.5:.75);bx(1.5,.35,1.7,trim,0,0,0,q);for(let i=0;i<4;i++)for(let j=0;j<4;j++)cy(.12,.12,1.2,dkg,-.5+i*.36,.28,-.55+j*.36,q,8).rotation.z=-.45});
 bar([8.6,30.2,s*6.7],[7.8,38.5,s*7.6],.05,dkg);bar([21.8,30.3,s*2.4],[22.6,35.5,s*2.8],.04,dkg);for(let i=0;i<5;i++)raft(6.4+i*1.65,17.05,s*8.55,white)});
// integrated mast: two faceted tiers with small arrays
const M1=blk(6.6,19,4.9,30.3,37,sup,1.3,1.6,1.4,3.1),M2=blk(8.8,16.8,3.3,37.1,41,sup,.8,.9,.7,2);
plate(M1.o(7.6,17.9,3.9),36.9,37.12,trim,root,0);plate(M1.o(7.9,17.6,3.6),37.1,37.2,deck,root,0);plate(M2.o(9.3,16.2,2.8),40.95,41.15,trim,root,0);
[1,-1].forEach(f=>SD.forEach(s=>{const q=wallAt(M1,f,s,33.8,.29);face(q,2.3,2.5);bx(.3,.9,.9,dkg,.06,1.75,-.8,q);bx(.3,.9,.9,dkg,.06,1.75,.8,q);const r=wallAt(M2,f,s,39,.27);face(r,1.4,1.7)}));
SD.forEach(s=>{const f=s>0?'S':'P';[[11,31.4],[13,31.4],[15,31.4],[12,34.6],[14,34.6]].forEach(([x,y])=>{hang(M1,f,x,y,1.5,1.5,trim,.16);hang(M1,f,x,y+.15,1.2,1.2,arr,.26)});hang(M2,f,12.7,38,1.6,2,trim,.16);hang(M2,f,12.7,38.15,1.3,1.7,arr,.26);hang(M1,f,12.8,36.4,4.6,.3,tm,.2);
 rail([[17.7,37.1,s*.9],[15.4,37.1,s*3.5],[10.1,37.1,s*3.5],[7.9,37.1,s*.9]],1,wire,1.3,.035);
 bar([12.6,41.1,s*.4],[12.6,41.7,s*4.2],.1,trim);[1.8,3,4.1].forEach(z=>{cy(.05,.05,1.3,dkg,12.6,41.3+z*.14,s*z,root,5);bx(.25,.35,.25,trim,12.6,40.95+z*.14,s*z)});cy(.3,.35,.5,trim,15.4,41.1,s*1.3,root,10);ball(.4,dome,15.4,41.9,s*1.3);bar([8.6,37.1,s*2.6],[7.9,40.6,s*3.1],.035,dkg)});
[['F',[31.4,34.2]],['A',[31.6,34.4]]].forEach(([f,L])=>L.forEach(y=>[-.8,.8].forEach(u=>{hang(M1,f,u,y,1.3,1.5,trim,.16);hang(M1,f,u,y+.15,1,1.2,arr,.26)})));ladder(6.9,27.1,30.3,2.4);
cy(1,1.15,.5,trim,12.6,41.1,0,root,16);cy(.85,.85,1.5,white,12.6,41.6,0,root,16);cy(.5,.85,.3,white,12.6,43.1,0,root,16);cy(.05,.07,2.6,dkg,12.6,43.3,0,root,6);bx(.1,.1,1.4,dkg,12.6,44.6,0);
let rn=0;const bars=(px,y,z,L,ry)=>{cy(.22,.32,.6,dkg,px,y-.05,z,root,10);const r=N(group(px,y+.52,z),'radar_'+(++rn));r.rotation.y=ry;bx(.5,.3,.55,trim,0,-.02,0,r);bx(.26,.32,L,white,0,.26,0,r)};bars(21.6,30.4,0,2.6,.5);bars(5.6,30.4,1.2,2,-.6);
// midships deckhouse, flush boat and stores doors, funnel
const B2=blk(-39.2,-5.8,9.85,13.5,17,sup,0,0,.6);roof(B2,deck,.1,.3);
const FN=blk(-23.6,-8.4,5,17,26.2,sup,1.7,1.5,1.4,1.6);{const c=-15.9,y=26.2,w=10;plate(FN.o(-21.4,-10.4,3.3),y-.05,y+.5,blk0,root,0);SD.forEach(s=>{[-3.6,0,3.6].forEach(u=>{cy(.78,.82,.8,dkg,c+u,y+.4,s*1.5,root,16);cy(.62,.62,.06,blk0,c+u,y+1.18,s*1.5,root,16)});const f=s>0?'S':'P';
 hang(FN,f,c,25,10.6,.55,tm,.16);louv(FN,f,-12.2,18.2,4.6,2.6);louv(FN,f,-19,18.2,4.2,2.6);louv(FN,f,c,22,7.4,1.5);door(FN,f,-15.6,17.1);bx(11.6,.14,.8,trim,c,21.3,s*4.75);rail([[-21.7,21.4,s*5.1],[-10.1,21.4,s*5.1]],1,wire,1.6,.035);range(-21,-10.8,2.05,x=>bar([x,17.1,s*5.02],[x*.86-2.2,26.1,s*3.62],.045,seam))});
 hang(FN,'A',0,25,3.6,.55,tm,.16);hang(FN,'F',0,25,3.6,.55,tm,.16);louv(FN,'F',0,18.4,3.4,3.6);ladder(-23.3,17,22,.0);bx(1.2,1.4,1.4,trim,-7.2,17.05,0)}
// twin funnel shoulders (intake boxes) ahead of the uptakes
SD.forEach(s=>{const f=s>0?'S':'P',I=blk(-14.4,-6.6,1.5,17,20.4,sup,.3,.7,.2,0,group(0,0,s*7));roof(I,deck,.08,.2);louv(I,f,-10.6,17.8,5,1.8);
 // boat bay shutters
 [[-20,8.6],[-31,5.4]].forEach(([x,w])=>{hang(B2,f,x,13.75,w+.4,2.9,trim,.12);hang(B2,f,x,13.9,w,2.6,sup,.18);for(let k=1;k<9;k++)hang(B2,f,x,13.9+k*.29,w,.05,dkg,.24)});[-9,-26.2,-36.4].forEach(x=>door(B2,f,x,13.6));louv(B2,f,-12.4,14.2,2,1.7);bar([-38.6,16.7,s*9.33],[-6,16.7,s*9.33],.08,trim);
 rail([[-6,17.05,s*8.95],[-39,17.05,s*8.95]],1.05,wire,1.9,.04);cy(.8,.95,1,sup,-26,17.05,s*7,root,14);ball(1.05,dome,-26,18.95,s*7);for(let i=0;i<6;i++)raft(-37.4+i*1.65,17.05,s*8.3,white);
 // provision crane folded along the deck edge
 cy(.3,.4,2.2,sup,-17,17,s*8,root,12);bar([-17,19.1,s*8],[-24,18.5,s*8.2],.16,sup);bar([-17,19.6,s*8],[-24,18.7,s*8.2],.03,dkg);cy(.22,.26,.9,trim,-17,18.9,s*8,root,10);vent(-28.5,17.05,s*7.6,1.3)});
// aft launch cells on a raised block, hangar
const VB=blk(-38.6,-25.4,5.9,17,18.4,sup,0,.4,.2);roof(VB,deck,.08,.2);vls(-36.4,-5.3,6,8,18.4,1.26);
const HG=blk(-62,-39,9.85,13.5,20.8,sup,.4,.3,1,0);roof(HG,deck,.1,.3);
SD.forEach(s=>{const f=s>0?'S':'P';[-42,-58.6].forEach(x=>door(HG,f,x,13.6));[-46,-54].forEach(x=>louv(HG,f,x,14.6,2.8,1.8));row(HG,f,-57,-43,5,18.4,.42,.42,gl,.14);bar([-61,19.9,s*9.05],[-40,19.9,s*9.05],.08,trim);range(-60.6,-40.4,2.5,x=>bar([x,13.6,s*9.87],[x,20.7,s*8.88],.04,seam));
 rail([[-39.6,20.85,s*8.55],[-61.3,20.85,s*8.55]],1.05,wire,1.9,.04);const z=s*4.4;bx(.3,5.2,6.4,lid,-61.85,13.6,z);for(let k=0;k<9;k++)bx(.36,.07,6.3,dkg,-61.86,14.1+k*.52,z);for(const d of SD)bx(.55,5.6,.28,trim,-61.8,13.55,z+d*3.35);bx(.55,.3,7,trim,-61.75,18.95,z);
 cy(.8,.95,.9,sup,-42.4,20.85,s*6.4,root,14);ball(1.05,dome,-42.4,22.65,s*6.4);unit(-47,20.9,s*5.6,1.6,.8,1.2);vent(-50.5,20.85,s*7,1.4);
 const q=group(-58.4,20.85,s*6.6);q.rotation.y=-s*1.6;bx(1.5,.35,1.7,trim,0,0,0,q);for(let i=0;i<4;i++)for(let j=0;j<4;j++)cy(.12,.12,1.2,dkg,-.5+i*.36,.28,-.55+j*.36,q,8).rotation.z=-.45});
rail([[-61.4,20.85,-8.5],[-61.4,20.85,8.5]],1.05,wire,1.9,.04);bx(.6,1.1,2.6,trim,-61.6,20.7,0);bx(.12,.6,2.2,gl,-61.92,21,0);bx(.6,.12,12,tm,-60.4,20.88,0);bx(6,.1,2.4,dkg,-47,20.86,0);cy(.4,.5,1.6,trim,-44.4,20.8,0,root,10);bx(.6,.8,.8,dkg,-44.4,22.4,0);
// 24-round point-defence launcher
{cy(1,1.2,.8,trim,-54.6,20.8,0,root,18);const t=N(group(-54.6,21.6,0),'turret_3');t.rotation.y=PI;bx(1.4,.3,2.2,trim,0,0,0,t);SD.forEach(s=>bx(1,1.7,.28,sup,-.1,.2,s*1.12,t));const b=N(group(0,1.5,0,t),'barrel_3');b.rotation.z=.2;bx(2.6,1.35,1.9,sup,.1,-.68,0,b);for(let i=0;i<6;i++)for(let j=0;j<4;j++)bx(.12,.24,.22,dkg,1.38,-.6+j*.32,-.75+i*.3,b)}
// flight deck with nets
SD.forEach(s=>range(-87.6,-64.6,2.45,x=>{const e=zAt(x,DY),o=bx(2.3,.06,1.4,dkg,x,DY-.2,s*(e+.6));o.rotation.x=-s*.2;for(const u of[-1.15,1.15])bar([x+u,DY-.35,s*(zAt(x+u,DY)-.1)],[x+u,DY+.04,s*(e+1.35)],.05,wire,root,4);bar([x-1.2,DY+.04,s*(e+1.35)],[x+1.2,DY+.04,s*(e+1.35)],.05,wire,root,4)}));
const FY=DY+.14;plate([[-89.7,-9.6],[-62.2,-10],[-62.2,10],[-89.7,9.6]],DY-.02,FY,fd,root,0);const cx=-77;
ring(5.5,5.9,tm,cx,FY+.13,0,root,48);ring(3.9,4.15,white,cx,FY+.12,0,root,48);SD.forEach(s=>{bx(26,.1,.18,white,-76,FY,s*9);bx(25,.08,.16,steel,-75,FY,s*2.2);for(let x=-88;x<-63;x+=3.8)cy(.12,.15,.18,trim,x,FY-.02,s*9.4,root,8);bx(9,.1,.16,white,-68,FY,s*5.4).rotation.y=s*.35});
bx(26,.1,.16,white,-76,FY,0);bx(.2,.1,18,white,-71,FY,0);bx(.2,.1,17.8,white,-88.4,FY,0);bx(.4,.1,17,tm,-63.2,FY,0);deckNum('01',-86.4,FY,6.6,1.6,white,-PI/2,.1);range(-86,-65,4.8,x=>bx(.06,.05,19,dkg,x,FY,0));[[-69,3,4,1.2],[-81,-3,2.4,2],[-74,4,3,1]].forEach(q=>bx(q[2],.03,q[3],grime,q[0],FY,q[1]));
// Z-20 patrol helicopter
{const h=N(group(-69.4,FY,0),'aircraft_1');h.rotation.y=.06;const hb=paint(0x9fa7aa),hs=paint(0x7b858a);
 loft([[-3.6,1.25,2.8,.65],[-2.2,.72,2.9,1.1],[2.4,.66,2.88,1.17],[3.7,.76,2.35,1.02],[4.6,.95,1.75,.65],[5.1,1.12,1.5,.3]],hb,h);loft([[-2.2,.7,1.15,1.13],[2.4,.64,1.15,1.2],[3.7,.74,1.12,1.04]],hs,h,.2);loft([[-3.2,2.7,3.35,.45],[-1.6,2.7,3.7,.95],[1.4,2.7,3.7,.95],[2.3,2.8,3.2,.6]],hb,h);
 SD.forEach(s=>{tube(.36,.34,2.2,hb,-1.9,3.15,s*1,h,10);tube(.27,.27,.06,blk0,.3,3.15,s*1,h,10);tube(.25,.25,.06,blk0,-1.94,3.15,s*1,h,10)});loft([[-8.6,2.1,2.7,.2],[-5.5,1.8,2.8,.4],[-3.4,1.5,2.85,.62]],hb,h);
 frustum([[-9.1,-.12],[-7.8,-.12],[-7.8,.12],[-9.1,.12]],[[-10,-.08],[-9.2,-.08],[-9.2,.08],[-10,.08]],2.1,4.8,hb,h);bx(.95,.1,4,hb,-8.3,2.4,0,h);bx(.06,.85,1.85,gl,3.5,1.85,0,h).rotation.z=.75;
 SD.forEach(s=>{bx(.95,.75,.06,gl,2.6,1.8,s*1.15,h);bx(1.2,.65,.06,gl,-.2,1.85,s*1.16,h);bar([.9,.8,s*1.18],[.9,2.7,s*1.12],.025,dkg,h);tube(.2,.1,2.1,lid,-1.1,.95,s*1.55,h,10);bx(.8,.1,.8,hs,0,1.15,s*1.25,h);bar([1.6,.9,s*1],[1.6,.36,s*1.35],.07,dkg,h);const w=cy(.36,.36,.24,blk0,1.6,0,s*1.38,h,12);w.rotation.x=PI/2;w.position.y=.36});bar([-5.4,1.9,0],[-5.5,.25,0],.07,dkg,h);{const w=cy(.25,.25,.2,blk0,-5.5,0,0,h,10);w.rotation.x=PI/2;w.position.y=.25}
 const r=N(group(0,3.65,0,h),'rotor_1');cy(.14,.18,.6,dkg,0,-.05,0,r,10);cy(.4,.4,.18,dkg,0,.45,0,r,10);r.rotation.y=.6;for(let i=0;i<5;i++){const q=group(0,.52,0,r);q.rotation.y=i*PI*.4;q.rotation.z=-.015;bx(7.6,.06,.42,blk0,4.2,0,0,q)}
 const q=N(group(-9.5,4.3,.2,h),'rotor_2');q.rotation.z=.4;tube(.08,.08,.4,dkg,-.2,0,0,q,8).rotation.y=PI/2;bx(.17,3,.05,dkg,0,-1.5,.18,q);bx(3,.17,.05,dkg,0,-.08,.18,q)}
} });
