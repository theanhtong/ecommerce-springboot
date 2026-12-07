package com.ecommerce.catalog.repository;

import com.ecommerce.catalog.entity.ItemImage;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ItemImageRepository extends JpaRepository<ItemImage, Long> {
}
