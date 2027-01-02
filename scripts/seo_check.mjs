// Run from repository root. SEO_PORT reuses a running production build.
import assert from "node:assert/strict";
import { spawn, execSync } from "node:child_process";
import { tsImport } from "tsx/esm/api";
import { get } from "node:http";
import { setTimeout as delay } from "node:timers/promises";

const port = Number(process.env.SEO_PORT || 3412);
const origin = "https://playuno.xyz";
const env = { ...process.env, VERCEL_ENV: "production" };
let server;

function request(path, host = "playuno.xyz") {
  return new Promise((resolve, reject) => {
    get({ hostname: "127.0.0.1", port, path, headers: { host } }, res => {
      const chunks = [];
      res.on("data", chunk => chunks.push(chunk));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
      res.on("error", reject);
    }).on("error", reject);
  });
}

async function read(path) {
  const result = await request(path);
  assert.equal(result.status, 200, path + " returned " + result.status);
  assert(!result.headers["x-robots-tag"], path + " blocked on production");
  return result.body.toString();
}

const matches = (html, regex) => Array.from(html.matchAll(regex), m => m[1]);
const attributes = tag => Object.fromEntries(Array.from(tag.matchAll(/([\w:-]+)="([^"]*)"/g), m => [m[1], m[2].replaceAll("&amp;", "&")]));
const tags = (html, tag) => matches(html, new RegExp("(<" + tag + "\\b[^>]*>)", "gi")).map(attributes);

function validateSchema(html, path) {
  const blocks = matches(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g);
  assert(blocks.length, path);
  const nodes = blocks.flatMap(block => {
    const data = JSON.parse(block);
    assert.equal(data["@context"], "https://schema.org");
    return data["@graph"] || [data];
  });
  if (path === "/") {
    assert.deepEqual(nodes.map(n => n["@type"]).sort(), ["Person", "WebApplication", "WebSite"]);
    const app = nodes.find(n => n["@type"] === "WebApplication");
    assert.equal(app.applicationCategory, "GameApplication");
    assert.equal(app.offers["@type"], "Offer");
    assert.equal(app.offers.price, 0);
  } else {
    assert.equal(nodes[0]["@type"], "BreadcrumbList");
    const items = nodes[0].itemListElement;
    assert.equal(items.at(-1).item, origin + path);
    items.forEach((item, i) => {
      assert.equal(item["@type"], "ListItem");
      assert.equal(item.position, i + 1);
      assert(item.name && item.item.startsWith(origin + "/"));
    });
  }
}

async function check() {
  // A Vercel preview must be blocked even with a custom domain.
  const config = await tsImport("../apps/web/next.config.ts", import.meta.url);
  const previous = process.env.VERCEL_ENV;
  try {
    process.env.VERCEL_ENV = "preview";
    const rules = await (config.default.default ?? config.default).headers();
    assert(rules.some(rule => rule.source === "/:path*" && !rule.has?.length && !rule.missing?.length &&
      rule.headers.some(h => h.key === "X-Robots-Tag" && h.value === "noindex")));
  } finally {
    if (previous === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = previous;
  }
  const robots = await read("/robots.txt");
  for (const rule of ["User-Agent: *", "Allow: /", "Sitemap: " + origin + "/sitemap.xml",
    ...["room", "rooms", "api", "socket.io", "proof"].map(p => "Disallow: /" + p + "/")]) {
    assert(robots.toLowerCase().split(/\r?\n/).includes(rule.toLowerCase()), rule);
  }
  const sitemap = await request("/sitemap.xml");
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers["content-type"], /^(application|text)\/xml\b/i);
  assert(!sitemap.headers["x-robots-tag"]);
  const xml = sitemap.body.toString();
  assert.match(xml, /<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
  const urls = matches(xml, /<loc>(.*?)<\/loc>/g);
  assert(urls.includes(origin + "/"));
  const dates = matches(xml, /<lastmod>(.*?)<\/lastmod>/g);
  assert.equal(urls.length, new Set(urls).size);
  assert.equal(dates.length, urls.length);
  assert(dates.every(d => Date.parse(d) <= Date.now()));
  const rows = [], links = new Map(), titles = new Set(), descriptions = new Set();
  for (const [index, url] of urls.entries()) {
    const path = new URL(url).pathname;
    assert.equal(url, origin + path);
    const raw = await read(path);
    validateSchema(raw, path);
    const html = raw.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
    const updated = tags(html, "time").find(tag => tag.dateTime || tag.datetime);
    if (updated) {
      assert.equal(updated.dateTime || updated.datetime, dates[index].slice(0, 10), path + " has a stale revision date");
    }
    const meta = Object.fromEntries(tags(html, "meta").map(m => [m.name || m.property, m.content]));
    const names = matches(html, /<title>(.*?)<\/title>/g);
    const title = names[0], desc = meta.description;
    assert.equal(names.length, 1);
    assert(title && title.length < 60 && !titles.has(title), title);
    assert(desc && desc.length >= 140 && desc.length <= 160 && !descriptions.has(desc), desc);
    titles.add(title);
    descriptions.add(desc);
    assert(!/noindex/i.test(html), path);
    const h1 = tags(html, "h1").length;
    assert.equal(h1, 1, path);
    assert.deepEqual(tags(html, "link").filter(l => l.rel === "canonical").map(l => new URL(l.href).href), [url]);
    assert.equal(new URL(meta["og:url"]).href, url);
    assert.equal(meta["twitter:card"], "summary_large_image");
    for (const prefix of ["og:", "twitter:"]) {
      assert.equal(meta[prefix + "title"], title);
      assert.equal(meta[prefix + "description"], desc);
      assert.equal(meta[prefix + "image"], origin + "/og.png");
      assert(meta[prefix + "image:alt"]);
    }
    for (const img of tags(html, "img")) assert("alt" in img && img.width && img.height, img.src);
    const anchors = tags(html, "a").map(a => new URL(a.href, url)).filter(a => a.origin === origin);
    links.set(path, { anchors, html });
    rows.push({ path, status: 200, title: title.length, description: desc.length, h1, canonical: url, jsonLD: true, indexable: true });
  }
  for (const [path, { anchors }] of links) {
    assert(links.get("/").anchors.some(a => a.pathname === path), "Missing home link " + path);
    for (const { pathname, hash } of anchors) {
      assert(links.has(pathname), path + " links to " + pathname);
      if (hash) assert(links.get(pathname).html.includes('id="' + hash.slice(1) + '"'), pathname + hash);
    }
  }
  for (const path of ["/how-to-play-uno", "/uno-house-rules", "/play-uno-against-computer", "/play-uno-online-with-friends"]) {
    if (path.startsWith("/play-uno-")) {
      const html = links.get(path).html;
      const entry = html.match(/<main\b[^>]*>[\s\S]*?<section\b[^>]*id="quick-start"[^>]*>([\s\S]*?)<\/section>/i)?.[1];
      assert(entry && entry.includes('name="displayName"') && entry.includes('href="#join"'), path + " lacks room controls");
      assert.equal(tags(html, "section").filter(s => s.id === "quick-start").length, 1);
      continue;
    }
    const main = links.get(path)?.html.match(/<main\b[^>]*>([\s\S]*?)<section\b/i)?.[1];
    assert(main && tags(main, "a").some(a => a.href === "/#play-now"), path + " lacks a direct start link before the first section");
  }
  const invite = await read("/?room=0ABCDE");
  assert.deepEqual(tags(invite, "link").filter(l => l.rel === "canonical").map(l => new URL(l.href).href), [origin + "/"]);
  for (const path of ["/room/ABC123", "/room/bad", "/proof/cards"]) {
    const html = await read(path);
    assert(tags(html, "meta").some(m => m.name === "robots" && /noindex.*nofollow/.test(m.content)), path);
    if (path.endsWith("bad")) assert(html.includes("try joining again"));
  }
  assert.equal((await request("/missing-seo-test")).status, 404);
  for (const host of ["localhost", "preview.example.org", "uno-staging.workers.dev"]) {
    assert.equal((await request("/", host)).headers["x-robots-tag"], "noindex", host);
  }
  for (const host of ["www.playuno.xyz", "uno.vercel.app"]) {
    const redirect = await request("/guides", host);
    assert.equal(redirect.status, 308);
    assert.equal(redirect.headers.location, origin + "/guides");
  }
  const old = await request("/how-to-play");
  assert.equal(old.status, 308);
  assert(urls.includes(old.headers.location));
  const manifest = JSON.parse(await read("/manifest.webmanifest"));
  assert(manifest.name && manifest.short_name && manifest.theme_color && manifest.icons.length);
  for (const path of ["/brand/favicon.svg", "/favicon.ico", "/icon-48.png", "/apple-touch-icon.png", "/og.png", ...manifest.icons.map(i => i.src)]) {
    const asset = await request(path);
    assert.equal(asset.status, 200, path);
    assert(asset.headers["content-type"].startsWith("image/"), path);
    if (path.endsWith(".png")) {
      const size = Number(path.match(/\d+/)?.[0] || 180);
      assert.deepEqual([asset.body.readUInt32BE(16), asset.body.readUInt32BE(20)], path === "/og.png" ? [1200, 630] : [size, size]);
    }
  }
  console.table(rows);
}

try {
  if (!process.env.SEO_PORT) {
    execSync("npm run build", { env, stdio: "inherit" });
    server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "apps/web", "-p", String(port), "-H", "127.0.0.1"], { env, stdio: "inherit" });
    for (let i = 0; i < 120; i++) {
      assert.equal(server.exitCode, null);
      if (await request("/").catch(() => null)) break;
      await delay(500);
    }
  }
  await check();
} finally {
  server?.kill();
}
