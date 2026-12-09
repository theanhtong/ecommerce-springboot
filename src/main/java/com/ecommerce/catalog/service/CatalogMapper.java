package com.ecommerce.catalog.service;

import com.ecommerce.catalog.dto.CategoryResponse;
import com.ecommerce.catalog.dto.admin.AdminItemResponse;
import com.ecommerce.catalog.dto.admin.AdminItemSummaryResponse;
import com.ecommerce.catalog.dto.admin.AdminModelResponse;
import com.ecommerce.catalog.entity.Item;
import com.ecommerce.catalog.entity.ItemModel;
import com.ecommerce.catalog.entity.ItemStatus;
import com.ecommerce.catalog.entity.ModelImage;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public final class CatalogMapper {

    public static final Comparator<ItemModel> MODEL_ORDER =
            Comparator.comparing(ItemModel::getSortOrder).thenComparing(ItemModel::getId);

    private CatalogMapper() {
    }

    public static List<ItemModel> sortedModels(Item item) {
        return item.getModels().stream().sorted(MODEL_ORDER).toList();
    }

    public static List<ItemModel> activeModels(Item item) {
        return sortedModels(item).stream().filter(m -> m.getStatus() == ItemStatus.ACTIVE).toList();
    }

    public static List<String> imageUrls(ItemModel model) {
        return model.getImages().stream()
                .sorted(Comparator.comparing(ModelImage::getSortOrder).thenComparing(ModelImage::getId,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .map(ModelImage::getUrl)
                .toList();
    }

    public static Optional<String> thumbnail(List<ItemModel> orderedModels) {
        return orderedModels.stream()
                .map(CatalogMapper::imageUrls)
                .filter(urls -> !urls.isEmpty())
                .map(List::getFirst)
                .findFirst();
    }

    public static AdminItemResponse toAdminItem(Item item, Map<Long, Integer> quantities) {
        List<ItemModel> models = sortedModels(item);
        List<AdminModelResponse> modelResponses = models.stream()
                .map(m -> new AdminModelResponse(m.getId(), m.getSku(), m.getColor(), m.getColorHex(), m.getSize(), m.getPrice(),
                        m.getSortOrder(), m.getStatus(), quantities.getOrDefault(m.getId(), 0), imageUrls(m)))
                .toList();
        return new AdminItemResponse(item.getId(), item.getSlug(), item.getName(), item.getDescription(),
                item.getGender(), item.getStatus(), CategoryResponse.from(item.getCategory()),
                thumbnail(activeModels(item)).orElse(null), item.getCreatedAt(), item.getUpdatedAt(),
                modelResponses);
    }

    public static AdminItemSummaryResponse toAdminSummary(Item item, Map<Long, Integer> quantities) {
        List<ItemModel> models = sortedModels(item);
        List<ItemModel> active = activeModels(item);
        int totalStock = models.stream().mapToInt(m -> quantities.getOrDefault(m.getId(), 0)).sum();
        Long minPrice = models.stream().map(ItemModel::getPrice).min(Long::compare).orElse(null);
        Long maxPrice = models.stream().map(ItemModel::getPrice).max(Long::compare).orElse(null);
        return new AdminItemSummaryResponse(item.getId(), item.getSlug(), item.getName(), item.getStatus(),
                item.getCategory().getName(), models.size(), active.size(), totalStock, minPrice, maxPrice,
                thumbnail(active).orElse(null), item.getUpdatedAt());
    }
}
