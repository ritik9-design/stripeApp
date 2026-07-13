package com.paymentgateway.dto.refund;

import com.paymentgateway.entity.Refund;
import com.paymentgateway.entity.RefundStatus;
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
public class RefundResponse {

    private Long id;
    private Long paymentId;
    private BigDecimal amount;
    private String currency;
    private String stripeRefundId;
    private RefundStatus status;
    private String reason;
    private LocalDateTime createdAt;

    public static RefundResponse from(Refund r) {
        return RefundResponse.builder()
                .id(r.getId())
                .paymentId(r.getPayment() != null ? r.getPayment().getId() : null)
                .amount(r.getAmount())
                .currency(r.getCurrency())
                .stripeRefundId(r.getStripeRefundId())
                .status(r.getStatus())
                .reason(r.getReason())
                .createdAt(r.getCreatedAt())
                .build();
    }
}
