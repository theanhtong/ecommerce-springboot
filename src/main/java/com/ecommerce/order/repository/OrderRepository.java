package com.ecommerce.order.repository;

import com.ecommerce.order.entity.Order;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {

    boolean existsByAddressId(Long addressId);

    boolean existsByCode(String code);

    @EntityGraph(attributePaths = {"address", "user"})
    Optional<Order> findByCode(String code);

    @EntityGraph(attributePaths = {"address", "user"})
    Optional<Order> findByCodeAndUserId(String code, Long userId);
}
