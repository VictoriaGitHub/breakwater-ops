const root=new URL('./',self.location),id='breakwater-ops-11.0.1';
const manifest={"./":"7c42e444ae75280bc94607c491c9f3e5bd0c585167981860751211fdc7270710","three.min.js":"170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa","game.js?v=11.0.1":"6046b9c0d35d34fb51bd60ad6800950464982df4dbae74f273471aa85e01a1db","market.js?v=11.0.1":"fffad8d58249a26de493620a9da7cbb66cdc9e958c77eb5fb7d07fc6c88994e5","models.js?v=11.0.1":"59ba7bf25ce0e2f93896654bd7a4a200f029f088ae5bc3de610cc2536f8d3741","control.js?v=11.0.1":"42f045ea90b4c72a42bf4660f53c740f9e40e774366677c42f5eeef39c131c10","landscape.js?v=11.0.1":"6b665da4df643ba6f505d577d271078dea2a29288cf4341dae160c5cbd6006d7","port.jpg":"309f645ac8ee974694c50cb96c5c0f829f06977f833eeae48fb026c6b14072d4","fjord.jpg":"61356dece4ebc3f634822fc9fcdb4ea6b52c596df2deb67970de65b9ec130106","guard.bin":"a791557b378aed2f5d1c5ed6f87bba3ac981b4bcef9e0824532f8bc8bf026819","dock.bin":"45aace14b6d9ad088567aaf53003dd36b89d4dd52f1c0a10e8f70ca46e22aa5e","icon.png":"900bc89d42c717d98cc74b010337dabc946782e1f4dc65e70da790c27b5829e7","small.png":"7e9143c88f7b06d6cde8d7a420154cb32c7729da6039745a0b2390952a6083cf","app.webmanifest":"73d0797e2258bc14cfb225771b8a4385d02090af75672626e711f8653a08eed4"},assets=Object.keys(manifest).map(f=>new URL(f,root).href);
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
