package com.ecommerce.catalog.service;

import com.ecommerce.common.util.SlugUtils;

import java.util.Locale;

public final class SkuGenerator {

    private static final int MAX_LENGTH = 50;

    private SkuGenerator() {
    }

    public static String generate(Long itemId, String color, String size) {
        String prefix = "I" + itemId + "-";
        String sizePart = normalize(size);
        String colorPart = normalize(color);
        int maxColorLength = MAX_LENGTH - prefix.length() - 1 - sizePart.length();
        if (colorPart.length() > maxColorLength) {
            colorPart = colorPart.substring(0, maxColorLength).replaceAll("-+$", "");
        }
        return prefix + colorPart + "-" + sizePart;
    }

    private static String normalize(String value) {
        String normalized = SlugUtils.toSlug(value).toUpperCase(Locale.ROOT);
        return normalized.isEmpty() ? "X" : normalized;
    }
}
