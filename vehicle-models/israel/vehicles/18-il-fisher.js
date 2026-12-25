// Jaffa fishing boat, a small Mediterranean trawler. 1 unit = 1 m: 18 m long, 5.6 m beam, 1.9 m draft.
// Wooden hull in white with a turquoise sheer strake and bulwark, sharply raised bow, white wheelhouse aft of the middle, foremast with a cargo boom, net drum and a low gallows at the stern, green nets.
registerVehicle({ id:'il-fisher', nation:'Israel', name:'Jaffa fishing boat', role:'Small trawler that hauls in fish with a net', naval:true, draft:1.9,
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
const rail=F((P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;{const X=lerp(a[0],b[0],t),Y=lerp(a[1],b[1],t),Z=lerp(a[2],b[2],t);bar([X,Y,Z],[X,Y+h,Z],r,m,root,3)}}}});
// superstructure block with sloped walls, and things hung on its walls
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const[n,r]=Array.isArray(ch)?ch:[ch,ch],o=(e,f,g)=>n?[[e,-g+r],[e+r*.85,-g],[f-n*.85,-g],[f,-g+n],[f,g-n],[f-n*.85,g],[e+r*.85,g],[e,g-r]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch:n,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.3)=>{if(w>=.8&&h>.5)(b.used=b.used||[]).push([f,u-w/2,u+w/2,y,y+h]);const c=y+h/2,k=b.y1-b.y0,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c,u),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else o.rotation.x=(f=='S'?-1:1)*Math.atan(b.c/k);return o};
// painted lettering from straight strokes on a 4 x 6 grid; P maps (along, up) to a point on the plating
const AB={A:'0014 1416 1636 3644 4440 0343',B:'0006 0636 3645 4544 4433 3303 3342 4241 4130 3000',D:'0006 0626 2644 4442 4220 2000',E:'0006 0040 0646 0333',G:'4646 4606 0600 0040 4043 4323',I:'2026',J:'4641 4130 3010 1001',L:'0600 0040',M:'0006 0623 2346 4640',N:'0006 0640 4046',O:'0006 0646 4640 4000',R:'0006 0636 3645 4544 4433 3303 2340',S:'4606 0603 0343 4340 4000',T:'2026 0646',U:'0600 0040 4046',V:'0620 2046','-':'1333','0':'0006 0646 4640 4000','1':'3036 1536','2':'0646 4643 4303 0300 0040','4':'0603 0343 4640','7':'0646 4620',v:'2636 3630',p:'0646 4640 4000 0603 0323',y:'2646 4643'};
const word=(str,h,m,P)=>{const o=[],u=h/6,t=h*.085;[...str].forEach((c,i)=>{(AB[c]||'').split(' ').forEach(s=>s&&line(i,[+s[0],+s[1],+s[2],+s[3]]))});
 function line(i,[a,b,c,d]){a+=i*5.6;c+=i*5.6;let x0=a*u,y0=b*u,x1=c*u,y1=d*u;const L=Math.hypot(x1-x0,y1-y0),ex=(x1-x0)/L*t,ey=(y1-y0)/L*t;x0-=ex;y0-=ey;x1+=ex;y1+=ey;const n=Math.ceil(L/u/1.5),f=(k,e)=>P(lerp(x0,x1,k/n)+e*ey,lerp(y0,y1,k/n)-e*ex);for(let k=0;k<n;k++)quad(o,f(k,1),f(k+1,1),f(k+1,-1),f(k,-1))}
 return mesh(o,m)};
