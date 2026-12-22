// 한 번 열면 오프라인에서도 실행된다. 새 버전을 올릴 때 V를 바꾼다
const V='gwangyaro-9',F=['./','index.html','js/three.min.js','js/data.js','js/world.js','js/houses.js','js/game.js','js/tame.js','js/forge.js','js/map.js','js/ui.js','manifest.webmanifest','icon-192.png'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gwangyaro-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
