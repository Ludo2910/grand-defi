const C='gd-v24';
const F=['./','index.html','config.js','gm.js','qimg.js','qtri.js','qx6.js','qx5.js','qx4.js','qx3.js','q5a.js','q5b.js','q5c.js','q6a.js','q6b.js','q6c.js','q3a.js','q3b.js','q3c.js','q4a.js','q4b.js','q4c.js','manifest.json','icon.svg','icon-192.png','icon-512.png','apple-touch-icon.png','https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.hostname.endsWith('supabase.co'))return;
  if(r.mode==='navigate'||u.pathname.endsWith('index.html')||u.pathname.endsWith('/')){
    e.respondWith(fetch(r,{cache:'no-cache'}).then(x=>{const y=x.clone();caches.open(C).then(c=>c.put(r,y));return x}).catch(()=>caches.match(r).then(x=>x||caches.match('index.html'))));return}
  e.respondWith(caches.match(r).then(hit=>{const net=fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put(r,y))}return x}).catch(()=>hit);return hit||net}));
});
