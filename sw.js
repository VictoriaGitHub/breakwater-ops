const root=new URL('./',self.location),id='breakwater-ops-21.0.2';
const manifest={"./":"6d68384984771316b76a4031ea6214dccaf539675571bfb5b988f9c3ac82ab21","three.min.js":"170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa","game.js?v=21.0.2":"0898e618b8a67bc381935805bade0ba1abe41abfc520d6f505453ad0f47572ae","market.js?v=21.0.2":"bde046f5e3b780bf7b5b6dce1725b3c10af5ee005ae48432cfcc5d6424d6e275","models.js?v=21.0.2":"1101442e40fd88949140c00b81911fdebd27bacb940b3b2813021ace36c65e8c","control.js?v=21.0.2":"43effa9f51b3809773cc096183671045828ca5bc6a7287bbb1f7b65c6331f4c6","radio.min.js?v=21.0.2":"7586e0e842ae23f8ea26c56261496d2bd222fa2d7a95d5dafe5fcd22cbf93a21","landscape.js?v=21.0.2":"8063cef4ef7ff0bf7e57f8418ef0b48be55f20ee435b89d7dd4c7c038360f059","port.jpg":"309f645ac8ee974694c50cb96c5c0f829f06977f833eeae48fb026c6b14072d4","fjord.jpg":"61356dece4ebc3f634822fc9fcdb4ea6b52c596df2deb67970de65b9ec130106","guard.bin":"a791557b378aed2f5d1c5ed6f87bba3ac981b4bcef9e0824532f8bc8bf026819","dock.bin":"45aace14b6d9ad088567aaf53003dd36b89d4dd52f1c0a10e8f70ca46e22aa5e","icon.png":"900bc89d42c717d98cc74b010337dabc946782e1f4dc65e70da790c27b5829e7","small.png":"7e9143c88f7b06d6cde8d7a420154cb32c7729da6039745a0b2390952a6083cf","app.webmanifest":"73d0797e2258bc14cfb225771b8a4385d02090af75672626e711f8653a08eed4"},assets=Object.keys(manifest).map(f=>new URL(f,root).href);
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
