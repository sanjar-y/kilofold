package com.convertly.seo;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "app.base-url=https://example.test",
        "app.ads-txt=google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0|example.com, 1, RESELLER"})
@AutoConfigureMockMvc
class SeoFilesControllerTest {

    @Autowired
    MockMvc mvc;

    @Test
    void sitemapListsHomeToolsAndStaticPages() throws Exception {
        String xml = mvc.perform(get("/sitemap.xml")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(xml.split("<loc>", -1).length - 1).isEqualTo(1 + 27 + 3);
        assertThat(xml).contains("<loc>https://example.test/</loc>", "<loc>https://example.test/merge-pdf</loc>",
                "<loc>https://example.test/privacy-policy</loc>");
    }

    @Test
    void robotsPointsToTheSitemap() throws Exception {
        mvc.perform(get("/robots.txt")).andExpect(status().isOk())
                .andExpect(content().string(containsString("Sitemap: https://example.test/sitemap.xml")));
    }

    @Test
    void adsTxtComesFromConfiguration() throws Exception {
        mvc.perform(get("/ads.txt")).andExpect(status().isOk())
                .andExpect(content().string("google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\nexample.com, 1, RESELLER\n"));
    }
}
