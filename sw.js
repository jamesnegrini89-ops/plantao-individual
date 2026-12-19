'use strict';
// Only static app files are eligible. No navigation with query, auth pages or user data.
const ROOT=new URL(self.registration.scope);
const CACHE='plantao-shell-v1-'+ROOT.pathname;
const FILES=new Map([
 ['','text/html'],['app.js','javascript'],['orders.js?v=21','javascript'],['parser.js','javascript'],
 ['vendor/pdf.min.mjs','javascript'],['vendor/pdf.worker.min.mjs','javascript'],
 ['vendor/tesseract.min.js','javascript'],['vendor/worker.min.js','javascript'],
 ['vendor/tesseract-core-lstm.js','javascript'],['vendor/tesseract-core-lstm.wasm','binary'],['vendor/por.traineddata.gz','binary'],['style.css','text/css'],['install.js','javascript'],
 ['manifest.webmanifest','json'],['icon-192.png','image/png'],['icon-512.png','image/png']
].map(([name,type])=>[new URL(name,ROOT).href,type]));
function safe(response,url){
 const type=response.headers.get('content-type')||'';
 return response.ok&&!response.redirected&&response.type!=='opaque'&&
 ((FILES.get(url)==='binary'&&!type.includes('text/html'))||type.includes(FILES.get(url))||(url.endsWith('webmanifest')&&type.includes('application/manifest')));
}
async function prepare(){
 const items=await Promise.all([...FILES.keys()].map(async url=>{
 const res=await fetch(url,{credentials:'same-origin',cache:'no-store',redirect:'error'});
 if(!safe(res,url))throw new Error('Resposta incompatível');
 if(url===ROOT.href&&!(await res.clone().text()).includes('id="modeSwitch"'))throw new Error('Tela de acesso');
 return [url,res];
 }));
 const cache=await caches.open(CACHE);
 for(const [url,res] of items.reverse())await cache.put(url,res);
}
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 if(await caches.has(CACHE))try{await prepare()}catch{}
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 if(event.data?.action!=='prepare'||!event.ports[0])return;
 event.waitUntil(prepare().then(()=>event.ports[0].postMessage({ok:true}),()=>event.ports[0].postMessage({ok:false})));
});
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==ROOT.origin||(u.search&&!FILES.has(u.href)))return;
 const key=u.href===new URL('index.html',ROOT).href?ROOT.href:u.href;
 if(!FILES.has(key))return;
 event.respondWith((async()=>{
 try{return await fetch(req)}
 catch(error){
 if(!await caches.has(CACHE))throw error;
 const offline=await (await caches.open(CACHE)).match(key);
 if(!offline)throw error;
 return offline;
 }
 })());
});
