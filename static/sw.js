const version='pulso-shell-12'
const files=['/','/static/glass.js','/static/sessions.png','/static/online.js','/static/device.js','/static/disco.svg','/static/check.js','/static/app.js','/static/style.css']
self.addEventListener('install',event=>event.waitUntil(
 caches.open(version).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())
))
self.addEventListener('activate',event=>event.waitUntil(
 caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('pulso-shell-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())
))
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 if(url.origin!==location.origin||!files.includes(url.pathname)||event.request.method!=='GET')return
 event.respondWith(fetch(event.request).then(async response=>{
  if(response.ok)await (await caches.open(version)).put(url.pathname,response.clone())
  return response
 }).catch(()=>caches.match(url.pathname)))
})
