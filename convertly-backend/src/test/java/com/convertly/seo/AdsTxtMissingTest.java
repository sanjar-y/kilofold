package com.convertly.seo;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AdsTxtMissingTest {

    @Autowired
    MockMvc mvc;

    @Test
    void adsTxtIsNotFoundWhenNotConfigured() throws Exception {
        mvc.perform(get("/ads.txt")).andExpect(status().isNotFound());
    }

    @Test
    void noAdsenseMarkupOrGoogleCspWithoutPublisherId() throws Exception {
        mvc.perform(get("/")).andExpect(content().string(not(containsString("adsense-client"))))
                .andExpect(header().string("Content-Security-Policy", not(containsString("googlesyndication"))));
    }
}