const wlen=(s,h)=>(s.length*5.6-1.6)*h/6;
const hullWord=(s,x,y,h,m,out=.09)=>SD.forEach(sd=>{const w=wlen(s,h);word(s,h,m,(u,v)=>{const X=x+sd*(u-w/2);return[X,y+v,sd*(zAt(X,y+v)+out)]})});
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
const rust=M(0x6b4630,{transparent:true,opacity:.22,depthWrite:false}),grime=M(0x2e3230,{transparent:true,opacity:.22,depthWrite:false});
const streaks=F((x0,x1,st,top,lo,o)=>SD.forEach(sd=>range(x0,x1,st,x=>{x+=R()*st*.7;const y=dk(x)-top-R()*.8,L=(y-lo)*(.25+R()*.6);patch(x,x+.1+R()*.22,y-L,y,R()<.6?rust:grime,sd,o)})));
// white planking, turquoise trim, dull red bottom, varnished rail, green nets
const hullM=paint(0xe2e4de),teal=paint(0x2f7f80),teal2=paint(0x276668),sup=paint(0xe4e4da),deck=paint(0x7b6a50),low=paint(0x6e2f26),trim=paint(0xb3b3a8),dkg=paint(0x3f4446),bulM=paint(0xcfcdbf,{side:T.DoubleSide}),wood=paint(0x6d4a2c),orange=paint(0xb85c28),
 white=M(0xe2e0d4),blk0=M(0x1a1c1d),wire=M(0xb4b6ae),seam=M(0x9c9a8c),seamD=M(0x4c3d2a),gl=mats.glass,dome=M(0xd3d4cf,{flatShading:false}),steel=mats.steel,rustM=paint(0x6f4329),netG=M(0x35624c,{flatShading:false}),netD=M(0x27493a,{flatShading:false}),rope=M(0x3d6a58),ropeY=M(0xb99a56),fishA=M(0x9fadb3),fishB=M(0x74858e),yel=paint(0xb3923a),float=M(0xd9d4c2,{flatShading:false}),buoyO=M(0xb95a24,{flatShading:false}),canvas=paint(0xb5a37e);
let sd1=77;const R1=()=>(sd1=sd1*48271%2147483647)/2147483647;
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.x1:b.x0)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const Zc=(r,l,m,x,y,z,p=root,n=12)=>{const o=cy(r,r,l,m,x,0,z,p,n);o.rotation.x=PI/2;o.position.y=y;return o};
const tor=(r,t,m,x,y,z,p=root,n=14,k=5)=>add(memo('t'+[r,t,n,k],()=>new T.TorusGeometry(r,t,k,n)),m,x,y,z,p);
// ---- hull: round-bilged wooden hull with a strong sheer
const WL=1.9,DY=2.7,H={draft:WL,xs:y=>-8.75+Math.max(0,WL+.3-y)*.7,xb:y=>y>WL?8.0+(y-WL)*.36:8.0-(WL-y)*.5,yd:s=>DY+.34*Math.pow(clamp((.36-s)/.36),2)+1.42*Math.pow(clamp((s-.36)/.64),2.1),
 bw:s=>2.55*(s<.36?lerp(.52,1,Math.sin(s/.36*PI/2)):s<.46?1:1-Math.pow((s-.46)/.54,2.0)),bd:s=>2.8*(s<.22?lerp(.70,1,Math.sqrt(1-Math.pow(1-s/.22,2))):s<.52?1:1-Math.pow((s-.52)/.48,2.5)),yk:s=>s<.3?1.15*Math.pow((.3-s)/.3,1.3):0};
