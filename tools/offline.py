# Writes docs/sw.js, the file that keeps the app on the phone. Run it after every change in docs/.
import os,json,hashlib
D=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'docs/')
F=sorted(os.path.relpath(os.path.join(d,f),D) for d,_,fs in os.walk(D) for f in fs if f not in('sw.js','.nojekyll'))
v=hashlib.sha256(b''.join(open(D+f,'rb').read() for f in F)).hexdigest()[:10]
open(D+'sw.js','w').write('''// Made by tools/offline.py. Keeps the whole app on the phone, so it opens without internet.
const NAME = "coach-%s", FILES = %s;
self.addEventListener("install", e => e.waitUntil(caches.open(NAME).then(c => c.addAll(["./", ...FILES].map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("coach-") && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
''' % (v,json.dumps(F)))
print('offline version',v,len(F),'files')
