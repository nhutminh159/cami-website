// Lưu vỏ app để mở nhanh; luôn ưu tiên bản mới trên mạng. Số liệu không lưu ở đây.
const T='cami-v2',V=['quay.html','boss.html','chuyenvien.html','chung.css','chung.js','quay.css','quay.js','boss.js','chuyenvien.js','config.js','icon/logo.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(T).then(c=>c.addAll(V)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==T).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(T).then(k=>k.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
