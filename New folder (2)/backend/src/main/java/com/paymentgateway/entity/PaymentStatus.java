package com.paymentgateway.entity;

/**
 * Our internal payment lifecycle. We deliberately keep a smaller, more
 * business-oriented set than the raw Stripe PaymentIntent statuses so the
 * UI has a clean story to tell:
 *
 * <pre>
 *  PENDING     -> PaymentIntent created, awaiting confirmation from client.
 *  PROCESSING  -> Stripe is processing (e.g. requires_action / processing).
 *  SUCCESS     -> Stripe reported succeeded.
 *  FAILED      -> Stripe reported canceled / payment_failed.
 *  REFUNDED    -> A refund covered the full amount.
 *  PARTIALLY_REFUNDED -> One or more refunds, but not the full amount.
 * </pre>
 */
public enum PaymentStatus {
    PENDING,
    PROCESSING,
    SUCCESS,
    FAILED,
    REFUNDED,
    PARTIALLY_REFUNDED
}
