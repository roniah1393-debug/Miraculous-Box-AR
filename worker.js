const ROUTES = [
  ["/mediapipe/", "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/"],
  ["/models/hand_landmarker.task", "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"],
  ["/vendor/three.module.js", "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"]
];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    for (const [prefix, upstreamBase] of ROUTES) {
      if (url.pathname.startsWith(prefix)) {
        const suffix = url.pathname.slice(prefix.length);
        const upstreamUrl = prefix.endsWith("/") ? upstreamBase + suffix : upstreamBase;
        try {
          const upstream = await fetch(upstreamUrl, {
            method: request.method,
            headers: { "Accept": request.headers.get("Accept") || "*/*" },
            redirect: "follow",
            cf: { cacheTtl: 86400, cacheEverything: true }
          });
          const headers = new Headers(upstream.headers);
          headers.set("Cache-Control", "public, max-age=86400");
          return new Response(upstream.body, {
            status: upstream.status,
            statusText: upstream.statusText,
            headers
          });
        } catch (error) {
          return new Response("Asset proxy failed: " + (error?.message || String(error)), { status: 502 });
        }
      }
    }
    return env.ASSETS.fetch(request);
  }
};