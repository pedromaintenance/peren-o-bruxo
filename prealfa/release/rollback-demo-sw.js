// Serve at the SAME URL as the candidate worker (/prealfa/demo-sw.js)
// when rolling back to the verified previous site. No localStorage access,
// no automatic navigation/reload and no automatic save conversion.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const scope=new URL(self.registration.scope);
 if(scope.origin!==self.location.origin||!scope.pathname.endsWith('/prealfa/'))return;
 const prefix='peren-phaser-rc1-'+encodeURIComponent(scope.pathname)+'-';
 for(const key of await caches.keys())if(key.startsWith(prefix))await caches.delete(key);
 await self.registration.unregister();
})()));
// Deliberately no fetch handler: requests go straight to the network.
// Keep this file available at the old worker URL during the rollback window.
