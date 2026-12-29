# Runs the examples of the full lessons (```sql! ```py! ```spark!) and saves the real output in content/lessons_out.json.
# Needs: pip install duckdb pandas numpy scikit-learn pyspark (and Java for pyspark)
import re,os,json,hashlib,glob,io,contextlib,subprocess,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';OUT=R+'content/lessons_out.json'
def blocks():   # (lesson, language, code, key). The key changes when this example or one before it changes
    for f in sorted(glob.glob(R+'content/lesson-*.txt')):
        for p in re.split(r'^# (?=\w+ \| )',open(f).read(),flags=re.M)[1:]:
            i=p.split(' | ')[0];h=i
            for l,c in re.findall(r'^```(sql|py|spark)!\n(.*?)^```$',p,re.M|re.S):
                h=hashlib.sha1((h+l+c).encode()).hexdigest()[:12];yield i,l,c,h
if __name__=='__main__':
    import duckdb
    res={};db={};ns={};spark=None;bad=0
    for i,l,c,h in blocks():
        try:
            if l=='sql':
                con=db.setdefault(i,duckdb.connect());cur=con.execute(c);rows=cur.fetchall()
                f=lambda v:'' if v is None else ('yes' if v else 'no') if isinstance(v,bool) else f'{v:g}' if isinstance(v,float) else str(v).replace(' 00:00:00','')
                res[h]={'c':[d[0] for d in cur.description],'r':[[f(v) for v in r] for r in rows]}
            else:
                n=ns.setdefault(i,{})
                if l=='spark' and spark is None:
                    from pyspark.sql import SparkSession
                    spark=SparkSession.builder.master('local[2]').config('spark.ui.enabled','false').config('spark.sql.shuffle.partitions','2').getOrCreate();spark.sparkContext.setLogLevel('ERROR')
                if l=='spark':
                    from pyspark.sql import functions as F,Window
                    n.update(spark=spark,F=F,Window=Window)
                b=io.StringIO()
                with contextlib.redirect_stdout(b): exec(c,n)
                res[h]={'t':b.getvalue().strip('\n')}
                if not res[h]['t']: print('no output',i);bad+=1
        except Exception as e: print('FAIL',i,l,type(e).__name__,str(e)[:300]);bad+=1
    json.dump(res,open(OUT,'w'),ensure_ascii=False,indent=0);print(len(res),'examples run,',bad,'problems')
