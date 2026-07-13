package com.paymentgateway.dto.refund;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class RefundRequest {

    @NotNull
    private Long paymentId;

    /**
     * Optional. If omitted, we refund the remaining amount on the payment.
     * If provided, must be > 0 and no more than the remaining amount.
     */
    @DecimalMin(value = "0.01", message = "Refund amount must be greater than zero")
    private BigDecimal amount;

    /**
     * One of Stripe's supported reasons: duplicate, fraudulent,
     * requested_by_customer. Any other value is passed through as a note.
     */
    @Size(max = 500)
    private String reason;
}