const BH=s=>H.yd(s)+lerp(.62,.78,clamp((s-.5)/.4)),bot=()=>WL-.10,lt=()=>WL+.13;
skin(H.yk,bot,low,8,0,1,60,1.8);skin(bot,lt,teal2,1,0,1,60);skin(lt,s=>H.yd(s)-.26,hullM,5,0,1,60);skin(s=>H.yd(s)-.26,H.yd,teal,1,0,1,60);deckCap(deck,60);skin(H.yd,s=>BH(s),hullM,1,.002,1,60);
{const o=[],SV=samp(.004,.985,54),P=(s,k)=>{const y=k?BH(s)-.02:H.yd(s)-.02,q=hp(s,H.yd(s));return[q[0]+(k?.1*s:0),y,Math.max(.02,half(s,y)-.07)]};for(let i=0;i<SV.length-1;i++)[1,-1].forEach(d=>{const f=a=>[a[0],a[1],a[2]*d],a=f(P(SV[i],0)),b=f(P(SV[i+1],0)),c=f(P(SV[i+1],1)),e=f(P(SV[i],1));quad(o,a,b,c,e)});mesh(o,bulM)}
const top=x=>BH(clamp(sOf(x,dk(x)+.5))),in1=(x,d)=>zAt(x,dk(x))-d;
{const y=x=>dk(x);const w=half(0,H.yd(0));fuse(()=>{bx(.09,.66,w*2-.1,hullM,-8.72,H.yd(0),0);bx(.05,.6,w*2-.2,bulM,-8.65,H.yd(0),0);bx(.17,.08,w*2+.08,wood,-8.73,H.yd(0)+.62,0)});bx(.07,.12,w*1.5,tm,-8.78,H.yd(0)+.3,0)}
SD.forEach(s=>{
 fuse(()=>{const P=[];range(-8.7,8.85,.6,x=>P.push([x,top(x)+.02,s*Math.max(.04,zAt(x,top(x))-.03)]));for(let i=0;i<P.length-1;i++)bar(P[i],P[i+1],.075,wood,root,6)});
 // rubbing strakes, plank lines, slim team line
 patch(-8.65,8.4,x=>dk(x)-.34,x=>dk(x)-.24,wood,s,.07,26);patch(-8.6,1.6,x=>lerp(WL+.13,dk(x)-.3,.36),x=>lerp(WL+.13,dk(x)-.3,.36)+.09,wood,s,.06,22);patch(-8.65,8.6,x=>dk(x)+.16,x=>dk(x)+.27,tm,s,.025,26);
 fuse(()=>{[.18,.55,.72,.88].forEach(t=>patch(-8.6,7.6,x=>lerp(WL+.13,dk(x)-.3,t),x=>lerp(WL+.13,dk(x)-.3,t)+.016,seam,s,.022,20))});
 fuse(()=>{range(-8.1,8.2,.74,x=>{const y=dk(x);bx(.07,.56,.13,bulM,x,y-.02,s*(zAt(x,y)-.13))});[-7.4,-5.6,-3.6,-1.4,.8,3].forEach(x=>{const y=dk(x);patch(x,x+.42,y+.03,y+.12,blk0,s,.02)})});
 fuse(()=>{for(let i=0;i<4;i++)[-7.9,6.6].forEach(x=>patch(x,x+.14,WL+.2+i*.17,WL+.25+i*.17,blk0,s,.02))});
 // anchor on the bow, tyre fenders, floats
 fuse(()=>{const x=7.15,y=3.15,z=s*zAt(x,y);bx(.08,.62,.08,steel,x,y,z+s*.08);bx(.5,.1,.12,steel,x,y-.02,z+s*.07);SD.forEach(k=>bx(.09,.24,.1,steel,x+k*.21,y,z+s*.08));Zc(.09,.1,steel,x,y+.72,z+s*.02,root,10)});
 fuse(()=>[-6.7,-3.1,.6,3.9].forEach(x=>{const y=dk(x)-.42,z=s*(zAt(x,y)+.13);tor(.27,.095,mats.rubber,x,y,z,root,16,7);bar([x,y+.27,z],[x,top(x),s*(zAt(x,top(x))+.02)],.016,ropeY,root,4)}));
 fuse(()=>[[-5.2,buoyO],[-4.8,float],[-4.4,yel],[1.9,buoyO]].forEach(([x,m])=>{const y=top(x)-.22,z=s*(zAt(x,y)+.16);ball(.15,m,x,y,z);bar([x,y+.14,z],[x,top(x)+.02,s*zAt(x,top(x))],.012,ropeY,root,4)}));
});
streaks(-8,7,1.1,.4,WL+.2,.03);
// name in Hebrew on both bows and the stern, number below it (glyphs listed left to right as they appear)
hullWord('vpy',5.5,2.5,.6,teal2,.05);hullWord('417',2.95,2.33,.42,blk0,.05);word('vpy',.3,teal2,(u,v)=>[-8.8,2.45+v,u-.4]);
// plank seams on deck, coaming along the sides
fuse(()=>range(-2.5,2.5,.26,z=>{const o=[];range(-8.5,7.4,2.6,x=>{if(Math.abs(z)<in1(x,.1))o.push(x)});for(let i=0;i<o.length-1;i++)bar([o[i],dk(o[i])+.008,z],[o[i+1],dk(o[i+1])+.008,z],.011,seamD,root,4)}));
// ---- shaft, propeller, rudder, keel
bar([-7.2,.8,0],[-5,.95,0],.09,steel);{const g=N(group(-7.3,.8,0),'propeller');fuse(()=>{tube(.13,.09,.36,mats.brass,-.22,0,0,g);for(let i=0;i<4;i++){const q=group(0,0,0,g);q.rotation.x=i*PI/2;bx(.05,.5,.3,mats.brass,-.04,.06,0,q).rotation.y=.6}},g)}bx(.6,1.55,.1,low,-7.95,.25,0);bx(12,.26,.16,low,.2,-.02,0);
// ---- house aft of the middle: low cabin with a raised wheelhouse over its front half
const DH=dk(-1)-.03,A=blk(-3.7,1.35,1.5,DH,DH+1.65,sup,.04,.12,.05,[.5,.1]);roof(A,sup,.06,-.12);
const WY=DH+1.63,W=blk(-1.5,1.35,1.38,WY,WY+1.98,sup,.06,-.24,-.02,[.42,.06]);roof(W,sup,.1,-.22);
const pane=F((b,f,u,y,w,h)=>{hang(b,f,u,y-.05,w+.1,h+.1,wood,.04);hang(b,f,u,y,w,h,gl,.07)});
[-.72,0,.72].forEach(z=>pane(W,'F',z,WY+.85,.56,.74));SD.forEach(s=>{const q=wallAt(W,1,s,WY+1.22);bx(.06,.84,.44,wood,0,-.42,0,q);bx(.09,.74,.34,gl,0,-.37,0,q)});
{const y0=WY+.42,y1=WY+.6,q=y=>{const x0=W.A(y)-.02,x1=W.F(y)+.02,w=W.Z(y)+.02,n=.42,r=.08;return[[x0,-w+r],[x0+r*.85,-w],[x1-n*.85,-w],[x1,-w+n],[x1,w-n],[x1-n*.85,w],[x0+r*.85,w],[x0,w-r]]};frustum(q(y0),q(y1),y0,y1,teal)}
{const y0=DH+.02,y1=DH+.2,q=y=>{const x0=A.A(y)-.02,x1=A.F(y)+.02,w=A.Z(y)+.02,n=.5,r=.1;return[[x0,-w+r],[x0+r*.85,-w],[x1-n*.85,-w],[x1,-w+n],[x1,w-n],[x1-n*.85,w],[x0+r*.85,w],[x0,w-r]]};frustum(q(y0),q(y1),y0,y1,teal)}
['S','P'].forEach((f,k)=>{const s=k?-1:1;pane(W,f,.5,WY+.85,.52,.74);pane(W,f,-.95,WY+.95,.42,.55);fuse(()=>{hang(W,f,-.28,WY+.04,.62,1.72,wood,.04);hang(W,f,-.28,WY+.1,.52,1.6,teal,.07);hang(W,f,-.28,WY+1.0,.32,.5,gl,.1);hang(W,f,-.09,WY+.8,.05,.12,steel,.13)});
 fuse(()=>{[-3.0,-2.1,-1.2,.3].forEach(x=>{const y=DH+1.02,z=s*(A.Z(y)+.02);Zc(.17,.06,wood,x,y,z,root,14);Zc(.125,.09,gl,x,y,z,root,14)})});
 {const x=-1.25+.05,y=WY+.42,o=tor(.24,.066,buoyO,x-.72,DH+1.25,s*(A.Z(y)+.1));for(let i=0;i<4;i++){const a=i*PI/2+.78;bx(.11,.11,.14,white,x-.72+Math.cos(a)*.24,DH+1.25+Math.sin(a)*.24-.055,s*(A.Z(y)+.1))}}
 fuse(()=>{bx(.42,.28,.05,blk0,.95,WY+2.1,s*1.42);bx(.22,.15,.13,s>0?M(0x2b7a4a):mats.red,.95,WY+2.12,s*1.51);bar([-1.3,WY+.72,s*(W.Z(WY)+.08)],[.8,WY+.72,s*(W.Z(WY)+.08)],.016,wire,root,5)});
 rail([[-1.55,WY+.06,s*1.5],[-3.72,WY+.06,s*1.5],[-3.72,WY+.06,0]],.62,wire,.7,.02)});
