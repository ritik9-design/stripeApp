package com.paymentgateway.service;

import com.paymentgateway.dto.merchant.MerchantRequest;
import com.paymentgateway.dto.merchant.MerchantResponse;
import com.paymentgateway.entity.Merchant;
import com.paymentgateway.exception.DuplicateResourceException;
import com.paymentgateway.exception.ResourceNotFoundException;
import com.paymentgateway.repository.MerchantRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MerchantService {

    private final MerchantRepository merchantRepository;

    @Transactional
    public MerchantResponse create(MerchantRequest req) {
        if (merchantRepository.existsByEmail(req.getEmail())) {
            throw new DuplicateResourceException("Merchant with email " + req.getEmail() + " already exists");
        }
        Merchant m = Merchant.builder()
                .name(req.getName())
                .email(req.getEmail())
                .phone(req.getPhone())
                .businessName(req.getBusinessName())
                .stripeAccountId(req.getStripeAccountId())
                .build();
        return MerchantResponse.from(merchantRepository.save(m));
    }

    @Transactional(readOnly = true)
    public List<MerchantResponse> findAll() {
        return merchantRepository.findAll().stream().map(MerchantResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public MerchantResponse findById(Long id) {
        return MerchantResponse.from(getOrThrow(id));
    }

    @Transactional
    public MerchantResponse update(Long id, MerchantRequest req) {
        Merchant existing = getOrThrow(id);
        if (!existing.getEmail().equalsIgnoreCase(req.getEmail())
                && merchantRepository.existsByEmail(req.getEmail())) {
            throw new DuplicateResourceException("Another merchant already uses email " + req.getEmail());
        }
        existing.setName(req.getName());
        existing.setEmail(req.getEmail());
        existing.setPhone(req.getPhone());
        existing.setBusinessName(req.getBusinessName());
        existing.setStripeAccountId(req.getStripeAccountId());
        return MerchantResponse.from(merchantRepository.save(existing));
    }

    @Transactional
    public void delete(Long id) {
        Merchant existing = getOrThrow(id);
        merchantRepository.delete(existing);
    }

    Merchant getOrThrow(Long id) {
        return merchantRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Merchant", id));
    }
}
