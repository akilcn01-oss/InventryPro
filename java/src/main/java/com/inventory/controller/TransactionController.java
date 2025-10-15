package com.inventory.controller;

import com.inventory.model.Product;
import com.inventory.model.Transaction;
import com.inventory.repository.ProductRepository;
import com.inventory.repository.TransactionRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {
    private final TransactionRepository transactionRepository;
    private final ProductRepository productRepository;

    public TransactionController(TransactionRepository transactionRepository, ProductRepository productRepository) {
        this.transactionRepository = transactionRepository;
        this.productRepository = productRepository;
    }

    @GetMapping
    public ResponseEntity<List<Transaction>> getAll() {
        return ResponseEntity.ok(transactionRepository.findAll());
    }

    @PostMapping("/stock-in")
    @Transactional
    public ResponseEntity<?> stockIn(@RequestBody StockRequest req) {
        Optional<Product> pOpt = productRepository.findById(req.productId);
        if (pOpt.isEmpty()) return ResponseEntity.status(404).body("Product not found");
        Product p = pOpt.get();

        Transaction t = new Transaction();
        t.setProduct(p);
        t.setQuantity(req.quantity);
        t.setType("in");
        t.setDate(LocalDateTime.now());
        transactionRepository.save(t);

        p.setStockQuantity(p.getStockQuantity() + req.quantity);
        productRepository.save(p);

        return ResponseEntity.status(201).body(t);
    }

    @PostMapping("/stock-out")
    @Transactional
    public ResponseEntity<?> stockOut(@RequestBody StockRequest req) {
        Optional<Product> pOpt = productRepository.findById(req.productId);
        if (pOpt.isEmpty()) return ResponseEntity.status(404).body("Product not found");
        Product p = pOpt.get();

        if (p.getStockQuantity() < req.quantity) {
            return ResponseEntity.badRequest().body("Insufficient stock available");
        }

        Transaction t = new Transaction();
        t.setProduct(p);
        t.setQuantity(req.quantity);
        t.setType("out");
        t.setDate(LocalDateTime.now());
        transactionRepository.save(t);

        p.setStockQuantity(p.getStockQuantity() - req.quantity);
        productRepository.save(p);

        return ResponseEntity.status(201).body(t);
    }

    @GetMapping("/product/{productId}")
    public ResponseEntity<List<Transaction>> byProduct(@PathVariable Long productId) {
        Optional<Product> pOpt = productRepository.findById(productId);
        if (pOpt.isEmpty()) return ResponseEntity.notFound().build();
        List<Transaction> list = transactionRepository.findByProduct(pOpt.get());
        return ResponseEntity.ok(list);
    }

    public static class StockRequest {
        public Long productId;
        public Integer quantity;
    }
}