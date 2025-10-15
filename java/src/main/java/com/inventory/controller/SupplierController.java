package com.inventory.controller;

import com.inventory.model.Supplier;
import com.inventory.repository.SupplierRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/suppliers")
public class SupplierController {
    private final SupplierRepository supplierRepository;

    public SupplierController(SupplierRepository supplierRepository) {
        this.supplierRepository = supplierRepository;
    }

    @GetMapping
    public ResponseEntity<List<Supplier>> getAllSuppliers() {
        return ResponseEntity.ok(supplierRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Supplier> getSupplier(@PathVariable Long id) {
        return supplierRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Supplier> createSupplier(@RequestBody SupplierRequest req) {
        Supplier s = new Supplier();
        s.setName(req.name);
        s.setContactInfo(req.contactInfo);
        Supplier saved = supplierRepository.save(s);
        return ResponseEntity.status(201).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Supplier> updateSupplier(@PathVariable Long id, @RequestBody SupplierRequest req) {
        Optional<Supplier> existing = supplierRepository.findById(id);
        if (existing.isEmpty()) return ResponseEntity.notFound().build();
        Supplier s = existing.get();
        if (req.name != null) s.setName(req.name);
        if (req.contactInfo != null) s.setContactInfo(req.contactInfo);
        Supplier saved = supplierRepository.save(s);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSupplier(@PathVariable Long id) {
        if (!supplierRepository.existsById(id)) return ResponseEntity.notFound().build();
        supplierRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    public static class SupplierRequest {
        public String name;
        public String contactInfo;
    }
}