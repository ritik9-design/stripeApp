package com.paymentgateway.controller;

import com.paymentgateway.dto.refund.RefundRequest;
import com.paymentgateway.dto.refund.RefundResponse;
import com.paymentgateway.service.RefundService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Refunds", description = "Issue Stripe refunds and inspect refund history")
@RestController
@RequestMapping("/api/refunds")
@RequiredArgsConstructor
public class RefundController {

    private final RefundService refundService;

    @Operation(summary = "Create a refund (full or partial)")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RefundResponse create(@Valid @RequestBody RefundRequest req) {
        return refundService.createRefund(req);
    }

    @Operation(summary = "List all refunds")
    @GetMapping
    public List<RefundResponse> list() {
        return refundService.findAll();
    }

    @Operation(summary = "Get a refund by id")
    @GetMapping("/{id}")
    public RefundResponse get(@PathVariable Long id) {
        return refundService.findById(id);
    }

    @Operation(summary = "List all refunds for a given payment")
    @GetMapping("/by-payment/{paymentId}")
    public List<RefundResponse> byPayment(@PathVariable Long paymentId) {
        return refundService.findByPayment(paymentId);
    }
}
