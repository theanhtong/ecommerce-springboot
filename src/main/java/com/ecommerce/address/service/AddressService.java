package com.ecommerce.address.service;

import com.ecommerce.address.dto.AddressRequest;
import com.ecommerce.address.dto.AddressResponse;
import com.ecommerce.address.entity.Address;
import com.ecommerce.address.repository.AddressRepository;
import com.ecommerce.common.exception.BusinessException;
import com.ecommerce.common.exception.NotFoundException;
import com.ecommerce.order.repository.OrderRepository;
import com.ecommerce.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AddressService {

    static final int MAX_ADDRESSES = 10;

    private final AddressRepository addressRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<AddressResponse> list(Long userId) {
        return addressRepository.findActiveByUserId(userId).stream().map(AddressResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public AddressResponse get(Long userId, Long addressId) {
        return AddressResponse.from(find(userId, addressId));
    }

    @Transactional
    public AddressResponse create(Long userId, AddressRequest request) {
        long count = addressRepository.countByUserIdAndDeletedAtIsNull(userId);
        if (count >= MAX_ADDRESSES) {
            throw new BusinessException("You can save at most " + MAX_ADDRESSES + " addresses");
        }
        boolean makeDefault = count == 0 || Boolean.TRUE.equals(request.isDefault());
        if (makeDefault) {
            addressRepository.clearDefault(userId);
        }
        Address address = new Address();
        address.setUser(userRepository.getReferenceById(userId));
        apply(address, request);
        address.setDefault(makeDefault);
        return AddressResponse.from(addressRepository.saveAndFlush(address));
    }

    @Transactional
    public AddressResponse update(Long userId, Long addressId, AddressRequest request) {
        Address current = find(userId, addressId);
        boolean makeDefault = current.isDefault() || Boolean.TRUE.equals(request.isDefault());

        if (!orderRepository.existsByAddressId(addressId)) {
            if (makeDefault && !current.isDefault()) {
                addressRepository.clearDefault(userId);
                current = find(userId, addressId);
            }
            apply(current, request);
            current.setDefault(makeDefault);
            return AddressResponse.from(addressRepository.saveAndFlush(current));
        }

        current.setDeletedAt(Instant.now());
        current.setDefault(false);
        addressRepository.saveAndFlush(current);
        if (makeDefault) {
            addressRepository.clearDefault(userId);
        }
        Address replacement = new Address();
        replacement.setUser(userRepository.getReferenceById(userId));
        apply(replacement, request);
        replacement.setDefault(makeDefault);
        return AddressResponse.from(addressRepository.saveAndFlush(replacement));
    }

    @Transactional
    public AddressResponse setDefault(Long userId, Long addressId) {
        find(userId, addressId);
        addressRepository.clearDefault(userId);
        Address address = find(userId, addressId);
        address.setDefault(true);
        return AddressResponse.from(addressRepository.saveAndFlush(address));
    }

    @Transactional
    public void delete(Long userId, Long addressId) {
        Address address = find(userId, addressId);
        boolean wasDefault = address.isDefault();
        address.setDeletedAt(Instant.now());
        address.setDefault(false);
        addressRepository.saveAndFlush(address);
        if (wasDefault) {
            addressRepository.findActiveByUserId(userId).stream().findFirst().ifPresent(next -> {
                next.setDefault(true);
                addressRepository.saveAndFlush(next);
            });
        }
    }

    private Address find(Long userId, Long addressId) {
        return addressRepository.findByIdAndUserIdAndDeletedAtIsNull(addressId, userId)
                .orElseThrow(() -> new NotFoundException("Address not found"));
    }

    private static void apply(Address address, AddressRequest request) {
        address.setRecipientName(request.recipientName().trim());
        address.setRecipientPhone(normalizePhone(request.recipientPhone()));
        address.setProvince(request.province().trim());
        address.setWard(request.ward().trim());
        address.setStreetAddress(request.streetAddress().trim());
    }

    private static String normalizePhone(String phone) {
        String value = phone.trim();
        return value.startsWith("+84") ? "0" + value.substring(3) : value;
    }
}
