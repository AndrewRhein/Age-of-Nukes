registerVehicle({ id:'ir-jamaran', nation:'Iran', name:'Jamaran (Moudge class)', role:'Light frigate with open helicopter pad', naval:true, draft:3.3,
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
const hullM=paint(0x9c9a8d),sup=paint(0xa6a497),deck=paint(0x3f5f5b),pad=paint(0x34504e),low=paint(0x5e2d26),trim=paint(0x8a9189),dkg=paint(0x4d5350),can=paint(0x7b8880),
 white=M(0xc0beb2),yel=M(0xa38f58),org=M(0x8c5a3e),blk0=M(0x222423),red=M(0x74392f),wire=M(0x98978a),seam=M(0x928e7d),gl=M(0x1b2c33,{roughness:.35}),steel=mats.steel,bul=paint(0x9c9a8d,{side:T.DoubleSide});
const H={draft:3.3,xs:y=>-46.5+Math.max(0,3.3-y)*.6,xb:y=>y>3.3?41.5+(y-3.3)*.82:41.5-(3.3-y)*.6,yd:s=>7+(s>.5?2.7*Math.pow((s-.5)/.5,2):0),
 bw:s=>5.1*(s<.45?lerp(.84,1,Math.sin(s/.45*PI/2)):1-Math.pow((s-.45)/.55,2)),bd:s=>5.55*(s<.4?lerp(.94,1,s/.4):1-Math.pow((s-.4)/.6,3)),yk:s=>s<.35?2.2*Math.pow((.35-s)/.35,1.4):0};
skin(H.yk,()=>3,low,7,0,1,44,1.8);skin(()=>3,()=>3.7,blk0,1);skin(()=>3.7,H.yd,hullM,3);deckCap(deck);skin(H.yd,s=>H.yd(s)+.9*clamp((s-.86)/.03),bul,1,.86,1,14);
const xsm=[];range(-43,36,4.4,x=>xsm.push(x));seams(xsm,[.42],.025);streaks(-45,36,6.5,.6,3.8,.04);
SD.forEach(sd=>{
 patch(-46.3,41,3.7,4.05,grime,sd,.03,30);patch(-46.3,43.5,q=>dk(q)-.75,q=>dk(q)-.42,tm,sd,.06,36);
 for(let x=-40;x<30;x+=2.2){const y=dk(x)-1.5,o=cy(.15,.15,.1,x%4.4?gl:dkg,x,0,sd*zAt(x,y),root,8);o.rotation.x=PI/2;o.position.y=y}
 for(let x=-42;x<34;x+=6.6)patch(x,x+.35,q=>dk(q)-.3,q=>dk(q)-.12,dkg,sd,.05);
 hullNum('76',sd>0?30.2:33.2,5.2,1.9,blk0,sd,.05);hullNum('76',sd>0?30.35:33.05,5.3,1.9,white,sd,.09);
 patch(39.6,41,q=>dk(q)-2,q=>dk(q)-.8,dkg,sd,.05);{const y=dk(40)-2.1;bx(.2,1.1,.2,steel,40.3,y,sd*(zAt(40.3,y+.4)+.12));bx(.9,.25,.24,steel,40.3,y,sd*(zAt(40.3,y)+.14))}
 for(let i=0;i<5;i++)for(const x of[-45.4,36.4])patch(x,x+.35,3.9+i*.4,4.05+i*.4,white,sd,.05);
 patch(-14,14,.8,.95,low,sd,.5,8);bar([-42,1.25,sd*2.1],[-25,1.6,sd*2],.12,steel);[1,-1].forEach(d=>bar([-40.4,1.25,sd*2.1],[-40.2,2.8,sd*2.1+d*.6],.1,low));
 const pr=N(group(-42,1.25,sd*2.1),'propeller_'+(sd>0?1:2));tube(.24,.16,.6,mats.brass,-.4,0,0,pr);for(let i=0;i<5;i++){const q=group(0,0,0,pr);q.rotation.x=i*PI*2/5;bx(.09,.92,.45,mats.brass,0,.08,0,q).rotation.y=.5}
 bx(1.2,2.3,.2,low,-43.8,.4,sd*2.1);
 rail(edge(-20.5,37.5,4,.18,sd),1,wire,1.7,.035);
});
bx(.08,.33,8.6,tm,-46.52,6.25,0);{const g=deckNum('76',-46.52,4.5,0,1.1,blk0,0,.06);g.rotation.set(PI/2,0,PI/2)}[-3.4,3.4].forEach(z=>{bx(.08,.5,.5,dkg,-46.52,5.2,z);bx(.05,1.2,.12,rust,-46.55,4,z)});
// foredeck
SD.forEach(s=>{const y=dk(38.6);cy(.38,.42,.6,trim,38.6,y-.05,s*.9,root,10);cy(.5,.5,.14,steel,38.6,y+.5,s*.9,root,10);bar([38.8,y+.12,s*.85],[41.8,dk(41.8)+.08,s*.6],.07,dkg);
 for(const x of[41,36,24.5,-44.6,-41])for(const d of[0,.55])cy(.13,.15,.45,steel,x+d,dk(x)-.04,s*(zAt(x,dk(x))-.7),root,6);
 bx(.1,.75,2.6,sup,35.6,dk(35.6)-.08,s*1.15).rotation.y=s*.35;for(let i=0;i<3;i++)bar([35.5-i*.25,dk(35)-.05,s*(.5+i*.8)],[35.75-i*.28,dk(35)+.6,s*(.5+i*.8)],.04,sup);
 vent(26.6,dk(26.6),s*3.4,.9);bx(.8,.5,.6,trim,24,dk(24)-.05,s*3.6);bx(5.5,.05,.3,tm,29.6,dk(29.6)-.0,s*2.9).rotation.z=.075});
cy(.04,.05,2.4,wire,45,dk(44.6)-.1,0,root,5);[37,33.6].forEach(x=>{bx(.9,.22,.9,trim,x,dk(x)-.05,x>35?0:1.7);bx(.7,.08,.7,dkg,x,dk(x)+.16,x>35?0:1.7)});
range(24,38,3.4,x=>bx(.05,.03,zAt(x,dk(x))*1.7,seam,x,dk(x)-.0,0));
// guns
const gun=(n,x,y,z,k,ry,el,L)=>{const S=a=>a.map(q=>q.map(v=>v*k));cy(1.65*k,1.75*k,.3*k,dkg,x,y-.05,z,root,16);const t=N(group(x,y+.25*k,z),'turret_'+n);t.rotation.y=ry;
 frustum(S([[-1.7,-1],[-1.2,-1.4],[.9,-1.4],[1.6,-.8],[1.6,.8],[.9,1.4],[-1.2,1.4],[-1.7,1]]),S([[-1.6,-.9],[-1.1,-1.25],[.8,-1.25],[1.35,-.7],[1.35,.7],[.8,1.25],[-1.1,1.25],[-1.6,.9]]),0,1*k,sup,t);
 frustum(S([[-1.6,-.9],[-1.1,-1.25],[.8,-1.25],[1.35,-.7],[1.35,.7],[.8,1.25],[-1.1,1.25],[-1.6,.9]]),S([[-1.2,-.6],[-.8,-.85],[.1,-.85],[.5,-.5],[.5,.5],[.1,.85],[-.8,.85],[-1.2,.6]]),k,1.9*k,sup,t);
 plate(S([[-1,-.5],[.2,-.5],[.2,.5],[-1,.5]]),1.88*k,1.88*k+.06,tm,t,0);cy(.16*k,.18*k,.25*k,trim,-.6*k,1.9*k,.2*k,t,8);SD.forEach(s=>{bx(.7*k,.75*k,.06,trim,-.5*k,.2*k,s*1.38*k,t);bx(.06,.06,.06,steel,-.3*k,.5*k,s*1.42*k,t)});bx(.05,.9*k,.6*k,trim,-1.66*k,.1*k,0,t);
 const b=N(group(.9*k,1.05*k,0,t),'barrel_'+n);b.rotation.z=el;bx(.8*k,.6*k,.5*k,dkg,.1*k,-.3*k,0,b);tube(.17*k,.14*k,.9*k,trim,.4*k,0,0,b,8);tube(.085*k,.065*k,L,dkg,1.2*k,0,0,b,8);tube(.11*k,.11*k,.25*k,blk0,1.1*k+L,0,0,b,8);return t};
gun(1,31.4,dk(31.4),0,1.12,0,.16,4.2);
// twin box launcher for medium-range missiles
{const x=22.9,y=dk(x);cy(1.1,1.25,1.1,sup,x,y-.1,0,root,12);ladder(x,y,y+1,1.27,1);const t=N(group(x,y+1,0),'turret_2');cy(1,1,.18,dkg,0,0,0,t,12);SD.forEach(s=>bx(.8,1,.14,trim,0,.12,s*1.05,t));const b=N(group(0,.95,0,t),'barrel_2');b.rotation.z=.2;
 SD.forEach((s,i)=>{bx(4.9,.82,.86,sup,.1,-.4,s*.5,b);[-2,-1,0,1,2].forEach(u=>bx(.09,.9,.92,trim,u,-.44,s*.5,b));bx(.07,.74,.78,dkg,2.58,-.36,s*.5,b);bar([-2.2,.46,s*.5],[2.3,.46,s*.5],.04,dkg,b);bx(.9,.05,.5,tm,-1.45,.42,s*.5,b)})}
// superstructure
const L1=blk(-20.6,19.6,3.7,6.95,9.5,sup,0,.6,.1),L1b=blk(4.4,19,4.85,6.95,9.5,sup,.1,.7,.15,1.9),L2=blk(2.8,18.2,4.35,9.5,12,sup,.15,.6,.25),L3=blk(7.6,16.4,4.1,12,14.5,sup,.3,-.2,.1,.8);
[L1,L1b,L2,L3].forEach(b=>roof(b,deck,.06,.2));plate(L3.o(7.7,17,4.35),14.45,14.62,trim,root,0);plate(L3.o(7.9,16.75,4.15),14.6,14.68,deck,root,0);
strip(L3,'F',-3.1,3.1,8,13.2,.75,sup);strip(L3,'S',8.8,15.5,7,13.2,.75,sup);strip(L3,'P',8.8,15.5,7,13.2,.75,sup);strip(L3,'A',-2.2,2.2,3,13.2,.65,sup);row(L2,'F',-3.2,3.2,5,10.6,.4,.45,gl,.12);bx(.5,.05,4.6,tm,15.7,14.67,0);
SD.forEach(s=>{const f=s>0?'S':'P';
 // bridge wings
 bx(2.4,.15,1.3,sup,13.6,12,s*4.65);bx(2.4,.95,.08,sup,13.6,12.1,s*5.28);bx(.08,.95,1.2,sup,14.8,12.1,s*4.7);bx(.08,.95,1.2,sup,12.4,12.1,s*4.7);cy(.16,.2,.9,dkg,14.2,12.1,s*4.95,root,6);bx(.35,.3,.35,trim,14.2,13,s*4.95);bar([13.6,12,s*5.1],[13.6,11,s*4.2],.06,sup);
 [6.8,10.2,16.2].forEach(x=>door(L1b,f,x,7.02));row(L1b,f,7.2,14.8,5,8.35,.34,.34,gl,.12);row(L2,f,5.6,16.8,8,10.75,.4,.42,gl,.12);door(L2,f,3.8,9.55);louv(L2,f,11.2,9.7,1.5,.75);
 [-19,-12.6,-5.4,1.6].forEach(x=>door(L1,f,x,7.02));[-16.4,-9.2,-1.6].forEach(x=>louv(L1,f,x,7.5,1.2,1.3));row(L1,f,-17.7,.2,4,8.5,.32,.32,gl,.12);
 // pipes, cable trays, firehose boxes, lamps
 bar([-20.2,9.2,s*3.72],[3.6,9.2,s*3.72],.05,trim);bar([-20.2,9.05,s*3.74],[3.6,9.05,s*3.74],.035,dkg);bar([6.2,9.15,s*4.75],[16.8,9.15,s*4.75],.05,trim);range(-19.8,2.8,2.6,x=>bar([x,7,s*3.76],[x,9.3,s*3.7],.03,seam));range(6.2,16.8,2.4,x=>bar([x,7,s*4.87],[x,9.3,s*4.74],.03,seam));
 [-14.4,-3.2,12.2].forEach(x=>{const z=x>4?L1b.Z(7.9):L1.Z(7.9);bx(.5,.6,.22,trim,x,7.6,s*(z+.1))});
 rail([[2.7,9.5,s*4.1],[2.7,9.5,s*3.5],[-20.4,9.5,s*3.5]],1,wire,1.5,.035);rail([[2.9,12,s*4],[7.6,12,s*4]],1,wire,1.4,.035);rail([[6.2,9.5,s*4.6],[16.6,9.5,s*4.6]],1,wire,1.6,.035);
 [-18.6,-14.9,6.4,8].forEach(x=>raft(x,9.5,s*(x>0?4.4:3.05),white));ladder(-20.66,7,9.5,s*2.6);ladder(2.7,9.5,12,s*3.2);ladder(7.65,12,14.5,s*2);
 // searchlights, whips, chaff
 cy(.09,.09,.6,dkg,15.9,14.6,s*3.5,root,6);tube(.24,.24,.3,trim,15.8,15.35,s*3.5,root,8);bar([-2.4,9.5,s*3.3],[-3,17,s*4.2],.03,dkg);bar([8.4,14.6,s*3.8],[8,21,s*4.4],.03,dkg);bx(.3,.4,.3,trim,8.4,14.55,s*3.8);
 const q=group(19.9,dk(19.9),s*3.9);q.rotation.y=-s*.6;bx(.9,.3,.9,trim,0,-.05,0,q);for(let i=0;i<6;i++)cy(.09,.09,.9,dkg,-.25+(i%3)*.25,.2,i<3?-.2:.2,q,6).rotation.z=-.5;
});
for(let i=0;i<5;i++)unit(...[[-16.2,9.55,1.6,1,.7,.9],[-13.2,9.55,-1.8,1.4,.8,1],[1.6,9.55,2.4,1,.6,.8],[9.4,14.66,2.4,.9,.5,.7],[4,12.05,-3,.8,.7,.7]][i]);[[-13.4,1.9],[-12.6,1.9],[1.7,-2.6],[-6.6,-2.9]].forEach(q=>vent(q[0],9.55,q[1],.9));
// fire-control director and small domes
{cy(.55,.7,.8,sup,13.2,14.6,0,root,10);const t=N(group(13.2,15.35,0),'turret_4');cy(.6,.6,.2,dkg,0,0,0,t);bx(.9,.95,1.1,trim,0,.15,0,t);const d=tube(.25,.75,.35,white,.5,.95,0,t,14);tube(.05,.05,.5,dkg,.7,.95,0,t,6);SD.forEach(s=>{tube(.18,.18,.5,dkg,.2,.5,s*.68,t,8);tube(.15,.15,.03,gl,.7,.5,s*.68,t,8)});bx(.6,.05,.6,tm,-.05,1.09,0,t)}
SD.forEach(s=>{cy(.28,.36,.5,trim,10,14.6,s*3,root,8);ball(.55,white,10,15.5,s*3)});
// lattice foremast with platforms
const lat=(x,y0,y1,a,b,n,m,r)=>{const P=(i,j)=>{const t=i/n,w=lerp(a,b,t),q=[[1,1],[1,-1],[-1,-1],[-1,1]][j%4];return[x+q[0]*w,lerp(y0,y1,t),q[1]*w]};for(let i=0;i<n;i++)for(let j=0;j<4;j++){bar(P(i,j),P(i+1,j),r,m);bar(P(i+1,j),P(i+1,j+1),r*.7,m,root,4);bar(P(i,j),P(i+1,j+1),r*.55,m,root,4);bar(P(i,j+1),P(i+1,j),r*.55,m,root,4)}};
lat(5.2,11.95,22.4,1.2,.5,7,sup,.09);
const plat=(x,y,a,b)=>{bx(a*2,.12,b*2,trim,x,y,0);rail([[x-a,y+.1,-b],[x+a,y+.1,-b],[x+a,y+.1,b],[x-a,y+.1,b],[x-a,y+.1,-b]],.85,wire,1.3,.03);SD.forEach(s=>{bar([x+a*.8,y,s*b*.8],[x+.3,y-1.4,s*.6],.05,sup);bar([x-a*.8,y,s*b*.8],[x-.3,y-1.4,s*.6],.05,sup)})};
plat(5.4,16.8,1.7,1.5);plat(5.3,19.8,1.3,1.2);bx(1.3,.15,1.3,trim,5.2,22.4,0);ladder(3.95,12,22.2,0);
cy(.28,.36,.55,dkg,5.2,22.5,0,root,10);{const r=N(group(5.2,23,0),'radar_1');bx(.5,.3,.7,dkg,0,-.03,0,r);const q=group(0,.2,0,r);q.rotation.z=.16;bx(.28,2.1,3.7,trim,0,0,0,q);bx(.06,1.9,3.5,can,.16,.1,0,q);for(let i=0;i<6;i++)bx(.05,.05,3.5,dkg,.2,.25+i*.31,0,q);for(let i=-4;i<5;i++)bx(.05,1.9,.05,dkg,.2,.1,i*.4,q);SD.forEach(s=>bar([-.1,.2,s*.9],[-.5,1.4,0],.05,dkg,q));bx(.24,.8,.8,dkg,-.25,.5,0,q)}
const barRad=(n,x,y,z,L,ry)=>{cy(.18,.24,.35,dkg,x,y-.04,z,root,8);const r=N(group(x,y+.3,z),'radar_'+n);r.rotation.y=ry;bx(.42,.3,.5,trim,0,-.02,0,r);bx(.24,.28,L,white,0,.26,0,r);bx(.06,.18,L*.96,dkg,.13,.31,0,r)};
bx(1.4,.1,.8,trim,6.7,18.4,0);bar([7.2,18.4,0],[6,17.4,0],.05,sup);barRad(2,6.9,18.5,0,2.6,.5);barRad(3,11.4,14.66,-1.6,2.1,-.6);
SD.forEach(s=>{bar([5.2,20.9,s*.6],[5.2,21.2,s*3.6],.06,sup);[1.6,2.6,3.5].forEach(z=>{cy(.03,.03,1.1,dkg,5.2,20.9+z*.08,s*z,root,5);bx(.16,.3,.16,trim,5.2,20.65+z*.08,s*z)});cy(.2,.2,.5,trim,5.4,16.9,s*1.2,root,8);cy(.3,.3,.45,white,5.4,17.4,s*1.2,root,8);bar([5.2,21.2,s*3.5],[2.9,12.1,s*3.9],.015,dkg,root,3)});
// aft pole mast
lat(-15.6,9.5,15.2,.55,.25,4,sup,.06);cy(.25,.25,.5,trim,-15.6,15.2,0,root,8);ball(.5,white,-15.6,16,0);SD.forEach(s=>bar([-15.6,14.2,0],[-15.6,14.4,s*1.7],.05,sup));bar([-15.6,15.2,0],[5.2,21.2,0],.015,dkg,root,3);
// funnel
const F=blk(-5.6,-.4,2,9.5,13.8,sup,.7,.4,.35);bx(3.9,.55,3.2,blk0,-2.85,13.65,0);SD.forEach(s=>{const f=s>0?'S':'P';[-1,1].forEach(u=>{cy(.38,.4,.75,dkg,-2.85+u,14.1,s*.75,root,10);cy(.3,.3,.05,blk0,-2.85+u,14.82,s*.75,root,10)});louv(F,f,-3,10,2.6,1.3);louv(F,f,-3,11.6,1.8,.8);hang(F,f,-2.85,12.9,3.7,.35,tm,.08);bar([-.9,9.5,s*1.95],[-1.1,13.7,s*1.6],.05,trim);[-4.2,-1.7].forEach(u=>hang(F,f,u,11.2,.1,2,trim,.1))});ladder(-5.15,9.6,13.6,0);bx(3.2,.04,.4,tm,-2.85,14.19,0);
// anti-ship missile canisters
[-7.7,-8.8,-10.1,-11.2].forEach((x,i)=>{const s=i<2?1:-1,g=group(x,10.9,0);g.rotation.y=-s*PI/2;const q=group(0,0,0,g);q.rotation.z=.2;
 tube(.42,.42,6,can,-3,0,0,q,12);[-2.7,-1.8,-.9,0,.9,1.8,2.7].forEach(u=>tube(.48,.48,.12,trim,u,0,0,q,12));SD.forEach(e=>tube(.46,.46,.1,dkg,e>0?2.95:-3.05,0,0,q,12));bar([-2.8,.45,.15],[2.8,.45,.15],.03,dkg,q);bx(.5,.05,.3,yel,.4,.42,0,q);
 [-1.9,1.7].forEach(u=>{const y=10.9+u*.2-.42;SD.forEach(d=>bar([x+d*.4,9.5,s*(u+.3)],[x+d*.3,y,s*u],.06,dkg));bx(.95,.12,.18,dkg,x,y-.06,s*u);bar([x,9.5,s*(u-.7)],[x,y,s*u],.05,dkg)})});
gun(3,-19.2,9.5,0,.62,PI,.3,2.2);
// boats under davits
SD.forEach((s,i)=>{const g=group(-7.6,7.75,s*4.6);loft([[-2.9,.05,.75,.7],[1.5,0,.75,.8],[2.5,.25,.85,.5],[3,.6,.95,.1]],trim,g);loft([[-2.6,.7,.8,.5],[2,.7,.85,.5]],dkg,g);bx(.7,.6,.6,sup,-.5,.75,0,g);bx(.06,.3,.5,gl,-.12,1.2,0,g);bx(.4,.6,.4,blk0,-2.9,.3,0,g);bx(1.6,.06,.7,org,1,.83,0,g);[-1.7,1.3].forEach(u=>{bx(.2,.85,1.1,dkg,u,-.82,0,g);const x=u-7.6;bar([x,9.5,s*3.5],[x,11.2,s*4],.08,trim);bar([x,11.2,s*4],[x,11,s*4.75],.08,trim);bar([x,11,s*4.7],[x,8.55,s*4.6],.025,dkg)})});
// raised helicopter pad on pillars
const PY=9.6,hw=5.55;plate([[-46.4,-4.7],[-45.4,-hw],[-20.7,-hw],[-20.7,hw],[-45.4,hw],[-46.4,4.7]],PY-.3,PY,sup,root,0);plate([[-46.3,-4.6],[-45.3,-hw+.1],[-20.7,-hw+.1],[-20.7,hw-.1],[-45.3,hw-.1],[-46.3,4.6]],PY-.05,PY+.03,pad,root,0);
const U=blk(-34,-20.5,3.3,6.95,PY-.25,sup);range(-43.5,-22,3,x=>bx(.04,.02,10.8,seam,x,PY+.025,0));[-2.8,2.8].forEach(z=>bx(25,.02,.04,seam,-33.5,PY+.025,z));
SD.forEach(s=>{const f=s>0?'S':'P';[-22.6,-28,-33].forEach(x=>door(U,f,x,7.02));[-25.2,-30.6].forEach(x=>louv(U,f,x,7.6,1.1,1));bar([-33.8,9.05,s*3.34],[-20.6,9.05,s*3.34],.05,trim);
 range(-45.6,-22,2.6,x=>{const z=Math.min(zAt(x,6.9)-.25,5);bx(.16,PY-7.15,.16,sup,x,6.9,s*z);bar([x,8.3,s*z],[x+1,PY-.25,s*z],.05,sup);bar([x,8.4,s*z],[x,PY-.2,s*(z-1)],.05,sup)});rail([[-45.8,6.98,s*4.9],[-33,6.98,s*5.2],[-21,6.98,s*5.3]],1,wire,1.7,.035);
 const t=N(group(-38,7.6,s*3),'turret_'+(s>0?5:6));t.rotation.y=-s*.5;cy(.45,.55,.6,dkg,0,-.65,0,t);bx(.8,.14,1,dkg,0,-.1,0,t);[[0,.62],[.27,.16],[-.27,.16]].forEach(q=>{tube(.22,.22,3.2,can,-1.7,q[1]+.08,q[0],t,8);[-1.5,0,1.3].forEach(u=>tube(.25,.25,.08,dkg,u,q[1]+.08,q[0],t,8))});
 range(-44.4,-21.8,1.6,x=>{const o=bx(1.5,.03,1,dkg,x,PY-.12,s*(hw+.47));o.rotation.x=-s*.2;for(const u of[-.75,.75])bar([x+u,PY-.22,s*(hw-.05)],[x+u,PY+.02,s*(hw+.98)],.035,wire,root,4);bar([x-.78,PY+.02,s*(hw+.98)],[x+.78,PY+.02,s*(hw+.98)],.035,wire,root,4)});
 bx(24.6,.03,.14,white,-33.2,PY+.02,s*(hw-.45));for(let x=-44.5;x<-21;x+=3.4)cy(.09,.11,.12,trim,x,PY+.01,s*(hw-.2),root,6);bx(5.6,.03,.14,yel,-26.6,PY+.02,s*2.7)});
range(-3.6,3.6,1.45,z=>{const o=bx(1,.03,1.35,dkg,-46.85,PY-.12,z);o.rotation.z=-.2;bar([-46.3,PY-.22,z-.7],[-47.35,PY+.02,z-.7],.035,wire,root,4);bar([-47.35,PY+.02,z-.72],[-47.35,PY+.02,z+.72],.035,wire,root,4)});
const cx=-39;ring(4,4.32,tm,cx,PY+.065,0,root,40);ring(3.2,3.42,white,cx,PY+.06,0,root,40);SD.forEach(s=>bx(2.8,.03,.4,white,cx,PY+.02,s*.95));bx(.4,.03,1.6,white,cx,PY+.02,0);bx(.16,.03,10,white,-34,PY+.02,0);bx(.35,.03,9.8,tm,-21.4,PY+.02,0);bx(24,.03,.1,white,-33.4,PY+.02,0);deckNum('76',-44.9,PY+.02,2.9,1.2,white,-PI/2,.03);[[-41,2.2,2,1.1],[-27,-1.2,3,.7],[-36,-2,1.6,1.4]].forEach(q=>bx(q[2],.012,q[3],grime,q[0],PY+.03,q[1]));
// utility helicopter
{const h=N(group(-28.4,PY+.03,0),'aircraft_1');h.rotation.y=.1;const hb=paint(0x9aa19b),hs=paint(0x5d7270);
 loft([[-2.8,1.45,2.7,.5],[-1.6,.8,2.85,1.1],[2,.72,2.8,1.18],[3,.8,2.2,1],[3.7,.95,1.7,.65],[4.1,1.1,1.45,.3]],hb,h);loft([[-1.6,.78,1.3,1.13],[2,.7,1.25,1.21],[3,.78,1.2,1.03]],hs,h,.2);loft([[-2.6,2.6,3.2,.4],[-1,2.6,3.45,.7],[1.2,2.65,3.45,.7],[2,2.7,2.95,.5]],hb,h);loft([[-8,2.15,2.5,.13],[-5,1.95,2.6,.25],[-2.6,1.7,2.7,.45]],hb,h);bx(.6,.42,.62,org,-6.3,2.08,0,h);
 frustum([[-8.4,-.08],[-7.3,-.08],[-7.3,.08],[-8.4,.08]],[[-9,-.06],[-8.4,-.06],[-8.4,.06],[-9,.06]],2.2,4,hs,h);bx(.7,.07,2.6,hb,-6.1,2.35,0,h);bx(.06,.75,1.7,gl,2.72,1.85,0,h).rotation.z=.6;
 SD.forEach(s=>{bx(.9,.7,.05,gl,1.75,1.8,s*1.17,h);bx(1,.65,.05,gl,.3,1.8,s*1.18,h);bx(1,.65,.05,gl,-.85,1.8,s*1.15,h);bar([.95,.9,s*1.2],[.95,2.6,s*1.16],.02,dkg,h);bar([-1.8,.05,s*1.25],[2,.05,s*1.25],.05,dkg,h);bar([2,.05,s*1.25],[2.5,.3,s*1.25],.05,dkg,h);[-1,1.2].forEach(x=>bar([x,.05,s*1.25],[x,.9,s*.6],.05,dkg,h));tube(.17,.17,.7,dkg,-3,2.95,s*.28,h,8);bx(.7,.3,.05,dkg,.9,3,s*.7,h)});
 const r=N(group(0,3.4,0,h),'rotor_1');r.rotation.y=.75;cy(.08,.1,.65,dkg,0,-.05,0,r,8);bx(.9,.12,.2,dkg,0,.5,0,r);SD.forEach(s=>{const b=bx(6.6,.05,.36,blk0,s*3.8,.54,0,r);b.rotation.z=-s*.02;bx(.35,.06,.37,white,s*6.9,.47,0,r)});bx(.06,.06,1.8,dkg,0,.35,0,r);
 const q=N(group(-8.55,3.5,.12,h),'rotor_2');q.rotation.z=.6;tube(.05,.05,.3,dkg,-.15,0,0,q,6).rotation.y=PI/2;bx(.13,2.2,.04,dkg,0,-1.1,.08,q)}
// lights over the pad, side-deck clutter, 20 mm guns, stern gear
SD.forEach((s,i)=>{bx(.1,1.6,.1,trim,-20.4,9.5,s*3.2);bx(.2,.25,.4,dkg,-20.5,11,s*3.2);for(let x=-18;x<2;x+=3.7)if(Math.abs(x+7.5)>3.8)bx(.8,.45,.35,trim,x,6.97,s*4.6);
 const t=N(group(-12.6+0,9.55,s*2.9),'turret_'+(7+i));cy(.25,.4,.8,trim,0,-.05,0,t,8);t.rotation.y=-s*1.2;bx(.5,.4,.5,dkg,0,.7,0,t);bx(.06,.9,.9,sup,.35,.6,0,t);const b=N(group(.3,.95,0,t),'barrel_'+(7+i));b.rotation.z=.25;tube(.05,.04,1.6,blk0,0,0,0,b,6);
 const o=cy(.5,.5,.9,wire,-43.4,0,s*1.4,root,12);o.rotation.x=PI/2;o.position.y=7.65;SD.forEach(d=>{const p=cy(.65,.65,.07,dkg,-43.4,0,s*1.4+d*.48,root,12);p.rotation.x=PI/2;p.position.y=7.65;bx(.3,.75,.06,dkg,-43.4,6.95,s*1.4+d*.55)})});
} });
