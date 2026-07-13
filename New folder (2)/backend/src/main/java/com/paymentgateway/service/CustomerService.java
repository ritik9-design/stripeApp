package com.paymentgateway.service;

import com.paymentgateway.dto.customer.CustomerRequest;
import com.paymentgateway.dto.customer.CustomerResponse;
import com.paymentgateway.entity.Customer;
import com.paymentgateway.exception.DuplicateResourceException;
import com.paymentgateway.exception.ResourceNotFoundException;
import com.paymentgateway.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CustomerService {

    private final CustomerRepository customerRepository;

    @Transactional
    public CustomerResponse create(CustomerRequest req) {
        if (customerRepository.existsByEmail(req.getEmail())) {
            throw new DuplicateResourceException("Customer with email " + req.getEmail() + " already exists");
        }
        Customer c = Customer.builder()
                .name(req.getName())
                .email(req.getEmail())
                .phone(req.getPhone())
                .build();
        return CustomerResponse.from(customerRepository.save(c));
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> findAll() {
        return customerRepository.findAll().stream().map(CustomerResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public CustomerResponse findById(Long id) {
        return CustomerResponse.from(getOrThrow(id));
    }

    @Transactional
    public CustomerResponse update(Long id, CustomerRequest req) {
        Customer existing = getOrThrow(id);
        if (!existing.getEmail().equalsIgnoreCase(req.getEmail())
                && customerRepository.existsByEmail(req.getEmail())) {
            throw new DuplicateResourceException("Another customer already uses email " + req.getEmail());
        }
        existing.setName(req.getName());
        existing.setEmail(req.getEmail());
        existing.setPhone(req.getPhone());
        return CustomerResponse.from(customerRepository.save(existing));
    }

    @Transactional
    public void delete(Long id) {
        customerRepository.delete(getOrThrow(id));
    }

    Customer getOrThrow(Long id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Customer", id));
    }
}