[-.55,.55].forEach(z=>pane(A,'F',z,DH+.85,.42,.42));
fuse(()=>{const f='A';hang(A,f,.55,DH+.06,.68,1.5,wood,.04);hang(A,f,.55,DH+.11,.58,1.4,teal,.07);hang(A,f,.55,DH+.95,.3,.3,gl,.1);for(const d of[-.17,.17])bar([-3.8,DH,-.65+d],[-3.8,WY+.7,-.65+d],.02,wire);for(let i=0;i<7;i++)bar([-3.8,DH+.2+i*.26,-.82],[-3.8,DH+.2+i*.26,-.48],.014,wire);hang(W,f,-.6,WY+1,.5,.55,wood,.04);hang(W,f,-.6,WY+1.05,.4,.45,gl,.07);hang(W,f,.6,WY+1,.5,.55,wood,.04);hang(W,f,.6,WY+1.05,.4,.45,gl,.07)});
// roof: team panel, radar post, search lamp, horn, aerials
{const y=WY+2.08;bx(1.0,.04,1.2,tm,-.1,y,-.45);fuse(()=>{bar([-1.1,y,0],[-1.1,y+1.9,0],.055,sup,root,8);SD.forEach(s=>{bar([-.6,y,s*.4],[-1.1,y+1.3,0],.025,sup);bar([-1.1,y+1.45,0],[-1.1,y+1.45,s*.6],.022,sup);bar([-1.1,y+1.45,s*.58],[-1.1,y+2.4,s*.58],.012,dkg);bx(.12,.14,.12,mats.lamp,-1.1,y+1.28,s*.36)});bx(.36,.05,.36,trim,-.95,y+.95,0);cy(.06,.06,.14,mats.lamp,-1.1,y+1.88,0,root,8);cy(.1,.12,.22,trim,.85,y,.55,root,8);tube(.13,.1,.2,trim,.76,y+.32,.55);tube(.11,.11,.02,mats.lamp,.96,y+.32,.55);tube(.07,.02,.3,mats.brass,.8,y+.12,0);cy(.15,.17,.14,trim,.2,y,.85,root,12);ball(.2,dome,.2,y+.28,.85)});
 const g=N(group(-.95,y+1.16,0),'radar');fuse(()=>{cy(.11,.13,.16,trim,0,-.16,0,g,12);bx(.11,.11,1.3,white,0,0,0,g);bx(.03,.05,1.1,teal,.07,.03,0,g)},g);g.rotation.y=.4}
