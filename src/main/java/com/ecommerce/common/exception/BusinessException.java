package com.ecommerce.common.exception;

public class BusinessException extends AppException {

    public BusinessException(String message) {
        super(ErrorCode.CONFLICT, message);
    }
}
