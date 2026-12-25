// Iranian container feeder of the Persian Gulf, with the house right aft and two deck cranes. 1 unit = 1 m: 89 m long, 17.2 m beam, 3.6 m draft at the game's waterline.
// Turquoise-green hull with a white line over a red oxide bottom, white house, turquoise funnel, the name of the gulf in Persian along both sides.
// The containers stand in groups named `cargo`, because the game lifts them off when the hold is empty.
registerVehicle({ id:'ir-cargoship', nation:'Iran', name:'Iranian container ship', role:'Carries stacked containers between ports', naval:true, draft:3.6,
build(K){
const {THREE:T,root,group,mats,M,paint}=K, PI=Math.PI, tm=mats.team, SD=[1,-1], G={};
// small repeated parts are built one by one, then fused into one mesh per material
let cap=null;const cp=f=>(...a)=>{const o=f(...a);cap&&cap.push(o);return o},add=cp(K.add),plate=cp(K.plate),frustum=cp(K.frustum);
const fuse=(fn,into)=>{const old=cap,L=cap=[],r=fn(),B=new Map();cap=old;
 L.forEach(o=>{if(!o.parent)return;const p=into||o.parent,k=B.get(p)||B.set(p,new Map()).get(p);(k.get(o.material)||k.set(o.material,[]).get(o.material)).push(o)});
 B.forEach((k,p)=>k.forEach((l,m)=>{if(l.length<2){old&&old.push(l[0]);return}const P=[],Q=[],U=[],v=new T.Vector3(),n=new T.Matrix3();
  l.forEach(o=>{o.updateMatrix();const X=o.matrix.clone();for(let q=o.parent;q!==p;q=q.parent){q.updateMatrix();X.premultiply(q.matrix)}n.getNormalMatrix(X);const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,a=g.attributes;
   for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(X);P.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,i).applyMatrix3(n).normalize();Q.push(v.x,v.y,v.z);U.push(a.uv.getX(i),a.uv.getY(i))}o.parent.remove(o)});
  const g=new T.BufferGeometry();[['position',P,3],['normal',Q,3],['uv',U,2]].forEach(([k,a,s])=>g.setAttribute(k,new T.Float32BufferAttribute(a,s)));add(g,m,0,0,0,p)}));return r};
const F=f=>(...a)=>fuse(()=>f(...a));
const memo=(k,f)=>G[k]||(G[k]=f()), lerp=(a,b,t)=>a+(b-a)*t, clamp=v=>Math.max(0,Math.min(1,v)), V=(...a)=>new T.Vector3(...a);
const range=(a,b,st,f)=>{const n=Math.max(1,Math.round((b-a)/st));for(let i=0;i<=n;i++)f(a+(b-a)*i/n,i)};
// box / cylinder standing on y; tube along +X starting at x; bar between two points
const bx=(w,h,d,m,x,y,z,p=root,ry=0)=>{const o=add(memo('b'+[w,h,d].map(v=>v.toFixed(2)),()=>new T.BoxGeometry(w,h,d)),m,x,y+h/2,z,p);o.rotation.y=ry;return o};
const cy=(a,b,h,m,x,y,z,p=root,n=10)=>add(memo('c'+[a,b,h.toFixed(2),n],()=>new T.CylinderGeometry(a,b,h,n)),m,x,y+h/2,z,p);
const tube=(r0,r1,L,m,x,y,z,p=root,n=10)=>{const o=add(memo('c'+[r1,r0,L,n],()=>new T.CylinderGeometry(r1,r0,L,n)),m,x+L/2,y,z,p);o.rotation.z=-PI/2;return o};
const bar=(a,b,r,m,p=root,n=5)=>{const A=V(...a),D=V(...b).sub(A),L=D.length(),o=add(memo('u'+n,()=>new T.CylinderGeometry(1,1,1,n,1,n<6)),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,p);o.scale.set(r,L,r);o.quaternion.setFromUnitVectors(V(0,1,0),D.normalize());return o};
const ball=(r,m,x,y,z,p=root,sy=1)=>{const o=add(memo('s'+r,()=>r<.7?new T.SphereGeometry(r,10,6):r<1.3?new T.SphereGeometry(r,14,9):new T.SphereGeometry(r,20,13)),m,x,y,z,p);o.scale.y=sy;return o};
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
const samp=(a,b,n)=>{const q=[];for(let i=0;i<=n;i++)q.push(lerp(a,b,i/n));if(H.brk&&H.brk>a&&H.brk<b)q.push(H.brk-.0006,H.brk+.0006);return q.sort((x,y)=>x-y)};
const skin=(lo,hi,m,rows,s0=0,s1=1,ns=44,pw=1)=>{const o=[],SV=samp(s0,s1,ns),P=(i,j)=>{const s=SV[i];return hp(s,lerp(lo(s),hi(s),Math.pow(j/rows,pw)))},f=a=>[a[0],a[1],-a[2]];
 for(let j=0;j<rows;j++){for(let i=0;i<SV.length-1;i++){const a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1);quad(o,a,b,c,d);quad(o,f(a),f(d),f(c),f(b))}if(!s0){const a=P(0,j),d=P(0,j+1);quad(o,f(a),a,d,f(d))}}return mesh(o,m)};
const deckCap=(m,ns=44)=>{const o=[],SV=samp(0,1,ns),P=i=>hp(SV[i],H.yd(SV[i]));for(let i=0;i<SV.length-1;i++){const a=P(i),b=P(i+1);quad(o,a,b,[b[0],b[1],-b[2]],[a[0],a[1],-a[2]])}return mesh(o,m)};
const fy=v=>typeof v=='function'?v:()=>v;
const patch=(x0,x1,ya,yb,m,sd,out,n=1)=>{const o=[],A=fy(ya),Bb=fy(yb),P=(i,j)=>{const x=lerp(x0,x1,i/n),y=j<2?A(x):Bb(x);return[x,y,sd*(zAt(x,y)+(j%3?out:0))]};
 for(let i=0;i<n;i++)for(let j=0;j<3;j++)sd>0?quad(o,P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)):quad(o,P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j));return mesh(o,m)};
