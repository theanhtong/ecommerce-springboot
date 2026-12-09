package com.ecommerce.catalog.service;

import com.ecommerce.cart.repository.CartItemRepository;
import com.ecommerce.catalog.dto.admin.AdminItemResponse;
import com.ecommerce.catalog.dto.admin.AdminItemSummaryResponse;
import com.ecommerce.catalog.dto.admin.CreateItemRequest;
import com.ecommerce.catalog.dto.admin.ModelRequest;
import com.ecommerce.catalog.dto.admin.UpdateItemRequest;
import com.ecommerce.catalog.dto.admin.UpdateModelRequest;
import com.ecommerce.catalog.entity.Category;
import com.ecommerce.catalog.entity.Gender;
import com.ecommerce.catalog.entity.Item;
import com.ecommerce.catalog.entity.ItemModel;
import com.ecommerce.catalog.entity.ItemStatus;
import com.ecommerce.catalog.entity.ModelImage;
import com.ecommerce.catalog.repository.CategoryRepository;
import com.ecommerce.catalog.repository.ItemModelRepository;
import com.ecommerce.catalog.repository.ItemRepository;
import com.ecommerce.common.exception.BadRequestException;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.NotFoundException;
import com.ecommerce.common.response.PageResponse;
import com.ecommerce.common.util.SlugUtils;
import com.ecommerce.inventory.entity.StockMovementReason;
import com.ecommerce.inventory.service.InventoryService;
import com.ecommerce.order.repository.OrderItemRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AdminItemService {

    private static final int MAX_SLUG_BASE_LENGTH = 200;

    private final ItemRepository itemRepository;
    private final ItemModelRepository itemModelRepository;
    private final CategoryRepository categoryRepository;
    private final OrderItemRepository orderItemRepository;
    private final CartItemRepository cartItemRepository;
    private final InventoryService inventoryService;

    @Transactional
    public AdminItemResponse create(CreateItemRequest request) {
        ensureNoDuplicateModels(request.models());
        Item item = new Item();
        item.setCategory(findCategory(request.categoryId()));
        item.setName(request.name().trim());
        item.setDescription(blankToNull(request.description()));
        item.setGender(request.gender() == null ? Gender.UNISEX : request.gender());
        item.setStatus(request.status() == null ? ItemStatus.INACTIVE : request.status());
        item.setSlug(uniqueSlug(request.name()));
        itemRepository.save(item);

        int nextSortOrder = 0;
        for (ModelRequest modelRequest : request.models()) {
            ItemModel model = createModel(item, modelRequest, nextSortOrder);
            nextSortOrder = Math.max(nextSortOrder, model.getSortOrder()) + 1;
        }
        return toResponse(item);
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminItemSummaryResponse> list(ItemStatus status, Long categoryId, String keyword,
                                                       int page, int size) {
        Specification<Item> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (keyword != null && !keyword.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("name")),
                        "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%"));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
        Sort sort = Sort.by(Sort.Direction.DESC, "updatedAt").and(Sort.by(Sort.Direction.DESC, "id"));
        Page<Item> items = itemRepository.findAll(spec, PageRequest.of(page, size, sort));

        List<Long> modelIds = items.getContent().stream()
                .flatMap(item -> item.getModels().stream())
                .map(ItemModel::getId)
                .toList();
        Map<Long, Integer> quantities = inventoryService.quantities(modelIds);
        return PageResponse.of(items, item -> CatalogMapper.toAdminSummary(item, quantities));
    }

    @Transactional(readOnly = true)
    public AdminItemResponse get(Long itemId) {
        return toResponse(findItem(itemId));
    }

    @Transactional
    public AdminItemResponse update(Long itemId, UpdateItemRequest request) {
        Item item = findItem(itemId);
        item.setCategory(findCategory(request.categoryId()));
        item.setName(request.name().trim());
        item.setDescription(blankToNull(request.description()));
        item.setGender(request.gender());
        if (request.slug() != null && !request.slug().isBlank()) {
            String slug = SlugUtils.toSlug(request.slug());
            if (slug.isEmpty()) {
                throw new BadRequestException("Slug must contain letters or digits");
            }
            if (!slug.equals(item.getSlug()) && itemRepository.existsBySlug(slug)) {
                throw new BusinessException("Slug '" + slug + "' is already used by another item");
            }
            item.setSlug(slug);
        }
        return toResponse(item);
    }

    @Transactional
    public AdminItemResponse updateStatus(Long itemId, ItemStatus status) {
        Item item = findItem(itemId);
        if (status == ItemStatus.ACTIVE && CatalogMapper.activeModels(item).isEmpty()) {
            throw new BusinessException("Item needs at least one active model before it can be activated");
        }
        item.setStatus(status);
        return toResponse(item);
    }

    @Transactional
    public AdminItemResponse addModel(Long itemId, ModelRequest request) {
        Item item = findItem(itemId);
        createModel(item, request, nextSortOrder(item));
        return toResponse(item);
    }

    @Transactional
    public AdminItemResponse updateModel(Long itemId, Long modelId, UpdateModelRequest request) {
        Item item = findItem(itemId);
        ItemModel model = findModel(item, modelId);
        if (request.status() == ItemStatus.INACTIVE && model.getStatus() == ItemStatus.ACTIVE) {
            ensureNotLastActiveModel(item, model, "deactivate");
        }
        model.setPrice(request.price());
        model.setSortOrder(request.sortOrder());
        model.setStatus(request.status());
        if (request.colorHex() != null) {
            model.setColorHex(request.colorHex().toLowerCase(Locale.ROOT));
        }
        replaceImages(model, request.images());
        return toResponse(item);
    }

    @Transactional
    public AdminItemResponse deleteModel(Long itemId, Long modelId) {
        Item item = findItem(itemId);
        ItemModel model = findModel(item, modelId);
        if (item.getModels().size() == 1) {
            throw new BusinessException("Cannot delete the last model of an item, deactivate the item instead");
        }
        if (model.getStatus() == ItemStatus.ACTIVE) {
            ensureNotLastActiveModel(item, model, "delete");
        }
        if (orderItemRepository.existsByModelId(modelId)) {
            throw new BusinessException("Model has been ordered and cannot be deleted, deactivate it instead");
        }
        if (cartItemRepository.existsByModelId(modelId)) {
            throw new BusinessException("Model is in customers' carts and cannot be deleted, deactivate it instead");
        }
        inventoryService.deleteForModel(modelId);
        item.removeModel(model);
        itemModelRepository.delete(model);
        return toResponse(item);
    }

    @Transactional
    public AdminItemResponse adjustStock(Long itemId, Long modelId, int change) {
        if (change == 0) {
            throw new BadRequestException("Change must not be zero");
        }
        ItemModel model = findModel(findItem(itemId), modelId);
        inventoryService.adjust(model, change, StockMovementReason.ADMIN_ADJUST, null);
        return toResponse(findItem(itemId));
    }

    private ItemModel createModel(Item item, ModelRequest request, int defaultSortOrder) {
        String requestedColor = request.color().trim();
        String color = item.getModels().stream()
                .map(ItemModel::getColor)
                .filter(c -> c.equalsIgnoreCase(requestedColor))
                .findFirst()
                .orElse(requestedColor);
        String size = request.size().trim().toUpperCase(Locale.ROOT);
        String sku = SkuGenerator.generate(item.getId(), color, size);
        for (ItemModel existing : item.getModels()) {
            if (existing.getColor().equalsIgnoreCase(color) && existing.getSize().equals(size)) {
                throw new BusinessException("Model " + color + " / " + size + " already exists");
            }
            if (existing.getSku().equals(sku)) {
                throw new BusinessException("Color '" + color + "' conflicts with existing color '"
                        + existing.getColor() + "' for size " + size);
            }
        }
        ItemModel model = new ItemModel();
        model.setColor(color);
        model.setColorHex(request.colorHex() != null
                ? request.colorHex().toLowerCase(Locale.ROOT)
                : item.getModels().stream()
                        .filter(m -> m.getColor().equalsIgnoreCase(color) && m.getColorHex() != null)
                        .map(ItemModel::getColorHex)
                        .findFirst()
                        .orElse(null));
        model.setSize(size);
        model.setSku(sku);
        model.setPrice(request.price());
        model.setSortOrder(request.sortOrder() == null ? defaultSortOrder : request.sortOrder());
        model.setStatus(ItemStatus.ACTIVE);
        replaceImages(model, request.images());
        item.addModel(model);
        itemModelRepository.save(model);
        inventoryService.create(model, request.quantity());
        return model;
    }

    private void replaceImages(ItemModel model, List<String> urls) {
        model.getImages().clear();
        for (int i = 0; i < urls.size(); i++) {
            ModelImage image = new ModelImage();
            image.setUrl(urls.get(i).trim());
            image.setSortOrder(i);
            model.addImage(image);
        }
    }

    private void ensureNoDuplicateModels(List<ModelRequest> models) {
        Set<String> seen = new HashSet<>();
        for (ModelRequest model : models) {
            String key = model.color().trim().toLowerCase(Locale.ROOT) + "|"
                    + model.size().trim().toUpperCase(Locale.ROOT);
            if (!seen.add(key)) {
                throw new BadRequestException("Duplicate model in request: " + model.color().trim()
                        + " / " + model.size().trim().toUpperCase(Locale.ROOT));
            }
        }
    }

    private void ensureNotLastActiveModel(Item item, ItemModel model, String action) {
        boolean otherActive = item.getModels().stream()
                .anyMatch(m -> !m.getId().equals(model.getId()) && m.getStatus() == ItemStatus.ACTIVE);
        if (item.getStatus() == ItemStatus.ACTIVE && !otherActive) {
            throw new BusinessException("Cannot " + action
                    + " the last active model of an active item, deactivate the item first");
        }
    }

    private int nextSortOrder(Item item) {
        return item.getModels().stream().mapToInt(ItemModel::getSortOrder).max().orElse(-1) + 1;
    }

    private String uniqueSlug(String name) {
        String base = SlugUtils.toSlug(name);
        if (base.isEmpty()) {
            base = "item";
        }
        if (base.length() > MAX_SLUG_BASE_LENGTH) {
            base = base.substring(0, MAX_SLUG_BASE_LENGTH).replaceAll("-+$", "");
        }
        String slug = base;
        int suffix = 2;
        while (itemRepository.existsBySlug(slug)) {
            slug = base + "-" + suffix++;
        }
        return slug;
    }

    private Item findItem(Long itemId) {
        return itemRepository.findWithCategoryById(itemId)
                .orElseThrow(() -> new NotFoundException("Item not found with id " + itemId));
    }

    private ItemModel findModel(Item item, Long modelId) {
        return item.getModels().stream()
                .filter(m -> m.getId().equals(modelId))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Model " + modelId + " not found in item " + item.getId()));
    }

    private Category findCategory(Long categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new NotFoundException("Category not found with id " + categoryId));
    }

    private AdminItemResponse toResponse(Item item) {
        itemRepository.flush();
        List<Long> modelIds = item.getModels().stream().map(ItemModel::getId).toList();
        return CatalogMapper.toAdminItem(item, inventoryService.quantities(modelIds));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
