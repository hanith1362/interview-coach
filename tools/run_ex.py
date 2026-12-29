# Runs one kind of example and stores its real output in content/ex_out.json
import os;ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
import re,sys,json,io,contextlib,traceback,os
K=sys.argv[1];C=ROOT+'content/'
L=[];c=None;code=None;exm=False
for line in open(C+'ex.txt').read().split('\n'):
    if code is not None:
        if line=='```':
            if exm: c['ex']='\n'.join(code);exm=False
            else: c['code'].append([lang,'\n'.join(code)])
            code=None
        else: code.append(line)
        continue
    if line.startswith('```'): lang=line[3:];code=[];continue
    m=re.match(r'^## (\w+)\|(\w)\|(\w+)\|(.+)$',line)
    if m: c={'topic':m[1],'lv':m[2],'run':m[3],'title':m[4],'code':[]};L.append(c);continue
    if line=='ex:': exm=True;continue
    m=re.match(r'^([pto]): (.*)$',line)
    if m: c[m[1]]=m[2];continue
    assert not line.strip(),line
if K=='parse': json.dump(L,open(C+'ex.json','w'));print(len(L));sys.exit()
F=C+'ex_out.json';out=json.load(open(F)) if os.path.exists(F) else {}
if K=='spark':
    from pyspark.sql import SparkSession
    spark=SparkSession.builder.master('local[2]').config('spark.sql.shuffle.partitions',4).config('spark.ui.enabled',False).config('spark.sql.session.timeZone','UTC').getOrCreate();spark.sparkContext.setLogLevel('OFF')
for e in L:
    if e['run']!=K or (len(sys.argv)>2 and e['topic'] not in sys.argv[2:]): continue
    b=io.StringIO();src=e['code'][0][1]
    try:
        if K=='duck':
            import duckdb,pandas as pd
            r=duckdb.connect().execute(src);cols=[d[0] for d in r.description];rows=[[('' if v is None else str(v)) for v in x] for x in r.fetchall()]
            w=[max(len(x[i]) for x in [cols]+rows) for i in range(len(cols))]
            o='\n'.join('  '.join(v.ljust(w[i]) for i,v in enumerate(x)).rstrip() for x in [cols]+rows)
        else:
            g={}
            if K=='spark': g={'spark':spark}
            if K=='moto':
                os.environ.update(AWS_DEFAULT_REGION='us-east-1',AWS_ACCESS_KEY_ID='x',AWS_SECRET_ACCESS_KEY='x')
                import moto,boto3;mk=moto.mock_aws();mk.start();s=boto3.client('s3');s.create_bucket(Bucket='claims-lake')
                for d in (1,2,4,5): s.put_object(Bucket='claims-lake',Key=f'raw/claims/dt=2025-06-0{d}/a.csv',Body=b'x')
            with contextlib.redirect_stdout(b): exec(src,g)
            o=b.getvalue().strip('\n').rstrip()
        out[e['title']]=o;print('##',e['title']);print(o)
    except Exception: print('!!',e['title']);traceback.print_exc()
json.dump(out,open(F,'w'))
# ONLY
