package org.example.config;

import org.example.common.service.ImageStorageService;
import org.example.common.service.ImageStorageService.ImageFolder;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

// S3 버킷 미설정 시 로컬에 저장된 이미지를 /userImg/** 등으로 서빙
@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final ImageStorageService imageStorageService;

    public WebConfig(ImageStorageService imageStorageService) {
        this.imageStorageService = imageStorageService;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String root = imageStorageService.localRoot().toUri().toString();
        if (!root.endsWith("/")) {
            root = root + "/";
        }
        for (ImageFolder folder : ImageFolder.values()) {
            registry.addResourceHandler("/" + folder.folderName() + "/**")
                    .addResourceLocations(root + folder.folderName() + "/");
        }
    }
}
