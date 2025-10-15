package com.inventory.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.ResponseEntity;

@Configuration
@OpenAPIDefinition(info = @Info(title = "Inventory API", version = "v1"))
public class OpenApiConfig {
}

@RestController
class SwaggerRedirectController {
    @GetMapping("/api-docs")
    public ResponseEntity<Void> redirect() {
        return ResponseEntity.status(302)
                .header("Location", "/swagger-ui/index.html")
                .build();
    }
}