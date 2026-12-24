// Neva, a geared container ship. 1 unit = 1 m: 89 m long, 17.2 m beam, 3.6 m draft at the game's waterline.
// Black hull over red boot-top, white castle and orange funnel aft. The containers stand in groups named `cargo`
// on the same grid as the American ship, because the game lifts them off when the hold is empty.
registerVehicle({ id:'ru-cargoship', nation:'Russia', name:'Neva Container Ship', role:'Carries stacked containers between ports', naval:true, draft:3.6,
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
// painted lettering from straight strokes on a 4 x 6 grid; P maps (along, up) to a point on the plating
const AB={Н:'0006 4046 0343',Е:'0006 0040 0646 0333',В:'0006 0636 3645 4534 0334 3443 4341 4130 0030',И:'0006 0046 4046',Р:'0006 0636 3645 4544 4433 3303',Т:'2026 0646',Ы:'0006 0323 2332 3231 3120 0020 4046',Ш:'0006 2026 4046 0040',Л:'0014 1416 1646 4046',Д:'0040 1016 1646 4046',О:'0006 0646 4640 4000',М:'0006 0623 2346 4640',К:'0006 0346 0340',С:'0006 0646 0040','-':'1333','0':'0006 0646 4640 4000','1':'3036 1536','2':'0646 4643 4303 0300 0040','4':'0603 0343 4640'};
const word=(str,h,m,P)=>{const o=[],u=h/6,t=h*.085;[...str].forEach((c,i)=>{if(c=='А'){[[0,0,2,6],[2,6,4,0],[.7,2,3.3,2]].forEach(q=>line(i,q))}else (AB[c]||'').split(' ').forEach(s=>s&&line(i,[+s[0],+s[1],+s[2],+s[3]]))});
 function line(i,[a,b,c,d]){a+=i*5.6;c+=i*5.6;let x0=a*u,y0=b*u,x1=c*u,y1=d*u;const L=Math.hypot(x1-x0,y1-y0),ex=(x1-x0)/L*t,ey=(y1-y0)/L*t;x0-=ex;y0-=ey;x1+=ex;y1+=ey;const n=Math.ceil(L/u/1.5),f=(k,e)=>P(lerp(x0,x1,k/n)+e*ey,lerp(y0,y1,k/n)-e*ex);for(let k=0;k<n;k++)quad(o,f(k,1),f(k+1,1),f(k+1,-1),f(k,-1))}
 return mesh(o,m)};
const wlen=(s,h)=>(s.length*5.6-1.6)*h/6;
const hullWord=(s,x,y,h,m,out=.09)=>SD.forEach(sd=>{const w=wlen(s,h);word(s,h,m,(u,v)=>{const X=x+sd*(u-w/2);return[X,y+v,sd*(zAt(X,y+v)+out)]})});
const sternWord=(s,x,y,h,m)=>{const w=wlen(s,h);word(s,h,m,(u,v)=>[x,y+v,u-w/2])};
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
const rust=M(0x6b4630,{transparent:true,opacity:.22,depthWrite:false}),grime=M(0x2e3230,{transparent:true,opacity:.22,depthWrite:false});
const streaks=F((x0,x1,st,top,lo,o)=>SD.forEach(sd=>range(x0,x1,st,x=>{x+=R()*st*.7;const y=dk(x)-top-R()*.8,L=(y-lo)*(.25+R()*.6);patch(x,x+.1+R()*.22,y-L,y,R()<.6?rust:grime,sd,o)})));
const strip=F((b,f,u0,u1,n,y,h,fr)=>{const L=u1-u0;hang(b,f,(u0+u1)/2,y,L,h,gl,.16);for(let i=0;i<=n;i++)hang(b,f,u0+L*i/n,y-.05,.12,h+.1,fr,.24);[y-.1,y+h].forEach(q=>hang(b,f,(u0+u1)/2,q,L+.12,.1,fr,.28))});
const door=F((b,f,u,y)=>{hang(b,f,u,y,.95,1.95,trim,.14);hang(b,f,u,y+.12,.75,1.7,sup,.2);hang(b,f,u+.25,y+.9,.1,.25,steel,.28)});
const louv=F((b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,dkg,.16);const n=Math.round(h/.28);for(let i=0;i<n;i++)hang(b,f,u,y+.06+i*h/n,w-.1,.09,trim,.26)});
const vent=F((x,y,z,k=1)=>{cy(.22*k,.26*k,.7*k,sup,x,y-.05,z,root,8);cy(.4*k,.36*k,.22*k,trim,x,y+.62*k,z,root,8)});
const ladder=F((x,y0,y1,z,ax)=>{for(const d of[-.25,.25])bar(ax?[x+d,y0,z]:[x,y0,z+d],ax?[x+d,y1,z]:[x,y1,z+d],.035,wire,root,4);for(let y=y0+.3;y<y1;y+=.45)ax?bx(.5,.05,.05,wire,x,y,z):bx(.05,.05,.5,wire,x,y,z)});
const seams=F((xs,rows,o)=>SD.forEach(sd=>{xs.forEach(x=>patch(x-.03,x+.03,H.draft+.6,q=>dk(q)-.05,seam,sd,o));rows.forEach(t=>patch(H.xs(9)+.6,H.xb(H.draft)-3,q=>lerp(H.draft+.6,dk(q),t),q=>lerp(H.draft+.6,dk(q),t)+.05,seam,sd,o,36))}));
// black plating, dull red bottom and decks, white castle, ochre gear
const hullM=paint(0x2a3036),sup=paint(0xd6d6cf),deck=paint(0x6b3a2e),low=paint(0x8a3226),trim=paint(0xa9aca6),dkg=paint(0x43484a),lid=paint(0x7c837f),ochre=paint(0xb3742c),orange=paint(0xbd5522),
 white=M(0xd6d6d0),blk0=M(0x1b1d1f),wire=M(0xc3c5bf),seam=M(0x33383d),gl=mats.glass,dome=M(0xd0d2ce,{flatShading:false}),steel=mats.steel,bul=paint(0x2a3036,{side:T.DoubleSide});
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
 bol:[37.6,34.6,-31.2],ck:.68,cap:35.4,rail:[[-42.6,32.8]],fz:[34.6,41]});
