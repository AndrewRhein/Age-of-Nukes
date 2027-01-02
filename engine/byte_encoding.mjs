// Encode internal byte arrays directly. The view exists only during this
// synchronous call: the returned immutable string never aliases the source.
// Retain Buffer.from's original copying behavior for other input types.
export function byteBase64(a){
 if(ArrayBuffer.isView(a)&&a.buffer instanceof ArrayBuffer){
  const proto=Object.getPrototypeOf(a)
  if(proto===Buffer.prototype)return Buffer.prototype.toString.call(a,'base64')
  if(proto===Uint8Array.prototype)return Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64')
 }
 return Buffer.from(a).toString('base64')
}
