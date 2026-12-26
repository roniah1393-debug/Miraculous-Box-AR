const ROUTES = [
  ["/mediapipe/", "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/"],
  ["/models/hand_landmarker.task", "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"],
  ["/vendor/three.module.js", "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"],
  ["/vendor/addons/", "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"]
];

const MODEL_ZIP = "/models/miraculous_ladybug__cat_noir_-_miracle_box.zip";

function contentType(name) {
  if (name.endsWith(".gltf") || name.endsWith(".json")) return "model/gltf+json";
  if (name.endsWith(".bin")) return "application/octet-stream";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".jpeg") || name.endsWith(".jpg")) return "image/jpeg";
  if (name.endsWith(".txt")) return "text/plain; charset=utf-8";
  return "application/octet-stream";
}

async function extractModelAsset(request, env, ctx) {
  const url = new URL(request.url);
  const name = decodeURIComponent(url.pathname.slice("/model-assets/".length));
  if (!name || name.includes("..") || name.startsWith("/")) {
    return new Response("Invalid model asset path.", { status: 400 });
  }

  const cache = caches.default;
  const cacheKey = new Request(url.toString(), { method: "GET" });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const zipResponse = await env.ASSETS.fetch(new Request(new URL(MODEL_ZIP, request.url)));
  if (!zipResponse.ok) return new Response("Miracle Box ZIP was not found.", { status: 404 });

  const zip = new Uint8Array(await zipResponse.arrayBuffer());
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  let eocd = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return new Response("Invalid Miracle Box ZIP archive.", { status: 500 });

  const entryCount = view.getUint16(eocd + 10, true);
  let cursor = view.getUint32(eocd + 16, true);
  let entry = null;

  for (let i = 0; i < entryCount; i++) {
    if (view.getUint32(cursor, true) !== 0x02014b50) break;
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const fileName = new TextDecoder().decode(zip.subarray(cursor + 46, cursor + 46 + nameLength));
    if (fileName === name) {
      entry = { method, compressedSize, uncompressedSize, localOffset: view.getUint32(cursor + 42, true) };
      break;
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }

  if (!entry) return new Response("Model asset not found: " + name, { status: 404 });
  if (entry.uncompressedSize > 30 * 1024 * 1024) {
    return new Response("Model asset is larger than the allowed limit.", { status: 413 });
  }

  const local = entry.localOffset;
  if (view.getUint32(local, true) !== 0x04034b50) {
    return new Response("Invalid ZIP file entry.", { status: 500 });
  }
  const localNameLength = view.getUint16(local + 26, true);
  const localExtraLength = view.getUint16(local + 28, true);
  const dataStart = local + 30 + localNameLength + localExtraLength;
  const compressed = zip.slice(dataStart, dataStart + entry.compressedSize);

  let body;
  if (entry.method === 0) {
    body = compressed;
  } else if (entry.method === 8) {
    const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    body = await new Response(stream).arrayBuffer();
  } else {
    return new Response("Unsupported ZIP compression method.", { status: 415 });
  }

  const response = new Response(body, {
    headers: {
      "Content-Type": contentType(name),
      "Content-Length": String(entry.uncompressedSize),
      "Cache-Control": "public, max-age=86400",
      "Access-Control-Allow-Origin": "*"
    }
  });
  ctx.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/model-assets/")) {
      try {
        return await extractModelAsset(request, env, ctx);
      } catch (error) {
        return new Response("Model extraction failed: " + (error?.message || String(error)), { status: 502 });
      }
    }

    for (const [prefix, upstreamBase] of ROUTES) {
      if (url.pathname.startsWith(prefix)) {
        const suffix = url.pathname.slice(prefix.length);
        const upstreamUrl = prefix.endsWith("/") ? upstreamBase + suffix : upstreamBase;
        try {
          const candidates = prefix === "/mediapipe/"
            ? [upstreamUrl, "https://unpkg.com/@mediapipe/tasks-vision@0.10.14/" + suffix]
            : [upstreamUrl];
          let upstream = null;
          let lastError = null;
          for (const candidate of candidates) {
            try {
              const response = await fetch(candidate, {
                method: request.method,
                headers: { "Accept": request.headers.get("Accept") || "*/*" },
                redirect: "follow",
                cf: { cacheTtl: 86400, cacheEverything: true }
              });
              if (response.ok) {
                upstream = response;
                break;
              }
              lastError = new Error("Upstream returned HTTP " + response.status + " for " + candidate);
            } catch (error) {
              lastError = error;
            }
          }
          if (!upstream) {
            return new Response("Asset proxy failed: " + (lastError?.message || "All upstreams failed"), {
              status: 502,
              headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" }
            });
          }
          const headers = new Headers(upstream.headers);
          headers.set("Cache-Control", "public, max-age=86400");
          headers.set("Access-Control-Allow-Origin", "*");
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