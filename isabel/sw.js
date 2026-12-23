const CACHE='mi-rosa-compartida-'+self.registration.scope+'-v1798068018740';
const FILES=[
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./src/content/backup-ui.js",
  "./src/content/collection-ui.js",
  "./src/content/dedication.js",
  "./src/content/garden-state.js",
  "./src/content/original-content.js",
  "./src/content/seeds.js",
  "./src/content/ui.js",
  "./src/content/world-builder.js",
  "./src/games/board-ui.js",
  "./src/games/chess.js",
  "./src/games/garden-ui.js",
  "./src/games/save-controls.js",
  "./src/games/solo-engine.js",
  "./src/games/solo-store.js",
  "./src/games/solo.js",
  "./src/games/table-ui.js",
  "./src/games/table.js",
  "./src/games/tictactoe.js",
  "./src/install.js",
  "./src/main.js",
  "./src/shared/backend.js",
  "./src/shared/config.js",
  "./src/shared/entry.js",
  "./src/shared/game-sync.js",
  "./src/shared/pet-messages.js",
  "./src/shared/petals.js",
  "./src/shared/pets.js",
  "./src/shared/runtime.js",
  "./src/storage/backup.js",
  "./src/storage/collection.js",
  "./src/storage/matches.js",
  "./src/storage/memories.js",
  "./styles/garden-extras.css",
  "./styles/mobile.css",
  "./styles/palette.css",
  "./styles/pets.css",
  "./styles/shared.css",
  "./styles/theme.css",
  "./icons/rosa-180.png",
  "./icons/rosa-192.png",
  "./icons/rosa-512.png",
  "./icons/rosa.svg",
  "./vendor/SUPABASE-LICENSE.txt",
  "./vendor/supabase.js"
];
self.addEventListener('install',event=>event.waitUntil(
  caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mi-rosa-compartida-'+self.registration.scope+'-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())
));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;
  event.respondWith(fetch(event.request).then(response=>{
    if(response.ok){
      const copy=response.clone();event.waitUntil(caches.open(CACHE).then(c=>c.put(event.request,copy)));
    }
    return response;
  }).catch(async()=>{
    const hit=await caches.match(event.request);
    return hit||(event.request.mode==='navigate'
      ?caches.match(new URL('./index.html',self.registration.scope).href):Response.error());
  }));
});
