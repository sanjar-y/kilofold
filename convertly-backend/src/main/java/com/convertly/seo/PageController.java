package com.convertly.seo;

import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.ResponseBody;

import java.util.ArrayList;
import java.util.List;

/** Serves the React shell for every public URL with per-page SEO tags; unknown slugs get a real 404. */
@Controller
public class PageController {

    private final ToolCatalog catalog;
    private final PageRenderer renderer;

    public PageController(ToolCatalog catalog, PageRenderer renderer) {
        this.catalog = catalog;
        this.renderer = renderer;
    }

    @GetMapping("/")
    @ResponseBody
    public ResponseEntity<String> home() {
        var home = catalog.data().home();
        var jsonLd = renderer.faqAndBreadcrumb(withCommon(home.faq()), null, "/", false, null, null);
        return renderer.ok(new PageRenderer.Seo("/", home.title(), home.description(), home.h1(), home.intro(), jsonLd, true));
    }

    // Matches /compress-image, /about, ... but not /sitemap.xml, /sw.js, /assets/x.js or /api/... (dots and extra segments)
    @GetMapping("/{slug:[a-z0-9-]+}")
    @ResponseBody
    public ResponseEntity<String> page(@PathVariable String slug) {
        var tool = catalog.tool(slug);
        if (tool.isPresent()) {
            var t = tool.get();
            var jsonLd = renderer.faqAndBreadcrumb(withCommon(t.faq()), t.name(), "/" + slug, true, t.name(), t.description());
            return renderer.ok(new PageRenderer.Seo("/" + slug, t.title(), t.description(), t.h1(), t.intro(), jsonLd, true));
        }
        var meta = ToolCatalog.STATIC_PAGES.get(slug);
        if (meta != null) {
            var jsonLd = renderer.faqAndBreadcrumb(List.of(), meta.name(), "/" + slug, false, null, null);
            return renderer.ok(new PageRenderer.Seo("/" + slug, meta.title(), meta.description(), meta.h1(), null, jsonLd, true));
        }
        return renderer.notFound();
    }

    private List<ToolCatalog.Faq> withCommon(List<ToolCatalog.Faq> own) {
        List<ToolCatalog.Faq> all = new ArrayList<>(own);
        all.addAll(catalog.data().commonFaq());
        return all;
    }
}