const DG=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
const segs=(str,h,f)=>{const w=.58*h,t=.17*h,R={a:[0,w,h-t,h],d:[0,w,0,t],g:[0,w,(h-t)/2,(h+t)/2],f:[0,t,h/2,h],b:[w-t,w,h/2,h],e:[0,t,0,h/2],c:[w-t,w,0,h/2]};[...str].forEach((c,i)=>[...DG[+c]].forEach(k=>{const r=R[k];f(r[0]+i*h*.8,r[1]+i*h*.8,r[2],r[3])}))};
const hullNum=F((str,x,y,h,m,sd,out)=>segs(str,h,(a,b,c,d)=>sd>0?patch(x+a,x+b,y+c,y+d,m,1,out):patch(x-b,x-a,y+c,y+d,m,-1,out)));
const rail=F((P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;{const X=lerp(a[0],b[0],t),Y=lerp(a[1],b[1],t),Z=lerp(a[2],b[2],t);bar([X,Y,Z],[X,Y+h,Z],r,m,root,3)}}}});
const edge=(x0,x1,st,ins,sd)=>{const P=[];range(x0,x1,st,x=>{const y=dk(x);P.push([x,y-.03,sd*(zAt(x,y)-ins)])});return P};
// superstructure block with sloped walls, and things hung on its walls
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const[n,r]=Array.isArray(ch)?ch:[ch,ch],o=(e,f,g)=>n?[[e,-g+r],[e+r*.85,-g],[f-n*.85,-g],[f,-g+n],[f,g-n],[f-n*.85,g],[e+r*.85,g],[e,g-r]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch:n,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.3)=>{if(w>=.8&&h>.5)(b.used=b.used||[]).push([f,u-w/2,u+w/2,y,y+h]);const c=y+h/2,k=b.y1-b.y0,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c,u),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else o.rotation.x=(f=='S'?-1:1)*Math.atan(b.c/k);return o};
// Persian lettering from joined outlines [width, [[outline, hole...]...]], 100 units high; cut into small triangles so it can follow the plating
const faTri=([w,G],h)=>{const k=h/100,o=[],cut=(a,b,c,n)=>{const q=[[a,b,c],[b,c,a],[c,a,b]].sort((x,y)=>Math.hypot(y[0][0]-y[1][0],y[0][1]-y[1][1])-Math.hypot(x[0][0]-x[1][0],x[0][1]-x[1][1]))[0];if(!n||Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1])<.9)return o.push([a,b,c]);const m=[(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2];cut(q[0],m,q[2],n-1);cut(m,q[1],q[2],n-1)};
 G.forEach(c=>{const v=p=>Array.from({length:p.length/2},(_,i)=>new T.Vector2((p[2*i]-w/2)*k,p[2*i+1]*k)),sh=new T.Shape(v(c[0]));c.slice(1).forEach(q=>sh.holes.push(new T.Path(v(q))));const g=new T.ShapeGeometry(sh),p=g.attributes.position,I=g.index.array,P=i=>[p.getX(I[i]),p.getY(I[i])];for(let i=0;i<I.length;i+=3)cut(P(i),P(i+1),P(i+2),6)});return o};
