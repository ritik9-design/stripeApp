package com.paymentgateway.controller;

import com.paymentgateway.dto.merchant.MerchantRequest;
import com.paymentgateway.dto.merchant.MerchantResponse;
import com.paymentgateway.service.MerchantService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Merchants", description = "CRUD for merchants (payment recipients)")
@RestController
@RequestMapping("/api/merchants")
@RequiredArgsConstructor
public class MerchantController {

    private final MerchantService merchantService;

    @Operation(summary = "Create a new merchant")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MerchantResponse create(@Valid @RequestBody MerchantRequest req) {
        return merchantService.create(req);
    }

    @Operation(summary = "List all merchants")
    @GetMapping
    public List<MerchantResponse> list() {
        return merchantService.findAll();
    }

    @Operation(summary = "Get a merchant by id")
    @GetMapping("/{id}")
    public MerchantResponse get(@PathVariable Long id) {
        return merchantService.findById(id);
    }

    @Operation(summary = "Update a merchant")
    @PutMapping("/{id}")
    public MerchantResponse update(@PathVariable Long id, @Valid @RequestBody MerchantRequest req) {
        return merchantService.update(id, req);
    }

    @Operation(summary = "Delete a merchant")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        merchantService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
