# Writes a Markdown copy of every indexable post (/<post-url>/index.md) and the
# whole corpus as /llms-full.txt, so AI agents read text instead of ~6x more HTML.
# worker/index.mjs serves the copies on `Accept: text/markdown`; llms.txt lists them.
module MarkdownCopies
  class Generator < Jekyll::Generator
    priority :lowest

    def generate(site)
      posts = site.posts.docs.reverse.select { |post| post.data["sitemap"] != false }
      copies = posts.map do |post|
        post.data["markdown_url"] = "#{post.url}index.md"
        add_page(site, post.data["markdown_url"], document(site, post))
      end
      add_page(site, "/llms-full.txt", "# #{site.config['title']}\n\n> #{site.config['description']}\n\n" + copies.map(&:content).join("\n\n"))
    end

    private

    def document(site, post)
      summary = (post.data["description"] || post.data["excerpt"]).to_s.gsub(/<[^>]+>/, "").strip
      [
        "# #{post.data['title']}",
        "",
        "- URL: #{site.config['url']}#{post.url}",
        "- Author: #{site.config.dig('author', 'name')}",
        "- Published: #{post.date.strftime('%Y-%m-%d')}",
        ("- Summary: #{summary}" unless summary.empty?),
        "",
        post.content.strip,
        "",
      ].compact.join("\n")
    end

    def add_page(site, url, content)
      page = Jekyll::PageWithoutAFile.new(site, site.source, File.dirname(url), "#{File.basename(url)}.txt")
      page.content = content
      page.data.merge!("layout" => nil, "permalink" => url, "sitemap" => false, "markdown_copy" => true)
      site.pages << page
      page
    end
  end

  # Agents fetch copies out of context, so make site-relative links absolute.
  Jekyll::Hooks.register :pages, :post_render do |page|
    next unless page.data["markdown_copy"]

    origin = page.site.config["url"]
    page.output = page.output.gsub(%r{(\]\(|\bsrc="|\bhref=")/(?!/)}, "\\1#{origin}/")
  end
end
