package com.paymentgateway.dto.payment;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class PaymentRequest {

    @NotNull
    private Long merchantId;

    /**
     * Optional – guest checkout is allowed. If provided, must reference an
     * existing customer.
     */
    private Long customerId;

    @NotNull
    @DecimalMin(value = "0.50", message = "Amount must be at least 0.50")
    private BigDecimal amount;

    /**
     * ISO 4217 currency code. Defaults to the value configured in
     * application.properties (stripe.currency).
     */
    @Size(min = 3, max = 3)
    private String currency;

    @Size(max = 500)
    private String description;
}
