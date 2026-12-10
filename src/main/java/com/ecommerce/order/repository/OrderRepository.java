package com.ecommerce.order.repository;

import com.ecommerce.order.entity.Order;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {

    boolean existsByAddressId(Long addressId);

    boolean existsByCode(String code);

    @EntityGraph(attributePaths = {"address", "user"})
    Optional<Order> findByCode(String code);

    Optional<Order> findByPaymentLinkTokenHash(String paymentLinkTokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o where o.code = :code")
    Optional<Order> findWithLockByCode(@Param("code") String code);

    @Query("""
            select o.id from Order o
            where o.paymentMethod = com.ecommerce.order.entity.PaymentMethod.BANK_QR
              and o.paymentStatus = com.ecommerce.order.entity.PaymentStatus.UNPAID
              and o.status = com.ecommerce.order.entity.OrderStatus.PENDING
              and o.paymentExpiresAt < :now
            order by o.paymentExpiresAt
            """)
    List<Long> findOverdueBankTransferIds(@Param("now") Instant now, Pageable pageable);

    @EntityGraph(attributePaths = {"address", "user"})
    Optional<Order> findByCodeAndUserId(String code, Long userId);
}
