# Private single-file app (all data, fonts and code inside one HTML file)
import os;ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
import re,json,base64;os.chdir(ROOT)
S='docs/';D=lambda f:open(S+f).read()
esc=lambda s:s.replace('</','<\\/').replace('<!--','<\\!--')
h=D('index.html')
h=re.sub(r'<meta name="claude:search".*?>\n','',h);h=re.sub(r'<link rel="stylesheet" href="https://fonts.*?>\n','',h)
h=re.sub(r'url\((fonts/[^)]+)\)',lambda m:'url(data:font/woff2;base64,'+base64.b64encode(open(S+m[1],'rb').read()).decode()+')',h);h=re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>','',h)
fs=['handbook.json','lessons.json','topics.json','projects.json','extra.json','sql.json','python.json','tables.json','catalog.json']
data='window.DATA={'+','.join(json.dumps(f)+':JSON.parse('+json.dumps(json.dumps(json.loads(D(f)),ensure_ascii=False,separators=(',',':')),ensure_ascii=False).replace('\u2028','\\u2028').replace('\u2029','\\u2029')+')' for f in fs)+'}'
a=D('app.js')
o='const j = f => fetch(f)';assert o in a;a=a.replace(o,'const j = f => window.DATA ? DATA[f] : fetch(f)')
o='const s = document.createElement("script"); s.src = "highlight.js"; s.onload = paint; document.head.append(s);';assert o in a;a=a.replace(o,'paint();')
blk=''.join('<script>'+esc(x)+'</script>\n' for x in [data,D('highlight.js'),a])
h,n=re.subn(r'<script[^>]*src="app\.js"[^>]*></script>',lambda m:blk,h);assert n==1,n
open('Data Interview Coach.html','w').write(h);print(len(h)//1024,'KB', re.findall(r'(?:src|href)="(?!#)[^"]{0,60}',re.sub(r'<script>.*?</script>','',h,flags=re.S)))
