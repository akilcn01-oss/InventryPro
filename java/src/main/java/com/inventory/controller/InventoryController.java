package com.inventory.controller;

import com.inventory.model.Product;
import com.inventory.repository.ProductRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {
    private final ProductRepository productRepository;

    public InventoryController(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        List<Product> products = productRepository.findAll();
        int totalItems = products.stream().mapToInt(Product::getStockQuantity).sum();
        int lowStockCount = (int) products.stream().filter(p -> p.getStockQuantity() <= p.getThreshold()).count();

        Map<String, Object> status = new HashMap<>();
        status.put("totalItems", totalItems);
        status.put("lowStockCount", lowStockCount);
        status.put("productCount", products.size());
        return ResponseEntity.ok(status);
    }

    @GetMapping("/low-stock")
    public ResponseEntity<List<Map<String, Object>>> getLowStock() {
        List<Map<String, Object>> alerts = productRepository.findAll().stream()
                .filter(p -> p.getStockQuantity() <= p.getThreshold())
                .map(p -> {
                    Map<String, Object> m = new HashMap<>();
                    m.put("productId", p.getId());
                    m.put("name", p.getName());
                    m.put("stockQuantity", p.getStockQuantity());
                    m.put("threshold", p.getThreshold());
                    return m;
                })
                .collect(Collectors.toList());
        return ResponseEntity.ok(alerts);
    }
}