hullWord('НЕВА',24.5,5.35,1.75,white,.17);sternWord('НЕВА',-43.94,5.7,1.2,white);
// load line, side doors, rubbing strakes and freeing ports
SD.forEach(s=>{patch(-43,32,4.75,4.95,white,s,.07,30);fuse(()=>{range(-28,20,8,x=>patch(x,x+.5,7.4,7.7,dkg,s,.1));[-24,-7,9].forEach(x=>{patch(x,x+.12,4.4,9,seam,s,.12);patch(x+3,x+3.12,4.4,9,seam,s,.12)})})});
streaks(-40,30,5,2,WL+1,.1);
// forecastle front, breakwater side doors, coaming between the hatches
fuse(()=>{const w=zAt(33.4,DK);bx(.22,2.75,w*2-.35,sup,33.72,DK-.05,0)});SD.forEach(s=>{fuse(()=>{bx(.14,2,1,trim,33.55,DK+.05,s*4.3);bx(.2,1.75,.8,low,33.5,DK+.18,s*4.3)});ladder(33.5,DK,FC+.9,s*2.6,0)});
rail([[33.75,FC,-6.6],[33.75,FC,6.6]],1,wire,1.7,.045);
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
  const cols = [0x8a3a2c,0x2f4a63,0xb0602c,0xc9c6b8,0x5f2d2a,0x47614a,0x7d868b,0xa98b3c,0x3d6f78].map(c => paint(c));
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
  let sd = 41; const rn = () => (sd = (sd*16807)%2147483647)/2147483647;
  let last = -1; const pickC = () => { let c; do c = Math.floor(rn()*cols.length*1.02)%cols.length; while(c === last); last = c; return cols[c]; };
  function bay(cx, heights, twenty){
    const n = heights.length, hatW = n*PZ+.3, y0 = DK+1.25, g = group(cx,0,0); g.name = 'cargo';
    add(box(12.6,1.0,hatW-.7,.08),hatch,cx,DK+.5,0); add(box(12.9,.26,hatW,.06),grey,cx,DK+1.12,0);
    for(const s of [1,-1]) for(let i=-4;i<=4;i++) add(box(.18,.9,.3),hatch,cx+i*1.5,DK+.45,s*(hatW/2-.28));
    heights.forEach((h,c) => {
      const z = (c-(n-1)/2)*PZ, nb = Math.min(heights[c-1]===undefined?0:heights[c-1], heights[c+1]===undefined?0:heights[c+1]);
      for(let t=0;t<h;t++){
        const seen = t >= nb, y = y0+t*PY, top = t === h-1;
        const parts = twenty(c,t) ? [[G20,-3.06,5.95],[G20,3.06,5.95]] : [[G40,0,12.1]];
        parts.forEach(([G,dx,L]) => {
          const m = pickC(); add(seen || top ? G.body : G.solid, m, dx, seen||top ? y : y+CH/2, z, g);
          if(top) add(G.roof, m, dx, y, z, g);
          if(dx >= 0) add(G.door, bars, dx, y, z, g);
          if((c === 0 || c === n-1) && rn() > .45) add(box(L*.36,.85,.06,.01), m === cols[3] ? cols[2] : plateM, dx+L*.16*(rn()>.5?1:-1), y+1.45, z+(c?1:-1)*(CW/2-.03), g);
        });
        // corner twist-locks between tiers on the outside stacks
        if(t && (c === 0 || c === n-1)) for(const i of [1,-1]) add(box(.24,.12,.24,0),steel,i*5.95,y-.03,z+(c?1:-1)*(CW/2-.12),g);
      }
    });
    // lashing frames at both ends of the bay
    for(const i of [1,-1]){
      const x = cx+i*6.5;
      for(let k=0;k<=n;k+=1){ const z = (k-n/2)*PZ; add(box(.16,4.6,.16,0),steel,x,DK+2.3,z*.985); }
      add(box(.5,.14,hatW-.1,0),grey,x,DK+4.6,0); add(box(.14,.14,hatW-.1,0),steel,x,DK+2.6,0);
     
    }
  }
  bay(-21.7,[4,5,5,4,5,4],(c,t)=>(c+t)%4===1);
  bay(-4.7,[3,4,4,4,3,4],(c,t)=>(c*2+t)%5===0);
  bay(8.5,[4,4,3,4,4,3],(c,t)=>(c+t*2)%4===2);
  bay(25.7,[2,3,3,3,2],(c,t)=>(c+t)%3===0);
}
// pipes and gear along the narrow side decks
SD.forEach(s=>{const z=s*7.95;fuse(()=>{for(const d of[0,.2])bar([-28,DK+.32+d*.2,s*7.55+d*s*.7],[31,DK+.32+d*.2,s*7.55+d*s*.7],.06,d?trim:low,root,6);range(-27,30,3.8,x=>bx(.12,.34,.5,dkg,x,DK-.03,s*7.6))});
 vent(-14.6,DK,s*6.9,.9);vent(16,DK,s*7,.9);vent(33,DK,s*5.8,.8);locker(-12,DK,s*2.4,1.2);locker(18.2,DK,s*2.2,1.2);buoy(-9.8+.1,DK,s*8,s)});
