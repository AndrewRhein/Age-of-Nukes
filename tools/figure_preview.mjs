// Contact sheet of one figure without a full bake:
//   node tools/figure_preview.mjs special 10 out.png [size] [poses: 0,3,13,25] [directions: 0,3,12,21]
import {createRequire} from 'node:module'
import fs from 'node:fs'
import {loadModel,collectModel,simplifyModel} from './kit.mjs'
import {photo} from './photo.mjs'
import {poseFigure} from './figure_pose.mjs'
import {poseInfantry} from './infantry_motion.mjs'
const require=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))
const THREE=require('three'),{PNG}=require('pngjs')
const [folder,id,out,size='260',poses='0,3,7,14,30',dirs='0,3,6,12,18,21']=process.argv.slice(2)
const n=+size,P=poses.split(',').map(Number),D=dirs.split(',').map(Number)
const model=loadModel(folder==='special'?'special/vehicles':folder,+id),scale=.49
const sheet=new PNG({width:n*D.length,height:n*P.length})
P.forEach((pose,row)=>{
 const root=model.root.clone(true)
 if(root.getObjectByName('accessory')||model.root.userData.raise||model.root.userData.hold||folder==='special')poseFigure(THREE,root,pose,model.root.userData)
 else poseInfantry(THREE,root,pose)
 root.updateMatrixWorld(true)
 const batches=collectModel({...model,root},scale,new THREE.Vector3(),{},()=>'body',.004)
 if(!row)console.log('triangles',batches.body.paint.length,'after simplify',simplifyModel(batches.body,.009).paint.length)
 D.forEach((d,col)=>photo(sheet,row*D.length+col,n,batches,{},d*Math.PI*2/24,{span:1.42,anchor:.70},{meters:1/scale,grime:.4,gain:1.2}))
})
for(let i=0;i<sheet.data.length;i+=4){const a=sheet.data[i+3]/255;for(let k=0;k<3;k++)sheet.data[i+k]=sheet.data[i+k]*a+[96,128,52][k]*(1-a);sheet.data[i+3]=255}
fs.writeFileSync(out,PNG.sync.write(sheet))
