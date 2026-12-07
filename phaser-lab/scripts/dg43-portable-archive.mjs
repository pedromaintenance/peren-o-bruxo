/** QA-only portable lossless archive. NOT imported by the game or a new save schema.
 * Bound both compressed transport and expansion. Integrity is not authenticity.
 */
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
export const ARCHIVE_SCHEMA='peren.dg43.archive.QA_ONLY.v1';
export const TRANSPORT_LIMIT=2_000_000,EXPANSION_LIMIT=16_000_000;
const need=(x,m)=>{if(!x)throw Error(m)};
const sha=b=>createHash('sha256').update(b).digest('hex');
const utf8=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
function checkJSON(raw){
 const x=JSON.parse(raw);need(x?.schema===2&&Number.isSafeInteger(x.revision)&&x.revision>=0&&x.character&&x.ledger,'Envelope Phaser v2 requerido.');
 return x;
}
export function packArchive(raw){
 need(typeof raw==='string','Texto inválido.');
 const bytes=Buffer.from(raw,'utf8');need(bytes.length<=EXPANSION_LIMIT,'Limite de expansão.');
 need(utf8(bytes)===raw,'Texto UTF-8 inválido.');
 checkJSON(raw);
 const compressed=gzipSync(bytes,{level:9});
 const out=JSON.stringify({schema:ARCHIVE_SCHEMA,codec:'gzip+base64',bytes:bytes.length,sha256:sha(bytes),payload:compressed.toString('base64')});
 need(Buffer.byteLength(out)<=TRANSPORT_LIMIT,'Limite de transporte.');
 return out;
}
export function unpackArchive(text){
 need(typeof text==='string'&&Buffer.byteLength(text)<=TRANSPORT_LIMIT,'Limite de transporte.');
 const a=JSON.parse(text);
 need(a&&Object.keys(a).sort().join(',')==='bytes,codec,payload,schema,sha256'&&a.schema===ARCHIVE_SCHEMA&&a.codec==='gzip+base64','Contrato de arquivo inválido.');
 need(Number.isSafeInteger(a.bytes)&&a.bytes>0&&a.bytes<=EXPANSION_LIMIT&&typeof a.sha256==='string'&&/^[a-f0-9]{64}$/.test(a.sha256),'Limite ou digest inválido.');
 need(typeof a.payload==='string'&&/^[A-Za-z0-9+/]+={0,2}$/.test(a.payload),'Base64 inválido.');
 const zip=Buffer.from(a.payload,'base64');need(zip.toString('base64')===a.payload,'Base64 não canônico.');
 const bytes=gunzipSync(zip,{maxOutputLength:a.bytes});
 need(bytes.length===a.bytes&&sha(bytes)===a.sha256,'Digest ou tamanho divergente.');
 const raw=utf8(bytes);checkJSON(raw);return raw;
}
