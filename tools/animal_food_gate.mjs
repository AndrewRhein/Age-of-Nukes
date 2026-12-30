import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'animal-food-native-'))
try{
 for(const part of ['data','config','cache'])mkdirSync(join(dir,part))
 const env={...process.env,CIVS:'none',XDG_DATA_HOME:join(dir,'data'),XDG_CONFIG_HOME:join(dir,'config'),XDG_CACHE_HOME:join(dir,'cache'),AON_ANIMAL_FOOD_NATIVE_FIXTURE:join(dir,'actual.json')}
 assert.equal(spawnSync(process.execPath,['tools/animal_food_bridge_test.mjs'],{env,stdio:'inherit',timeout:180000}).status,0,'actual local TCP animal food')
 assert.equal(spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/animal_food_registry_test.gd'],{env,stdio:'inherit',timeout:60000}).status,0,'native visible-only registry and asset gate')
}finally{rmSync(dir,{recursive:true,force:true})}
