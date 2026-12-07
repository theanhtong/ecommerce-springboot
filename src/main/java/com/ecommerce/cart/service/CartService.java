package com.ecommerce.cart.service;

import com.ecommerce.cart.dto.AddCartItemRequest;
import com.ecommerce.cart.dto.CartItemResponse;
import com.ecommerce.cart.dto.CartLineStatus;
import com.ecommerce.cart.dto.CartResponse;
import com.ecommerce.cart.entity.CartItem;
import com.ecommerce.cart.repository.CartItemRepository;
import com.ecommerce.catalog.entity.Item;
import com.ecommerce.catalog.entity.ItemModel;
import com.ecommerce.catalog.entity.ItemStatus;
import com.ecommerce.catalog.repository.ItemModelRepository;
import com.ecommerce.catalog.service.CatalogMapper;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.NotFoundException;
import com.ecommerce.inventory.service.InventoryService;
import com.ecommerce.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CartService {

    static final int MAX_LINES = 50;

    private final CartItemRepository cartItemRepository;
    private final ItemModelRepository itemModelRepository;
    private final UserRepository userRepository;
    private final InventoryService inventoryService;

    @Transactional(readOnly = true)
    public CartResponse getCart(Long userId) {
        return buildCart(userId);
    }

    @Transactional
    public CartResponse addItem(Long userId, AddCartItemRequest request) {
        ItemModel model = itemModelRepository.findById(request.modelId())
                .filter(CartService::isPurchasable)
                .orElseThrow(() -> new NotFoundException("Product option not found or no longer available"));

        CartItem line = cartItemRepository.findByUserIdAndModelId(userId, model.getId()).orElse(null);
        int newQuantity = (line == null ? 0 : line.getQuantity()) + request.quantity();
        ensureInStock(model, newQuantity);

        if (line == null) {
            if (cartItemRepository.countByUserId(userId) >= MAX_LINES) {
                throw new BusinessException("Cart can contain at most " + MAX_LINES + " different products");
            }
            line = new CartItem();
            line.setUser(userRepository.getReferenceById(userId));
            line.setModel(model);
        }
        line.setQuantity(newQuantity);
        cartItemRepository.save(line);
        cartItemRepository.flush();
        return buildCart(userId);
    }

    @Transactional
    public CartResponse updateQuantity(Long userId, Long cartItemId, int quantity) {
        CartItem line = findLine(userId, cartItemId);
        if (!isPurchasable(line.getModel())) {
            throw new BusinessException("Product option is no longer available, please remove it from the cart");
        }
        ensureInStock(line.getModel(), quantity);
        line.setQuantity(quantity);
        cartItemRepository.flush();
        return buildCart(userId);
    }

    @Transactional
    public CartResponse removeItem(Long userId, Long cartItemId) {
        cartItemRepository.delete(findLine(userId, cartItemId));
        cartItemRepository.flush();
        return buildCart(userId);
    }

    @Transactional
    public CartResponse removeItems(Long userId, Collection<Long> cartItemIds) {
        cartItemRepository.deleteByUserIdAndIdIn(userId, cartItemIds);
        return buildCart(userId);
    }

    @Transactional
    public CartResponse clear(Long userId) {
        cartItemRepository.deleteAllByUserId(userId);
        return buildCart(userId);
    }

    private CartResponse buildCart(Long userId) {
        List<CartItem> lines = cartItemRepository.findByUserIdOrderByCreatedAtDescIdDesc(userId);
        Map<Long, Integer> stock = inventoryService.quantities(
                lines.stream().map(l -> l.getModel().getId()).toList());

        List<CartItemResponse> items = lines.stream()
                .map(l -> toResponse(l, stock.getOrDefault(l.getModel().getId(), 0)))
                .toList();
        int totalQuantity = items.stream().mapToInt(CartItemResponse::quantity).sum();
        long subtotal = items.stream()
                .filter(CartItemResponse::purchasable)
                .mapToLong(CartItemResponse::lineTotal)
                .sum();
        return new CartResponse(items, items.size(), totalQuantity, subtotal);
    }

    private static CartItemResponse toResponse(CartItem line, int available) {
        ItemModel model = line.getModel();
        Item item = model.getItem();
        CartLineStatus status;
        if (!isPurchasable(model)) {
            status = CartLineStatus.UNAVAILABLE;
        } else if (available <= 0) {
            status = CartLineStatus.OUT_OF_STOCK;
        } else if (line.getQuantity() > available) {
            status = CartLineStatus.INSUFFICIENT_STOCK;
        } else {
            status = CartLineStatus.AVAILABLE;
        }
        List<String> images = CatalogMapper.imageUrls(model);
        return new CartItemResponse(line.getId(), item.getId(), item.getSlug(), item.getName(), model.getId(),
                model.getColor(), model.getSize(), images.isEmpty() ? null : images.getFirst(), model.getPrice(),
                line.getQuantity(), model.getPrice() * line.getQuantity(), Math.max(available, 0), status,
                status == CartLineStatus.AVAILABLE);
    }

    private void ensureInStock(ItemModel model, int requested) {
        int available = inventoryService.quantities(List.of(model.getId())).getOrDefault(model.getId(), 0);
        if (available <= 0) {
            throw new BusinessException("Product option " + model.getColor() + " / " + model.getSize()
                    + " is out of stock");
        }
        if (requested > available) {
            throw new BusinessException("Only " + available + " left in stock for " + model.getColor() + " / "
                    + model.getSize());
        }
    }

    private CartItem findLine(Long userId, Long cartItemId) {
        return cartItemRepository.findByIdAndUserId(cartItemId, userId)
                .orElseThrow(() -> new NotFoundException("Cart item not found"));
    }

    private static boolean isPurchasable(ItemModel model) {
        return model.getStatus() == ItemStatus.ACTIVE && model.getItem().getStatus() == ItemStatus.ACTIVE;
    }
}
