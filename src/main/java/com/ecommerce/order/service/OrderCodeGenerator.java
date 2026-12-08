package com.ecommerce.order.service;

import com.ecommerce.order.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

@Component
@RequiredArgsConstructor
public class OrderCodeGenerator {

    private static final ZoneId SHOP_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyMMdd");
    private static final char[] ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();
    private static final int RANDOM_LENGTH = 6;

    private final SecureRandom random = new SecureRandom();
    private final OrderRepository orderRepository;

    public String next() {
        String prefix = "DH" + LocalDate.now(SHOP_ZONE).format(DATE);
        for (int attempt = 0; attempt < 10; attempt++) {
            StringBuilder code = new StringBuilder(prefix);
            for (int i = 0; i < RANDOM_LENGTH; i++) {
                code.append(ALPHABET[random.nextInt(ALPHABET.length)]);
            }
            if (!orderRepository.existsByCode(code.toString())) {
                return code.toString();
            }
        }
        throw new IllegalStateException("Could not generate a unique order code");
    }
}
