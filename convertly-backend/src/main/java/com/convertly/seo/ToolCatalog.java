package com.convertly.seo;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Loads tools.json - the single source of truth for page titles, descriptions, H1s and FAQs.
 * The React app imports the very same file, so server-rendered meta tags and client content never drift apart.
 */
@Component
public class ToolCatalog {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Faq(String q, String a) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Page(String slug, String name, String title, String description, String h1, String intro, List<Faq> faq) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Data(List<Faq> commonFaq, Page home, List<Page> tools) {}

    public record StaticPage(String title, String description, String h1, String name) {}

    /** slug -> metadata for the non-tool pages. Keep in sync with src/pages/StaticPages.jsx. */
    public static final Map<String, StaticPage> STATIC_PAGES = new LinkedHashMap<>();

    static {
        STATIC_PAGES.put("about", new StaticPage(
                "About Kilofold - Free, Private File Tools",
                "Learn how Kilofold converts and compresses files entirely in your browser so nothing is ever uploaded.",
                "About Kilofold", "About"));
        STATIC_PAGES.put("privacy-policy", new StaticPage(
                "Privacy Policy - Kilofold",
                "Kilofold processes files locally in your browser. Read how we handle cookies, advertising and your data.",
                "Privacy Policy", "Privacy Policy"));
        STATIC_PAGES.put("contact", new StaticPage(
                "Contact Kilofold - Feedback & Support",
                "Questions, bug reports or tool ideas? Get in touch with the Kilofold team.",
                "Contact Us", "Contact"));
    }

    private final Data data;

    public ToolCatalog(ObjectMapper mapper) throws IOException {
        try (var in = new ClassPathResource("tools.json").getInputStream()) {
            this.data = mapper.readValue(in, Data.class);
        }
    }

    public Data data() {
        return data;
    }

    public Optional<Page> tool(String slug) {
        return data.tools().stream().filter(t -> t.slug().equals(slug)).findFirst();
    }
}
