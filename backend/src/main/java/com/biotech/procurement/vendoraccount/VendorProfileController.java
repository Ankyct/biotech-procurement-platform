package com.biotech.procurement.vendoraccount;

import java.net.URI;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class VendorProfileController {
    private static final Map<String, VendorProfile> PROFILES = Map.of(
        "example-vendor", new VendorProfile("example-vendor", "Example Vendor", null),
        "example-biosupplier", new VendorProfile("example-biosupplier", "Example BioSupplier", URI.create("https://example.com")),
        "example-lab-services", new VendorProfile("example-lab-services", "Example Lab Services", null)
    );

    @GetMapping("/api/vendors/{id}")
    public ResponseEntity<VendorProfile> getProfile(@PathVariable String id) {
        VendorProfile profile = PROFILES.get(id);
        return profile == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(profile);
    }
}
