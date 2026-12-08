package com.ecommerce.report.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public record StatsOverviewResponse(
        LocalDate from,
        LocalDate to,
        long totalOrders,
        Map<String, Long> ordersByStatus,
        long deliveredRevenue,
        long openOrderValue,
        long newCustomers,
        List<DailyStat> daily
) {

    public record DailyStat(LocalDate date, long orders, long deliveredRevenue) {
    }
}
