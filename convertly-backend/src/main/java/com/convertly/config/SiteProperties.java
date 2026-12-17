package com.convertly.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Deployment-specific settings, all supplied through environment variables. */
@ConfigurationProperties(prefix = "app")
public record SiteProperties(String baseUrl, Adsense adsense, String adsTxt) {

    public record Adsense(String client, String slotBanner, String slotSidebar) {
        public boolean enabled() {
            return client != null && !client.isBlank();
        }
    }

    public String origin() {
        return baseUrl.replaceAll("/+$", "");
    }
}