// small dinghy upside down on the cabin roof, raft canister, exhaust pipe
{const g=group(-2.7,WY+.1,-.55);fuse(()=>{loft([[-.95,0,.3,.5],[-.5,0,.42,.58],[.4,0,.42,.52],[.95,0,.26,.08]],teal,g,.35);bar([-.95,.42,0],[.85,.4,0],.03,wood,g,5);for(const x of[-.55,.35])bx(.05,.05,1.25,wood,x,-.04,0,g)},g)}
fuse(()=>{tube(.2,.2,.85,white,-3.1,WY+.34,.85,root,14);[-2.9,-2.45].forEach(x=>{tube(.212,.212,.04,dkg,x-.02,WY+.34,.85,root,14);bx(.06,.2,.44,steel,x,WY+.05,.85)});cy(.1,.12,1.35,dkg,-1.85,WY+.03,.3,root,12);cy(.115,.115,.1,blk0,-1.85,WY+1.36,.3,root,12);bx(.42,.5,.42,sup,-1.85,WY+.03,.3)});
// ---- foredeck: fish hatch, trawl winch, foremast with a boom, windlass
fuse(()=>{const x=4.35,y=dk(x);bx(1.3,.34,1.4,sup,x,y-.06,0);bx(1.4,.08,1.5,teal,x,y+.27,0);[-.35,0,.35].forEach(d=>bx(.05,.04,1.5,wood,x+d,y+.35,0));SD.forEach(s=>bx(.2,.05,.07,steel,x,y+.36,s*.5))});
{const g=N(group(2.2,dk(2.2)+.5,0),'winch');fuse(()=>{SD.forEach(q=>{Zc(.3,.62,steel,0,0,q*.55,g,16);for(let i=0;i<6;i++)tor(.31,.03,i%3?steel:rustM,0,0,q*.55-.25+i*.1,g,14,4);SD.forEach(k=>{Zc(.43,.05,teal,0,0,q*.55+k*.33,g,18)});Zc(.16,.3,steel,0,0,q*1.05,g,12)});bx(.42,.46,.2,teal,0,-.28,0,g);SD.forEach(s=>bx(.5,.62,.07,teal,0,-.52,s*.93,g));bx(.8,.08,2.1,dkg,0,-.52,0,g)},g)}
const MX=3.25,MY=dk(MX);fuse(()=>{bar([MX,MY-.05,0],[MX,9.3,0],.1,cream0(),root,10);bx(.5,.12,.5,dkg,MX,MY,0);SD.forEach(s=>{bar([MX,8.8,0],[MX-.5,top(MX-.5),s*(zAt(MX-.5,3.2)-.03)],.017,blk0,root,4);bar([MX,7.6,0],[MX,7.6,s*.75],.035,wood,root,6);bx(.16,.14,.18,mats.lamp,MX+.02,7.4,s*.62)});bar([MX,9.1,0],[8.75,top(8.7)+.05,0],.017,blk0,root,4);bar([MX,9.1,0],[-1.1,WY+3.9,0],.017,blk0,root,4);cy(.07,.07,.16,mats.lamp,MX,9.28,0,root,8);bx(.22,.2,.2,dkg,MX,8.7,0);
 for(let i=0;i<12;i++)bar([MX-.02,MY+.8+i*.32,-.2],[MX-.02,MY+.8+i*.32,.2],.014,wire,root,4)});
