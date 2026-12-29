import os;ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
import re,json
C=ROOT+'content/';S=ROOT+'docs/'
slug=lambda s:re.sub(r'^-|-$','',re.sub(r'[^a-z0-9]+','-',s.lower()))[:70].strip('-')
topics=[];ids=set();errs=[]
def uid(i):
    if i in ids: errs.append('dup '+i)
    ids.add(i);return i
for f in ['t1','t2','t3','t4','t5','t6','addc','x']:
    t=None;cur=None;code=None
    for ln,line in enumerate(open(C+f+'.txt').read().split('\n'),1):
        if code is not None:
            if line=='```': tgt=cur if cur is not None else t; tgt.setdefault('code',[]).append([lang,'\n'.join(code)]);code=None
            else: code.append(line)
            continue
        if line.startswith('```'): lang=line[3:];code=[];continue
        m=re.match(r'^# (\w+)\|([^|]+)\|(.+)$',line)
        if m: t={'id':m[1],'name':m[2],'group':m[3],'C':[],'Q':[],'X':[]};topics.append(t);cur=None;continue
        m=re.match(r'^# (\w+)$',line)
        if m: t=next(x for x in topics if x['id']==m[1]);cur=None;continue
        m=re.match(r'^## ([CQX]) (.+)$',line)
        if m:
            p=m[2].split('|')
            if m[1]=='C': cur={'title':p[0],'lv':p[1],'imp':p[2]}
            else: cur={'title':'|'.join(p[1:]),'lv':p[0]}
            cur['id']=uid(f"{t['id']}-{m[1].lower()}-{slug(cur['title'])}");t[m[1]].append(cur);continue
        m=re.match(r'^(\w+): (.*)$',line)
        if m: (cur if cur is not None else t)[m[1]]=m[2];continue
        if line.strip(): errs.append(f'{f}:{ln} {line[:60]}')
for t in topics:   # follow-up questions of each main question: f holds "Question? Answer", g1 and g2 hold "Question || Answer"
    for q in t['Q']:
        i=q.get('f','').find('? ');g=[[q['f'][:i+1],q['f'][i+2:]]] if i>0 else []
        q['g']=g+[[y.strip() for y in q.pop(k).split(' || ')] for k in('g1','g2') if k in q]
        if len(q['g'])<3 or any(len(y)!=2 for y in q['g']): errs.append(q['id']+' needs 3 follow-ups')
        if 'i' not in q: errs.append(q['id']+' missing i')
need={'C':'stewm','Q':'sbtevfm'}
for t in topics:
    for k in ['what','why','how','core','terms','pros','cons','uses','flow']:
        if k not in t: errs.append(t['id']+' missing '+k)
    for k,n in need.items():
        for x in t[k]:
            for a in n:
                if a not in x: errs.append(f"{x['id']} missing {a}")
    for x in t['X']:
        if 'code' not in x: errs.append(x['id']+' code')
A={}
for f in ['add1','add2','add3','add4','add5']:
    a=None
    for ln,line in enumerate(open(C+f+'.txt').read().split('\n'),1):
        m=re.match(r'^# (\w+)$',line)
        if m: a=A.setdefault(m[1],{'V':[],'S':[],'K':[],'tips':[]});continue
        m=re.match(r'^(v|p|k|tip): (.*)$',line)
        if not m:
            if line.strip(): errs.append(f'{f}:{ln} {line[:50]}')
            continue
        x=[y.strip() for y in m[2].split(' || ')]
        n={'v':4,'p':4,'k':3,'tip':1}[m[1]]
        if len(x)!=n: errs.append(f'{f}:{ln} parts {len(x)} {line[:60]}');continue
        if m[1]=='v': a['V'].append({'title':x[0],'d':x[1],'a':x[2],'b':x[3]})
        if m[1]=='p': a['S'].append({'title':x[0],'s':x[1],'do':x[2],'l':x[3]})
        if m[1]=='k': a['K'].append({'title':x[1],'lv':x[0],'s':x[2]})
        if m[1]=='tip': a['tips']=[y.strip() for y in x[0].split('|')]
for t in topics:
    a=A.get(t['id'])
    if not a: errs.append('no add '+t['id']);continue
    for kk,c in [('V','v'),('S','s'),('K','k')]:
        for o in a[kk]: o['id']=uid(f"{t['id']}-{c}-{slug(o['title'])}")
    t.update(a)
