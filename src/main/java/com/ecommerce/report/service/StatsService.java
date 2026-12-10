package com.ecommerce.report.service;

import com.ecommerce.common.exception.BadRequestException;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.report.dto.LowStockResponse;
import com.ecommerce.report.dto.StatsOverviewResponse;
import com.ecommerce.report.dto.TopItemResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StatsService {

    private static final ZoneId SHOP_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final int MAX_RANGE_DAYS = 366;

    private final JdbcClient jdbc;

    public StatsOverviewResponse overview(LocalDate from, LocalDate to) {
        Range range = range(from, to);
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (OrderStatus status : OrderStatus.values()) {
            byStatus.put(status.name(), 0L);
        }
        jdbc.sql("""
                        SELECT status, COUNT(*) AS cnt FROM orders
                        WHERE created_at >= :start AND created_at < :end
                        GROUP BY status
                        """)
                .param("start", range.start()).param("end", range.end())
                .query(rs -> {
                    byStatus.put(rs.getString("status"), rs.getLong("cnt"));
                });
        long total = byStatus.values().stream().mapToLong(Long::longValue).sum();

        long delivered = sumTotal(range, "status = 'DELIVERED'");
        long open = sumTotal(range, "status IN ('PENDING','CONFIRMED','SHIPPING')");
        long newCustomers = jdbc.sql("""
                        SELECT COUNT(*) FROM users
                        WHERE role = 'CUSTOMER' AND created_at >= :start AND created_at < :end
                        """)
                .param("start", range.start()).param("end", range.end())
                .query(Long.class).single();

        List<StatsOverviewResponse.DailyStat> daily = jdbc.sql("""
                        SELECT d::date AS day,
                               COUNT(o.id) AS orders,
                               COALESCE(SUM(o.total - o.payment_shortfall) FILTER (WHERE o.status = 'DELIVERED'), 0) AS revenue
                        FROM generate_series(CAST(:fromDate AS date), CAST(:toDate AS date), interval '1 day') d
                        LEFT JOIN orders o
                               ON (o.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = d::date
                        GROUP BY d
                        ORDER BY d
                        """)
                .param("fromDate", range.from()).param("toDate", range.to())
                .query((rs, n) -> new StatsOverviewResponse.DailyStat(rs.getDate("day").toLocalDate(),
                        rs.getLong("orders"), rs.getLong("revenue")))
                .list();

        return new StatsOverviewResponse(range.from(), range.to(), total, byStatus, delivered, open, newCustomers, daily);
    }

    public List<TopItemResponse> topItems(LocalDate from, LocalDate to, int limit) {
        Range range = range(from, to);
        return jdbc.sql("""
                        SELECT i.id AS item_id, i.name AS item_name,
                               SUM(oi.quantity) AS quantity, SUM(oi.line_total) AS revenue
                        FROM order_items oi
                        JOIN orders o ON o.id = oi.order_id
                        JOIN item_models m ON m.id = oi.model_id
                        JOIN items i ON i.id = m.item_id
                        WHERE o.status NOT IN ('CANCELLED','RETURNED')
                          AND o.created_at >= :start AND o.created_at < :end
                        GROUP BY i.id, i.name
                        ORDER BY quantity DESC, revenue DESC, i.id
                        LIMIT :limit
                        """)
                .param("start", range.start()).param("end", range.end()).param("limit", limit)
                .query((rs, n) -> new TopItemResponse(rs.getLong("item_id"), rs.getString("item_name"),
                        rs.getLong("quantity"), rs.getLong("revenue")))
                .list();
    }

    public List<LowStockResponse> lowStock(int threshold, int limit) {
        return jdbc.sql("""
                        SELECT i.id AS item_id, i.name AS item_name, m.id AS model_id, m.sku, m.color, m.size,
                               inv.quantity
                        FROM item_models m
                        JOIN items i ON i.id = m.item_id
                        JOIN inventories inv ON inv.model_id = m.id
                        WHERE i.status = 'ACTIVE' AND m.status = 'ACTIVE' AND inv.quantity <= :threshold
                        ORDER BY inv.quantity, i.id, m.sort_order, m.id
                        LIMIT :limit
                        """)
                .param("threshold", threshold).param("limit", limit)
                .query((rs, n) -> new LowStockResponse(rs.getLong("item_id"), rs.getString("item_name"),
                        rs.getLong("model_id"), rs.getString("sku"), rs.getString("color"), rs.getString("size"),
                        rs.getInt("quantity")))
                .list();
    }

    private long sumTotal(Range range, String condition) {
        return jdbc.sql("SELECT COALESCE(SUM(total - payment_shortfall), 0) FROM orders WHERE " + condition
                        + " AND created_at >= :start AND created_at < :end")
                .param("start", range.start()).param("end", range.end())
                .query(Long.class).single();
    }

    private static Range range(LocalDate from, LocalDate to) {
        LocalDate end = to == null ? LocalDate.now(SHOP_ZONE) : to;
        LocalDate start = from == null ? end.minusDays(29) : from;
        if (start.isAfter(end)) {
            throw new BadRequestException("from must not be after to");
        }
        if (ChronoUnit.DAYS.between(start, end) >= MAX_RANGE_DAYS) {
            throw new BadRequestException("Date range must be at most " + MAX_RANGE_DAYS + " days");
        }
        return new Range(start, end, start.atStartOfDay(SHOP_ZONE).toOffsetDateTime(),
                end.plusDays(1).atStartOfDay(SHOP_ZONE).toOffsetDateTime());
    }

    private record Range(LocalDate from, LocalDate to, OffsetDateTime start, OffsetDateTime end) {
    }
}
