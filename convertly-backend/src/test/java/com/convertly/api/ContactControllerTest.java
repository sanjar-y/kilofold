package com.convertly.api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {"spring.mail.host=smtp.example.test", "app.contact.mail-to=owner@example.test", "app.contact.rate-limit-per-hour=3"})
@AutoConfigureMockMvc
class ContactControllerTest {

    @Autowired
    MockMvc mvc;

    @MockBean
    JavaMailSender mailSender;

    private static MockHttpServletRequestBuilder request(String ip, String body) {
        return post("/api/contact").contentType(MediaType.APPLICATION_JSON).header("X-Forwarded-For", ip).content(body);
    }

    private static String body(String email, String website, long elapsed) {
        return """
                {"name":"Ada","email":"%s","message":"Hello there","website":"%s","elapsedMs":%d}
                """.formatted(email, website, elapsed);
    }

    @Test
    void validMessageIsEmailed() throws Exception {
        mvc.perform(request("10.1.0.1", body("ada@example.test", "", 5000)))
                .andExpect(status().isAccepted()).andExpect(jsonPath("$.status").value("received"));
        verify(mailSender).send(any(SimpleMailMessage.class));
    }

    @Test
    void invalidEmailIsRejected() throws Exception {
        mvc.perform(request("10.1.0.2", body("not-an-email", "", 5000))).andExpect(status().isBadRequest());
        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }

    @Test
    void blankMessageIsRejected() throws Exception {
        mvc.perform(request("10.1.0.3", """
                {"name":"Ada","email":"ada@example.test","message":" ","website":"","elapsedMs":5000}"""))
                .andExpect(status().isBadRequest());
    }

    @Test
    void honeypotAndTimeTrapAreAcceptedSilentlyButNeverDelivered() throws Exception {
        mvc.perform(request("10.1.0.4", body("bot@example.test", "http://spam.test", 5000))).andExpect(status().isAccepted());
        mvc.perform(request("10.1.0.5", body("bot@example.test", "", 100))).andExpect(status().isAccepted());
        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }

    @Test
    void rateLimitsPerClient() throws Exception {
        for (int i = 0; i < 3; i++) {
            mvc.perform(request("10.1.0.6", body("ada@example.test", "", 5000))).andExpect(status().isAccepted());
        }
        mvc.perform(request("10.1.0.6", body("ada@example.test", "", 5000))).andExpect(status().isTooManyRequests());
        mvc.perform(request("10.1.0.7", body("ada@example.test", "", 5000))).andExpect(status().isAccepted());
    }
}
