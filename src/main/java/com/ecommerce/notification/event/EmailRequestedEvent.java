package com.ecommerce.notification.event;

import com.ecommerce.notification.service.EmailMessage;

public record EmailRequestedEvent(EmailMessage message) {
}
