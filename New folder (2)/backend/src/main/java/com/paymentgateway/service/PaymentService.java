package com.paymentgateway.service;

import com.paymentgateway.config.StripeConfig;
import com.paymentgateway.dto.payment.PaymentRequest;
import com.paymentgateway.dto.payment.PaymentResponse;
import com.paymentgateway.entity.Customer;
import com.paymentgateway.entity.Merchant;
import com.paymentgateway.entity.Payment;
import com.paymentgateway.entity.PaymentStatus;
import com.paymentgateway.exception.ResourceNotFoundException;
import com.paymentgateway.exception.StripeIntegrationException;
import com.paymentgateway.repository.CustomerRepository;
import com.paymentgateway.repository.MerchantRepository;
import com.paymentgateway.repository.PaymentRepository;
import com.paymentgateway.util.MoneyUtil;
import com.stripe.exception.StripeException;
import com.stripe.model.PaymentIntent;
import com.stripe.param.PaymentIntentCreateParams;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Encapsulates the payment lifecycle:
 * <ol>
 *     <li>Validate merchant/customer references.</li>
 *     <li>Create a Stripe PaymentIntent (amount in minor units).</li>
 *     <li>Persist a local {@link Payment} row.</li>
 *     <li>Return the {@code clientSecret} to the caller so the browser can
 *         confirm the payment with Stripe.js / Elements.</li>
 * </ol>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final MerchantRepository merchantRepository;
    private final CustomerRepository customerRepository;
    private final StripeConfig stripeConfig;

    @Transactional
    public PaymentResponse createPayment(PaymentRequest req) {
        Merchant merchant = merchantRepository.findById(req.getMerchantId())
                .orElseThrow(() -> ResourceNotFoundException.of("Merchant", req.getMerchantId()));

        Customer customer = null;
        if (req.getCustomerId() != null) {
            customer = customerRepository.findById(req.getCustomerId())
                    .orElseThrow(() -> ResourceNotFoundException.of("Customer", req.getCustomerId()));
        }

        String currency = (req.getCurrency() == null || req.getCurrency().isBlank())
                ? stripeConfig.getDefaultCurrency()
                : req.getCurrency().toLowerCase();

        long stripeAmount = MoneyUtil.toStripeMinorUnits(req.getAmount(), currency);

        Map<String, String> metadata = new HashMap<>();
        metadata.put("merchantId", merchant.getId().toString());
        metadata.put("merchantName", merchant.getName());
        if (customer != null) {
            metadata.put("customerId", customer.getId().toString());
            metadata.put("customerEmail", customer.getEmail());
        }

        PaymentIntentCreateParams.Builder paramsBuilder = PaymentIntentCreateParams.builder()
                .setAmount(stripeAmount)
                .setCurrency(currency)
                .setAutomaticPaymentMethods(
                        PaymentIntentCreateParams.AutomaticPaymentMethods.builder()
                                .setEnabled(true)
                                .build())
                .putAllMetadata(metadata);

        if (req.getDescription() != null && !req.getDescription().isBlank()) {
            paramsBuilder.setDescription(req.getDescription());
        }
        if (customer != null && customer.getEmail() != null) {
            paramsBuilder.setReceiptEmail(customer.getEmail());
        }

        PaymentIntent intent;
        try {
            intent = PaymentIntent.create(paramsBuilder.build());
            log.info("Stripe PaymentIntent created: {} (amount={} {}, merchant={})",
                    intent.getId(), stripeAmount, currency, merchant.getId());
        } catch (StripeException e) {
            throw new StripeIntegrationException("Failed to create Stripe PaymentIntent: " + e.getMessage(), e);
        }

        Payment payment = Payment.builder()
                .merchant(merchant)
                .customer(customer)
                .amount(req.getAmount())
                .currency(currency)
                .stripePaymentIntentId(intent.getId())
                .status(mapStripeStatus(intent.getStatus()))
                .description(req.getDescription())
                .build();
        payment = paymentRepository.save(payment);

        return PaymentResponse.withSecret(payment, intent.getClientSecret());
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> findAll() {
        return paymentRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(PaymentResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public PaymentResponse findById(Long id) {
        return PaymentResponse.from(getOrThrow(id));
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> findByStatus(PaymentStatus status) {
        return paymentRepository.findByStatusOrderByCreatedAtDesc(status).stream()
                .map(PaymentResponse::from).toList();
    }

    /**
     * Ask Stripe for the latest status of a payment and reconcile our copy.
     * Useful if the client-side confirmation completed but our webhook didn't
     * fire (e.g. during local development without stripe-cli).
     */
    @Transactional
    public PaymentResponse syncStatusFromStripe(Long id) {
        Payment payment = getOrThrow(id);
        if (payment.getStripePaymentIntentId() == null) {
            return PaymentResponse.from(payment);
        }
        try {
            PaymentIntent intent = PaymentIntent.retrieve(payment.getStripePaymentIntentId());
            PaymentStatus mapped = mapStripeStatus(intent.getStatus());
            if (mapped != payment.getStatus()) {
                log.info("Reconciling payment {}: {} -> {}", payment.getId(), payment.getStatus(), mapped);
                payment.setStatus(mapped);
                payment = paymentRepository.save(payment);
            }
            return PaymentResponse.from(payment);
        } catch (StripeException e) {
            throw new StripeIntegrationException("Failed to retrieve PaymentIntent: " + e.getMessage(), e);
        }
    }

    Payment getOrThrow(Long id) {
        return paymentRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Payment", id));
    }

    /**
     * Translate Stripe's PaymentIntent status into our internal enum.
     * Stripe values: requires_payment_method, requires_confirmation, requires_action,
     * processing, requires_capture, canceled, succeeded.
     */
    static PaymentStatus mapStripeStatus(String stripeStatus) {
        if (stripeStatus == null) return PaymentStatus.PENDING;
        return switch (stripeStatus) {
            case "succeeded" -> PaymentStatus.SUCCESS;
            case "processing", "requires_action", "requires_capture", "requires_confirmation" -> PaymentStatus.PROCESSING;
            case "canceled" -> PaymentStatus.FAILED;
            default -> PaymentStatus.PENDING;
        };
    }
}
