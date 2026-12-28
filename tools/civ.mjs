// Everything needed to make a custom civ. See civs/README.md.
//   node tools/civ.mjs new "Pirates"   start a civ in civs/pirates/
//   node tools/civ.mjs check pirates   say what is wrong or missing (without a name: every civ)
//   node tools/civ.mjs look pirates    build its art and make a page with pictures of all of it
//   node tools/civ.mjs play            build everything and start the game
//   node tools/civ.mjs share <civ>     put your civ online for everyone
//   node tools/civ.mjs update          get everyone else's civs
//   node tools/civ.mjs ids             list every unit, building, hat and weapon
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
process.chdir(root)
const [what,name]=process.argv.slice(2),stop=s=>{console.error(s);process.exit(1)}
const [major,minor]=process.versions.node.split('.').map(Number)
if(major<22||major===22&&minor<15)stop('This needs Node.js 22.15 or newer, and this is '+process.versions.node+'. Get it from https://nodejs.org')
const run=(program,args,env={})=>{
 const r=spawnSync(program,args,{stdio:'inherit',env:{...process.env,...env}})
 if(r.error)stop(program+' did not start: '+r.error.message)
 if(r.status)stop('Stopped. The message above says why.')
}
// Git for Windows used to write the files with Windows line endings, which the art
// tools cannot read. .gitattributes prevents that now; this repairs older copies.
function endings(){
 const r=spawnSync('git',['ls-files','--eol','-z'],{encoding:'utf8',maxBuffer:1e8})
 if(r.error||r.status)return
 const files=r.stdout.split('\0').filter(l=>/^i\/lf\s+w\/(crlf|mixed)\s/.test(l)).map(l=>l.slice(l.indexOf('\t')+1))
 for(const f of files)fs.writeFileSync(f,fs.readFileSync(f,'latin1').replaceAll('\r\n','\n'),'latin1')
 if(!files.length)return
 // Git goes by file size: without this it takes every repaired file for an edited one.
 spawnSync('git',['update-index','-z','--stdin'],{input:files.join('\0')+'\0'});spawnSync('git',['reset','--quiet'])
 console.log('Repaired the line endings of '+files.length+' files.')
}
endings()
const {slug}=await import('./civ_plan.mjs')
const folders=()=>fs.readdirSync('civs',{withFileTypes:true}).filter(d=>d.isDirectory()&&/^[a-z]/.test(d.name)).map(d=>d.name).sort()
const pick=()=>{
 const key=slug(name||'')
 if(!folders().includes(key))stop(`There is no civs/${key||'...'}/. ${folders().length?'There are: '+folders().join(', '):'Start one with: node tools/civ.mjs new "Its Name"'}`)
 return key
}
function tools(){
 if(fs.existsSync('vehicle-models/tools/node_modules/three'))return
 console.log('First run: fetching the drawing tools ...')
 const args=['ci','--prefix','vehicle-models/tools','--ignore-scripts','--no-audit','--no-fund']
 if(os.platform()==='win32')run('cmd',['/c','npm',...args]);else run('npm',args)
}
async function check(key){
 let civ
 try{civ={key,...(await import(pathToFileURL(path.resolve('civs',key,'civ.mjs')))).default}}
 catch(e){
  let at=''
  try{const r=spawnSync(process.execPath,['--check','civs/'+key+'/civ.mjs'],{encoding:'utf8'});at=(r.stderr.match(/civ\.mjs:(\d+)/)||[])[1]||''}catch{}
  console.log(`\n${key}: civ.mjs cannot be read${at?', line '+at:''}: ${e.message}\n  Usually a missing comma, quote or bracket just before that line.`);return false
 }
 const text=fs.readFileSync('civs/'+key+'/civ.mjs','utf8')
 const [{planOf},{types,nations,builtIn},{pictured,modelled,people}]=[await import('./civ_plan.mjs'),await import('../engine/sim.mjs'),await import('./kit.mjs')]
 const ids=f=>Object.values(types).filter(f).map(d=>d.k)
 const roles={pictured:ids(pictured),modelled:ids(modelled),people}
 const plan=planOf(civ,types,roles,nations.slice(0,builtIn).map(n=>n[0])),wrong=plan.wrong
 if(/^\s*import\s/m.test(text))wrong.push('civ.mjs must not import anything: the game packs it as a single file')
 const {place}=await import('./stages.mjs'),{readGlb}=await import('./glb.mjs'),{createRequire}=await import('node:module')
 const require=createRequire(path.resolve('vehicle-models/tools/package.json')),THREE=require('three'),{createCanvas,Image}=require('@napi-rs/canvas'),{PNG}=require('pngjs')
 const seen=new Set(),each=(list,test)=>{for(const c of list)if(!seen.has(c.path)&&fs.existsSync(c.path)){seen.add(c.path);try{test(c)}catch(e){wrong.push(c.path.split('/').slice(2).join('/')+': '+e.message.replace(/^civs\/\S+ /,''))}}}
 each(Object.values(plan.models).map(c=>({...c,path:`civs/${key}/models/${c.file}.glb`})),c=>readGlb(c.path,{THREE,createCanvas,Image}))
 each(Object.values(plan.buildings).flat().map(c=>({...c,path:`civs/${key}/buildings/${c.file}.png`})),c=>{const im=PNG.sync.read(fs.readFileSync(c.path));place(im,3,c.lot&&{width:c.lot[0],x:c.lot[1],y:c.lot[2]});if(im.width<200)throw Error('only '+im.width+' pixels wide. Use 512 or more')})
 if(fs.existsSync(`civs/${key}/flag.png`))each([{path:`civs/${key}/flag.png`}],c=>{const im=PNG.sync.read(fs.readFileSync(c.path));if(im.width<im.height)throw Error('a flag is wider than it is high')})
 console.log(`\n${civ.name||key}`)
 if(wrong.length){console.log(wrong.map(s=>'  FIX  '+s).join('\n'));return false}
 const rest=l=>l.length>12?l.slice(0,8).join(', ')+` and ${l.length-8} more`:l.join(', ')
 const made=(label,mine,all)=>console.log(`  ${label.padEnd(10)} ${String(mine.length).padStart(2)} of ${all.length} its own${mine.length&&mine.length<all.length?'. Not yet: '+rest(all.filter(k=>!mine.includes(k))):''}`)
 made('Soldiers',Object.keys(plan.looks),people);made('Vehicles',Object.keys(plan.models),roles.modelled);made('Buildings',Object.keys(plan.buildings),roles.pictured);made('Names',Object.keys(civ.names||{}),ids(d=>!d.tech))
 // Strength in points: what is good for the player counts up, what is bad down.
 let sum=0
 for(const {who,...by} of civ.bonuses||[]){const wide=[who].flat().some(k=>['everything','units','buildings'].includes(k))?3:1;for(const [k,n] of Object.entries(by))sum+=(['cost','buildTime','reload'].includes(k)?-n:n)*wide}
 for(const n of Object.values(civ.perks||{}))sum+=n===true?15:n
 console.log(`  Strength   ${sum>0?'+':''}${sum}${sum>45?'. That is a lot: add a weakness or two, or nobody will want to play against it':sum<-10?'. That is weak: add a bonus':''}`)
 console.log('  Ready');return true
}
// Building the art rewrites some files that belong to the game. They are put back
// before anything is fetched or shared; the next build writes them again.
const BRANCH='custom-civs'
function tidy(){
 const r=spawnSync('git',['branch','--show-current'],{encoding:'utf8'})
 if(r.error||r.status)stop('This needs git and a copy of the game made with git clone. See civs/README.md')
 if(r.stdout.trim()!==BRANCH)stop('You are on the branch "'+r.stdout.trim()+'". Civs live on "'+BRANCH+'": git switch '+BRANCH)
 run('git',['checkout','--quiet','HEAD','--','ROSTER.md','data/atlas*.json','data/models.json','engine/mounts.mjs'])
}
const fetched=()=>run('git',['pull','--no-rebase','--no-edit','--quiet','origin',BRANCH])