t=None
for line in open(C+'trouble.txt').read().split('\n'):
    if line.startswith('# '): t=next(x for x in topics if x['id']==line[2:]);t['R']=[];t['F']=[];continue
    if not line.strip(): continue
    x=[y.strip() for y in line[3:].split(' || ')]
    if line[:2]=='r:' and len(x)==3: t['R'].append({'id':uid(f"{t['id']}-r-{slug(x[0])}"),'title':x[0],'c':x[1],'fx':x[2]})
    elif line[:2]=='f:' and len(x)==2: t['F'].append({'id':uid(f"{t['id']}-f-{slug(x[0])}"),'title':x[0],'s':x[1]})
    else: errs.append('trouble '+line[:60])
for t in topics:
    if len(t.get('R',[]))<4 or len(t.get('F',[]))<4: errs.append('trouble missing '+t['id'])
ps=json.load(open(C+'ps.json'))
pt=next(t for t in topics if t['id']=='pyspark')
for e in ps: pt['X'].append({'id':uid(e['id']),'title':e['title'],'lv':e['lv'],'p':e['p'],'code':[['python',e['code']]],'t':e['x'],'o':e['n'],'out':e['out'],'tag':e['tag']})
def blocks(fn):
    out=[];c=None
    for line in open(C+fn).read().split('\n'):
        if line.startswith('# '): c={'head':line[2:].split('|')};out.append(c);continue
        m=re.match(r'^(\w+): (.*)$',line)
        if m and c is not None:
            if m[1]=='q': c.setdefault('q',[]).append([x.strip() for x in m[2].split('||')])
            else: c[m[1]]=m[2]
        elif c is not None and re.match(r'^\d\|',line): c.setdefault('w',[]).append(line.split('|'))
        elif line.strip(): errs.append(fn+' '+line[:60])
    return out
P=[]
for b in blocks('projects.txt'):
    h=b.pop('head');p=dict(zip(['id','title','kind','proof','when','stack'],h));p.update(b)
    p['q']=[{'id':uid(f"p-{p['id']}-{slug(q[0])}"),'title':q[0],'v':q[1]} for q in p['q']]
    for k in 'biz obj ind val flow tech impl mine gaps p30 p60 p120 star'.split():
        if k not in p: errs.append(p['id']+' '+k)
    P.append(p)
for x in blocks('proj3.txt'):
    p=next(p for p in P if p['id']==x['head'][0])
    if 'p120' in x: p['p120']=x['p120']
    p['p300']=[[y.strip() for y in x[k].split(' | ',1)] for k in ['t1','t2','t3','t4','t5','t6','u1','u2','u3','u4','t7'] if k in x]
    p['q']+=[{'id':uid(f"p-{p['id']}-{slug(q[0])}"),'title':q[0],'v':q[1],'fu':1} for q in x['q']]
for p in P:
    lead='Start with the one-minute version, then add: '
    if p['p120'].startswith(lead): p['p120']=p['p60']+' '+p['p120'][len(lead):]
    if p['id']=='otherprojects': p['p120']=p['p60']
PX={x['head'][0]:x for x in blocks('proj2.txt')}
for p in P:
    x=PX[p['id']]
    for k in 'req src ingest trans model dq orch mon sec perf chal impact'.split():
        if k not in x: errs.append(p['id']+' '+k)
        else: p['x_'+k]=x[k]
FIT={}   # project id -> topics, for your own projects
for p in P: p['fit']=FIT.get(p['id'],[])
SD=[]
for b in blocks('sysdesign.txt'):
    h=b.pop('head');SD.append({'id':uid('sd-'+h[0]),'title':h[1],**b})
    for k in 'ask req flow df tech store proc err mon sec scale cost trade'.split():
        if k not in b: errs.append(h[0]+' '+k)
BH=[]
for b in blocks('behavioral.txt'):
    h=b.pop('head');b['g']=b.pop('q',[]);BH.append({'id':uid('bh-'+slug(h[0])),'title':h[0],**b})
RM={b['head'][0]:{'name':b['head'][1],'w':b['w']} for b in blocks('roadmap.txt')}
EO=json.load(open(C+'ex_out.json'))
for e in json.load(open(C+'ex.json')):
    t=next(t for t in topics if t['id']==e['topic']);o={'id':uid(f"{t['id']}-x-{slug(e['title'])}"),'title':e['title'],'lv':e['lv'],'p':e['p'],'code':e['code'],'t':e['t'],'o':e['o']}
    if e['run']=='none': o['ex']=e['ex']
    else: o['out']=EO[e['title']]
    t['X'].append(o)
