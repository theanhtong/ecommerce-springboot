package com.ecommerce.cart.repository;

import com.ecommerce.cart.entity.CartItem;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    @EntityGraph(attributePaths = {"model", "model.item"})
    List<CartItem> findByUserIdOrderByCreatedAtDescIdDesc(Long userId);

    Optional<CartItem> findByUserIdAndModelId(Long userId, Long modelId);

    @EntityGraph(attributePaths = {"model", "model.item"})
    Optional<CartItem> findByIdAndUserId(Long id, Long userId);

    @EntityGraph(attributePaths = {"model", "model.item"})
    List<CartItem> findByUserIdAndIdIn(Long userId, Collection<Long> ids);

    long countByUserId(Long userId);

    boolean existsByModelId(Long modelId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM CartItem c WHERE c.user.id = :userId AND c.id IN :ids")
    int deleteByUserIdAndIdIn(@Param("userId") Long userId, @Param("ids") Collection<Long> ids);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM CartItem c WHERE c.user.id = :userId")
    int deleteAllByUserId(@Param("userId") Long userId);
}
