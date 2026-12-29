# Content checks: links, ids, duplicates, missing parts, code blocks. Run: python3 tests/content.py
import json,re,sys,os,collections
R0=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));S=os.path.join(R0,'docs/' if os.path.isdir(os.path.join(R0,'site')) else 'docs/');J=lambda f:json.load(open(S+f));bad=[]
T,P,C,SQ,PY=J('topics.json'),J('projects.json'),J('catalog.json'),J('sql.json'),J('python.json');X={d['k']:d['v'] for d in J('extra.json')}
ids={t['id'] for t in T};sd={d['id'][3:] for d in X['sd']};pj={p['id'] for p in P}
seen=collections.Counter(o['id'] for t in T for k in 'CQKVXSRF' for o in t[k]);seen.update(o['id'] for o in SQ+PY);bad+=['same id '+k for k,v in seen.items() if v>1]
q=collections.defaultdict(list)
for t in T:
    for o in t['Q']+t['K']: q[re.sub(r'[^a-z0-9]','',o['title'].lower())].append(t['id'])
    for k,n in dict(C=5,Q=1,K=6,V=4,X=2,S=3,R=4,F=4,tips=3).items():
        if len(t[k])<n and not(k=='X' and t['id'] in('sql','python')): bad.append(f"{t['id']} has only {len(t[k])} {k}")
    if not {'B','I','A'}<={c['lv'] for c in t['C']}: bad.append(t['id']+' misses a concept level')
    for o in t['Q']:
        bad+=[o['id']+' misses '+k for k in 'sbtevim' if not o.get(k)]
        if len(o['g'])<3 or any(len(x)!=2 or not x[1] for x in o['g']): bad.append(o['id']+' needs 3 follow-up questions with answers')
        n=len(o['v'].split())
        if not 35<=n<=130: bad.append(f"{o['id']} spoken answer has {n} words")
same={k:v for k,v in q.items() if len(v)>1};bad+=[f'question twice inside one topic: {k}' for k,v in same.items() if len(set(v))<len(v)]
for g in C['roles']:
    for r in g['roles']:
        bad+=[r['id']+' '+x for x in r['topics'] if x not in ids]+[r['id']+' design '+x for x in r['design'] if x not in sd];re.compile(r['match'])
bad+=['library '+k for k,v in C['library'].items() if v.split('-')[0] not in ids]
used={x for g in C['roles'] for r in g['roles'] for x in r['topics']};bad+=['no role uses '+x for x in ids-used]
nav=set(re.findall(r'"([a-z]+)"',re.search(r'const GROUPS = .*',open(S+'app.js').read())[0]));bad+=['not in menu: '+x for x in ids-nav]
for w in X['rm'].values(): bad+=['plan '+x for r in w['w'] for x in r[3].split(',') if x not in ids|{'projects'}]
for b in X['bh']:
    if len(b['g'])<2: bad.append(b['id']+' needs follow-up questions')
    if not (b.get('eng') or b.get('star')): bad.append(b['id']+' has no answer')
for p in P:
    if p['id']!='otherprojects' and sum(len(x[1].split()) for x in p.get('p300',[]))<480: bad.append(p['id']+' misses the 5-minute explanation')
for p in P: bad+=[p['id']+' '+k for k in 'req src ingest trans model dq orch mon sec perf chal impact'.split() if not p.get('x_'+k)]
words=re.compile(r'\b(quiz|mock interview|score yourself|submit your|run your code|practice platform)\b',re.I)
for f in os.listdir(S): bad+=[f'{f}: practice wording: {m[0]}' for m in words.finditer(open(S+f).read())] if f.endswith(('.json','.js')) and f not in('highlight.js','catalog.json','lessons.json','handbook.json') else []
print('topics',len(T),'roles',sum(len(g['roles']) for g in C['roles']),'questions',sum(len(t['Q'])+len(t['K']) for t in T)+sum(len(p['q']) for p in P),'examples',sum(len(t['X']) for t in T)+len(SQ)+len(PY))
print('same question in two topics:',{k[:50]:v for k,v in same.items()});L=[l for g in J('lessons.json') for l in g['l']]
for l in L:
    k=[b[0] for b in l['b']];w=len(json.dumps(l['b']).split())
    if w<450 or 'h' not in k or 't' not in k and 'c' not in k: bad.append(l['id']+' lesson is too thin')
    for b in l['b']:
        for x in ([b[1]] if isinstance(b[1],str) else []):
            if b[0]!='c' and len(x)>900: bad.append(l['id']+' long paragraph')
H=J('handbook.json');print('handbooks',len(H)-1,'incidents',len(H[-1]['inc']),'diagrams',sum(len(h['d']) for h in H[:-1])+sum(b[0]=='d' for l in L for b in l['b']),'boxes',sum(len(d.get('n',{})) for h in H[:-1] for d in h['d']))
print('lessons',len(L),'words',sum(len(json.dumps(l['b']).split()) for l in L))
print('PROBLEMS',len(bad));print('\n'.join(bad[:40]));sys.exit(bool(bad))
