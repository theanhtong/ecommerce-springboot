package com.ecommerce.catalog.repository;

import com.ecommerce.catalog.entity.Item;
import com.ecommerce.catalog.entity.ItemStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface ItemRepository extends JpaRepository<Item, Long>, JpaSpecificationExecutor<Item> {

    boolean existsBySlug(String slug);

    long countByCategoryId(Long categoryId);

    @EntityGraph(attributePaths = "category")
    Optional<Item> findBySlugAndStatus(String slug, ItemStatus status);

    @EntityGraph(attributePaths = "category")
    Optional<Item> findWithCategoryById(Long id);
}
