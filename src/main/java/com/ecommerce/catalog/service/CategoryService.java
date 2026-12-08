package com.ecommerce.catalog.service;

import com.ecommerce.catalog.dto.CategoryResponse;
import com.ecommerce.catalog.dto.CreateCategoryRequest;
import com.ecommerce.catalog.dto.UpdateCategoryRequest;
import com.ecommerce.catalog.entity.Category;
import com.ecommerce.catalog.repository.CategoryRepository;
import com.ecommerce.catalog.repository.ItemRepository;
import com.ecommerce.common.exception.BadRequestException;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.NotFoundException;
import com.ecommerce.common.util.SlugUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CategoryService {

    private static final Sort ORDER = Sort.by("sortOrder").and(Sort.by("name")).and(Sort.by("id"));

    private final CategoryRepository categoryRepository;
    private final ItemRepository itemRepository;

    public List<CategoryResponse> findAll() {
        return categoryRepository.findAll(ORDER).stream()
                .map(CategoryResponse::from)
                .toList();
    }

    public CategoryResponse findById(Long id) {
        return CategoryResponse.from(find(id));
    }

    @Transactional
    public CategoryResponse create(CreateCategoryRequest request) {
        String slug = SlugUtils.toSlug(request.name());
        if (slug.isEmpty()) {
            throw new BadRequestException("Category name must contain letters or digits");
        }
        if (categoryRepository.existsBySlug(slug)) {
            throw new BusinessException("Category '" + request.name().trim() + "' already exists");
        }
        Category category = new Category();
        category.setName(request.name().trim());
        category.setSlug(slug);
        category.setSortOrder(request.sortOrder() == null ? categoryRepository.maxSortOrder() + 1 : request.sortOrder());
        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Transactional
    public CategoryResponse update(Long id, UpdateCategoryRequest request) {
        Category category = find(id);
        String name = request.name().trim();
        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new BusinessException("Category '" + name + "' already exists");
        }
        if (request.slug() != null && !request.slug().isBlank()) {
            String slug = SlugUtils.toSlug(request.slug());
            if (slug.isEmpty()) {
                throw new BadRequestException("Slug must contain letters or digits");
            }
            if (categoryRepository.existsBySlugAndIdNot(slug, id)) {
                throw new BusinessException("Slug '" + slug + "' is already used by another category");
            }
            category.setSlug(slug);
        }
        category.setName(name);
        category.setSortOrder(request.sortOrder());
        return CategoryResponse.from(categoryRepository.saveAndFlush(category));
    }

    @Transactional
    public void delete(Long id) {
        Category category = find(id);
        long items = itemRepository.countByCategoryId(id);
        if (items > 0) {
            throw new BusinessException("Category still has " + items
                    + " item(s), move or delete them before deleting the category");
        }
        categoryRepository.delete(category);
    }

    private Category find(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Category not found with id " + id));
    }
}
