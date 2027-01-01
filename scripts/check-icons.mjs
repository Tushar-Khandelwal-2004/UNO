import assert from "node:assert/strict";
import http from "node:http";
import sharp from "sharp";

// Run against next start with the canonical Host so preview-only headers stay out of the audit.
const port = Number(process.argv[2] ?? 3000);

async function get(path, type, status = 200) {
  const response = await new Promise((resolve, reject) => {
    http.get({ hostname: "127.0.0.1", port, path, headers: { host: "playuno.xyz" } }, resolve).on("error", reject);
  });
  assert.equal(response.statusCode, status, path);
  assert.match(response.headers["content-type"], type, path);
  assert.doesNotMatch(response.headers["x-robots-tag"] ?? "", /noindex/i);
  const chunks = [];
  for await (const chunk of response) chunks.push(chunk);
  return Buffer.concat(chunks);
}

const robots = String(await get("/robots.txt", /^text\/plain/));
assert.deepEqual(robots.match(/^User-Agent:.+$/gmi), ["User-Agent: *"]);
const blocked = Array.from(robots.matchAll(/^Disallow: (.*)$/gmi), m => m[1]);
assert(blocked.includes("/room/") && blocked.includes("/api/"));
const icons = ["/icon-48.png", "/brand/favicon.svg", "/favicon.ico", "/apple-touch-icon.png"];

const pages = [
  "/", "/privacy", "/terms", "/guides", "/about", "/how-to-play-uno", "/uno-house-rules", "/play-uno-online-with-friends", "/play-uno-against-computer", "/missing-favicon-test",
];
for (const path of pages) {
  const html = String(await get(path, /^text\/html/, path.startsWith("/missing") ? 404 : 200));
  assert.deepEqual(Array.from(html.matchAll(/<link rel="(?:apple-touch-)?icon"[^>]*href="([^"]+)"/g), m => m[1]), icons);
  const scripts = html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g);
  const sites = Array.from(scripts, match => JSON.parse(match[1]))
    .flatMap(data => data["@graph"] ?? [data])
    .filter(item => item["@type"] === "WebSite");
  assert.equal(sites.length, path === "/" ? 1 : 0);
  if (path === "/") {
    assert.equal(sites[0].name, "PlayUNO");
    assert.equal(sites[0].url, "https://playuno.xyz");
    assert.deepEqual(sites[0].alternateName, ["Play UNO", "playuno.xyz"]);
    assert.match(html, /<title>[^<]*PlayUNO<\/title>/);
    assert.match(html, /property="og:site_name" content="PlayUNO"/);
  }
  console.log(path, "passed");
}
const manifest = JSON.parse(await get("/manifest.webmanifest", /^application\/(manifest\+)?json/));
assert.deepEqual(manifest.icons, [192, 512].map(n => ({
  src: "/icon-" + n + ".png", sizes: n + "x" + n, type: "image/png", purpose: "any",
})));

for (const path of [...icons, "/icon-96.png", ...manifest.icons.map(i => i.src)]) {
  assert(!blocked.some(prefix => path.startsWith(prefix)));
  if (path.endsWith(".ico")) {
    const data = await get(path, /^image\/(x-icon|vnd.microsoft.icon)/);
    assert.equal(data.readUInt16LE(4), 3);
    for (const [i, n] of [16, 32, 48].entries()) {
      const offset = 6 + i * 16;
      const frame = await sharp(data.subarray(data.readUInt32LE(offset + 12))).metadata();
      assert.deepEqual([data[offset], data[offset + 1], frame.width, frame.height],[n, n, n, n]);
    }
  } else {
    const svg = path.endsWith(".svg");
    const n = svg ? 192 : Number(path.match(/\d+/)?.[0] ?? 180);
    const { width, height } = await sharp(await get(path, svg ? /^image\/svg\+xml/ : /^image\/png/)).metadata();
    assert.deepEqual([width, height],[n, n]);
    if (path !== "/apple-touch-icon.png" && path !== "/icon-512.png") assert.equal(n % 48, 0);
  }
  console.log(path, "passed");
}
