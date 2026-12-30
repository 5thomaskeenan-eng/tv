const version='sx-tv-49c590ab32ff43',files=["./DM-Sans-license.txt", "./DMSans_400Regular.ttf", "./DMSans_700Bold.ttf", "./direct.html", "./eclipse.jpg", "./game.css", "./game.html", "./game.js", "./icon.png", "./icon512.png", "./index.html", "./manifest.webmanifest", "./tile0.png", "./tile1.png", "./tile2.png", "./tile3.png", "./tv.css", "./tv.js", "./vista.jpg", "./wc-artwork.txt", "./wc-play.css", "./wc-textures.js", "./wc-three.js", "./webcraft-licence.txt"];
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('sx-tv-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),root=self.registration.scope;
 if(e.request.method!=='GET'||!u.href.startsWith(root))return;
 const path='./'+(u.pathname.slice(new URL(root).pathname.length)||'index.html');
 if(files.includes(path))e.respondWith(caches.open(version).then(c=>c.match(path)).then(r=>r||fetch(e.request)));
});
