package com.paymentgateway.service;

import com.paymentgateway.dto.refund.RefundRequest;
import com.paymentgateway.dto.refund.RefundResponse;
import com.paymentgateway.entity.Payment;
import com.paymentgateway.entity.PaymentStatus;
import com.paymentgateway.entity.Refund;
import com.paymentgateway.entity.RefundStatus;
import com.paymentgateway.exception.BadRequestException;
import com.paymentgateway.exception.ResourceNotFoundException;
import com.paymentgateway.exception.StripeIntegrationException;
import com.paymentgateway.repository.PaymentRepository;
import com.paymentgateway.repository.RefundRepository;
import com.paymentgateway.util.MoneyUtil;
import com.stripe.exception.StripeException;
import com.stripe.param.RefundCreateParams;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * Handles refund creation:
 * <ol>
 *     <li>Validate the target payment.</li>
 *     <li>Ask Stripe to create the Refund (against the PaymentIntent).</li>
 *     <li>Save a local Refund row.</li>
 *     <li>Update the parent Payment's status to REFUNDED or PARTIALLY_REFUNDED
 *         and its refunded amount.</li>
 * </ol>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RefundService {

    private final RefundRepository refundRepository;
    private final PaymentRepository paymentRepository;

    @Transactional
    public RefundResponse createRefund(RefundRequest req) {
        Payment payment = paymentRepository.findById(req.getPaymentId())
                .orElseThrow(() -> ResourceNotFoundException.of("Payment", req.getPaymentId()));

        if (payment.getStripePaymentIntentId() == null) {
            throw new BadRequestException("Payment " + payment.getId() + " has no Stripe PaymentIntent to refund");
        }
        if (payment.getStatus() != PaymentStatus.SUCCESS && payment.getStatus() != PaymentStatus.PARTIALLY_REFUNDED) {
            throw new BadRequestException("Only SUCCESS or PARTIALLY_REFUNDED payments can be refunded (current: "
                    + payment.getStatus() + ")");
        }

        BigDecimal alreadyRefunded = payment.getRefundedAmount() == null ? BigDecimal.ZERO : payment.getRefundedAmount();
        BigDecimal remaining = payment.getAmount().subtract(alreadyRefunded);
        BigDecimal refundAmount = (req.getAmount() == null) ? remaining : req.getAmount();

        if (refundAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Refund amount must be positive");
        }
        if (refundAmount.compareTo(remaining) > 0) {
            throw new BadRequestException("Refund amount " + refundAmount + " exceeds remaining refundable amount " + remaining);
        }

        long stripeAmount = MoneyUtil.toStripeMinorUnits(refundAmount, payment.getCurrency());

        RefundCreateParams.Builder builder = RefundCreateParams.builder()
                .setPaymentIntent(payment.getStripePaymentIntentId())
                .setAmount(stripeAmount);

        if (req.getReason() != null && !req.getReason().isBlank()) {
            RefundCreateParams.Reason reason = mapReason(req.getReason());
            if (reason != null) {
                builder.setReason(reason);
            }
        }

        com.stripe.model.Refund stripeRefund;
        try {
            stripeRefund = com.stripe.model.Refund.create(builder.build());
            log.info("Stripe refund created: {} (amount={} {}, payment={})",
                    stripeRefund.getId(), stripeAmount, payment.getCurrency(), payment.getId());
        } catch (StripeException e) {
            throw new StripeIntegrationException("Failed to create Stripe refund: " + e.getMessage(), e);
        }

        Refund refund = Refund.builder()
                .payment(payment)
                .amount(refundAmount)
                .currency(payment.getCurrency())
                .stripeRefundId(stripeRefund.getId())
                .status(mapStripeRefundStatus(stripeRefund.getStatus()))
                .reason(req.getReason())
                .build();
        refund = refundRepository.save(refund);

        if (refund.getStatus() == RefundStatus.SUCCEEDED || refund.getStatus() == RefundStatus.PENDING) {
            BigDecimal newRefunded = alreadyRefunded.add(refundAmount);
            payment.setRefundedAmount(newRefunded);
            if (newRefunded.compareTo(payment.getAmount()) >= 0) {
                payment.setStatus(PaymentStatus.REFUNDED);
            } else {
                payment.setStatus(PaymentStatus.PARTIALLY_REFUNDED);
            }
            paymentRepository.save(payment);
        }

        return RefundResponse.from(refund);
    }

    @Transactional(readOnly = true)
    public List<RefundResponse> findAll() {
        return refundRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(RefundResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<RefundResponse> findByPayment(Long paymentId) {
        return refundRepository.findByPaymentIdOrderByCreatedAtDesc(paymentId).stream()
                .map(RefundResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public RefundResponse findById(Long id) {
        Refund r = refundRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Refund", id));
        return RefundResponse.from(r);
    }

    private static RefundCreateParams.Reason mapReason(String reason) {
        return switch (reason.toLowerCase()) {
            case "duplicate" -> RefundCreateParams.Reason.DUPLICATE;
            case "fraudulent" -> RefundCreateParams.Reason.FRAUDULENT;
            case "requested_by_customer" -> RefundCreateParams.Reason.REQUESTED_BY_CUSTOMER;
            default -> null;
        };
    }

    private static RefundStatus mapStripeRefundStatus(String status) {
        if (status == null) return RefundStatus.PENDING;
        return switch (status) {
            case "succeeded" -> RefundStatus.SUCCEEDED;
            case "failed" -> RefundStatus.FAILED;
            case "canceled" -> RefundStatus.CANCELED;
            default -> RefundStatus.PENDING;
        };
    }
}
