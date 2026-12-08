package com.ecommerce.payment.controller;

import com.ecommerce.common.response.ApiResponse;
import com.ecommerce.payment.service.SepayWebhookService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Payments")
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class SepayWebhookController {

    private final SepayWebhookService webhookService;

    @Operation(summary = "SePay webhook for incoming bank transfers, authenticated with 'Authorization: Apikey <key>'")
    @PostMapping("/sepay/webhook")
    public ApiResponse<Void> sepay(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
                                   @RequestBody String body) {
        webhookService.authenticate(authorization);
        return ApiResponse.ok(null, webhookService.handle(body));
    }
}
