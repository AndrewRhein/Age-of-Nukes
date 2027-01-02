// Compressed actual predecessor saves, verified against their immutable manifest.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
const dir=new URL('./fixtures/civilian-pc323/',import.meta.url)
export const manifest=JSON.parse(readFileSync(new URL('manifest.json',dir),'utf8'))
assert.equal(manifest.source,'5aa53a59b9543166538fa3af76e6f02d9879d4dc')
assert.equal(manifest.tree,'4ea476b9235711d771df5371bae54e1ec6900954')
assert.equal(manifest.node,'v22.17.0')
const hash=b=>createHash('sha256').update(b).digest('hex')
export function savedBytes(row){
 const {file,gzipSha256,sha256,bytes}=row.save
 assert.match(file,/^(building|scout)-[0-8]\.save\.gz$/)
 const packed=readFileSync(new URL(file,dir));assert.equal(hash(packed),gzipSha256)
 const data=gunzipSync(packed);assert.equal(data.length,bytes);assert.equal(hash(data),sha256)
 return data
}