// ---- deck cranes: white posts on the starboard side, box jibs stowed forward over the hatches
const crane=(cx,cz,n,yaw,up)=>{const py=21.7;fuse(()=>{bx(3.1,1.5,3.1,sup,cx,DK-.05,cz);cy(.98,1.18,py-DK-1.2,sup,cx,DK+1.4,cz,root,16);cy(1.5,1.02,.9,trim,cx,py-.85,cz,root,16);[13.5,17.6].forEach(y=>cy(1.12,1.12,.12,trim,cx,y,cz,root,16));bx(.8,1.7,.1,trim,cx,DK+1.4,cz+1.16)});ladder(cx-1.25,DK+1.4,py,cz,0);
 const g=N(group(cx,py,cz),'crane_'+n);g.rotation.y=yaw;fuse(()=>{cy(1.55,1.55,.3,dkg,0,0,0,g,18);frustum([[-1.9,-1.15],[1,-1.15],[1,1.15],[-1.9,1.15]],[[-1.7,-1],[.3,-1],[.3,1],[-1.7,1]],.28,2.9,sup,g);bx(1.6,1.1,.08,trim,-.8,.7,1.16,g);for(let i=0;i<5;i++)bx(.08,.1,1.6,dkg,-1.86+i*.02,.8+i*.3,0,g);
  bx(1.3,1.75,1,sup,.9,.35,-1.65,g);bx(.08,1.05,.84,gl,1.56,.85,-1.65,g);bx(1,.9,.08,gl,.95,.95,-2.16,g);bx(1.5,.1,1.15,trim,.9,2.1,-1.65,g);SD.forEach(s=>bar([-1.2,2.85,s*.8],[-.7,4.6,s*.35],.12,sup,g,6));bar([.2,2.85,0],[-.7,4.6,0],.11,sup,g,6);const o=cy(.24,.24,1,dkg,-.7,0,0,g,12);o.rotation.x=PI/2;o.position.y=4.6},g);
 const L=15.4,j=N(group(1,1,0,g),'jib_'+n);j.rotation.z=up;fuse(()=>{SD.forEach(s=>{const A=[0,0,s*.95],B=[L,0,s*.3];bar(A,B,.2,ochre,j,4);bar([0,.55,s*.95],[L,.3,s*.3],.1,ochre,j,4);for(let i=0;i<9;i++){const t=i/9,u=(i+1)/9;bar([L*t,.05,s*lerp(.95,.3,t)],[L*u,lerp(.55,.3,u),s*lerp(.95,.3,u)],.055,ochre,j,4);bar([L*t,.02,s*lerp(.95,.3,t)],[L*u,.02,-s*lerp(.95,.3,u)],.05,ochre,j,4)}});for(let i=0;i<=6;i++)bx(.16,.2,lerp(1.9,.6,i/6),ochre,L*i/6,-.1,0,j);const o=cy(.42,.42,.4,dkg,L+.15,0,0,j,14);o.rotation.x=PI/2;o.position.y=.1;bx(1.5,.5,.9,white,L-1.6,-.22,0,j)},j);
 const c=Math.cos(up),q=Math.sin(up),tx=1+(L-.6)*c,ty=1+(L-.6)*q+.3,hx=1+(L+.5)*c,hy=1+L*q;fuse(()=>{SD.forEach(s=>{bar([-.7,4.7,s*.35],[tx,ty,s*.25],.045,dkg,g);bar([hx,hy+.2,s*.14],[hx,hy-1.9,s*.14],.04,dkg,g)});bx(.55,.8,.45,ochre,hx,hy-2.6,0,g);bx(.6,.16,.5,dkg,hx,hy-2.3,0,g);bar([hx,hy-2.6,0],[hx,hy-3.1,0],.08,dkg,g)},g)};
