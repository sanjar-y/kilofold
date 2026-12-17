package com.convertly.seo;

import com.convertly.config.SiteProperties;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.List;

/** /sitemap.xml, /robots.txt and /ads.txt. */
@RestController
public class SeoFilesController {

    private final ToolCatalog catalog;
    private final SiteProperties site;

    public SeoFilesController(ToolCatalog catalog, SiteProperties site) {
        this.catalog = catalog;
        this.site = site;
    }

    @GetMapping(value = "/sitemap.xml", produces = MediaType.APPLICATION_XML_VALUE)
    public String sitemap() {
        List<String[]> urls = new ArrayList<>(); // {path, priority}
        urls.add(new String[]{"/", "1.0"});
        catalog.data().tools().forEach(t -> urls.add(new String[]{"/" + t.slug(), "0.9"}));
        ToolCatalog.STATIC_PAGES.keySet().forEach(s -> urls.add(new String[]{"/" + s, "0.3"}));

        StringBuilder xml = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n")
                .append("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");
        for (String[] u : urls) {
            xml.append("  <url><loc>").append(site.origin()).append(u[0]).append("</loc><priority>").append(u[1]).append("</priority></url>\n");
        }
        return xml.append("</urlset>\n").toString();
    }

    @GetMapping(value = "/robots.txt", produces = MediaType.TEXT_PLAIN_VALUE)
    public String robots() {
        return "User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /actuator/\n\nSitemap: " + site.origin() + "/sitemap.xml\n";
    }

    @GetMapping(value = "/ads.txt", produces = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> adsTxt() {
        String raw = site.adsTxt();
        if (raw == null || raw.isBlank()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(String.join("\n", raw.split("\\s*\\|\\s*")) + "\n");
    }
}
