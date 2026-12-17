package com.convertly.security;

import com.convertly.config.SiteProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** Adds CSP, HSTS and the other browser hardening headers to every response. */
@Component
public class SecurityHeadersFilter extends OncePerRequestFilter {

    private final String csp;

    public SecurityHeadersFilter(SiteProperties site) throws IOException {
        Map<String, Set<String>> policy = new LinkedHashMap<>();
        for (String directive : read("security/csp.txt").split(";")) {
            merge(policy, directive.trim());
        }
        if (site.adsense() != null && site.adsense().enabled()) {
            read("security/csp-adsense.txt").lines().forEach(line -> merge(policy, line.trim()));
        }
        this.csp = policy.entrySet().stream()
                .map(e -> e.getKey() + " " + String.join(" ", e.getValue()))
                .collect(Collectors.joining("; "));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        response.setHeader("Content-Security-Policy", csp);
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
        response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
        response.setHeader("X-Frame-Options", "DENY");
        if (request.isSecure()) {
            response.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
        }
        chain.doFilter(request, response);
    }

    private static String read(String path) throws IOException {
        try (var in = new ClassPathResource(path).getInputStream()) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8).trim();
        }
    }

    /** "script-src a b" adds sources a and b to the directive, creating it when missing. */
    private static void merge(Map<String, Set<String>> policy, String directive) {
        if (directive.isBlank()) {
            return;
        }
        String[] parts = directive.split("\\s+");
        policy.computeIfAbsent(parts[0], k -> new LinkedHashSet<>()).addAll(Arrays.asList(parts).subList(1, parts.length));
    }
}
