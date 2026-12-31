// Optional lesson shell. Only serve the two public documents on a navigation failure.
// Never cache or replay application requests, responses with query strings, or POSTs.
'use strict';
const scopeURL=new URL(self.registration.scope);
const storeName='world-lessons-v1:'+scopeURL.pathname;
const packURL=new URL('lesson-worker.js',scopeURL).href;
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function documentFor(request,teacher){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
 let result;
 try{
  result=await fetch(request,{signal:controller.signal});
  if(result.ok||result.status<500)return result
 }catch{}finally{clearTimeout(timer)}
 const response=await caches.match(packURL,{cacheName:storeName});
 if(response){
  const pack=await response.json();
  const page=teacher?pack.teacher:pack.student;
  if(typeof page==='string'&&page.includes('<meta name="world-lessons" content="1">')){
   const html=page.replace('<meta name="world-lessons" content="1">','<meta name="world-lessons" content="1"><meta name="world-fallback" content="yes">');
   return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}})
  }
 }
 return result||Response.error()
}
self.addEventListener('fetch',event=>{
 const r=event.request;
 if(r.method!=='GET'||r.mode!=='navigate')return;
 const url=new URL(r.url);
 if(url.origin!==scopeURL.origin||url.search)return;
 const root=scopeURL.pathname,teacher=url.pathname===root+'teacher.html';
 if(teacher||url.pathname===root||url.pathname===root+'index.html')event.respondWith(documentFor(r,teacher))
});
