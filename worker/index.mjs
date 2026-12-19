const ORIGIN = "https://tonypark.dev";
// shortcut: images and fonts are not fingerprinted, so a file replaced in place stays stale in browsers for up to 30 days; rename it to bust the cache.
const LONG_LIVED = /\.(?:avif|webp|jpe?g|png|gif|svg|ico|woff2|pdf|mp4)$/i;

// "/" maps to llms.txt; a page URL maps to the Markdown copy from _plugins/markdown_copies.rb.
const markdownPath = (pathname) => (pathname === "/" ? "/llms.txt" : `${pathname}index.md`);

export default {
	async fetch(request, env) {
		const url = new URL(request.url);

		if (url.hostname === "www.tonypark.dev" || url.protocol !== "https:") {
			url.hostname = "tonypark.dev";
			url.protocol = "https:";
			return Response.redirect(url.toString(), 301);
		}

		if (url.pathname === "/sh" || url.pathname.startsWith("/sh/")) return env.SH.fetch(request);

		if (!url.pathname.endsWith("/")) {
			const response = await env.ASSETS.fetch(request);
			if (!response.ok) return response;
			if (url.pathname.endsWith(".md")) return withHeaders(response, markdownHeaders(url.pathname.slice(0, -"index.md".length)));
			if (LONG_LIVED.test(url.pathname)) return withHeaders(response, { "Cache-Control": "public, max-age=2592000, stale-while-revalidate=604800" });
			return response;
		}

		// Agents that ask for Markdown get it at the canonical URL (content negotiation).
		const mdUrl = new URL(markdownPath(url.pathname), ORIGIN);
		const accept = request.headers.get("Accept") || "";
		const markdownQuality = quality(accept, "text/markdown");
		const wantsMarkdown = markdownQuality > 0 && markdownQuality >= quality(accept, "text/html");
		const [page, markdown] = await Promise.all([
			wantsMarkdown ? null : env.ASSETS.fetch(request),
			env.ASSETS.fetch(new Request(mdUrl, { method: wantsMarkdown ? request.method : "HEAD" })),
		]);
		if (!markdown.ok) return page || env.ASSETS.fetch(request);
		if (wantsMarkdown) return withHeaders(markdown, { ...markdownHeaders(url.pathname), Vary: "Accept" });
		if (!page.ok) return page;
		return withHeaders(page, {
			Vary: "Accept",
			Link: `<${mdUrl}>; rel="alternate"; type="text/markdown", <${ORIGIN}/llms.txt>; rel="describedby"; type="text/markdown", <${ORIGIN}/sitemap.xml>; rel="sitemap"`,
		});
	},
};

// q-value that an Accept header gives a media type: 1 when listed without q, 0 when absent.
function quality(accept, type) {
	for (const range of accept.toLowerCase().split(",")) {
		const [name, ...params] = range.split(";").map((part) => part.trim());
		if (name !== type) continue;
		const q = params.find((param) => param.startsWith("q="));
		return q ? Number(q.slice(2)) || 0 : 1;
	}
	return 0;
}

function markdownHeaders(pagePath) {
	return {
		"Content-Type": "text/markdown; charset=utf-8",
		Link: `<${ORIGIN}${pagePath}>; rel="canonical"`,
	};
}

function withHeaders(response, headers) {
	const copy = new Response(response.body, response);
	for (const [name, value] of Object.entries(headers)) copy.headers.set(name, value);
	return copy;
}