if(what==='new'){
 if(!name)stop('Give it a name: node tools/civ.mjs new "Pirates"')
 const key=slug(name),dir='civs/'+key
 if(!/^[a-z]/.test(key))stop('The name must start with a letter')
 if(name.length>18)stop('Use at most 18 letters')
 if(fs.existsSync(dir))stop(dir+' exists already')
 fs.mkdirSync(dir+'/models',{recursive:true});fs.mkdirSync(dir+'/buildings')
 fs.writeFileSync(dir+'/civ.mjs',fs.readFileSync('civs/_template/civ.mjs','utf8').replaceAll("'NAME'",JSON.stringify(name)).replace('// NAME.','// '+name+'.'))
 console.log(`Made ${dir}/. Open ${dir}/civ.mjs in a text editor and change what you like, then:\n  node tools/civ.mjs check ${key}\n  node tools/civ.mjs look ${key}`)
}else if(what==='check'){
 tools()
 const keys=name?[pick()]:folders();let good=true
 for(const k of keys)good=await check(k)&&good
 process.exit(good?0:1)
}else if(what==='look'){
 tools();const key=pick()
 if(!await check(key))process.exit(1)
 if(!fs.existsSync('art/shared.png')&&!fs.existsSync('data/kit-meshes.bin')&&!fs.readdirSync('.').includes('.bake')){console.log('\nFirst run: building the shared art. This takes a few minutes, once.');run(process.execPath,['tools/bake.mjs'],{NATIONS:'none'})}
 console.log('\nBuilding '+key+' ...')
 run(process.execPath,['tools/bake_civ.mjs',key])
 const {page}=await import('./civ_page.mjs'),file=page(key)
 console.log('\nOpen this in a browser: '+path.resolve(file))
}else if(what==='share'){
 tools();const key=pick(),folder='civs/'+key
 if(!await check(key))stop('\nFix that first, then share it.')
 tidy()
 run('git',['add','--',folder])
 if(spawnSync('git',['diff','--cached','--quiet','--',folder]).status)run('git',['commit','--quiet','-m','Update the civ '+key,'--',folder])
 fetched();run('git',['push','--quiet','origin',BRANCH])
 console.log('\nShared. The others get it with: node tools/civ.mjs update')
}else if(what==='update'){
 tidy();fetched()
 console.log('Up to date. Civs here: '+folders().join(', ')+'\nPlay with: node tools/civ.mjs play')
}else if(what==='play'){
 tools()
 for(const k of folders())if(!await check(k))stop('\nFix civs/'+k+' first.')
 const windows=os.platform()==='win32'
 // The game starts its engine with the Node beside it on Windows.
 if(windows&&!fs.existsSync('engine/node.exe'))fs.copyFileSync(process.execPath,'engine/node.exe')
 // Windows unpacks Godot into a folder that is itself called Godot_..._win64.exe.
 // Only its console version is sure to answer --version there.
 const look=d=>{try{return fs.readdirSync(d,{withFileTypes:true}).filter(f=>/^godot/i.test(f.name)).flatMap(f=>{
  const at=path.join(d,f.name)
  if(/\.app$/i.test(f.name))return [at+'/Contents/MacOS/Godot']
  return f.isDirectory()?look(at):/(\.exe|x86_64|arm64)$/i.test(f.name)?[at]:[]
 }).sort((a,b)=>/console/i.test(b)-/console/i.test(a))}catch{return []}}
 const nearby=[root,path.join(os.homedir(),'Downloads'),path.join(os.homedir(),'Desktop'),'/Applications'].flatMap(look)
 const godot=[process.env.GODOT,'godot','godot4',...nearby].filter(Boolean).find(g=>{const r=spawnSync(g,['--version'],{encoding:'utf8',timeout:20000});return !r.error&&/^4\.8/m.test(r.stdout.trim())})
 if(!godot)stop('\nGodot 4.8 was not found. Download it from https://godotengine.org/download, unpack it into this folder or your Downloads, and run this again.')
 console.log('\nBuilding the art. The first time takes a while; later only what you changed.')
 run(process.execPath,['tools/bake.mjs'])
 run(godot,['--headless','--import'])
 console.log('\nStarting. Pick your civ in the nation list of Single Player.')
 run(godot,[])
}else if(what==='ids'){
 const {types}=await import('../engine/sim.mjs'),{groups,stats,perks,specials}=await import('../engine/civs.mjs'),{hats,weapons}=await import('./figure.mjs')
 const all=Object.values(types).filter(d=>!d.tech),show=(t,l)=>console.log(`\n${t}\n`+l.map(d=>`  ${d.k.padEnd(13)}${d.name}`).join('\n'))
 show('UNITS',all.filter(d=>!d.b));show('BUILDINGS',all.filter(d=>d.b))
 for(const [t,l] of [['GROUPS (for who:)',Object.keys(groups)],['BONUSES',Object.keys(stats)],['PERKS',Object.keys(perks)],['SPECIAL UNITS',specials],['HATS',hats],['WEAPONS',weapons]])console.log(`\n${t}\n  ${l.join(', ')}`)
}else stop(fs.readFileSync('tools/civ.mjs','utf8').split('\n').filter(l=>l.startsWith('//')).map(l=>l.slice(3)).join('\n'))
