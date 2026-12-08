package com.ecommerce.address.controller;

import com.ecommerce.address.dto.AddressRequest;
import com.ecommerce.address.dto.AddressResponse;
import com.ecommerce.address.service.AddressService;
import com.ecommerce.common.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@Tag(name = "Addresses")
@RequestMapping("/api/addresses")
@RequiredArgsConstructor
public class AddressController {

    private final AddressService addressService;

    @Operation(summary = "List addresses, default first")
    @GetMapping
    public ApiResponse<List<AddressResponse>> list(@AuthenticationPrincipal Jwt jwt) {
        return ApiResponse.ok(addressService.list(userId(jwt)));
    }

    @Operation(summary = "Get an address")
    @GetMapping("/{addressId}")
    public ApiResponse<AddressResponse> get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long addressId) {
        return ApiResponse.ok(addressService.get(userId(jwt), addressId));
    }

    @Operation(summary = "Create an address")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AddressResponse> create(@AuthenticationPrincipal Jwt jwt,
                                               @Valid @RequestBody AddressRequest request) {
        return ApiResponse.ok(addressService.create(userId(jwt), request), "Address created");
    }

    @Operation(summary = "Update an address (copied if it is used by an order)")
    @PutMapping("/{addressId}")
    public ApiResponse<AddressResponse> update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long addressId,
                                               @Valid @RequestBody AddressRequest request) {
        return ApiResponse.ok(addressService.update(userId(jwt), addressId, request), "Address updated");
    }

    @Operation(summary = "Make an address the default one")
    @PatchMapping("/{addressId}/default")
    public ApiResponse<AddressResponse> setDefault(@AuthenticationPrincipal Jwt jwt, @PathVariable Long addressId) {
        return ApiResponse.ok(addressService.setDefault(userId(jwt), addressId), "Default address updated");
    }

    @Operation(summary = "Delete an address")
    @DeleteMapping("/{addressId}")
    public ApiResponse<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long addressId) {
        addressService.delete(userId(jwt), addressId);
        return ApiResponse.ok(null, "Address deleted");
    }

    private static Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}