OU=dict(b.split('\n',1) for b in open(C+'outs.txt').read().strip().split('\n===\n'))
for t in topics:
    for x in t['X']:
        if x['title'] in OU: x['ex']=OU.pop(x['title'])
errs+=['out '+k for k in OU]
LN={};cur=None
EXIDS={x['id'] for t in topics for x in t['X']}|{x['id'] for f in('sql.json','python.json') for x in json.load(open(S+f))}
SRC={x['id']:'\n'.join(c for _,c in x['code']) for t in topics for x in t['X']};SRC.update({x['id']:x.get('sql') or x.get('py') for f in('sql.json','python.json') for x in json.load(open(S+f))})
for l in open(C+'lines.txt').read().strip().split('\n'):
    if l.startswith('# ') and ' || ' not in l:
        cur=l[2:];LN[cur]=[]
        if cur not in EXIDS: errs.append('lines: no example '+cur)
        continue
    a,_,z=l.partition(' || ');LN[cur].append([a,z])
    if a not in SRC.get(cur,a): errs.append('lines: not in the code of '+cur+': '+a)
for t in topics:
    for q in t['Q']:
        if 'ex' in q and q['ex'] not in EXIDS: errs.append(q['id']+' unknown example '+q['ex'])
# diagrams: @map (boxes to tap), @cmp (side by side), @tree (decisions), @time (order of events), @er (tables)
def diagram(l,where):
    k,x=re.match(r'@(\w+) (.*)',l).groups()
    if k=='map':
        p=[y.strip() for y in x.split(' | ')]
        if len(p)!=3: errs.append(f'{where}: @map needs title | boxes | text');return None
        return {'k':'map','t':p[0],'r':[[z.strip() for z in y.split(' & ')] for y in p[1].split(' > ')],'x':p[2],'n':{}}
    x,_,ex=x.partition(' || ');p=[y.strip() for y in x.split(' | ')]
    if not ex: errs.append(f'{where}: diagram without an explanation: {p[0]}')
    if k=='cmp': return {'k':k,'t':p[0],'x':ex,'c':[[y.split(': ',1)[0],[z.strip() for z in y.split(': ',1)[1].split(' > ')]] for y in p[1:]]}
    if k=='tree':
        L=[y.split(' -> ') for y in p[1:]]
        if any(len(y)!=2 for y in L): errs.append(f'{where}: @tree needs Question? -> Answer in {p[0]}')
        return {'k':k,'t':p[0],'x':ex,'c':L}
    if k=='time': return {'k':k,'t':p[0],'x':ex,'c':[y.split(': ',1) for y in p[1:]]}
    if k=='er': return {'k':k,'t':p[0],'x':ex,'r':[[re.match(r'(\w+)\((.*)\)$',z.strip()).groups() for z in y.split(' & ')] for y in p[1].split(' > ')]}
    errs.append(f'{where}: unknown diagram {k}')
def node(l,d,where):
    p=[y.strip() for y in l[3:].split(' || ')]
    if d is None or d['k']!='map' or len(p)!=7: errs.append(f'{where}: box needs 6 texts, has {len(p)-1}: {l[:50]}');return
    if p[0] not in [y for r in d['r'] for y in r]: errs.append(f'{where}: box is not in the drawing: {p[0]}')
    d['n'][p[0]]=['' if y=='-' else y for y in p[1:]]
def dcheck(d,where):
    if d and d['k']=='map':
        for y in (y for r in d['r'] for y in r):
            if y not in d['n']: errs.append(f'{where}: no text for the box {y}')
