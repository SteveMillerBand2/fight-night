/* Fight Night Attendance — service worker (offline support) */
"use strict";
var CACHE = "fight-night-v1";
var SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-512.png"];

self.addEventListener("install", function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){ return c.addAll(SHELL); }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ if(k !== CACHE) return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(e){
  var url = new URL(e.request.url);

  // Never intercept sync traffic to Google
  if(url.hostname.indexOf("script.google") >= 0 || url.hostname.indexOf("googleusercontent") >= 0) return;
  if(e.request.method !== "GET") return;

  // Fonts & everything else: cache-first, then network, then cache what we fetched
  e.respondWith(
    caches.match(e.request, { ignoreSearch: url.origin === self.location.origin }).then(function(hit){
      if(hit) return hit;
      return fetch(e.request).then(function(res){
        if(res && (res.status === 200 || res.type === "opaque")){
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
        }
        return res;
      }).catch(function(){
        // offline and not cached: for navigations, serve the app shell
        if(e.request.mode === "navigate") return caches.match("./index.html");
        return new Response("", { status: 504 });
      });
    })
  );
});
