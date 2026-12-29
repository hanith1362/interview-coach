import os;ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
import re,json,io,contextlib,traceback
L=[];c=None;cur=None
slug=lambda s:re.sub(r'^-|-$','',re.sub(r'[^a-z0-9]+','-',s.lower()))
for f in ['py1','py2']:
    for line in open(ROOT+f'content/{f}.txt').read().split('\n'):
        m=re.match(r'^@ (\w)\|([^|]+)\|(.+)$',line)
        if m: c={'id':'py-'+slug(m[3]),'lv':m[1],'tag':m[2],'title':m[3]};L.append(c);cur=None;continue
        if c is None: continue
        if line in('py:','c:'): cur=line[:-1];c[cur]='';continue
        m=re.match(r'^(p|x|n): (.*)$',line)
        if m and cur!='py' or (m and cur=='py' and not line.startswith(' ')): cur=None;c[m[1]]=m[2];continue
        if cur: c[cur]+=line+'\n'
bad=0
def show(v):
    return v.to_string() if hasattr(v,'to_string') else repr(v)
for e in L:
    e['py']=e['py'].strip();calls=[x for x in e['c'].strip().split('\n') if x];del e['c'];e['calls']=calls
    try:
        ns={};exec(e['py'],ns);e['out']=[show(eval(k,ns)) for k in calls]
        m=re.findall(r'^def solve\(.*\):',e['py'],re.M);e['start']=('\n'.join(re.findall(r'^(?:import|from) .*$',e['py'],re.M))+'\n\n'+m[-1]+'\n    # your code here\n    pass\n').strip()
        print(e['title'],'=>',' ;; '.join(o.replace('\n',' / ') for o in e['out']))
    except Exception: bad+=1;print('ERR',e['title']);traceback.print_exc()
    for k in 'pxn':
        if k not in e: bad+=1;print('MISSING',k,e['title'])
print(len(L),'ids',len({e['id'] for e in L}),'bad',bad)
open(ROOT+'docs/python.json','w').write('[\n'+',\n'.join(json.dumps(e) for e in L)+'\n]')
