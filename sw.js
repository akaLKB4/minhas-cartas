const V='app-v1',IMG='imagens-v1',CORE=['./','index.html','app.js','style.css','matcher.js','manifest.webmanifest','icon-180.png','data/cards.json','data/index.bin'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==V&&n!==IMG).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  if(u.origin!==location.origin){ // só guarda imagens de cartas que estão na coleção (?c=1)
    if(r.destination==='image'&&u.hash==='#c')e.respondWith(caches.open(IMG).then(async c=>{
      const h=await c.match(r);if(h)return h;const n=await fetch(r);if(n.ok||n.type==='opaque')c.put(r,n.clone()).catch(()=>{});return n}));
    return}
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(h=>h||fetch(r)));
});
