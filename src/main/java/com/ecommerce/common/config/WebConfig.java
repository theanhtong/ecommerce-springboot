package com.ecommerce.common.config;

import com.ecommerce.common.storage.LocalStorageService;
import com.ecommerce.common.storage.StorageProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
@RequiredArgsConstructor
public class WebConfig implements WebMvcConfigurer {

    private final StorageProperties storageProperties;
    private final LocalStorageService localStorageService;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String location = localStorageService.root().toUri().toString();
        if (!location.endsWith("/")) {
            location = location + "/";
        }
        registry.addResourceHandler(storageProperties.publicPath() + "/**")
                .addResourceLocations(location);
    }
}
