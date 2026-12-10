package com.ecommerce.payment.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@ConfigurationProperties(prefix = "app.payment")
public record PaymentProperties(Duration expireAfter, Duration assignExpireAfter, long tolerance, boolean expiryJobEnabled, Sepay sepay) {

    public boolean bankTransferEnabled() {
        return sepay != null && sepay.configured();
    }

    public record Sepay(String bank, String accountNumber, String accountName, String webhookApiKey,
                        String qrBaseUrl) {

        public boolean configured() {
            return notBlank(bank) && notBlank(accountNumber) && notBlank(webhookApiKey);
        }

        private static boolean notBlank(String value) {
            return value != null && !value.isBlank();
        }
    }
}
