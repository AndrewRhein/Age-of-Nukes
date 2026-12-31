// The Prophet: a doomsday street preacher. Bare legs, dress shoes, a hooded
// cowl, a hand bell and a sandwich board that covers everything it should.
// Original character on the shared soldier rig (presidents.js): +X forward, +Y up.
(() => {
// Letters as strokes in a box 0.62 wide and 1 high, x to the reader's right.
const W = .62, GLYPH = {
  T:[[0,1,W,1],[W/2,1,W/2,0]], H:[[0,0,0,1],[W,0,W,1],[0,.52,W,.52]], E:[[0,0,0,1],[0,1,W,1],[0,.52,W*.82,.52],[0,0,W,0]],
  N:[[0,0,0,1],[0,1,W,0],[W,0,W,1]], D:[[0,0,0,1],[0,1,W*.6,1],[W*.6,1,W,.7],[W,.7,W,.3],[W,.3,W*.6,0],[W*.6,0,0,0]],
  I:[[W/2,0,W/2,1]], S:[[W,.86,W*.7,1],[W*.7,1,W*.2,1],[W*.2,1,0,.78],[0,.78,W,.27],[W,.27,W*.78,0],[W*.78,0,W*.2,0],[W*.2,0,0,.14]],
  A:[[0,0,W/2,1],[W/2,1,W,0],[W*.2,.36,W*.8,.36]], R:[[0,0,0,1],[0,1,W*.7,1],[W*.7,1,W,.78],[W,.78,W*.7,.52],[W*.7,.52,0,.52],[W*.5,.52,W,0]]
};
registerVehicle({
  id:'prophet', name:'Prophet', nation:'Fictional', role:'Doomsday preacher', length:1.9, dist:3.4, ty:1.0,
  ...presidentModel({
    pose:'preach', cut:'bare', tie:0, plain:true, glasses:'', smile:0,
    head:[1.31,1.25,1.3], jaw:1, ears:1.05, nose:1.35, bulk:.94, brow:0xd8d2c4, lip:0x9a5a4c,
    suit:[0xd29a78,0xdca888,0xb9805f,0x9c6549], skin:[0xd29a78,0xb0775a,0xe0ae8d,0xd08f76],
    hair:[0xb8b2a6,0xdedacf,0xf6f3ea],
    stance(J,arm){
      // The bell goes up, the other hand grips the edge of the board.
      arm(1,[.16,1.70,.40],[-.3,-1,.9],[0,-.9,3.0]);
      arm(-1,[.25,1.06,-.325],[-.6,-.6,-1],[0,0,1.25]);
      for(const f of ['index','middle','ring','pinky'])for(const s of [-1,1]){
        const p=s>0?'r_':'l_'; J[p+f].rotation.set(s*(s>0?1.2:.75),0,0); J[p+f+'2'].rotation.x=s*(s>0?1.35:1.0);
      }
    },
    finish({THREE,root,J,A,M,cloth,team,curve,lathe,C,ell,rbox,V,shirt,bootM,lock,deep,base,lit}){
      const cowl=cloth(0x4b3564), cowlD=cloth(0x33234a), cowlL=cloth(0x5f467c), gold=M(0xc39a4c,{roughness:.5}), rope=cloth(0xb49a6a),
        ink=cloth(0x231a18), red=cloth(0xa3261d), wood=[0xd9bd8a,0xcfb07b,0xe0c795,0xc7a670].map(cloth), frame=cloth(0x7c5a37),
        brass=M(0xe2b04a,{roughness:.35}), white=cloth(0xf4f1e8);
      // Bare arms: drop the shirt cuffs, buttons and lapel folds of the suit.
      for(const s of ['r_','l_'])for(const o of [...J[s+'forearm'].children])
        if(o.isMesh&&(o.material===shirt||o.geometry.type==='SphereGeometry'&&o.geometry.boundingSphere===null&&o.position.x<-.01))o.visible=false;
      // White socks above the dress shoes.
      for(const s of ['r_','l_']){
        A(C(.071,.15,18,.069),white,0,-.30,0,J[s+'shin']);
        for(const y of [-.238,-.262])A(C(.0735,.011,18),red,0,y,0,J[s+'shin']);
        // Knobbly knees
        A(ell(.035,.042,.05,12,8),cloth(0xc98e6d),.045,-.004,0,J[s+'shin']);
      }
      // Polka-dot boxers show from the side.
      const boxer=cloth(0xf3efe4);
      const dots=(parent,r,rz,y0,y1,n)=>{for(let i=0;i<n;i++){const t=i*2.4;A(ell(.015,.015,.015,8,6),red,r*Math.cos(t),y0+(y1-y0)*((i*.618)%1),rz*Math.sin(t),parent);}};
      A(lathe([[0,-.13],[.17,-.125],[.2,-.06],[.197,.03],[.19,.085],[0,.09]],28).scale(.80,1,1.02),boxer,-.004,0,0,J.hips);
      A(C(.193,.03,28).scale(.80,1,1.02),red,-.004,.085,0,J.hips);
      dots(J.hips,.158,.2,-.09,.05,18);
      for(const s of ['r_','l_']){
        A(lathe([[.0,-.235],[.108,-.235],[.112,-.2],[.108,-.08],[.1,.0],[0,.01]],20),boxer,0,0,0,J[s+'thigh']);
        dots(J[s+'thigh'],.109,.109,-.21,-.05,14);
      }

      // ---- sandwich board, both faces lettered
      const board=new THREE.Group(); board.name='board'; root.add(board);
      const BW=.70, BH=.92, LINES=['THE','END IS','NEAR'];
      for(const face of [1,-1]){
        const g=new THREE.Group();
        // Hung from the top edge, so the figure's pose can swing it clear of the knees.
        const hinge=new THREE.Group(); board.add(hinge); hinge.name=face>0?'boardfront':'boardback';
        hinge.position.set(face*.232,1.425,0); hinge.rotation.y=face>0?0:Math.PI; hinge.rotation.z=.15;
        hinge.add(g); g.position.y=-BH/2;
        for(let i=0;i<5;i++)A(rbox(.022,BH-.02*(i%2),BW/5-.006,.004),wood[(i+(face>0?0:2))%4],0,.004*(i%3),(i-2)*BW/5,g);
        for(const y of [BH/2-.03,-BH/2+.03])A(rbox(.03,.055,BW+.03,.006),frame,.004,y,0,g);
        for(const z of [-1,1])A(rbox(.03,BH+.02,.04,.006),frame,.004,0,z*(BW/2+.004),g);
        A(rbox(.036,.03,BW+.034,.004),team,.004,-BH/2+.085,0,g);
        for(const y of [BH/2-.03,-BH/2+.03])for(const z of [-1,1])A(ell(.008,.012,.012,8,6),gold,.021,y,z*(BW/2-.01),g);
        const top=[.215,-.01,-.265], size=[.19,.145,.19];
        LINES.forEach((text,row)=>{
          const h=size[row], step=h*.84, chars=[...text], total=chars.reduce((n,c)=>n+(c===' '?h*.42:step),0)-(step-W*h);
          let u=-total/2;
          for(const c of chars){
            if(c===' '){u+=h*.42;continue;}
            for(const [x1,y1,x2,y2] of GLYPH[c]){
              const a=[u+x1*h,top[row]+y1*h],b=[u+x2*h,top[row]+y2*h],L=Math.hypot(b[0]-a[0],b[1]-a[1]);
              const s=A(rbox(.012,h*.2,L+h*.17,.003),row===2?red:ink,.016,(a[1]+b[1])/2,-(a[0]+b[0])/2,g);
              s.rotation.x=Math.atan2(b[1]-a[1],b[0]-a[0]);
            }
            u+=step;
          }
        });
      }
      for(const s of [-1,1])for(const k of [0,.03])
        curve(board,[[.238,1.43,s*(.17+k)],[.15,1.515,s*(.165+k)],[.0,1.553,s*(.16+k)],[-.14,1.515,s*(.165+k)],[-.215,1.43,s*(.17+k)]],.011,rope,14);

      // ---- hooded cowl with a gold border
      const cape=new THREE.Group(); root.add(cape);
      A(lathe([[.30,1.315],[.302,1.33],[.285,1.40],[.235,1.475],[.155,1.525],[.105,1.57],[.09,1.60]],36).scale(.72,1,1),cowl,-.012,0,0,cape);
      A(lathe([[.303,1.312],[.31,1.318],[.31,1.342],[.302,1.35]],36).scale(.72,1,1),gold,-.012,0,0,cape);
      for(let i=0;i<14;i++){const a=.45+i*(2*Math.PI-.9)/13,x=Math.cos(a),z=Math.sin(a);
        curve(cape,[[.216*x-.012,1.35,.30*z],[.172*x-.012,1.46,.243*z],[.078*x-.012,1.56,.112*z]],.009,i%2?cowlL:cowlD,8);}
      const HD=J.head, shell=new THREE.SphereGeometry(1,40,26), P=shell.attributes.position, keep=[], ix=shell.index.array;
      for(let i=0;i<P.count;i++){const y=P.getY(i);P.setX(i,P.getX(i)*(P.getX(i)<0?1.12:1)-.1*Math.max(0,y)*Math.max(0,-P.getX(i)));}
      for(let i=0;i<ix.length;i+=3){const cx=(P.getX(ix[i])+P.getX(ix[i+1])+P.getX(ix[i+2]))/3,cy=(P.getY(ix[i])+P.getY(ix[i+1])+P.getY(ix[i+2]))/3;
        if(cx<.52+.22*Math.max(0,cy)&&cy>-.93)keep.push(ix[i],ix[i+1],ix[i+2]);}
      shell.setIndex(keep); shell.scale(.122,.150,.122); shell.computeVertexNormals();
      const outer=cowl.clone(); outer.side=THREE.DoubleSide; A(shell,outer,-.006,.108,0,HD);
      const rim=[]; for(let i=0;i<=20;i++){const a=-.62+i/20*(Math.PI+1.24);rim.push([.062+.026*Math.max(0,Math.sin(a)),.108+.133*Math.sin(a),.102*Math.cos(a)]);}
      curve(HD,rim,.0095,gold,40);
      curve(HD,rim.map(([x,y,z])=>[x-.016,y*1.015,z*1.05]),.008,cowlD,40);

      // ---- wild brows, staring eyes and a beard to the board
      for(const s of [-1,1]){
        A(ell(.012,.0135,.0165),white,.082,.082,.034*s,HD); A(ell(.004,.0052,.0052),ink,.0935,.081,.032*s,HD);
        for(let i=0;i<4;i++)lock([[.098,.101+.003*i,s*(.014+.012*i)],[.108,.112+.004*i,s*(.022+.012*i)],[.1,.123+.003*i,s*(.034+.012*i)]],.006,i%2?lit:base);
        lock([[.108,.036,.004*s],[.112,.022,.03*s],[.094,-.012,.052*s],[.088,-.05,.056*s]],.011,lit);
        for(let i=0;i<9;i++){const f=i/8;lock([[.062-.06*f,.05+.012*f,s*(.06+.02*f)],[.09-.05*f,-.01,s*(.055+.016*f)],[.098-.04*f,-.09-.05*(1-f),s*(.036+.014*f)],[.085-.03*f,-.19-.06*(1-f),s*(.012+.018*f)]],.017,[lit,base,lit,deep][i%4]);}
      }
      for(let i=0;i<7;i++){const z=(i-3)*.013;lock([[.098,.008,z],[.112,-.04,z*1.2],[.12,-.14,z*.9],[.112,-.262+.01*Math.abs(i-3),z*.4]],.017,[lit,base,lit,base][i%4]);}

      // ---- hand bell
      const bell=new THREE.Group(); J.r_hand.add(bell); bell.position.set(.03,-.085,0); bell.rotation.z=Math.PI/2+.25;
      A(C(.013,.13,12,.016),frame,0,0,0,bell);
      A(ell(.02,.016,.02),brass,0,-.072,0,bell); A(ell(.017,.013,.017),brass,0,.07,0,bell);
      A(lathe([[.012,.075],[.026,.09],[.036,.12],[.041,.155],[.062,.19],[.066,.2],[.06,.2],[.036,.16],[.02,.1],[.01,.09]],24),brass,0,0,0,bell);
      A(ell(.014,.018,.014),ink,0,.198,0,bell);

      root.updateMatrixWorld(true);
      for(const o of [board,cape])J.chest.attach(o);
      root.userData.raise='r_';
    }
  })
});
})();
