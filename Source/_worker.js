const faviconSources = new Map([
  ["linkedin.com", "https://www.linkedin.com/favicon.ico"],
  ["github.com", "https://github.com/favicon.ico"],
  ["youtu.be", "https://www.youtube.com/favicon.ico"],
  ["youtube.com", "https://www.youtube.com/favicon.ico"],
  ["apps.apple.com", "https://apps.apple.com/favicon.ico"],
  ["robokit.vercel.app", "https://robokit.vercel.app/favicon.ico"],
]);

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const hostname = pathname.match(/^\/favicons\/([a-z0-9.-]+)\.ico$/)?.[1];
    if (!hostname) return env.ASSETS.fetch(request);

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    }

    const source = faviconSources.get(hostname);
    if (!source) return new Response(null, { status: 404 });

    try {
      const upstream = await fetch(source, {
        redirect: "manual",
        signal: AbortSignal.timeout(4000),
        cf: { cacheEverything: true, cacheTtlByStatus: { "200": 86400, "300-599": 0 } },
      });
      const maxSize = 128 * 1024;
      if (!upstream.ok || Number(upstream.headers.get("Content-Length")) > maxSize) {
        return new Response(null, { status: 502 });
      }

      const bytes = new Uint8Array(await upstream.arrayBuffer());
      const isIcon = bytes.length >= 22 && bytes[0] === 0 && bytes[1] === 0 &&
        bytes[2] === 1 && bytes[3] === 0 && (bytes[4] !== 0 || bytes[5] !== 0);
      if (!isIcon || bytes.length > maxSize) return new Response(null, { status: 502 });

      return new Response(request.method === "HEAD" ? null : bytes, {
        headers: {
          "Content-Type": "image/x-icon",
          "Content-Length": String(bytes.length),
          "Cache-Control": "public, max-age=86400",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch {
      return new Response(null, { status: 502 });
    }
  },
};
