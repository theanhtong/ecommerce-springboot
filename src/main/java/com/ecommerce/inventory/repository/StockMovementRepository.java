package com.ecommerce.inventory.repository;

import com.ecommerce.inventory.entity.StockMovement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {

    @Modifying(flushAutomatically = true)
    @Query("delete from StockMovement s where s.model.id = :modelId")
    int deleteByModelId(@Param("modelId") Long modelId);
}