# full lessons
import glob,hashlib
COURSE=[('Start here',['foundations','sql','sqlpatterns','databases','python','linuxgit']),('Build pipelines',['etl','modeling','cdc','quality','airflow','dbt']),('Large data and streams',['spark','pyspark','kafka','streaming','delta','databricks','architecture']),('Cloud platforms',['snowflake','aws','azure','fabric','cloudwh','gcp']),('Analytics',['analyst','excel','powerbi','viz','stats','finance']),('AI and machine learning',['ml','dl','genai','ai','frameworks','langchain','langgraph','agentfw','lc','llmeval','mlops']),('Healthcare and clinical',['healthcare','research','sdtm','clinicalr','sas','rwe']),('Engineering foundations',['transactions','plans','distributed','network','formats','containers','cicd','observe','security']),('Before the interview',['numbers','dbxcert'])]
RUN=json.load(open(C+'lessons_out.json'));LES={}
LANG={'py':'python','spark':'python','bash':'shell','text':'text'}
for fn in sorted(glob.glob(C+'lesson-*.txt')):
    for part in re.split(r'^# (?=\w+ \| )',open(fn).read(),flags=re.M)[1:]:
        head,rest=part.split('\n',1);lid,title=head.split(' | ',1);h=lid;B=[];L=rest.split('\n');i=0
        while i<len(L):
            l=L[i]
            if l.startswith('```'):
                j=i+1
                while L[j]!='```': j+=1
                lang=l[3:];code='\n'.join(L[i+1:j]);i=j+1
                if lang.endswith('!'):
                    lang=lang[:-1];h=hashlib.sha1((h+lang+code+'\n').encode()).hexdigest()[:12]
                    if h not in RUN: errs.append(f'lesson {lid}: run tools/run_lessons.py again, no output for: {code[:50]}')
                    B.append(['c',LANG.get(lang,lang),code,RUN.get(h)])
                else: B.append(['c',LANG.get(lang,lang),code])
                continue
            if l.startswith('@n '): node(l,B[-1][1] if B and B[-1][0]=='d' else None,'lesson '+lid);i+=1;continue
            if l.startswith('@'): B.append(['d',diagram(l,'lesson '+lid)]);i+=1;continue
            m=re.match(r'(## |- |\d+\. |> |! |= |\|)(.*)',l)
            if not l.strip(): pass
            elif not m: B.append(['p',l])
            else:
                k,x=m[1],m[2]
                if k=='## ': B.append(['h',x])
                elif k=='> ': B.append(['f',x])
                elif k=='! ': B.append(['w',x])
                elif k=='= ': B.append(['k',x])
                elif k=='|':
                    row=[y.strip() for y in x.strip().strip('|').split('|')]
                    if x.strip().startswith('|'): row=['']+row
                    if B and B[-1][0]=='t' and i and L[i-1].startswith('|'): B[-1][1].append(row)
                    else: B.append(['t',[row]])
                else:
                    t='u' if k=='- ' else 'o'
                    if B and B[-1][0]==t and i and re.match(r'- |\d+\. ',L[i-1]): B[-1][1].append(x)
                    else: B.append([t,[x]])
            i+=1
        for x in B:
            if x[0]=='d': dcheck(x[1],'lesson '+lid)
            if x[0]=='t' and len({len(r) for r in x[1]})>1: errs.append(f'lesson {lid}: table with different columns: {x[1][0]}')
        if not B or B[-1][0]!='k': errs.append(f'lesson {lid}: the last line must start with =')
        LES[lid]={'id':'les-'+lid,'title':title,'min':max(3,round(len(rest.split())/170)),'b':B}
for g,ids in COURSE:
    for x in ids:
        if x not in LES: errs.append('course: no lesson '+x)
errs+=['lesson not in the course: '+x for x in LES if x not in {y for _,z in COURSE for y in z}]+['topic without a lesson: '+t['id'] for t in topics if t['id'] not in LES]
# chapters of each topic handbook
HB={}
for fn in sorted(glob.glob(C+'hb-*.txt')):
    for part in re.split(r'^# (?=\w+$)',open(fn).read(),flags=re.M)[1:]:
        tid,rest=part.split('\n',1);h={'id':tid,'alt':[],'biz':[],'ba':[],'adv':[],'c':[],'doc':[],'d':[]};HB[tid]=h;w='handbook '+tid
        for l in rest.split('\n'):
            if not l.strip(): continue
            if l.startswith('@n '): node(l,h['d'][-1] if h['d'] else None,w);continue
            if l.startswith('@'): h['d'].append(diagram(l,w));continue
            k,_,x=l.partition(': ');k=k.rstrip(':');x=x.strip()
            if k in('made','who','l3'): h[k]=x
            elif k=='know': h['know']=[y.strip() for y in x.split(',') if y.strip()]
            elif k=='alt': h['alt']=[y.split(': ',1) for y in x.split(' | ')]
            elif k=='like': h['like']=x.split(' || ')
            elif k=='doc': h['doc'].append(x.split(' | '))
            elif k in('biz','adv','c','ba'):
                v=x.split(' || ');h[k].append(v)
                if len(v)!={'biz':2,'adv':2,'c':2,'ba':4}[k]: errs.append(f'{w}: {k} has {len(v)} parts: {x[:50]}')
            else: errs.append(f'{w}: unknown line {l[:40]}')
        for k in('made','who','l3','like','alt','biz','ba','adv','c','doc','d'):
            if not h.get(k): errs.append(f'{w}: missing {k}')
        if len(h.get('like',[]))!=2: errs.append(f'{w}: the comparison needs its limit')
        if any(len(y)!=2 for y in h['alt']+h['doc']): errs.append(f'{w}: alt or doc')
        for d in h['d']: dcheck(d,w)
        for k in h.get('know',[]):
            if k not in LES: errs.append(f'{w}: know: no lesson {k}')
