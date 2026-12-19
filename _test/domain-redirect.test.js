const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const workerPromise = import("../worker/index.mjs").then(({ default: worker }) => worker);

test("redirects www and HTTP requests to the HTTPS apex while preserving paths and queries", async () => {
  const worker = await workerPromise;
  for (const url of [
    "https://www.tonypark.dev/2026/09/24/article/?ref=old",
    "http://tonypark.dev/2026/09/24/article/?ref=old",
  ]) {
    const response = await worker.fetch(new Request(url), { ASSETS: {} });
    assert.equal(response.status, 301);
    assert.equal(
      response.headers.get("location"),
      "https://tonypark.dev/2026/09/24/article/?ref=old",
    );
  }
});

// Fake ASSETS binding: serves the given path → body map, 404 for anything else.
const assets = (files) => ({
  fetch: async (request) => {
    const { pathname } = new URL(request.url);
    if (!(pathname in files)) return new Response("not found", { status: 404 });
    return new Response(request.method === "HEAD" ? null : files[pathname], { headers: { "Content-Type": "text/html" } });
  },
});
const site = assets({
  "/about/": "about page",
  "/2026/10/21/post/": "<html>post</html>",
  "/2026/10/21/post/index.md": "# Post",
  "/llms.txt": "# Tony Park",
  "/assets/a.webp": "img",
  "/assets/main.css": "css",
});

test("serves HTTPS apex requests from static assets", async () => {
  const worker = await workerPromise;
  const response = await worker.fetch(new Request("https://tonypark.dev/about/"), { ASSETS: site });
  assert.equal(await response.text(), "about page");
  assert.equal(response.headers.get("link"), null);
});

test("serves the Markdown copy to agents that ask for it", async () => {
  const worker = await workerPromise;
  for (const [url, body] of [["https://tonypark.dev/2026/10/21/post/", "# Post"], ["https://tonypark.dev/", "# Tony Park"]]) {
    const response = await worker.fetch(new Request(url, { headers: { Accept: "text/markdown, text/html;q=0.9" } }), { ASSETS: site });
    assert.equal(await response.text(), body);
    assert.equal(response.headers.get("content-type"), "text/markdown; charset=utf-8");
    assert.equal(response.headers.get("vary"), "Accept");
  }
});

test("serves HTML when the Accept header ranks Markdown at zero or below HTML", async () => {
  const worker = await workerPromise;
  for (const accept of ["text/markdown;q=0", "text/html, text/markdown;q=0.5", "text/html,application/xhtml+xml,*/*;q=0.8"]) {
    const response = await worker.fetch(new Request("https://tonypark.dev/2026/10/21/post/", { headers: { Accept: accept } }), { ASSETS: site });
    assert.equal(await response.text(), "<html>post</html>", accept);
  }
  const upper = await worker.fetch(new Request("https://tonypark.dev/2026/10/21/post/", { headers: { Accept: "Text/Markdown" } }), { ASSETS: site });
  assert.equal(await upper.text(), "# Post");
});

test("advertises the Markdown copy on HTML pages", async () => {
  const worker = await workerPromise;
  const response = await worker.fetch(new Request("https://tonypark.dev/2026/10/21/post/"), { ASSETS: site });
  assert.equal(await response.text(), "<html>post</html>");
  assert.equal(response.headers.get("vary"), "Accept");
  assert.match(response.headers.get("link"), /<https:\/\/tonypark\.dev\/2026\/10\/21\/post\/index\.md>; rel="alternate"; type="text\/markdown"/);
});

test("points Markdown copies at their canonical page", async () => {
  const worker = await workerPromise;
  const response = await worker.fetch(new Request("https://tonypark.dev/2026/10/21/post/index.md"), { ASSETS: site });
  assert.equal(response.headers.get("content-type"), "text/markdown; charset=utf-8");
  assert.equal(response.headers.get("link"), '<https://tonypark.dev/2026/10/21/post/>; rel="canonical"');
});

test("caches media for a month but keeps CSS revalidating", async () => {
  const worker = await workerPromise;
  const image = await worker.fetch(new Request("https://tonypark.dev/assets/a.webp"), { ASSETS: site });
  assert.match(image.headers.get("cache-control"), /max-age=2592000/);
  const css = await worker.fetch(new Request("https://tonypark.dev/assets/main.css"), { ASSETS: site });
  assert.equal(css.headers.get("cache-control"), null);
});

test("keeps the GitHub Pages alias on a 301 to the new domain", () => {
  assert.equal(readFileSync("CNAME", "utf8").trim(), "tonypark.dev");
});

test("forwards /sh to the SH binding", async () => {
  const worker = await workerPromise;
  const env = { ASSETS: site, SH: { fetch: async () => new Response("sh") } };
  for (const path of ["/sh", "/sh/", "/sh/api/state"]) {
    const response = await worker.fetch(new Request(`https://tonypark.dev${path}`), env);
    assert.equal(await response.text(), "sh", path);
  }
  for (const path of ["/shop/", "/shelf"]) {
    const response = await worker.fetch(new Request(`https://tonypark.dev${path}`), env);
    assert.notEqual(await response.text(), "sh", path);
  }
  const redirect = await worker.fetch(new Request("https://www.tonypark.dev/sh/"), env);
  assert.equal(redirect.status, 301);
  assert.equal(redirect.headers.get("location"), "https://tonypark.dev/sh/");
  const http = await worker.fetch(new Request("http://tonypark.dev/sh/api/state"), env);
  assert.equal(http.status, 301);
});
