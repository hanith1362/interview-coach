import {createRequire} from 'module';import fs from 'fs';import {parseSql} from './parse_sql.mjs';
const ROOT=new URL('..',import.meta.url).pathname;const require=createRequire(import.meta.url);const init=require('sql.js/dist/sql-asm.js');
const SQL=await init();const schema=fs.readFileSync(ROOT+'content/schema.sql','utf8');
const L=parseSql([ROOT+'content/sql1.txt',ROOT+'content/sql2.txt']);
const run=q=>{const d=new SQL.Database();d.run(schema);const r=d.exec(q);d.close();return r.at(-1)};
let bad=0;const ids=new Set();const tabs=[...schema.matchAll(/CREATE TABLE (\w+)/g)].map(m=>m[1]);
for(const e of L){if(ids.has(e.id)){console.log('DUP',e.id);bad++}ids.add(e.id);
 for(const k of ['p','sql','x','n'])if(!e[k]){console.log('MISSING',k,e.title);bad++}
 try{const r=run(e.sql);if(!r)throw Error('no result');e.out={c:r.columns,r:r.values};
 e.tabs=tabs.filter(t=>new RegExp('\\b'+t+'\\b').test(e.sql));
 if(e.alt){const a=run(e.alt);if(JSON.stringify(a.values)!=JSON.stringify(r.values)){console.log('ALT DIFF',e.title,JSON.stringify(a.values),JSON.stringify(r.values));bad++}}
 if(process.argv[2])console.log(`${e.title} => ${r.columns.join('|')} :: ${r.values.map(v=>v.join('|')).join(' ; ')}`)
 }catch(x){console.log('ERR',e.title,x.message);bad++}}
console.log(L.length,'exercises',bad,'problems');
fs.writeFileSync(ROOT+'docs/sql.json','[\n'+L.map(e=>JSON.stringify(e)).join(',\n')+'\n]');
{const db=new SQL.Database();db.run(schema);fs.writeFileSync(ROOT+'docs/tables.json','[\n'+tabs.map(t=>{const r=db.exec('SELECT * FROM '+t)[0];return JSON.stringify({name:t,c:r.columns,r:r.values})}).join(',\n')+'\n]')}