errs+=['no handbook for '+t['id'] for t in topics if t['id'] not in HB]+['handbook without topic: '+x for x in HB if x not in {t['id'] for t in topics}]
INC=[]
for part in re.split(r'^# ',open(C+'incidents.txt').read(),flags=re.M)[1:]:
    head,rest=part.split('\n',1);t,title=head.split(' | ');o={'id':'in-'+slug(title),'title':title,'topic':t}
    for l in rest.strip().split('\n'): k,_,x=l.partition(': ');o[k]=x
    INC.append(o);errs+=[f'incident {title}: missing {k}' for k in('sym','cause','look','fix','prev','say') if not o.get(k)]
    if t not in {y['id'] for y in topics}: errs.append('incident topic '+t)
def dump(n,L): open(S+n,'w').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False) for x in L)+'\n]')
DM=[]
for l in open(C+'domains.txt').read().split('\n# '):
    x=l.lstrip('# ').strip().split('|');DM.append({'name':x[0],'topics':x[1].split(','),'k':x[2:]})
T0={t['id'] for t in topics};SDI={d['id'][3:] for d in SD};RO=json.load(open(C+'roles.json'));LB=json.load(open(C+'library.json'))
for g in RO['groups']:
    for r in g['roles']: errs+=[r['id']+' topic '+x for x in r['topics'] if x not in T0]+[r['id']+' design '+x for x in r['design'] if x not in SDI]
errs+=['library '+v for v in LB.values() if v.split('-')[0] not in T0]
import datetime
VER={'version':open(ROOT+'VERSION').read().strip(),'content':datetime.date.today().isoformat()}
open(S+'catalog.json','w').write(json.dumps({'open':1,'version':VER,'roles':RO['groups'],'library':LB,'domains':DM,'lines':LN,'patterns':json.load(open(C+'patterns.json'))},ensure_ascii=False))
# deep explanations of the main questions: content/deep-*.txt
import glob as _g
QQ={q['id']:q for t in topics for q in t['Q']};seen=set()
for f in sorted(_g.glob(C+'deep-*.txt')):
    for part in re.split(r'^# ',open(f).read(),flags=re.M)[1:]:
        L=part.strip().split('\n');i=L[0].strip();d=dict((x[0],x[3:].strip()) for x in L[1:] if x[1:3]==': ')
        q=QQ.get(i)
        if not q: errs.append('deep: unknown question '+i);continue
        seen.add(i)
        if any(k not in d for k in 'wyhxu'): errs.append('deep: part missing '+i);continue
        u=[x.split(' -> ',1) for x in d['u'].split(' | ')]
        if any(len(x)!=2 for x in u): errs.append('deep: arrow missing '+i+' '+str([x for x in u if len(x)!=2]))
        q['p']=[d['w'],d['y'],d['h'].split(' | '),d['x'],u]
        if 'v' in d: q['v']=d['v']
        elif 'o' in d: q['v']=d['o']+' '+q['v']
errs+=['deep: no text for '+i for i in QQ if i not in seen]
dump('lessons.json',[{'g':g,'l':[LES[x] for x in ids if x in LES]} for g,ids in COURSE]);dump('handbook.json',list(HB.values())+[{'id':'','inc':INC}]);dump('topics.json',topics);dump('projects.json',P)
dump('extra.json',[{'k':'sd','v':SD},{'k':'bh','v':BH},{'k':'rm','v':RM},{'k':'jd','v':json.load(open(C+'jd.json'))},{'k':'fix','v':[]}])
for t in topics: print(t['id'],*[len(t[k]) for k in ['C','Q','K','V','X','S','R','F','tips']])
print('concepts',sum(len(t['C']) for t in topics),'q',sum(len(t['Q']) for t in topics),'x',sum(len(t['X']) for t in topics),'pq',sum(len(p['q']) for p in P))
print('ERR',errs)