crane(-13.2,5.4,1,.2,.1);crane(17.1,5.4,2,.24,.06);
// ---- castle
const wins=F((b,f,u0,u1,st,y,w=.75,h=.9)=>range(u0,u1,st,u=>{hang(b,f,u,y-.08,w+.16,h+.16,trim,.12);hang(b,f,u,y,w,h,gl,.17)}));
const L0=blk(-42.9,-29.3,7.2,DK-.05,11.8,sup,.1,.1,.05,.6);roof(L0,deck,.1,.2);redge(L0,-42.4,-29.9,2);wins(L0,'F',-5.6,5.6,1.6,10.3);['S','P'].forEach(f=>{wins(L0,f,-38,-33,1.7,10.3,.6,.6);door(L0,f,-31,DK+.08);door(L0,f,-40.6,DK+.08);louv(L0,f,-42+.4,10.6,1,.9)});
const LV=[];for(let i=0;i<5;i++){const y=11.75+i*2.62,w=6.1-(i>2?.5:0),b=blk(-38.9,-30.2-(i>2?.5:0),w,y,y+2.62,sup,0,0,0,.45);LV.push(b);
 // projecting deck edge, narrow side galleries with rails and zigzag stairs aft
 fuse(()=>{const t=y+2.62;if(i<4){bx(10.1,.14,w*2+1.7,trim,-34.95,t-.1,0)}});
 if(i<4)rail([[-39.8,y+2.62,-w-.7],[-29.9,y+2.62,-w-.7]],.95,wire,1.6,.035),rail([[-39.8,y+2.62,w+.7],[-29.9,y+2.62,w+.7]],.95,wire,1.6,.035),rail([[-39.85,y+2.62,-w-.7],[-39.85,y+2.62,-1.2]],.95,wire,1.6,.035);
 wins(b,'F',-w+1,w-1,1.52,y+1.05);['S','P'].forEach((f,k)=>{wins(b,f,-36,-31.8,1.45,y+1.05);door(b,f,-38,y+.14)});wins(b,'A',-4.6,4.6,2.3,y+1.05,.6,.7);
 if(i<4)stair(i%2?-32.6:-37.2,y+.05,i%2?-36:-33.8,y+2.55,-(w+.35))}
