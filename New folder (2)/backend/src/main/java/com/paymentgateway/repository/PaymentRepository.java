package com.paymentgateway.repository;

import com.paymentgateway.entity.Payment;
import com.paymentgateway.entity.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByStripePaymentIntentId(String stripePaymentIntentId);

    List<Payment> findByStatusOrderByCreatedAtDesc(PaymentStatus status);

    List<Payment> findAllByOrderByCreatedAtDesc();

    List<Payment> findByMerchantIdOrderByCreatedAtDesc(Long merchantId);

    List<Payment> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
}
