package com.ecommerce.notification.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.mail")
public record MailProperties(
        String host,
        Integer port,
        String username,
        String password,
        Boolean starttls,
        String from,
        String frontendUrl
) {

    public boolean smtpEnabled() {
        return host != null && !host.isBlank();
    }

    public String link(String path) {
        String base = frontendUrl == null ? "" : frontendUrl.replaceAll("/+$", "");
        return base + path;
    }
}
