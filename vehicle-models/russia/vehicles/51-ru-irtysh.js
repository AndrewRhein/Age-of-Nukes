// Project 320 hospital ship Irtysh. 1 unit = 1 m: 152 m long, 19.4 m beam, 6.2 m draft.
// White liner hull, long terraced house with boat deck, one broad funnel, hangar and raised helicopter pad aft.
registerVehicle({ id:'ru-irtysh', nation:'Russia', name:'Irtysh Hospital Ship', role:'Floating hospital with operating theatres, boat deck and helicopter pad (Project 320)', naval:true, draft:6.2,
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
const row=F((b,f,u0,u1,n,y,w,h,m,t)=>{for(let i=0;i<n;i++)hang(b,f,n>1?lerp(u0,u1,i/(n-1)):u0,y,w,h,m,t)});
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
const raft=F((x,y,z,m)=>{tube(.32,.32,1.25,m,x-.62,y+.42,z,root,8);for(const d of[-.38,.38]){bx(.09,.68,.68,trim,x+d,y+.08,z);bx(.09,.2,.8,dkg,x+d,y-.03,z)}});
// hospital white over a red bottom, green-grey weather decks
const hullM=paint(0xd8dada),sup=paint(0xdcdedd),deck=paint(0x5d6a62),fd=paint(0x4c5452),low=paint(0x6b2c24),trim=paint(0xb4b8b4),dkg=paint(0x555c5e),lid=paint(0x8f9692),
 white=M(0xd6d6d0),blk0=M(0x1f2123),wire=M(0xb9bdb9),seam=M(0xbfc0ba),gl=mats.glass,dome=M(0xd0d2ce,{flatShading:false}),steel=mats.steel,bul=paint(0xd2d2cc,{side:T.DoubleSide}),boatM=paint(0xb4532c),can=paint(0xcfd0ca);
let tn=0,rn=0;
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.x1:b.x0)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const cornerGlass=F((b,y,h)=>SD.forEach(s=>{const q=wallAt(b,1,s,y+h/2),w=b.ch*1.31;bx(.16,h,w,gl,0,-h/2,0,q);const n=Math.round(w/1);for(let i=0;i<=n;i++)bx(.24,h+.1,.12,trim,0,-h/2-.05,-w/2+w*i/n,q);[-h/2-.1,h/2].forEach(e=>bx(.28,.1,w+.12,trim,0,e,0,q))}));
const yard=F((x,y,L,dy)=>SD.forEach(s=>{bar([x,y,s*.3],[x,y+dy,s*L],.09,trim);[.42,.7,.98].forEach((k,i)=>{cy(.045,.045,1.1+.25*i,dkg,x,y+dy*k-.02,s*L*k,root,5);bx(.24,.32,.24,trim,x,y+dy*k-.36,s*L*k)})}));
const dress=F((b,u0,u1,y,H1)=>['S','P'].forEach(f=>range(u0,u1,1.25,x=>{const u=x+(R()-.5)*.6,k=R();if((b.used||[]).some(q=>q[0]==f&&u>q[1]-.5&&u<q[2]+.4&&q[3]<y+H1&&q[4]>y)||R()<.2)return;if(k<.3){hang(b,f,u,y+.7,.5,.65,trim,.3);hang(b,f,u,y+.8,.36,.44,dkg,.36)}else if(k<.62){hang(b,f,u,y+.1,.08,H1,trim,.2);hang(b,f,u+.16,y+.1,.05,H1*.8,seam,.18);hang(b,f,u+.08,y+H1*.55,.4,.1,trim,.26)}else if(k<.85){hang(b,f,u,y+H1*.8,.22,.16,white,.36);hang(b,f,u,y+H1*.8+.16,.34,.06,dkg,.44)}else{hang(b,f,u,y+.35,.8,.3,trim,.4);hang(b,f,u,y+.65,.9,.05,dkg,.46)}})));
const locker=F((x,y,z,w=1.4)=>{bx(w,.6,.55,trim,x,y-.03,z);bx(w+.08,.07,.63,sup,x,y+.55,z);bx(.1,.12,.66,dkg,x,y+.35,z)});
const reel=F((x,y,z)=>{for(const d of[-.4,.4])bx(.62,.72,.06,trim,x,y-.03,z+d);const o=cy(.26,.26,.8,dkg,x,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+.4});
const radome=F((x,y,z,r,h)=>{cy(r*.72,r*.86,h,sup,x,y-.05,z,root,18);cy(r*.92,r*.8,.22,trim,x,y+h-.1,z,root,18);ball(r,dome,x,y+h+r*.72,z)});
const bars=F((x,y,z,L,ry)=>{cy(.2,.3,.6,dkg,x,y-.05,z,root,10);const r=N(group(x,y+.52,z),'radar_'+(++rn));r.rotation.y=ry;bx(.45,.3,.5,trim,0,-.02,0,r);bx(.24,.3,L,white,0,.26,0,r)});
const hull=o=>{const wl=H.draft,n=72,SX=H.xs(H.yd(0)),BX=H.xb(wl);
 skin(H.yk,()=>wl-.5,low,8,0,1,n,1.8);skin(()=>wl-.5,()=>wl+.7,blk0,1,0,1,n);skin(()=>wl+.7,H.yd,hullM,5,0,1,n);deckCap(deck,n);skin(H.yd,s=>H.yd(s)+o.bul*clamp((s-o.bs)/.02),bul,1,o.bs,1,18);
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
const box2=F((x,y,z,w,h,d,ry=0)=>{const g=group(x,y,z);g.rotation.y=ry;bx(w,h,d,sup,0,-.05,0,g);bx(w+.1,.09,d+.1,trim,0,h-.05,0,g);bx(w*.5,h*.5,.06,dkg,0,h*.25,d/2,g);bx(w*.5,h*.5,.06,dkg,0,h*.25,-d/2,g)});
let sd1=77;const R1=()=>(sd1=sd1*48271%2147483647)/2147483647;
const clutter=(x0,x1,z0,z1,y,n,keep=[])=>{const Y=fy(y),K2=keep.map(k=>k.slice());for(let i=0,t=0;i<n&&t<n*14;t++){const x=lerp(x0,x1,R1());let z=lerp(z0,z1,R1());if(typeof y=='function'){const e=zAt(x,Y(x))-1.6;z=Math.max(-e,Math.min(e,z))}if(K2.some(k=>Math.hypot(k[0]-x,k[1]-z)<k[2]+.9))continue;K2.push([x,z,.8]);const k=R1(),h=Y(x);i++;
 if(k<.22)vent(x,h,z,.8+R1()*.6);else if(k<.42)locker(x,h,z,.9+R1()*.8);else if(k<.6)hatch(x,h,z,.9+R1()*.4);else if(k<.7)reel(x,h,z);else if(k<.86)box2(x,h,z,.7+R1()*.9,.6+R1()*.7,.6+R1()*.6);else{cy(.16,.2,.7,trim,x,h-.05,z,root,8);cy(.12,.12,.5,dkg,x+.5,h-.05,z,root,8);bx(.9,.06,.06,trim,x+.2,h+.3,z)}}};
const whip=(x,y,z,h,a=0,b=0)=>{cy(.2,.26,.6,trim,x,y-.05,z,root,8);bar([x,y+.4,z],[x+a,y+h,z+b],.05,dkg)};
const light=F((x,y,z,s=1)=>{cy(.12,.16,.9,trim,x,y-.05,z,root,8);const o=cy(.34,.34,.5,trim,x+.1,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+1.1;const g=cy(.28,.28,.04,gl,x+.1,0,z+s*.27,root,12);g.rotation.x=PI/2;g.position.y=y+1.1});
const ka27=(x,y,z,ry)=>{const h=N(group(x,y,z),'aircraft_1');h.rotation.y=ry;const hb=paint(0x9aa6ac),hs=paint(0x5f6e78);fuse(()=>{
 loft([[-4.2,1.75,2.75,.5],[-3,1.15,2.95,.9],[-1.6,.72,3,1.12],[2.1,.7,3,1.15],[3.2,.8,2.65,1.05],[4.1,.95,1.95,.8],[4.6,1.1,1.55,.4]],hb,h,.3);loft([[-1.8,.68,1.15,1.14],[2.1,.66,1.15,1.18],[3.2,.77,1.15,1.07]],hs,h,.2);loft([[-6.9,2,2.45,.22],[-4.1,1.8,2.7,.48]],hb,h,.3);loft([[-2.6,2.9,3.5,.55],[-1.2,2.95,4,.95],[1,2.95,4,.95],[2.2,2.95,3.5,.7]],hb,h,.3);
 {const c=cy(.62,.66,.35,hs,3.05,.5,0,h,14)}bx(.06,1,1.75,gl,3.42,1.75,0,h).rotation.z=.62;
 SD.forEach(s=>{tube(.27,.27,.08,blk0,2.12,3.3,s*.42,h,10);tube(.2,.24,.5,dkg,-2.6,3.2,s*.85,h,10);bx(1,.8,.07,gl,2.3,1.75,s*1.13,h);bx(1.5,1.45,.07,hs,.2,1.1,s*1.15,h);bx(.6,.5,.08,gl,.2,1.85,s*1.16,h);bx(.6,.5,.08,gl,-1.2,1.85,s*1.12,h);
  bx(1.3,1.7,.1,hb,-6.9,1.7,s*1.75,h);bx(.4,1.75,.12,hs,-7.4,1.68,s*1.76,h);
  bar([1.9,1,s*1.05],[1.9,.35,s*1.35],.08,dkg,h);bar([-1.7,1.2,s*1],[-1.9,.4,s*1.75],.08,dkg,h);[[1.9,1.35,.25],[-1.9,1.78,.36]].forEach(([u,w,r])=>{const o=cy(r,r,.24,blk0,u,0,s*w,h,12);o.rotation.x=PI/2;o.position.y=r})});
 bx(1.1,.1,3.5,hb,-6.8,2.35,0,h)},h);
 const r=N(group(0,3.95,0,h),'rotor_1');r.rotation.y=.35;fuse(()=>{cy(.16,.2,2,dkg,0,-.05,0,r,10);[[.45,0],[1.7,.55]].forEach(([u,a])=>{cy(.38,.38,.22,dkg,0,u,0,r,12);for(let i=0;i<3;i++){const q=group(0,u+.1,0,r);q.rotation.y=a+i*PI*2/3;q.rotation.z=-.012;bx(.9,.12,.18,dkg,.75,-.05,0,q);bx(6.9,.06,.46,blk0,4.5,-.03,0,q)}})},r)};
const fdeck=(x0,x1,cx,cr,y0,nk)=>{const FY=y0+.14,w0=zAt(x0+.3,y0),w1=zAt(x1,y0),e=x1-x0;fuse(()=>{SD.forEach(s=>range(x0+1.7,x1-2,2.45,x=>{const e=zAt(x,y0),o=bx(2.3,.06,1.1*nk,dkg,x,y0-.2,s*(e+.42*nk));o.rotation.x=-s*.2;for(const u of[-1.15,1.15])bar([x+u,y0-.35,s*(zAt(x+u,y0)-.1)],[x+u,y0+.04,s*(e+nk)],.05,wire,root,4);bar([x-1.2,y0+.04,s*(e+nk)],[x+1.2,y0+.04,s*(e+nk)],.05,wire,root,4)}));range(-w0+1,w0-1,2.4,z=>{const o=bx(1.1*nk,.06,2.2,dkg,x0-.42*nk,y0-.2,z);o.rotation.z=-.2;bar([x0-.95*nk,y0-.02,z-1.1],[x0-.95*nk,y0-.02,z+1.1],.05,wire,root,4)})});
 plate([[x0+.2,-w0+.3],[x1,-w1+.3],[x1,w1-.3],[x0+.2,w0-.3]],y0-.02,FY,fd,root,0);ring(cr-.42,cr,tm,cx,FY+.13,0,root,48);ring(cr*.62,cr*.62+.34,white,cx,FY+.12,0,root,48);
 fuse(()=>{const z=Math.min(w0,w1)-1;SD.forEach(s=>{bx(e-1.4,.1,.2,white,(x0+x1)/2,FY-.02,s*z);for(let x=x0+1.8;x<x1-1;x+=3.6)cy(.12,.15,.18,trim,x,FY-.04,s*(z+.42),root,8);bx(e*.34,.1,.18,white,x1-e*.22,FY-.02,s*z*.6).rotation.y=s*.3});bx(e-1.4,.1,.18,white,(x0+x1)/2,FY-.02,0);for(const x of[x0+1.5,cx+cr+.7])bx(.22,.1,z*2,white,x,FY-.02,0);range(x0+3.2,x1-1,4.6,x=>bx(.06,.05,w0*2-1.2,dkg,x,FY-.01,0));range(x0+4.4,x1-2.2,2.3,x=>{for(let z=-3;z<=3;z++)bx(.26,.05,.26,steel,x,FY-.01,z*w0*.27+.3)});[[.7,3,3.4,1.1],[.35,-2.6,2.4,1.8],[.55,3,2.6,.9]].forEach(q=>bx(q[2],.03,q[3],grime,x0+e*q[0],FY+.01,q[1]))});return FY};
const walls=(b,x0,x1,o={})=>{const h=b.y1-b.y0;['S','P'].forEach(f=>{const s=f=='S'?1:-1;fuse(()=>{if(o.ports)o.ports.forEach(y=>row(b,f,x0+1,x1-1,Math.round((x1-x0)/(o.st||2.6)),b.y0+y,.42,.42,gl,.14));(o.doors||[]).forEach(x=>door(b,f,x,b.y0+.12));(o.louv||[]).forEach(q=>louv(b,f,...q));
 range(x0+.6,x1-.6,2.9,x=>bar([x,b.y0+.1,s*(b.Z(b.y0+.1,x)+.02)],[x,b.y1-.1,s*(b.Z(b.y1-.1,x)+.02)],.045,seam));if(o.belt){const q=X=>[X,b.y0+o.belt,s*(b.Z(b.y0+o.belt,X)+.02)];for(let i=0;i<8;i++)bar(q(lerp(x0+.4,x1-.4,i/8)),q(lerp(x0+.4,x1-.4,(i+1)/8)),.07,trim)}});if(!o.flush)rail([[x1-.3,b.y1+.05,s*(b.w-b.c-.2)],[x0+.3,b.y1+.05,s*(b.w-b.c-.2)]],1,wire,1.9,.04)});if(o.dress!==0)dress(b,x0+1.4,x1-1.4,b.y0+.15,Math.min(h-.6,2.6))};
const flush=(x0,x1,y0,y1,c,a=0,b=0,n=0,ins=.14)=>{const e=x1-n*.85,w=x=>zAt(Math.min(x,e),dk(Math.min(x,e)))-ins,X=[];range(x0,e,4.5,x=>X.push([x,w(x)]));if(n)X.push([x1,w(e)-n]);
 const L=x1-x0,o=(t,d=0)=>{const P=X.map(([x,z])=>[clamp((x-x0)/L)*(L-(a+b)*t-2*d)+x0+a*t+d,z-c*t-d]);return[...P.map(([x,z])=>[x,-z]),...P.slice().reverse()]};
 frustum(o(0),o(1),y0,y1,sup);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w:w((x0+x1)/2),y0,y1,a,b,c,ch:n,p:root,o,Z:(y,u=(x0+x1)/2)=>w(u)-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const lay=(b,m=deck,ins=.25)=>plate(b.o(1,ins),b.y1-.02,b.y1+.1,m,root,0);
const redge=(b,x0,x1,st=4)=>SD.forEach(s=>{const P=[],y=b.y1+.05;range(x0,x1,st,x=>P.push([x,y,s*(b.Z(b.y1,x)-.18)]));rail(P,1,wire,2,.04)});
const buoy=F((x,y,z,s)=>{const o=add(memo('to',()=>new T.TorusGeometry(.3,.085,6,14)),dome,x,y+.62,z);bx(.5,.09,.14,dkg,x,y+.24,z);bar([x-.2,y-.03,z],[x-.2,y+.3,z],.035,wire,root,4);bar([x+.2,y-.03,z],[x+.2,y+.3,z],.035,wire,root,4)});
const stair=F((x0,y0,x1,y1,z)=>{SD.forEach(d=>{bar([x0,y0,z+d*.35],[x1,y1,z+d*.35],.06,trim,root,4);bar([x0,y0+.95,z+d*.35],[x1,y1+.95,z+d*.35],.035,wire,root,4);bar([x0,y0,z+d*.35],[x0,y0+.95,z+d*.35],.035,wire,root,4)});const n=Math.round((y1-y0)/.28);for(let i=1;i<n;i++)bx(.24,.05,.7,dkg,lerp(x0,x1,i/n),lerp(y0,y1,i/n),z)});
const funnel=(b,ch,n,r,hc=1)=>{const y=b.y1,c=blk(b.x0+b.a+.25,b.x1-b.b-.25,b.w-b.c-.2,y-.05,y+hc,blk0,.35,.35,.15,Array.isArray(ch)?ch:ch);
 fuse(()=>{const L=c.x1-c.x0;for(let i=0;i<n;i++)SD.forEach(s=>{const x=lerp(c.x0+r+.7,c.x1-r-.7,n>1?i/(n-1):.5),z=s*(c.w-.35)*.46;cy(r,r*1.05,.7,dkg,x,y+hc-.05,z,root,14);cy(r*.8,r*.8,.06,blk0,x,y+hc+.63,z,root,14)});bx(L-1,.12,.14,dkg,(c.x0+c.x1)/2,y+hc-.02,0)});return c};
const WL=6.2,DY=13,H={draft:WL,xs:y=>-76+Math.max(0,WL+1-y)*1.15,xb:y=>y>WL?69.6+(y-WL)*.66:69.6-(WL-y)*.5,yd:s=>DY+(s>.62?2.8*Math.pow((s-.62)/.38,1.7):0),
 bw:s=>9.55*(s<.36?lerp(.6,1,Math.sin(s/.36*PI/2)):s<.56?1:1-Math.pow((s-.56)/.44,2.05)),bd:s=>9.7*(s<.2?lerp(.84,1,Math.sin(s/.2*PI/2)):s<.62?1:1-Math.pow((s-.62)/.38,2.6)),yk:s=>s<.2?4.8*Math.pow((.2-s)/.2,1.3):0};
hull({num:'',nx:0,ny:9,nh:1,bul:1.05,bs:.9,bulb:[65.6,1.9,2.5],tb:.55,team:[[-75,67]],ports:[[-68,58,2.5,3.6],[-60,54,2.5,5.6]],moor:[[60,61.8],[-73.6,-71.8],[-69,-67.2]],anc:64.5,prop:[-65.5,2.5,3.6,2,-48],bk:[-26,26,1.6,.4],seam:9,st:15,
 bol:[64,57,-71],ck:.9,cap:60.5,brk:57.4,rail:[[51,66.4]],fz:[52,68]});
hullWord('ИРТЫШ',57.5,10.4,1.3,blk0);sternWord('ИРТЫШ',-76.04,9.6,1.1,blk0);
// boarding ports, side doors and discharge streaks in the plating
SD.forEach(s=>fuse(()=>{[[-20,3],[14,3.2],[33,2.4]].forEach(([x,w])=>{patch(x-.12,x+w+.12,8.5,11.1,seam,s,.1);patch(x,x+w,8.62,10.98,trim,s,.16)});range(-52,40,11.5,x=>patch(x,x+.5,7.3,7.7,dkg,s,.12))}));
// windows with frames along a wall
const wins=F((b,f,u0,u1,st,y,w=.85,h=.95)=>range(u0,u1,st,u=>{hang(b,f,u,y-.08,w+.16,h+.16,trim,.12);hang(b,f,u,y,w,h,gl,.17)}));
// ---- five terraces: hull house, promenade, boat deck, officers' deck, wheelhouse
const A=flush(-75.2,51,DY-.1,15.9,.05,0,.7,3.2,.06);lay(A);redge(A,-49,46,3);
const Bk=blk(-37,46.6,7.5,15.85,18.7,sup,.1,.5,.05,[2.6,.8]),C=blk(-33,44,8.9,18.65,21.45,sup,.1,.5,.05,[2.8,.8]),D=blk(16,42.2,7.2,21.4,24.1,sup,.2,.5,.05,[2.2,.8]),E=blk(-31,8,6,21.4,24,sup,.2,.3,.05,1);
[Bk,C,D,E].forEach(b=>roof(b,deck,.1,.25));
['S','P'].forEach(f=>{const s=f=='S'?1:-1;
 wins(A,f,-34,46,2.05,14.35);wins(Bk,f,-35,43,2.05,17);wins(C,f,-31,40,2.05,19.7);wins(D,f,18,39,1.9,22.4);wins(E,f,-29,-19,2,22.4);wins(E,f,-3,6.5,2,22.4);
 [-24.5,1.2,21.7,40.5].forEach(x=>door(Bk,f,x+.06,15.97));[-27.4,9.7,34.2].forEach(x=>door(C,f,x-.5,18.8));[24.6].forEach(x=>door(D,f,x,21.55));louv(E,f,-14,21.9,3,1.6);louv(E,f,-9.6,21.9,3,1.6);
 // promenade posts and mooring-deck openings under the pad
 fuse(()=>range(-35.5,40.4,4.2,x=>bar([x,15.8,s*8.75],[x,18.7,s*8.7],.09,sup,root,6)));
 fuse(()=>{for(let x=-73;x<-53;x+=5.2){const z=X=>s*(zAt(X,DY));hang(A,f,x+1.9,13.75,3.7,1.55,dkg,.14);hang(A,f,x+1.9,14.35,3.7,.07,wire,.24);hang(A,f,x+1.9,14.75,3.7,.07,wire,.24)}});
 wins(A,f,-50,-39,2.3,14.35);
});
redge(C,-32.6,40.5,3);redge(D,17,39.6,2.6);redge(E,-30.4,7.4,2.6);
[[A,-5,5],[Bk,-4.6,4.6],[C,-5.6,5.6]].forEach(([b,u,v],i)=>{wins(b,'F',u,v,2.05,b.y0+(i?1.15:1.45));wins(b,'A',-4,4,2.6,b.y0+1.2)});
[[Bk,15.9],[C,18.7]].forEach(([b,y])=>SD.forEach(s=>{const q=wallAt(b,1,s,y+1.6);[-.9,.9].forEach(z=>bx(.18,.95,.85,gl,0,-.45,z,q))}));
rail([[50,15.95,-4],[50,15.95,4]],1,wire,1.6,.045);[[43.4,21.5,5.4],[46,18.75,4.2]].forEach(([x,y,z])=>rail([[x,y,-z],[x,y,z]],1,wire,1.6,.045));
// ---- wheelhouse, wings and roof
const W=blk(28,41,6.1,24.05,27,sup,.3,.7,.1,[1.9,.6]);roof(W,deck,.12,-.25);
strip(W,'F',-4.1,4.1,8,25.35,1.05,trim);cornerGlass(W,25.35,1.05);['S','P'].forEach(f=>{const s=f=='S'?1:-1;strip(W,f,32.6,38.4,6,25.35,1.05,trim);door(W,f,30.4,24.15);
 fuse(()=>{bx(4,.2,3.9,trim,36.6,24,s*7.9);bx(4,1.05,.14,sup,36.6,24.15,s*9.75);for(const x of[34.65,38.55])bx(.14,1.05,3.6,sup,x,24.15,s*8);bx(4.1,.1,.24,trim,36.6,25.18,s*9.75);for(const x of[35.2,38])bar([x,24,s*9.5],[x,21.7,s*8.75],.12,sup,root,6)});light(37.6,24.2,s*9,s);
 bx(3.2,.12,1.1,tm,31.4,27.1,s*3.4);whip(29,27.1,s*5,7,-1,s*1.6);vent(33.4,27.1,s*4.6,.9)});
box2(29.8,27.1,0,2,1.1,3);
// main mast: tripod tower with two platforms and yards
{const x=34;fuse(()=>{frustum([[x-1.2,-1.1],[x+1,-1.1],[x+1,1.1],[x-1.2,1.1]],[[x-.6,-.5],[x+.45,-.5],[x+.45,.5],[x-.6,.5]],27.05,36.4,sup);bx(3,.16,3,trim,x+.5,31,0);bx(2.4,.16,2.4,trim,x+.2,34.6,0);bx(1.6,.14,1.6,trim,x,36.3,0);bar([x,36.3,0],[x,42.4,0],.11,trim,root,7);SD.forEach(s=>bar([x-1,27,s*2.6],[x-.3,33.6,s*.5],.13,sup,root,6))});
 bars(x+1.2,31.15,0,3.8,.5);bars(x+.8,34.75,0,2.6,1.2);yard(x,38.6,3.4,.5);yard(x,35.8,2.8,.4);ball(.3,dome,x,42.4,0);rail([[x+1.9,31.15,-1.4],[x+1.9,31.15,1.4]],.9,wire,1.2,.035);ladder(x-1.25,27.2,36,0,0)}
// ---- funnel on its casing: broad, raked, slim team band, black cap
const FN=blk(-17.6,-6.2,3.1,23.95,32.6,sup,1,2.1,.35,1.6);
{const Z=y=>FN.Z(y)+.05,band=(y0,y1,m,o)=>{const q=(y,d)=>{const x0=FN.A(y)-d,x1=FN.F(y)+d,w=FN.Z(y)+d,n=1.6;return[[x0,-w+n],[x0+n*.85,-w],[x1-n*.85,-w],[x1,-w+n],[x1,w-n],[x1-n*.85,w],[x0+n*.85,w],[x0,w-n]]};frustum(q(y0,o),q(y1,o),y0,y1,m)};
 band(29.5,30.15,tm,.07);band(30.6,32.62,blk0,.06);
 fuse(()=>{SD.forEach(s=>{for(let i=0;i<8;i++)bx(4.2,.12,.3,dkg,-12.4,25.1+i*.36,s*(FN.Z(25.1+i*.36)))})})}
funnel(FN,1.4,3,.62,.5);ladder(-17,24,32.4,0,0);
// after mast and house-top gear
{const x=-26;fuse(()=>{bar([x,24,0],[x,35.6,0],.24,sup,root,8);SD.forEach(s=>bar([x+3,24,s*2],[x+.1,32,s*.1],.13,sup,root,6));bx(1.8,.14,2.2,trim,x+.3,31.6,0)});yard(x,33.6,3,.4);bars(x+.7,31.7,0,2.2,.3)}
SD.forEach(s=>{radome(-28.6,24.05,s*3.6,1.15,.7);radome(24.6,24.15,s*4.4,1.3,.8);box2(-22,24.05,s*3.8,2.2,1.3,1.8);vent(-3,24.05,s*4,1.6);vent(1,24.05,s*4,1.6);box2(5,24.05,s*3.4,2,1.2,1.8);raft(20,24.13,s*6,white);raft(18.4,24.13,s*6,white)});
clutter(-30,14,-7.4,7.4,21.5,16,[[-27,0,6.8],[-19,0,6.8],[-11,0,6.8],[-3,0,6.8],[4,0,6.8],[11,0,2]]);clutter(9.6,15,-6,6,21.5,7);clutter(17,27,-5,5,24.15,9,[[24.6,4.4,1.6],[24.6,-4.4,1.6]]);
fuse(()=>{bx(3.4,.5,2.6,trim,22.4,24.05,0);bx(3.1,.14,2.3,gl,22.4,24.5,0);[22.4,2.4].forEach(x=>{[-1,0,1].forEach(i=>bx(.12,.12,2.4,trim,x+i*.8,24.57,0));bx(3.2,.12,.14,trim,x,24.57,0)});bx(3.4,.5,2.6,trim,2.4,24,0);bx(3.1,.14,2.3,gl,2.4,24.45,0)});
// ---- lifeboats: five a side, slung from gravity davits above the boat deck
const lboat=(x,y,s,k,tender)=>{const g=N(group(x,y,s*9.35),'lifeboat');fuse(()=>{loft([[-4.5*k,.45,1,.35],[-4*k,0,1.1,1],[-1.5*k,-.25,1.1,1.4],[2*k,-.25,1.1,1.4],[3.8*k,.15,1.15,.9],[4.7*k,.75,1.25,.15]],white,g,.3);
  if(tender){loft([[-3.2*k,1,1.35,1],[-2.6*k,1,2.1,1.05],[2*k,1,2.1,1.05],[3*k,1,1.45,.8]],white,g,.2);SD.forEach(d=>bx(4.2*k,.5,.08,gl,-.3*k,1.42,d*1.04,g));bx(1.4,.2,1.4,boatM,-.8,2.05,0,g)}
  else{loft([[-4.2*k,.95,1.25,.7],[-3.2*k,.95,1.85,1.15],[2.2*k,.95,1.85,1.15],[3.9*k,1,1.3,.55]],boatM,g,.35);bx(1.1,.55,1,boatM,-2.2*k,1.75,0,g);for(let i=0;i<5;i++)bx(.5,.24,2.34,gl,(-2.4+i*1.1)*k,1.28,0,g)}
  bx(8.4*k,.12,2.9,trim,0,.86,0,g);
  [-3*k,2.7*k].forEach(u=>{bar([u,-2.2,-s*1.6],[u,-.75,-s*.6],.17,sup,g,6);bar([u,-2.2,-s*1.6],[u,2.2,-s*1.6],.17,sup,g,6);bar([u,2.2,-s*1.6],[u,3,-s*.9],.17,sup,g,6);bar([u,3,-s*.9],[u,2.9,s*.1],.15,sup,g,6);bar([u,2.95,0],[u,1.2,0],.05,dkg,g);bx(.36,.4,.36,dkg,u,2.4,0,g);bx(.6,.12,1.2,trim,u,-2.3,-s*1.5,g)})},g)};
SD.forEach(s=>{[-26,-14.6,-3.2,8.2].forEach((x,i)=>lboat(x,20.95,s,1,0));lboat(20.4,20.95,s,1.12,1)});
// ---- hangar and helicopter pad
const HG=blk(-49.6,-37.2,6.4,15.85,22.3,sup,.3,.1,.1,.5);roof(HG,deck,.1,.25);redge(HG,-49,-38,2.6);
hang(HG,'A',0,16,8.6,5.2,trim,.16);fuse(()=>{for(let i=0;i<11;i++)hang(HG,'A',0,16.05+i*.46,8.2,.38,can,.26)});[-5.3,5.3].forEach(z=>hang(HG,'A',z,16,1,2,trim,.16));fuse(()=>SD.forEach(s=>hang(HG,'A',s*3,21.5,.5,.3,mats.lamp,.35)));
['S','P'].forEach(f=>{wins(HG,f,-47.6,-40,2.5,19.9);door(HG,f,-43.6,15.98);louv(HG,f,-40.4,16.8,2,1.4)});
fuse(()=>{bx(3,2,3.4,sup,-46.6,22.35,-2.4);bx(.12,.8,2.6,gl,-48.14,23.1,-2.4);bx(3.2,.14,3.6,trim,-46.6,24.33,-2.4)});vent(-40.4,22.4,2,1.2);box2(-42.4,22.4,3.6,2,1,1.4);hatch(-41,22.4,-1.4,1.2);
const FY=fdeck(-75,-50.6,-63.4,6.6,15.95,1.1);ka27(-62.6,FY,0,0);
ladder(-49.95,16,22.2,5.95,0);SD.forEach(s=>{buoy(-50.4,FY-.1,s*7.4,s);stair(-36.6+.2,15.95,-33.4,18.7,s*8.2)});
// bright deck bands seen from above
bx(3.6,.1,.9,tm,-44,22.38,-5);bx(3.6,.1,.9,tm,-44,22.38,5);
// ---- foredeck: stores hatch, twin cranes, vents
const crane=(x,y,z,ry)=>{const g=N(group(x,y,z),'crane');g.rotation.y=ry;fuse(()=>{cy(.62,.78,2.7,sup,0,-.1,0,g,14);cy(.9,.9,.3,trim,0,2.5,0,g,14);bx(1.7,1.5,1.5,sup,-.2,2.75,0,g);bx(.12,.8,1,gl,.68,3.2,0,g);
 SD.forEach(s=>{bar([.4,3.2,s*.5],[9.4,4.6,s*.22],.14,sup,g,6);for(let i=0;i<6;i++)bar([.4+i*1.5,3.2+i*.233,s*(.5-i*.047)],[1.9+i*1.5,3.43+i*.233,-s*(.45-i*.047)],.06,sup,g,4);bar([-.6,4.2,s*.4],[-.3,5.6,s*.2],.1,sup,g,5);bar([-.3,5.6,s*.2],[9.3,4.75,s*.2],.04,dkg,g)});bar([9.4,4.6,0],[9.4,2.9,0],.04,dkg,g);bx(.4,.5,.3,boatM,9.4,2.5,0,g)},g)};
{const h=dk(54.3);fuse(()=>{bx(4.4,.9,5,trim,54.2,h-.15,0);bx(4.1,.14,4.7,lid,54.2,h+.74,0);[-1,0,1].forEach(i=>bx(.1,.12,4.7,dkg,54.2+i*1.3,h+.86,0))});crane(54,dk(54),4.6,.32);crane(54,dk(54),-4.6,-.32)}
SD.forEach(s=>{vent(58.8,dk(58.8),s*3.2,1.3);vent(65.5,dk(65.5),s*1.6,1);locker(62.8,dk(62.8),s*3.2,1.6);hatch(59,dk(59),s*1.2,1);reel(66.2,dk(66.2),s*2.6)});
fuse(()=>{const x=68.6,y=dk(x);cy(.2,.3,6,sup,x,y-.05,0,root,10);bx(.7,.12,1.4,trim,x,y+4.4,0);[-.5,.5].forEach(z=>bx(.36,.3,.3,mats.lamp,x,y+4.5,z))});
}});
