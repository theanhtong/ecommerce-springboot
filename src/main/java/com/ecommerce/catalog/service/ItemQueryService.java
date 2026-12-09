package com.ecommerce.catalog.service;

import com.ecommerce.catalog.dto.CategoryResponse;
import com.ecommerce.catalog.dto.ItemDetailResponse;
import com.ecommerce.catalog.dto.ItemSearchCriteria;
import com.ecommerce.catalog.dto.ItemSummaryResponse;
import com.ecommerce.catalog.dto.PublicModelResponse;
import com.ecommerce.catalog.entity.Gender;
import com.ecommerce.catalog.entity.Item;
import com.ecommerce.catalog.entity.ItemModel;
import com.ecommerce.catalog.entity.ItemStatus;
import com.ecommerce.catalog.repository.ItemRepository;
import com.ecommerce.common.exception.NotFoundException;
import com.ecommerce.common.response.PageResponse;
import com.ecommerce.inventory.service.InventoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Array;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ItemQueryService {

    private static final String FROM = """
             FROM items i
             JOIN categories c ON c.id = i.category_id
             JOIN item_models m ON m.item_id = i.id AND m.status = 'ACTIVE'
             JOIN inventories inv ON inv.model_id = m.id
            """;

    private final JdbcClient jdbcClient;
    private final ItemRepository itemRepository;
    private final InventoryService inventoryService;

    public PageResponse<ItemSummaryResponse> search(ItemSearchCriteria criteria, int page, int size) {
        Map<String, Object> params = new HashMap<>();
        String where = buildWhere(criteria, params);

        long total = jdbcClient.sql("SELECT COUNT(DISTINCT i.id)" + FROM + where)
                .params(params)
                .query(Long.class)
                .single();

        params.put("limit", size);
        params.put("offset", (long) page * size);
        String sql = """
                SELECT i.id, i.slug, i.name, i.gender, i.created_at,
                       c.id AS category_id, c.name AS category_name, c.slug AS category_slug, c.sort_order AS category_sort_order,
                       MIN(m.price) AS min_price, MAX(m.price) AS max_price,
                       BOOL_OR(inv.quantity > 0) AS in_stock,
                       ARRAY_AGG(DISTINCT m.color ORDER BY m.color) AS colors,
                       ARRAY_AGG(DISTINCT m.color || '=' || m.color_hex) FILTER (WHERE m.color_hex IS NOT NULL) AS color_hexes
                """ + FROM + where
                + " GROUP BY i.id, c.id"
                + " ORDER BY " + criteria.sort().orderBy()
                + " LIMIT :limit OFFSET :offset";
        List<ItemSummaryResponse> rows = jdbcClient.sql(sql)
                .params(params)
                .query((rs, rowNum) -> mapSummary(rs))
                .list();

        Map<Long, String> thumbnails = thumbnails(rows.stream().map(ItemSummaryResponse::id).toList());
        List<ItemSummaryResponse> content = rows.stream()
                .map(r -> new ItemSummaryResponse(r.id(), r.slug(), r.name(), r.gender(), r.category(),
                        r.minPrice(), r.maxPrice(), r.inStock(), r.colors(), r.colorHexes(), thumbnails.get(r.id())))
                .toList();

        int totalPages = size == 0 ? 0 : (int) Math.ceil((double) total / size);
        return new PageResponse<>(content, page, size, total, totalPages, page + 1 >= totalPages);
    }

    public ItemDetailResponse getBySlug(String slug) {
        Item item = itemRepository.findBySlugAndStatus(slug, ItemStatus.ACTIVE)
                .orElseThrow(() -> new NotFoundException("Item not found"));
        List<ItemModel> models = CatalogMapper.activeModels(item);
        if (models.isEmpty()) {
            throw new NotFoundException("Item not found");
        }
        Map<Long, Integer> quantities = inventoryService.quantities(models.stream().map(ItemModel::getId).toList());

        List<PublicModelResponse> modelResponses = models.stream()
                .map(m -> {
                    int quantity = quantities.getOrDefault(m.getId(), 0);
                    return new PublicModelResponse(m.getId(), m.getColor(), m.getColorHex(), m.getSize(), m.getPrice(),
                            quantity, quantity > 0, CatalogMapper.imageUrls(m));
                })
                .toList();
        List<String> colors = new ArrayList<>(new LinkedHashSet<>(models.stream().map(ItemModel::getColor).toList()));
        List<String> sizes = new ArrayList<>(new LinkedHashSet<>(models.stream().map(ItemModel::getSize).toList()));
        Map<String, String> colorHexes = new LinkedHashMap<>();
        models.stream().filter(m -> m.getColorHex() != null).forEach(m -> colorHexes.putIfAbsent(m.getColor(), m.getColorHex()));
        long minPrice = models.stream().mapToLong(ItemModel::getPrice).min().orElse(0);
        long maxPrice = models.stream().mapToLong(ItemModel::getPrice).max().orElse(0);
        boolean inStock = modelResponses.stream().anyMatch(PublicModelResponse::inStock);

        return new ItemDetailResponse(item.getId(), item.getSlug(), item.getName(), item.getDescription(),
                item.getGender(), CategoryResponse.from(item.getCategory()), minPrice, maxPrice, inStock,
                CatalogMapper.thumbnail(models).orElse(null), colors, colorHexes, sizes, modelResponses);
    }

    private String buildWhere(ItemSearchCriteria criteria, Map<String, Object> params) {
        StringBuilder where = new StringBuilder(" WHERE i.status = 'ACTIVE'");
        if (criteria.categoryId() != null) {
            where.append(" AND i.category_id = :categoryId");
            params.put("categoryId", criteria.categoryId());
        }
        if (hasText(criteria.categorySlug())) {
            where.append(" AND c.slug = :categorySlug");
            params.put("categorySlug", criteria.categorySlug().trim());
        }
        if (criteria.gender() != null) {
            where.append(" AND i.gender = :gender");
            params.put("gender", criteria.gender().name());
        }
        if (hasText(criteria.keyword())) {
            where.append(" AND i.name ILIKE :keyword ESCAPE '\\'");
            params.put("keyword", "%" + escapeLike(criteria.keyword().trim()) + "%");
        }

        List<String> modelConditions = new ArrayList<>();
        if (hasText(criteria.color())) {
            modelConditions.add("LOWER(fm.color) = LOWER(:color)");
            params.put("color", criteria.color().trim());
        }
        if (hasText(criteria.size())) {
            modelConditions.add("UPPER(fm.size) = UPPER(:size)");
            params.put("size", criteria.size().trim());
        }
        if (criteria.minPrice() != null) {
            modelConditions.add("fm.price >= :minPrice");
            params.put("minPrice", criteria.minPrice());
        }
        if (criteria.maxPrice() != null) {
            modelConditions.add("fm.price <= :maxPrice");
            params.put("maxPrice", criteria.maxPrice());
        }
        if (Boolean.TRUE.equals(criteria.inStock())) {
            modelConditions.add("finv.quantity > 0");
        }
        if (!modelConditions.isEmpty()) {
            where.append(" AND EXISTS (SELECT 1 FROM item_models fm JOIN inventories finv ON finv.model_id = fm.id")
                    .append(" WHERE fm.item_id = i.id AND fm.status = 'ACTIVE' AND ")
                    .append(String.join(" AND ", modelConditions))
                    .append(")");
        }
        return where.toString();
    }

    private Map<Long, String> thumbnails(List<Long> itemIds) {
        if (itemIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, String> result = new HashMap<>();
        jdbcClient.sql("""
                        SELECT DISTINCT ON (m.item_id) m.item_id, img.url
                        FROM item_models m
                        JOIN model_images img ON img.model_id = m.id
                        WHERE m.item_id IN (:ids) AND m.status = 'ACTIVE'
                        ORDER BY m.item_id, m.sort_order, m.id, img.sort_order, img.id
                        """)
                .param("ids", itemIds)
                .query(rs -> {
                    result.put(rs.getLong("item_id"), rs.getString("url"));
                });
        return result;
    }

    private static ItemSummaryResponse mapSummary(ResultSet rs) throws SQLException {
        Array colorsArray = rs.getArray("colors");
        List<String> colors = colorsArray == null ? List.of() : Arrays.asList((String[]) colorsArray.getArray());
        CategoryResponse category = new CategoryResponse(rs.getLong("category_id"),
                rs.getString("category_name"), rs.getString("category_slug"), rs.getInt("category_sort_order"));
        return new ItemSummaryResponse(rs.getLong("id"), rs.getString("slug"), rs.getString("name"),
                Gender.valueOf(rs.getString("gender")), category, rs.getLong("min_price"), rs.getLong("max_price"),
                rs.getBoolean("in_stock"), colors, colorHexes(rs.getArray("color_hexes")), null);
    }

    private static Map<String, String> colorHexes(Array array) throws SQLException {
        Map<String, String> result = new LinkedHashMap<>();
        if (array == null) {
            return result;
        }
        for (String entry : (String[]) array.getArray()) {
            int split = entry.lastIndexOf('=');
            result.putIfAbsent(entry.substring(0, split), entry.substring(split + 1));
        }
        return result;
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private static String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
