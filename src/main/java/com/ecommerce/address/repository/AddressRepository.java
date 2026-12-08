package com.ecommerce.address.repository;

import com.ecommerce.address.entity.Address;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AddressRepository extends JpaRepository<Address, Long> {

    @Query("""
            SELECT a FROM Address a
            WHERE a.user.id = :userId AND a.deletedAt IS NULL
            ORDER BY a.isDefault DESC, a.createdAt DESC, a.id DESC
            """)
    List<Address> findActiveByUserId(@Param("userId") Long userId);

    Optional<Address> findByIdAndUserIdAndDeletedAtIsNull(Long id, Long userId);

    long countByUserIdAndDeletedAtIsNull(Long userId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE Address a SET a.isDefault = false
            WHERE a.user.id = :userId AND a.isDefault = true AND a.deletedAt IS NULL
            """)
    int clearDefault(@Param("userId") Long userId);
}
