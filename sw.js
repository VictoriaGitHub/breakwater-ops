const root=new URL('./',self.location),id='breakwater-ops-10.0.1';
const assets=["./","three.min.js","game.js?v=10.0.1","market.js?v=10.0.1","models.js?v=10.0.1","control.js?v=10.0.1","landscape.js?v=10.0.1","port.jpg","fjord.jpg","guard.bin","dock.bin","icon.png","small.png","app.webmanifest"].map(f=>new URL(f,root).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(id);
 const page=await fetch(root,{cache:'reload'});
 if(!page.ok||!(await page.clone().text()).includes('window.bootMeter='))throw Error('Incomplete release');
 await c.put(root,page);
 await c.addAll(assets.slice(1).map(u=>new Request(u,{cache:'default'})));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('breakwater-ops-')&&k!==id)await caches.delete(k);
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(root.href))return;
 const u=new URL(e.request.url);
 if(u.pathname===root.pathname||u.pathname===root.pathname+'index.html'){
   e.respondWith((async()=>{const c=await caches.open(id);return await c.match(root)||fetch(e.request)})());return
 }
 if(!assets.includes(u.href))return;
 e.respondWith((async()=>{const c=await caches.open(id);return await c.match(u.href)||fetch(e.request)})())
});
