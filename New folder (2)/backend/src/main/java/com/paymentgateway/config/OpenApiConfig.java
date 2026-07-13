package com.paymentgateway.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI paymentGatewayOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Payment Gateway API")
                        .description("Spring Boot payment gateway with Stripe integration. " +
                                "Supports merchants, customers, payments (PaymentIntent), and refunds.")
                        .version("v1.0.0")
                        .contact(new Contact().name("Payment Gateway Team").email("dev@paymentgateway.local"))
                        .license(new License().name("MIT")));
    }
}