// wheelhouse with wings to the ship's full width
const WY=24.85;fuse(()=>{bx(5.6,.24,18.4,trim,-33.4,WY-.12,0);SD.forEach(s=>{bx(.14,1.15,2.8,sup,-30.7,WY+.1,s*7.75);bx(5.5,1.15,.14,sup,-33.4,WY+.1,s*9.12);for(const x of[-35.6,-31.4])bar([x,WY,s*8.8],[x,WY-2.4,s*5.6],.13,sup,root,6)})});
const W=blk(-38,-30.9,5.9,WY+.05,WY+2.85,sup,.2,-.55,-.1,[1,.5]);roof(W,deck,.14,-.3);strip(W,'F',-4.5,4.5,7,WY+1.25,1.1,trim);cornerGlass(W,WY+1.25,1.1);
['S','P'].forEach((f,k)=>{const s=k?-1:1;strip(W,f,-35.6,-32.6,3,WY+1.25,1.1,trim);door(W,f,-36.9,WY+.15);rail([[-36.1,WY+.1,s*6.1],[-36.1,WY+.1,s*9.1]],1.05,wire,1.4,.035);light(-32.2,WY+.1,s*8.4,s);buoy(-34.6,WY+.12,s*8.9,s)});
{const y=WY+2.95;redge(W,-37.6,-31,1.8);bx(4.4,.12,.8,tm,-34.6,y,4.7);bx(4.4,.12,.8,tm,-34.6,y,-4.7);
 fuse(()=>{frustum([[-35.4,-.7],[-34,-.7],[-34,.7],[-35.4,.7]],[[-35,-.3],[-34.3,-.3],[-34.3,.3],[-35,.3]],y,y+4.6,sup);bx(1.9,.14,2.2,trim,-34.2,y+2.6,0);bar([-34.65,y+4.5,0],[-34.65,y+6.3,0],.08,trim);bx(1,.12,1.2,trim,-34.5,y+4,0)});bars(-33.6,y+2.7,0,3.2,.35);bars(-34.2,y+4.1,0,1.9,1.1);yard(-34.7,y+5.2,2.3,.3);
 radome(-36.6,y,3,.8,.5);radome(-36.6,y,-3,.6,.4);radome(-32.6,y,-2.7,.45,.3);whip(-37.2,y,1.2,4.6,-.5,.4);whip(-31.8,y,2.8,3.6,.4,.6);vent(-35.4,y,1.9,.8);locker(-32.4,y,1.9,1.2)}
