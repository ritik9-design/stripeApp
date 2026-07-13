package com.paymentgateway.controller;

import com.paymentgateway.dto.payment.PaymentRequest;
import com.paymentgateway.dto.payment.PaymentResponse;
import com.paymentgateway.entity.PaymentStatus;
import com.paymentgateway.exception.BadRequestException;
import com.paymentgateway.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Payments", description = "Create Stripe PaymentIntents and query payment history")
@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @Operation(summary = "Create a payment (returns clientSecret for Stripe.js)")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse create(@Valid @RequestBody PaymentRequest req) {
        return paymentService.createPayment(req);
    }

    @Operation(summary = "List all payments (newest first)")
    @GetMapping
    public List<PaymentResponse> list() {
        return paymentService.findAll();
    }

    @Operation(summary = "Get a payment by id")
    @GetMapping("/{id}")
    public PaymentResponse get(@PathVariable Long id) {
        return paymentService.findById(id);
    }

    @Operation(summary = "List payments filtered by status (SUCCESS, FAILED, REFUNDED, ...)")
    @GetMapping("/status/{status}")
    public List<PaymentResponse> byStatus(@PathVariable String status) {
        try {
            return paymentService.findByStatus(PaymentStatus.valueOf(status.toUpperCase()));
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Unknown payment status: " + status
                    + ". Allowed: PENDING, PROCESSING, SUCCESS, FAILED, REFUNDED, PARTIALLY_REFUNDED");
        }
    }

    @Operation(summary = "Pull the latest status from Stripe and update our copy")
    @PostMapping("/{id}/sync")
    public PaymentResponse sync(@PathVariable Long id) {
        return paymentService.syncStatusFromStripe(id);
    }
}
