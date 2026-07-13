package com.paymentgateway.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "merchants", indexes = {
        @Index(name = "idx_merchant_email", columnList = "email", unique = true)
})
public class Merchant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, unique = true, length = 180)
    private String email;

    @Column(length = 30)
    private String phone;

    @Column(name = "business_name", length = 180)
    private String businessName;

    /**
     * The Stripe connected-account id (acct_...) if this merchant onboarded
     * via Stripe Connect. Optional in this project – we take payments on our
     * own account and just tag them with the merchant.
     */
    @Column(name = "stripe_account_id", length = 120)
    private String stripeAccountId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = LocalDateTime.now();
    }
}
