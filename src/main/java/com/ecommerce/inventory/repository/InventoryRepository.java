package com.ecommerce.inventory.repository;

import com.ecommerce.inventory.entity.Inventory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

public interface InventoryRepository extends JpaRepository<Inventory, Long> {

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update Inventory i
            set i.quantity = i.quantity + :delta, i.updatedAt = :now
            where i.modelId = :modelId and i.quantity + :delta >= 0
            """)
    int adjustQuantity(@Param("modelId") Long modelId, @Param("delta") int delta, @Param("now") Instant now);
}