function cream0(){return wood}
{const g=N(group(MX+.12,MY+1.5,0),'boom');g.rotation.y=.32;fuse(()=>{const e=[3.2,2.15,0];bar([0,0,0],e,.065,wood,g,8);bx(.24,.2,.2,steel,0,-.1,0,g);bar(e,[0,4.6,0],.015,blk0,g,4);bar([e[0],e[1]-.05,0],[e[0],e[1]-1.1,0],.015,blk0,g,4);bx(.12,.2,.1,yel,e[0],e[1]-1.28,0,g);Zc(.1,.07,steel,e[0],e[1]-.02,0,g,10)},g)}
fuse(()=>{const x=6.5,y=dk(x);bx(.45,.1,1.0,dkg,x,y-.02,0);Zc(.16,.5,teal,x,y+.3,0,root,14);SD.forEach(s=>{Zc(.22,.04,teal,x,y+.3,s*.27,root,14);Zc(.11,.2,steel,x,y+.3,s*.42,root,12);bx(.26,.36,.06,teal,x,y+.05,s*.33)});for(let i=0;i<8;i++){const u=x+.28+i*.13;bx(.11,.04,i%2?.08:.04,dkg,u,dk(u)+.01,.12)}const u=7.75;cy(.09,.1,.55,wood,u,dk(u)-.03,0,root,8);bx(.08,.07,.5,wood,u,dk(u)+.36,0)});
SD.forEach(s=>{fuse(()=>{for(const x of[7.0,-7.9]){const y=dk(x),z=s*(x>0?.72:1.5);bx(.42,.05,.18,dkg,x,y,z);for(const d of[-.12,.12]){cy(.05,.06,.26,steel,x+d,y+.02,z,root,8);cy(.075,.075,.03,steel,x+d,y+.27,z,root,8)}}});const P=[];range(5.6,8.75,.62,x=>P.push([x,top(x),s*Math.max(.04,zAt(x,top(x))-.04)]));rail(P,.42,wire,.62,.018)});
fuse(()=>{for(let i=0;i<4;i++)tor(.2-.01*i,.026,ropeY,5.6,dk(5.6)+.04+i*.04,.75).rotation.x=PI/2;for(let i=0;i<3;i++)tor(.17,.022,rope,3.0,dk(3)+.03+i*.035,-1.6).rotation.x=PI/2});
// ---- fish boxes, net drum wound with green trawl, spare net heaped to port
const crate=(x,z,n,m,ry)=>{const y0=dk(x),g=group(x,y0,z);g.rotation.y=ry;fuse(()=>{for(let k=0;k<n;k++){const y=k*.24;bx(.66,.04,.44,m,0,y,0,g);SD.forEach(d=>{bx(.66,.22,.03,m,0,y,d*.21,g);bx(.03,.22,.42,m,d*.315,y,0,g)})}for(let i=0;i<10;i++){const f=add(memo('f',()=>new T.SphereGeometry(1,6,4)),R1()<.6?fishA:fishB,(R1()-.5)*.42,n*.24-.04+R1()*.03,(R1()-.5)*.26,g);f.scale.set(.15,.04,.055);f.rotation.y=R1()*6}},g)};
crate(-4.35,1.75,2,white,.05);crate(-5.1,1.8,1,teal,-.08);crate(-4.4,-1.75,3,white,0);crate(1.7,1.95,2,white,.1);crate(5.35,-.9,1,teal,.2);crate(3.3,1.75,1,white,-.1);
{const y=dk(-6)+.98,w=1.15,g=N(group(-6.05,y,0),'netdrum');fuse(()=>{Zc(.52,w*2-.1,netG,0,0,0,g,18);const k=10;for(let i=0;i<k;i++){const t=tor(.54,.085,i%4==1?ropeY:i%3?netG:netD,0,0,-w+.15+i*(w*2-.3)/(k-1),g,18,5);t.scale.setScalar(1+R1()*.07);t.rotation.y=(R1()-.5)*.1}
 SD.forEach(s=>{Zc(.8,.06,white,0,0,s*w,g,24);for(let i=0;i<6;i++){const q=group(0,0,s*(w+.05),g);q.rotation.z=i*PI/3;bx(.07,.72,.04,teal,0,.03,0,q)}Zc(.17,.1,steel,0,0,s*(w+.06),g,14);const z=s*(w+.22),h=.98;Zc(.08,.34,steel,0,0,s*(w+.14),g,10);frustum([[-.4,z-.07],[.4,z-.07],[.4,z+.07],[-.4,z+.07]],[[-.12,z-.07],[.12,z-.07],[.12,z+.07],[-.12,z+.07]],-h,.15,white,g)});for(let i=0;i<8;i++){const a=R1()*4-.4;ball(.085,i%3?float:yel,Math.cos(a)*.6,Math.sin(a)*.6,-w+.25+i*(w*2-.5)/7,g)}},g)}
{const o=[],P=(i,j)=>{const t=i/8,x=lerp(-6.55,-8.45,t),z=(j/8-.5)*lerp(1.95,1.7,t);return[x,dk(x)+.1+1.05*Math.pow(1-t,2.6)+.07*Math.sin(i*1.7+j*2.1)+.05*Math.sin(j*3.3),z+.05*Math.sin(i*2.3)]};for(let i=0;i<8;i++)for(let j=0;j<8;j++)quad(o,P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j));mesh(o,paint(0x2f5745,{side:T.DoubleSide}));fuse(()=>{for(let j=0;j<=8;j+=2)for(let i=0;i<8;i++){const a=P(i,j),b=P(i+1,j);bar([a[0],a[1]+.02,a[2]],[b[0],b[1]+.02,b[2]],.02,j%4?netG:ropeY,root,4)}[[2,1],[4,6],[6,2],[5,4]].forEach(([i,j],k)=>{const a=P(i,j);ball(.09,k%2?yel:float,a[0],a[1]+.08,a[2])})})}
// ---- stern gallows: two raked posts and a beam, blocks, trawl doors on the quarters, small full net
const GX=-7.75,GY=dk(-7.7)+3.05,g0=N(group(0,0,0),'gantry');fuse(()=>{SD.forEach(s=>{const z=s*1.98,y0=dk(GX);bar([GX,y0-.02,z],[GX-.1,GY,s*1.75],.085,white,g0,10);bar([-6.55,y0,z],[GX-.06,GY-.9,s*1.8],.05,white,g0,8);bx(.4,.06,.36,steel,GX,y0,z,g0);bx(.3,.05,.28,steel,-6.55,y0,z,g0);for(let i=0;i<8;i++)bar([GX+.1,y0+.35+i*.3,z-.1],[GX+.1,y0+.35+i*.3,z+.1],.014,steel,g0,4);
 bar([GX-.1,GY,s*1.35],[GX-.1,GY-.25,s*1.35],.022,steel,g0);Zc(.16,.08,steel,GX-.1,GY-.38,s*1.35,g0,14);bar([GX,GY-.25,s*1.35],[-3.75,DH+1.9,s*1.62],.014,blk0,g0,4);bar([GX-.1,GY-.45,s*1.35],[GX-.35,dk(GX)+1.0,s*2.2],.014,blk0,g0,4);bx(.13,.18,.26,mats.lamp,GX+.1,GY-.02,s*.8,g0)});
 Zc(.1,3.7,white,GX-.1,GY,0,g0,12);bx(.24,.04,1.7,tm,GX-.1,GY+.09,0,g0);bar([GX-.1,GY,0],[GX-.1,GY+.7,0],.025,white,g0,6);cy(.06,.06,.13,mats.lamp,GX-.1,GY+.68,0,g0,10);
 SD.forEach(s=>{const x0=-8.0,q=group(x0,dk(x0)+.42,s*(zAt(x0,dk(x0))+.16),g0);q.rotation.x=s*.05;bx(1.15,.78,.08,rustM,0,-.4,0,q);[-.32,0,.32].forEach(y=>bx(1.2,.06,.13,dkg,0,y-.03,0,q));bx(.05,.8,.13,dkg,.1,-.4,0,q);bx(.3,.05,.16,steel,-.08,.08,s*.05,q)})},root);
{const net=N(group(GX-.1,GY-.1,0),'net'),k0=.52,pf=[[.07,-.1],[.12,-.40],[.30,-.70],[.56,-1.05],[.74,-1.55],[.80,-2.1],[.72,-2.6],[.48,-2.95],[.12,-3.12]].map(q=>[q[0]*k0,q[1]*k0]),NN=10,rad=(k,a)=>pf[k][0]*(1+.05*Math.sin(a*3+k)),pt=(k,a,f=1)=>[f*rad(k,a)*Math.cos(a),pf[k][1],f*rad(k,a)*Math.sin(a)];
 fuse(()=>{bar([0,.1,0],[0,-.1,0],.03,blk0,net);const o=[];for(let k=0;k<8;k++)for(let i=0;i<NN;i++){const a=i/NN*2*PI,b=(i+1)/NN*2*PI;quad(o,pt(k+1,a,.94),pt(k,a,.94),pt(k,b,.94),pt(k+1,b,.94))}mesh(o,fishB,net);
  for(let i=0;i<NN;i++)for(const d of [1,-1])for(let k=0;k<8;k++)bar(pt(k,(i+d*k*.5)/NN*2*PI),pt(k+1,(i+d*(k+1)*.5)/NN*2*PI),.016,netG,net,3);
  for(let i=0;i<44;i++){const t=2+R1()*4.9,k=Math.floor(t),f=t-k,a=i*2.399,r=lerp(pf[k][0],pf[k+1][0],f)*.94,m=add(memo('f',()=>0),i%3?fishA:fishB,r*Math.cos(a),lerp(pf[k][1],pf[k+1][1],f),r*Math.sin(a),net);m.scale.set(.13,.035,.05);m.rotation.order='YXZ';m.rotation.set(PI/2,-a+PI/2,R1()*2.4-1.2)}
  [2,4,6].forEach(k=>{const t=tor(+(pf[k][0]*1.03).toFixed(2),.022,netD,0,pf[k][1],0,net,18,5);t.rotation.x=PI/2})},net)}
}});
