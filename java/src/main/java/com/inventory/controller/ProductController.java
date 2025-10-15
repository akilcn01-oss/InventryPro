package com.inventory.controller;

import com.inventory.model.Product;
import com.inventory.model.Supplier;
import com.inventory.repository.ProductRepository;
import com.inventory.repository.SupplierRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/products")
public class ProductController {
    private final ProductRepository productRepository;
    private final SupplierRepository supplierRepository;

    public ProductController(ProductRepository productRepository, SupplierRepository supplierRepository) {
        this.productRepository = productRepository;
        this.supplierRepository = supplierRepository;
    }

    @GetMapping
    public ResponseEntity<List<Product>> getAllProducts(@RequestParam(value = "category", required = false) String category) {
        List<Product> products = (category != null && !category.isBlank())
                ? productRepository.findByCategory(category)
                : productRepository.findAll();
        return ResponseEntity.ok(products);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Product> getProductById(@PathVariable Long id) {
        return productRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Product> createProduct(@RequestBody ProductRequest req) {
        Product p = new Product();
        p.setName(req.name);
        p.setCategory(req.category);
        p.setPrice(req.price);
        p.setStockQuantity(req.stockQuantity == null ? 0 : req.stockQuantity);
        p.setThreshold(req.threshold == null ? 10 : req.threshold);
        if (req.supplierId != null) {
            Optional<Supplier> s = supplierRepository.findById(req.supplierId);
            s.ifPresent(p::setSupplier);
        }
        Product saved = productRepository.save(p);
        return ResponseEntity.status(201).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Product> updateProduct(@PathVariable Long id, @RequestBody ProductRequest req) {
        Optional<Product> existing = productRepository.findById(id);
        if (existing.isEmpty()) return ResponseEntity.notFound().build();
        Product p = existing.get();
        if (req.name != null) p.setName(req.name);
        if (req.category != null) p.setCategory(req.category);
        if (req.price != null) p.setPrice(req.price);
        if (req.stockQuantity != null) p.setStockQuantity(req.stockQuantity);
        if (req.threshold != null) p.setThreshold(req.threshold);
        if (req.supplierId != null) {
            Optional<Supplier> s = supplierRepository.findById(req.supplierId);
            p.setSupplier(s.orElse(null));
        }
        Product saved = productRepository.save(p);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable Long id) {
        if (!productRepository.existsById(id)) return ResponseEntity.notFound().build();
        productRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    public static class ProductRequest {
        public String name;
        public String category;
        public BigDecimal price;
        public Integer stockQuantity;
        public Integer threshold;
        public Long supplierId;
    }
}