const faOn=(W,h,m,P,p=root)=>{const o=[];faTri(W,h).forEach(t=>t.forEach(q=>o.push(...P(q[0],q[1]))));return mesh(o,m,p)};
const hullFa=(W,x,y,h,m,out=.05)=>SD.forEach(sd=>faOn(W,h,m,(u,v)=>{const X=x+sd*u;return[X,y+v,sd*(zAt(X,y+v)+out)]}));
const GULF=[555,[[[51,-2,53,3,53,18,50,29,67,29,71,15,76,12,81,15,83,29,100,29,101,17,103,13,106,12,111,15,112,37,130,37,129,11,121,1,102,-1,94,4,91,8,88,3,80,-1,72,0,69,4,68,-5,65,-11,57,-19,42,-24,21,-23,10,-15,6,-1,11,17,29,17,25,8,24,-1,26,-7,31,-11,40,-11,44,-9]],[[168,0,171,6,171,21,169,27,186,27,189,14,188,3,184,-5,177,-14,167,-19,153,-23,134,-24,134,-12,157,-9]],[[204,76,222,76,222,18,227,13,235,12,235,0,212,1,208,4,205,10]],[[263,63,271,63,271,55,263,55]],[[233,0,233,12,261,12,266,13,271,17,255,18,246,25,245,36,248,42,259,48,276,48,283,46,287,42,291,30,292,23,290,15,286,7,283,4,271,0],[273,30,273,35,265,37,262,32,265,28,270,28]],[[388,28,392,18,395,14,402,12,402,0,391,2,384,7,376,22,375,26,365,21,358,13,355,4,356,-2,360,-7,366,-11,376,-12,390,-10,401,-4,401,-18,391,-23,376,-24,358,-22,345,-15,340,-6,338,4,339,12,345,21,359,31,342,29,337,27,337,39,349,42,391,41,391,28]],[[367,4,374,4,374,-3,367,-3]],[[424,-9,431,-9,431,-17,424,-17]],[[412,-9,419,-9,419,-17,412,-17]],[[443,0,426,1,421,5,417,1,400,0,400,12,408,13,412,18,413,29,430,29,431,18,435,13,443,12]],[[441,0,441,12,449,13,453,18,454,76,471,76,471,22,476,13,484,12,484,0,467,1,462,5,458,1]],[[525,25,492,28,492,40,521,39,546,33,546,20,536,16,523,7,498,0,482,0,482,12,504,14,521,22]],[[514,53,521,53,521,46,514,46]]]],
 PORT=[510,[[[51,-2,53,3,53,18,50,29,67,29,71,15,76,12,81,15,83,29,100,29,101,17,103,13,106,12,111,15,112,37,130,37,129,11,121,1,102,-1,94,4,91,8,88,3,80,-1,72,0,69,4,68,-5,65,-11,57,-19,42,-24,21,-23,10,-15,6,-1,11,17,29,17,25,8,24,-1,26,-7,31,-11,40,-11,44,-9]],[[146,76,164,76,164,18,169,13,177,12,177,0,154,1,150,4,147,10]],[[193,-10,200,-10,200,-17,193,-17]],[[218,0,201,1,196,5,192,1,175,0,175,12,183,13,187,18,188,29,205,29,206,18,210,13,218,12]],[[250,37,244,30,245,25,247,22,251,20,255,20,275,27,275,15,265,10,235,1,216,0,216,12,229,13,236,15,229,22,227,27,227,33,230,40,238,47,247,51,264,52,264,40]],[[345,0,348,6,348,21,346,27,363,27,366,14,365,3,361,-5,354,-14,344,-19,330,-23,311,-24,311,-12,334,-9]],[[422,15,429,12,432,12,432,0,418,1,414,5,406,1,396,-2,387,-2,379,0,379,12,392,11,399,13,402,17,402,22,400,28,389,42,407,42,417,27]],[[473,0,456,1,451,5,447,1,430,0,430,12,438,13,442,18,443,29,460,29,461,18,465,13,473,12]],[[448,48,455,48,455,41,448,41]],[[489,-10,496,-10,496,-17,489,-17]],[[500,10,498,4,494,1,471,0,471,12,479,13,483,18,484,29,501,29]]]];   // the Persian Gulf; Bandar Abbas
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
const rust=M(0x6b4630,{transparent:true,opacity:.22,depthWrite:false}),grime=M(0x2e3230,{transparent:true,opacity:.22,depthWrite:false});
const streaks=F((x0,x1,st,top,lo,o)=>SD.forEach(sd=>range(x0,x1,st,x=>{x+=R()*st*.7;const y=dk(x)-top-R()*.8,L=(y-lo)*(.25+R()*.6);patch(x,x+.1+R()*.22,y-L,y,R()<.6?rust:grime,sd,o)})));
const strip=F((b,f,u0,u1,n,y,h,fr)=>{const L=u1-u0;hang(b,f,(u0+u1)/2,y,L,h,gl,.16);for(let i=0;i<=n;i++)hang(b,f,u0+L*i/n,y-.05,.12,h+.1,fr,.24);[y-.1,y+h].forEach(q=>hang(b,f,(u0+u1)/2,q,L+.12,.1,fr,.28))});
const door=F((b,f,u,y)=>{hang(b,f,u,y,.95,1.95,trim,.14);hang(b,f,u,y+.12,.75,1.7,sup,.2);hang(b,f,u+.25,y+.9,.1,.25,steel,.28)});
const louv=F((b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,dkg,.16);const n=Math.round(h/.28);for(let i=0;i<n;i++)hang(b,f,u,y+.06+i*h/n,w-.1,.09,trim,.26)});
const vent=F((x,y,z,k=1)=>{cy(.22*k,.26*k,.7*k,sup,x,y-.05,z,root,8);cy(.4*k,.36*k,.22*k,trim,x,y+.62*k,z,root,8)});
const ladder=F((x,y0,y1,z,ax)=>{for(const d of[-.25,.25])bar(ax?[x+d,y0,z]:[x,y0,z+d],ax?[x+d,y1,z]:[x,y1,z+d],.035,wire,root,4);for(let y=y0+.3;y<y1;y+=.45)ax?bx(.5,.05,.05,wire,x,y,z):bx(.05,.05,.5,wire,x,y,z)});
const seams=F((xs,rows,o)=>SD.forEach(sd=>{xs.forEach(x=>patch(x-.03,x+.03,H.draft+.6,q=>dk(q)-.05,seam,sd,o));rows.forEach(t=>patch(H.xs(9)+.6,H.xb(H.draft)-3,q=>lerp(H.draft+.6,dk(q),t),q=>lerp(H.draft+.6,dk(q),t)+.05,seam,sd,o,36))}));
// turquoise-green plating, red oxide bottom, green decks, white house, turquoise funnel
const hullM=paint(0x2f8a85),sup=paint(0xe4e3db),deck=paint(0x4c6a5e),low=paint(0x6b2f27),trim=paint(0xa9aca6),dkg=paint(0x43484a),lid=paint(0x7c837f),orange=paint(0xbd5522),
 white=M(0xd6d6d0),blk0=M(0x1b1d1f),wire=M(0xc3c5bf),seam=M(0x22625e),green=paint(0x23706a),crn=paint(0xc9a94e),gl=mats.glass,dome=M(0xd0d2ce,{flatShading:false}),steel=mats.steel,bul=paint(0x2f8a85,{side:T.DoubleSide});
