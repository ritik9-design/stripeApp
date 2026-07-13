package com.paymentgateway.dto.payment;

import com.paymentgateway.entity.Payment;
import com.paymentgateway.entity.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentResponse {

    private Long id;
    private Long merchantId;
    private String merchantName;
    private Long customerId;
    private String customerName;

    private BigDecimal amount;
    private String currency;

    private String stripePaymentIntentId;

    /**
     * The clientSecret is what the browser SDK (Stripe.js / Elements) needs
     * to actually confirm the payment. It's returned only from the create-
     * payment endpoint; we intentionally do NOT include it on subsequent
     * lookups so it doesn't leak.
     */
    private String clientSecret;

    private PaymentStatus status;
    private String description;
    private BigDecimal refundedAmount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    /**
     * Full response including the clientSecret. Use only when returning from
     * the create-payment call.
     */
    public static PaymentResponse withSecret(Payment p, String clientSecret) {
        PaymentResponse r = from(p);
        r.setClientSecret(clientSecret);
        return r;
    }

    /**
     * Safe response for listing / fetching (no clientSecret).
     */
    public static PaymentResponse from(Payment p) {
        return PaymentResponse.builder()
                .id(p.getId())
                .merchantId(p.getMerchant() != null ? p.getMerchant().getId() : null)
                .merchantName(p.getMerchant() != null ? p.getMerchant().getName() : null)
                .customerId(p.getCustomer() != null ? p.getCustomer().getId() : null)
                .customerName(p.getCustomer() != null ? p.getCustomer().getName() : null)
                .amount(p.getAmount())
                .currency(p.getCurrency())
                .stripePaymentIntentId(p.getStripePaymentIntentId())
                .status(p.getStatus())
                .description(p.getDescription())
                .refundedAmount(p.getRefundedAmount())
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }
}
