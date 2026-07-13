package com.paymentgateway.util;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Set;

/**
 * Handles conversion between display amounts (dollars) and Stripe's smallest
 * currency unit (cents). Stripe expects amounts as a {@code long} of the
 * smallest unit, e.g. $12.34 = 1234, ¥500 = 500 (JPY is zero-decimal).
 */
public final class MoneyUtil {

    /** Zero-decimal currencies as per https://stripe.com/docs/currencies#zero-decimal */
    private static final Set<String> ZERO_DECIMAL = Set.of(
            "bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga", "pyg",
            "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf"
    );

    private MoneyUtil() {
    }

    /**
     * Convert a decimal amount ($12.34) to Stripe's smallest unit (1234).
     */
    public static long toStripeMinorUnits(BigDecimal amount, String currency) {
        if (amount == null) {
            throw new IllegalArgumentException("amount must not be null");
        }
        int scale = isZeroDecimal(currency) ? 0 : 2;
        return amount.setScale(scale, RoundingMode.HALF_EVEN)
                .movePointRight(scale)
                .longValueExact();
    }

    /**
     * Convert Stripe's smallest unit back to a decimal display amount.
     */
    public static BigDecimal fromStripeMinorUnits(long minor, String currency) {
        int scale = isZeroDecimal(currency) ? 0 : 2;
        return BigDecimal.valueOf(minor).movePointLeft(scale);
    }

    public static boolean isZeroDecimal(String currency) {
        return currency != null && ZERO_DECIMAL.contains(currency.toLowerCase());
    }
}
