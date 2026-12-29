const CACHE='nyxora-v19';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>Promise.all(['','index.html','manifest.json','icon-192.png','icon-512.png'].map(u=>c.add(self.registration.scope+u).catch(()=>{})))));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.indexOf('nyxora-')===0&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request,scope=self.registration.scope;
  if(r.method!=='GET'||r.url.indexOf(scope)!==0)return;
  e.respondWith(caches.open(CACHE).then(async cache=>{
    let hit=await cache.match(r,{ignoreSearch:true});
    if(!hit&&r.mode==='navigate')hit=(await cache.match(scope))||(await cache.match(scope+'index.html'));
    const net=fetch(r).then(res=>{if(res&&res.ok)cache.put(r.mode==='navigate'?scope:r,res.clone());return res;}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit;}
    const res=await net;
    return res||new Response('Offline',{status:503,headers:{'Content-Type':'text/plain'}});
  }));
});
