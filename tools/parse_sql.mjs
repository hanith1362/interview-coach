import fs from 'fs';
export function parseSql(files){const out=[];let c,cur=null;const push=()=>{if(c){for(const k of ['sql','alt','sf'])if(c[k])c[k]=c[k].trim();out.push(c)}};
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
for(const f of files)for(const line of fs.readFileSync(f,'utf8').split('\n')){
 let m;
 if(m=line.match(/^@ (\w)\|([^|]+)\|(.+)$/)){push();c={id:'sql-'+slug(m[3]),lv:m[1],tag:m[2],title:m[3]};cur=null;continue}
 if(!c)continue;
 if(m=line.match(/^(sql|alt|sf):$/)){cur=m[1];c[cur]='';continue}
 if(m=line.match(/^(p|x|n): (.*)$/)){cur=null;c[m[1]]=m[2];continue}
 if(cur)c[cur]+=line+'\n';
}push();return out}
