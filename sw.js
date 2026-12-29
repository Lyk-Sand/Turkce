/* Keeps the whole app on the device so it opens with no internet. Bump V after changing any file. */
const V='turkce-1',F=['./','index.html','data.js','morph.js','core.js','tasks.js','screens.js','manifest.webmanifest','icon-180.png','icon-512.png',...['latin','latin-ext'].flatMap(s=>[400,700,800].map(w=>`font-${s}-${w}.woff2`))];
addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>skipWaiting()))});
addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x.startsWith('turkce-')).map(x=>caches.delete(x)))).then(()=>clients.claim()))});
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).catch(()=>e.request.mode==='navigate'?c.match('index.html'):Response.error()))))});
