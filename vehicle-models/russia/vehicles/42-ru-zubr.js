// Zubr class (Project 12322) landing hovercraft. 1 unit = 1 m: 57 m long, 25.6 m wide on cushion, 21.9 m to the masthead.
// Black bag-and-finger skirt under a flat pontoon, box superstructure stepped up to the bridge, bow ramp, three ducted propellers aft.
registerVehicle({ id:'ru-zubr', nation:'Russia', name:'Zubr-class Landing Hovercraft', role:'Air-cushion landing craft for armour and marines (Project 12322)', naval:true, draft:.4,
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
const bx=(w,h,d,m,x,y,z,p=root,ry=0)=>{const o=add(memo('b'+[w,h,d].map(v=>v.toFixed(2)),()=>new T.BoxGeometry(w,h,d)),m,x,y+h/2,z,p);o.rotation.y=ry;return o};
const cy=(a,b,h,m,x,y,z,p=root,n=10)=>add(memo('c'+[a,b,h.toFixed(2),n],()=>new T.CylinderGeometry(a,b,h,n)),m,x,y+h/2,z,p);
const tube=(r0,r1,L,m,x,y,z,p=root,n=10)=>{const o=add(memo('c'+[r1,r0,L,n],()=>new T.CylinderGeometry(r1,r0,L,n)),m,x+L/2,y,z,p);o.rotation.z=-PI/2;return o};
const bar=(a,b,r,m,p=root,n=5)=>{const A=V(...a),D=V(...b).sub(A),L=D.length(),o=add(memo('u'+n,()=>new T.CylinderGeometry(1,1,1,n,1,n<6)),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,p);o.scale.set(r,L,r);o.quaternion.setFromUnitVectors(V(0,1,0),D.normalize());return o};
const ball=(r,m,x,y,z,p=root,sy=1)=>{const o=add(memo('s'+r,()=>r<.7?new T.SphereGeometry(r,10,6):r<1.3?new T.SphereGeometry(r,14,9):new T.SphereGeometry(r,20,13)),m,x,y,z,p);o.scale.y=sy;return o};
const N=(g,n)=>{g.name=n;return g};
const mesh=(pos,m,p=root)=>{const g=new T.BufferGeometry(),uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]+pos[i+2]*.7,pos[i+1]+pos[i+2]*.7);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return add(g,m,0,0,0,p)};
const quad=(o,a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d);
const DG=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
const segs=(str,h,f)=>{const w=.58*h,t=.17*h,R={a:[0,w,h-t,h],d:[0,w,0,t],g:[0,w,(h-t)/2,(h+t)/2],f:[0,t,h/2,h],b:[w-t,w,h/2,h],e:[0,t,0,h/2],c:[w-t,w,0,h/2]};[...str].forEach((c,i)=>[...DG[+c]].forEach(k=>{const r=R[k];f(r[0]+i*h*.8,r[1]+i*h*.8,r[2],r[3])}))};
const rail=F((P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;{const X=lerp(a[0],b[0],t),Y=lerp(a[1],b[1],t),Z=lerp(a[2],b[2],t);bar([X,Y,Z],[X,Y+h,Z],r,m,root,3)}}}});
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const[n,r]=Array.isArray(ch)?ch:[ch,ch],o=(e,f,g)=>n?[[e,-g+r],[e+r*.85,-g],[f-n*.85,-g],[f,-g+n],[f,g-n],[f-n*.85,g],[e+r*.85,g],[e,g-r]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch:n,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.3)=>{if(w>=.8&&h>.5)(b.used=b.used||[]).push([f,u-w/2,u+w/2,y,y+h]);const c=y+h/2,k=b.y1-b.y0,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c,u),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else o.rotation.x=(f=='S'?-1:1)*Math.atan(b.c/k);return o};
const row=F((b,f,u0,u1,n,y,w,h,m,t)=>{for(let i=0;i<n;i++)hang(b,f,n>1?lerp(u0,u1,i/(n-1)):u0,y,w,h,m,t)});
const strip=F((b,f,u0,u1,n,y,h,fr)=>{const L=u1-u0;hang(b,f,(u0+u1)/2,y,L,h,gl,.16);for(let i=0;i<=n;i++)hang(b,f,u0+L*i/n,y-.05,.12,h+.1,fr,.24);[y-.1,y+h].forEach(q=>hang(b,f,(u0+u1)/2,q,L+.12,.1,fr,.28))});
const door=F((b,f,u,y)=>{hang(b,f,u,y,.95,1.95,trim,.14);hang(b,f,u,y+.12,.75,1.7,sup,.2);hang(b,f,u+.25,y+.9,.1,.25,steel,.28)});
const louv=F((b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,dkg,.16);const n=Math.round(h/.28);for(let i=0;i<n;i++)hang(b,f,u,y+.06+i*h/n,w-.1,.09,trim,.26)});
const vent=F((x,y,z,k=1)=>{cy(.22*k,.26*k,.7*k,sup,x,y-.05,z,root,8);cy(.4*k,.36*k,.22*k,trim,x,y+.62*k,z,root,8)});
const ladder=F((x,y0,y1,z,ax)=>{for(const d of[-.25,.25])bar(ax?[x+d,y0,z]:[x,y0,z+d],ax?[x+d,y1,z]:[x,y1,z+d],.035,wire,root,4);for(let y=y0+.3;y<y1;y+=.45)ax?bx(.5,.05,.05,wire,x,y,z):bx(.05,.05,.5,wire,x,y,z)});
const raft=F((x,y,z,m)=>{tube(.32,.32,1.25,m,x-.62,y+.42,z,root,8);for(const d of[-.38,.38]){bx(.09,.68,.68,trim,x+d,y+.08,z);bx(.09,.2,.8,dkg,x+d,y-.03,z)}});
const hullM=paint(0x5a6b78),sup=paint(0x657783),deck=paint(0x4c2e27),fd=paint(0x3f4648),low=paint(0x552824),trim=paint(0x505f69),dkg=paint(0x3f474c),lid=paint(0x59666c),can=paint(0x7b8b95),
 white=M(0xc9cbc8),blk0=M(0x1f2123),wire=M(0x7b878f),seam=M(0x51606a),gl=mats.glass,arr=M(0x3d484f),dome=M(0xa9b0b1,{flatShading:false}),steel=mats.steel,bul=paint(0x5a6b78,{side:T.DoubleSide}),net=M(0x4a555b,{side:T.DoubleSide});
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.x1:b.x0)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const cornerGlass=F((b,y,h)=>SD.forEach(s=>{const q=wallAt(b,1,s,y+h/2),w=b.ch*1.31;bx(.16,h,w,gl,0,-h/2,0,q);const n=Math.round(w/1);for(let i=0;i<=n;i++)bx(.24,h+.1,.12,trim,0,-h/2-.05,-w/2+w*i/n,q);[-h/2-.1,h/2].forEach(e=>bx(.28,.1,w+.12,trim,0,e,0,q))}));
const yard=F((x,y,L,dy)=>SD.forEach(s=>{bar([x,y,s*.3],[x,y+dy,s*L],.09,trim);[.42,.7,.98].forEach((k,i)=>{cy(.045,.045,1.1+.25*i,dkg,x,y+dy*k-.02,s*L*k,root,5);bx(.24,.32,.24,trim,x,y+dy*k-.36,s*L*k)})}));
const dress=F((b,u0,u1,y,H1)=>['S','P'].forEach(f=>range(u0,u1,1.25,x=>{const u=x+(R()-.5)*.6,k=R();if((b.used||[]).some(q=>q[0]==f&&u>q[1]-.5&&u<q[2]+.4&&q[3]<y+H1&&q[4]>y)||R()<.2)return;if(k<.3){hang(b,f,u,y+.7,.5,.65,trim,.3);hang(b,f,u,y+.8,.36,.44,dkg,.36)}else if(k<.62){hang(b,f,u,y+.1,.08,H1,trim,.2);hang(b,f,u+.16,y+.1,.05,H1*.8,seam,.18);hang(b,f,u+.08,y+H1*.55,.4,.1,trim,.26)}else if(k<.85){hang(b,f,u,y+H1*.8,.22,.16,white,.36);hang(b,f,u,y+H1*.8+.16,.34,.06,dkg,.44)}else{hang(b,f,u,y+.35,.8,.3,trim,.4);hang(b,f,u,y+.65,.9,.05,dkg,.46)}})));
const locker=F((x,y,z,w=1.4)=>{bx(w,.6,.55,trim,x,y-.03,z);bx(w+.08,.07,.63,sup,x,y+.55,z);bx(.1,.12,.66,dkg,x,y+.35,z)});
const reel=F((x,y,z)=>{for(const d of[-.4,.4])bx(.62,.72,.06,trim,x,y-.03,z+d);const o=cy(.26,.26,.8,dkg,x,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+.4});
const radome=F((x,y,z,r,h)=>{cy(r*.72,r*.86,h,sup,x,y-.05,z,root,18);cy(r*.92,r*.8,.22,trim,x,y+h-.1,z,root,18);ball(r,dome,x,y+h+r*.72,z)});
const decoy=F((x,y,z,ry)=>{const q=group(x,y,z);q.rotation.y=ry;bx(1.5,.35,1.7,trim,0,-.03,0,q);for(let i=0;i<4;i++)for(let j=0;j<4;j++)cy(.12,.12,1.2,dkg,-.5+i*.36,.24,-.55+j*.36,q,8).rotation.z=-.45});
const bars=F((x,y,z,L,ry)=>{cy(.2,.3,.6,dkg,x,y-.05,z,root,10);const r=N(group(x,y+.52,z),'radar_'+(++rn));r.rotation.y=ry;bx(.45,.3,.5,trim,0,-.02,0,r);bx(.24,.3,L,white,0,.26,0,r)});
const hatch=F((x,y,z,w=1.1,d=w)=>{bx(w,.26,d,trim,x,y-.05,z);bx(w-.2,.1,d-.2,lid,x,y+.2,z);bx(.12,.1,d*.7,dkg,x-w*.36,y+.24,z)});
const box2=F((x,y,z,w,h,d,ry=0)=>{const g=group(x,y,z);g.rotation.y=ry;bx(w,h,d,sup,0,-.05,0,g);bx(w+.1,.09,d+.1,trim,0,h-.05,0,g);bx(w*.5,h*.5,.06,dkg,0,h*.25,d/2,g);bx(w*.5,h*.5,.06,dkg,0,h*.25,-d/2,g)});
const ak630=(x,y,z,ry)=>{const n=++tn;cy(1.15,1.25,.45,trim,x,y-.05,z,root,16);const t=N(group(x,y+.38,z),'turret_'+n);t.rotation.y=ry;fuse(()=>{cy(.9,1.02,1.25,sup,0,-.02,0,t,16);const d=ball(.9,sup,0,1.2,0,t,.62);SD.forEach(s=>{bx(.9,.95,.35,sup,.1,.25,s*.82,t);bx(.4,.3,.12,dkg,-.3,.5,s*1.02,t)});bx(.5,.3,.5,dkg,-.35,1.6,0,t)},t);
 const b=N(group(.5,.95,0,t),'barrel_'+n);b.rotation.z=.08;fuse(()=>{bx(.8,.62,.6,trim,.1,-.31,0,b);tube(.23,.21,1.5,dkg,.4,0,0,b,12);tube(.17,.17,.5,blk0,1.85,0,0,b,10);tube(.22,.22,.1,dkg,2.15,0,0,b,12)},b)};
const tilt=(x,y,z,ry,k=1)=>{cy(.45*k,.6*k,.9*k,sup,x,y-.05,z,root,12);const g=N(group(x,y+1.4*k,z),'radar_'+(++rn));g.rotation.y=ry;g.scale.set(k,k,k);fuse(()=>{bx(.8,.22,1.2,trim,-.1,-.62,0,g);tube(.62,.68,.9,sup,-.55,0,0,g,16);const b=ball(.63,dome,.35,0,0,g);b.scale.x=.5;SD.forEach(s=>bx(.45,.9,.14,trim,-.1,-.5,s*.7,g));tube(.2,.2,.7,dome,-.2,.75,0,g,10)},g)};
const whip=(x,y,z,h,a=0,b=0)=>{cy(.2,.26,.6,trim,x,y-.05,z,root,8);bar([x,y+.4,z],[x+a,y+h,z+b],.05,dkg)};
const light=F((x,y,z,s=1)=>{cy(.12,.16,.9,trim,x,y-.05,z,root,8);const o=cy(.34,.34,.5,trim,x+.1,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+1.1;const g=cy(.28,.28,.04,gl,x+.1,0,z+s*.27,root,12);g.rotation.x=PI/2;g.position.y=y+1.1});
const pipes=F((x0,x1,y,z,r=.07)=>{[0,.24].forEach(d=>bar([x0,y+.2,z+d],[x1,y+.2,z+d],r,d?trim:lid,root,6));range(x0+.3,x1-.3,1.8,x=>bx(.1,.26,.5,dkg,x,y-.03,z+.12))});
const buoy=F((x,y,z,s)=>{const o=add(memo('to',()=>new T.TorusGeometry(.3,.085,6,14)),dome,x,y+.62,z);bx(.5,.09,.14,dkg,x,y+.24,z);bar([x-.2,y-.03,z],[x-.2,y+.3,z],.035,wire,root,4);bar([x+.2,y-.03,z],[x+.2,y+.3,z],.035,wire,root,4)});
const davit=F((x,y,z,s,h=2.2)=>{cy(.13,.17,h,trim,x,y-.05,z,root,8);bar([x,y+h-.1,z],[x+.2,y+h+.45,z+s*1.1],.09,trim,root,6);bar([x+.2,y+h+.45,z+s*1.1],[x+.2,y+h-.5,z+s*1.1],.025,dkg);cy(.2,.2,.3,dkg,x,y+.7,z+s*.1,root,8)});
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
let tn=0,rn=0;
const bagM=M(0x191b1d),fingM=M(0x131415),ribM=M(0x101112);
// ---- skirt: rounded-rectangle perimeter at the fattest line of the bag, then profiles pushed in and out along its normal
const per=(()=>{const L=28.6,W=12.75,rb=7.6,rs=3.6,P=[],arc=(cx,cz,r,a0,a1)=>{const n=Math.round(r*4);for(let i=0;i<=n;i++){const a=lerp(a0,a1,i/n);P.push([cx+r*Math.cos(a),cz+r*Math.sin(a)])}};
 arc(L-rb,W-rb,rb,0,PI/2);arc(-L+rs,W-rs,rs,PI/2,PI);arc(-L+rs,-W+rs,rs,PI,PI*1.5);arc(L-rb,-W+rb,rb,PI*1.5,PI*2);P.push(P[0]);
 const D=[0];for(let i=1;i<P.length;i++)D.push(D[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const len=D[D.length-1];
 return{len,at(u){let d=((u%1)+1)%1*len,i=1;while(i<D.length-1&&D[i]<d)i++;const a=P[i-1],b=P[i],l=D[i]-D[i-1]||1,t=(d-D[i-1])/l,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;return[lerp(a[0],b[0],t),lerp(a[1],b[1],t),dz,-dx]}}})();
const belt=(rows,m,n,amp=()=>0)=>{if(rows[0][1]<rows[rows.length-1][1])rows=rows.slice().reverse();const o=[],Q=[];for(let i=0;i<=n;i++){const[x,z,nx,nz]=per.at(i/n);Q.push(rows.map(([d,y],r)=>{const e=d+amp(i,r);return[x+nx*e,y,z+nz*e]}))}
 for(let i=0;i<n;i++)for(let r=0;r<rows.length-1;r++)quad(o,Q[i][r],Q[i+1][r],Q[i+1][r+1],Q[i][r+1]);return mesh(o,m)};
const NF=112,sc=[.0,.10,.16,.16,.12];
belt([[-1.25,3.05],[-.55,3.0],[-.12,2.7],[0,2.25],[-.08,1.8],[-.42,1.5]],bagM,NF*2,(i,r)=>r>1&&r<5&&i%4==0?-.09:0);
belt([[-.34,1.62],[-.1,1.38],[-.16,1],[-.42,.48],[-.72,0]],fingM,NF*4,(i,r)=>[-.24,0,.07,0][i%4]*sc[r]*7);
belt([[-.72,0],[-1.6,.02]],ribM,NF);
fuse(()=>{for(let i=0;i<NF;i+=2){const[x,z,nx,nz]=per.at(i/NF),p=(d,y)=>[x+nx*d,y,z+nz*d];bar(p(-.5,3.02),p(-.08,2.7),.05,ribM);bar(p(-.08,2.7),p(.03,2.2),.05,ribM);bar(p(.03,2.2),p(-.1,1.7),.05,ribM)}});
fuse(()=>{for(let i=0;i<NF*2;i++){const[x,z,nx,nz]=per.at((i+.5)/NF/2);const o=bx(.22,.12,.1,steel,x-nx*.34,1.46,z-nz*.34);o.rotation.y=Math.atan2(nx,nz)}});
// ---- pontoon: outward-sloped plating under a rubbing strake, flat weather deck
const DY=4.6,ol=(d,n=120)=>{const P=[];for(let i=0;i<n;i++){const[x,z,nx,nz]=per.at(i/n);P.push([x+nx*d,z+nz*d])}return P};
belt([[-1.7,2.9],[-1.2,2.92],[-.72,3.5]],trim,120);belt([[-.72,3.5],[-.98,DY]],hullM,120);belt([[-.8,3.4],[-.5,3.48],[-.5,3.74],[-.82,3.82]],dkg,120);
plate(ol(-.99),DY-.12,DY+.02,deck,root,0);belt([[-1.0,DY-.1],[-.9,DY-.06],[-.9,DY+.1],[-1.08,DY+.12]],trim,120);
fuse(()=>{for(let i=0;i<60;i++){const[x,z,nx,nz]=per.at(i/60);bar([x-nx*.7,3.75,z-nz*.7],[x-nx*.95,DY,z-nz*.95],.05,seam)}});
// edge rail, broken at the ramp, bollards and fairleads
{const P=[];for(let i=0;i<=150;i++){const[x,z,nx,nz]=per.at(i/150);P.push([x-nx*1.25,DY,z-nz*1.25])}
 let run=[];const cut=p=>p[0]>20&&Math.abs(p[2])<6.4;P.forEach(p=>{if(cut(p)){if(run.length>1)rail(run,1.05,wire,2.1,.04);run=[]}else run.push(p)});if(run.length>1)rail(run,1.05,wire,2.1,.04)}
fuse(()=>SD.forEach(s=>[23.4,12,1,-10,-21,-26].forEach(x=>{const z=s*(x>22?8.3:10.95);bx(1.5,.1,.5,dkg,x,DY,z);for(const d of[-.4,.4]){cy(.17,.2,.5,steel,x+d,DY+.05,z,root,8);cy(.24,.24,.07,steel,x+d,DY+.52,z,root,8)}})));
// ---- superstructure: full-width lower tier, bow block with the ramp, upper tier, bridge
const LT=blk(-24.6,19.4,10.35,DY-.05,8.7,sup,.35,2.7,.75,[2.6,.7]),BB=blk(12,23.7,5.25,DY-.05,9.35,sup,.3,2.5,.25,[.5,.1]),UT=blk(-15.2,13.2,6.1,8.65,11.5,sup,.5,2.1,.45,[1.3,.4]),BR=blk(2.4,10.9,5.2,11.45,14.1,sup,.5,.75,.4,[1.5,.4]);
roof(LT,deck,.1,.22);roof(BB,deck,.1,.3);roof(UT,deck,.1,.2);roof(BR,fd,.1,.2);
const redgeB=(b,x0,x1,h=1)=>SD.forEach(s=>rail([[x1,b.y1+.05,s*(b.w-b.c-.2)],[(x0+x1)/2,b.y1+.05,s*(b.w-b.c-.2)],[x0,b.y1+.05,s*(b.w-b.c-.2)]],h,wire,1.9,.04));
redgeB(LT,-24,14);redgeB(UT,-14.4,9.6);redgeB(BR,3.2,8.6,.9);
// ---- ramp folded up against the bow block: origin on the hinge line
{const g=N(group(24.05,DY+.1,0),'ramp');g.rotation.z=Math.atan(2.5/4.85)+.02;const h=5.35,w=4.55;
 fuse(()=>{bx(.3,h,w*2,hullM,.02,0,0,g);bx(.12,h-.3,w*2-.3,trim,.2,.15,0,g);
  for(let i=0;i<=8;i++)bx(.2,h-.2,.13,hullM,.28,.1,lerp(-w+.1,w-.1,i/8),g);for(let i=0;i<=5;i++)bx(.17,.12,w*2,hullM,.28,lerp(.05,h-.17,i/5),0,g);
  for(const z of[-3,3])bx(.1,h-.6,1.4,dkg,.24,.3,z,g);bx(.2,.2,w*2+.5,steel,.05,h-.05,0,g);
  for(let i=0;i<7;i++){const o=cy(.17,.17,.55,steel,.05,0,lerp(-w+.5,w-.5,i/6),g,8);o.rotation.x=PI/2;o.position.y=.02}},g);bx(.12,.3,w*1.1,tm,.36,h-.62,0,g);
 fuse(()=>SD.forEach(s=>{bx(.75,1,.7,trim,23.6,DY,s*5.2);bx(1.1,5.1,.5,hullM,21.7,DY+.1,s*5.1).rotation.z=.44;bar([23.9,DY+.5,s*5.45],[21.4,9.2,s*5.45],.11,steel);tube(.2,.2,1.5,dkg,21,9.5,s*4.7,root,8);
  bar([21.7,9.5,s*4.7],[21.95,9.55,s*4.2],.05,wire);bx(.5,.4,.5,trim,21.2,9.3,s*4.7);
  // ramp apron and wheel guides on the bow deck
  bx(3.2,.3,.22,trim,25.7,DY,s*4.6)}));bx(3,.08,9,fd,25.65,DY+.01,0);fuse(()=>{for(let i=0;i<9;i++)bx(.1,.06,8.8,dkg,24.4+i*.34,DY+.08,0)})}
// ---- walls of the lower tier: scuttles, doors, louvres, frames, team stripe, hull number
const num=(str,u0,y,h)=>['S','P'].forEach(f=>{const W=str.length*.8*h-.2*h;[[0,0,blk0,.12],[.1,.1,white,.2]].forEach(([dx,dy,m,t])=>fuse(()=>segs(str,h,(a,b,c,d)=>{const u=f=='S'?(a+b)/2:W-(a+b)/2;hang(LT,f,u0+u+(f=='S'?dx:-dx),y+c+dy,b-a,d-c,m,t)})))});
num('740',11.4,5.5,1.35);
['S','P'].forEach(f=>{const s=f=='S'?1:-1;
 for(const[a,b]of[[-23.2,14.6]])hang(LT,f,(a+b)/2,8.02,b-a,.26,tm,.16);
 row(LT,f,-9.5,9.5,11,6.75,.42,.42,gl,.2);row(LT,f,-9.5,9.5,11,6.68,.56,.56,trim,.14);
 [-12,.8,-22.4].forEach(x=>door(LT,f,x,DY+.15));louv(LT,f,-15.3,5.3,3.2,2.1);louv(LT,f,-19.2,5.3,3.2,2.1);
 fuse(()=>{range(-23.5,15.2,1.98,x=>bar([x,DY,s*(LT.Z(DY)+.01)],[x,8.6,s*(LT.Z(8.6)+.01)],.045,seam));for(const y of[6.3,7.75])bar([-23.7,y,s*(LT.Z(y)+.01)],[14.9,y,s*(LT.Z(y)+.01)],.05,trim)});
 dress(LT,-10.8,10.4,DY+.15,1.5);
 ladder(-13.7,DY,8.9,s*(LT.Z(6.6)+.16),1);ladder(8.2,DY,8.9,s*(LT.Z(6.6)+.16),1);
 row(UT,f,-6.6,9,7,9.9,.42,.42,gl,.14);door(UT,f,-8.9,8.75);door(UT,f,3.7,8.75);dress(UT,-7.4,8.8,8.85,2);
 fuse(()=>range(-14.2,10.8,2.1,x=>bar([x,8.7,s*(UT.Z(8.7)+.01)],[x,11.4,s*(UT.Z(11.4)+.01)],.045,seam)));
 pipes(-12.5,9.5,8.72,s*(5.95+.55)-.12)});
// stern wall and its ramp, bow block front doors
hang(LT,'A',0,DY+.05,5.2,3.5,trim,.2);hang(LT,'A',0,DY+.2,4.8,3.2,hullM,.34);fuse(()=>{for(let i=0;i<=6;i++)hang(LT,'A',-2.2+i*.73,DY+.25,.12,3.1,trim,.46);[DY+.2,DY+1.7,DY+3.2].forEach(y=>hang(LT,'A',0,y,4.8,.12,trim,.46))});
SD.forEach(s=>{door(LT,'A',s*4.4,DY+.15);louv(LT,'A',s*7.3,5.6,2.6,1.7);fuse(()=>{hang(LT,'F',s*6.8,7.2,.42,.42,gl,.14)});door(LT,'F',s*6.7,DY+.1)});
// ---- bridge: raked glass all round, wings, visor
strip(BR,'F',-3.55,3.55,8,12.55,.85,trim);cornerGlass(BR,12.55,.85);['S','P'].forEach(f=>{strip(BR,f,5.1,9.2,5,12.55,.85,trim);door(BR,f,3.8,11.6)});strip(BR,'A',-2.6,2.6,5,12.6,.75,trim);
fuse(()=>{hang(BR,'F',0,13.6,7.5,.12,trim,.7);['S','P'].forEach(f=>hang(BR,f,6.9,13.6,5,.12,trim,.55));[-2.4,0,2.4].forEach(z=>hang(BR,'F',z,12.7,.06,.6,dkg,.36))});
SD.forEach(s=>{const z=s*6.05;bx(3.4,.16,1.9,trim,6.6,11.5,z);fuse(()=>{bx(3.4,.95,.07,hullM,6.6,11.6,s*6.97);SD.forEach(d=>bx(.07,.95,1.5,hullM,6.6+d*1.68,11.6,s*6.25));for(const d of[-1.2,1.2])bar([6.6+d,11.5,s*6.8],[6.6+d,10.2,s*5.75],.06,trim)});light(7.4,11.62,s*6.4,s)});
// ---- mast: tapered tower, platforms, search radar, yards, aerials
{const t=blk(3.1,5.5,1.05,14.05,18,sup,.75,.75,.55,[.35,.35]);fuse(()=>{for(const y of[14.9,16,17])for(const f of'SPFA')hang(t,f,f=='S'||f=='P'?4.3:0,y,.5,.5,trim,.12)});ladder(3.15,14.1,18,.0,0);
 bx(2.4,.12,2.4,trim,4.3,17.95,0);rail([[5.4,18.05,1.1],[5.4,18.05,-1.1],[3.2,18.05,-1.1],[3.2,18.05,1.1],[5.4,18.05,1.1]],.7,wire,1.1,.03);
 bx(2.1,.12,1.6,trim,6,16.1,0);bar([6.8,16.1,0],[5.2,15.1,0],.08,trim);bars(6.3,16.2,0,2.6,.5);radome(4.6,18.05,0,.62,.5);
 bar([3.6,18,0],[3.6,21.7,0],.09,trim,root,6);yard(3.6,19.7,2.1,.15);yard(4.1,17.3,2.6,.2);bar([3.6,20.9,-.7],[3.6,20.9,.7],.04,dkg);cy(.1,.1,.2,white,3.6,21.68,0,root,8);
 SD.forEach(s=>{whip(3.2,14.1,s*4.1,5.2,-.5,s*.5);whip(-13.6,11.55,s*4.9,5,-.4,s*.4);bar([3.6,19.7,s*1.9],[-12.6,13.1,s*2.6],.018,wire)})}
tilt(8.6,14.15,0,.15,.85);SD.forEach(s=>{light(9.4,14.15,s*3.2,s);raft(4.4,14.15,s*3.6,white);cy(.3,.36,.35,trim,7,14.1,s*2.6,root,10);ball(.34,dome,7,14.55,s*2.6)});
// ---- six-barrel 30 mm mounts on the forward corners, rocket launchers behind the bow block
SD.forEach(s=>{ak630(12.6,8.8,s*7.7,-s*.12);
 fuse(()=>{for(let i=0;i<8;i++)bx(.5,.34,.3,trim,9.2-i*.0,8.8+(i%4)*.34,s*(7.2+Math.floor(i/4)*.36))});
 decoy(17.2,9.42,s*3.1,s*.05)});
hatch(14.9,9.45,0,1.2);hatch(19.4,9.45,2,.9);reel(19.2,9.45,-2);vent(14,9.45,3.6,.8);vent(14,9.45,-3.6,.8);
rail([[20.6,9.42,-3.6],[20.6,9.42,3.6]],.95,wire,1.8,.04);
// ---- lift-fan intakes down both sides
const fan=(x,z)=>{cy(1.62,1.75,.55,sup,x,8.68,z,root,28);cy(1.45,1.45,.06,blk0,x,9.2,z,root,28);const o=add(new T.TorusGeometry(1.52,.1,6,28),trim,x,9.24,z);o.rotation.x=PI/2;
 fuse(()=>{for(let i=0;i<12;i++){const a=i*PI/6;bar([x+.3*Math.cos(a),9.32,z+.3*Math.sin(a)],[x+1.5*Math.cos(a),9.27,z+1.5*Math.sin(a)],.028,wire,root,4)}[.62,1.06].forEach(r=>{for(let i=0;i<20;i++){const a=i*PI/10,b=a+PI/10;bar([x+r*Math.cos(a),9.3,z+r*Math.sin(a)],[x+r*Math.cos(b),9.3,z+r*Math.sin(b)],.025,wire,root,4)}});cy(.32,.36,.2,trim,x,9.18,z,root,12);for(let i=0;i<7;i++){const o=bx(1.05,.04,.32,dkg,0,0,0);o.rotation.set(.5,i*PI*2/7,0,'YXZ');const a=-i*PI*2/7;o.position.set(x+.85*Math.cos(a),9.27,z+.85*Math.sin(a))}})};
SD.forEach(s=>[4.6,-1.6,-10.6].slice(0,2).concat(-11).forEach(x=>fan(x,s*7.95)));
SD.forEach(s=>{raft(1.4,8.8,s*9,white);raft(7.4,8.8,s*9,white);raft(-4.6,8.8,s*9,white);raft(-6,8.8,s*9,white);locker(-7.6,8.8,s*7,1.3);hatch(-5.3,8.8,s*7.2,1);vent(-14,8.8,s*8.8,1);vent(1.5,8.8,s*7,.9);buoy(9.6,8.8,s*9.25,s);buoy(-13,8.8,s*9.25,s);davit(-8,8.8,s*9.2,s,1.8);box2(-14.6,8.8,s*7.2,1.2,.9,.9)});
// ---- turbine house aft of the bridge: filter louvres, stacks
{const H1=blk(-13.4,-5.4,4.1,11.45,13.1,sup,.3,.6,.25,[.6,.4]);roof(H1,fd,.08,.2);['S','P'].forEach(f=>{louv(H1,f,-11.2,11.8,2.6,1);louv(H1,f,-7.6,11.8,2.6,1)});louv(H1,'F',0,11.8,3,.9);louv(H1,'A',0,11.8,3,.9);
 fuse(()=>SD.forEach(s=>[-11.4,-7.8].forEach(x=>{bx(2,.35,1.7,trim,x,13.1,s*1.8);for(let i=0;i<6;i++)bx(.2,.06,1.5,dkg,x-.8+i*.32,13.44,s*1.8)})));
 const E=blk(-4.2,.9,3.1,11.45,12.5,sup,.3,.3,.2,.4);roof(E,fd,.08,.2);SD.forEach(s=>fuse(()=>{for(const x of[-3,-.6]){tube(.42,.42,1.3,trim,x-.65,12.95,s*1.4,root,12);tube(.35,.35,.06,blk0,x-.72,12.95,s*1.4,root,12);bx(.9,.4,.6,dkg,x,12.45,s*1.4)}}));
 bx(1.1,.1,3.6,tm,-14.1,11.58,0);SD.forEach(s=>{locker(1.6,11.6,s*3.8);hatch(-4.8,11.6,s*4.4,.9);vent(-1.5,11.6,s*4.6,.8);reel(.4,11.6,s*4.4)});light(-14,11.6,3.8,1);light(-14,11.6,-3.8,-1)}
// ---- three ducted propellers on pylons, twin rudders in the slipstream
const RD=3.36,RI=2.86,PY=13;
const ductG=(()=>{const P=[[RI,1.15],[RI+.12,1.42],[RI+.32,1.42],[RD,1.05],[RD,-.3],[RD-.18,-1.25],[RI+.16,-1.3],[RI,-1.1],[RI,1.15]].map(p=>new T.Vector2(...p)),g=new T.LatheGeometry(P,36);g.rotateZ(-PI/2);return g})();
[-7.02,0,7.02].forEach((z,i)=>{const X=-20.6,g=group(X,PY,z);
 add(ductG,M(0x5a6b78,{side:T.DoubleSide}),0,0,0,g);
 fuse(()=>{for(let k=0;k<24;k++){const a=k*PI/12,q=group(0,0,0,g);q.rotation.x=a;bx(1.35,.05,.07,trim,.35,RD-.01,0,q)}
  for(const x of[-.3,1.02])for(let k=0;k<36;k++){const a=k*PI/18,b=a+PI/18,r=RD+.01;bar([x,r*Math.cos(a),r*Math.sin(a)],[x,r*Math.cos(b),r*Math.sin(b)],.055,trim,g,4)}
  tube(.62,.5,1.5,sup,-.2,0,0,g,16);{const b=ball(.5,sup,1.3,0,0,g);b.scale.x=.9}
  for(let k=0;k<6;k++){const q=group(0,0,0,g);q.rotation.x=k*PI/3+PI/6;bx(.55,RI-.35,.12,sup,.75,.42,0,q)}},g);
 const p=N(group(-.45,0,0,g),'propeller_'+(i+1));p.rotation.x=.3+i*.4;fuse(()=>{tube(.3,.46,.65,dkg,-.5,0,0,p,12);for(let k=0;k<4;k++){const q=group(0,0,0,p);q.rotation.x=k*PI/2;const h=RI-.42;[[0,.62,.62],[.35,.7,.45],[.7,.6,.3]].forEach(([t,c,a])=>{const o=bx(c*.26,h*.36,c,blk0,0,.32+t*h,0,q);o.rotation.y=a});bx(.17,.12,.5,white,0,RI-.16,0,q).rotation.y=.3}},p);
 // pylon with shaft housing, steps and cable run
 frustum([[X-1.7,z-1.5],[X+2.5,z-1.5],[X+2.5,z+1.5],[X-1.7,z+1.5]],[[X-.95,z-.95],[X+1.05,z-.95],[X+1.05,z+.95],[X-.95,z+.95]],8.6,PY-RI-.1,sup);
 fuse(()=>{SD.forEach(s=>{bx(1.4,.75,.1,trim,X+.4,8.85,z+s*1.38);for(let k=0;k<3;k++)bx(1.2,.07,.12,dkg,X+.4,8.98+k*.18,z+s*1.4)});bar([X+2.6,8.8,z],[X+.9,PY-.1,z],.2,trim,root,8);for(let k=0;k<4;k++)bx(.05,.05,.5,wire,X-1.62+k*.2,8.85+k*.3,z);
  cy(.1,.12,.35,trim,X+.2,PY+RD-.06,z,root,8);cy(.12,.12,.14,mats.lamp,X+.2,PY+RD+.26,z,root,8)});
 // rudders between bridges carried by the duct
 fuse(()=>{for(const y of[-2.55,2.4]){bx(1.7,.16,3.5,trim,X-1.95,PY+y,z)}SD.forEach(s=>{for(const y of[-2.47,2.47])bar([X-1,PY+y,z+s*1.75],[X-2.6,PY+y,z+s*1.75],.09,trim)})});
 SD.forEach(s=>{const r=N(group(X-1.65,PY,z+s*1.05),'rudder_'+(i*2+(s>0?1:2)));fuse(()=>{bx(1.35,4.9,.14,hullM,-.4,-2.45,0,r);bx(.3,4.8,.2,sup,.2,-2.4,0,r);for(const y of[-1.4,0,1.4])bx(1.3,.07,.2,trim,-.4,y,0,r);cy(.09,.09,5.2,steel,-.05,-2.6,0,r,6)},r)})});
rail([[-23.9,8.75,-9],[-23.9,8.75,9]],1,wire,1.9,.04);
// deck gear round the walkway and on the stern
SD.forEach(s=>{[-18.4,-6,5.4,13.6].forEach(x=>locker(x,DY,s*10.95,1.2));reel(20.6,DY,s*8);hatch(22.2,DY,s*6.9,.9);vent(18.6,DY,s*9.6,.9);box2(-26.3,DY,s*5.2,.8,.7,1.2);davit(-26.2,DY,s*8.2,s,2);
 fuse(()=>{const x=22.6;cy(.4,.46,.6,trim,x+1.3,DY,s*7.2,root,12);cy(.55,.55,.12,steel,x+1.3,DY+.58,s*7.2,root,12)})});
}});
