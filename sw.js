const CACHE="mytd-v2.14.10";
const GAME_ASSETS=[
  "assets/bg_autumn.png","assets/bg_canyon.png","assets/bg_crystal.png",
  "assets/bg_desert.png","assets/bg_jungle.png","assets/bg_meadow.png",
  "assets/bg_moon.png","assets/bg_ocean.png","assets/bg_ruins.png",
  "assets/bg_snow.png","assets/bg_swamp.png","assets/bg_volcano.png",
  "assets/enemy_armored.png","assets/enemy_boss.png","assets/enemy_runner.png",
  "assets/enemy_standard.png","assets/tower_archer.png","assets/tower_cannon.png",
  "assets/tower_magic.png"
];
const APP_FILES=[".","index.html","style.css","game.js","icon.svg","manifest.json",
  ...[72,96,128,144,192,512].map(n=>`assets/icon-${n}x${n}.png`),...GAME_ASSETS];
const NETWORK_TIMEOUT_MS=3000;

self.addEventListener("install",e=>{
  // cache:"reload" skips the browser's HTTP cache, so a release is stored fresh.
  e.waitUntil(caches.open(CACHE)
    .then(c=>c.addAll(APP_FILES.map(url=>new Request(url,{cache:"reload"}))))
    .then(()=>self.skipWaiting()));
});

self.addEventListener("activate",e=>{
  // Other apps on the same origin keep their caches.
  e.waitUntil(caches.keys()
    .then(keys=>Promise.all(keys.filter(k=>k.startsWith("mytd-")&&k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});

// Online: serve the latest file. Offline or very slow: serve the cached copy.
self.addEventListener("fetch",e=>{
  const request=e.request;
  if(request.method!=="GET"||new URL(request.url).origin!==self.location.origin) return;
  const cacheReady=caches.open(CACHE);
  const network=fetch(request,{cache:"no-cache"}).then(async response=>{
    if(response.status===200){
      const copy=response.clone();
      await (await cacheReady).put(request,copy).catch(()=>{});
    }
    return response;
  });
  e.waitUntil(network.catch(()=>{}));
  e.respondWith(cacheReady.then(async cache=>{
    const cached=await cache.match(request,{ignoreSearch:true});
    if(!cached) return network;
    const slow=new Promise(resolve=>setTimeout(()=>resolve(cached),NETWORK_TIMEOUT_MS));
    return Promise.race([network.then(r=>r.ok?r:cached,()=>cached),slow]);
  }));
});
