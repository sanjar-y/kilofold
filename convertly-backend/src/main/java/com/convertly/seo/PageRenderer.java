package com.convertly.seo;

import com.convertly.config.SiteProperties;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Turns the React shell (static/index.html) into a page with unique title, description, canonical, Open Graph tags,
 * JSON-LD and crawler-visible content. React replaces the content on load.
 */
@Component
public class PageRenderer {

    public record Seo(String path, String title, String description, String h1, String intro,
                      List<Map<String, Object>> jsonLd, boolean indexable) {}

    private static final MediaType HTML = new MediaType("text", "html", StandardCharsets.UTF_8);
    private static final Pattern TITLE = Pattern.compile("<title>.*?</title>", Pattern.DOTALL);
    private static final String ROOT = "<div id=\"root\"></div>";
    private static final String FALLBACK_SHELL = "<!doctype html><html lang=\"en\"><head><meta charset=\"UTF-8\"><title></title></head>"
            + "<body>" + ROOT + "</body></html>";

    private final SiteProperties site;
    private final ObjectMapper mapper;
    private final String shell;

    public PageRenderer(SiteProperties site, ObjectMapper mapper) throws IOException {
        this.site = site;
        this.mapper = mapper;
        var index = new ClassPathResource("static/index.html");
        this.shell = index.exists()
                ? new String(index.getInputStream().readAllBytes(), StandardCharsets.UTF_8)
                : FALLBACK_SHELL;
    }

    public ResponseEntity<String> ok(Seo seo) {
        return respond(200, seo);
    }

    public ResponseEntity<String> notFound() {
        return respond(404, new Seo("/404", "Page not found - Kilofold", "The page you are looking for does not exist.",
                "Page not found", null, List.of(), false));
    }

    public ResponseEntity<String> serverError() {
        return respond(500, new Seo("/500", "Something went wrong - Kilofold", "An unexpected error occurred. Please try again.",
                "Something went wrong", null, List.of(), false));
    }

    private ResponseEntity<String> respond(int status, Seo seo) {
        return ResponseEntity.status(status)
                .contentType(HTML)
                .header("Cache-Control", "no-cache")
                .body(render(seo));
    }

    private String render(Seo seo) {
        String url = site.origin() + seo.path();
        StringBuilder head = new StringBuilder()
                .append(meta("name", "description", seo.description()))
                .append("<link rel=\"canonical\" href=\"").append(esc(url)).append("\">\n")
                .append(meta("property", "og:type", "website"))
                .append(meta("property", "og:site_name", "Kilofold"))
                .append(meta("property", "og:title", seo.title()))
                .append(meta("property", "og:description", seo.description()))
                .append(meta("property", "og:url", url))
                .append(meta("property", "og:image", site.origin() + "/og-image.png"))
                .append(meta("property", "og:image:width", "1200"))
                .append(meta("property", "og:image:height", "630"))
                .append(meta("name", "twitter:card", "summary_large_image"))
                .append(meta("name", "twitter:title", seo.title()))
                .append(meta("name", "twitter:description", seo.description()))
                .append(meta("name", "twitter:image", site.origin() + "/og-image.png"));
        if (!seo.indexable()) {
            head.append(meta("name", "robots", "noindex"));
        }
        appendAdsenseMeta(head);
        seo.jsonLd().forEach(ld -> head.append(jsonLdScript(ld)));

        String html = TITLE.matcher(shell).replaceFirst(Matcher.quoteReplacement("<title>" + esc(seo.title()) + "</title>"));
        html = html.replace("</head>", head + "</head>");
        String body = "<div id=\"root\"><h1>" + esc(seo.h1()) + "</h1><p>" + esc(seo.description()) + "</p>"
                + (seo.intro() == null ? "" : "<p>" + esc(seo.intro()) + "</p>") + "</div>";
        return html.replace(ROOT, body);
    }

    private void appendAdsenseMeta(StringBuilder head) {
        var ads = site.adsense();
        if (ads == null || !ads.enabled()) {
            return;
        }
        head.append(meta("name", "kilofold:adsense-client", ads.client()));
        if (ads.slotBanner() != null && !ads.slotBanner().isBlank()) {
            head.append(meta("name", "kilofold:adsense-slot-banner", ads.slotBanner()));
        }
        if (ads.slotSidebar() != null && !ads.slotSidebar().isBlank()) {
            head.append(meta("name", "kilofold:adsense-slot-sidebar", ads.slotSidebar()));
        }
    }

    private String jsonLdScript(Map<String, Object> ld) {
        try {
            return "<script type=\"application/ld+json\">"
                    + mapper.writeValueAsString(ld).replace("</", "<\\/").replace("<!--", "<\\!--")
                    + "</script>\n";
        } catch (JsonProcessingException e) {
            return "";
        }
    }

    public List<Map<String, Object>> faqAndBreadcrumb(List<ToolCatalog.Faq> faq, String crumbName, String path, boolean webApp,
                                                      String name, String description) {
        List<Map<String, Object>> out = new ArrayList<>();
        if (faq != null && !faq.isEmpty()) {
            out.add(ordered(
                    "@context", "https://schema.org",
                    "@type", "FAQPage",
                    "mainEntity", faq.stream().map(f -> ordered(
                            "@type", "Question",
                            "name", f.q(),
                            "acceptedAnswer", ordered("@type", "Answer", "text", f.a()))).toList()));
        }
        if (crumbName != null) {
            out.add(ordered(
                    "@context", "https://schema.org",
                    "@type", "BreadcrumbList",
                    "itemListElement", List.of(
                            ordered("@type", "ListItem", "position", 1, "name", "Kilofold", "item", site.origin() + "/"),
                            ordered("@type", "ListItem", "position", 2, "name", crumbName, "item", site.origin() + path))));
        }
        if (webApp) {
            out.add(ordered(
                    "@context", "https://schema.org",
                    "@type", "WebApplication",
                    "name", name,
                    "url", site.origin() + path,
                    "description", description,
                    "applicationCategory", "UtilitiesApplication",
                    "operatingSystem", "Any",
                    "browserRequirements", "Requires JavaScript",
                    "offers", ordered("@type", "Offer", "price", "0", "priceCurrency", "USD")));
        }
        return out;
    }

    private static Map<String, Object> ordered(Object... kv) {
        Map<String, Object> m = new LinkedHashMap<>();
        for (int i = 0; i < kv.length; i += 2) {
            m.put((String) kv[i], kv[i + 1]);
        }
        return m;
    }

    private static String meta(String attr, String name, String content) {
        return "<meta " + attr + "=\"" + esc(name) + "\" content=\"" + esc(content) + "\">\n";
    }

    private static String esc(String s) {
        return HtmlUtils.htmlEscape(s, "UTF-8");
    }
}
