package com.ecommerce.payment.repository;

import com.ecommerce.payment.entity.Payment;
import com.ecommerce.payment.entity.PaymentResult;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long>, JpaSpecificationExecutor<Payment> {

    boolean existsByProviderAndProviderTxnId(String provider, String providerTxnId);

    @Query("select coalesce(sum(p.amount), 0) from Payment p where p.order.id = :orderId and p.result = :result")
    long sumByOrderAndResult(@Param("orderId") Long orderId, @Param("result") PaymentResult result);

    @EntityGraph(attributePaths = "order")
    List<Payment> findByOrderIdOrderByCreatedAtAscIdAsc(Long orderId);

    @EntityGraph(attributePaths = "order")
    Optional<Payment> findWithOrderById(Long id);
}
