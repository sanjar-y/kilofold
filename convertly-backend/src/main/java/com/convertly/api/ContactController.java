package com.convertly.api;

import com.convertly.security.ClientIp;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Feedback endpoint: the only data that ever reaches the server, never user files. */
@RestController
@RequestMapping("/api")
public class ContactController {

    private static final Logger log = LoggerFactory.getLogger(ContactController.class);
    private static final int MAX_TRACKED_CLIENTS = 10_000;
    private static final Map<String, String> RECEIVED = Map.of("status", "received");

    public record ContactRequest(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Email @Size(max = 200) String email,
            @NotBlank @Size(max = 3000) String message,
            String website /* honeypot: real people leave it empty */,
            Long elapsedMs /* time-trap: milliseconds the form was open */) {}

    private final ObjectProvider<JavaMailSender> mailSender;
    private final String mailHost;
    private final String mailTo;
    private final String mailFrom;
    private final long minFillMillis;
    private final int ratePerHour;
    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();

    public ContactController(ObjectProvider<JavaMailSender> mailSender,
                             @Value("${spring.mail.host:}") String mailHost,
                             @Value("${app.contact.mail-to:}") String mailTo,
                             @Value("${app.contact.mail-from:no-reply@localhost}") String mailFrom,
                             @Value("${app.contact.min-fill-millis:3000}") long minFillMillis,
                             @Value("${app.contact.rate-limit-per-hour:5}") int ratePerHour) {
        this.mailSender = mailSender;
        this.mailHost = mailHost;
        this.mailTo = mailTo;
        this.mailFrom = mailFrom;
        this.minFillMillis = minFillMillis;
        this.ratePerHour = ratePerHour;
    }

    @PostMapping("/contact")
    public ResponseEntity<Map<String, String>> contact(@Valid @RequestBody ContactRequest req, HttpServletRequest http) {
        if (!bucketFor(ClientIp.of(http)).tryConsume(1)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(Map.of("status", "rate_limited"));
        }
        if (looksLikeBot(req)) {
            return ResponseEntity.accepted().body(RECEIVED); // silently drop bots
        }
        return deliver(req) ? ResponseEntity.accepted().body(RECEIVED)
                : ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("status", "unavailable"));
    }

    private boolean looksLikeBot(ContactRequest req) {
        boolean honeypot = req.website() != null && !req.website().isBlank();
        boolean tooFast = req.elapsedMs() == null || req.elapsedMs() < minFillMillis;
        return honeypot || tooFast;
    }

    private boolean deliver(ContactRequest req) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null || mailHost.isBlank() || mailTo.isBlank()) {
            log.info("Contact message from '{}' <{}>: {}", oneLine(req.name()), oneLine(req.email()), oneLine(req.message()));
            return true;
        }
        var mail = new SimpleMailMessage();
        mail.setFrom(mailFrom);
        mail.setTo(mailTo);
        mail.setReplyTo(oneLine(req.email()));
        mail.setSubject("Kilofold contact: " + oneLine(req.name()));
        mail.setText("From: " + oneLine(req.name()) + " <" + oneLine(req.email()) + ">\n\n" + req.message());
        try {
            sender.send(mail);
            return true;
        } catch (MailException e) {
            log.error("Could not deliver contact message", e);
            return false;
        }
    }

    private Bucket bucketFor(String client) {
        if (buckets.size() > MAX_TRACKED_CLIENTS) {
            buckets.clear();
        }
        return buckets.computeIfAbsent(client, k -> Bucket.builder()
                .addLimit(Bandwidth.builder().capacity(ratePerHour).refillIntervally(ratePerHour, Duration.ofHours(1)).build())
                .build());
    }

    private static String oneLine(String s) {
        return s.replaceAll("[\\r\\n]+", " "); // prevents log and mail-header injection
    }
}
