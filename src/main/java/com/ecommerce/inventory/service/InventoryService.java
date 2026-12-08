package com.ecommerce.inventory.service;

import com.ecommerce.catalog.entity.ItemModel;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.NotFoundException;
import com.ecommerce.inventory.entity.Inventory;
import com.ecommerce.inventory.entity.StockMovement;
import com.ecommerce.inventory.entity.StockMovementReason;
import com.ecommerce.inventory.repository.InventoryRepository;
import com.ecommerce.inventory.repository.StockMovementRepository;
import com.ecommerce.order.entity.Order;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collection;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final StockMovementRepository stockMovementRepository;
    private final EntityManager entityManager;

    @Transactional
    public Inventory create(ItemModel model, int initialQuantity) {
        Inventory inventory = inventoryRepository.save(new Inventory(model, initialQuantity));
        if (initialQuantity > 0) {
            record(model, null, initialQuantity, StockMovementReason.ADMIN_ADJUST);
        }
        return inventory;
    }

    @Transactional
    public void adjust(ItemModel model, int delta, StockMovementReason reason, Order order) {
        if (delta == 0) {
            return;
        }
        int updated = inventoryRepository.adjustQuantity(model.getId(), delta, Instant.now());
        if (updated == 0) {
            if (!inventoryRepository.existsById(model.getId())) {
                throw new NotFoundException("Inventory not found for model " + model.getId());
            }
            throw new BusinessException("Insufficient stock for SKU " + model.getSku());
        }
        record(model, order, delta, reason);
    }

    @Transactional(readOnly = true)
    public Map<Long, Integer> quantities(Collection<Long> modelIds) {
        return inventoryRepository.findAllById(modelIds).stream()
                .collect(Collectors.toMap(Inventory::getModelId, Inventory::getQuantity));
    }

    @Transactional
    public void deleteForModel(Long modelId) {
        stockMovementRepository.deleteByModelId(modelId);
        inventoryRepository.findById(modelId).ifPresent(inventoryRepository::delete);
        inventoryRepository.flush();
    }

    private void record(ItemModel model, Order order, int change, StockMovementReason reason) {
        StockMovement movement = new StockMovement();
        movement.setModel(entityManager.getReference(ItemModel.class, model.getId()));
        movement.setOrder(order == null ? null : entityManager.getReference(Order.class, order.getId()));
        movement.setChange(change);
        movement.setReason(reason);
        stockMovementRepository.save(movement);
    }
}
