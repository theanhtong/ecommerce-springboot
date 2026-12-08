package com.ecommerce.inventory.service;

import com.ecommerce.catalog.repository.ItemRepository;
import com.ecommerce.common.exception.NotFoundException;
import com.ecommerce.common.response.PageResponse;
import com.ecommerce.inventory.dto.StockMovementResponse;
import com.ecommerce.inventory.entity.StockMovement;
import com.ecommerce.inventory.entity.StockMovementReason;
import com.ecommerce.inventory.repository.StockMovementRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class StockHistoryService {

    private static final Sort NEWEST = Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id"));

    private final StockMovementRepository stockMovementRepository;
    private final ItemRepository itemRepository;

    @Transactional(readOnly = true)
    public PageResponse<StockMovementResponse> history(Long itemId, Long modelId, StockMovementReason reason,
                                                       int page, int size) {
        if (!itemRepository.existsById(itemId)) {
            throw new NotFoundException("Item not found with id " + itemId);
        }
        Specification<StockMovement> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("model").get("item").get("id"), itemId));
            if (modelId != null) {
                predicates.add(cb.equal(root.get("model").get("id"), modelId));
            }
            if (reason != null) {
                predicates.add(cb.equal(root.get("reason"), reason));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
        return PageResponse.of(stockMovementRepository.findAll(spec, PageRequest.of(page, size, NEWEST)),
                m -> new StockMovementResponse(m.getId(), m.getModel().getId(), m.getModel().getSku(),
                        m.getModel().getColor(), m.getModel().getSize(), m.getChange(), m.getReason(),
                        m.getOrder() == null ? null : m.getOrder().getCode(), m.getCreatedAt()));
    }
}
