const C='gd-v29';
const F=['./','index.html','config.js','gm.js','buzzers.js','salle.js','salle-jeux.js','salle-data.js','salle-themes.js','fonts/inter-500.woff2','fonts/inter-700.woff2','fonts/inter-800.woff2','fonts/playfair-display-700.woff2','jeux-meta.js','qimg.js','qtri.js','qx6.js','qx5.js','qx4.js','qx3.js','q5a.js','q5b.js','q5c.js','q6a.js','q6b.js','q6c.js','q3a.js','q3b.js','q3c.js','q4a.js','q4b.js','q4c.js','manifest.json','jeux/01.jpg','jeux/02.jpg','jeux/03.jpg','jeux/04.jpg','jeux/05.jpg','jeux/06.jpg','jeux/07.jpg','jeux/08.jpg','jeux/09.jpg','jeux/10.jpg','jeux/11.jpg','jeux/12.jpg','jeux/13.jpg','jeux/14.jpg','jeux/15.jpg','jeux/16.jpg','jeux/17.jpg','jeux/18.jpg','jeux/19.jpg','jeux/20.jpg','jeux/21.jpg','jeux/22.jpg','jeux/23.jpg','jeux/24.jpg','jeux/25.jpg','jeux/26.jpg','jeux/27.jpg','icon.svg','icon-192.png','icon-512.png','apple-touch-icon.png','https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.hostname.endsWith('supabase.co'))return;
  if(r.mode==='navigate'||u.pathname.endsWith('index.html')||u.pathname.endsWith('/')){
    e.respondWith(fetch(r,{cache:'no-cache'}).then(x=>{const y=x.clone();caches.open(C).then(c=>c.put(r,y));return x}).catch(()=>caches.match(r).then(x=>x||caches.match('index.html'))));return}
  e.respondWith(caches.match(r).then(hit=>{const net=fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put(r,y))}return x}).catch(()=>hit);return hit||net}));
});
