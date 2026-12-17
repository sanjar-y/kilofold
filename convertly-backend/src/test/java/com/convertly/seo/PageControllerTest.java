package com.convertly.seo;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import java.util.HashSet;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "app.base-url=https://example.test")
@AutoConfigureMockMvc
class PageControllerTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ToolCatalog catalog;

    @Test
    void toolPageHasUniqueSeoTags() throws Exception {
        var tool = catalog.tool("merge-pdf").orElseThrow();
        mvc.perform(get("/merge-pdf"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("<title>" + tool.title().replace("&", "&amp;") + "</title>")))
                .andExpect(content().string(containsString("rel=\"canonical\" href=\"https://example.test/merge-pdf\"")))
                .andExpect(content().string(containsString("<h1>" + tool.h1() + "</h1>")))
                .andExpect(content().string(containsString("\"@type\":\"FAQPage\"")))
                .andExpect(content().string(containsString("\"@type\":\"BreadcrumbList\"")))
                .andExpect(content().string(containsString("\"@type\":\"WebApplication\"")))
                .andExpect(content().string(containsString("property=\"og:image\"")))
                .andExpect(header().string("Content-Security-Policy", containsString("default-src 'self'")))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));
    }

    @Test
    void homeAndStaticPagesRender() throws Exception {
        mvc.perform(get("/")).andExpect(status().isOk())
                .andExpect(content().string(containsString("\"@type\":\"FAQPage\"")))
                .andExpect(content().string(containsString("rel=\"canonical\" href=\"https://example.test/\"")));
        for (String slug : new String[]{"about", "privacy-policy", "contact"}) {
            mvc.perform(get("/" + slug)).andExpect(status().isOk())
                    .andExpect(content().string(containsString("href=\"https://example.test/" + slug + "\"")))
                    .andExpect(content().string(containsString("\"@type\":\"BreadcrumbList\"")));
        }
    }

    @Test
    void everyToolHasADistinctTitleAndDescription() {
        Set<String> titles = new HashSet<>();
        Set<String> descriptions = new HashSet<>();
        catalog.data().tools().forEach(t -> {
            titles.add(t.title());
            descriptions.add(t.description());
        });
        assertThat(titles).hasSize(27);
        assertThat(descriptions).hasSize(27);
    }

    @Test
    void unknownSlugReturnsNoindex404() throws Exception {
        mvc.perform(get("/does-not-exist")).andExpect(status().isNotFound())
                .andExpect(content().string(containsString("noindex")));
    }

    @Test
    void indexHtmlRedirectsToRoot() throws Exception {
        mvc.perform(get("/index.html")).andExpect(status().isMovedPermanently()).andExpect(redirectedUrl("/"));
    }
}
