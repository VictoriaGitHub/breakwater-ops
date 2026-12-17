const root=new URL('./',self.location),id='breakwater-ops-v6-01';
const assets=['./','index.html','game.js','control.js','landscape.js','market.css','market.js','models.js','fjord.jpg','port.jpg','three.min.js','app.webmanifest','icon.png','small.png'].map(f=>new URL(f,root).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{let c=await caches.open(id);await c.addAll(assets.map(u=>new Request(u,{cache:'reload'})));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(let k of await caches.keys())if(k.startsWith('breakwater-ops-')&&k!==id)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(root.href))return;
 const u=new URL(e.request.url);u.search='';if(!assets.includes(u.href))return;
 e.respondWith((async()=>{const c=await caches.open(id);return await c.match(u.href)||fetch(e.request)})())
});
