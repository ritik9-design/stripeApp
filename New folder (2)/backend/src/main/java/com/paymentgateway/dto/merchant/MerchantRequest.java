package com.paymentgateway.dto.merchant;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class MerchantRequest {

    @NotBlank
    @Size(max = 120)
    private String name;

    @NotBlank
    @Email
    @Size(max = 180)
    private String email;

    @Size(max = 30)
    private String phone;

    @Size(max = 180)
    private String businessName;

    @Size(max = 120)
    private String stripeAccountId;
}
