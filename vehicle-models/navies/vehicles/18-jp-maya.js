registerVehicle({ id:'jp-maya', nation:'Japan', name:'Maya class', role:'Aegis guided-missile destroyer', naval:true, draft:6.4,
build(K){
const {THREE:T,root,add,plate,frustum,group,mats,M,paint}=K, PI=Math.PI, tm=mats.team, SD=[1,-1], G={};
const memo=(k,f)=>G[k]||(G[k]=f()), lerp=(a,b,t)=>a+(b-a)*t, clamp=v=>Math.max(0,Math.min(1,v)), V=(...a)=>new T.Vector3(...a);
const range=(a,b,st,f)=>{const n=Math.max(1,Math.round((b-a)/st));for(let i=0;i<=n;i++)f(a+(b-a)*i/n,i)};
// box / cylinder standing on y; tube along +X starting at x; bar between two points
const bx=(w,h,d,m,x,y,z,p=root,ry=0)=>{const o=add(memo('b'+[w,h,d].map(v=>v.toFixed(2)),()=>new T.BoxGeometry(w,h,d)),m,x,y+h/2,z,p);o.rotation.y=ry;return o};
const cy=(a,b,h,m,x,y,z,p=root,n=10)=>add(memo('c'+[a,b,h.toFixed(2),n],()=>new T.CylinderGeometry(a,b,h,n)),m,x,y+h/2,z,p);
const tube=(r0,r1,L,m,x,y,z,p=root,n=10)=>{const o=add(memo('c'+[r1,r0,L,n],()=>new T.CylinderGeometry(r1,r0,L,n)),m,x+L/2,y,z,p);o.rotation.z=-PI/2;return o};
const bar=(a,b,r,m,p=root,n=5)=>{const A=V(...a),D=V(...b).sub(A),L=D.length(),o=add(memo('u'+n,()=>new T.CylinderGeometry(1,1,1,n)),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,p);o.scale.set(r,L,r);o.quaternion.setFromUnitVectors(V(0,1,0),D.normalize());return o};
const ball=(r,m,x,y,z,p=root,sy=1)=>{const o=add(memo('s'+r,()=>new T.SphereGeometry(r,12,8)),m,x,y,z,p);o.scale.y=sy;return o};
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
const hullM=paint(0x808a90),sup=paint(0x838d92),deck=paint(0x46302a),fd=paint(0x47484a),low=paint(0x552824),trim=paint(0x727c82),dkg=paint(0x474e53),lid=paint(0x596064),
 white=M(0xc4c6c3),yel=M(0x94834f),org=M(0x8a5a40),blk0=M(0x1f2123),red=M(0x74392f),wire=M(0x868f94),seam=M(0x6d777d),gl=M(0x17262e,{roughness:.3}),spy=M(0x9c9d92),steel=mats.steel,bul=paint(0x808a90,{side:T.DoubleSide});
const H={draft:6.4,xs:y=>-84+Math.max(0,6.4-y)*.7,xb:y=>y>6.4?77+(y-6.4)*.9:77-(6.4-y)*.45,yd:s=>12.2+(s>.5?3.4*Math.pow((s-.5)/.5,2):0),
 bw:s=>10.3*(s<.45?lerp(.84,1,Math.sin(s/.45*PI/2)):1-Math.pow((s-.45)/.55,1.85)),bd:s=>11.1*(s<.4?lerp(.93,1,s/.4):1-Math.pow((s-.4)/.6,2.7)),yk:s=>s<.35?4.2*Math.pow((.35-s)/.35,1.4):0};
skin(H.yk,()=>5.9,low,8,0,1,60,1.8);skin(()=>5.9,()=>7,blk0,1,0,1,60);skin(()=>7,H.yd,hullM,3,0,1,60);deckCap(deck,60);skin(H.yd,s=>H.yd(s)+1.2*clamp((s-.9)/.03),bul,1,.9,1,14);
{const b=add(new T.SphereGeometry(2.3,16,12),low,73.5,2.32,0);b.scale.x=2.4}
const xsm=[];range(-78,68,7.3,x=>xsm.push(x));seams(xsm,[.36,.68],.05);streaks(-82,66,11,1.2,7.2,.09);
SD.forEach(sd=>{
 patch(-83.6,80,q=>dk(q)-1.35,q=>dk(q)-.8,tm,sd,.16,50);
 for(let x=-60;x<44;x+=5){const y=dk(x)-2.6,o=cy(.2,.2,.24,gl,x,0,sd*zAt(x,y),root,8);o.rotation.x=PI/2;o.position.y=y}
 for(let x=-78;x<62;x+=9)patch(x,x+.6,q=>dk(q)-.55,q=>dk(q)-.25,dkg,sd,.12);
 hullNum('179',sd>0?56.6:64,8.4,3.2,blk0,sd,.12);hullNum('179',sd>0?56.85:63.75,8.55,3.2,white,sd,.2);
 patch(71.6,74,q=>dk(q)-3.4,q=>dk(q)-1.6,dkg,sd,.12);{const y=dk(72.6)-3.7;bx(.35,2,.35,steel,72.8,y,sd*(zAt(72.8,y+1)+.2));bx(1.7,.45,.45,steel,72.8,y,sd*(zAt(72.8,y)+.25))}
 for(let i=0;i<6;i++)for(const x of[-82.4,67])patch(x,x+.55,7.2+i*.6,7.45+i*.6,white,sd,.12);
 patch(-28,24,1.5,1.75,low,sd,.9,10);bar([-76,2.3,sd*4.3],[-44,2.9,sd*4],.24,steel);[1,-1].forEach(d=>bar([-73,2.35,sd*4.3],[-72.6,5,sd*4.3+d*1.1],.2,low));
 const pr=N(group(-76,2.3,sd*4.3),'propeller_'+(sd>0?1:2));tube(.45,.3,1.2,mats.brass,-.8,0,0,pr);for(let i=0;i<5;i++){const q=group(0,0,0,pr);q.rotation.x=i*PI*2/5;bx(.16,1.85,.9,mats.brass,0,.2,0,q).rotation.y=.5}
 bx(2.2,4.3,.4,low,-79.2,.7,sd*4.3);
 rail(edge(-52.5,71,5,.22,sd),1.1,wire,2.4,.04);
 {const y=dk(71);cy(.7,.78,.9,trim,70.6,y-.05,sd*1.5,root,12);cy(.92,.92,.22,steel,70.6,y+.8,sd*1.5,root,12);bar([71,y+.2,sd*1.45],[76.6,dk(76.6)+.14,sd*.95],.12,dkg)}
 for(const x of[75,67.4,49,37,-7,-25,-50.5])for(const d of[0,.95])cy(.22,.26,.75,steel,x+d,dk(x)-.05,sd*(zAt(x,dk(x))-1.05),root,8);
 bx(.14,1.1,5,sup,66.8,dk(66.8)-.15,sd*2.2).rotation.y=sd*.4;for(let i=0;i<4;i++)bar([66.2-i*.45,dk(66)-.05,sd*(1+i)],[66.75-i*.42,dk(66)+.8,sd*(1+i)],.06,sup);
 {const o=bx(8,.12,.45,tm,59.6,dk(59.6)-.0,sd*4.6);o.rotation.z=.055;o.rotation.y=sd*.16}
 vent(64,dk(64),sd*2.4,1.3);vent(55,dk(55),sd*6,1.3);bx(1.2,.7,.8,trim,53.4,dk(53)-.05,sd*7.4);
});
cy(.06,.08,3.4,wire,81.8,dk(81.4)-.1,0,root,5);[[73.8,0],[64.4,-1],[52.4,4]].forEach(q=>{bx(1.2,.35,1.2,trim,q[0],dk(q[0])-.06,q[1]);bx(.95,.1,.95,dkg,q[0],dk(q[0])+.27,q[1])});
range(38,72,4.6,x=>bx(.08,.06,zAt(x,dk(x))*1.8,seam,x,dk(x)-.0,0));
bx(.2,.55,16.4,tm,-84.02,10.85,0);{const g=deckNum('179',-84.05,8,0,1.8,white,0,.14);g.rotation.set(PI/2,0,PI/2)}[-6,6].forEach(z=>bx(.2,1,1.4,dkg,-84,9.2,z));
// 127 mm gun
{const k=1.1,x=59.4,y=dk(59.4);cy(2.05,2.15,.5,dkg,x,y-.15,0,root,18);const t=N(group(x,y+.3,0),'turret_1'),S=a=>a.map(q=>q.map(v=>v*k)),b0=S([[-2.3,-1.2],[-1.8,-1.55],[1.1,-1.55],[2.3,-.6],[2.3,.6],[1.1,1.55],[-1.8,1.55],[-2.3,1.2]]);
 frustum(b0,S([[-2.1,-1],[-1.6,-1.3],[.3,-1.3],[1,-.5],[1,.5],[.3,1.3],[-1.6,1.3],[-2.1,1]]),0,2.4*k,sup,t);plate(S([[-1.7,-.6],[-.2,-.6],[-.2,.6],[-1.7,.6]]),2.38*k,2.38*k+.12,tm,t,0);bx(.6,.4,.6,trim,-.9,2.4*k,.8,t);SD.forEach(s=>bx(1,1.4,.1,trim,-1*k,.4*k,s*1.5*k,t));bx(.1,1.5,1,trim,-2.28*k,.3*k,0,t);
 const b=N(group(1.5*k,1.2*k,0,t),'barrel_1');b.rotation.z=.12;bx(1.3,.9,.8,dkg,0,-.45,0,b);tube(.3,.25,1.6,trim,.5,0,0,b,12);tube(.17,.13,5.6,dkg,2,0,0,b,10);tube(.18,.18,.5,dkg,3.6,0,0,b,10)}
// flush vertical launch cells
const vls=(x0,z0,nx,nz,y,p)=>{const w=nx*p,d=nz*p;bx(w+.9,.45,d+.9,trim,x0+w/2,y,z0+d/2);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=x0+(i+.5)*p,z=z0+(j+.5)*p;bx(p-.2,.16,p-.2,lid,x,y+.42,z);bx(.16,.08,p*.5,dkg,x-p*.32,y+.56,z)}for(let i=2;i<nx;i+=2)bx(.14,.2,d,dkg,x0+i*p,y+.43,z0+d/2);SD.forEach(s=>bx(w+.9,.1,.22,tm,x0+w/2,y+.42,z0+d/2+s*(d/2+.33)))};
vls(39.6,-4.6,8,8,dk(41)-.05,1.15);
// superstructure: base, tower with four octagon arrays, bridge
const B1=blk(6,37,9.7,12.1,16.6,sup,.3,1.6,.6,4.4),T1=blk(9,31.6,8.5,16.6,26.4,sup,1.4,1.9,1.4,4.2),BR=blk(15.4,30.4,8.4,26.4,29.6,sup,.2,-.35,-.1,2.3);
[B1,T1].forEach(b=>roof(b,deck,.1,.3));plate(BR.o(15.3,31,8.75),29.55,29.75,trim,root,0);plate(BR.o(15.6,30.7,8.45),29.74,29.86,deck,root,0);
[1,-1].forEach(f=>SD.forEach(s=>{const y=21.6,t=.51,cx=f>0?31.6-1.9*t-1.785:9+1.4*t+1.785,cz=s*(8.5-1.4*t-2.1),g=group(cx,y,cz);g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=.23;
 const oc=(r,h,m,x)=>{const o=tube(r,r,h,m,x,0,0,q,8);o.rotation.set(0,0,-PI/2);o.rotateY(PI/8)};oc(2.45,.7,trim,-.2);oc(2.15,.14,spy,.44);bx(1.1,.12,4.8,trim,0,2.5,0,q)}));
strip(BR,'F',-5.4,5.4,11,27.7,1,sup);SD.forEach(s=>strip(BR,s>0?'S':'P',18,27.8,8,27.7,1,sup));row(BR,'A',-4,4,4,27.8,.7,.7,gl,.14);row(T1,'F',-2.8,2.8,4,24.4,.6,.6,gl,.14);bx(.7,.12,8,tm,29.6,29.82,0);
// chamfer windows of the bridge
SD.forEach(s=>{const g=group(30.4+.13-.98,27.7,s*(8.4+.05-1.15));g.rotation.y=-s*.705;bx(.2,1,2.6,gl,.02,0,0,g);[-1.3,-.43,.43,1.3].forEach(z=>bx(.3,1.1,.13,sup,.02,-.05,z,g))});
SD.forEach(s=>{const f=s>0?'S':'P';row(T1,f,14,26,7,24.4,.6,.6,gl,.14);[14.6,25.6].forEach(x=>door(T1,f,x,16.7));louv(T1,f,20.4,17.6,3,1.8);louv(T1,f,17,20.4,1.8,1.2);door(T1,f,22.4,20.6);
 [11.6,17.6,24.8].forEach(x=>door(B1,f,x,12.2));[13.8,21,28.4].forEach(x=>louv(B1,f,x,13.2,2.2,1.7));row(B1,f,12,30.4,6,15.4,.42,.42,gl,.14);bar([11,14.9,s*9.38],[32,14.9,s*9.38],.09,trim);bar([13.4,23.6,s*7.6],[27.2,23.6,s*7.6],.08,trim);range(14,26.6,2.1,x=>bar([x,16.7,s*8.52],[x,26.3,s*7.15],.04,seam));range(11,32,2.6,x=>bar([x,12.2,s*9.72],[x,16.5,s*9.15],.04,seam));
 // walkway around the tower and bridge wings
 bx(9,.16,1.1,trim,20.2,20.4,s*8.3);rail([[15.7,20.5,s*8.8],[24.7,20.5,s*8.8]],1.1,wire,1.8,.04);for(let x=16.4;x<25;x+=2.6)bar([x,20.4,s*8.7],[x,19,s*8.1],.07,trim);ladder(24.2,16.7,20.4,s*8.6,1);
 bx(4.2,.25,2.4,sup,25.6,26.35,s*9.3);bx(4.2,1.15,.12,sup,25.6,26.55,s*10.45);bx(.12,1.15,2.2,sup,27.65,26.55,s*9.4);bx(.12,1.15,2.2,sup,23.55,26.55,s*9.4);[24.4,26.8].forEach(x=>bar([x,26.4,s*10],[x,24.6,s*7.4],.1,sup));cy(.18,.22,1,dkg,26.8,26.6,s*9.8,root,6);bx(.5,.4,.5,trim,26.8,27.6,s*9.8);
 rail([[35.1,16.6,s*4.7],[31,16.6,s*8.8],[10.8,16.6,s*8.8],[6.6,16.6,s*4.7]],1.1,wire,1.9,.04);rail([[30.6,29.8,s*6.2],[28.6,29.8,s*8.3],[17.6,29.8,s*8.3],[15.7,29.8,s*6.4]],1,wire,2,.04);
 for(let i=0;i<6;i++)raft(12+i*1.7,16.65,s*8.45,white);ladder(8.95+.2,16.7,22,s*2.6);
 cy(.6,.75,1,sup,19.4,29.8,s*6.2,root,10);ball(1,white,19.4,31.6,s*6.2);cy(.3,.35,.8,trim,27.6,29.8,s*5.6,root,8);ball(.5,white,27.6,30.9,s*5.6);
 const q=group(33.2,16.6,s*4.3);q.rotation.y=-s*.7;bx(1.3,.4,1.3,trim,0,0,0,q);for(let i=0;i<6;i++)cy(.14,.14,1.2,dkg,-.35+(i%3)*.35,.3,i<3?-.3:.3,q,8).rotation.z=-.5;
 bar([17,29.7,s*7.6],[16.4,40,s*8.8],.05,dkg);unit(11,16.65,s*5.2,1.4,1,1.2);
});
// illuminators
let rn=0;const illum=(x,y,z,ry)=>{cy(.75,.95,1,trim,x,y-.05,z,root,12);const t=N(group(x,y+.9,z),'radar_'+(++rn));t.rotation.y=ry;cy(.6,.6,.25,dkg,0,0,0,t,12);SD.forEach(s=>bx(.55,1.5,.22,trim,-.15,.2,s*.75,t));const q=group(0,1.3,0,t);q.rotation.z=.25;bx(1,1,1.25,sup,-.3,-.5,0,q);tube(.4,1.15,.5,sup,.2,0,0,q,16);tube(1.05,1.05,.05,spy,.68,0,0,q,16);tube(.05,.05,.7,dkg,.7,0,0,q,6);tube(.13,.1,.2,dkg,1.35,0,0,q,8)};
illum(25.4,29.85,0,0);
// enclosed tapering mast with yards and platforms
{const x=17.6,P=(w,d,e)=>[[x-w+e,-d*.5],[x-w*.5+e,-d],[x+w*.6+e,-d],[x+w+e,-d*.4],[x+w+e,d*.4],[x+w*.6+e,d],[x-w*.5+e,d],[x-w+e,d*.5]];
 frustum(P(2,1.9,.2),P(1.15,1.05,-1),29.8,39.6,sup);frustum(P(1,.95,-1),P(.4,.4,-1.7),39.6,47,trim);
 const pf=(cx,y,a,b)=>{plate([[cx-a,-b],[cx+a*.5,-b],[cx+a,-b*.5],[cx+a,b*.5],[cx+a*.5,b],[cx-a,b]],y,y+.16,trim,root,0);rail([[cx-a,y+.1,-b],[cx+a*.5,y+.1,-b],[cx+a,y+.1,-b*.5],[cx+a,y+.1,b*.5],[cx+a*.5,y+.1,b],[cx-a,y+.1,b],[cx-a,y+.1,-b]],1,wire,1.3,.035);SD.forEach(s=>bar([cx+a*.7,y,s*b*.6],[cx,y-1.8,s*.8],.08,sup))};
 pf(17.6,33.6,2.6,2.3);pf(17.2,36.6,2.5,2);pf(16.8,39.6,2,1.7);pf(16.4,43,1.5,1.2);ladder(15.3,30,39.4,0);
 SD.forEach(s=>{bar([16.7,38.3,s*.9],[16.2,38.9,s*7.2],.15,sup);bar([16.7,37.2,s*1],[16.4,38.6,s*4.2],.08,sup);bar([16.3,41.6,s*.6],[16,42,s*4.6],.1,trim);[2.4,3.8,5.4,7].forEach(z=>{cy(.05,.05,1.6,dkg,16.4,38.4+z*.07,s*z,root,5);bx(.28,.45,.28,trim,16.4,37.95+z*.08,s*z)});[2.2,3.4,4.5].forEach(z=>cy(.04,.04,1.2,dkg,16.1,41.7+z*.06,s*z,root,5));
  bx(1.1,1.7,.5,dkg,17.4,31.2,s*1.85);bx(.9,1.4,.2,spy,17.4,31.35,s*2.12);cy(.35,.35,.6,trim,17.4,36.7,s*1.5,root,8);ball(.42,white,17.4,37.5,s*1.5);[4.8,7].forEach(z=>bar([16.3,38.7,s*z],[8.6,16.8,s*(z*.5+3)],.02,dkg,root,3));bx(.8,.5,.12,tm,16.7,38.4,s*1.12)});
 const bars=(px,y,L,ry)=>{cy(.28,.4,.45,dkg,px,y-.05,0,root,10);const r=N(group(px,y+.38,0),'radar_'+(++rn));r.rotation.y=ry;bx(.6,.35,.7,trim,0,-.02,0,r);bx(.35,.45,L,white,0,.3,0,r);bx(.08,.28,L*.96,dkg,.18,.38,0,r)};bars(19.2,36.75,4.2,.6);bars(18,39.75,2.6,-.7);
 cy(.75,.75,.2,trim,15.9,47,0,root,12);cy(.62,.62,1.1,white,15.9,47.2,0,root,14);cy(.04,.05,2,dkg,15.9,48.2,0,root,5)}
// close-in guns
const ciws=(n,x,y,z,ry)=>{cy(1.25,1.4,.7,trim,x,y-.05,z,root,14);const t=N(group(x,y+.63,z),'turret_'+n);t.rotation.y=ry;bx(1.6,.4,1.9,sup,0,0,0,t);SD.forEach(s=>bx(1,1.6,.35,sup,-.1,.35,s*.8,t));cy(.72,.72,1.7,white,-.15,1.6,0,t,16);ball(.72,white,-.15,3.3,0,t);const b=N(group(.2,1.15,0,t),'barrel_'+n);b.rotation.z=.15;bx(1,.75,.95,dkg,0,-.37,0,b);tube(.27,.27,.9,dkg,.4,0,0,b,10);tube(.13,.13,1.3,blk0,1.3,0,0,b,8)};
ciws(2,33.2,16.7,0,0);
// funnels
const B2=blk(-10.6,6.4,6.6,12.1,16.6,sup,.4,0,.4),B3=blk(-35.6,-22,6.8,12.1,16.6,sup,0,.4,.4);[B2,B3].forEach(b=>roof(b,deck,.1,.3));
const fun=(x0,x1,y0)=>{const h=7.4,F=blk(x0,x1,4,y0,y0+h,sup,1,1.3,.9,.8),c=(x0+x1)/2-.1,w=x1-x0-2.3,y=y0+h;bx(w+.2,.9,6.3,blk0,c,y-.25,0);SD.forEach(s=>{[-.32,0,.32].forEach(u=>{cy(.62,.66,.9,dkg,c+u*w,y+.55,s*1.4,root,14);cy(.5,.5,.06,blk0,c+u*w,y+1.42,s*1.4,root,14)});const f=s>0?'S':'P';louv(F,f,c,y0+.9,w-.8,1.9);louv(F,f,c+.6,y0+3.6,w-3,1.2);hang(F,f,c,y0+6.2,w+.2,.5,tm,.16);[-.42,.42].forEach(u=>bar([c+u*w,y0,s*4.05],[c+u*w*.9,y0+h,s*3.2],.12,trim));bx(w,.1,.3,tm,c,y+.62,s*2.75);bx(w,.14,.8,trim,c,y0+3.05,s*3.95);rail([[c-w/2,y0+3.15,s*4.3],[c+w/2,y0+3.15,s*4.3]],1,wire,1.6,.035)});ladder(x0+.42,y0,y0+h,0);};
fun(-8.6,2.2,16.6);fun(-35,-24.4,16.6);
// two quad anti-ship missile racks
[-14.4,-18.4].forEach((x,i)=>{const s=i?1:-1,g=group(x,14.7,0);g.rotation.y=-s*PI/2;const q=group(0,0,0,g);q.rotation.z=.26;
 SD.forEach(d=>[0,1.05].forEach(h=>{const z=d*.54;tube(.44,.44,6.4,lid,-3.2,h,z,q,14);[-2.7,-1.4,0,1.4,2.7].forEach(u=>tube(.5,.5,.13,trim,u,h,z,q,14));SD.forEach(e=>tube(.48,.48,.12,dkg,e>0?3.15:-3.25,h,z,q,14))}));[-1.9,1.9].forEach(u=>SD.forEach(d=>bx(.16,2.2,.12,dkg,u,-.6,d*1.08,q)));
 [-2.1,0,2.1].forEach(u=>{const y=14.7+u*.27-.5;SD.forEach(d=>{bx(.2,y-12.1,.2,dkg,x+d*.9,12.1,s*u);bar([x+d*.9,12.2,s*(u-.9)],[x+d*.9,y,s*u],.07,dkg)});bx(2.3,.22,.3,dkg,x,y-.12,s*u)});bx(2.8,.08,7.4,trim,x,12.16,0)});
SD.forEach(s=>{const f=s>0?'S':'P';[-8.6,-2,4.6].forEach(x=>door(B2,f,x,12.2));[-5.4,1.4].forEach(x=>louv(B2,f,x,13.1,2,1.8));[-33,-24].forEach(x=>door(B3,f,x,12.2));louv(B3,f,-28.6,13.1,3,2);bar([-10.4,15.6,s*6.4],[6,15.6,s*6.4],.09,trim);bar([-35.4,15.6,s*6.6],[-22.4,15.6,s*6.6],.09,trim);
 rail([[-10,16.6,s*5.9],[5.6,16.6,s*5.9]],1.1,wire,1.9,.04);
 // boats, cradles, cranes
 const g=group(-3.4,13.2,s*8.6);loft([[-3.7,0,1.05,.95],[1.8,-.05,1.05,1.1],[3.1,.3,1.2,.65],[3.8,.75,1.3,.12]],dkg,g);loft([[-3.3,1,1.14,.65],[2.5,1,1.18,.6]],trim,g);bx(1,1,1,sup,-.6,1.1,0,g);bx(.08,.5,.85,gl,-.08,1.45,0,g);bx(.6,.9,.6,blk0,-3.7,.4,0,g);[-2.1,1.6].forEach(u=>bx(.3,1.2,1.7,dkg,u,-1.1,0,g));
 cy(.35,.45,4.2,sup,-11.6,12.1,s*8.2,root,10);cy(.5,.5,.35,trim,-11.6,16.2,s*8.2,root,10);bar([-11.6,16.4,s*8.2],[-4.6,17.3,s*8.7],.17,sup);bar([-11.6,17.7,s*8.2],[-4.6,17.35,s*8.7],.03,dkg);bar([-11.6,16.3,s*8.2],[-11.6,17.8,s*8.2],.12,sup);bar([-4.6,17.3,s*8.7],[-4.6,14.2,s*8.65],.03,dkg);
 const t=N(group(-29,12.9,s*8.8),'turret_'+(s>0?4:5));t.rotation.y=-s*.12;cy(.6,.75,.75,trim,0,-.8,0,t);[[0,.85],[.38,.22],[-.38,.22]].forEach(q=>{tube(.3,.3,3.6,lid,-1.8,q[1]+.1,q[0],t,12);[-1.6,0,1.6].forEach(u=>tube(.34,.34,.1,dkg,u,q[1]+.1,q[0],t,12))});
 for(let i=0;i<4;i++)raft(-22.4+i*1.65,12.25,s*9.8,white);[-13.4,-20].forEach(x=>vent(x,12.2,s*6.2,1.5));[7.6,-34.4].forEach(x=>bx(1.6,.9,.8,trim,x+(x>0?-1.4:0),12.15,s*9.4));
 bar([-9.6,16.6,s*5.4],[-10.8,27,s*7.6],.05,dkg)});
// hangar, aft launch cells on the roof
const HG=blk(-52.6,-35.4,9.6,12.1,19.2,sup,.3,.5,.7,0);roof(HG,deck,.1,.3);vls(-50.6,-4.6,4,8,19.2,1.15);ciws(3,-37.6,19.3,0,PI);illum(-41.4,19.3,4.6,PI-.5);illum(-41.4,19.3,-4.6,PI+.5);
SD.forEach(s=>{const f=s>0?'S':'P';[-38,-49.8].forEach(x=>door(HG,f,x,12.2));[-41.6,-46].forEach(x=>louv(HG,f,x,13.6,2.6,1.9));row(HG,f,-48.6,-38.4,4,16.9,.45,.45,gl,.14);bar([-52,18.2,s*9.05],[-36,18.2,s*9.05],.09,trim);range(-51.4,-36.6,2.5,x=>bar([x,12.2,s*9.62],[x,19,s*8.95],.04,seam));
 rail([[-36.2,19.2,s*8.6],[-52,19.2,s*8.6]],1.1,wire,1.9,.04);const z=s*4.4;bx(.2,5.4,6.4,lid,-52.6,12.2,z);for(let k=0;k<9;k++)bx(.28,.08,6.3,dkg,-52.6,12.7+k*.55,z);for(const d of SD)bx(.45,5.8,.3,trim,-52.6,12.15,z+d*3.35);bx(.45,.35,7,trim,-52.6,17.7,z);bx(.3,.3,.5,white,-52.5,18.5,s*7.6);for(let i=0;i<2;i++)unit(-44.6,19.3,s*(6.6+i*0),1.2,.8,1);
 range(-81.6,-55,2.45,x=>{const e=zAt(x,12.2),o=bx(2.3,.06,1.4,dkg,x,12,s*(e+.6));o.rotation.x=-s*.2;for(const u of[-1.15,1.15])bar([x+u,11.85,s*(zAt(x+u,12)-.1)],[x+u,12.24,s*(e+1.35)],.05,wire,root,4);bar([x-1.2,12.24,s*(e+1.35)],[x+1.2,12.24,s*(e+1.35)],.05,wire,root,4)})});
rail([[-52,19.2,-8.6],[-52,19.2,8.6]],1.1,wire,1.9,.04);bx(.45,1,1.1,trim,-52.2,19.2,2.2);bx(.3,.1,14,tm,-51.7,19.3,0);
// flight deck
const FY=12.24;plate([[-83.7,-9.7],[-53,-10.3],[-53,10.3],[-83.7,9.7]],12.1,FY,fd,root,0);const cx=-73.4;
ring(5.5,5.95,tm,cx,FY+.13,0,root,48);ring(4.4,4.7,white,cx,FY+.12,0,root,48);SD.forEach(s=>{bx(3.8,.1,.5,white,cx,FY,s*1.3);bx(29,.1,.2,white,-68.6,FY,s*9.1);bx(20,.08,.16,steel,-63,FY,s*.8);bx(10,.1,.18,white,-60,FY,s*5.4);for(let x=-82;x<-54;x+=4)cy(.13,.16,.2,trim,x,FY-.02,s*9.5,root,8)});bx(.5,.1,2.1,white,cx,FY,0);
bx(28,.1,.16,white,-69,FY,0);bx(.24,.1,18,white,-66.4,FY,0);bx(.24,.1,17.6,white,-82.4,FY,0);bx(.45,.1,17,tm,-54,FY,0);deckNum('79',-80.6,FY,-6.6,1.7,white,-PI/2,.1);range(-80,-56,4.8,x=>bx(.06,.05,19,dkg,x,FY,0));[[-60,3,4,1.2],[-77,-3,2.4,2],[-70,4,3,1]].forEach(q=>bx(q[2],.03,q[3],grime,q[0],FY,q[1]));
// patrol helicopter
{const h=N(group(-61.8,FY,0),'aircraft_1');h.rotation.y=.06;const hb=paint(0x9fa7aa),hs=paint(0x7b858a);
 loft([[-3.6,1.25,2.8,.65],[-2.2,.72,2.9,1.1],[2.4,.66,2.88,1.17],[3.7,.76,2.35,1.02],[4.6,.95,1.75,.65],[5.1,1.12,1.5,.3]],hb,h);loft([[-2.2,.7,1.15,1.13],[2.4,.64,1.15,1.2],[3.7,.74,1.12,1.04]],hs,h,.2);loft([[-3.2,2.7,3.35,.45],[-1.6,2.7,3.7,.95],[1.4,2.7,3.7,.95],[2.3,2.8,3.2,.6]],hb,h);
 SD.forEach(s=>{tube(.36,.34,2.2,hb,-1.9,3.15,s*1,h,10);tube(.27,.27,.06,blk0,.3,3.15,s*1,h,10);tube(.25,.25,.06,blk0,-1.94,3.15,s*1,h,10)});loft([[-8.6,2.1,2.7,.2],[-5.5,1.8,2.8,.4],[-3.4,1.5,2.85,.62]],hb,h);
 frustum([[-9.1,-.12],[-7.8,-.12],[-7.8,.12],[-9.1,.12]],[[-10,-.08],[-9.2,-.08],[-9.2,.08],[-10,.08]],2.1,4.8,hb,h);bx(.95,.1,4,hb,-8.3,2.4,0,h);bx(.06,.85,1.85,gl,3.5,1.85,0,h).rotation.z=.75;
 SD.forEach(s=>{bx(.95,.75,.06,gl,2.6,1.8,s*1.15,h);bx(1.2,.65,.06,gl,-.2,1.85,s*1.16,h);bar([.9,.8,s*1.18],[.9,2.7,s*1.12],.025,dkg,h);tube(.2,.1,2.1,lid,-1.1,.95,s*1.55,h,10);bx(.8,.1,.8,hs,0,1.15,s*1.25,h);bar([1.6,.9,s*1],[1.6,.36,s*1.35],.07,dkg,h);const w=cy(.36,.36,.24,blk0,1.6,0,s*1.38,h,12);w.rotation.x=PI/2;w.position.y=.36});bar([-5.4,1.9,0],[-5.5,.25,0],.07,dkg,h);{const w=cy(.25,.25,.2,blk0,-5.5,0,0,h,10);w.rotation.x=PI/2;w.position.y=.25}
 const r=N(group(0,3.65,0,h),'rotor_1');cy(.14,.18,.6,dkg,0,-.05,0,r,10);cy(.4,.4,.18,dkg,0,.45,0,r,10);r.rotation.y=.6;for(let i=0;i<4;i++){const q=group(0,.52,0,r);q.rotation.y=i*PI/2;q.rotation.z=-.015;bx(7.6,.06,.42,blk0,4.2,0,0,q)}
 const q=N(group(-9.5,4.3,.2,h),'rotor_2');q.rotation.z=.4;tube(.08,.08,.4,dkg,-.2,0,0,q,8).rotation.y=PI/2;bx(.17,3,.05,dkg,0,-1.5,.18,q);bx(3,.17,.05,dkg,0,-.08,.18,q)}
} });
