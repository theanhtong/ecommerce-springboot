package com.ecommerce.order.service;

import com.ecommerce.address.entity.Address;
import com.ecommerce.address.repository.AddressRepository;
import com.ecommerce.cart.entity.CartItem;
import com.ecommerce.cart.repository.CartItemRepository;
import com.ecommerce.catalog.entity.ItemModel;
import com.ecommerce.catalog.entity.ItemStatus;
import com.ecommerce.catalog.repository.ItemModelRepository;
import com.ecommerce.catalog.service.CatalogMapper;
import com.ecommerce.common.exception.BadRequestException;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.NotFoundException;
import com.ecommerce.inventory.entity.StockMovementReason;
import com.ecommerce.inventory.service.InventoryService;
import com.ecommerce.order.config.OrderProperties;
import com.ecommerce.order.dto.CheckoutLineResponse;
import com.ecommerce.order.dto.CheckoutPreviewResponse;
import com.ecommerce.order.dto.CheckoutRequest;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderItem;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.entity.PaymentMethod;
import com.ecommerce.order.entity.PaymentStatus;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.payment.config.PaymentProperties;
import com.ecommerce.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CheckoutService {

    private final CartItemRepository cartItemRepository;
    private final ItemModelRepository itemModelRepository;
    private final AddressRepository addressRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final InventoryService inventoryService;
    private final OrderLifecycleService lifecycleService;
    private final OrderCodeGenerator codeGenerator;
    private final OrderProperties properties;
    private final PaymentProperties paymentProperties;

    @Transactional(readOnly = true)
    public CheckoutPreviewResponse preview(Long userId, CheckoutRequest request) {
        List<CheckoutLineResponse> lines = evaluate(resolveLines(userId, request));
        return summarize(lines);
    }

    @Transactional
    public String place(Long userId, CheckoutRequest request) {
        if (request.paymentMethod() == null) {
            throw new BadRequestException("Payment method is required");
        }
        if (request.paymentMethod() == PaymentMethod.BANK_QR && !paymentProperties.bankTransferEnabled()) {
            throw new BadRequestException("Bank transfer is not available right now, please choose COD");
        }
        if (request.addressId() == null) {
            throw new BadRequestException("Address is required");
        }
        Address address = addressRepository.findByIdAndUserIdAndDeletedAtIsNull(request.addressId(), userId)
                .orElseThrow(() -> new NotFoundException("Address not found"));

        List<Line> lines = resolveLines(userId, request);
        List<CheckoutLineResponse> evaluated = evaluate(lines);
        evaluated.stream().filter(l -> !l.purchasable()).findFirst().ifPresent(l -> {
            throw new BusinessException(l.itemName() + " (" + l.color() + " / " + l.size() + "): " + l.problem());
        });
        CheckoutPreviewResponse totals = summarize(evaluated);
        if (request.expectedTotal() != null && request.expectedTotal() != totals.total()) {
            throw new BusinessException("Prices have changed, please review your order before placing it");
        }

        Order order = new Order();
        order.setCode(codeGenerator.next());
        order.setUser(userRepository.getReferenceById(userId));
        order.setAddress(address);
        order.setStatus(OrderStatus.PENDING);
        order.setPaymentMethod(request.paymentMethod());
        order.setPaymentStatus(PaymentStatus.UNPAID);
        if (request.paymentMethod() == PaymentMethod.BANK_QR) {
            order.setPaymentExpiresAt(Instant.now().plus(paymentProperties.expireAfter()));
        }
        order.setSubtotal(totals.subtotal());
        order.setShippingFee(totals.shippingFee());
        order.setTotal(totals.total());
        order.setNote(request.note() == null || request.note().isBlank() ? null : request.note().trim());
        for (Line line : lines) {
            ItemModel model = line.model();
            List<String> images = CatalogMapper.imageUrls(model);
            OrderItem item = new OrderItem();
            item.setModel(model);
            item.setItemName(model.getItem().getName());
            item.setSku(model.getSku());
            item.setColor(model.getColor());
            item.setSize(model.getSize());
            item.setImageUrl(images.isEmpty() ? null : images.getFirst());
            item.setUnitPrice(model.getPrice());
            item.setQuantity(line.quantity());
            item.setLineTotal(model.getPrice() * line.quantity());
            order.addItem(item);
        }
        orderRepository.saveAndFlush(order);
        lifecycleService.recordPlaced(order, userId);

        lines.stream()
                .sorted(Comparator.comparing(l -> l.model().getId()))
                .forEach(l -> inventoryService.adjust(l.model(), -l.quantity(), StockMovementReason.ORDER_PLACED, order));

        List<Long> cartItemIds = lines.stream().map(Line::cartItemId).filter(id -> id != null).toList();
        if (!cartItemIds.isEmpty()) {
            cartItemRepository.deleteByUserIdAndIdIn(userId, cartItemIds);
        }
        return order.getCode();
    }

    private List<Line> resolveLines(Long userId, CheckoutRequest request) {
        boolean fromCart = request.cartItemIds() != null && !request.cartItemIds().isEmpty();
        boolean buyNow = request.modelId() != null;
        if (fromCart == buyNow) {
            throw new BadRequestException("Provide either cartItemIds or modelId with quantity");
        }
        if (buyNow) {
            if (request.quantity() == null) {
                throw new BadRequestException("Quantity is required when buying now");
            }
            ItemModel model = itemModelRepository.findById(request.modelId())
                    .orElseThrow(() -> new NotFoundException("Product option not found"));
            return List.of(new Line(null, model, request.quantity()));
        }

        List<Long> ids = List.copyOf(new LinkedHashSet<>(request.cartItemIds()));
        Map<Long, CartItem> found = cartItemRepository.findByUserIdAndIdIn(userId, ids).stream()
                .collect(Collectors.toMap(CartItem::getId, Function.identity()));
        if (found.size() != ids.size()) {
            throw new NotFoundException("Cart item not found");
        }
        if (ids.size() > properties.maxLines()) {
            throw new BadRequestException("An order can contain at most " + properties.maxLines() + " products");
        }
        return ids.stream()
                .map(found::get)
                .map(c -> new Line(c.getId(), c.getModel(), c.getQuantity()))
                .toList();
    }

    private List<CheckoutLineResponse> evaluate(List<Line> lines) {
        Map<Long, Integer> stock = inventoryService.quantities(lines.stream().map(l -> l.model().getId()).toList());
        return lines.stream().map(line -> {
            ItemModel model = line.model();
            int available = stock.getOrDefault(model.getId(), 0);
            String problem = null;
            if (model.getStatus() != ItemStatus.ACTIVE || model.getItem().getStatus() != ItemStatus.ACTIVE) {
                problem = "Product is no longer available";
            } else if (available <= 0) {
                problem = "Out of stock";
            } else if (line.quantity() > available) {
                problem = "Only " + available + " left in stock";
            }
            List<String> images = CatalogMapper.imageUrls(model);
            return new CheckoutLineResponse(line.cartItemId(), model.getId(), model.getItem().getName(),
                    model.getItem().getSlug(), model.getColor(), model.getSize(),
                    images.isEmpty() ? null : images.getFirst(), model.getPrice(), line.quantity(),
                    model.getPrice() * line.quantity(), Math.max(available, 0), problem == null, problem);
        }).toList();
    }

    private CheckoutPreviewResponse summarize(List<CheckoutLineResponse> lines) {
        long subtotal = lines.stream().mapToLong(CheckoutLineResponse::lineTotal).sum();
        long shippingFee = properties.shippingFee();
        boolean canPlace = !lines.isEmpty() && lines.stream().allMatch(CheckoutLineResponse::purchasable);
        return new CheckoutPreviewResponse(lines, subtotal, shippingFee, subtotal + shippingFee, canPlace);
    }

    private record Line(Long cartItemId, ItemModel model, int quantity) {
    }
}
