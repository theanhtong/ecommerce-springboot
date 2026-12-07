package com.ecommerce.catalog.repository;

import com.ecommerce.catalog.entity.ItemModel;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ItemModelRepository extends JpaRepository<ItemModel, Long> {
}
