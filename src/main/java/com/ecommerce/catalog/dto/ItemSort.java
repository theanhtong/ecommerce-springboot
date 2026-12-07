package com.ecommerce.catalog.dto;

import com.ecommerce.common.exception.BadRequestException;

import java.util.Locale;

public enum ItemSort {
    NEWEST("i.created_at DESC, i.id DESC"),
    PRICE_ASC("min_price ASC, i.id DESC"),
    PRICE_DESC("min_price DESC, i.id DESC");

    private final String orderBy;

    ItemSort(String orderBy) {
        this.orderBy = orderBy;
    }

    public String orderBy() {
        return orderBy;
    }

    public static ItemSort from(String value) {
        if (value == null || value.isBlank()) {
            return NEWEST;
        }
        try {
            return valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid sort '" + value + "', allowed: newest, price_asc, price_desc");
        }
    }
}
