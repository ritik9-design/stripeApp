package com.paymentgateway.config;

import com.stripe.Stripe;
import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

/**
 * Wires the Stripe SDK with the secret key from application.properties.
 * <p>
 * The Stripe Java SDK is stateless per-call but stores its API key on a static
 * field on {@link Stripe}. We initialize it once on startup so every subsequent
 * call to Stripe (PaymentIntent, Refund, etc.) is already authenticated.
 */
@Slf4j
@Getter
@Configuration
@RequiredArgsConstructor
public class StripeConfig {

    @Value("${stripe.secret-key}")
    private String secretKey;

    @Value("${stripe.webhook-secret:}")
    private String webhookSecret;

    @Value("${stripe.currency:usd}")
    private String defaultCurrency;

    @PostConstruct
    public void init() {
        if (secretKey == null || secretKey.isBlank()) {
            throw new IllegalStateException(
                    "stripe.secret-key is not set. Provide it in application.properties " +
                            "or via the STRIPE_SECRET_KEY environment variable.");
        }
        Stripe.apiKey = secretKey;
        log.info("Stripe SDK initialized (key starts with {}...)", secretKey.substring(0, Math.min(7, secretKey.length())));
    }
}
