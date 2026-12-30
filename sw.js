/* Keeps the whole app on the device so it opens with no internet.
   After changing any small file, raise V. After changing a voice file, raise A too. */
const V='turkce-4',A='turkce-voice-1',F=['./','index.html','data.js','voice.js','sfx.js','morph.js','core.js','tasks.js','screens.js','manifest.webmanifest','icon-180.png','icon-512.png',...['latin','latin-ext'].flatMap(s=>[400,700,800].map(w=>`font-${s}-${w}.woff2`))],SOUND=['voice.mp3','voice2.mp3'];
const fresh=u=>new Request(u,{cache:'reload'});
addEventListener('install',e=>{e.waitUntil(Promise.all([caches.open(V).then(c=>c.addAll(F.map(fresh))),caches.open(A).then(async c=>{for(const f of SOUND)if(!await c.match(f))await c.add(fresh(f)).catch(()=>{})})]).then(()=>skipWaiting()))});
addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==A&&x.startsWith('turkce-')).map(x=>caches.delete(x)))).then(()=>clients.claim()))});
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;const box=/voice2?\.mp3$/.test(u.pathname)?A:V;e.respondWith(caches.open(box).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(n=>{if(box===A&&n.status===200)c.put(e.request,n.clone());return n}).catch(()=>e.request.mode==='navigate'?c.match('index.html'):Response.error()))))});
