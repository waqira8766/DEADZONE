// The build script replaces the next two placeholders. Regenerate via tools/package-web.py.
const VERSION = '619b8033c43ed17f15bd';
const FILES = [["actors.js","sha256-sBE7QlvCzqEsT6LwilEuOrFhJwq8gTj4f2k7kcgjwSY="],["arena.js","sha256-C64w4nSa+mCLMAwrVTFWZLHLHSxZrv72UzHgXiB7KTE="],["armory.js","sha256-MipYfthWwx/7iI27qaO2fnkh371HsOV76nPwgA5Lr7A="],["arsenal.js","sha256-G1y/L7Y0tstiArITUPuJCEkJ5PWgAdifClhtWM+c9wg="],["assets/asphalt.png","sha256-pnwPvE6aJoxVltpAFAY0rUoxCwE316SogoPMqV3pyt4="],["assets/keyart.jpg","sha256-axYZ2nuWN2G/sycyqJMKRCGoy9ttSZ1tJB8CH6YzdHA="],["atlas.js","sha256-g70D7wqinDLsW6WbdKOVkBXPmeAhpupJVN/wkOisu5E="],["audio/blast.mp3","sha256-sOxeHasgPnUQOPIQ4gP5hrYlOsNh8I+dyxy0GGndiJk="],["audio/carbine.mp3","sha256-14MqlAn1mqKmH6r/FJ2N7lQOHT4imCyM+xM/Nn6Wr0k="],["audio/howl.mp3","sha256-Np0M83oK/HsRB2Z4ec7plBnH0R6UAbqeb6TacXaee9U="],["audio/storm.mp3","sha256-yx5xyiP8UH0RDSv5OZl5k5TqbS5O4WS/L+Yx2fA8Gcs="],["bay.js","sha256-Z+nnbZOWLWq80ht9kZd35mUFmKnsum/DW2tz+yvXgXE="],["bench.js","sha256-Y8VU0qxcsJLf7DjEVpZAukq80ChCkoIj0Kuilf42RoY="],["budget.js","sha256-y8tzHdoYH71SOPX7KU/Z/16omrw+1q8MLNZ4BGwnbs0="],["combatfx.js","sha256-mivzQPSjZ55TcaL+u4sw1rhWaxXTkQRBBU8cWMiYYJk="],["command.css","sha256-Ymy+oMLFYiwUtMHXMna6zKFd5KhPqyYL8rL+D44s328="],["contracts.js","sha256-FfJ1TqaN9aaBLvuOLrHpbgCb5uDDYk8KTUThU+wb+KE="],["controls.js","sha256-UhZeSEFwviPIbWSQHxdvrqaRggaRObkbyjy/Z8VO/Ac="],["district.js","sha256-QMUiVwcQVggg9bj02IjCrFMPrQzMIM72OWC+LYuNQSM="],["drops.js","sha256-spPl8pEv2eBxGuxbW+fA+IH9lhwz978YB+3oosZnNbU="],["field.css","sha256-QqpBw9424GtBtE3ZGPuw+RnH2nXHuCxKxZLpdQzEpEY="],["fieldfx.js","sha256-tI3VGnIm10iDt6plC1acsp+4gcoJ8JIlUWLzJkqQ1bo="],["freight.js","sha256-h+FoBHNHBz0eb3CRClxkoFLHE4iStpCHCfvOgG9QG3E="],["game.wasm","sha256-tIE7fdS2eb7/4NDYnspmUL0zlBAhaeEDbdsi0oCwUyo="],["gamepad.js","sha256-x+gV00w89TVUejuxVFaQc5nQ2qaP+/LYVSsXCceriEU="],["icon-192.png","sha256-xQcnh+h4Sczi0pjzmO5nhB+ywC4dXJUIVGDYK/yspr8="],["icon-512.png","sha256-1MZk2k8628JUq+Scb1niZcDH+VWVsAzaC6JfBp66LbA="],["index.html","sha256-prZPjqpOEM7yW83wlQ1KeIVh+aebj0YXgXqGkcmbgx4="],["layout.css","sha256-yBwnvvKHA5Ndz6CTdtGVriWPtGAhZquZtBQydVBF55E="],["layout.js","sha256-syxAdqHzISbTUPMWWs0eSSx+9YHRF5ZpadWCVGoNMnM="],["manifest.webmanifest","sha256-fA1dWUNPT6yu++FaSCZdzls5EdEfOwJnZ98tw/ciwd4="],["motion.js","sha256-fRyK24epxJhHrmDkO++E6kqouns/bqtXutBSs79AIWA="],["offline.js","sha256-GyQcOr7kIFHDAVj7LeXepVUsW6jokIaFh2jSj4QZD48="],["operations.js","sha256-2dBYe4IXY3UI/L2Uj6LOyfbRYudSWW90yXJn4HY21Cc="],["perspective.js","sha256-BN60M1da347VKM/FI7cSS6fV+MeGmgLmLd1vqS6IRQI="],["photo.js","sha256-qnRIP1cN/SxwXKB+y/9qjR/WpEROflpyK+PoWsAGuOs="],["play.html","sha256-YfzdxC8DR3c3G37weKJ0eBDyDjzwWLsD3GQeTwhe9Y8="],["preferences.js","sha256-a1Cm2ehO8q1PjDXJBsuTg00BTO4OosZu5UXxs4g1yug="],["record.css","sha256-rvqCAT9hpJItxpO0OsZ0qs9xONjvEuUI+ccvKwcPSvw="],["records.js","sha256-oAC1zqVqv5kxYtG6hJT+twoRAPFidZmFYweqUceLxjw="],["replay.js","sha256-dyXtU1Jt9Gt7z6xSKYH24EOG8sEBKyyHbtzvOBe+NS0="],["rigs.js","sha256-69GH8Yrj5nWFDRRI/5S5yNa6ivrCh/KOjbvqZ1mn3es="],["saves.js","sha256-ZOwUeqiCcGJQXgWYj3bNTLb9t+hXipxPGMsb6mJ6rBE="],["scenery.js","sha256-7wkUqmKUwCgLkD6wzzoI+WR56PBOmxdOWZLhrCKR6GM="],["settings.css","sha256-MBxsgPJNuX//HCd5HMMLmmuMFzQPAH0dTf0bfKsZkDY="],["street.js","sha256-HQ3Z4xSSPW+CWCzxJFvzypOBnyL22qw+E8X4hMiVLZ4="],["tactical.js","sha256-M6UkLjvviqmcOgHiX3j6vAGVCAygerVAwtuqwfHD8so="],["telemetry.js","sha256-Jtk7wnPRkPJkY7NmdL65D2ERGHIx+PgNGHUhBbjUYlI="],["touch.js","sha256-xhvsXol9yxUyoXjdJ6tCqaWqwGi7zJdDP+MvuNWbjNo="],["ui/anton-license.txt","sha256-7mfm7iJ5C3kp8aN2nKKAHVZcZLWpCWlCwa31WW3pyeQ="],["ui/anton.woff2","sha256-0PoH/2PdYMvA4vWOKcgC3KKlrgJ2yZn1nGERq3u67Ds="],["ui/barlowcondensed-license.txt","sha256-GG11DrSWpMF6djhfgr5q6irBzy3gdKgR1jeGzzdOpz8="],["ui/barlowcondensed.woff2","sha256-N4elpBkXFjDmiQz6R8TaBnR00AXND/jcEewJD9w+4rg="],["ui/ibmplexmono-license.txt","sha256-fmsoGO29j2oBroBkHMjxalEIDQj7TlMr46C290rbB9o="],["ui/ibmplexmono.woff2","sha256-bmGDRDNcxDb/0l3rpPTLWmDKbDpIMuZ/I2ykOSL3Tuo="],["ui/map-0.jpg","sha256-KHVYokwdQ2bhFSyX7dw02EIR+QxydCRXH7dgxxQvVyo="],["ui/map-1.jpg","sha256-o6wOp2GFerq1uEusHWawHpXWelOZybIMs6geTnQ6YM8="],["ui/map-2.jpg","sha256-8/VNagESYbLCKjYJS0ho5hN4oHKNi/RIOS5NbbtifYI="],["ui/map-3.jpg","sha256-ooBuvyyOCKzj/vOAG+Uyd0/5m5itWGu851qIhG/2+nw="],["ui/map-4.jpg","sha256-rnC/L2DPMveneLjLqS9rM1G7rOfsGiOD1n0IesRwfgQ="],["ui/map-5.jpg","sha256-hOYXTTYL/iqCjJfH14a3yhlKqKGBrzK7K1G3lfBuPME="],["ui/map-6.jpg","sha256-3ZKSCt0VKEV78a7QCnnY5cCz7IEFywvp+Ogoihi1N/k="],["ui/map-7.jpg","sha256-023DLnozjjyy5mU3qmXfPGGK6d+WPLeDtbuq8rF+MVc="],["ui/map-8.jpg","sha256-eJx6Qpm4cO5BGqUa0Hr5HYQzosMUnjAWCbxEZmJDzFQ="],["units/LICENSE-quaternius.txt","sha256-bQH1XG5MSaLJlj4UflYZRa4sg5WMjKZn2Qpr/9v6wGE="],["units/apex-boss.glb","sha256-OrV2msxUme+2EbBKbvdSdweRDpGa6aNmqUAn7pSM0vc="],["units/bio-acid-spitter.glb","sha256-JOt3wQWamSSLTgNvtEslZdU+W5ZXPHTwIARMYG7256M="],["units/crimson-runner.glb","sha256-KJUS/Mnc2n+khx5O9l6qG2wpWX74D0vdKVeh3ATyKj8="],["units/elite-stalker.glb","sha256-PCmZ5KMXDxLbiANIFM0Fm7PtgMgdpnIQXA92ispTZmY="],["units/pyro.glb","sha256-Iw7iRo5h+Vzxb3/m2meGP6o4RXFgJHMa5bv8AUfblvQ="],["units/riot-brute.glb","sha256-HtJKXmJXywwJnFlhfUCjA6/+iVoNAhr3vPVJ77Z63xE="],["units/ronin.glb","sha256-mvF2T3iLxUXesVSsyoRwFfTJkA2AsDgwPm7Xpr8k5Q4="],["units/vanguard.glb","sha256-YmCcBFBkq56JIRpZypZl7vuko9ebT35+9/TEREsnULA="],["units/volatile-boomer.glb","sha256-QedZK87nVUMz54V2bkXVLN4J2mPB2OyTVcyz0GRiVqg="],["units/volt.glb","sha256-hIL/QjnPtyPssntdCzrPcS+ukh8cOV3b1Xyiz4O/hoc="],["units/zombie-walker.glb","sha256-iJB0WHV9P8OB+cf+PTMIQG+r4NBM22+sARr9lKXS+ck="],["vendor/loaders/GLTFLoader.js","sha256-8AokHEfeSCHntvqcHUqTRlwmOqiSlV0b07syRnPtHvk="],["vendor/three.module.min.js","sha256-CP11RdE9LH+2WraRUwqALa/v1jhZZQGFTyZ9D7E8Oec="],["vendor/utils/BufferGeometryUtils.js","sha256-tRyjXs+Rm5l5HL+KD3CATakMQAvTaxsOyXXVDQulVn8="],["vendor/utils/SkeletonUtils.js","sha256-klALtfXp5LbnImUeaTJq+MP/0i2z3W8r57vs1T4zyuM="],["world/asphalt_02_Diffuse.jpg","sha256-GqXOmfWKYlxx1Iz8Pmi2XKhcywDzngRcCpKGCKDqJe0="],["world/asphalt_02_arm.jpg","sha256-Vr2OWRo9tXmEb8tRhfYLBlHgvU6oXDUpwznmdGJDyc8="],["world/asphalt_02_nor_gl.jpg","sha256-QqHDgbUyBOg6mC2yhkR5owvBJ7ve67EAb47lG/8JnfM="],["world/brick_wall_003_Diffuse.jpg","sha256-y2kd94IBvSksEASnlrdu+O6YlVSPtUWkpNbXeQPu7AE="],["world/concrete_floor_damaged_01_Diffuse.jpg","sha256-m0H24fZoBMPPrOI2Wn0kZhitiBSlhkvkO7k0n8P7bbY="],["world/concrete_floor_damaged_01_arm.jpg","sha256-tzrUT2uMNLeR537WB3e0d/oz2dohWWsupWt/S79sdcs="],["world/concrete_floor_damaged_01_nor_gl.jpg","sha256-n21CgoV7I9ry2ch+VnBHqPbt5MyeuOw169BTurTkV6A="],["world/cracked_concrete_wall_Diffuse.jpg","sha256-+RDLr/Wg+9d4qMQZR6yCbyMT5w6bQHe8OSIaQX+o1bQ="],["world/dirty_tiles_Diffuse.jpg","sha256-M7nK6tB4+IF0VT0bpf27YnRky2/wtW5+rufAH6JGSVg="],["world/gravel_road_Diffuse.jpg","sha256-vMuwd6glvdDrb2B5OVeKbuVJgigkJ4+zqCj27tPQXUU="],["world/rusty_metal_Diffuse.jpg","sha256-tTLyKgipw2ta33hTc+ITzWNaLTdpy2EZa79UBMznzUM="]];
const BASE = self.registration.scope;
const NAME = 'deadzone-extraction:' + new URL(BASE).pathname + ':';
const CACHE = NAME + VERSION;
const URLS = new Set(FILES.map(([path]) => new URL(path, BASE).href));
const START = new URL('index.html', BASE).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    // addAll is atomic. A partial install leaves the last verified build active.
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map(([path, integrity]) => new Request(new URL(path, BASE), {
      cache: 'reload', integrity, credentials: 'same-origin'
    })));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(NAME) && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data === 'activate-update') event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(BASE)) return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  const key = url.href === BASE ? START : url.href;
  if (!URLS.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(key);
    if (hit) return hit;
    return fetch(request);
  })());
});
