import os;ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
import re,json,io,contextlib,traceback,datetime
from pyspark.sql import SparkSession, functions as F
spark=SparkSession.builder.master('local[2]').config('spark.sql.shuffle.partitions',4).config('spark.ui.enabled',False).config('spark.sql.session.timeZone','UTC').getOrCreate();spark.sparkContext.setLogLevel('OFF')
L=[];c=None;cur=None
slug=lambda s:re.sub(r'^-|-$','',re.sub(r'[^a-z0-9]+','-',s.lower()))
for line in open(ROOT+'content/ps.txt').read().split('\n'):
    m=re.match(r'^@ (\w)\|([^|]+)\|(.+)$',line)
    if m: c={'id':'ps-'+slug(m[3]),'lv':m[1],'tag':m[2],'title':m[3],'code':''};L.append(c);cur=None;continue
    if line=='py:':cur='code';continue
    m=re.match(r'^(p|x|n): (.*)$',line)
    if m: cur=None;c[m[1]]=m[2];continue
    if cur:c[cur]+=line+'\n'
for e in L:
    b=io.StringIO()
    try:
        with contextlib.redirect_stdout(b): exec(e['code'],{'spark':spark,'F':F})
    except Exception: traceback.print_exc()
    e['out']=b.getvalue().strip();e['code']='from pyspark.sql import functions as F\n\n'+e['code'].strip();e['lang']='python'
    print(e['title'],'\n',e['out'])
json.dump(L,open(ROOT+'content/ps.json','w'))
