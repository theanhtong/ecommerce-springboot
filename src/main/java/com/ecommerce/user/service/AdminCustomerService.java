package com.ecommerce.user.service;

import com.ecommerce.address.repository.AddressRepository;
import com.ecommerce.auth.service.SessionService;
import com.ecommerce.common.exception.NotFoundException;
import com.ecommerce.common.response.PageResponse;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.order.service.OrderMapper;
import com.ecommerce.user.dto.admin.CustomerDetailResponse;
import com.ecommerce.user.dto.admin.CustomerSummaryResponse;
import com.ecommerce.user.entity.Role;
import com.ecommerce.user.entity.User;
import com.ecommerce.user.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminCustomerService {

    private static final Sort NEWEST = Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id"));

    private final UserRepository userRepository;
    private final AddressRepository addressRepository;
    private final OrderRepository orderRepository;
    private final SessionService sessionService;
    private final JdbcClient jdbc;

    private static final ZoneId SHOP_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Transactional(readOnly = true)
    public PageResponse<CustomerSummaryResponse> list(String keyword, Boolean locked, LocalDate from, LocalDate to,
                                                      int page, int size) {
        Specification<User> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("role"), Role.CUSTOMER));
            if (keyword != null && !keyword.isBlank()) {
                String like = "%" + keyword.trim().toLowerCase(Locale.ROOT)
                        .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("email")), like, '\\'),
                        cb.like(cb.lower(root.get("fullName")), like, '\\'),
                        cb.like(root.get("phone"), like, '\\')));
            }
            if (locked != null) {
                predicates.add(locked ? cb.isNotNull(root.get("lockedAt")) : cb.isNull(root.get("lockedAt")));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), from.atStartOfDay(SHOP_ZONE).toInstant()));
            }
            if (to != null) {
                predicates.add(cb.lessThan(root.get("createdAt"), to.plusDays(1).atStartOfDay(SHOP_ZONE).toInstant()));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
        Page<User> users = userRepository.findAll(spec, PageRequest.of(page, size, NEWEST));
        Map<Long, long[]> stats = orderStats(users.getContent().stream().map(User::getId).toList());
        return PageResponse.of(users, u -> toSummary(u, stats.getOrDefault(u.getId(), new long[2])));
    }

    @Transactional(readOnly = true)
    public CustomerDetailResponse get(Long customerId) {
        User user = findCustomer(customerId);
        long[] stats = orderStats(List.of(customerId)).getOrDefault(customerId, new long[2]);
        Specification<com.ecommerce.order.entity.Order> mine =
                (root, query, cb) -> cb.equal(root.get("user").get("id"), customerId);
        var recent = orderRepository.findAll(mine, PageRequest.of(0, 5, NEWEST)).getContent().stream()
                .map(OrderMapper::toSummary).toList();
        return new CustomerDetailResponse(toSummary(user, stats),
                addressRepository.countByUserIdAndDeletedAtIsNull(customerId), recent);
    }

    @Transactional
    public CustomerSummaryResponse setLocked(Long customerId, boolean locked) {
        User user = findCustomer(customerId);
        if (locked && user.getLockedAt() == null) {
            user.setLockedAt(Instant.now());
            userRepository.saveAndFlush(user);
            sessionService.revokeAll(customerId);
            user = findCustomer(customerId);
        } else if (!locked && user.getLockedAt() != null) {
            user.setLockedAt(null);
            userRepository.saveAndFlush(user);
        }
        long[] stats = orderStats(List.of(customerId)).getOrDefault(customerId, new long[2]);
        return toSummary(user, stats);
    }

    private Map<Long, long[]> orderStats(List<Long> userIds) {
        Map<Long, long[]> result = new HashMap<>();
        if (userIds.isEmpty()) {
            return result;
        }
        jdbc.sql("""
                        SELECT user_id, COUNT(*) AS cnt,
                               COALESCE(SUM(total) FILTER (WHERE status = 'DELIVERED'), 0) AS spent
                        FROM orders WHERE user_id IN (:ids) GROUP BY user_id
                        """)
                .param("ids", userIds)
                .query(rs -> {
                    result.put(rs.getLong("user_id"), new long[]{rs.getLong("cnt"), rs.getLong("spent")});
                });
        return result;
    }

    private User findCustomer(Long id) {
        return userRepository.findById(id)
                .filter(u -> u.getRole() == Role.CUSTOMER)
                .orElseThrow(() -> new NotFoundException("Customer not found"));
    }

    private static CustomerSummaryResponse toSummary(User u, long[] stats) {
        return new CustomerSummaryResponse(u.getId(), u.getEmail(), u.getFullName(), u.getPhone(),
                u.getEmailVerifiedAt() != null, u.isLocked(), u.getLockedAt(), stats[0], stats[1], u.getCreatedAt());
    }
}