// ---- orange funnel to port on its white casing, two uptakes, slim team band, black cap
const CS=blk(-42.8,-38.8,3,11.75,19.4,sup,.1,0,.1,.5,group(0,0,-2.9));louv(CS,'P',-41,15.4,2.2,2.6);louv(CS,'A',0,16,2.6,1.6);louv(CS,'A',0,13,2.6,1.6);
const FN=blk(-42.6,-39.1,2.4,19.35,27.4,orange,.3,.5,.3,.7,CS.p);
{const band=(y0,y1,m,o)=>{const q=y=>{const x0=FN.A(y)-o,x1=FN.F(y)+o,w=FN.Z(y)+o,n=.7;return[[x0,-w+n],[x0+n*.85,-w],[x1-n*.85,-w],[x1,-w+n],[x1,w-n],[x1-n*.85,w],[x0+n*.85,w],[x0,w-n]]};frustum(q(y0),q(y1),y0,y1,m,CS.p)};band(23.3,24.3,sup,.05);band(23.6,24,tm,.09);band(26.1,27.45,blk0,.06);
 fuse(()=>{SD.forEach(s=>{cy(.5,.52,1.1,dkg,-40.9,27.35,s*1,CS.p,14);cy(.4,.4,.06,blk0,-40.9,28.45,s*1,CS.p,14)});cy(.2,.2,1.4,dkg,-41.7,27.35,0,CS.p,8)},CS.p);ladder(-42.52,19.5,27,-2.9,0)}
// ---- free-fall lifeboat on its launching ramp, starboard quarter
{const g=N(group(-40.4,15.9,3.9),'lifeboat');g.rotation.z=.82;fuse(()=>{loft([[-3.1,.15,.6,.3],[-2.6,-.25,1.1,.9],[-1,-.45,1.35,1.15],[1.6,-.45,1.45,1.15],[2.5,-.2,1.3,.95],[2.8,.1,1,.6]],orange,g,.32);loft([[.7,1.3,1.9,.5],[1,1.3,2.05,.7],[1.9,1.3,2.05,.7],[2.2,1.3,1.8,.5]],orange,g,.25);bx(.08,.4,1,gl,.72,1.5,0,g);bx(1,.35,1.44,gl,1.45,1.55,0,g);for(let i=0;i<3;i++)bx(.4,.26,2.34,gl,-1.4+i*1,.55,0,g);bx(5,.1,2.4,white,-.2,.25,0,g);
  SD.forEach(s=>bx(6.6,.24,.24,sup,.2,-.66,s*.8,g));for(let i=0;i<5;i++)bx(.2,.16,1.8,sup,-2.8+i*1.45,-.7,0,g)},g);
 fuse(()=>SD.forEach(s=>{bar([-42.6,11.8,3.9+s*.8],[-42.6,14.2,3.9+s*.8],.14,sup,root,6);bar([-39.6,11.8,3.9+s*.8],[-39.4,17.2,3.9+s*.8],.14,sup,root,6);bar([-39.6,12,3.9+s*.8],[-42.6,13.6,3.9+s*.8],.09,sup,root,5)}))}
rail([[-43.6,DK,-6.6],[-43.6,DK,6.6]],1.05,wire,1.7,.045);
// ---- forecastle: windlass gear from the hull, light mast, hatch, vents, stowed anchor spare
SD.forEach(s=>{vent(36,FC,s*4.4,1);reel(39.4,FC,s*2.6);hatch(35,FC,s*5.2,.9)});
fuse(()=>{const x=40.9;cy(.2,.34,7,sup,x,FC-.05,0,root,12);bx(.9,.12,1.3,trim,x+.1,FC+4.8,0);[-.45,.45].forEach(z=>bx(.4,.34,.34,mats.lamp,x+.2,FC+4.9,z));bx(.12,.12,2.2,trim,x,FC+6,0);SD.forEach(s=>bar([x,FC+6.4,0],[x-3,FC,s*3.4],.045,dkg));for(let i=0;i<10;i++)bx(.05,.05,.5,wire,x-.36+i*.01,FC+.4+i*.42,0)});
}});
