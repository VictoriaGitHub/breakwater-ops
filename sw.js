const root=new URL('./',self.location),id='breakwater-ops-13.0.1';
const manifest={"./":"af1cd87217a7654c3fd0fd94a06d1a7853be977579d4071fcb560486b5875781","three.min.js":"170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa","game.js?v=13.0.1":"e180b5d07d0083a4574522b22d28a5bc3cfe1f7c629155445938322b82e41ed5","market.js?v=13.0.1":"fffad8d58249a26de493620a9da7cbb66cdc9e958c77eb5fb7d07fc6c88994e5","models.js?v=13.0.1":"7b4507653d614af7aca9d334e2589c0555a244a9fe1af2a74b9eb6c1b3e6dab7","control.js?v=13.0.1":"31fb6214ae467aea4e0d7703b6641c803ad5451c887f0167dfd22e135c9d84f6","landscape.js?v=13.0.1":"029f7db29165c74c6ee5d4f51ecfe8f60c84c6296bbc3e36926bdc7a6fb4d2d3","port.jpg":"309f645ac8ee974694c50cb96c5c0f829f06977f833eeae48fb026c6b14072d4","fjord.jpg":"61356dece4ebc3f634822fc9fcdb4ea6b52c596df2deb67970de65b9ec130106","guard.bin":"a791557b378aed2f5d1c5ed6f87bba3ac981b4bcef9e0824532f8bc8bf026819","dock.bin":"45aace14b6d9ad088567aaf53003dd36b89d4dd52f1c0a10e8f70ca46e22aa5e","icon.png":"900bc89d42c717d98cc74b010337dabc946782e1f4dc65e70da790c27b5829e7","small.png":"7e9143c88f7b06d6cde8d7a420154cb32c7729da6039745a0b2390952a6083cf","app.webmanifest":"73d0797e2258bc14cfb225771b8a4385d02090af75672626e711f8653a08eed4"},assets=Object.keys(manifest).map(f=>new URL(f,root).href);
async function verified(file){
 const response=await fetch(new URL(file,root),{cache:file==='./'?'reload':'no-cache'});
 if(!response.ok)throw Error('Missing asset '+file);
 const bytes=await response.clone().arrayBuffer();
 const hash=await crypto.subtle.digest('SHA-256',bytes);
 const hex=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
 if(hex!==manifest[file])throw Error('Mismatched release '+file);
 return response
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const files=Object.keys(manifest);
 const responses=await Promise.all(files.map(verified));
 const c=await caches.open(id);
 await Promise.all(assets.map((url,i)=>c.put(url,responses[i])));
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