let tn=0,rn=0;
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.x1:b.x0)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const cornerGlass=F((b,y,h)=>SD.forEach(s=>{const q=wallAt(b,1,s,y+h/2),w=b.ch*1.31;bx(.16,h,w,gl,0,-h/2,0,q);const n=Math.round(w/1);for(let i=0;i<=n;i++)bx(.24,h+.1,.12,trim,0,-h/2-.05,-w/2+w*i/n,q);[-h/2-.1,h/2].forEach(e=>bx(.28,.1,w+.12,trim,0,e,0,q))}));
const yard=F((x,y,L,dy)=>SD.forEach(s=>{bar([x,y,s*.3],[x,y+dy,s*L],.09,trim);[.42,.7,.98].forEach((k,i)=>{cy(.045,.045,1.1+.25*i,dkg,x,y+dy*k-.02,s*L*k,root,5);bx(.24,.32,.24,trim,x,y+dy*k-.36,s*L*k)})}));
const locker=F((x,y,z,w=1.4)=>{bx(w,.6,.55,trim,x,y-.03,z);bx(w+.08,.07,.63,sup,x,y+.55,z);bx(.1,.12,.66,dkg,x,y+.35,z)});
const reel=F((x,y,z)=>{for(const d of[-.4,.4])bx(.62,.72,.06,trim,x,y-.03,z+d);const o=cy(.26,.26,.8,dkg,x,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+.4});
const radome=F((x,y,z,r,h)=>{cy(r*.72,r*.86,h,sup,x,y-.05,z,root,18);cy(r*.92,r*.8,.22,trim,x,y+h-.1,z,root,18);ball(r,dome,x,y+h+r*.72,z)});
const bars=F((x,y,z,L,ry)=>{cy(.2,.3,.6,dkg,x,y-.05,z,root,10);const r=N(group(x,y+.52,z),'radar_'+(++rn));r.rotation.y=ry;bx(.45,.3,.5,trim,0,-.02,0,r);bx(.24,.3,L,white,0,.26,0,r)});
const hull=o=>{const wl=H.draft,n=72,SX=H.xs(H.yd(0)),BX=H.xb(wl);
 skin(H.yk,()=>wl-.5,low,8,0,1,n,1.8);skin(()=>wl-.5,()=>wl+.7,low,1,0,1,n);skin(()=>wl+.7,H.yd,hullM,5,0,1,n);deckCap(deck,n);skin(H.yd,s=>H.yd(s)+o.bul*clamp((s-o.bs)/.02),bul,1,o.bs,1,18);
 {const b=add(new T.SphereGeometry(o.bulb[1],16,12),low,o.bulb[0],o.bulb[1]+.02,0);b.scale.x=o.bulb[2]}
 const xs=[];range(SX+5,BX-6,o.seam||7,x=>xs.push(x));seams(xs,[.36,.68],.05);streaks(SX+2,BX-10,o.st||8,1.4,wl+.9,.09);
 SD.forEach(sd=>{o.team.forEach(([a,b])=>patch(a,b,q=>dk(q)-1.15-o.tb,q=>dk(q)-1.15,tm,sd,.15,Math.round((b-a)/3.4)));
  fuse(()=>{o.ports.forEach(([a,b,st,d])=>{for(let x=a;x<b;x+=st){const y=dk(x)-d,p=cy(.21,.21,.24,gl,x,0,sd*zAt(x,y),root,6);p.rotation.x=PI/2;p.position.y=y}});
   for(let x=SX+4;x<BX-10;x+=7.6)patch(x,x+.55,q=>dk(q)-.55,q=>dk(q)-.25,dkg,sd,.12);
   for(let x=SX+24;x<BX-36;x+=12.5)patch(x,x+.7,wl+1.6,wl+2.05,dkg,sd,.12)});
  const W=o.nh*(o.num.length*.8-.2);hullNum(o.num,sd>0?o.nx:o.nx+W,o.ny,o.nh,blk0,sd,.12);hullNum(o.num,sd>0?o.nx+.35:o.nx+W-.35,o.ny+.3,o.nh,white,sd,.2);
  fuse(()=>{o.moor.forEach(([a,b])=>{patch(a,b,q=>dk(q)-2.7,q=>dk(q)-1.8,trim,sd,.1);patch(a+.2,b-.2,q=>dk(q)-2.56,q=>dk(q)-1.94,blk0,sd,.16)});
   {const x=o.anc,y=dk(x)-4.6;patch(x-1.2,x+1.3,q=>dk(q)-4.4,q=>dk(q)-2.5,dkg,sd,.12);bx(.35,2.1,.35,steel,x,y,sd*(zAt(x,y+1)+.2));bx(1.9,.45,.45,steel,x,y,sd*(zAt(x,y)+.26));SD.forEach(k=>bx(.3,.8,.35,steel,x+k*.8,y+.3,sd*(zAt(x,y+.4)+.26)))}
   for(let i=0;i<6;i++)for(const x of[SX+1.4,o.anc-6])patch(x,x+.5,wl+.9+i*.6,wl+1.12+i*.6,white,sd,.12)});
  patch(o.bk[0],o.bk[1],o.bk[2],o.bk[2]+.22,low,sd,o.bk[3],10);
  const [px,py,pz,pr,sx]=o.prop;bar([px,py,sd*pz],[sx,py+.7,sd*pz*.92],.3,steel);[1,-1].forEach(d=>bar([px+2.6,py+.05,sd*pz],[px+3,py+2.6,sd*pz+d*1.1],.2,low));
  const g=N(group(px,py,sd*pz),'propeller_'+(sd>0?1:2));fuse(()=>{tube(.5,.34,1.3,mats.brass,-.9,0,0,g);for(let i=0;i<5;i++){const q=group(0,0,0,g);q.rotation.x=i*PI*2/5;bx(.16,pr-.3,pr*.42,mats.brass,0,.25,0,q).rotation.y=.5}},g);
  bx(2.6,wl*.6,.42,low,px-4,.7,sd*pz);
  // mooring gear along the deck edge, capstan and chain, breakwater, edge rails
  fuse(()=>{for(const x of o.bol){const z=sd*Math.max(.7,zAt(x,dk(x))-1.05);bx(1.7,.12,.6,dkg,x+.45,dk(x)-.04,z);for(const d of[0,.9]){cy(.2,.24,.66,steel,x+d,dk(x)-.05,z,root,8);cy(.27,.27,.08,steel,x+d,dk(x)+.58,z,root,8)}const e=x+2.6;bx(.8,.3,.36,steel,e,dk(e)-.05,sd*Math.max(.5,zAt(e,dk(e))-.32))}});
  fuse(()=>{const x=o.cap,y=dk(x);bx(1.9,.3,1.8,dkg,x,y-.05,sd*1.7);cy(.6*o.ck,.7*o.ck,.9,trim,x,y+.1,sd*1.7,root,12);cy(.86*o.ck,.86*o.ck,.2,steel,x,y+.95,sd*1.7,root,12);bx(1.6,.9,.8,trim,x-2,y-.05,sd*1.7);
   for(let i=0;i<13;i++){const u=x+.9+i*(o.ck<.7?.5:.62);bx(.5,.16,i%2?.34:.16,dkg,u,dk(u)-.03,sd*Math.min(1.7-i*.03,zAt(u,dk(u))-.55))}{const u=x+(o.ck<.7?7.4:8.8);cy(.42*o.ck,.55*o.ck,.35,dkg,u,dk(u)-.05,sd*Math.min(1.3,zAt(u,dk(u))-.6),root,10)}});
  if(o.brk)fuse(()=>{const x=o.brk,y=dk(x),w=zAt(x,y)*.84,q=group(x,y-.15,0);const a=.52;const L=w/Math.cos(a);const g2=group(0,0,0,q);g2.rotation.y=sd>0?a:-a;bx(.14,1.25,L,hullM,0,0,sd*L/2,g2);for(let i=1;i<6;i++)bx(.9,.85,.08,hullM,-.45,0,sd*L*i/6,g2)});
  o.rail.forEach(([a,b])=>rail(edge(a,b,4.8,.2,sd),1.05,wire,2.3,.04));
 });
 cy(.06,.09,3.6,wire,H.xb(H.yd(1))-2.2,dk(BX+8)-.1,0,root,5);
 fuse(()=>range(o.fz[0],o.fz[1],4.6,x=>bx(.07,.05,zAt(x,dk(x))*1.8,seam,x,dk(x),0)));
 // transom
 const y=H.yd(0),tw=half(0,y);bx(.2,o.tb,tw*1.7,tm,SX-.02,y-1.15-o.tb,0);
};
const hatch=F((x,y,z,w=1.1,d=w)=>{bx(w,.26,d,trim,x,y-.05,z);bx(w-.2,.1,d-.2,lid,x,y+.2,z);bx(.12,.1,d*.7,dkg,x-w*.36,y+.24,z)});
let sd1=77;const R1=()=>(sd1=sd1*48271%2147483647)/2147483647;
const whip=(x,y,z,h,a=0,b=0)=>{cy(.2,.26,.6,trim,x,y-.05,z,root,8);bar([x,y+.4,z],[x+a,y+h,z+b],.05,dkg)};
const light=F((x,y,z,s=1)=>{cy(.12,.16,.9,trim,x,y-.05,z,root,8);const o=cy(.34,.34,.5,trim,x+.1,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+1.1;const g=cy(.28,.28,.04,gl,x+.1,0,z+s*.27,root,12);g.rotation.x=PI/2;g.position.y=y+1.1});
const redge=(b,x0,x1,st=4)=>SD.forEach(s=>{const P=[],y=b.y1+.05;range(x0,x1,st,x=>P.push([x,y,s*(b.Z(b.y1,x)-.18)]));rail(P,1,wire,2,.04)});
const pipes=F((x0,x1,y,z,r=.07)=>{[0,.24].forEach(d=>bar([x0,y+.2,z+d],[x1,y+.2,z+d],r,d?trim:lid,root,6));range(x0+.3,x1-.3,1.8,x=>bx(.1,.26,.5,dkg,x,y-.03,z+.12))});
const buoy=F((x,y,z,s)=>{const o=add(memo('to',()=>new T.TorusGeometry(.3,.085,6,14)),dome,x,y+.62,z);bx(.5,.09,.14,dkg,x,y+.24,z);bar([x-.2,y-.03,z],[x-.2,y+.3,z],.035,wire,root,4);bar([x+.2,y-.03,z],[x+.2,y+.3,z],.035,wire,root,4)});
const stair=F((x0,y0,x1,y1,z)=>{SD.forEach(d=>{bar([x0,y0,z+d*.35],[x1,y1,z+d*.35],.06,trim,root,4);bar([x0,y0+.95,z+d*.35],[x1,y1+.95,z+d*.35],.035,wire,root,4);bar([x0,y0,z+d*.35],[x0,y0+.95,z+d*.35],.035,wire,root,4)});const n=Math.round((y1-y0)/.28);for(let i=1;i<n;i++)bx(.24,.05,.7,dkg,lerp(x0,x1,i/n),lerp(y0,y1,i/n),z)});
const WL=3.6,DK=9,FC=11.6,H={draft:WL,brk:.8765,xs:y=>-43.88+Math.max(0,4.6-y)*1.7,xb:y=>y>WL?37.9+(y-WL)*.795:37.9-(WL-y)*.3,yd:s=>s<H.brk?DK:FC,
 bw:s=>8.55*(s<.3?lerp(.42,1,Math.sin(s/.3*PI/2)):s<.68?1:1-Math.pow((s-.68)/.32,1.9)),bd:s=>8.6*(s<.14?lerp(.86,1,Math.sin(s/.14*PI/2)):s<.74?1:1-Math.pow((s-.74)/.26,2.7)),yk:s=>s<.16?2.6*Math.pow((.16-s)/.16,1.3):0};
hull({num:'',nx:0,ny:6,nh:1,bul:1.3,bs:.895,bulb:[36.6,1.75,2.7],tb:.42,team:[[-43.4,32.6],[34.6,40]],ports:[[-42,-30,2.4,1.9]],moor:[[36,37.4],[-43.2,-41.8]],anc:37.6,prop:[-36.4,1.35,2.6,1.15,-27],bk:[-18,18,.8,.35],seam:6.4,st:4.5,
 bol:[37.6,34.6,-42.4],ck:.68,cap:35.4,rail:[[-42.6,32.8]],fz:[34.6,41]});
hullFa(GULF,2.5,5.13,2.85,white,.17);{const st=(W,y,h)=>faOn(W,h,white,(u,v)=>[-43.94,y+v,u]);st(GULF,6.15,1.45);st(PORT,4.95,1.05)}
// white sheer line, side doors, rubbing strakes and freeing ports
SD.forEach(s=>{patch(-43.2,31,4.32,4.50,white,s,.08,34);fuse(()=>{range(-28,20,8,x=>patch(x,x+.5,8.05,8.35,dkg,s,.1));[-30,-19,18].forEach(x=>{patch(x,x+.12,4.4,9,seam,s,.12);patch(x+3,x+3.12,4.4,9,seam,s,.12)})});
 // pilot door with its folded ladder
 fuse(()=>{patch(-14.6,-13.2,5.4,7.3,trim,s,.10);patch(-14.45,-13.35,5.55,7.15,dkg,s,.15);for(let i=0;i<6;i++)patch(-14.35,-13.45,4.1+i*.24,4.18+i*.24,white,s,.16)})});
streaks(-40,30,5,2,WL+1,.1);
// forecastle front, side doors, sloped wave screen on the forecastle
fuse(()=>{const w=zAt(33.4,DK);bx(.22,2.75,w*2-.35,sup,33.72,DK-.05,0)});SD.forEach(s=>{fuse(()=>{bx(.14,2,1,trim,33.55,DK+.05,s*4.6);bx(.2,1.75,.8,green,33.5,DK+.18,s*4.6)});ladder(33.5,DK,FC+.9,s*3.2,0)});
fuse(()=>{const x=34.05;frustum([[x,-5.7],[x+.25,-5.7],[x+.25,5.7],[x,5.7]],[[x+.75,-5.2],[x+.95,-5.2],[x+.95,5.2],[x+.75,5.2]],FC-.03,FC+2.5,sup);for(const z of[-4.6,-2.8,-1,1,2.8,4.6])bar([x-.35,FC,z],[x+.72,FC+2.3,z],.09,trim,root,4);bx(.34,.12,10.5,trim,x+.85,FC+2.45,0)});
// ---- containers, hatch covers and lashing frames
{const {add,box,group}=K,hatch=paint(0x59625f),grey=paint(0x8b918e);
  function geoFrom(pos){
    const g = new THREE.BufferGeometry(), n = pos.length/3, uv = new Float32Array(n*2);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    for(let i=0;i<n;i++){ uv[i*2] = pos[i*3]+pos[i*3+2]*0.7; uv[i*2+1] = pos[i*3+1]+pos[i*3+2]*0.7; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  // several placed geometries joined into one: list of [geo, x, y, z]
  function join(list){
    const pos = [];
    list.forEach(([g,x=0,y=0,z=0]) => { const p = (g.index ? g.toNonIndexed() : g).attributes.position; for(let i=0;i<p.count;i++) pos.push(p.getX(i)+x, p.getY(i)+y, p.getZ(i)+z); });
    return geoFrom(pos);
  }
  const CW = 2.44, CH = 2.65, PZ = 2.55, PY = 2.65;
  const cols = [0xc4b48c,0x8f4a2e,0xb0602c,0xcfcab8,0x3f5468,0x4d6248,0x7d868b,0xb08f3c,0x7a3a30].map(c => paint(c));
  const bars = M(0xd6d6d0), plateM = M(0xf0ece0);
  function conGeo(L){
    const n = Math.round(L/1.15), p = L-.3, st = p/n, zo = CW/2-.05, zi = CW/2-.19, a = [], b = [];
    for(let i=0;i<n;i++){ const x = -p/2+i*st; a.push([x,zo],[x+st*.38,zo],[x+st*.5,zi],[x+st*.88,zi]); }
    a.push([p/2,zo]); a.forEach(q => b.unshift([q[0],-q[1]]));
    const s = new THREE.Shape([...a,...b].map(q => new THREE.Vector2(q[0],-q[1]))), g = new THREE.ExtrudeGeometry(s,{depth:CH-.12,bevelEnabled:false}); g.rotateX(-Math.PI/2); g.translate(0,.05,0);
    const B = (w,h,d) => new THREE.BoxGeometry(w,h,d), F = [[g]];
    for(const i of [1,-1]) for(const k of [1,-1]) F.push([B(.2,CH,.2),i*(L/2-.1),CH/2,k*(CW/2-.1)]);
    for(const k of [1,-1]) for(const y of [.1,CH-.09]) F.push([B(L-.2,.18,.14),0,y,k*(CW/2-.07)]);
    for(const k of [1,-1]) for(const y of [.1,CH-.09]) F.push([B(.16,.18,CW-.2),k*(L/2-.08),y,0]);
    const R = []; for(let i=0;i<n;i++) R.push([B(st*.5,.09,CW-.34),-p/2+(i+.5)*st,CH-.03,0]);
    const D = []; for(const z of [-.8,-.35,.35,.8]) D.push([B(.09,CH-.3,.08),L/2+.01,CH/2,z]); for(const z of [-.58,.58]) D.push([B(.1,.1,.5),L/2+.03,1.1,z]);
    return { body:join(F), roof:join(R), door:join(D), solid:B(L-.1,CH-.04,CW-.06) };
  }
  const G40 = conGeo(12.1), G20 = conGeo(5.95);
  let sd = 97; const rn = () => (sd = (sd*16807)%2147483647)/2147483647;
  let last = -1; const pickC = () => { let c; do c = Math.floor(rn()*cols.length*1.02)%cols.length; while(c === last); last = c; return cols[c]; };
  function bay(cx, heights, twenty, short){
    const n = heights.length, hatW = n*PZ+.3, y0 = DK+1.25, g = group(cx,0,0); g.name = 'cargo';
    const HL=short?3.1:6.3; add(box(HL*2,1.0,hatW-.7,.08),hatch,cx,DK+.5,0); add(box(HL*2+.3,.26,hatW,.06),grey,cx,DK+1.12,0);
    for(const s of [1,-1]) for(let i=short?-2:-4;i<=(short?2:4);i++) add(box(.18,.9,.3),hatch,cx+i*(short?1.4:1.5),DK+.45,s*(hatW/2-.28));
    heights.forEach((h,c) => {
      const z = (c-(n-1)/2)*PZ, nb = Math.min(heights[c-1]===undefined?0:heights[c-1], heights[c+1]===undefined?0:heights[c+1]);
      for(let t=0;t<h;t++){
        const seen = t >= nb, y = y0+t*PY, top = t === h-1;
        const parts = short ? [[G20,0,5.95]] : twenty(c,t) ? [[G20,-3.06,5.95],[G20,3.06,5.95]] : [[G40,0,12.1]];
        parts.forEach(([G,dx,L]) => {
          const m = pickC(); add(seen || top ? G.body : G.solid, m, dx, seen||top ? y : y+CH/2, z, g);
          if(top) add(G.roof, m, dx, y, z, g);
          if(dx >= 0) add(G.door, bars, dx, y, z, g);
          if((c === 0 || c === n-1) && rn() > .45) add(box(L*.36,.85,.06,.01), m === cols[3] ? cols[2] : plateM, dx+L*.16*(rn()>.5?1:-1), y+1.45, z+(c?1:-1)*(CW/2-.03), g);
        });
        // corner twist-locks between tiers on the outside stacks
        if(t && (c === 0 || c === n-1)) for(const i of [1,-1]) add(box(.24,.12,.24,0),steel,i*(short?2.87:5.95),y-.03,z+(c?1:-1)*(CW/2-.12),g);
      }
    });
    // lashing frames at both ends of the bay
    for(const i of [1,-1]){
      const x = cx+i*(HL+.2);
      for(let k=0;k<=n;k+=1){ const z = (k-n/2)*PZ; add(box(.16,4.6,.16,0),steel,x,DK+2.3,z*.985); }
      add(box(.5,.14,hatW-.1,0),grey,x,DK+4.6,0); add(box(.14,.14,hatW-.1,0),steel,x,DK+2.6,0);
     
    }
  }
  bay(-22.1,[4,5,4,5,5,4],(c,t)=>(c+t)%3!==1);
  bay(-7.45,[5,4,5,5,4,4],(c,t)=>(c*2+t)%5===0);
  bay(5.45,[4,5,4,4,5,5],(c,t)=>(c+t*2)%4===2);
  bay(20.1,[3,4,4,3,4,3],(c,t)=>(c+t)%3===0);
  bay(29.85,[2,3,3,2],()=>true,true);
}
// ---- two deck cranes in the gaps between the bays: tower, slewing head with cab and winches, lattice jib stowed forward over the stacks
const crane=(x,z,L,y1)=>{const q=group(0,0,z);fuse(()=>{cy(1.02,1.14,2.2,sup,x,DK-.05,z,root,18);cy(.80,.86,y1-DK-2.0,sup,x,DK+2.1,z,root,18);[.35,.7].forEach(k=>cy(.90,.90,.16,trim,x,lerp(DK,y1,k),z,root,18));cy(1.25,1.0,.5,trim,x,y1-.12,z,root,20);cy(1.28,1.28,.14,dkg,x,y1+.36,z,root,20);
  for(let i=0;i<Math.floor((y1-DK-.5)/.5);i++)bx(.5,.05,.05,wire,x,DK+.4+i*.5,z-1.06);for(const d of[-.27,.27])bar([x+d,DK,z-1.10],[x+d,y1,z-1.10],.035,wire,root,4)});
 const H0=blk(x-1.7,x+1.1,1.15,y1+.46,y1+2.7,crn,.1,.3,.08,.2,q);roof(H0,trim,.1,.1);louv(H0,'A',0,y1+.8,1.4,1.2);['S','P'].forEach(f=>louv(H0,f,x-.8,y1+.9,1.0,1.1));
 const C0=blk(x+.2,x+1.75,.42,y1+.62,y1+2.3,sup,0,.18,.03,.08,group(0,0,z+1.62));roof(C0,trim,.08,-.06);hang(C0,'F',0,y1+1.05,.66,1.0,gl,.10);['S','P'].forEach(f=>hang(C0,f,x+1.0,y1+1.05,1.0,1.0,gl,.10));
 fuse(()=>{const a=[x+1.0,y1+1.25],e=[x+L,y1+1.75],P=(t,s,u)=>[lerp(a[0],e[0],t),lerp(a[1],e[1],t)+u*lerp(.85,.35,t),z+s*lerp(.80,.28,t)],n=Math.round(L/1.7);
  SD.forEach(s=>{bar(P(0,s,0),P(1,s,0),.12,crn,root,6);bar(P(.02,s,1),P(1,s,1),.10,crn,root,6);for(let i=0;i<n;i++)bar(P(i/n,s,i%2),P((i+1)/n,s,1-i%2),.06,crn,root,4)});for(let i=0;i<=n;i++)[0,1].forEach(u=>bar(P(i/n,-1,u),P(i/n,1,u),.06,crn,root,4));
  bx(.7,.8,1.0,trim,e[0]+.1,e[1]-.2,z);bar([e[0]+.2,e[1],z],[e[0]+.2,e[1]-1.0,z],.05,dkg);bx(.4,.5,.4,dkg,e[0]+.2,e[1]-1.4,z);
  const top=[x-.9,y1+5.0];SD.forEach(s=>{bar([x+.5,y1+2.65,z+s*.75],[top[0],top[1],z+s*.4],.13,crn,root,6);bar([x-1.4,y1+2.65,z+s*.75],[top[0],top[1],z+s*.4],.10,crn,root,6);bar([top[0],top[1],z+s*.35],P(.72,s,1),.04,dkg,root,4)});bx(.4,.34,1.1,trim,top[0],top[1]-.1,z)})};
crane(-14.75,-5.6,22.5,23.0);crane(12.75,-5.6,20.0,21.4);
// pipes and gear along the narrow side decks
SD.forEach(s=>{fuse(()=>{for(const d of[0,.2])bar([-37,DK+.32+d*.2,s*7.75+d*s*.7],[25,DK+.32+d*.2,s*7.75+d*s*.7],.06,d?trim:low,root,6);range(-36,24,3.8,x=>bx(.12,.34,.5,dkg,x,DK-.03,s*7.8))});vent(33.05,DK,s*5.5,.7)});
// ---- castle three quarters aft: full-width lower house, five decks with side galleries and zigzag stairs
const D=1.0,wins=F((b,f,u0,u1,st,y,w=.75,h=.9)=>range(u0,u1,st,u=>{hang(b,f,u,y-.08,w+.16,h+.16,trim,.12);hang(b,f,u,y,w,h,gl,.17)}));
const L0=blk(D-39.5,D-29.9,7.3,DK-.05,11.8,sup,.1,.1,.05,.6);roof(L0,deck,.1,.2);redge(L0,D-39,D-30.4,2);['S','P'].forEach(f=>{wins(L0,f,D-37.4,D-33.4,1.7,10.3,.6,.6);door(L0,f,D-31.6,DK+.08);louv(L0,f,D-38.6,10.4,1,.9)});
for(let i=0;i<5;i++){const y=11.75+i*2.62,w=6.1-(i>2?.5:0),b=blk(D-38.5,D-30.6-(i>2?.4:0),w,y,y+2.62,sup,0,0,0,.45);
 fuse(()=>{const t=y+2.62;if(i<4){bx(9.3,.14,w*2+1.7,trim,D-34.75,t-.1,0)}});
 if(i<4)rail([[D-39.3,y+2.62,-w-.7],[D-30.2,y+2.62,-w-.7]],.95,wire,1.6,.035),rail([[D-39.3,y+2.62,w+.7],[D-30.2,y+2.62,w+.7]],.95,wire,1.6,.035),rail([[D-39.3,y+2.62,-w-.7],[D-39.3,y+2.62,-1.2]],.95,wire,1.6,.035),rail([[D-39.3,y+2.62,w+.7],[D-39.3,y+2.62,1.2]],.95,wire,1.6,.035);
 wins(b,'F',-w+1,w-1,1.52,y+1.05);['S','P'].forEach((f,k)=>{wins(b,f,D-35.8,D-32.2,1.4,y+1.05);door(b,f,D-37.6,y+.14)});wins(b,'A',-4.6,4.6,1.84,y+1.05,.6,.7);
 if(i<4)stair(D+(i%2?-32.8:-37),y+.05,D+(i%2?-36:-33.8),y+2.55,-(w+.35))}
// orange lifeboats under davits on both sides
SD.forEach(s=>{const g=N(group(D-34.7,14.95,s*7.75),'lifeboat_'+(s>0?1:2));fuse(()=>{loft([[-3.0,.25,.8,.35],[-2.5,-.35,1.0,.85],[-1.2,-.6,1.2,1.02],[1.4,-.6,1.2,1.02],[2.5,-.3,1.05,.8],[3.0,.25,.85,.35]],orange,g,.32);loft([[-1.9,1.05,1.75,.45],[-1.5,1.05,1.95,.62],[1.0,1.05,1.95,.62],[1.4,1.05,1.6,.45]],orange,g,.25);bx(5.6,.12,2.1,white,0,.18,0,g);for(let i=0;i<4;i++)bx(.42,.26,1.3,gl,-1.25+i*.75,1.36,0,g);bx(5,.2,.16,dkg,0,-.72,0,g)},g);
 fuse(()=>{for(const x of[-2.2,2.2]){const u=D-34.7+x;bar([u,13.0,s*6.4],[u,16.9,s*6.7],.15,sup,root,6);bar([u,16.9,s*6.7],[u,17.35,s*7.9],.13,sup,root,6);bar([u,17.35,s*7.75],[u,16.2,s*7.75],.035,dkg,root,4);bar([u,14.0,s*6.5],[u,14.25,s*7.9],.12,sup,root,5);bx(.4,.34,.4,trim,u,16.0,s*7.75)}})});
// wheelhouse with wings to the ship's full width
const WY=24.85;fuse(()=>{bx(5.6,.24,18.4,trim,D-33.4,WY-.12,0);SD.forEach(s=>{bx(.14,1.15,2.8,sup,D-30.7,WY+.1,s*7.75);bx(5.5,1.15,.14,sup,D-33.4,WY+.1,s*9.12);for(const x of[-35.6,-31.4])bar([D+x,WY,s*8.8],[D+x,WY-2.4,s*5.6],.13,sup,root,6)})});
const W=blk(D-38,D-30.9,5.9,WY+.05,WY+2.85,sup,.2,-.55,-.1,[1,.5]);roof(W,deck,.14,-.3);strip(W,'F',-4.5,4.5,7,WY+1.25,1.1,trim);cornerGlass(W,WY+1.25,1.1);
['S','P'].forEach((f,k)=>{const s=k?-1:1;strip(W,f,D-35.6,D-32.6,3,WY+1.25,1.1,trim);door(W,f,D-36.9,WY+.15);rail([[D-36.1,WY+.1,s*6.1],[D-36.1,WY+.1,s*9.1]],1.05,wire,1.4,.035);light(D-32.2,WY+.1,s*8.4,s);buoy(D-34.6,WY+.12,s*8.9,s)});strip(W,'A',-3.6,3.6,6,WY+1.3,1.0,trim);
{const y=WY+2.95;redge(W,D-37.6,D-31,1.8);bx(4.4,.12,.8,tm,D-34.6,y,4.7);bx(4.4,.12,.8,tm,D-34.6,y,-4.7);
 fuse(()=>{frustum([[D-35.5,-.8],[D-33.9,-.8],[D-33.9,.8],[D-35.5,.8]],[[D-35,-.35],[D-34.3,-.35],[D-34.3,.35],[D-35,.35]],y,y+5.2,sup);bx(2.0,.14,2.4,trim,D-34.1,y+2.6,0);bar([D-34.65,y+5.1,0],[D-34.65,y+7.0,0],.08,trim);bx(1.1,.12,1.4,trim,D-34.4,y+4.3,0)});bars(D-33.5,y+2.7,0,3.4,.35);bars(D-34.1,y+4.4,0,2.0,1.1);yard(D-34.7,y+5.8,2.6,.35);
 radome(D-36.6,y,3,.8,.5);radome(D-36.6,y,-3,.6,.4);radome(D-32.6,y,-2.7,.45,.3);whip(D-37.2,y,1.2,4.6,-.5,.4);whip(D-31.8,y,2.8,3.6,.4,.6);vent(D-35.6,y,1.9,.8);locker(D-32.4,y,1.9,1.2);buoy(D-37.2,y,-1.6,1)}
// ---- engine casing right aft with one broad funnel: white band, slim team ring, black cap
const CY1=16.6,CS=blk(-43.1,-39.45,6.2,DK-.05,CY1,sup,.1,0,.1,.5);roof(CS,deck,.1,.2);louv(CS,'A',-3.4,12.6,3.2,2.6);louv(CS,'A',3.4,12.6,3.2,2.6);['S','P'].forEach(f=>{louv(CS,f,-41.3,12.8,2.2,2.4);door(CS,f,-41.3,DK+.1)});door(CS,'A',0,DK+.1);wins(CS,'A',-4.6,4.6,2.3,11.4,.6,.6);
fuse(()=>{const y=12.2,w=CS.Z(y)+.04;SD.forEach(s=>bx(3.4,.12,.1,trim,-41.25,y,s*w));bx(.1,.12,w*2-.6,trim,CS.A(y)-.04,y,0)});
{const FN=blk(-42.9,-39.6,2.9,CY1,25.6,hullM,.5,.35,.45,.9),band=(y0,y1,m,o)=>{const q=y=>{const x0=FN.A(y)-o,x1=FN.F(y)+o,w=FN.Z(y)+o,n=.9;return[[x0,-w+n],[x0+n*.85,-w],[x1-n*.85,-w],[x1,-w+n],[x1,w-n],[x1-n*.85,w],[x0+n*.85,w],[x0,w-n]]};frustum(q(y0),q(y1),y0,y1,m)};band(21.0,22.9,white,.05);band(21.75,22.15,tm,.09);band(24.5,25.65,blk0,.06);
 louv(FN,'F',0,17.6,2.8,2.2);['S','P'].forEach(f=>louv(FN,f,-41.2,17.6,1.6,2));fuse(()=>{for(const z of[-1.25,0,1.25]){cy(.42,.44,1.1,dkg,-41.2,25.55,z,root,14);cy(.34,.34,.06,blk0,-41.2,26.65,z,root,14)}cy(.15,.15,1.4,dkg,-42.0,25.55,.7,root,8);cy(.12,.12,1.2,dkg,-42.0,25.55,-.7,root,8)});ladder(-42.75,CY1+.2,24.6,1.2,0);
 // boxes, vents and lockers on the casing roof
 SD.forEach(s=>{vent(-40.4,CY1+.08,s*4.9,1.1);vent(-42.2,CY1+.08,s*4.6,.9);locker(-41.3,CY1+.08,s*3.9,1.1)})}
redge(CS,-42.7,-39.8,1.4);
rail([[-43.6,DK,-6.6],[-43.6,DK,6.6]],1.05,wire,1.7,.045);
// ---- forecastle: vents, reels, hatches, light mast
SD.forEach(s=>{vent(36.4,FC,s*4.2,1);reel(39.4,FC,s*2.6);hatch(36.0,FC,s*2.6,.9)});
fuse(()=>{const x=40.9;cy(.2,.34,7,sup,x,FC-.05,0,root,12);bx(.9,.12,1.3,trim,x+.1,FC+4.8,0);[-.45,.45].forEach(z=>bx(.4,.34,.34,mats.lamp,x+.2,FC+4.9,z));SD.forEach(s=>bar([x,FC+6.4,0],[x-3,FC,s*3.4],.045,dkg));for(let i=0;i<10;i++)bx(.05,.05,.5,wire,x-.36+i*.01,FC+.4+i*.42,0)});
}});
